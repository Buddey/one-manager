import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { prisma } from '../app'
import { ValidationError, AuthenticationError } from '../middleware/error'

export class AuthService {
  /**
   * 用户注册
   */
  async register(
    email: string,
    username: string,
    password: string,
    name?: string
  ) {
    // 检查邮箱是否已存在
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    })

    if (existingUser) {
      if (existingUser.email === email) {
        throw new ValidationError('邮箱地址已被使用')
      }
      if (existingUser.username === username) {
        throw new ValidationError('用户名已被使用')
      }
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10)

    // 创建用户
    const user = await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword,
        name,
      },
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

    // 生成JWT令牌
    const token = this.generateToken(user.id)

    return { user, token }
  }

  /**
   * 用户登录
   */
  async login(email: string, password: string) {
    // 查找用户
    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      throw new AuthenticationError('邮箱或密码错误')
    }

    // 验证密码
    const isValidPassword = await bcrypt.compare(password, user.password)
    if (!isValidPassword) {
      throw new AuthenticationError('邮箱或密码错误')
    }

    // 生成JWT令牌
    const token = this.generateToken(user.id)

    // 返回用户信息（排除密码）
    const userResponse = {
      id: user.id,
      email: user.email,
      username: user.username,
      name: user.name,
      avatar: user.avatar,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }

    return { user: userResponse, token }
  }

  /**
   * 获取当前用户信息
   */
  async getCurrentUser(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { tasks: true },
        },
      },
    })

    if (!user) {
      throw new AuthenticationError('用户不存在')
    }

    return user
  }

  /**
   * 更新用户资料
   */
  async updateProfile(
    userId: string,
    updates: {
      username?: string
      name?: string
      avatar?: string
    }
  ) {
    // 检查用户名是否已被其他用户使用
    if (updates.username) {
      const existingUser = await prisma.user.findFirst({
        where: {
          username: updates.username,
          NOT: { id: userId },
        },
      })

      if (existingUser) {
        throw new ValidationError('用户名已被使用')
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updates,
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

    return user
  }

  /**
   * 更改密码
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ) {
    // 获取用户当前密码
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      throw new AuthenticationError('用户不存在')
    }

    // 验证当前密码
    const isValidPassword = await bcrypt.compare(currentPassword, user.password)
    if (!isValidPassword) {
      throw new AuthenticationError('当前密码错误')
    }

    // 加密新密码
    const hashedPassword = await bcrypt.hash(newPassword, 10)

    // 更新密码
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    })

    return { success: true }
  }

  /**
   * 生成JWT令牌
   */
  private generateToken(userId: string): string {
    // 检查 JWT_SECRET 是否已设置
    const secret = process.env.JWT_SECRET
    if (!secret) {
      console.warn('WARNING: JWT_SECRET 未设置，使用默认密钥（仅用于开发环境）')
    }
    const jwtSecret = secret || 'dev-secret-do-not-use-in-production'
    const expiresIn = process.env.JWT_EXPIRES_IN || '7d'

    return jwt.sign({ userId }, jwtSecret, { expiresIn: expiresIn as any })
  }

  /**
   * 验证JWT令牌
   */
  async verifyToken(token: string) {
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
        },
      })

      if (!user) {
        throw new AuthenticationError('用户不存在')
      }

      return user
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new AuthenticationError('令牌已过期')
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new AuthenticationError('无效的令牌')
      }
      throw error
    }
  }
}

export const authService = new AuthService()