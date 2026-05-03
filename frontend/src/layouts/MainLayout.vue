<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useReminderStore } from '@/stores/reminder'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const reminderStore = useReminderStore()

const isCollapsed = ref(false)
const drawerVisible = ref(false)
const reminderVisible = ref(false)

const reminderGroups = computed(() => [
  { key: 'overdue', label: '已过期', icon: 'WarningFilled', color: 'var(--el-color-danger)', items: reminderStore.reminders.overdue },
  { key: 'dueToday', label: '今日到期', icon: 'Clock', color: 'var(--el-color-warning)', items: reminderStore.reminders.dueToday },
  { key: 'dueTomorrow', label: '明日到期', icon: 'Timer', color: 'var(--el-color-primary)', items: reminderStore.reminders.dueTomorrow },
  { key: 'dueThisWeek', label: '本周到期', icon: 'Calendar', color: 'var(--el-color-info)', items: reminderStore.reminders.dueThisWeek },
])

const priorityType = (p: string) => {
  switch (p) {
    case 'URGENT': return 'danger'
    case 'HIGH': return 'warning'
    case 'MEDIUM': return 'primary'
    default: return 'info'
  }
}

// 启动提醒轮询
onMounted(() => {
  reminderStore.startPolling()
})
onUnmounted(() => {
  reminderStore.stopPolling()
})

const gtdItems = [
  { path: '/dashboard', icon: 'Odometer', label: '仪表板' },
  { path: '/inbox', icon: 'MessageBox', label: '收件箱' },
  { path: '/projects', icon: 'Folder', label: '项目' },
  { path: '/contexts', icon: 'Grid', label: '上下文' },
  { path: '/next-actions', icon: 'Check', label: '下一步行动' },
  { path: '/waiting', icon: 'Clock', label: '等待清单' },
  { path: '/completed', icon: 'Finished', label: '已完成' },
]

const adminItems = [
  { path: '/admin', icon: 'Monitor', label: '数据库管理' },
  { path: '/admin/users', icon: 'User', label: '用户管理' },
]

const noteItems = [
  { path: '/notes', icon: 'Notebook', label: '所有笔记' },
  { path: '/notes/graph', icon: 'Share', label: '笔记图谱' },
]

const handleLogout = async () => {
  await authStore.logout()
  router.push('/login')
}

const userDisplayName = computed(() => {
  return authStore.currentUser?.name || authStore.currentUser?.username || '用户'
})

const handleReminderClick = (item: any) => {
  reminderVisible.value = false
  router.push(`/tasks/${item.id}`)
}
</script>

