<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useGtdStore } from '@/stores/gtd'
import { ElMessageBox, ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const gtdStore = useGtdStore()

const project = ref<any>(null)
const editDialogVisible = ref(false)
const form = ref({
  name: '',
  description: '',
  status: 'ACTIVE',
  targetDate: null as string | null,
})

onMounted(async () => {
  await gtdStore.fetchProjects()
  const found = gtdStore.projects.find(p => p.id === route.params.id)
  if (found) {
    project.value = found
    form.value = {
      name: found.name,
      description: found.description || '',
      status: found.status || 'ACTIVE',
      targetDate: found.targetDate || null,
    }
  }
})

const toggleComplete = async (task: any) => {
  if (task.status === 'COMPLETED') {
    await gtdStore.updateTask(task.id, { status: 'INBOX', completedAt: null })
  } else {
    await gtdStore.completeTask(task.id)
  }
}

const handleEdit = async () => {
  if (!project.value) return
  await gtdStore.updateProject?.(project.value.id, {
    name: form.value.name,
    description: form.value.description || undefined,
    status: form.value.status,
    targetDate: form.value.targetDate || undefined,
  })
  editDialogVisible.value = false
  ElMessage.success('项目已更新')
  gtdStore.fetchProjects()
}

const handleDelete = async () => {
  if (!project.value) return
  try {
    await ElMessageBox.confirm('确定要删除此项目吗？', '确认', { type: 'warning' })
    await gtdStore.deleteProject?.(project.value.id)
    ElMessage.success('项目已删除')
    router.push('/projects')
  } catch { /* cancelled */ }
}

const statusType = (status: string) => {
  const map: Record<string, string> = { ACTIVE: 'success', ON_HOLD: 'warning', COMPLETED: 'info', CANCELLED: 'danger' }
  return map[status] || 'info'
}

const statusLabel = (status: string) => {
  const map: Record<string, string> = { ACTIVE: '进行中', ON_HOLD: '暂停', COMPLETED: '已完成', CANCELLED: '已取消' }
  return map[status] || status
}

const taskPriorityType = (p: string) => {
  const map: Record<string, string> = { URGENT: 'danger', HIGH: 'warning', MEDIUM: 'primary', LOW: 'info' }
  return map[p] || 'info'
}

const taskPriorityLabel = (p: string) => {
  const map: Record<string, string> = { URGENT: '紧急', HIGH: '高', MEDIUM: '中', LOW: '低' }
  return map[p] || p
}
</script>

<template>
  <div class="project-detail-container" v-if="project">
    <div class="page-header">
      <el-button text icon="ArrowLeft" @click="router.push('/projects')">返回项目列表</el-button>
    </div>

    <!-- 项目信息 -->
    <el-card class="project-info" shadow="never">
      <div class="project-header">
        <div>
          <h1>{{ project.name }}</h1>
          <p v-if="project.description" class="project-desc">{{ project.description }}</p>
        </div>
        <div class="project-header-actions">
          <el-tag :type="statusType(project.status) as any" size="large">
            {{ statusLabel(project.status) }}
          </el-tag>
          <el-button text icon="Edit" @click="editDialogVisible = true">编辑</el-button>
          <el-button text icon="Delete" type="danger" @click="handleDelete">删除</el-button>
        </div>
      </div>
      <div class="project-meta">
        <span v-if="project.targetDate">
          <el-icon><Calendar /></el-icon> 目标日期: {{ new Date(project.targetDate).toLocaleDateString('zh-CN') }}
        </span>
        <span><el-icon><Document /></el-icon> {{ project._count?.tasks || 0 }} 个任务</span>
        <span><el-icon><Clock /></el-icon> 创建于 {{ new Date(project.createdAt).toLocaleDateString('zh-CN') }}</span>
      </div>
    </el-card>

    <!-- 任务列表 -->
    <el-card class="task-section" shadow="never">
      <template #header>
        <h3>项目任务 ({{ project._count?.tasks || 0 }})</h3>
      </template>

      <div v-if="!project.tasks?.length" class="empty-state">
        <el-empty description="暂无任务" size="small" />
      </div>

      <div v-else class="task-list">
        <div v-for="task in project.tasks" :key="task.id" class="task-item">
          <div class="task-main">
            <el-checkbox
              :model-value="task.status === 'COMPLETED'"
              @change="toggleComplete(task)"
            />
            <div class="task-info">
              <h4 :class="{ completed: task.status === 'COMPLETED' }">{{ task.title }}</h4>
              <div class="task-meta">
                <el-tag size="small" :type="taskPriorityType(task.priority) as any">
                  {{ taskPriorityLabel(task.priority) }}
                </el-tag>
                <el-tag v-if="task.dueDate" size="small" type="success">
                  <el-icon><Calendar /></el-icon>
                  {{ new Date(task.dueDate).toLocaleDateString('zh-CN') }}
                </el-tag>
                <el-tag size="small" type="default">
                  {{ statusLabel(task.status) }}
                </el-tag>
              </div>
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 编辑对话框 -->
    <el-dialog v-model="editDialogVisible" title="编辑项目" width="500px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="名称">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status">
            <el-option label="进行中" value="ACTIVE" />
            <el-option label="暂停" value="ON_HOLD" />
            <el-option label="已完成" value="COMPLETED" />
            <el-option label="已取消" value="CANCELLED" />
          </el-select>
        </el-form-item>
        <el-form-item label="目标日期">
          <el-date-picker v-model="form.targetDate" type="date" style="width: 100%" />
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
.project-detail-container {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 20px;
}

.project-info {
  margin-bottom: 20px;
}

.project-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.project-header h1 {
  margin: 0 0 8px;
  font-size: 1.5rem;
  color: #333;
}

.project-desc {
  color: #666;
  font-size: 0.95rem;
  margin: 0;
}

.project-header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.project-meta {
  display: flex;
  gap: 20px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
  color: #999;
  font-size: 0.85rem;
}

.project-meta span {
  display: flex;
  align-items: center;
  gap: 4px;
}

.task-section {
  margin-top: 20px;
}

.task-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}

.task-item:last-child {
  border-bottom: none;
}

.task-main {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex: 1;
}

.task-info h4 {
  margin: 0 0 4px;
  font-size: 0.95rem;
}

.task-info h4.completed {
  text-decoration: line-through;
  color: #999;
}

.task-meta {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.empty-state {
  padding: 40px 0;
  text-align: center;
}
</style>
