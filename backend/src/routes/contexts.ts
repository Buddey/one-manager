import { Router } from 'express'
import { contextService } from '../services/context'
import { authenticateToken } from '../middleware/auth'
import { validationResult } from 'express-validator'
import { body } from 'express-validator'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { Response } from 'express'

const router = Router()

// 所有上下文路由都需要认证
router.use(authenticateToken)

const createContextValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('上下文名称是必填项')
    .isLength({ min: 1, max: 50 })
    .withMessage('上下文名称长度必须在1-50个字符之间'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('描述长度不能超过200个字符'),
  body('icon')
    .optional()
    .trim(),
]

const updateContextValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('上下文名称长度必须在1-50个字符之间'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('描述长度不能超过200个字符'),
  body('icon')
    .optional()
    .trim(),
]

// GET /api/contexts - 获取上下文列表
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const contexts = await contextService.findAll(req.user!.id)
    res.json(contexts)
  } catch (err: any) {
    res.status(500).json({
      error: 'InternalServerError',
      message: '获取上下文列表失败',
    })
  }
})

// GET /api/contexts/:id - 获取单个上下文
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const context = await contextService.findById(req.user!.id, req.params.id)
    res.json(context)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '获取上下文失败',
    })
  }
})

// POST /api/contexts - 创建上下文
router.post('/', createContextValidator, async (req: AuthenticatedRequest, res: Response) => {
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
    const context = await contextService.create(req.user!.id, req.body)
    res.status(201).json(context)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '创建上下文失败',
    })
  }
})

// PUT /api/contexts/:id - 更新上下文
router.put('/:id', updateContextValidator, async (req: AuthenticatedRequest, res: Response) => {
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
    const context = await contextService.update(req.user!.id, req.params.id, req.body)
    res.json(context)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '更新上下文失败',
    })
  }
})

// DELETE /api/contexts/:id - 删除上下文
router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await contextService.delete(req.user!.id, req.params.id)
    res.json(result)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '删除上下文失败',
    })
  }
})

export default router
