<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import * as d3Force from 'd3-force'

interface GraphNode {
  id: string
  title: string
}

interface GraphEdge {
  sourceId: string
  targetId: string
}

interface PositionedNode extends GraphNode {
  x: number
  y: number
  vx: number
  vy: number
  fx?: number | null
  fy?: number | null
}

interface PositionedEdge {
  key: string
  sourceId: string
  targetId: string
  x1: number
  y1: number
  x2: number
  y2: number
}

const props = defineProps<{
  nodes: GraphNode[]
  edges: GraphEdge[]
}>()

const router = useRouter()
const container = ref<HTMLElement | null>(null)
const width = ref(800)
const height = ref(600)

const positionedNodes = ref<PositionedNode[]>([])
const positionedEdges = ref<PositionedEdge[]>([])
const selectedNodeId = ref<string | null>(null)

const transform = ref({ x: 0, y: 0, k: 1 })
const isPanning = ref(false)
const panStart = ref({ x: 0, y: 0 })
const dragNode = ref<PositionedNode | null>(null)
const dragStart = ref({ x: 0, y: 0 })

let simulation: d3Force.Simulation<PositionedNode, d3Force.SimulationLinkDatum<PositionedNode>> | null = null

function getLinkCount(nodeId: string): number {
  return props.edges.filter(e => e.sourceId === nodeId || e.targetId === nodeId).length
}

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + '...' : text
}

function nodeRadius(n: PositionedNode): number {
  const count = getLinkCount(n.id)
  return 10 + Math.min(count, 10) * 3
}

const nodeColors: Record<string, { bg: string; text: string }> = {
  none: { bg: '#909399', text: '#fff' },
  few: { bg: '#409eff', text: '#fff' },
  some: { bg: '#67c23a', text: '#fff' },
  many: { bg: '#e6a23c', text: '#fff' },
}

function nodeStyle(n: PositionedNode): { bg: string; text: string } {
  const count = getLinkCount(n.id)
  if (count === 0) return nodeColors.none
  if (count <= 2) return nodeColors.few
  if (count <= 5) return nodeColors.some
  return nodeColors.many
}

function initSimulation() {
  if (simulation) {
    simulation.stop()
  }

  const centerX = width.value / 2
  const centerY = height.value / 2

  const nodeMap = new Map(props.nodes.map(n => [n.id, n]))

  const simNodes: PositionedNode[] = props.nodes.map(n => ({
    ...n,
    x: centerX + (Math.random() - 0.5) * 200,
    y: centerY + (Math.random() - 0.5) * 200,
    vx: 0,
    vy: 0,
  }))

  const simLinks = props.edges
    .filter(e => nodeMap.has(e.sourceId) && nodeMap.has(e.targetId))
    .map(e => ({ source: e.sourceId, target: e.targetId }))

  simulation = d3Force.forceSimulation(simNodes)
    .force('link', d3Force.forceLink(simLinks).id((d: any) => d.id).distance(120))
    .force('charge', d3Force.forceManyBody().strength(-300))
    .force('center', d3Force.forceCenter(centerX, centerY))
    .force('collide', d3Force.forceCollide().radius((d: any) => nodeRadius(d) + 25))
    .alphaDecay(0.02)

  simulation.on('tick', () => {
    positionedNodes.value = simNodes.map(n => ({ ...n }))

    positionedEdges.value = simLinks.map((l: any) => ({
      key: `${l.source.id}-${l.target.id}`,
      sourceId: l.source.id,
      targetId: l.target.id,
      x1: l.source.x,
      y1: l.source.y,
      x2: l.target.x,
      y2: l.target.y,
    }))
  })
}

function fitView() {
  transform.value = { x: 0, y: 0, k: 1 }
}

function onWheel(e: WheelEvent) {
  const delta = e.deltaY > 0 ? 0.9 : 1.1
  const newK = Math.min(Math.max(transform.value.k * delta, 0.1), 5)
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const mx = e.clientX - rect.left
  const my = e.clientY - rect.top
  transform.value = {
    x: mx - (mx - transform.value.x) * (newK / transform.value.k),
    y: my - (my - transform.value.y) * (newK / transform.value.k),
    k: newK,
  }
}

function onPanStart(e: MouseEvent) {
  if (e.button !== 0) return
  isPanning.value = true
  panStart.value = { x: e.clientX - transform.value.x, y: e.clientY - transform.value.y }
}

function onPanMove(e: MouseEvent) {
  if (isPanning.value) {
    transform.value = {
      ...transform.value,
      x: e.clientX - panStart.value.x,
      y: e.clientY - panStart.value.y,
    }
  }
}

