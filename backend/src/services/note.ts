import { prisma } from '../app'
import { NotFoundError } from '../middleware/error'

export class NoteService {
  /**
   * 从 Markdown 内容中解析 [[wiki-link]] 标题
   */
  private parseWikiTitles(content: string): string[] {
    const regex = /\[\[([^\]]+)\]\]/g
    const titles: string[] = []
    let match
    while ((match = regex.exec(content)) !== null) {
      titles.push(match[1].trim())
    }
    return [...new Set(titles)]
  }

  /**
   * 根据标题批量查询笔记 ID（跨用户查询，支持 wiki-link 跨用户链接）
   */
  private async resolveNoteTitles(titles: string[]): Promise<Map<string, string>> {
    if (titles.length === 0) return new Map()
    const notes = await prisma.note.findMany({
      where: { title: { in: titles } },
      select: { id: true, title: true },
    })
    const map = new Map<string, string>()
    for (const note of notes) {
      map.set(note.title.toLowerCase(), note.id)
    }
    return map
  }

  /**
   * 重建笔记的出站链接（删除旧链接，根据当前内容创建新链接）
   */
  private async rebuildLinks(noteId: string, content: string | null | undefined) {
    await prisma.noteLink.deleteMany({ where: { sourceId: noteId } })

    if (!content) return

    const linkedTitles = this.parseWikiTitles(content)
    const titleToId = await this.resolveNoteTitles(linkedTitles)

    const linksToCreate: { sourceId: string; targetId: string }[] = []
    for (const title of linkedTitles) {
      const targetId = titleToId.get(title.toLowerCase())
      if (targetId && targetId !== noteId) {
        linksToCreate.push({ sourceId: noteId, targetId })
      }
    }

    if (linksToCreate.length > 0) {
      await prisma.noteLink.createMany({ data: linksToCreate })
    }
  }

  /**
   * 获取笔记列表（所有用户笔记可见）
   */
  async findAll(search?: string) {
    const where: any = {}
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { content: { contains: search } },
      ]
    }
    return prisma.note.findMany({
      where,
      include: {
        user: { select: { id: true, username: true, name: true, avatar: true } },
      },
      orderBy: { updatedAt: 'desc' },
    })
  }

  /**
   * 获取单篇笔记（所有用户笔记可见）
   */
  async findById(noteId: string) {
    const note = await prisma.note.findFirst({
      where: { id: noteId },
      include: {
        user: { select: { id: true, username: true, name: true, avatar: true } },
        outgoingLinks: {
          include: { target: { select: { id: true, title: true } } },
        },
        incomingLinks: {
          include: { source: { select: { id: true, title: true } } },
        },
      },
    })
    if (!note) throw new NotFoundError('笔记未找到')
    return note
  }

  /**
   * 创建笔记
   */
  async create(userId: string, data: { title: string; content?: string }) {
    const note = await prisma.note.create({
      data: { title: data.title, content: data.content, userId },
    })
    if (data.content) {
      await this.rebuildLinks(note.id, data.content)
    }
    return this.findById(note.id)
  }

  /**
   * 更新笔记（仅创建者可编辑）
   */
  async update(userId: string, noteId: string, data: { title?: string; content?: string }) {
    const existing = await prisma.note.findFirst({ where: { id: noteId, userId } })
    if (!existing) throw new NotFoundError('笔记未找到')

    await prisma.note.update({
      where: { id: noteId },
      data: {
        title: data.title !== undefined ? data.title : undefined,
        content: data.content !== undefined ? data.content : undefined,
      },
    })

    if (data.content !== undefined) {
      await this.rebuildLinks(noteId, data.content)
    }

    return this.findById(noteId)
  }

  /**
   * 删除笔记（仅创建者可删除）
   */
  async delete(userId: string, noteId: string) {
    const existing = await prisma.note.findFirst({ where: { id: noteId, userId } })
    if (!existing) throw new NotFoundError('笔记未找到')
    await prisma.note.delete({ where: { id: noteId } })
    return { success: true }
  }

  /**
   * 获取图谱数据（所有用户笔记可见）
   */
  async getGraph() {
    const notes = await prisma.note.findMany({
      select: { id: true, title: true },
    })

    const links = await prisma.noteLink.findMany({
      select: { sourceId: true, targetId: true },
    })

    return {
      nodes: notes,
      edges: links,
    }
  }
}

export const noteService = new NoteService()
