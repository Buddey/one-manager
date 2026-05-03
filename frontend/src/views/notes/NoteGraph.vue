<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useNoteStore } from '@/stores/note'
import NoteGraphCanvas from '@/components/notes/NoteGraphCanvas.vue'

const noteStore = useNoteStore()
const nodes = ref<{ id: string; title: string }[]>([])
const edges = ref<{ sourceId: string; targetId: string }[]>([])
const loading = ref(true)
const hasData = ref(false)

onMounted(async () => {
  loading.value = true
  const result = await noteStore.fetchGraph()
  if (result.success) {
    nodes.value = result.data.nodes
    edges.value = result.data.edges
    hasData.value = nodes.value.length > 0
  }
  loading.value = false
})
</script>

<template>
  <div class="note-graph-container">
    <!-- 加载中 -->
    <div v-if="loading" class="loading-state">
      <el-skeleton :rows="8" animated />
    </div>

    <!-- 空状态 -->
    <div v-else-if="!hasData" class="empty-state">
      <el-empty description="还没有笔记，创建笔记后使用 [[标题]] 语法链接它们即可图谱" />
    </div>

    <!-- 图谱 -->
    <div v-else class="graph-wrapper">
      <NoteGraphCanvas :nodes="nodes" :edges="edges" />
    </div>
  </div>
</template>

<style scoped>
.note-graph-container {
  height: calc(100vh - 120px);
  display: flex;
  flex-direction: column;
}

.loading-state {
  padding: 40px 0;
}

.empty-state {
  padding: 60px 0;
  text-align: center;
}

.graph-wrapper {
  flex: 1;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  overflow: hidden;
  background: #f8f9fa;
}
</style>
