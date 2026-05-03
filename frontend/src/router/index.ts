import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

// 路由配置
const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: {
      requiresAuth: false,
      requiresGuest: true,
      title: '登录 - 壹系统',
    },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/Register.vue'),
    meta: {
      requiresAuth: false,
      requiresGuest: true,
      title: '注册 - 壹系统',
    },
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: {
          title: '仪表板 - 壹系统',
        },
      },
      {
        path: 'inbox',
        name: 'Inbox',
        component: () => import('@/views/Inbox.vue'),
        meta: {
          title: '收件箱 - 壹系统',
        },
      },
      {
        path: 'projects',
        name: 'Projects',
        component: () => import('@/views/Projects.vue'),
        meta: {
          title: '项目管理 - 壹系统',
        },
      },
      {
        path: 'projects/:id',
        name: 'ProjectDetail',
        component: () => import('@/views/ProjectDetail.vue'),
        meta: {
          title: '项目详情 - 壹系统',
        },
      },
      {
        path: 'contexts',
        name: 'Contexts',
        component: () => import('@/views/Contexts.vue'),
        meta: {
          title: '上下文管理 - 壹系统',
        },
      },
      {
        path: 'waiting',
        name: 'Waiting',
        component: () => import('@/views/Waiting.vue'),
        meta: {
          title: '等待清单 - 壹系统',
        },
      },
      {
        path: 'completed',
        name: 'Completed',
        component: () => import('@/views/Completed.vue'),
        meta: {
          title: '已完成 - 壹系统',
        },
      },
      {
        path: 'next-actions',
        name: 'NextActions',
        component: () => import('@/views/NextActions.vue'),
        meta: {
          title: '下一步行动 - 壹系统',
        },
      },
      {
        path: 'tasks/:id',
        name: 'TaskDetail',
        component: () => import('@/views/TaskDetail.vue'),
        meta: {
          title: '任务详情 - 壹系统',
        },
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/Profile.vue'),
        meta: {
          title: '个人资料 - 壹系统',
        },
      },
      {
        path: 'admin',
        name: 'Admin',
        component: () => import('@/views/Admin.vue'),
        meta: {
          title: '数据库管理 - 壹系统',
        },
      },
      {
        path: 'admin/users',
        name: 'UserManagement',
        component: () => import('@/views/UserManagement.vue'),
        meta: {
          title: '用户管理 - 壹系统',
        },
      },
      // 笔记模块
      {
        path: 'notes',
        name: 'NoteList',
        component: () => import('@/views/notes/NoteList.vue'),
        meta: { title: '笔记 - 壹系统' },
      },
      {
        path: 'notes/graph',
        name: 'NoteGraph',
        component: () => import('@/views/notes/NoteGraph.vue'),
        meta: { title: '笔记图谱 - 壹系统' },
      },
      {
        path: 'notes/:id',
        name: 'NoteDetail',
        component: () => import('@/views/notes/NoteDetail.vue'),
        meta: { title: '笔记详情 - 壹系统' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: {
      title: '页面未找到 - 壹系统',
    },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// 路由守卫 - 身份验证
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  const isAuthenticated = !!token

  // 设置页面标题
  if (to.meta.title) {
    document.title = to.meta.title as string
  }

  // 检查是否需要认证
  if (to.meta.requiresAuth && !isAuthenticated) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
    return
  }

  // 检查是否仅允许未登录用户访问
  if (to.meta.requiresGuest && isAuthenticated) {
    next({ name: 'Dashboard' })
    return
  }

  next()
})

export default router
