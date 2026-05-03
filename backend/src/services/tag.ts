import { prisma } from '../app'
import { NotFoundError } from '../middleware/error'

export class TagService {
  /**
   * 获取标签列表
   */
  async findAll(userId: string) {
    return prisma.tag.findMany({
      where: { userId },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
      orderBy: { name: 'asc' },
    })
  }

  /**
   * 获取单个标签
   */
  async findById(userId: string, tagId: string) {
    const tag = await prisma.tag.findFirst({
      where: { id: tagId, userId },
      include: {
        _count: {
          select: { tasks: true },
        },
        tasks: {
          include: { task: true },
        },
      },
    })

    if (!tag) {
      throw new NotFoundError('标签未找到')
    }

    return tag
  }

  /**
   * 创建标签
   */
  async create(userId: string, data: {
    name: string
    color?: string
  }) {
    return prisma.tag.create({
      data: { ...data, userId },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    })
  }

  /**
   * 更新标签
   */
  async update(userId: string, tagId: string, data: {
    name?: string
    color?: string
  }) {
    const existing = await prisma.tag.findFirst({
      where: { id: tagId, userId },
    })

    if (!existing) {
      throw new NotFoundError('标签未找到')
    }

    return prisma.tag.update({
      where: { id: tagId },
      data,
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    })
  }

  /**
   * 删除标签
   */
  async delete(userId: string, tagId: string) {
    const existing = await prisma.tag.findFirst({
      where: { id: tagId, userId },
    })

    if (!existing) {
      throw new NotFoundError('标签未找到')
    }

    await prisma.tag.delete({ where: { id: tagId } })
    return { success: true }
  }
}

export const tagService = new TagService()
