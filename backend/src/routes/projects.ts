import { Router } from 'express'
import { projectService } from '../services/project'
import { authenticateToken } from '../middleware/auth'
import { createProjectValidator, updateProjectValidator } from '../validators/project'
import { validationResult } from 'express-validator'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { Response } from 'express'

const router = Router()

// 所有项目路由都需要认证
router.use(authenticateToken)

// GET /api/projects - 获取项目列表
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const projects = await projectService.findAll(req.user!.id)
    res.json(projects)
  } catch (err: any) {
    res.status(500).json({
      error: 'InternalServerError',
      message: '获取项目列表失败',
    })
  }
})

// GET /api/projects/:id - 获取单个项目
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const project = await projectService.findById(req.user!.id, req.params.id)
    res.json(project)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '获取项目失败',
    })
  }
})

// POST /api/projects - 创建项目
router.post('/', createProjectValidator, async (req: AuthenticatedRequest, res: Response) => {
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
    const project = await projectService.create(req.user!.id, req.body)
    res.status(201).json(project)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '创建项目失败',
    })
  }
})

// PUT /api/projects/:id - 更新项目
router.put('/:id', updateProjectValidator, async (req: AuthenticatedRequest, res: Response) => {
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
    const project = await projectService.update(req.user!.id, req.params.id, req.body)
    res.json(project)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '更新项目失败',
    })
  }
})

// DELETE /api/projects/:id - 删除项目
router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await projectService.delete(req.user!.id, req.params.id)
    res.json(result)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '删除项目失败',
    })
  }
})

export default router
