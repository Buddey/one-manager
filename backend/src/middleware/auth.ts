import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../app'

export interface AuthenticatedRequest extends Request {
  user?: any
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: '访问令牌缺失',
    })
  }

  try {
    const secret = process.env.JWT_SECRET
    if (!secret) {
      console.warn('WARNING: JWT_SECRET 未设置，使用默认密钥（仅用于开发环境）')
    }
    const jwtSecret = secret || 'dev-secret-do-not-use-in-production'
    const decoded = jwt.verify(token, jwtSecret) as any

    // 从数据库获取用户信息
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: '用户不存在',
      })
    }

    req.user = user
    return next()
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        error: 'TokenExpired',
        message: '访问令牌已过期',
      })
    }

    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        error: 'InvalidToken',
        message: '无效的访问令牌',
      })
    }

    return res.status(500).json({
      error: 'InternalServerError',
      message: '服务器内部错误',
    })
  }
}

export const optionalAuthenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return next()
  }

  try {
    const secret = process.env.JWT_SECRET
    if (!secret) {
      console.warn('WARNING: JWT_SECRET 未设置，使用默认密钥（仅用于开发环境）')
    }
    const jwtSecret = secret || 'dev-secret-do-not-use-in-production'
    const decoded = jwt.verify(token, jwtSecret) as any

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (user) {
      req.user = user
    }

    next()
  } catch (error) {
    // 对于可选认证，忽略token错误
    next()
  }
}