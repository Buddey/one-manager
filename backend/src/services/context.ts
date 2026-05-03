import { prisma } from '../app'
import { NotFoundError } from '../middleware/error'

export class ContextService {
  /**
   * 获取上下文列表
   */
  async findAll(userId: string) {
    return prisma.context.findMany({
      where: { userId },
      include: {
        _count: {
          select: { tasks: true },
        },
        tasks: {
          where: { status: { notIn: ['COMPLETED', 'DELETED'] } },
          select: {
            id: true,
            title: true,
            status: true,
            priority: true,
            dueDate: true,
          },
          orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
          take: 5,
        },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  /**
   * 获取单个上下文
   */
  async findById(userId: string, contextId: string) {
    const context = await prisma.context.findFirst({
      where: { id: contextId, userId },
      include: {
        _count: {
          select: { tasks: true },
        },
        tasks: {
          include: {
            tags: { include: { tag: true } },
            project: { select: { id: true, name: true } },
          },
          orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
        },
      },
    })

    if (!context) {
      throw new NotFoundError('上下文未找到')
    }

    return context
  }

  /**
   * 创建上下文
   */
  async create(userId: string, data: {
    name: string
    description?: string
    icon?: string
  }) {
    return prisma.context.create({
      data: { ...data, userId },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    })
  }

  /**
   * 更新上下文
   */
  async update(userId: string, contextId: string, data: {
    name?: string
    description?: string
    icon?: string
  }) {
    const existing = await prisma.context.findFirst({
      where: { id: contextId, userId },
    })

    if (!existing) {
      throw new NotFoundError('上下文未找到')
    }

    return prisma.context.update({
      where: { id: contextId },
      data,
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    })
  }

  /**
   * 删除上下文
   */
  async delete(userId: string, contextId: string) {
    const existing = await prisma.context.findFirst({
      where: { id: contextId, userId },
    })

    if (!existing) {
      throw new NotFoundError('上下文未找到')
    }

    await prisma.context.delete({ where: { id: contextId } })
    return { success: true }
  }
}

export const contextService = new ContextService()
