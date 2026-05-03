import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Ref } from 'vue'
import axios from 'axios'
import type { AxiosError } from 'axios'

// 类型定义
interface Task {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: Priority
  dueDate: string | null
  completedAt: string | null
  isRecurring: boolean
  recurrenceRule: string | null
  userId: string
  user: { id: string; username: string; name: string | null; avatar: string | null }
  assigneeId: string | null
  assignee: { id: string; username: string; name: string | null; avatar: string | null } | null
  projectId: string | null
  contextId: string | null
  waitingFor: string | null
  nextAction: string | null
  tags: Tag[]
  createdAt: string
  updatedAt: string
}

interface Project {
  id: string
  name: string
  description: string | null
  status: ProjectStatus
  targetDate: string | null
  completedAt: string | null
  userId: string
  tasks: Task[]
  createdAt: string
  updatedAt: string
}

interface Context {
  id: string
  name: string
  description: string | null
  icon: string | null
  userId: string
  tasks: Task[]
  createdAt: string
  updatedAt: string
}

interface Tag {
  id: string
  name: string
  color: string | null
  userId: string
  createdAt: string
  updatedAt: string
}

interface User {
  id: string
  username: string
  name: string | null
  avatar: string | null
}

type TaskStatus = 'INBOX' | 'NEXT_ACTION' | 'WAITING' | 'SCHEDULED' | 'SOMEDAY' | 'COMPLETED' | 'DELETED'
type ProjectStatus = 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED'
type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

interface TaskFilters {
  status?: TaskStatus[]
  priority?: Priority[]
  projectId?: string
  contextId?: string
  tagIds?: string[]
  search?: string
  dueDateFrom?: string
  dueDateTo?: string
}

interface GtdState {
  tasks: Task[]
  projects: Project[]
  contexts: Context[]
  tags: Tag[]
  isLoading: boolean
  error: string | null
  currentFilters: TaskFilters
}

