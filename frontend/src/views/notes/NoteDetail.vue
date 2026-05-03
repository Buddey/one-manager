<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useNoteStore } from '@/stores/note'
import { useAuthStore } from '@/stores/auth'
import { ElMessageBox, ElMessage } from 'element-plus'
import NoteEditor from '@/components/notes/NoteEditor.vue'

const route = useRoute()
const router = useRouter()
const noteStore = useNoteStore()
const authStore = useAuthStore()

const note = ref<any>(null)
const loading = ref(true)
const notFound = ref(false)
const errorMsg = ref('')

const isOwner = computed(() => note.value && authStore.currentUser?.id === note.value.userId)

const editing = ref(false)
const editTitle = ref('')
const editContent = ref('')
const saving = ref(false)

async function loadNote(id: string) {
  loading.value = true
  notFound.value = false
  errorMsg.value = ''
  editing.value = false
  note.value = null
  const result = await noteStore.fetchNoteById(id)
  if (result.success) {
    note.value = result.data
    editTitle.value = result.data.title
    editContent.value = result.data.content || ''
  } else {
    if (result.error && (result.error.includes('未找到') || result.error.includes('Not found'))) {
      notFound.value = true
    } else {
      errorMsg.value = result.error || '加载笔记失败'
    }
  }
  loading.value = false
}

onMounted(() => loadNote(route.params.id as string))

watch(() => route.params.id, (newId) => {
  if (newId) loadNote(newId as string)
})

function formatDate(d: string) {
  return new Date(d).toLocaleString('zh-CN')
}

function startEdit() {
  editing.value = true
  editTitle.value = note.value.title
  editContent.value = note.value.content || ''
}

function cancelEdit() {
  editing.value = false
  editTitle.value = note.value.title
  editContent.value = note.value.content || ''
}

async function saveEdit() {
  if (!editTitle.value.trim()) {
    ElMessage.warning('标题不能为空')
    return
  }
  saving.value = true
  const result = await noteStore.updateNote(note.value.id, {
    title: editTitle.value.trim(),
    content: editContent.value || undefined,
  })
  saving.value = false
  if (result.success) {
    note.value = result.data
    editing.value = false
    ElMessage.success('笔记已保存')
  } else {
    ElMessage.error(result.error || '保存失败')
  }
}

async function handleDelete() {
  try {
    await ElMessageBox.confirm('确定要删除此笔记吗？此操作不可恢复。', '确认删除', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    const result = await noteStore.deleteNote(note.value.id)
    if (result.success) {
      ElMessage.success('笔记已删除')
      router.push('/notes')
    }
  } catch {
    // 用户取消
  }
}
</script>

<template>
  <div class="note-detail-container">
    <!-- 加载中 -->
    <div v-if="loading" class="loading-state">
      <el-skeleton :rows="8" animated />
    </div>

    <!-- 404 -->
    <div v-else-if="notFound" class="empty-state">
      <el-empty description="笔记未找到" />
      <el-button type="primary" @click="router.push('/notes')">返回笔记列表</el-button>
    </div>

    <!-- 错误 -->
    <div v-else-if="errorMsg" class="empty-state">
      <el-result status="error" :title="errorMsg" />
      <el-button type="primary" @click="router.push('/notes')">返回</el-button>
    </div>

    <!-- 详情 -->
    <div v-else-if="note">
      <!-- 操作栏 -->
      <div class="page-header">
        <el-button text icon="ArrowLeft" @click="router.push('/notes')">返回</el-button>
        <div class="header-actions">
          <template v-if="!editing">
            <el-button v-if="isOwner" text icon="Edit" @click="startEdit">编辑</el-button>
            <el-button v-if="isOwner" text icon="Delete" type="danger" @click="handleDelete">删除</el-button>
            <span v-else class="readonly-label">只读</span>
          </template>
          <template v-else>
            <el-button @click="cancelEdit">取消</el-button>
            <el-button type="primary" :loading="saving" @click="saveEdit">保存</el-button>
          </template>
        </div>
      </div>

      <el-card shadow="never" class="note-card">
        <!-- 编辑模式 -->
        <template v-if="editing">
          <el-input
            v-model="editTitle"
            class="edit-title-input"
            placeholder="笔记标题"
            size="large"
            maxlength="200"
          />
          <div class="editor-wrapper">
            <NoteEditor v-model="editContent" />
          </div>
        </template>

        <!-- 查看模式 -->
        <template v-else>
          <div class="note-header">
            <h1>{{ note.title }}</h1>
            <div class="note-meta">
              <span v-if="note.user">作者: {{ note.user.name || note.user.username }}</span>
              <span>创建于 {{ formatDate(note.createdAt) }}</span>
              <span>更新于 {{ formatDate(note.updatedAt) }}</span>
            </div>
          </div>

          <div class="note-content" v-if="note.content">
            <NoteEditor v-model="note.content" :readonly="!isOwner" />
          </div>
          <div v-else class="note-content-empty">
            <p>暂无内容</p>
          </div>
        </template>
      </el-card>

      <!-- 反向链接 -->
      <el-card v-if="note.incomingLinks?.length" shadow="never" class="backlinks-card">
        <template #header>
          <span>被以下笔记引用 ({{ note.incomingLinks.length }})</span>
        </template>
        <div class="backlinks-list">
          <div
            v-for="link in note.incomingLinks"
            :key="link.id"
            class="backlink-item"
            @click="router.push(`/notes/${link.source.id}`)"
          >
            <el-icon><Link /></el-icon>
            <span>{{ link.source.title }}</span>
          </div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<style scoped>
.note-detail-container {
  max-width: 960px;
  margin: 0 auto;
}

.loading-state {
  padding: 40px 0;
}

.empty-state {
  padding: 60px 0;
  text-align: center;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.readonly-label {
  font-size: 12px;
  color: #c0c4cc;
  padding: 4px 8px;
  background: #f5f7fa;
  border-radius: 4px;
}

.note-card {
  margin-bottom: 20px;
}

.note-header {
  margin-bottom: 20px;
}

.note-header h1 {
  font-size: 1.5rem;
  color: #333;
  margin: 0 0 8px;
}

.note-meta {
  font-size: 0.8rem;
  color: #999;
  display: flex;
  gap: 16px;
}

.note-content {
  border-top: 1px solid #eee;
  padding-top: 16px;
}

.note-content-empty {
  border-top: 1px solid #eee;
  padding-top: 16px;
  text-align: center;
  color: #c0c4cc;
}

.edit-title-input {
  margin-bottom: 16px;
}

.editor-wrapper {
  margin-top: 12px;
}

.backlinks-card {
  margin-bottom: 20px;
}

.backlinks-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.backlink-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  color: #409eff;
  transition: background 0.2s;
}

.backlink-item:hover {
  background: #f0f7ff;
}
</style>
