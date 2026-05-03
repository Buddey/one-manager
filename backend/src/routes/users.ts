import { Router } from 'express'
import { authenticateToken } from '../middleware/auth'
import { prisma } from '../app'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { Response } from 'express'

const router = Router()

router.use(authenticateToken)

// GET /api/users - 获取所有用户（仅基本信息，供指派用）
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        name: true,
        avatar: true,
      },
      orderBy: { username: 'asc' },
    })
    res.json(users)
  } catch (err: any) {
    res.status(500).json({
      error: 'InternalServerError',
      message: '获取用户列表失败',
    })
  }
})

export default router
