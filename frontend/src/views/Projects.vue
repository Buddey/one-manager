<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useGtdStore } from '@/stores/gtd'
import { useRouter } from 'vue-router'
import { ElMessageBox, ElMessage } from 'element-plus'

const gtdStore = useGtdStore()
const router = useRouter()

const dialogVisible = ref(false)
const editDialogVisible = ref(false)
const form = ref({
  name: '',
  description: '',
  status: 'ACTIVE',
  targetDate: null as string | null,
})
const editingProject = ref<any>(null)

onMounted(() => {
  gtdStore.fetchProjects()
})

const openCreateDialog = () => {
  form.value = { name: '', description: '', status: 'ACTIVE', targetDate: null }
  dialogVisible.value = true
}

const openEditDialog = (project: any) => {
  editingProject.value = project
  form.value = {
    name: project.name,
    description: project.description || '',
    status: project.status || 'ACTIVE',
    targetDate: project.targetDate || null,
  }
  editDialogVisible.value = true
}

const handleCreate = async () => {
  const result = await gtdStore.createProject({
    name: form.value.name,
    description: form.value.description || undefined,
    status: form.value.status,
    targetDate: form.value.targetDate || undefined,
  })
  if (result.success) {
    dialogVisible.value = false
    ElMessage.success('项目创建成功')
  }
}

const handleEdit = async () => {
  if (!editingProject.value) return
  const result = await (gtdStore as any).updateProject(editingProject.value.id, {
    name: form.value.name,
    description: form.value.description || undefined,
    status: form.value.status,
    targetDate: form.value.targetDate || undefined,
  })
  if (result.success) {
    editDialogVisible.value = false
    editingProject.value = null
    ElMessage.success('项目更新成功')
    gtdStore.fetchProjects()
  }
}

const handleDelete = async (project: any) => {
  try {
    await ElMessageBox.confirm(`确定要删除项目「${project.name}」吗？`, '确认删除', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    await gtdStore.deleteProject?.(project.id)
    ElMessage.success('项目已删除')
    gtdStore.fetchProjects()
  } catch {
    // 取消操作
  }
}

const statusMap: Record<string, { label: string; type: string }> = {
  ACTIVE: { label: '进行中', type: 'success' },
  ON_HOLD: { label: '暂停', type: 'warning' },
  COMPLETED: { label: '已完成', type: 'info' },
  CANCELLED: { label: '已取消', type: 'danger' },
}
</script>

<template>
  <div class="projects-container">
    <div class="page-header">
      <div>
        <h1>项目管理</h1>
        <p class="text-muted">管理需要多个步骤才能完成的任务</p>
      </div>
      <el-button type="primary" icon="Plus" @click="openCreateDialog">新建项目</el-button>
    </div>

    <!-- 加载状态 -->
    <div v-if="gtdStore.isLoading" class="loading-state">
      <el-skeleton :rows="3" animated />
    </div>

    <!-- 空状态 -->
    <div v-else-if="gtdStore.projects.length === 0" class="empty-state">
      <el-empty description="还没有项目，开始创建吧！" />
    </div>

    <!-- 项目列表 -->
    <div v-else class="project-grid">
      <el-row :gutter="20">
        <el-col
          v-for="project in gtdStore.projects"
          :key="project.id"
          :xs="24"
          :sm="12"
          :md="8"
          :lg="6"
        >
          <el-card class="project-card" shadow="hover" @click="router.push(`/projects/${project.id}`)">
            <div class="project-header">
              <h3 class="project-name">{{ project.name }}</h3>
              <el-tag :type="statusMap[project.status]?.type as any" size="small">
                {{ statusMap[project.status]?.label || project.status }}
              </el-tag>
            </div>
            <p v-if="project.description" class="project-desc">{{ project.description }}</p>
            <div class="project-stats">
              <span><el-icon><Document /></el-icon> {{ project._count?.tasks || 0 }} 个任务</span>
              <span v-if="project.targetDate">
                <el-icon><Calendar /></el-icon> {{ new Date(project.targetDate).toLocaleDateString('zh-CN') }}
              </span>
            </div>
            <div class="project-actions" @click.stop>
              <el-button text size="small" icon="Edit" @click="openEditDialog(project)">编辑</el-button>
              <el-button text size="small" icon="Delete" type="danger" @click="handleDelete(project)">删除</el-button>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 创建项目对话框 -->
    <el-dialog v-model="dialogVisible" title="新建项目" width="500px">
      <el-form :model="form" label-width="80px" :rules="{
        name: [
          { required: true, message: '请输入项目名称', trigger: 'blur' },
          { min: 1, max: 100, message: '项目名称长度在1-100个字符之间', trigger: 'blur' }
        ]
      }">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="项目名称" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="项目描述" />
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
          <el-date-picker v-model="form.targetDate" type="date" placeholder="选择日期" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>

    <!-- 编辑项目对话框 -->
    <el-dialog v-model="editDialogVisible" title="编辑项目" width="500px">
      <el-form :model="form" label-width="80px" :rules="{
        name: [
          { required: true, message: '请输入项目名称', trigger: 'blur' },
          { min: 1, max: 100, message: '项目名称长度在1-100个字符之间', trigger: 'blur' }
        ]
      }">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="项目名称" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="项目描述" />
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
          <el-date-picker v-model="form.targetDate" type="date" placeholder="选择日期" style="width: 100%" />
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
.projects-container {
  max-width: 1200px;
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

.project-grid {
  margin-top: 20px;
}

.project-card {
  margin-bottom: 20px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.project-card:hover {
  transform: translateY(-2px);
}

.project-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.project-name {
  margin: 0;
  font-size: 1.1rem;
  color: #333;
}

.project-desc {
  color: #666;
  font-size: 0.9rem;
  margin: 0 0 12px;
  line-height: 1.5;
}

.project-stats {
  display: flex;
  gap: 16px;
  color: #999;
  font-size: 0.85rem;
}

.project-stats span {
  display: flex;
  align-items: center;
  gap: 4px;
}

.project-actions {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
  display: flex;
  gap: 8px;
}

.loading-state {
  padding: 20px 0;
}

.empty-state {
  padding: 60px 0;
  text-align: center;
}
</style>
