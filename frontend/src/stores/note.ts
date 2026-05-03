import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Ref } from 'vue'
import axios from 'axios'
import type { AxiosError } from 'axios'

interface Note {
  id: string
  title: string
  content: string | null
  userId: string
  user?: { id: string; username: string; name: string | null; avatar: string | null }
  createdAt: string
  updatedAt: string
  outgoingLinks?: { id: string; target: { id: string; title: string } }[]
  incomingLinks?: { id: string; source: { id: string; title: string } }[]
}

interface GraphNode {
  id: string
  title: string
}

interface GraphEdge {
  sourceId: string
  targetId: string
}

interface GraphData {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export const useNoteStore = defineStore('note', () => {
  const notes: Ref<Note[]> = ref([])
  const isLoading: Ref<boolean> = ref(false)
  const error: Ref<string | null> = ref(null)

  const setError = (err: string | null) => { error.value = err }
  const clearError = () => { error.value = null }

  const fetchNotes = async (search?: string) => {
    isLoading.value = true
    error.value = null
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ''
      const response = await axios.get(`/api/notes${params}`)
      notes.value = response.data
      return { success: true, data: response.data } as const
    } catch (err) {
      const axErr = err as AxiosError<{ message: string }>
      error.value = axErr.response?.data?.message || '获取笔记列表失败'
      return { success: false, error: error.value } as const
    } finally {
      isLoading.value = false
    }
  }

  const fetchNoteById = async (id: string) => {
    isLoading.value = true
    error.value = null
    try {
      const response = await axios.get(`/api/notes/${id}`)
      return { success: true, data: response.data as Note } as const
    } catch (err) {
      const axErr = err as AxiosError<{ message: string }>
      error.value = axErr.response?.data?.message || '获取笔记失败'
      return { success: false, error: error.value } as const
    } finally {
      isLoading.value = false
    }
  }

  const createNote = async (data: { title: string; content?: string }) => {
    isLoading.value = true
    error.value = null
    try {
      const response = await axios.post('/api/notes', data)
      notes.value.unshift(response.data)
      return { success: true, data: response.data as Note } as const
    } catch (err) {
      const axErr = err as AxiosError<{ message: string }>
      error.value = axErr.response?.data?.message || '创建笔记失败'
      return { success: false, error: error.value } as const
    } finally {
      isLoading.value = false
    }
  }

  const updateNote = async (id: string, data: { title?: string; content?: string }) => {
    isLoading.value = true
    error.value = null
    try {
      const response = await axios.put(`/api/notes/${id}`, data)
      const idx = notes.value.findIndex(n => n.id === id)
      if (idx !== -1) notes.value[idx] = response.data
      return { success: true, data: response.data as Note } as const
    } catch (err) {
      const axErr = err as AxiosError<{ message: string }>
      error.value = axErr.response?.data?.message || '更新笔记失败'
      return { success: false, error: error.value } as const
    } finally {
      isLoading.value = false
    }
  }

  const deleteNote = async (id: string) => {
    isLoading.value = true
    error.value = null
    try {
      await axios.delete(`/api/notes/${id}`)
      notes.value = notes.value.filter(n => n.id !== id)
      return { success: true } as const
    } catch (err) {
      const axErr = err as AxiosError<{ message: string }>
      error.value = axErr.response?.data?.message || '删除笔记失败'
      return { success: false, error: error.value } as const
    } finally {
      isLoading.value = false
    }
  }

  const fetchGraph = async () => {
    isLoading.value = true
    error.value = null
    try {
      const response = await axios.get('/api/notes/graph')
      return { success: true, data: response.data as GraphData } as const
    } catch (err) {
      const axErr = err as AxiosError<{ message: string }>
      error.value = axErr.response?.data?.message || '获取笔记图谱失败'
      return { success: false, error: error.value } as const
    } finally {
      isLoading.value = false
    }
  }

  return {
    notes, isLoading, error,
    setError, clearError,
    fetchNotes, fetchNoteById, createNote, updateNote, deleteNote, fetchGraph,
  }
})
