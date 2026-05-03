<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useGtdStore } from '@/stores/gtd'
import { ElMessageBox, ElMessage } from 'element-plus'

const gtdStore = useGtdStore()

const dialogVisible = ref(false)
const editDialogVisible = ref(false)
const form = ref({
  name: '',
  description: '',
  icon: '',
})
const editingContext = ref<any>(null)

onMounted(() => {
  gtdStore.fetchContexts()
})

const openCreateDialog = () => {
  form.value = { name: '', description: '', icon: '' }
  dialogVisible.value = true
}

const openEditDialog = (ctx: any) => {
  editingContext.value = ctx
  form.value = {
    name: ctx.name,
    description: ctx.description || '',
    icon: ctx.icon || '',
  }
  editDialogVisible.value = true
}

const handleCreate = async () => {
  const result = await gtdStore.createContext?.({
    name: form.value.name,
    description: form.value.description || undefined,
    icon: form.value.icon || undefined,
  })
  if (result?.success) {
    dialogVisible.value = false
    ElMessage.success('上下文创建成功')
    gtdStore.fetchContexts()
  }
}

const handleEdit = async () => {
  if (!editingContext.value) return
  const result = await gtdStore.updateContext?.(editingContext.value.id, {
    name: form.value.name,
    description: form.value.description || undefined,
    icon: form.value.icon || undefined,
  })
  if (result?.success) {
    editDialogVisible.value = false
    editingContext.value = null
    ElMessage.success('上下文更新成功')
    gtdStore.fetchContexts()
  }
}

const handleDelete = async (ctx: any) => {
  try {
    await ElMessageBox.confirm(`确定要删除上下文「${ctx.name}」吗？`, '确认删除', { type: 'warning' })
    const result = await gtdStore.deleteContext?.(ctx.id)
    if (result?.success) {
      ElMessage.success('上下文已删除')
      gtdStore.fetchContexts()
    }
  } catch { /* cancelled */ }
}

const iconMap: Record<string, string> = {
  '电脑': 'Monitor',
  '电话': 'Phone',
  '外出': 'TakeawayBox',
  '家里': 'HomeFilled',
  '办公室': 'OfficeBuilding',
  '购物': 'ShoppingCart',
}
</script>

<template>
  <div class="contexts-container">
    <div class="page-header">
      <div>
        <h1>上下文管理</h1>
        <p class="text-muted">根据地点、工具或情况分类任务</p>
      </div>
      <el-button type="primary" icon="Plus" @click="openCreateDialog">添加上下文</el-button>
    </div>

    <!-- 加载状态 -->
    <div v-if="gtdStore.isLoading" class="loading-state">
      <el-skeleton :rows="3" animated />
    </div>

    <!-- 空状态 -->
    <div v-else-if="gtdStore.contexts.length === 0" class="empty-state">
      <el-empty description="还没有上下文，开始创建吧！" />
    </div>

    <!-- 上下文列表面板 -->
    <div v-else class="context-list">
      <el-row :gutter="20">
        <el-col
          v-for="ctx in gtdStore.contexts"
          :key="ctx.id"
          :xs="24"
          :sm="12"
          :md="8"
          :lg="6"
        >
          <el-card class="context-card" shadow="hover">
            <div class="context-header">
              <el-avatar :size="48" shape="square" style="background: #e6f7ff; color: #1890ff;">
                <el-icon size="24"><component :is="iconMap[ctx.icon || ''] || 'Grid'" /></el-icon>
              </el-avatar>
              <div class="context-info">
                <h3>{{ ctx.name }}</h3>
                <p>{{ ctx._count?.tasks || 0 }} 个任务</p>
              </div>
            </div>
            <p v-if="ctx.description" class="context-desc">{{ ctx.description }}</p>
            <div class="context-actions">
              <el-button text size="small" icon="Edit" @click="openEditDialog(ctx)">编辑</el-button>
              <el-button text size="small" icon="Delete" type="danger" @click="handleDelete(ctx)">删除</el-button>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 创建上下文对话框 -->
    <el-dialog v-model="dialogVisible" title="添加上下文" width="450px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="名称" required>
          <el-input v-model="form.name" placeholder="如：电脑、电话、外出..." />
        </el-form-item>
        <el-form-item label="图标">
          <el-select v-model="form.icon" placeholder="选择图标" clearable>
            <el-option label="电脑" value="电脑">
              <el-icon><Monitor /></el-icon> 电脑
            </el-option>
            <el-option label="电话" value="电话">
              <el-icon><Phone /></el-icon> 电话
            </el-option>
            <el-option label="外出" value="外出">
              <el-icon><TakeawayBox /></el-icon> 外出
            </el-option>
            <el-option label="家里" value="家里">
              <el-icon><HomeFilled /></el-icon> 家里
            </el-option>
            <el-option label="办公室" value="办公室">
              <el-icon><OfficeBuilding /></el-icon> 办公室
            </el-option>
            <el-option label="购物" value="购物">
              <el-icon><ShoppingCart /></el-icon> 购物
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="描述这个上下文..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>

    <!-- 编辑上下文对话框 -->
    <el-dialog v-model="editDialogVisible" title="编辑上下文" width="450px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="名称">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="图标">
          <el-select v-model="form.icon" placeholder="选择图标" clearable>
            <el-option label="电脑" value="电脑" />
            <el-option label="电话" value="电话" />
            <el-option label="外出" value="外出" />
            <el-option label="家里" value="家里" />
            <el-option label="办公室" value="办公室" />
            <el-option label="购物" value="购物" />
          </el-select>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" />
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
.contexts-container {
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

.context-card {
  margin-bottom: 20px;
}

.context-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 12px;
}

.context-info h3 {
  margin: 0 0 4px;
  font-size: 1.05rem;
  color: #333;
}

.context-info p {
  margin: 0;
  color: #999;
  font-size: 0.85rem;
}

.context-desc {
  color: #666;
  font-size: 0.9rem;
  margin: 0 0 12px;
  line-height: 1.5;
}

.context-actions {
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
