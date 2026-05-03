import { prisma } from '../app'
import { NotFoundError } from '../middleware/error'

export class ProjectService {
  /**
   * 获取项目列表
   */
  async findAll(userId: string) {
    return prisma.project.findMany({
      where: { userId },
      include: {
        _count: {
          select: { tasks: true },
        },
        tasks: {
          where: { status: { not: 'COMPLETED' } },
          select: {
            id: true,
            title: true,
            status: true,
            priority: true,
            dueDate: true,
          },
          orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
          take: 10,
        },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  /**
   * 获取单个项目
   */
  async findById(userId: string, projectId: string) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
      include: {
        _count: {
          select: { tasks: true },
        },
        tasks: {
          include: {
            tags: { include: { tag: true } },
            context: { select: { id: true, name: true } },
          },
          orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
        },
      },
    })

    if (!project) {
      throw new NotFoundError('项目未找到')
    }

    return project
  }

  /**
   * 创建项目
   */
  async create(userId: string, data: {
    name: string
    description?: string
    status?: string
    targetDate?: string
  }) {
    return prisma.project.create({
      data: {
        ...data,
        targetDate: data.targetDate ? new Date(data.targetDate) : undefined,
        userId,
      },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    })
  }

  /**
   * 更新项目
   */
  async update(userId: string, projectId: string, data: {
    name?: string
    description?: string
    status?: string
    targetDate?: string
    completedAt?: string
  }) {
    const existing = await prisma.project.findFirst({
      where: { id: projectId, userId },
    })

    if (!existing) {
      throw new NotFoundError('项目未找到')
    }

    return prisma.project.update({
      where: { id: projectId },
      data: {
        ...data,
        targetDate: data.targetDate ? new Date(data.targetDate) : undefined,
        completedAt: data.completedAt ? new Date(data.completedAt) : undefined,
      },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    })
  }

  /**
   * 删除项目
   */
  async delete(userId: string, projectId: string) {
    const existing = await prisma.project.findFirst({
      where: { id: projectId, userId },
    })

    if (!existing) {
      throw new NotFoundError('项目未找到')
    }

    await prisma.project.delete({ where: { id: projectId } })
    return { success: true }
  }
}

export const projectService = new ProjectService()
