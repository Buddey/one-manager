import { Router } from 'express'
import { noteService } from '../services/note'
import { authenticateToken } from '../middleware/auth'
import { createNoteValidator, updateNoteValidator } from '../validators/note'
import { validationResult } from 'express-validator'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { Response } from 'express'

const router = Router()
router.use(authenticateToken)

// GET /api/notes - 列表（所有人可见）
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const search = req.query.search as string | undefined
    const notes = await noteService.findAll(search)
    res.json(notes)
  } catch (err: any) {
    res.status(500).json({ error: 'InternalServerError', message: '获取笔记列表失败' })
  }
})

// GET /api/notes/graph - 图谱（所有人可见，定义在 :id 之前）
router.get('/graph', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const graph = await noteService.getGraph()
    res.json(graph)
  } catch (err: any) {
    res.status(500).json({ error: 'InternalServerError', message: '获取笔记图谱失败' })
  }
})

// GET /api/notes/:id - 单篇笔记（所有人可见）
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const note = await noteService.findById(req.params.id)
    res.json(note)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '获取笔记失败',
    })
  }
})

// POST /api/notes - 创建
router.post('/', createNoteValidator, async (req: AuthenticatedRequest, res: Response) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    res.status(400).json({ error: 'ValidationError', message: '输入验证失败', details: errors.array() })
    return
  }
  try {
    const note = await noteService.create(req.user!.id, req.body)
    res.status(201).json(note)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '创建笔记失败',
    })
  }
})

// PUT /api/notes/:id - 更新
router.put('/:id', updateNoteValidator, async (req: AuthenticatedRequest, res: Response) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    res.status(400).json({ error: 'ValidationError', message: '输入验证失败', details: errors.array() })
    return
  }
  try {
    const note = await noteService.update(req.user!.id, req.params.id, req.body)
    res.json(note)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '更新笔记失败',
    })
  }
})

// DELETE /api/notes/:id - 删除
router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await noteService.delete(req.user!.id, req.params.id)
    res.json(result)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '删除笔记失败',
    })
  }
})

export default router
