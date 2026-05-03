<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useGtdStore } from '@/stores/gtd'
import { useReminderStore } from '@/stores/reminder'
import { ElMessageBox, ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const gtdStore = useGtdStore()
const reminderStore = useReminderStore()

const task = ref<any>(null)
const loading = ref(true)
const notFound = ref(false)
const errorMsg = ref('')

// 编辑对话框状态
const editDialogVisible = ref(false)
const editForm = ref({
  title: '',
  description: '',
  priority: 'MEDIUM',
  dueDate: null as string | null,
  projectId: null as string | null,
  contextId: null as string | null,
  assigneeId: null as string | null,
  waitingFor: '',
  nextAction: '',
})

// 加载项目和上下文供编辑对话框使用
onMounted(async () => {
  loading.value = true
  notFound.value = false
  errorMsg.value = ''

  await Promise.all([
    gtdStore.fetchProjects(),
    gtdStore.fetchContexts(),
    gtdStore.fetchUsers(),
  ])

  const result = await gtdStore.fetchTaskById(route.params.id as string)
  if (result.success) {
    task.value = result.data
  } else {
    if (result.error && (result.error.includes('未找到') || result.error.includes('Not found'))) {
      notFound.value = true
    } else {
      errorMsg.value = result.error || '加载任务失败'
    }
  }
  loading.value = false
})

const priorityType = (p: string) => {
  const map: Record<string, string> = { URGENT: 'danger', HIGH: 'warning', MEDIUM: 'primary', LOW: 'info' }
  return map[p] || 'info'
}

const priorityLabel = (p: string) => {
  const map: Record<string, string> = { URGENT: '紧急', HIGH: '高', MEDIUM: '中', LOW: '低' }
  return map[p] || p
}

const statusLabel = (s: string) => {
  const map: Record<string, string> = {
    INBOX: '收件箱',
    NEXT_ACTION: '下一步行动',
    WAITING: '等待清单',
    SCHEDULED: '已安排',
    SOMEDAY: '将来/也许',
    COMPLETED: '已完成',
    DELETED: '已删除',
  }
  return map[s] || s
}

const formatDate = (d: string | null) => {
  if (!d) return ''
  return new Date(d).toLocaleDateString('zh-CN')
}

const formatDateTime = (d: string | null) => {
  if (!d) return ''
  return new Date(d).toLocaleString('zh-CN')
}

const refreshTask = async () => {
  const result = await gtdStore.fetchTaskById(route.params.id as string)
  if (result.success) {
    task.value = result.data
  }
}

const handleComplete = async () => {
  if (!task.value) return
  const result = await gtdStore.completeTask(task.value.id)
  if (result.success) {
    ElMessage.success('任务已完成')
    await refreshTask()
    reminderStore.fetchReminders()
  }
}

const handleMove = async (newStatus: string) => {
  if (!task.value) return
  const result = await gtdStore.moveTask(task.value.id, newStatus as any)
  if (result.success) {
    ElMessage.success(`已移至 ${statusLabel(newStatus)}`)
    await refreshTask()
    reminderStore.fetchReminders()
  }
}

const handleDelete = async () => {
  if (!task.value) return
  try {
    await ElMessageBox.confirm('确定要删除此任务吗？此操作不可恢复。', '确认删除', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    const result = await gtdStore.deleteTask(task.value.id)
    if (result.success) {
      ElMessage.success('任务已删除')
      reminderStore.fetchReminders()
      router.push('/inbox')
    }
  } catch {
    // 用户取消或操作失败
  }
}

const openEditDialog = () => {
  if (!task.value) return
  editForm.value = {
    title: task.value.title,
    description: task.value.description || '',
    priority: task.value.priority || 'MEDIUM',
    dueDate: task.value.dueDate || null,
    projectId: task.value.projectId || null,
    contextId: task.value.contextId || null,
    assigneeId: task.value.assigneeId || null,
    waitingFor: task.value.waitingFor || '',
    nextAction: task.value.nextAction || '',
  }
  editDialogVisible.value = true
}

const handleEdit = async () => {
  if (!task.value) return
  const result = await gtdStore.updateTask(task.value.id, {
    title: editForm.value.title,
    description: editForm.value.description || undefined,
    priority: editForm.value.priority as any,
    dueDate: editForm.value.dueDate || undefined,
    projectId: editForm.value.projectId || undefined,
    contextId: editForm.value.contextId || undefined,
    assigneeId: editForm.value.assigneeId || undefined,
    waitingFor: editForm.value.waitingFor || undefined,
    nextAction: editForm.value.nextAction || undefined,
  })
  if (result.success) {
    editDialogVisible.value = false
    ElMessage.success('任务已更新')
    await refreshTask()
    reminderStore.fetchReminders()
  }
}
</script>

<template>
  <div class="task-detail-container">
    <!-- 加载中 -->
    <div v-if="loading" class="loading-state">
      <el-skeleton :rows="6" animated />
    </div>

    <!-- 404 -->
    <div v-else-if="notFound" class="empty-state">
      <el-empty description="任务未找到" />
      <el-button type="primary" @click="router.push('/inbox')">返回收件箱</el-button>
    </div>

    <!-- 错误 -->
    <div v-else-if="errorMsg" class="empty-state">
      <el-result status="error" :title="errorMsg" />
      <el-button type="primary" @click="router.push('/inbox')">返回</el-button>
    </div>

    <!-- 详情 -->
    <div v-else-if="task">
      <!-- 返回 + 操作栏 -->
      <div class="page-header">
        <el-button text icon="ArrowLeft" @click="router.back()">返回</el-button>
        <div class="header-actions">
          <el-button text icon="Edit" @click="openEditDialog">编辑</el-button>
          <el-button
            v-if="task.status !== 'COMPLETED'"
            type="success"
            icon="Check"
            @click="handleComplete"
          >完成</el-button>
          <el-dropdown trigger="click">
            <el-button>
              移动至 <el-icon><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleMove('INBOX')">收件箱</el-dropdown-item>
                <el-dropdown-item @click="handleMove('NEXT_ACTION')">下一步行动</el-dropdown-item>
                <el-dropdown-item @click="handleMove('WAITING')">等待清单</el-dropdown-item>
                <el-dropdown-item @click="handleMove('SCHEDULED')">已安排</el-dropdown-item>
                <el-dropdown-item @click="handleMove('SOMEDAY')">将来/也许</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button type="danger" plain icon="Delete" @click="handleDelete">删除</el-button>
        </div>
      </div>

      <!-- 任务信息卡片 -->
      <el-card class="task-info-card" shadow="never">
        <div class="task-title-row">
          <h1>{{ task.title }}</h1>
          <el-tag :type="priorityType(task.priority)" size="large">
            {{ priorityLabel(task.priority) }}
          </el-tag>
        </div>

        <p v-if="task.description" class="task-description">{{ task.description }}</p>

        <el-descriptions :column="2" border class="task-metadata">
          <el-descriptions-item label="状态">
            <el-tag size="small">{{ statusLabel(task.status) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="优先级">
            <el-tag :type="priorityType(task.priority)" size="small">{{ priorityLabel(task.priority) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="截止日期">
            {{ task.dueDate ? formatDate(task.dueDate) : '无' }}
          </el-descriptions-item>
          <el-descriptions-item label="所属项目">
            {{ task.project?.name || '无' }}
          </el-descriptions-item>
          <el-descriptions-item label="上下文">
            {{ task.context?.name || '无' }}
          </el-descriptions-item>
          <el-descriptions-item label="创建者">
            {{ task.user?.name || task.user?.username || '无' }}
          </el-descriptions-item>
          <el-descriptions-item label="指派给">
            <span v-if="task.assignee">{{ task.assignee.name || task.assignee.username }}</span>
            <span v-else>无</span>
          </el-descriptions-item>
          <el-descriptions-item label="等待">
            {{ task.waitingFor || '无' }}
          </el-descriptions-item>
          <el-descriptions-item label="下一步行动">
            {{ task.nextAction || '无' }}
          </el-descriptions-item>
          <el-descriptions-item label="标签">
            <template v-if="task.tags?.length">
              <el-tag
                v-for="tag in task.tags"
                :key="tag.tag?.id || tag.id"
                size="small"
                :color="tag.tag?.color || '#409eff'"
                style="color: #fff; margin-right: 4px;"
              >
                {{ tag.tag?.name || tag.name }}
              </el-tag>
            </template>
            <span v-else>无</span>
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">
            {{ formatDateTime(task.createdAt) }}
          </el-descriptions-item>
          <el-descriptions-item label="更新时间">
            {{ formatDateTime(task.updatedAt) }}
          </el-descriptions-item>
          <el-descriptions-item v-if="task.completedAt" label="完成时间">
            {{ formatDateTime(task.completedAt) }}
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 编辑对话框 -->
      <el-dialog v-model="editDialogVisible" title="编辑任务" width="500px">
        <el-form :model="editForm" label-width="80px">
          <el-form-item label="标题" required>
            <el-input v-model="editForm.title" placeholder="任务标题" />
          </el-form-item>
          <el-form-item label="描述">
            <el-input v-model="editForm.description" type="textarea" :rows="3" placeholder="任务描述" />
          </el-form-item>
          <el-form-item label="优先级">
            <el-select v-model="editForm.priority">
              <el-option label="紧急" value="URGENT" />
              <el-option label="高" value="HIGH" />
              <el-option label="中" value="MEDIUM" />
              <el-option label="低" value="LOW" />
            </el-select>
          </el-form-item>
          <el-form-item label="截止日期">
            <el-date-picker v-model="editForm.dueDate" type="date" placeholder="选择日期" style="width: 100%" />
          </el-form-item>
          <el-form-item label="所属项目">
            <el-select v-model="editForm.projectId" placeholder="选择项目" clearable filterable>
              <el-option
                v-for="p in gtdStore.projects"
                :key="p.id"
                :label="p.name"
                :value="p.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="上下文">
            <el-select v-model="editForm.contextId" placeholder="选择上下文" clearable filterable>
              <el-option
                v-for="c in gtdStore.contexts"
                :key="c.id"
                :label="c.name"
                :value="c.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="指派给">
            <el-select v-model="editForm.assigneeId" placeholder="选择用户" clearable filterable>
              <el-option
                v-for="u in gtdStore.users"
                :key="u.id"
                :label="u.name || u.username"
                :value="u.id"
              >
                <span style="float: left">{{ u.name || u.username }}</span>
                <span v-if="u.name" style="float: right; color: #999; font-size: 12px">{{ u.username }}</span>
              </el-option>
            </el-select>
          </el-form-item>
          <el-form-item label="等待">
            <el-input v-model="editForm.waitingFor" placeholder="等待谁或什么事" />
          </el-form-item>
          <el-form-item label="下一步">
            <el-input v-model="editForm.nextAction" placeholder="下一步行动是什么" />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="editDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleEdit">保存</el-button>
        </template>
      </el-dialog>
    </div>
  </div>
</template>

<style scoped>
.task-detail-container {
  max-width: 900px;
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

.task-info-card {
  margin-bottom: 20px;
}

.task-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.task-title-row h1 {
  font-size: 1.5rem;
  color: #333;
  margin: 0;
  flex: 1;
}

.task-description {
  color: #666;
  font-size: 0.95rem;
  line-height: 1.6;
  margin: 0 0 20px;
  padding: 12px 16px;
  background: #fafafa;
  border-radius: 6px;
  border-left: 3px solid #409eff;
}

.task-metadata {
  margin-top: 16px;
}
</style>
