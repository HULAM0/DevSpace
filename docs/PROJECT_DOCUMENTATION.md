# DevSpace Project Documentation

DevSpace is a full-stack workspace for managing software projects, tasks, bugs, teams, reviews, notifications, and project activity.

## Project output

The screenshot below was captured from the running local application at `http://localhost:3000`. It shows the public landing page and its dashboard preview.

![DevSpace landing page output](assets/devspace-landing.png)

The API health endpoint returned this response while the backend was running:

```json
{
  "status": "ok",
  "app": "DevSpace API"
}
```

## Technology

| Part | Technology |
|---|---|
| Frontend | Next.js 16, React 19, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB with Mongoose |
| Authentication | JWT and bcryptjs |
| HTTP requests | Axios |

MongoDB Compass can be used to view the local MongoDB database. The application connects to MongoDB through Mongoose.

## Run locally in VS Code

Requirements: Node.js and a running MongoDB instance.

1. Open the project folder in VS Code and open two integrated terminals.
2. In Terminal 1, start the backend:

   ```powershell
   cd backend
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   npm install
   npm run dev
   ```

3. In Terminal 2, start the frontend:

   ```powershell
   cd frontend
   if (-not (Test-Path .env.local)) { Copy-Item .env.local.example .env.local }
   npm install
   npm run dev
   ```

4. Open `http://localhost:3000`.

The backend runs at `http://localhost:5000`. Its health endpoint is `http://localhost:5000/api/health`. Run `npm run seed` from the `backend` folder to add optional demo data.

## Frontend pages and source files

Next.js route groups such as `app/(app)` organize files without adding `(app)` to the browser URL.

### Public and account pages

| URL | Source file |
|---|---|
| `/` | `frontend/app/page.js` |
| `/login` | `frontend/app/login/page.js` |
| `/register` | `frontend/app/register/page.js` |
| `/forgot-password` | `frontend/app/forgot-password/page.js` |
| `/privacy` | `frontend/app/privacy/page.js` |
| `/terms` | `frontend/app/terms/page.js` |

### Signed-in application pages

| URL | Source file |
|---|---|
| `/dashboard` | `frontend/app/(app)/dashboard/page.js` |
| `/projects` | `frontend/app/(app)/projects/page.js` |
| `/projects/new` | `frontend/app/(app)/projects/new/page.js` |
| `/projects/[id]` | `frontend/app/(app)/projects/[id]/page.js` |
| `/projects/[id]/edit` | `frontend/app/(app)/projects/[id]/edit/page.js` |
| `/tasks` | `frontend/app/(app)/tasks/page.js` |
| `/tasks/new` | `frontend/app/(app)/tasks/new/page.js` |
| `/tasks/[id]` | `frontend/app/(app)/tasks/[id]/page.js` |
| `/tasks/[id]/edit` | `frontend/app/(app)/tasks/[id]/edit/page.js` |
| `/bugs` | `frontend/app/(app)/bugs/page.js` |
| `/bugs/new` | `frontend/app/(app)/bugs/new/page.js` |
| `/bugs/[id]` | `frontend/app/(app)/bugs/[id]/page.js` |
| `/bugs/[id]/edit` | `frontend/app/(app)/bugs/[id]/edit/page.js` |
| `/teams` | `frontend/app/(app)/teams/page.js` |
| `/teams/[id]` | `frontend/app/(app)/teams/[id]/page.js` |
| `/teams/join/[code]` | `frontend/app/(app)/teams/join/[code]/page.js` |
| `/admin` | `frontend/app/(app)/admin/page.js` |
| `/admin/users` | `frontend/app/(app)/admin/users/page.js` |
| `/my-bugs` | `frontend/app/(app)/my-bugs/page.js` |
| `/my-projects` | `frontend/app/(app)/my-projects/page.js` |
| `/my-tasks` | `frontend/app/(app)/my-tasks/page.js` |
| `/reviews` | `frontend/app/(app)/reviews/page.js` |
| `/notifications` | `frontend/app/(app)/notifications/page.js` |
| `/profile` | `frontend/app/(app)/profile/page.js` |
| `/settings` | `frontend/app/(app)/settings/page.js` |
| `/team-activity` | `frontend/app/(app)/team-activity/page.js` |
| `/team-chat` | `frontend/app/(app)/team-chat/page.js` |

### Shared frontend code

