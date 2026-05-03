import { Router } from 'express'
import { authenticateToken } from '../middleware/auth'
import { taskService } from '../services/task'
import { projectService } from '../services/project'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { Response } from 'express'

const router = Router()

router.use(authenticateToken)

// GET /api/dashboard - 获取仪表板数据
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id

    const [stats, recentTasks, activeProjects, upcomingTasks] = await Promise.all([
      taskService.getStats(userId),
      taskService.findAll(userId, { status: ['INBOX', 'NEXT_ACTION', 'WAITING'] }),
      projectService.findAll(userId),
      taskService.findAll(userId, {
        status: ['INBOX', 'NEXT_ACTION', 'WAITING', 'SCHEDULED'],
        dueDateFrom: new Date().toISOString(),
      }),
    ])

    // 最近7天的完成任务
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    const completedTasks = await taskService.findAll(userId, {
      status: ['COMPLETED'],
      dueDateFrom: weekAgo.toISOString(),
    })

    res.json({
      stats,
      recentTasks: recentTasks.slice(0, 5),
      activeProjects: activeProjects.filter(p => p.status === 'ACTIVE'),
      upcomingTasks: upcomingTasks
        .filter(t => t.dueDate)
        .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
        .slice(0, 5),
      completedTasks: completedTasks.slice(0, 10),
      weeklyCompleted: completedTasks.length,
    })
  } catch (err: any) {
    res.status(500).json({
      error: 'InternalServerError',
      message: '获取仪表板数据失败',
    })
  }
})

export default router
