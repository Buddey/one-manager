import { Request, Response, NextFunction } from 'express'
import { Prisma } from '@prisma/client'

export class AppError extends Error {
  statusCode: number
  isOperational: boolean

  constructor(message: string, statusCode: number) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = true

    Error.captureStackTrace(this, this.constructor)
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400)
  }
}

export class AuthenticationError extends AppError {
  constructor(message = '认证失败') {
    super(message, 401)
  }
}

export class AuthorizationError extends AppError {
  constructor(message = '权限不足') {
    super(message, 403)
  }
}

export class NotFoundError extends AppError {
  constructor(message = '资源未找到') {
    super(message, 404)
  }
}

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // 默认错误响应
  let statusCode = 500
  let message = '服务器内部错误'
  let error = 'InternalServerError'

  // 应用自定义错误
  if (err instanceof AppError) {
    statusCode = err.statusCode
    message = err.message
    error = err.constructor.name.replace('Error', '')
  }

  // Prisma错误
  else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // 唯一约束冲突
    if (err.code === 'P2002') {
      statusCode = 409
      message = '资源已存在'
      error = 'ConflictError'
    }
    // 记录未找到
    else if (err.code === 'P2025') {
      statusCode = 404
      message = '资源未找到'
      error = 'NotFoundError'
    }
    // 其他Prisma错误
    else {
      message = '数据库操作失败'
      error = 'DatabaseError'
    }
  }

  // JWT错误
  else if (err.name === 'JsonWebTokenError') {
    statusCode = 401
    message = '无效的令牌'
    error = 'InvalidTokenError'
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401
    message = '令牌已过期'
    error = 'TokenExpiredError'
  }

  // 验证错误
  else if (err.name === 'ValidationError') {
    statusCode = 400
    message = err.message
    error = 'ValidationError'
  }

  // 记录错误日志（生产环境中应使用日志服务）
  console.error('Error:', {
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.originalUrl,
    statusCode,
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    user: (req as any).user?.id || 'anonymous',
  })

  // 发送错误响应
  res.status(statusCode).json({
    error,
    message,
    ...(process.env.NODE_ENV === 'development' && {
      stack: err.stack,
      originalError: err.message,
    }),
  })
}

// 404处理中间件
export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const error = new NotFoundError(`无法找到 ${req.method} ${req.originalUrl}`)
  next(error)
}

// 异步错误包装器
export const catchAsync = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}