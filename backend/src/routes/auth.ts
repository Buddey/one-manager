import { Router } from 'express'
import { authService } from '../services/auth'
import { authenticateToken } from '../middleware/auth'
import { registerValidator, loginValidator, updateProfileValidator } from '../validators/auth'
import { validationResult } from 'express-validator'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { Request, Response } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

// 头像上传目录
const AVATAR_DIR = path.resolve(__dirname, '../../uploads/avatars')
if (!fs.existsSync(AVATAR_DIR)) {
  fs.mkdirSync(AVATAR_DIR, { recursive: true })
}

// multer 配置
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, AVATAR_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png'
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`)
  },
})
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp']
    const ext = path.extname(file.originalname).toLowerCase()
    cb(null, allowed.includes(ext))
  },
})

const router = Router()

// 统一处理验证错误
const handleValidation = (req: Request, res: Response) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    res.status(400).json({
      error: 'ValidationError',
      message: '输入验证失败',
      details: errors.array(),
    })
    return false
  }
  return true
}

// POST /api/auth/register - 用户注册
router.post('/register', registerValidator, async (req: Request, res: Response) => {
  if (!handleValidation(req, res)) return

  try {
    const { email, username, password, name } = req.body
    const result = await authService.register(email, username, password, name)
    res.status(201).json(result)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '注册失败',
    })
  }
})

// POST /api/auth/login - 用户登录
router.post('/login', loginValidator, async (req: Request, res: Response) => {
  if (!handleValidation(req, res)) return

  try {
    const { email, password } = req.body
    const result = await authService.login(email, password)
    res.json(result)
  } catch (err: any) {
    res.status(err.statusCode || 401).json({
      error: err.name || 'AuthenticationError',
      message: err.message || '登录失败',
    })
  }
})

// POST /api/auth/logout - 用户登出
router.post('/logout', (req: Request, res: Response) => {
  // JWT是无状态的，客户端只需丢弃token
  res.json({ message: '登出成功' })
})

// GET /api/auth/me - 获取当前用户信息
router.get('/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await authService.getCurrentUser(req.user!.id)
    res.json(user)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '获取用户信息失败',
    })
  }
})

// PUT /api/auth/profile - 更新个人资料
router.put('/profile', authenticateToken, updateProfileValidator, async (req: AuthenticatedRequest, res: Response) => {
  if (!handleValidation(req, res)) return

  try {
    const user = await authService.updateProfile(req.user!.id, req.body)
    res.json(user)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '更新资料失败',
    })
  }
})

// PUT /api/auth/password - 更改密码
router.put('/password', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body
    const result = await authService.changePassword(req.user!.id, currentPassword, newPassword)
    res.json(result)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '更改密码失败',
    })
  }
})

// POST /api/auth/avatar - 上传头像
router.post('/avatar', authenticateToken, upload.single('avatar'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'BadRequest', message: '请选择要上传的图片' })
      return
    }
    const avatarUrl = `/uploads/avatars/${req.file.filename}`
    const user = await authService.updateProfile(req.user!.id, { avatar: avatarUrl })
    res.json(user)
  } catch (err: any) {
    res.status(err.statusCode || 500).json({
      error: err.name || 'InternalServerError',
      message: err.message || '头像上传失败',
    })
  }
})

export default router
