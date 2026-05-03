
---
name: GTD Manager Project State
description: Current state of the GTD task management app - architecture, implemented features, pending work
type: project
---

# GTD Manager - Project State (2026-05-03)

## Architecture
- Vue 3 (Vite) + Element Plus frontend, Express/Node.js + Prisma ORM + SQLite backend
- Pinia stores (auth.ts with JWT, gtd.ts with CRUD operations)
- Vue Router with lazy-loaded components, auth guards
- JWT auth in localStorage, bcrypt password hashing

## Implemented Features
- Auth (login/register/logout), Dashboard with recent tasks
- Inbox (quick add, edit dialog with project/context/waitingFor/nextAction fields)
- Projects, Contexts, Tags management with CRUD
- Next Actions page (NEXT_ACTION status tasks)
- Waiting list page
- Admin page with data tables + SQL console (raw SQL via Prisma + Excel export via SheetJS)
- Profile page (fixed Invalid Date display)
- Checkbox toggle complete/uncomplete with strikethrough
- Mobile responsive with drawer menu

## Deployment
- build.bat: install deps, prisma generate+push, frontend vite build, backend tsc
- start.bat: NODE_ENV=production, port 3000 check, node backend
- pack.bat/pack.ps1: robocopy + zip for Windows distribution
- SPA routing: fs.existsSync(public/index.html) detection for prod static serving
- .env.production template: NODE_ENV=production, PORT=3000, JWT_SECRET, DATABASE_URL

## Key Files
- frontend/src/stores/gtd.ts - all CRUD operations, computed GTD filters
- frontend/src/stores/auth.ts - JWT auth, auto axios header
- frontend/src/router/index.ts - routes + auth guard
- frontend/src/layouts/MainLayout.vue - sidebar + topbar + mobile drawer
- backend/src/app.ts - Express setup, middleware, static serving
- backend/src/routes/admin.ts - user list/delete + SQL query endpoint
- backend/prisma/schema.prisma - User/Task/Project/Context/Tag/TaskTag models

## Known Issues
- Frontend npm install needs --legacy-peer-deps due to eslint@9 vs @typescript-eslint@7 conflict
- vue-tsc build fails on type errors, build.bat uses npx vite build directly
- Chinese chars in zip filename cause .NET path exception (pack.ps1)

## Pending / Not Implemented
- None currently requested
