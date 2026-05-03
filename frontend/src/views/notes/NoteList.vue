<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useNoteStore } from '@/stores/note'
import { useAuthStore } from '@/stores/auth'
import { ElMessage } from 'element-plus'

const router = useRouter()
const noteStore = useNoteStore()
const authStore = useAuthStore()

const searchQuery = ref('')
const createDialogVisible = ref(false)
const newNoteTitle = ref('')
const submitting = ref(false)

let searchTimer: ReturnType<typeof setTimeout> | null = null

onMounted(async () => {
  await noteStore.fetchNotes()
})

watch(searchQuery, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    noteStore.fetchNotes(searchQuery.value || undefined)
  }, 300)
})

function goToNote(id: string) {
  router.push(`/notes/${id}`)
}

function openCreateDialog() {
  newNoteTitle.value = ''
  createDialogVisible.value = true
}

async function handleCreate() {
  if (!newNoteTitle.value.trim()) return
  submitting.value = true
  const result = await noteStore.createNote({ title: newNoteTitle.value.trim() })
  submitting.value = false
  if (result.success) {
    createDialogVisible.value = false
    ElMessage.success('笔记已创建')
    router.push(`/notes/${result.data.id}`)
  } else {
    ElMessage.error(result.error || '创建失败')
  }
}

function formatDate(d: string) {
  const date = new Date(d)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  return date.toLocaleDateString('zh-CN')
}

function stripMarkdown(text: string): string {
  return text
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]*)\]\(.*?\)/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/[#*>`~\n]/g, '')
    .trim()
}
</script>

<template>
  <div class="note-list-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <h2>所有笔记</h2>
      <el-button type="primary" @click="openCreateDialog">新建笔记</el-button>
    </div>

    <!-- 搜索 -->
    <div class="search-bar">
      <el-input
        v-model="searchQuery"
        placeholder="搜索笔记标题或内容..."
        clearable
        prefix-icon="Search"
      />
    </div>

    <!-- 加载中 -->
    <div v-if="noteStore.isLoading && !noteStore.notes.length" class="loading-state">
      <el-skeleton :rows="4" animated />
    </div>

    <!-- 空状态 -->
    <div v-else-if="!noteStore.notes.length" class="empty-state">
      <el-empty description="还没有笔记" />
      <el-button type="primary" @click="openCreateDialog">创建第一篇笔记</el-button>
    </div>

    <!-- 笔记列表 -->
    <div v-else class="note-grid">
      <el-card
        v-for="note in noteStore.notes"
        :key="note.id"
        class="note-card"
        shadow="hover"
        @click="goToNote(note.id)"
      >
        <div class="note-card-header">
          <h3 class="note-title">{{ note.title }}</h3>
          <div class="note-meta">
            <span class="note-author" v-if="note.user">{{ note.user.name || note.user.username }}</span>
            <span class="note-time">{{ formatDate(note.updatedAt) }}</span>
          </div>
        </div>
        <p v-if="note.content" class="note-excerpt">
          {{ stripMarkdown(note.content).slice(0, 120) }}{{ note.content.length > 120 ? '...' : '' }}
        </p>
        <p v-else class="note-excerpt note-excerpt-empty">暂无内容</p>
      </el-card>
    </div>

    <!-- 新建对话框 -->
    <el-dialog v-model="createDialogVisible" title="新建笔记" width="400px">
      <el-form @submit.prevent="handleCreate">
        <el-form-item label="笔记标题" required>
          <el-input
            v-model="newNoteTitle"
            placeholder="输入笔记标题"
            maxlength="200"
            @keyup.enter="handleCreate"
            ref="titleInput"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.note-list-container {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0;
  font-size: 1.5rem;
  color: #333;
}

.search-bar {
  margin-bottom: 20px;
}

.loading-state {
  padding: 40px 0;
}

.empty-state {
  padding: 60px 0;
  text-align: center;
}

.note-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.note-card {
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.note-card:hover {
  transform: translateY(-2px);
}

.note-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 8px;
}

.note-title {
  margin: 0;
  font-size: 1rem;
  color: #333;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  flex-shrink: 0;
}

.note-author {
  font-size: 0.7rem;
  color: #409eff;
  white-space: nowrap;
}

.note-time {
  font-size: 0.75rem;
  color: #999;
  white-space: nowrap;
}

.note-excerpt {
  margin: 0;
  font-size: 0.85rem;
  color: #666;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.note-excerpt-empty {
  color: #c0c4cc;
  font-style: italic;
}
</style>
