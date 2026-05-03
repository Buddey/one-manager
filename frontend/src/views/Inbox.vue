<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useGtdStore } from '@/stores/gtd'
import { ElMessage } from 'element-plus'

const gtdStore = useGtdStore()

const newTaskTitle = ref('')
const showQuickAdd = ref(false)
const newTaskPriority = ref('MEDIUM')
const newTaskDueDate = ref(null)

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
  gtdStore.fetchTasks({ status: ['INBOX'] })
  gtdStore.fetchProjects()
  gtdStore.fetchContexts()
  gtdStore.fetchUsers()
})

async function toggleComplete(task: any) {
  if (task.status === 'COMPLETED') {
    await gtdStore.updateTask(task.id, { status: 'INBOX', completedAt: null })
  } else {
    await gtdStore.completeTask(task.id)
  }
}

async function addToInbox() {
  if (!newTaskTitle.value.trim()) return

  const result = await gtdStore.createTask({
    title: newTaskTitle.value.trim(),
    status: 'INBOX',
    priority: newTaskPriority.value,
    dueDate: newTaskDueDate.value ? new Date(newTaskDueDate.value).toISOString() : undefined,
  })

  if (result.success) {
    newTaskTitle.value = ''
    newTaskPriority.value = 'MEDIUM'
    newTaskDueDate.value = null
    showQuickAdd.value = false
    ElMessage.success('任务已添加到收件箱')
  }
}

function openEditDialog(task: any) {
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

async function handleEdit() {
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
</script>

<template>
  <div class="inbox-container">
    <div class="page-header">
      <div>
        <h1>收件箱</h1>
        <p class="text-muted">快速收集所有任务和想法</p>
      </div>
      <el-badge :value="gtdStore.inboxTasks.length" type="primary">
        <el-tag size="large">待处理</el-tag>
      </el-badge>
    </div>

    <!-- 快速添加任务 -->
    <el-card class="quick-add-card" shadow="never">
      <el-input
        v-model="newTaskTitle"
        placeholder="输入任务标题，按 Enter 快速添加到收件箱..."
        size="large"
        clearable
        @keyup.enter="addToInbox"
        @focus="showQuickAdd = true"
      >
        <template #prefix>
          <el-icon><Plus /></el-icon>
        </template>
      </el-input>
      <div v-if="showQuickAdd" class="quick-add-extras">
        <el-select v-model="newTaskPriority" placeholder="优先级" size="small" style="width: 120px">
          <el-option label="紧急" value="URGENT" />
          <el-option label="高" value="HIGH" />
          <el-option label="中" value="MEDIUM" />
          <el-option label="低" value="LOW" />
        </el-select>
        <el-date-picker
          v-model="newTaskDueDate"
          type="date"
          placeholder="截止日期"
          size="small"
          style="width: 140px"
        />
        <el-button type="primary" size="small" @click="addToInbox">添加</el-button>
      </div>
    </el-card>

    <!-- 加载状态 -->
    <div v-if="gtdStore.isLoading" class="loading-state">
      <el-skeleton :rows="5" animated />
    </div>

    <!-- 空状态 -->
    <div v-else-if="gtdStore.inboxTasks.length === 0" class="empty-state">
      <el-empty description="收件箱是空的，添加新任务吧！" />
    </div>

    <!-- 任务列表 -->
    <div v-else class="task-list">
      <el-card
        v-for="task in gtdStore.inboxTasks"
        :key="task.id"
        class="task-card"
        shadow="hover"
      >
        <div class="task-content">
          <div class="task-main">
            <el-checkbox :model-value="task.status === 'COMPLETED'" @change="toggleComplete(task)" />
            <div class="task-info">
              <h3>{{ task.title }}</h3>
              <p v-if="task.description" class="task-desc">{{ task.description }}</p>
              <div class="task-meta">
                <el-tag
                  size="small"
                  :type="task.priority === 'URGENT' ? 'danger' : task.priority === 'HIGH' ? 'warning' : task.priority === 'MEDIUM' ? 'primary' : 'info'"
                >
                  {{ task.priority === 'URGENT' ? '紧急' : task.priority === 'HIGH' ? '高' : task.priority === 'MEDIUM' ? '中' : '低' }}
                </el-tag>
                <el-tag v-if="task.dueDate" size="small" type="success">
                  <el-icon><Calendar /></el-icon>
                  {{ new Date(task.dueDate).toLocaleDateString('zh-CN') }}
                </el-tag>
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
            <el-button text size="small" @click="openEditDialog(task)" style="margin-right: 4px;">编辑</el-button>
            <el-dropdown trigger="click">
              <el-button text size="small">
                移动至 <el-icon><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="gtdStore.moveTask(task.id, 'NEXT_ACTION')">
                    <el-icon><Check /></el-icon>下一步行动
                  </el-dropdown-item>
                  <el-dropdown-item @click="gtdStore.moveTask(task.id, 'WAITING')">
                    <el-icon><Clock /></el-icon>等待清单
                  </el-dropdown-item>
                  <el-dropdown-item @click="gtdStore.moveTask(task.id, 'SCHEDULED')">
                    <el-icon><Calendar /></el-icon>已安排
                  </el-dropdown-item>
                  <el-dropdown-item @click="gtdStore.moveTask(task.id, 'SOMEDAY')">
                    <el-icon><Folder /></el-icon>将来/也许
                  </el-dropdown-item>
                  <el-dropdown-item divided @click="gtdStore.deleteTask(task.id)">
                    <el-icon><Delete /></el-icon>删除
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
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
.inbox-container {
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

.quick-add-card {
  margin-bottom: 20px;
  transition: all 0.3s;
}

.quick-add-extras {
  margin-top: 12px;
  display: flex;
  gap: 12px;
  align-items: center;
}

.loading-state {
  padding: 20px 0;
}

.empty-state {
  padding: 60px 0;
  text-align: center;
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.task-card {
  transition: all 0.2s;
}

.task-content {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.task-main {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex: 1;
}

.task-info h3 {
  margin: 0 0 4px;
  font-size: 1rem;
  color: #333;
}

.task-desc {
  margin: 4px 0;
  color: #666;
  font-size: 0.9rem;
}

.task-meta {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.task-actions {
  flex-shrink: 0;
}
</style>
