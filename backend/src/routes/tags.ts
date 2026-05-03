import { Router } from 'express'
import { tagService } from '../services/tag'
import { authenticateToken } from '../middleware/auth'
import { validationResult } from 'express-validator'
import { body } from 'express-validator'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { Response } from 'express'

const router = Router()

// 所有标签路由都需要认证
router.use(authenticateToken)

const createTagValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('标签名称是必填项')
    .isLength({ min: 1, max: 30 })
    .withMessage('标签名称长度必须在1-30个字符之间'),
  body('color')
    .optional()
    .trim()
    .matches(/^#[0-9a-fA-F]{6}$/)
    .withMessage('颜色必须是有效的十六进制颜色值'),
]

const updateTagValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 30 })
    .withMessage('标签名称长度必须在1-30个字符之间'),
  body('color')
    .optional()
    .trim()
    .matches(/^#[0-9a-fA-F]{6}$/)
    .withMessage('颜色必须是有效的十六进制颜色值'),
]

// GET /api/tags - 获取标签列表
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const tags = await tagService.findAll(req.user!.id)
    res.json(tags)
  } catch (err: any) {
    res.status(500).json({
      error: 'InternalServerError',
      message: '获取标签列表失败',
    })
  }
})

// GET /api/tags/:id - 获取单个标签
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const tag = await tagService.findById(req.user!.id, req.params.id)
    res.json(tag)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '获取标签失败',
    })
  }
})

// POST /api/tags - 创建标签
router.post('/', createTagValidator, async (req: AuthenticatedRequest, res: Response) => {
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
    const tag = await tagService.create(req.user!.id, req.body)
    res.status(201).json(tag)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '创建标签失败',
    })
  }
})

// PUT /api/tags/:id - 更新标签
router.put('/:id', updateTagValidator, async (req: AuthenticatedRequest, res: Response) => {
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
    const tag = await tagService.update(req.user!.id, req.params.id, req.body)
    res.json(tag)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '更新标签失败',
    })
  }
})

// DELETE /api/tags/:id - 删除标签
router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await tagService.delete(req.user!.id, req.params.id)
    res.json(result)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '删除标签失败',
    })
  }
})

export default router