<template>
  <div class="app-layout" :class="{ collapsed: isCollapsed }">
    <!-- 侧边栏 -->
    <aside class="sidebar">
      <div class="sidebar-header">
        <div class="logo">
          <el-icon size="24"><List /></el-icon>
          <span v-show="!isCollapsed" class="logo-text">壹系统</span>
        </div>
      </div>

      <el-menu
        :default-active="route.path"
        :collapse="isCollapsed"
        :default-openeds="['gtd-group']"
        router
        class="sidebar-menu"
        background-color="transparent"
        text-color="#bfcbd9"
        active-text-color="#409eff"
      >
        <el-sub-menu index="gtd-group">
          <template #title>
            <el-icon><List /></el-icon>
            <span>GTD 管理</span>
          </template>
          <el-menu-item v-for="item in gtdItems" :key="item.path" :index="item.path">
            <el-icon><component :is="item.icon" /></el-icon>
            <template #title>{{ item.label }}</template>
          </el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="note-group">
          <template #title>
            <el-icon><Notebook /></el-icon>
            <span>笔记管理</span>
          </template>
          <el-menu-item v-for="item in noteItems" :key="item.path" :index="item.path">
            <el-icon><component :is="item.icon" /></el-icon>
            <template #title>{{ item.label }}</template>
          </el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="admin-group">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>后台管理</span>
          </template>
          <el-menu-item v-for="item in adminItems" :key="item.path" :index="item.path">
            <el-icon><component :is="item.icon" /></el-icon>
            <template #title>{{ item.label }}</template>
          </el-menu-item>
        </el-sub-menu>
      </el-menu>

      <div class="sidebar-footer">
        <el-button text class="collapse-btn" @click="isCollapsed = !isCollapsed">
          <el-icon>
            <Fold v-if="!isCollapsed" />
            <Expand v-else />
          </el-icon>
        </el-button>
      </div>
    </aside>

    <!-- 主内容区 -->
    <div class="main-area">
      <!-- 顶部导航 -->
      <header class="topbar">
        <div class="topbar-left">
          <el-button text class="menu-btn" @click="drawerVisible = true">
            <el-icon size="20"><Operation /></el-icon>
          </el-button>
          <el-breadcrumb>
            <el-breadcrumb-item :to="{ path: '/dashboard' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item v-if="route.meta.title">
              {{ route.meta.title?.toString().replace(' - 壹系统', '') }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <div class="topbar-right">
          <!-- 提醒铃铛 -->
          <el-popover
            placement="bottom-end"
            :width="360"
            trigger="click"
            :visible="reminderVisible"
            @update:visible="reminderVisible = $event"
          >
            <template #reference>
              <el-badge
                :value="reminderStore.badgeCount"
                :hidden="reminderStore.badgeCount === 0"
                class="reminder-badge"
              >
                <el-button text class="reminder-btn" @click="reminderVisible = !reminderVisible">
                  <el-icon size="20"><Bell /></el-icon>
                </el-button>
              </el-badge>
            </template>

            <div class="reminder-panel">
              <div class="reminder-panel-header">
                <span class="reminder-panel-title">提醒</span>
              </div>
              <div class="reminder-panel-body">
                <template v-if="reminderStore.badgeCount > 0 || reminderStore.reminders.dueTomorrow.length > 0 || reminderStore.reminders.dueThisWeek.length > 0">
                  <div v-for="group in reminderGroups" :key="group.key" class="reminder-group" v-show="group.items.length > 0">
                    <div class="reminder-group-title">
                      <el-icon :size="14" :style="{ color: group.color }"><component :is="group.icon" /></el-icon>
                      <span :style="{ color: group.color }">{{ group.label }}</span>
                      <span class="reminder-group-count">{{ group.items.length }}</span>
                    </div>
                    <div class="reminder-group-items">
                      <div v-for="item in group.items.slice(0, 5)" :key="item.id" class="reminder-item" @click="handleReminderClick(item)">
                        <span class="reminder-item-title">{{ item.title }}</span>
                        <span class="reminder-item-meta">
                          <el-tag :type="priorityType(item.priority)" size="small">{{ item.priority }}</el-tag>
                          <span v-if="item.projectName" class="reminder-item-project">{{ item.projectName }}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </template>
                <el-empty v-else description="暂无提醒" :image-size="60" />
              </div>
            </div>
          </el-popover>

          <el-dropdown trigger="click">
            <span class="user-info">
              <el-avatar :size="32" :src="authStore.currentUser?.avatar || undefined" icon="UserFilled" />
              <span class="username">{{ userDisplayName }}</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="router.push('/profile')">
                  <el-icon><User /></el-icon>个人资料
                </el-dropdown-item>
                <el-dropdown-item divided @click="handleLogout">
                  <el-icon><SwitchButton /></el-icon>退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="content">
        <router-view />
      </main>
    </div>

    <!-- 手机端抽屉导航 -->
    <el-drawer
      v-model="drawerVisible"
      direction="ltr"
      size="240px"
      :with-header="false"
    >
      <div class="drawer-menu">
        <div class="drawer-header">
          <div class="logo">
            <el-icon size="24"><List /></el-icon>
            <span class="logo-text">壹系统</span>
          </div>
        </div>
        <el-menu
          :default-active="route.path"
          :default-openeds="['gtd-group', 'admin-group', 'note-group']"
          router
          @select="drawerVisible = false"
        >
          <el-sub-menu index="gtd-group">
            <template #title>
              <el-icon><List /></el-icon>
              <span>GTD 管理</span>
            </template>
            <el-menu-item v-for="item in gtdItems" :key="item.path" :index="item.path">
              <el-icon><component :is="item.icon" /></el-icon>
              <template #title>{{ item.label }}</template>
            </el-menu-item>
          </el-sub-menu>
          <el-sub-menu index="admin-group">
            <template #title>
              <el-icon><Setting /></el-icon>
              <span>后台管理</span>
            </template>
            <el-menu-item v-for="item in adminItems" :key="item.path" :index="item.path">
              <el-icon><component :is="item.icon" /></el-icon>
              <template #title>{{ item.label }}</template>
            </el-menu-item>
          </el-sub-menu>
          <el-sub-menu index="note-group">
            <template #title>
              <el-icon><Notebook /></el-icon>
              <span>笔记管理</span>
            </template>
            <el-menu-item v-for="item in noteItems" :key="item.path" :index="item.path">
              <el-icon><component :is="item.icon" /></el-icon>
              <template #title>{{ item.label }}</template>
            </el-menu-item>
          </el-sub-menu>
        </el-menu>
      </div>
    </el-drawer>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.sidebar {
  width: 220px;
  background-color: #1d1e1f;
  display: flex;
  flex-direction: column;
  transition: width 0.3s;
  flex-shrink: 0;
}

.collapsed .sidebar {
  width: 64px;
}

.sidebar-header {
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #fff;
}

.logo-text {
  font-size: 18px;
  font-weight: 600;
  white-space: nowrap;
}

.sidebar-menu {
  flex: 1;
  border-right: none;
  padding: 0 8px;
}

.sidebar-menu .el-menu-item {
  border-radius: 8px;
  margin: 2px 0;
}

.sidebar-menu .el-sub-menu .el-menu-item {
  border-radius: 6px;
  margin: 1px 0;
  padding-left: 48px !important;
}

.sidebar-footer {
  padding: 12px;
  display: flex;
  justify-content: center;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.collapse-btn {
  color: #bfcbd9;
  font-size: 16px;
}

.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: #f5f5f5;
}

.topbar {
  height: 56px;
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  flex-shrink: 0;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.menu-btn {
  display: none;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background-color 0.2s;
}

.user-info:hover {
  background-color: #f5f7fa;
}

.username {
  font-size: 14px;
  color: #333;
}

.content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

/* 手机端响应式 */
@media (max-width: 768px) {
  .sidebar {
    display: none;
  }
  .menu-btn {
    display: inline-flex;
  }
}

.drawer-menu {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #1d1e1f;
  color: #fff;
}

.drawer-header {
  padding: 20px 16px;
}

.drawer-menu .el-menu {
  background-color: transparent;
  border-right: none;
}

.drawer-menu .el-menu-item {
  color: #bfcbd9;
}

.drawer-menu .el-menu-item.is-active {
  color: #409eff;
}

/* 提醒铃铛 */
.reminder-badge {
  margin-right: 8px;
}

.reminder-btn {
  border: none;
  color: #606266;
  padding: 4px;
}

.reminder-panel {
  max-height: 440px;
  overflow-y: auto;
}

.reminder-panel-header {
  padding: 8px 0 12px;
  border-bottom: 1px solid #f0f0f0;
  font-weight: 600;
  font-size: 15px;
  color: #333;
}

.reminder-group {
  margin-top: 12px;
}

.reminder-group-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 6px;
}

.reminder-group-count {
  margin-left: auto;
  font-size: 12px;
  color: #999;
}

.reminder-group-items {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.reminder-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.15s;
}

.reminder-item:hover {
  background-color: #f5f7fa;
}

.reminder-item-title {
  font-size: 13px;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reminder-item-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}

.reminder-item-project {
  color: #999;
}
</style>