- Main app shell: `frontend/app/(app)/layout.js`
- Root layout and global providers: `frontend/app/layout.js`
- Landing page and dashboard preview: `frontend/app/page.js`
- Main app navigation: `frontend/components/Sidebar.js`
- Top bar: `frontend/components/Topbar.js`
- Login and registration form: `frontend/components/SlidingAuth.js`
- Auth state, token storage, login, and logout: `frontend/context/AuthContext.js`
- API client and token handling: `frontend/lib/api.js`
- Shared controls and forms: `frontend/components/ui.js`, `frontend/components/forms.js`
- Global and landing page styles: `frontend/app/globals.css`, `frontend/app/landing.css`

## Backend structure

| Location | Purpose |
|---|---|
| `backend/server.js` | Express setup, middleware, health endpoint, and route mounting |
| `backend/routes/index.js` | API endpoint definitions; routes are mounted under `/api` |
| `backend/config/db.js` | MongoDB connection |
| `backend/controllers/` | Request handling and feature logic |
| `backend/models/` | Mongoose schemas and database models |
| `backend/middleware/` | Authentication, rate limits, security headers, and error handling |
| `backend/utils/` | Shared helpers, file storage, and notifications |
| `backend/seed.js` | Optional demo data seed script |
| `backend/seed-admin.js` | Optional administrator seed script |

### Controllers by feature

- Authentication: `backend/controllers/authController.js`
- Users, profiles, notifications: `backend/controllers/userController.js`
- Dashboard: `backend/controllers/dashboardController.js`
- Projects: `backend/controllers/projectController.js`
- Tasks: `backend/controllers/taskController.js`
- Bugs: `backend/controllers/bugController.js`
- Teams and invitations: `backend/controllers/teamController.js`
- Comments, submissions, reviews, attachments, milestones, team dashboard: `backend/controllers/collaborationController.js`
- Admin functions: `backend/controllers/adminController.js`

## Important API endpoints

All endpoints below are under `http://localhost:5000/api`. Most feature endpoints require a valid JWT bearer token. Login and registration are public.

| Action | Method and endpoint | Route handler |
|---|---|---|
| Health check | `GET /health` | `backend/server.js` |
| Register | `POST /auth/register` | `authController.register` |
| Login | `POST /auth/login` | `authController.login` |
| Current user | `GET /auth/me` | `authController.me` |
| List or create projects | `GET/POST /projects` | `projectController.js` |
| Project details/update/delete | `GET/PUT/DELETE /projects/:id` | `projectController.js` |
| List or create tasks | `GET/POST /tasks` | `taskController.js` |
| Task details/update/delete | `GET/PUT/DELETE /tasks/:id` | `taskController.js` |
| Change task status | `PATCH /tasks/:id/status` | `taskController.js` |
| List or create bugs | `GET/POST /bugs` | `bugController.js` |
| Teams | `GET/POST /teams` | `teamController.js` |
| Dashboard | `GET /dashboard` | `dashboardController.js` |
| Admin statistics | `GET /admin/stats` | `adminController.js` |

### Login API

`POST http://localhost:5000/api/auth/login`

Example request body:

```json
{
  "email": "user@example.com",
  "password": "your-password"
}
```

On success, the response contains a JWT `token` and a public `user` object. The frontend login form is in `frontend/components/SlidingAuth.js`; the frontend auth call is in `frontend/context/AuthContext.js`.

### Add Task API

`POST http://localhost:5000/api/tasks`

This endpoint is defined in `backend/routes/index.js` and implemented by `createTask` in `backend/controllers/taskController.js`. It requires a valid JWT and a project the user is allowed to create tasks in.

Example request body (replace the project ID with an existing MongoDB project ID):

```json
{
  "title": "Prepare release notes",
  "description": "Summarize the completed work for this release.",
  "project": "REPLACE_WITH_PROJECT_ID",
  "priority": "Medium",
  "status": "To Do"
}
```

On success, the API returns HTTP `201` with a JSON object containing the created `task`.

## Database models

Models are in `backend/models/`: `User`, `Project`, `ProjectMilestone`, `Task`, `TaskComment`, `TaskSubmission`, `Bug`, `Team`, `TeamMembership`, `TeamInvitation`, `Notification`, `Activity`, and `Subscriber`.

## Environment and secrets

- Backend template: `backend/.env.example`
- Frontend template: `frontend/.env.local.example`
- Keep real values in local `.env` and `.env.local` files. Those files are ignored by Git and should not be committed.
