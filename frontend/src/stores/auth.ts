import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Ref } from 'vue'
import axios from 'axios'
import type { AxiosError } from 'axios'

interface User {
  id: string
  email: string
  username: string
  name: string | null
  avatar: string | null
  createdAt: string
  updatedAt: string
  _count?: {
    tasks: number
  }
}

interface LoginCredentials {
  email: string
  password: string
}

interface RegisterData extends LoginCredentials {
  username: string
  name?: string
}

interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  error: string | null
}

export const useAuthStore = defineStore('auth', () => {
  // 状态
  const user: Ref<User | null> = ref(null)
  const token: Ref<string | null> = ref(localStorage.getItem('token'))
  const isLoading: Ref<boolean> = ref(false)
  const error: Ref<string | null> = ref(null)

  // 计算属性
  const isAuthenticated = computed(() => !!token.value && !!user.value)
  const currentUser = computed(() => user.value)

  // 初始化时从本地存储恢复token
  if (token.value) {
    // TODO: 验证token并获取用户信息
    axios.defaults.headers.common['Authorization'] = `Bearer ${token.value}`
  }

  // 操作
  const setToken = (newToken: string | null) => {
    token.value = newToken
    if (newToken) {
      localStorage.setItem('token', newToken)
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
    } else {
      localStorage.removeItem('token')
      delete axios.defaults.headers.common['Authorization']
    }
  }

  const setUser = (userData: User | null) => {
    user.value = userData
  }

  const setError = (err: string | null) => {
    error.value = err
  }

  const clearError = () => {
    error.value = null
  }

  // 登录
  const login = async (credentials: LoginCredentials) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.post('/api/auth/login', credentials)
      const { token: authToken, user: userData } = response.data

      setToken(authToken)
      setUser(userData)

      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '登录失败，请检查网络连接'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  // 注册
  const register = async (userData: RegisterData) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await axios.post('/api/auth/register', userData)
      const { token: authToken, user: userResponse } = response.data

      setToken(authToken)
      setUser(userResponse)

      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      error.value = axiosError.response?.data?.message || '注册失败，请检查输入信息'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  // 登出
  const logout = async () => {
    isLoading.value = true

    try {
      await axios.post('/api/auth/logout')
    } catch (err) {
      // 即使API调用失败也清除本地状态
      console.warn('登出API调用失败，但已清除本地状态:', err)
    } finally {
      setToken(null)
      setUser(null)
      isLoading.value = false
    }
  }

  // 获取当前用户信息
  const fetchCurrentUser = async () => {
    if (!token.value) return { success: false }

    isLoading.value = true
    error.value = null

    try {
      const response = await axios.get('/api/auth/me')
      setUser(response.data)
      return { success: true, data: response.data }
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      if (axiosError.response?.status === 401) {
        // token无效，清除登录状态
        setToken(null)
        setUser(null)
      }
      error.value = axiosError.response?.data?.message || '获取用户信息失败'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  // 清除错误
  const clearAuthError = () => {
    error.value = null
  }

  return {
    // 状态
    user,
    token,
    isLoading,
    error,

    // 计算属性
    isAuthenticated,
    currentUser,

    // 操作
    login,
    register,
    logout,
    fetchCurrentUser,
    setToken,
    setUser,
    setError,
    clearError: clearAuthError,
  }
})