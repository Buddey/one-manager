<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useGtdStore } from '@/stores/gtd'
import { ElMessage } from 'element-plus'

const router = useRouter()
const gtdStore = useGtdStore()

const editDialogVisible = ref(false)
const editingTask = ref<any>(null)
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

onMounted(() => {
  gtdStore.fetchTasks({ status: ['COMPLETED'] })
  gtdStore.fetchProjects()
  gtdStore.fetchContexts()
  gtdStore.fetchUsers()
})

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('zh-CN')
}

const formatDateTime = (dateStr: string | null) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleString('zh-CN')
}

const openEditDialog = (task: any) => {
  editingTask.value = task
  editForm.value = {
    title: task.title,
    description: task.description || '',
    priority: task.priority || 'MEDIUM',
    dueDate: task.dueDate || null,
    projectId: task.projectId || null,
    contextId: task.contextId || null,
    assigneeId: task.assigneeId || null,
    waitingFor: task.waitingFor || '',
    nextAction: task.nextAction || '',
  }
  editDialogVisible.value = true
}

const handleEdit = async () => {
  if (!editingTask.value) return
  const result = await gtdStore.updateTask(editingTask.value.id, {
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
    editingTask.value = null
    ElMessage.success('任务已更新')
    gtdStore.fetchTasks({ status: ['COMPLETED'] })
  }
}

const handleReopen = async (taskId: string) => {
  const result = await gtdStore.updateTask(taskId, {
    status: 'INBOX',
    completedAt: null,
  })
  if (result.success) {
    ElMessage.success('任务已重新打开')
    gtdStore.fetchTasks({ status: ['COMPLETED'] })
  }
}

const handleDelete = async (taskId: string) => {
  const result = await gtdStore.deleteTask(taskId)
  if (result.success) {
    ElMessage.success('任务已删除')
    gtdStore.fetchTasks({ status: ['COMPLETED'] })
  }
}
</script>

<template>
  <div class="completed-container">
    <div class="page-header">
      <div>
        <h1>已完成</h1>
        <p class="text-muted">查看所有已完成的任务</p>
      </div>
      <el-badge :value="gtdStore.completedTasks.length" type="success">
        <el-tag type="success" size="large">已完成</el-tag>
      </el-badge>
    </div>

    <div v-if="gtdStore.isLoading" class="loading-state">
      <el-skeleton :rows="4" animated />
    </div>

    <div v-else-if="gtdStore.completedTasks.length === 0" class="empty-state">
      <el-empty description="还没有已完成的任务" />
    </div>

    <div v-else class="task-list">
      <el-card
        v-for="task in gtdStore.completedTasks"
        :key="task.id"
        class="task-card"
        shadow="hover"
      >
        <div class="task-content">
          <div class="task-main">
            <div class="task-icon">
              <el-avatar shape="square" style="background: #f6ffed; color: #52c41a;">
                <el-icon size="20"><Check /></el-icon>
              </el-avatar>
            </div>
            <div class="task-info">
              <div class="task-title-row">
                <h3>{{ task.title }}</h3>
              </div>
              <div class="task-details">
                <el-tag
                  size="small"
                  :type="task.priority === 'URGENT' ? 'danger' : task.priority === 'HIGH' ? 'warning' : task.priority === 'MEDIUM' ? 'primary' : 'info'"
                >
                  {{ task.priority === 'URGENT' ? '紧急' : task.priority === 'HIGH' ? '高' : task.priority === 'MEDIUM' ? '中' : '低' }}
                </el-tag>
                <el-tag v-if="task.dueDate" size="small" type="success">
                  <el-icon><Calendar /></el-icon> 截止: {{ formatDate(task.dueDate) }}
                </el-tag>
                <el-tag v-if="task.project?.name" size="small" type="primary">
                  <el-icon><Folder /></el-icon> {{ task.project.name }}
                </el-tag>
                <el-tag v-if="task.completedAt" size="small" type="info">
                  <el-icon><Finished /></el-icon> {{ formatDateTime(task.completedAt) }}
                </el-tag>
              </div>
            </div>
          </div>
          <div class="task-actions">
            <el-button text size="small" icon="Edit" @click="openEditDialog(task)">
              编辑
            </el-button>
            <el-button text size="small" type="primary" icon="Refresh" @click="handleReopen(task.id)">
              重新打开
            </el-button>
            <el-button text size="small" type="danger" icon="Delete" @click="handleDelete(task.id)">
              删除
            </el-button>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 编辑任务对话框 -->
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
            <el-option v-for="p in gtdStore.projects" :key="p.id" :label="p.name" :value="p.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="上下文">
          <el-select v-model="editForm.contextId" placeholder="选择上下文" clearable filterable>
            <el-option v-for="c in gtdStore.contexts" :key="c.id" :label="c.name" :value="c.id" />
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
</template>

<style scoped>
.completed-container {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 1.6rem;
  color: #333;
  margin: 0 0 4px;
}

.text-muted {
  color: #999;
  font-size: 0.9rem;
  margin: 0;
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.task-card {
  transition: all 0.2s;
  opacity: 0.85;
}

.task-card:hover {
  opacity: 1;
}

.task-content {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.task-main {
  display: flex;
  gap: 16px;
  flex: 1;
}

.task-info h3 {
  margin: 0 0 8px;
  font-size: 1rem;
  color: #999;
  text-decoration: line-through;
}

.task-details {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.task-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.loading-state {
  padding: 20px 0;
}

.empty-state {
  padding: 60px 0;
  text-align: center;
}
</style>
