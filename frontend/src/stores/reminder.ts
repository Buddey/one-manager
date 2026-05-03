import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

export interface ReminderItem {
  id: string
  title: string
  dueDate: string | null
  status: string
  priority: string
  projectName: string | null
}

interface RemindersData {
  overdue: ReminderItem[]
  dueToday: ReminderItem[]
  dueTomorrow: ReminderItem[]
  dueThisWeek: ReminderItem[]
}

export const useReminderStore = defineStore('reminder', () => {
  const reminders = ref<RemindersData>({
    overdue: [],
    dueToday: [],
    dueTomorrow: [],
    dueThisWeek: [],
  })
  const loading = ref(false)
  let pollTimer: ReturnType<typeof setInterval> | null = null

  // 徽章数 = 过期 + 今日到期
  const badgeCount = computed(() =>
    reminders.value.overdue.length + reminders.value.dueToday.length
  )

  const fetchReminders = async () => {
    try {
      const res = await axios.get('/api/reminders')
      reminders.value = res.data
    } catch {
      // silent fail — 用户可能未登录
    }
  }

  const startPolling = () => {
    fetchReminders()
    if (pollTimer) return
    pollTimer = setInterval(fetchReminders, 60_000)
  }

  const stopPolling = () => {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  return {
    reminders,
    loading,
    badgeCount,
    fetchReminders,
    startPolling,
    stopPolling,
  }
})
