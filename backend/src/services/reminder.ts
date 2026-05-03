import { prisma } from '../app'

export interface ReminderItem {
  id: string
  title: string
  dueDate: string | null
  status: string
  priority: string
  projectName: string | null
}

export interface RemindersResult {
  overdue: ReminderItem[]
  dueToday: ReminderItem[]
  dueTomorrow: ReminderItem[]
  dueThisWeek: ReminderItem[]
}

export class ReminderService {
  /**
   * 获取用户的所有提醒，按过期/今日/明日/本周分类
   */
  async getReminders(userId: string): Promise<RemindersResult> {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000)
    const startOfTomorrow = new Date(endOfToday)
    const endOfTomorrow = new Date(startOfTomorrow.getTime() + 24 * 60 * 60 * 1000)

    // 本周结束（周日）
    const dayOfWeek = now.getDay() // 0=周日
    const endOfWeek = new Date(startOfToday)
    endOfWeek.setDate(endOfWeek.getDate() + (dayOfWeek === 0 ? 0 : 7 - dayOfWeek) + 1) // 下周一 00:00 = 本周日 24:00

    // 查询所有未完成且有截止日期的任务
    const tasks = await prisma.task.findMany({
      where: {
        OR: [{ userId }, { assigneeId: userId }],
        completedAt: null,
        status: { not: 'COMPLETED' },
        dueDate: { not: null },
      },
      select: {
        id: true,
        title: true,
        dueDate: true,
        status: true,
        priority: true,
        project: { select: { name: true } },
      },
      orderBy: { dueDate: 'asc' },
    })

    const result: RemindersResult = {
      overdue: [],
      dueToday: [],
      dueTomorrow: [],
      dueThisWeek: [],
    }

    for (const task of tasks) {
      const due = new Date(task.dueDate!)
      const item: ReminderItem = {
        id: task.id,
        title: task.title,
        dueDate: task.dueDate!.toISOString(),
        status: task.status,
        priority: task.priority,
        projectName: task.project?.name || null,
      }

      if (due < startOfToday) {
        result.overdue.push(item)
      } else if (due >= startOfToday && due < endOfToday) {
        result.dueToday.push(item)
      } else if (due >= endOfToday && due < endOfTomorrow) {
        result.dueTomorrow.push(item)
      } else if (due >= endOfTomorrow && due < endOfWeek) {
        result.dueThisWeek.push(item)
      }
    }

    return result
  }
}

export const reminderService = new ReminderService()
