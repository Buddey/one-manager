import { Router } from 'express'
import { taskService } from '../services/task'
import { authenticateToken } from '../middleware/auth'
import { createTaskValidator, updateTaskValidator } from '../validators/task'
import { validationResult } from 'express-validator'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { Response } from 'express'

const router = Router()

// 所有任务路由都需要认证
router.use(authenticateToken)

// GET /api/tasks - 获取任务列表
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const filters = {
      status: req.query.status ? (req.query.status as string).split(',') : undefined,
      priority: req.query.priority ? (req.query.priority as string).split(',') : undefined,
      projectId: req.query.projectId as string | undefined,
      contextId: req.query.contextId as string | undefined,
      tagIds: req.query.tagIds ? (req.query.tagIds as string).split(',') : undefined,
      search: req.query.search as string | undefined,
      dueDateFrom: req.query.dueDateFrom as string | undefined,
      dueDateTo: req.query.dueDateTo as string | undefined,
    }

    const tasks = await taskService.findAll(req.user!.id, filters)
    res.json(tasks)
  } catch (err: any) {
    res.status(500).json({
      error: 'InternalServerError',
      message: '获取任务列表失败',
    })
  }
})

// GET /api/tasks/stats - 获取任务统计
router.get('/stats', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await taskService.getStats(req.user!.id)
    res.json(stats)
  } catch (err: any) {
    res.status(500).json({
      error: 'InternalServerError',
      message: '获取任务统计失败',
    })
  }
})

// GET /api/tasks/:id - 获取单个任务
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const task = await taskService.findById(req.user!.id, req.params.id)
    res.json(task)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '获取任务失败',
    })
  }
})

// POST /api/tasks - 创建任务
router.post('/', createTaskValidator, async (req: AuthenticatedRequest, res: Response) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    res.status(400).json({
      error: 'ValidationError',
      message: '输入验证失败',
      details: errors.array(),
    })
    return
  }

  try {
    const task = await taskService.create(req.user!.id, req.body)
    res.status(201).json(task)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '创建任务失败',
    })
  }
})

// PUT /api/tasks/:id - 更新任务
router.put('/:id', updateTaskValidator, async (req: AuthenticatedRequest, res: Response) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    res.status(400).json({
      error: 'ValidationError',
      message: '输入验证失败',
      details: errors.array(),
    })
    return
  }

  try {
    const task = await taskService.update(req.user!.id, req.params.id, req.body)
    res.json(task)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '更新任务失败',
    })
  }
})

// DELETE /api/tasks/:id - 删除任务
router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await taskService.delete(req.user!.id, req.params.id)
    res.json(result)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '删除任务失败',
    })
  }
})

export default router
