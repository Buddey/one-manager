# GTD任务管理系统

基于GTD（Getting Things Done）方法论的任务管理系统，帮助用户高效管理工作和生活任务。

## 功能特性

### 核心GTD功能
- **收件箱(Inbox)**：快速收集任务和想法
- **项目(Projects)**：管理需要多个步骤才能完成的任务
- **上下文(Contexts)**：根据地点、工具或情况分类任务
- **等待清单(Waiting For)**：跟踪需要他人完成或等待外部事件的任务

### 额外功能
- 用户认证系统（注册、登录、权限管理）
- 任务优先级管理（高/中/低/紧急）
- 截止日期提醒
- 标签系统
- 任务过滤和搜索
- 数据统计和报表

## 技术栈

### 前端
- Vue 3 + Composition API + TypeScript
- Vite构建工具
- Vue Router + Pinia状态管理
- Element Plus UI组件库
- Axios HTTP客户端
- Day.js日期处理

### 后端
- Node.js + Express + TypeScript
- Prisma ORM
- SQLite（开发环境）/ PostgreSQL（生产环境）
- JWT认证
- bcrypt密码加密

### 开发工具
- ESLint + Prettier代码规范
- Vitest（前端测试）+ Jest（后端测试）
- Docker容器化

## 项目结构

```
gtd-manager/
├── frontend/          # Vue前端项目
├── backend/           # Node.js后端项目
├── shared/            # 共享类型定义
├── docker/            # Docker配置
├── docs/              # 文档
├── scripts/           # 脚本文件
├── .gitignore
├── docker-compose.yml
└── README.md
```

## 快速开始

### 开发环境设置

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd gtd-manager
   ```

2. **安装后端依赖**
   ```bash
   cd backend
   npm install
   ```

3. **安装前端依赖**
   ```bash
   cd ../frontend
   npm install
   ```

4. **环境配置**
   ```bash
   cd ../backend
   cp .env.example .env
   # 编辑.env文件，设置数据库连接和JWT密钥
   ```

5. **数据库迁移**
   ```bash
   npx prisma migrate dev
   ```

6. **启动开发服务器**
   ```bash
   # 后端（端口3000）
   cd backend && npm run dev
   
   # 前端（端口5173）
   cd frontend && npm run dev
   ```

7. **访问应用**
   - 前端：http://localhost:5173
   - 后端API：http://localhost:3000

## API文档

API遵循RESTful设计，主要端点包括：

- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/tasks` - 获取任务列表
- `POST /api/tasks` - 创建任务
- `GET /api/projects` - 获取项目列表
- `GET /api/contexts` - 获取上下文列表

详细API文档请参考[API文档](./docs/api.md)。

## GTD工作流程

系统遵循GTD五步工作法：

1. **收集**：通过收件箱快速记录所有任务和想法
2. **处理**：定期处理收件箱，决定每个项目的下一步行动
3. **组织**：将任务分类到项目、上下文、等待清单等
4. **回顾**：每周回顾系统，更新任务状态和优先级
5. **执行**：根据上下文和优先级执行任务

## 开发指南

### 代码规范
- 使用ESLint和Prettier进行代码格式化
- 遵循TypeScript严格模式
- 提交前运行代码检查

### 测试
- 单元测试：`npm test`（前后端）
- 集成测试：`npm run test:integration`
- 端到端测试：`npm run test:e2e`

### 构建和部署
- 生产构建：`npm run build`
- Docker构建：`docker-compose build`
- 部署脚本：`./scripts/deploy.sh`

## 贡献指南

1. Fork项目
2. 创建功能分支：`git checkout -b feature/amazing-feature`
3. 提交更改：`git commit -m 'Add amazing feature'`
4. 推送到分支：`git push origin feature/amazing-feature`
5. 提交Pull Request

## 许可证

MIT License