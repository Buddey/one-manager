import { Router } from 'express'
import { reminderService } from '../services/reminder'
import { authenticateToken } from '../middleware/auth'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { Response } from 'express'

const router = Router()

router.use(authenticateToken)

// GET /api/reminders - 获取当前用户的提醒
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const reminders = await reminderService.getReminders(req.user!.id)
    res.json(reminders)
  } catch (err: any) {
    res.status(500).json({
      error: 'InternalServerError',
      message: '获取提醒失败',
    })
  }
})

export default router
