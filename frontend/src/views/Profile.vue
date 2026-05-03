<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const authStore = useAuthStore()

const activeTab = ref('profile')

const avatarUploading = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

const triggerUpload = () => {
  fileInput.value?.click()
}

const handleFileChange = async (e: Event) => {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  // 客户端校验
  if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
    ElMessage.error('仅支持 JPG/PNG/GIF/WebP 格式')
    return
  }
  if (file.size > 2 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过 2MB')
    return
  }

  avatarUploading.value = true
  try {
    const formData = new FormData()
    formData.append('avatar', file)
    const res = await axios.post('/api/auth/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    authStore.setUser(res.data)
    ElMessage.success('头像已更新')
  } catch (err: any) {
    ElMessage.error(err.response?.data?.message || '头像上传失败')
  } finally {
    avatarUploading.value = false
    target.value = '' // 清空 input 以便重复选择同一文件
  }
}

// 个人资料表单
const profileForm = reactive({
  username: authStore.currentUser?.username || '',
  name: authStore.currentUser?.name || '',
})

const updateProfileLoading = ref(false)
const handleUpdateProfile = async () => {
  updateProfileLoading.value = true
  try {
    const response = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify(profileForm),
    })
    if (response.ok) {
      const data = await response.json()
      authStore.setUser(data)
      ElMessage.success('个人资料已更新')
    } else {
      const err = await response.json()
      ElMessage.error(err.message || '更新失败')
    }
  } catch {
    ElMessage.error('网络错误')
  } finally {
    updateProfileLoading.value = false
  }
}

// 密码表单
const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const updatePasswordLoading = ref(false)
const handleUpdatePassword = async () => {
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    ElMessage.error('两次密码不一致')
    return
  }

  updatePasswordLoading.value = true
  try {
    const response = await fetch('/api/auth/password', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      }),
    })
    if (response.ok) {
      ElMessage.success('密码已更新')
      passwordForm.currentPassword = ''
      passwordForm.newPassword = ''
      passwordForm.confirmPassword = ''
    } else {
      const err = await response.json()
      ElMessage.error(err.message || '更新失败')
    }
  } catch {
    ElMessage.error('网络错误')
  } finally {
    updatePasswordLoading.value = false
  }
}
</script>

<template>
  <div class="profile-container">
    <div class="page-header">
      <h1>个人资料</h1>
      <p class="text-muted">管理您的账户信息和密码</p>
    </div>

    <el-row :gutter="20">
      <el-col :xs="24" :md="8">
        <el-card shadow="never" class="profile-card">
          <div class="profile-avatar">
            <div class="avatar-wrapper" @click="triggerUpload">
              <el-avatar :size="80" :src="authStore.currentUser?.avatar ? authStore.currentUser.avatar : undefined" icon="UserFilled" />
              <div class="avatar-overlay">
                <el-icon size="20"><Camera /></el-icon>
                <span>{{ avatarUploading ? '上传中...' : '更换头像' }}</span>
              </div>
            </div>
            <input
              ref="fileInput"
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              style="display: none"
              @change="handleFileChange"
            />
            <h2>{{ authStore.currentUser?.name || authStore.currentUser?.username }}</h2>
            <p>{{ authStore.currentUser?.email }}</p>
            <el-tag>@{{ authStore.currentUser?.username }}</el-tag>
          </div>
          <div class="profile-meta">
            <div class="meta-item">
              <span class="label">注册时间</span>
              <span class="value">{{ authStore.currentUser ? new Date(authStore.currentUser.createdAt).toLocaleDateString('zh-CN') : '-' }}</span>
            </div>
            <div class="meta-item">
              <span class="label">任务总数</span>
              <span class="value">{{ authStore.currentUser?._count?.tasks ?? '-' }}</span>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="16">
        <el-card shadow="never">
          <el-tabs v-model="activeTab">
            <el-tab-pane label="编辑资料" name="profile">
              <el-form :model="profileForm" label-width="100px">
                <el-form-item label="用户名">
                  <el-input v-model="profileForm.username" />
                </el-form-item>
                <el-form-item label="姓名">
                  <el-input v-model="profileForm.name" placeholder="选填" />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" :loading="updateProfileLoading" @click="handleUpdateProfile">
                    保存修改
                  </el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>

            <el-tab-pane label="修改密码" name="password">
              <el-form :model="passwordForm" label-width="120px">
                <el-form-item label="当前密码">
                  <el-input v-model="passwordForm.currentPassword" type="password" show-password />
                </el-form-item>
                <el-form-item label="新密码">
                  <el-input v-model="passwordForm.newPassword" type="password" show-password />
                </el-form-item>
                <el-form-item label="确认新密码">
                  <el-input v-model="passwordForm.confirmPassword" type="password" show-password />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" :loading="updatePasswordLoading" @click="handleUpdatePassword">
                    更新密码
                  </el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.profile-container {
  max-width: 1000px;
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

.profile-card {
  text-align: center;
}

.profile-avatar {
  padding: 20px 0;
}

.avatar-wrapper {
  position: relative;
  display: inline-block;
  cursor: pointer;
  border-radius: 50%;
  overflow: hidden;
}

.avatar-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  font-size: 12px;
  opacity: 0;
  transition: opacity 0.2s;
}

.avatar-wrapper:hover .avatar-overlay {
  opacity: 1;
}

.profile-avatar h2 {
  margin: 12px 0 4px;
  font-size: 1.2rem;
  color: #333;
}

.profile-avatar p {
  margin: 0 0 8px;
  color: #999;
  font-size: 0.9rem;
}

.profile-meta {
  border-top: 1px solid #f0f0f0;
  padding-top: 16px;
}

.meta-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 0.9rem;
}

.meta-item .label {
  color: #999;
}

.meta-item .value {
  color: #333;
  font-weight: 500;
}
</style>
