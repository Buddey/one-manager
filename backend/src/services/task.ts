import { prisma } from '../app'
import { NotFoundError } from '../middleware/error'

export class TaskService {
  /**
   * 获取任务列表
   */
  async findAll(userId: string, filters?: {
    status?: string[]
    priority?: string[]
    projectId?: string
    contextId?: string
    tagIds?: string[]
    search?: string
    dueDateFrom?: string
    dueDateTo?: string
  }) {
    // 基础权限：该用户创建或指派的任务
    const where: any = {
      OR: [
        { userId },
        { assigneeId: userId },
      ],
    }

    if (filters) {
      if (filters.status?.length) {
        where.status = { in: filters.status }
      }
      if (filters.priority?.length) {
        where.priority = { in: filters.priority }
      }
      if (filters.projectId) {
        where.projectId = filters.projectId
      }
      if (filters.contextId) {
        where.contextId = filters.contextId
      }
      if (filters.tagIds?.length) {
        where.tags = {
          some: {
            tagId: { in: filters.tagIds },
          },
        }
      }
      if (filters.search) {
        where.AND = [
          {
            OR: [
              { title: { contains: filters.search } },
              { description: { contains: filters.search } },
            ],
          },
        ]
      }
      if (filters.dueDateFrom || filters.dueDateTo) {
        where.dueDate = {}
        if (filters.dueDateFrom) {
          where.dueDate.gte = new Date(filters.dueDateFrom)
        }
        if (filters.dueDateTo) {
          where.dueDate.lte = new Date(filters.dueDateTo)
        }
      }
    }

    return prisma.task.findMany({
      where,
      include: {
        tags: {
          include: { tag: true },
        },
        user: {
          select: { id: true, username: true, name: true, avatar: true },
        },
        project: {
          select: { id: true, name: true },
        },
        context: {
          select: { id: true, name: true },
        },
        assignee: {
          select: { id: true, username: true, name: true, avatar: true },
        },
      },
      orderBy: [
        { createdAt: 'desc' },
      ],
    })
  }

  /**
   * 获取单个任务
   */
  async findById(userId: string, taskId: string) {
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        OR: [
          { userId },
          { assigneeId: userId },
        ],
      },
      include: {
        tags: {
          include: { tag: true },
        },
        user: {
          select: { id: true, username: true, name: true, avatar: true },
        },
        project: {
          select: { id: true, name: true },
        },
        context: {
          select: { id: true, name: true },
        },
        assignee: {
          select: { id: true, username: true, name: true, avatar: true },
        },
      },
    })

    if (!task) {
      throw new NotFoundError('任务未找到')
    }

    return task
  }

  /**
   * 创建任务
   */
  async create(userId: string, data: {
    title: string
    description?: string
    status?: string
    priority?: string
    dueDate?: string
    isRecurring?: boolean
    recurrenceRule?: string
    projectId?: string
    contextId?: string
    waitingFor?: string
    nextAction?: string
    tagIds?: string[]
    assigneeId?: string
  }) {
    const { tagIds, ...taskData } = data

    const task = await prisma.task.create({
      data: {
        ...taskData,
        dueDate: taskData.dueDate ? new Date(taskData.dueDate) : undefined,
        userId,
        tags: tagIds?.length
          ? {
              create: tagIds.map(tagId => ({ tagId })),
            }
          : undefined,
      },
      include: {
        tags: {
          include: { tag: true },
        },
        user: {
          select: { id: true, username: true, name: true, avatar: true },
        },
        project: {
          select: { id: true, name: true },
        },
        context: {
          select: { id: true, name: true },
        },
        assignee: {
          select: { id: true, username: true, name: true, avatar: true },
        },
      },
    })

    return task
  }

  /**
   * 更新任务
   */
  async update(userId: string, taskId: string, data: {
    title?: string
    description?: string
    status?: string
    priority?: string
    dueDate?: string
    completedAt?: string
    isRecurring?: boolean
    recurrenceRule?: string
    projectId?: string
    contextId?: string
    waitingFor?: string
    nextAction?: string
    tagIds?: string[]
    assigneeId?: string
  }) {
    // 检查任务是否存在（创建者或指派人可更新）
    const existing = await prisma.task.findFirst({
      where: {
        id: taskId,
        OR: [
          { userId },
          { assigneeId: userId },
        ],
      },
    })

    if (!existing) {
      throw new NotFoundError('任务未找到')
    }

    const { tagIds, ...updateData } = data

    // 如果提供了标签，先删除旧的标签关联
    if (tagIds) {
      await prisma.taskTag.deleteMany({ where: { taskId } })
    }

    const task = await prisma.task.update({
      where: { id: taskId },
      data: {
        ...updateData,
        dueDate: updateData.dueDate ? new Date(updateData.dueDate) : undefined,
        completedAt: 'completedAt' in updateData
          ? (updateData.completedAt ? new Date(updateData.completedAt) : null)
          : undefined,
        tags: tagIds
          ? {
              create: tagIds.map(tagId => ({ tagId })),
            }
          : undefined,
      },
      include: {
        tags: {
          include: { tag: true },
        },
        user: {
          select: { id: true, username: true, name: true, avatar: true },
        },
        project: {
          select: { id: true, name: true },
        },
        context: {
          select: { id: true, name: true },
        },
        assignee: {
          select: { id: true, username: true, name: true, avatar: true },
        },
      },
    })

    return task
  }

  /**
   * 删除任务
   */
  async delete(userId: string, taskId: string) {
    const existing = await prisma.task.findFirst({
      where: { id: taskId, userId },
    })

    if (!existing) {
      throw new NotFoundError('任务未找到')
    }

    await prisma.task.delete({ where: { id: taskId } })
    return { success: true }
  }

  /**
   * 获取统计概览
   */
  async getStats(userId: string) {
    const userTasks = { OR: [{ userId }, { assigneeId: userId }] }
    const [inboxCount, nextActionCount, waitingCount, scheduledCount, completedCount, totalCount] = await Promise.all([
      prisma.task.count({ where: { ...userTasks, status: 'INBOX' } }),
      prisma.task.count({ where: { ...userTasks, status: 'NEXT_ACTION' } }),
      prisma.task.count({ where: { ...userTasks, status: 'WAITING' } }),
      prisma.task.count({ where: { ...userTasks, status: 'SCHEDULED' } }),
      prisma.task.count({ where: { ...userTasks, status: 'COMPLETED' } }),
      prisma.task.count({ where: userTasks }),
    ])

    return {
      inboxCount,
      nextActionCount,
      waitingCount,
      scheduledCount,
      completedCount,
      totalCount,
    }
  }
}

export const taskService = new TaskService()
