<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'

const users = ref<any[]>([])
const loading = ref(false)
const searchQuery = ref('')

const fetchUsers = async () => {
  loading.value = true
  try {
    const res = await axios.get('/api/admin/users')
    users.value = res.data
  } catch {
    ElMessage.error('加载用户列表失败')
  } finally {
    loading.value = false
  }
}

const deleteUser = async (id: string, username: string) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除用户「${username}」吗？该用户的所有数据将被永久删除。`,
      '确认删除',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    )
    await axios.delete(`/api/admin/users/${id}`)
    ElMessage.success('用户已删除')
    fetchUsers()
  } catch {
    // cancelled
  }
}

const filteredUsers = computed(() => {
  if (!searchQuery.value) return users.value
  const q = searchQuery.value.toLowerCase()
  return users.value.filter(
    (u) =>
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.name && u.name.toLowerCase().includes(q))
  )
})

const formatDate = (d: string | null) => {
  if (!d) return '-'
  return new Date(d).toLocaleString('zh-CN')
}

onMounted(fetchUsers)

</script>

<template>
  <div class="user-mgmt">
    <div class="page-header">
      <h1>用户管理</h1>
      <p class="text-muted">管理系统中的所有用户</p>
    </div>

    <el-card shadow="never">
      <div class="toolbar">
        <el-input
          v-model="searchQuery"
          placeholder="搜索用户名、邮箱或姓名..."
          clearable
          prefix-icon="Search"
          style="width: 320px"
        />
        <span class="record-count">共 {{ filteredUsers.length }} 条记录</span>
      </div>

      <el-table :data="filteredUsers" v-loading="loading" stripe size="small" style="width: 100%">
        <el-table-column prop="username" label="用户名" width="140" />
        <el-table-column prop="email" label="邮箱" width="220" />
        <el-table-column prop="name" label="姓名" width="140" />
        <el-table-column label="创建时间" width="170">
          <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="任务" width="60" align="center">
          <template #default="{ row }">{{ row._count?.tasks || 0 }}</template>
        </el-table-column>
        <el-table-column label="项目" width="60" align="center">
          <template #default="{ row }">{{ row._count?.projects || 0 }}</template>
        </el-table-column>
        <el-table-column label="上下文" width="70" align="center">
          <template #default="{ row }">{{ row._count?.contexts || 0 }}</template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button
              text
              size="small"
              type="danger"
              @click="deleteUser(row.id, row.username)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
export default defineComponent({ name: 'UserManagement' })
</script>

<style scoped>
.user-mgmt {
  max-width: 1100px;
  margin: 0 auto;
}
.page-header {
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
.toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}
.record-count {
  color: #999;
  font-size: 0.85rem;
}
</style>
