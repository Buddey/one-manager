import { Router } from 'express'
import path from 'path'
import fs from 'fs'
import Database from 'better-sqlite3'
import { authenticateToken } from '../middleware/auth'
import { prisma } from '../app'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { Response } from 'express'

const router = Router()

// 默认数据库路径（Prisma 用的那个）
const DEFAULT_DB = path.resolve(__dirname, '../../prisma/dev.db')
const PRISMA_DIR = path.resolve(__dirname, '../../prisma')

function getDbPath(db?: string): string {
  if (db && fs.existsSync(db)) return db
  return DEFAULT_DB
}

function queryDb(dbPath: string, sql: string): any[] {
  const db = new Database(dbPath, { readonly: false })
  try {
    const stmt = db.prepare(sql)
    const trimmed = sql.trim().toUpperCase()
    if (trimmed.startsWith('SELECT') || trimmed.startsWith('PRAGMA') || trimmed.startsWith('EXPLAIN')) {
      return stmt.all()
    } else {
      const result = stmt.run()
      return [{ changes: result.changes, lastInsertRowid: result.lastInsertRowid }]
    }
  } finally {
    db.close()
  }
}

// 所有管理路由都需要认证
router.use(authenticateToken)

// GET /api/admin/users - 获取所有用户
router.get('/users', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        createdAt: true,
        _count: {
          select: {
            tasks: true,
            projects: true,
            contexts: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
    res.json(users)
  } catch (err: any) {
    res.status(500).json({ error: 'InternalServerError', message: '获取用户列表失败' })
  }
})

// DELETE /api/admin/users/:id - 删除用户
router.delete('/users/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    await prisma.user.delete({ where: { id: req.params.id } })
    res.json({ success: true })
  } catch (err: any) {
    res.status(500).json({ error: 'InternalServerError', message: '删除用户失败' })
  }
})

// GET /api/admin/databases - 扫描 prisma 目录下所有 .db 文件
router.get('/databases', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const files = fs.readdirSync(PRISMA_DIR).filter(f => f.endsWith('.db'))
    const databases = files.map(f => ({
      name: f,
      path: path.resolve(PRISMA_DIR, f),
    }))
    res.json(databases)
  } catch (err: any) {
    res.status(500).json({ error: 'InternalServerError', message: '获取数据库清单失败' })
  }
})

// GET /api/admin/tables - 获取指定数据库的表清单
router.get('/tables', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const dbPath = getDbPath(req.query.db as string)
    const rows = queryDb(dbPath, "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
    const tables = rows.map((r: any) => r.name)
    res.json(tables)
  } catch (err: any) {
    res.status(500).json({ error: 'InternalServerError', message: '获取表清单失败' })
  }
})

// POST /api/admin/query - 运行SQL查询（支持指定数据库）
router.post('/query', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { sql, db: dbPath } = req.body
    if (!sql || typeof sql !== 'string') {
      res.status(400).json({ error: 'BadRequest', message: 'SQL语句不能为空' })
      return
    }

    const targetDb = getDbPath(dbPath)
    const trimmed = sql.trim().toUpperCase()
    const isSelect = trimmed.startsWith('SELECT') || trimmed.startsWith('PRAGMA') || trimmed.startsWith('EXPLAIN')

    try {
      const rows = queryDb(targetDb, sql)

      if (isSelect) {
        res.json({
          type: 'select',
          columns: rows.length > 0 ? Object.keys(rows[0]) : [],
          rows,
          rowCount: rows.length,
        })
      } else {
        const row = rows[0] || {}
        res.json({
          type: 'execute',
          affectedRows: row.changes || 0,
          message: `执行成功，影响 ${row.changes || 0} 行`,
        })
      }
    } catch (err: any) {
      res.status(400).json({
        error: 'QueryError',
        message: err?.message || 'SQL执行失败',
      })
    }
  } catch (err: any) {
    res.status(400).json({
      error: 'QueryError',
      message: err?.message || 'SQL执行失败',
    })
  }
})

export default router
