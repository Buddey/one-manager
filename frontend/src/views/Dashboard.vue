<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useGtdStore } from '@/stores/gtd'
import { useAuthStore } from '@/stores/auth'
import { ElMessage } from 'element-plus'

const gtdStore = useGtdStore()
const authStore = useAuthStore()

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

const toggleComplete = async (task: any) => {
  if (task.status === 'COMPLETED') {
    await gtdStore.updateTask(task.id, { status: 'INBOX', completedAt: null })
  } else {
    await gtdStore.completeTask(task.id)
  }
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
  }
}

onMounted(() => {
  gtdStore.fetchAllData()
})
</script>

<template>
  <div class="dashboard-container">
    <div class="dashboard-header">
      <h1>欢迎回来，{{ authStore.currentUser?.name || authStore.currentUser?.username || '用户' }}！</h1>
      <p>今天是 {{ new Date().toLocaleDateString('zh-CN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) }}</p>
    </div>

    <div class="dashboard-stats">
      <el-row :gutter="20">
        <el-col :xs="24" :sm="12" :md="6" :lg="6">
          <el-card class="stat-card" shadow="hover">
            <div class="stat-content">
              <div class="stat-icon inbox">
                <el-icon size="24"><MessageBox /></el-icon>
              </div>
              <div class="stat-info">
                <h3>{{ gtdStore.inboxTasks.length }}</h3>
                <p>收件箱</p>
              </div>
            </div>
          </el-card>
        </el-col>

        <el-col :xs="24" :sm="12" :md="6" :lg="6">
          <el-card class="stat-card" shadow="hover">
            <div class="stat-content">
              <div class="stat-icon next">
                <el-icon size="24"><Check /></el-icon>
              </div>
              <div class="stat-info">
                <h3>{{ gtdStore.nextActionTasks.length }}</h3>
                <p>下一步行动</p>
              </div>
            </div>
          </el-card>
        </el-col>

        <el-col :xs="24" :sm="12" :md="6" :lg="6">
          <el-card class="stat-card" shadow="hover">
            <div class="stat-content">
              <div class="stat-icon waiting">
                <el-icon size="24"><Clock /></el-icon>
              </div>
              <div class="stat-info">
                <h3>{{ gtdStore.waitingTasks.length }}</h3>
                <p>等待清单</p>
              </div>
            </div>
          </el-card>
        </el-col>

        <el-col :xs="24" :sm="12" :md="6" :lg="6">
          <el-card class="stat-card" shadow="hover">
            <div class="stat-content">
              <div class="stat-icon project">
                <el-icon size="24"><Folder /></el-icon>
              </div>
              <div class="stat-info">
                <h3>{{ gtdStore.activeProjects.length }}</h3>
                <p>活跃项目</p>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <div class="dashboard-content">
      <el-row :gutter="20">
        <el-col :xs="24" :lg="16">
          <el-card class="recent-tasks" shadow="never">
            <template #header>
              <div class="card-header">
                <h3>最近任务</h3>
                <el-button type="primary" text @click="$router.push('/inbox')">
                  查看全部
                </el-button>
              </div>
            </template>

            <div v-if="gtdStore.isLoading" class="loading">
              <el-skeleton :rows="3" animated />
            </div>

            <div v-else-if="gtdStore.tasks.length === 0" class="empty-state">
              <el-empty description="暂无任务" />
              <el-button type="primary" @click="$router.push('/inbox')">
                创建第一个任务
              </el-button>
            </div>

            <div v-else class="task-list">
              <div
                v-for="task in gtdStore.tasks.slice(0, 5)"
                :key="task.id"
                class="task-item"
              >
                <div class="task-main">
                  <el-checkbox :model-value="task.status === 'COMPLETED'" @change="toggleComplete(task)" />
                  <div class="task-info">
                    <h4 :class="{ completed: task.status === 'COMPLETED' }">{{ task.title }}</h4>
                    <p v-if="task.description" class="task-desc">{{ task.description }}</p>
                    <div class="task-meta">
                      <el-tag
                        size="small"
                        :type="task.priority === 'HIGH' ? 'danger' : task.priority === 'MEDIUM' ? 'warning' : 'info'"
                      >
                        {{ task.priority === 'HIGH' ? '高' : task.priority === 'MEDIUM' ? '中' : '低' }}
                      </el-tag>
                      <span v-if="task.dueDate" class="due-date">
                        <el-icon><Calendar /></el-icon>
                        {{ new Date(task.dueDate).toLocaleDateString('zh-CN') }}
                      </span>
                      <el-tag v-if="task.project?.name" size="small" type="primary">
                        <el-icon><Folder /></el-icon> {{ task.project.name }}
                      </el-tag>
                      <el-tag v-if="task.context?.name" size="small">
                        {{ task.context.name }}
                      </el-tag>
                    </div>
                  </div>
                </div>
                <div class="task-actions">
                  <el-button type="text" size="small" @click="openEditDialog(task)">编辑</el-button>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>

        <el-col :xs="24" :lg="8">
          <el-card class="quick-actions" shadow="never">
            <template #header>
              <h3>快速操作</h3>
            </template>

            <div class="action-buttons">
              <el-button type="primary" icon="Plus" @click="$router.push('/inbox')" style="width: 100%; margin-bottom: 10px;">
                快速添加任务
              </el-button>
              <el-button icon="FolderAdd" @click="$router.push('/projects')" style="width: 100%; margin-bottom: 10px;">
                创建新项目
              </el-button>
              <el-button icon="Setting" @click="$router.push('/contexts')" style="width: 100%; margin-bottom: 10px;">
                管理上下文
              </el-button>
              <el-button icon="Check" @click="$router.push('/next-actions')" style="width: 100%; margin-bottom: 10px;">
                下一步行动
              </el-button>
              <el-button icon="View" @click="$router.push('/waiting')" style="width: 100%;">
                查看等待清单
              </el-button>
            </div>
          </el-card>

          <el-card class="upcoming-tasks" shadow="never" style="margin-top: 20px;">
            <template #header>
              <h3>即将到期</h3>
            </template>

            <div v-if="gtdStore.tasks.filter(t => t.dueDate && !t.completedAt).length === 0" class="empty-state">
              <el-empty description="没有即将到期的任务" size="small" />
            </div>

            <div v-else class="upcoming-list">
              <div
                v-for="task in gtdStore.tasks
                  .filter(t => t.dueDate && !t.completedAt)
                  .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
                  .slice(0, 3)"
                :key="task.id"
                class="upcoming-item"
              >
                <div class="upcoming-info">
                  <h4>{{ task.title }}</h4>
                  <p class="due-date">
                    <el-icon><Calendar /></el-icon>
                    截止: {{ new Date(task.dueDate!).toLocaleDateString('zh-CN') }}
                  </p>
                </div>
                <el-button type="text" size="small" @click="$router.push(`/tasks/${task.id}`)">处理</el-button>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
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
</template>

<style scoped>
.dashboard-container {
  padding: 20px;
}

.dashboard-header {
  margin-bottom: 30px;
}

.dashboard-header h1 {
  font-size: 1.8rem;
  color: #333;
  margin-bottom: 8px;
}

.dashboard-header p {
  color: #666;
  font-size: 1rem;
}

.stat-card {
  margin-bottom: 20px;
}

.stat-content {
  display: flex;
  align-items: center;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
}

.stat-icon.inbox {
  background-color: #e6f7ff;
  color: #1890ff;
}

.stat-icon.next {
  background-color: #f6ffed;
  color: #52c41a;
}

.stat-icon.waiting {
  background-color: #fff7e6;
  color: #fa8c16;
}

.stat-icon.project {
  background-color: #f9f0ff;
  color: #722ed1;
}

.stat-info h3 {
  font-size: 1.5rem;
  margin: 0;
  color: #333;
}

.stat-info p {
  margin: 4px 0 0;
  color: #666;
  font-size: 0.9rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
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
  flex: 1;
}

.task-info {
  margin-left: 12px;
}

.task-info h4 {
  margin: 0 0 4px;
  font-size: 1rem;
}

.task-info h4.completed {
  text-decoration: line-through;
  color: #999;
}

.task-desc {
  margin: 4px 0;
  color: #666;
  font-size: 0.9rem;
}

.task-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.due-date {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #999;
  font-size: 0.85rem;
}

.upcoming-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}

.upcoming-item:last-child {
  border-bottom: none;
}

.upcoming-info h4 {
  margin: 0 0 4px;
  font-size: 0.95rem;
}

.empty-state {
  text-align: center;
  padding: 20px 0;
}

.loading {
  padding: 20px 0;
}

.action-buttons {
  display: flex;
  flex-direction: column;
}
</style>