<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { marked } from 'marked'
import { useNoteStore } from '@/stores/note'

const props = defineProps<{
  modelValue: string
  readonly?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const router = useRouter()
const noteStore = useNoteStore()
const activeTab = ref<'edit' | 'preview'>('edit')

// 只读模式下默认预览
if (props.readonly) {
  activeTab.value = 'preview'
}

const content = computed({
  get: () => props.modelValue,
  set: (val: string) => emit('update:modelValue', val),
})

function renderMarkdown(text: string): string {
  if (!text) return ''
  // 渲染 [[wiki-link]] 为可点击链接
  const withAnchors = text.replace(
    /\[\[([^\]]+)\]\]/g,
    (_match: string, title: string) =>
      `<a class="wiki-link" href="/notes?title=${encodeURIComponent(title.trim())}" data-wiki-title="${title.trim()}">${title.trim()}</a>`
  )
  return marked.parse(withAnchors, { breaks: true })
}

async function onWikiLinkClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (target.classList.contains('wiki-link')) {
    e.preventDefault()
    const title = target.getAttribute('data-wiki-title')
    if (title) {
      // 如果缓存为空，先拉取笔记列表
      if (noteStore.notes.length === 0) {
        await noteStore.fetchNotes()
      }
      // 按标题查找，直接跳转到详情页
      const found = noteStore.notes.find(
        n => n.title.toLowerCase() === title.toLowerCase()
      )
      if (found) {
        router.push(`/notes/${found.id}`)
      } else {
        router.push(`/notes?search=${encodeURIComponent(title)}`)
      }
    }
  }
}
</script>

<template>
  <div class="note-editor">
    <!-- 非只读模式显示选项卡 -->
    <div v-if="!readonly" class="editor-tabs">
      <el-radio-group v-model="activeTab" size="small">
        <el-radio-button value="edit">编辑</el-radio-button>
        <el-radio-button value="preview">预览</el-radio-button>
      </el-radio-group>
    </div>

    <div v-if="activeTab === 'edit' && !readonly" class="edit-pane">
      <textarea
        :value="content"
        @input="content = ($event.target as HTMLTextAreaElement).value"
        placeholder="支持 Markdown 语法，使用 [[笔记标题]] 链接其他笔记..."
        class="editor-textarea"
      />
    </div>

    <div v-if="activeTab === 'preview'" class="preview-pane">
      <div
        class="markdown-body"
        @click="onWikiLinkClick"
        v-html="renderMarkdown(content)"
      />
    </div>
  </div>
</template>

<style scoped>
.note-editor {
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  overflow: hidden;
}

.editor-tabs {
  padding: 8px 12px;
  background: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
}

.edit-pane {
  min-height: 400px;
}

.editor-textarea {
  width: 100%;
  min-height: 400px;
  padding: 20px 24px;
  border: none;
  resize: vertical;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 15px;
  line-height: 1.8;
  outline: none;
  color: #1a1a1a;
  background: #fff;
}

.preview-pane {
  min-height: 400px;
  padding: 24px 32px;
  background: #fff;
}

.markdown-body {
  font-size: 15px;
  line-height: 1.8;
  color: #1a1a1a;
}

.markdown-body :deep(h1) {
  font-size: 1.8em;
  margin-top: 1.2em;
  margin-bottom: 0.6em;
  font-weight: 700;
  color: #111;
  border-bottom: 1px solid #eee;
  padding-bottom: 0.3em;
}

.markdown-body :deep(h2) {
  font-size: 1.4em;
  margin-top: 1.2em;
  margin-bottom: 0.5em;
  font-weight: 600;
  color: #222;
}

.markdown-body :deep(h3),
.markdown-body :deep(h4) {
  margin-top: 1em;
  margin-bottom: 0.4em;
  font-weight: 600;
  color: #333;
}

.markdown-body :deep(p) {
  margin-bottom: 1em;
}

.markdown-body :deep(code) {
  background: #f0f0f0;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 0.88em;
  color: #d63384;
  font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
}

.markdown-body :deep(pre) {
  background: #f6f8fa;
  padding: 16px 20px;
  border-radius: 8px;
  overflow-x: auto;
  border: 1px solid #e8e8e8;
  margin: 1em 0;
}

.markdown-body :deep(pre code) {
  background: none;
  padding: 0;
  color: inherit;
}

.markdown-body :deep(blockquote) {
  border-left: 4px solid #409eff;
  margin: 1em 0;
  padding: 12px 20px;
  color: #444;
  background: #f0f7ff;
  border-radius: 0 6px 6px 0;
  font-size: 0.95em;
}

.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  padding-left: 24px;
  margin-bottom: 1em;
  line-height: 1.9;
}

.markdown-body :deep(li) {
  margin-bottom: 0.3em;
}

.markdown-body :deep(strong) {
  color: #111;
  font-weight: 600;
}

.markdown-body :deep(img) {
  max-width: 100%;
  border-radius: 6px;
  margin: 1em 0;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.markdown-body :deep(hr) {
  border: none;
  border-top: 1px solid #e8e8e8;
  margin: 1.5em 0;
}

.markdown-body :deep(.wiki-link) {
  color: #409eff;
  text-decoration: none;
  border-bottom: 1px dashed #409eff;
  cursor: pointer;
}

.markdown-body :deep(.wiki-link:hover) {
  color: #66b1ff;
  border-bottom-style: solid;
}
</style>