function onPanEnd() {
  isPanning.value = false
  dragNode.value = null
}

function startDrag(node: PositionedNode, e: MouseEvent) {
  e.stopPropagation()
  if (!simulation) return
  dragNode.value = node
  dragStart.value = { x: e.clientX, y: e.clientY }

  simulation.alphaTarget(0.3).restart()
  node.fx = node.x
  node.fy = node.y

  const onMove = (ev: MouseEvent) => {
    if (!dragNode.value) return
    const dx = (ev.clientX - dragStart.value.x) / transform.value.k
    const dy = (ev.clientY - dragStart.value.y) / transform.value.k
    dragNode.value.fx = node.x + dx
    dragNode.value.fy = node.y + dy
  }

  const onUp = () => {
    if (dragNode.value) {
      dragNode.value.fx = null
      dragNode.value.fy = null
    }
    dragNode.value = null
    if (simulation) simulation.alphaTarget(0)
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
  }

  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}

function goToNode(id: string) {
  router.push(`/notes/${id}`)
}

function updateSize() {
  if (container.value) {
    width.value = container.value.clientWidth
    height.value = container.value.clientHeight
  }
}

watch(() => [props.nodes, props.edges], () => {
  initSimulation()
}, { deep: true })

onMounted(() => {
  updateSize()
  window.addEventListener('resize', updateSize)
  initSimulation()
})

onUnmounted(() => {
  if (simulation) simulation.stop()
  window.removeEventListener('resize', updateSize)
})
</script>

<template>
  <div
    ref="container"
    class="graph-container"
    @wheel.prevent="onWheel"
    @mousedown="onPanStart"
    @mousemove="onPanMove"
    @mouseup="onPanEnd"
    @mouseleave="onPanEnd"
  >
    <svg :width="width" :height="height">
      <g :transform="`translate(${transform.x},${transform.y}) scale(${transform.k})`">
        <!-- 边 -->
        <line
          v-for="edge in positionedEdges"
          :key="edge.key"
          :x1="edge.x1"
          :y1="edge.y1"
          :x2="edge.x2"
          :y2="edge.y2"
          class="graph-edge"
          :class="{ highlighted: selectedNodeId && (edge.sourceId === selectedNodeId || edge.targetId === selectedNodeId) }"
          stroke="#d9d9d9"
          stroke-width="1.5"
        />
        <!-- 节点 -->
        <g
          v-for="node in positionedNodes"
          :key="node.id"
          :transform="`translate(${node.x},${node.y})`"
          class="graph-node"
          :class="{ selected: selectedNodeId === node.id }"
          @click.stop="goToNode(node.id)"
          @mousedown.stop="startDrag(node, $event)"
          style="cursor: pointer"
        >
          <circle :r="nodeRadius(node)" :fill="nodeStyle(node).bg" stroke="#fff" stroke-width="2.5" />
          <rect
            :x="-(truncate(node.title, 15).length * 5.5)"
            :y="-10"
            :width="truncate(node.title, 15).length * 11"
            height="20"
            rx="4"
            :fill="nodeStyle(node).bg"
            opacity="0.9"
          />
          <text
            text-anchor="middle"
            dominant-baseline="central"
            :fill="nodeStyle(node).text"
            font-size="12"
            font-weight="600"
            class="node-label"
          >
            {{ truncate(node.title, 15) }}
          </text>
          <title>{{ node.title }}</title>
        </g>
      </g>
    </svg>

    <!-- 居中对齐按钮 -->
    <button class="fit-btn" @click="fitView" title="重置视图">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
        <path d="M3 3h6v2H5v4H3V3zm12 0h6v6h-2V5h-4V3zM3 15v6h6v-2H5v-4H3zm18 0v6h-6v-2h4v-4h2z"/>
      </svg>
    </button>
  </div>
</template>

<style scoped>
.graph-container {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #f0f2f5 0%, #e8ecf1 100%);
  cursor: grab;
}

.graph-container:active {
  cursor: grabbing;
}

.graph-edge {
  transition: stroke 0.2s, stroke-width 0.2s;
  stroke: #b0b8c4;
}

.graph-edge.highlighted {
  stroke: #409eff;
  stroke-width: 2.5;
}

.graph-node {
  transition: transform 0.1s;
}

.graph-node:hover {
  filter: brightness(1.08);
}

.graph-node.selected circle {
  stroke: #e6a23c;
  stroke-width: 3.5;
}

.node-label {
  pointer-events: none;
  user-select: none;
}

.fit-btn {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  border: 1px solid #d9d9d9;
  background: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  z-index: 10;
}

.fit-btn:hover {
  color: #409eff;
  border-color: #409eff;
}
</style>