export const useGtdStore = defineStore('gtd', () => {
  // 状态
  const tasks: Ref<Task[]> = ref([])
  const projects: Ref<Project[]> = ref([])
  const contexts: Ref<Context[]> = ref([])
  const tags: Ref<Tag[]> = ref([])
  const users: Ref<User[]> = ref([])
  const isLoading: Ref<boolean> = ref(false)
  const error: Ref<string | null> = ref(null)
  const currentFilters: Ref<TaskFilters> = ref({})

  // 计算属性
  const inboxTasks = computed(() => tasks.value.filter(task => task.status === 'INBOX'))
  const nextActionTasks = computed(() => tasks.value.filter(task => task.status === 'NEXT_ACTION'))
  const waitingTasks = computed(() => tasks.value.filter(task => task.status === 'WAITING'))
  const scheduledTasks = computed(() => tasks.value.filter(task => task.status === 'SCHEDULED'))
  const somedayTasks = computed(() => tasks.value.filter(task => task.status === 'SOMEDAY'))
  const completedTasks = computed(() => tasks.value.filter(task => task.status === 'COMPLETED'))

  const activeProjects = computed(() => projects.value.filter(project => project.status === 'ACTIVE'))
  const onHoldProjects = computed(() => projects.value.filter(project => project.status === 'ON_HOLD'))
  const completedProjects = computed(() => projects.value.filter(project => project.status === 'COMPLETED'))

  const filteredTasks = computed(() => {
    let filtered = [...tasks.value]

    if (currentFilters.value.status?.length) {
      filtered = filtered.filter(task => currentFilters.value.status!.includes(task.status))
    }

    if (currentFilters.value.priority?.length) {
      filtered = filtered.filter(task => currentFilters.value.priority!.includes(task.priority))
    }

    if (currentFilters.value.projectId) {
      filtered = filtered.filter(task => task.projectId === currentFilters.value.projectId)
    }

    if (currentFilters.value.contextId) {
      filtered = filtered.filter(task => task.contextId === currentFilters.value.contextId)
    }

    if (currentFilters.value.tagIds?.length) {
      filtered = filtered.filter(task =>
        task.tags.some(tag => currentFilters.value.tagIds!.includes(tag.id))
      )
    }

    if (currentFilters.value.search) {
      const searchLower = currentFilters.value.search.toLowerCase()
      filtered = filtered.filter(task =>
        task.title.toLowerCase().includes(searchLower) ||
        (task.description && task.description.toLowerCase().includes(searchLower))
      )
    }

    if (currentFilters.value.dueDateFrom) {
      filtered = filtered.filter(task =>
        task.dueDate && task.dueDate >= currentFilters.value.dueDateFrom!
      )
    }

    if (currentFilters.value.dueDateTo) {
      filtered = filtered.filter(task =>
        task.dueDate && task.dueDate <= currentFilters.value.dueDateTo!
      )
    }

    return filtered
  })

  // 工具函数
  const setError = (err: string | null) => {
    error.value = err
  }

  const clearError = () => {
    error.value = null
  }

  // 任务操作
  const fetchTasks = async (filters?: TaskFilters) => {
    isLoading.value = true
    error.value = null

    try {
      const params = new URLSearchParams()
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            if (Array.isArray(value)) {
              value.forEach(v => params.append(key, v))
            } else {
              params.append(key, value)
            }
          }
        })
      }

      const response = await axios.get(`/api/tasks?${params.toString()}`)
      tasks.value = response.data
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '获取任务失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const createTask = async (taskData: Partial<Task>) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.post('/api/tasks', taskData)
      tasks.value.push(response.data)
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '创建任务失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const updateTask = async (id: string, updates: Partial<Task>) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.put(`/api/tasks/${id}`, updates)
      const index = tasks.value.findIndex(task => task.id === id)
      if (index !== -1) {
        tasks.value[index] = response.data
      }
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '更新任务失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const deleteTask = async (id: string) => {
    isLoading.value = true
    error.value = null

    try {
      await axios.delete(`/api/tasks/${id}`)
      tasks.value = tasks.value.filter(task => task.id !== id)
      return { success: true }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '删除任务失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const completeTask = async (id: string) => {
    return updateTask(id, {
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
    })
  }

  const moveTask = async (id: string, newStatus: TaskStatus) => {
    return updateTask(id, { status: newStatus })
  }

  const fetchTaskById = async (id: string) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.get(`/api/tasks/${id}`)
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '获取任务失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  // 项目操作
  const fetchProjects = async () => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.get('/api/projects')
      projects.value = response.data
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '获取项目失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const createProject = async (projectData: Partial<Project>) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.post('/api/projects', projectData)
      projects.value.push(response.data)
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '创建项目失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  // 更新项目
  const updateProject = async (id: string, data: Partial<Project>) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.put(`/api/projects/${id}`, data)
      const index = projects.value.findIndex(p => p.id === id)
      if (index !== -1) {
        projects.value[index] = response.data
      }
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '更新项目失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const deleteProject = async (id: string) => {
    isLoading.value = true
    error.value = null

    try {
      await axios.delete(`/api/projects/${id}`)
      projects.value = projects.value.filter(p => p.id !== id)
      return { success: true }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '删除项目失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  // 上下文操作
  const fetchContexts = async () => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.get('/api/contexts')
      contexts.value = response.data
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '获取上下文失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const createContext = async (data: Partial<Context>) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.post('/api/contexts', data)
      contexts.value.push(response.data)
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '创建上下文失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const updateContext = async (id: string, data: Partial<Context>) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.put(`/api/contexts/${id}`, data)
      const index = contexts.value.findIndex(c => c.id === id)
      if (index !== -1) {
        contexts.value[index] = response.data
      }
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '更新上下文失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const deleteContext = async (id: string) => {
    isLoading.value = true
    error.value = null

    try {
      await axios.delete(`/api/contexts/${id}`)
      contexts.value = contexts.value.filter(c => c.id !== id)
      return { success: true }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '删除上下文失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  // 标签操作
  const fetchTags = async () => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.get('/api/tags')
      tags.value = response.data
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '获取标签失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const createTag = async (data: Partial<Tag>) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.post('/api/tags', data)
      tags.value.push(response.data)
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '创建标签失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const updateTag = async (id: string, data: Partial<Tag>) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.put(`/api/tags/${id}`, data)
      const index = tags.value.findIndex(t => t.id === id)
      if (index !== -1) {
        tags.value[index] = response.data
      }
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '更新标签失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const deleteTag = async (id: string) => {
    isLoading.value = true
    error.value = null

    try {
      await axios.delete(`/api/tags/${id}`)
      tags.value = tags.value.filter(t => t.id !== id)
      return { success: true }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '删除标签失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  const fetchUsers = async () => {
    try {
      const response = await axios.get('/api/users')
      users.value = response.data
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '获取用户列表失败'
      return { success: false, error: error.value }
    }
  }

  // 过滤操作
  const setFilters = (filters: TaskFilters) => {
    currentFilters.value = { ...currentFilters.value, ...filters }
  }

  const clearFilters = () => {
    currentFilters.value = {}
  }

  // 批量获取所有数据
  const fetchAllData = async () => {
    isLoading.value = true
    error.value = null

    try {
      await Promise.all([
        fetchTasks(),
        fetchProjects(),
        fetchContexts(),
        fetchTags(),
        fetchUsers(),
      ])
      return { success: true }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '获取数据失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  return {
    // 状态
    tasks,
    projects,
    contexts,
    tags,
    users,
    isLoading,
    error,
    currentFilters,

    // 计算属性
    inboxTasks,
    nextActionTasks,
    waitingTasks,
    scheduledTasks,
    somedayTasks,
    completedTasks,
    activeProjects,
    onHoldProjects,
    completedProjects,
    filteredTasks,

    // 操作
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    completeTask,
    moveTask,
    fetchTaskById,
    fetchProjects,
    createProject,
    updateProject,
    deleteProject,
    fetchContexts,
    createContext,
    updateContext,
    deleteContext,
    fetchTags,
    createTag,
    updateTag,
    deleteTag,
    fetchUsers,
    setFilters,
    clearFilters,
    fetchAllData,
    setError,
    clearError,
  }
})