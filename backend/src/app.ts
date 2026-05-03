import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';

// 加载环境变量
dotenv.config();

// 创建Express应用
const app: Express = express();
const port = process.env.PORT || 3000;

// 初始化Prisma客户端
export const prisma = new PrismaClient();

// 中间件
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false })); // 安全头部
app.use(compression()); // 响应压缩
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json()); // JSON解析
app.use(express.urlencoded({ extended: true })); // URL编码解析

// 请求日志中间件
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`);
  });
  next();
});

// 健康检查端点
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: '壹系统 Backend API',
    version: '1.0.0',
  });
});

// 托管上传文件
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// API路由
import authRoutes from './routes/auth';
import taskRoutes from './routes/tasks';
import projectRoutes from './routes/projects';
import contextRoutes from './routes/contexts';
import tagRoutes from './routes/tags';
import dashboardRoutes from './routes/dashboard';
import adminRoutes from './routes/admin';
import reminderRoutes from './routes/reminder';
import userRoutes from './routes/users';
import noteRoutes from './routes/note';
import { startScheduler } from './scheduler';

app.get('/api', (req: Request, res: Response) => {
  res.json({
    message: '壹系统 Task Management API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      tasks: '/api/tasks',
      projects: '/api/projects',
      contexts: '/api/contexts',
      tags: '/api/tags',
      dashboard: '/api/dashboard',
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/contexts', contextRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notes', noteRoutes);

// 启动后台调度器
startScheduler();

// 生产环境：托管前端静态文件
const publicPath = path.resolve(__dirname, '../public');
if (fs.existsSync(path.join(publicPath, 'index.html'))) {
  app.use(express.static(publicPath));
  // SPA路由处理：非API请求返回index.html
  app.get('*', (req: Request, res: Response) => {
    res.sendFile(path.join(publicPath, 'index.html'));
  });
} else {
  // 404处理（仅开发环境，生产由前端路由处理）
  app.use((req: Request, res: Response) => {
    res.status(404).json({
      error: 'Not Found',
      message: `无法找到 ${req.method} ${req.originalUrl}`,
    });
  });
}

// 错误处理中间件
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', err);

  const statusCode = (err as any).statusCode || 500;
  const message = process.env.NODE_ENV === 'production'
    ? 'Internal Server Error'
    : err.message;

  res.status(statusCode).json({
    error: 'Internal Server Error',
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// 启动服务器
const server = app.listen(port, () => {
  console.log(`
  🚀 壹系统 Backend API 启动成功!
  ➡️  环境: ${process.env.NODE_ENV || 'development'}
  ➡️  地址: http://localhost:${port}
  ➡️  健康检查: http://localhost:${port}/api/health
  ➡️  数据库: ${process.env.DATABASE_URL?.startsWith('file:') ? 'SQLite' : 'PostgreSQL'}
  `);
});

// 优雅关闭
const gracefulShutdown = async () => {
  console.log('收到关闭信号，正在优雅关闭...');

  // 关闭HTTP服务器
  server.close(async () => {
    console.log('HTTP服务器已关闭');

    // 关闭Prisma连接
    await prisma.$disconnect();
    console.log('数据库连接已关闭');

    process.exit(0);
  });

  // 如果10秒后仍未关闭，强制退出
  setTimeout(() => {
    console.error('强制关闭进程...');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

export default app;