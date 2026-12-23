# DevSpace – Developer Management & Team Collaboration System

**Tagline:** *Manage Projects with Clarity, Control, and Confidence*  
**Copyright:** © 2026 Hulaxis

DevSpace is a full-stack web application where developers manage **projects**, **tasks**, **bugs**, **teams**, **private file submissions**, and **reviews** from one dark emerald workspace.

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router) + React 19 + JavaScript + Plain CSS + Axios |
| Backend | Node.js + Express.js + JavaScript |
| Database | MongoDB + Mongoose |
| Auth | JWT (`jsonwebtoken`) + `bcryptjs` |

---

## 1. Quick Start

### Backend (Terminal 1)
```powershell
cd "C:\Users\gmust\Downloads\DevSpace-Full-Stack (2)\DevSpace\backend"
Copy-Item .env.example .env      # Only if .env does not already exist
npm install
npm run seed                     # Optional demo data: demo@devspace.dev / demo1234
npm run dev
```
Verify: open `http://localhost:5000/api/health` → `{"status":"ok","app":"DevSpace API"}`.

### Admin Account (Optional)
Add `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8+ characters) inside `backend/.env`, then run:
```powershell
npm run seed:admin
```

### Frontend (Terminal 2)
```powershell
cd "C:\Users\gmust\Downloads\DevSpace-Full-Stack (2)\DevSpace\frontend"
Copy-Item .env.local.example .env.local   # Only if .env.local does not already exist
npm install
npm run dev
```
Open **http://localhost:3000**.

---

## 2. MongoDB Compass Setup

MongoDB Compass is the graphical tool for visually inspecting the `devspace` database (while Mongoose connects the Node.js backend to MongoDB).

1. Open **MongoDB Compass** (if not installed, download it from https://www.mongodb.com/try/download/compass).
2. Connect using your local connection string: `mongodb://127.0.0.1:27017`
3. Open the **`devspace`** database in the left sidebar.
4. Click any collection to view its stored documents:
   - `users` — registered accounts (`accountRole`: `developer`/`admin`, hashed passwords, consent timestamp)
   - `teams` — created teams
   - `teammemberships` — team-specific roles (`senior` / `junior`)
   - `teaminvitations` — pending/accepted/rejected team invites
   - `projects` & `projectmilestones` — personal & team projects, attachments metadata, milestones
   - `tasks`, `taskcomments`, `tasksubmissions` — tasks, threaded discussions, versioned submissions
   - `bugs` — bug reports with severity & priority
   - `notifications` — in-app notifications & deadline reminders
   - `activities` — personal & team activity logs
   - `subscribers` — landing page newsletter signups
5. Click the **Refresh** button after creating records inside DevSpace to inspect the latest documents.

---

## 3. Postman API Testing

Ready-to-import Postman files are located in `docs/postman/`:
- Collection: `docs/postman/DevSpace API Testing.postman_collection.json`
- Environment: `docs/postman/DevSpace Local.postman_environment.json`

### How to Import & Test
1. Open **Postman** → click **Import** → select both JSON files from `docs/postman/`.
2. Select **`DevSpace Local`** in the top-right environment dropdown (`baseUrl` = `http://localhost:5000/api`).
3. Run **Authentication → Login** (or **Register User**) first. The test script automatically saves the returned JWT into `{{token}}`.
4. Run any protected request (Teams, Projects, Tasks, Comments, Submissions, Reviews, Bugs, Notifications, Dashboard, Admin).
5. To verify security, run **Authentication → Unauthorized Check** (expects `401`) or call **Admin Stats** as a normal Developer (expects `403`).

---

## 4. Key Documentation
- [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md)
- [docs/DEVSPACE_LEARNING_GUIDE.md](docs/DEVSPACE_LEARNING_GUIDE.md)
- [docs/DEVSPACE_VIVA_QUESTIONS.md](docs/DEVSPACE_VIVA_QUESTIONS.md)

---

## 5. Notes
- Notifications are **in-app only** (no SMTP, Nodemailer, or Gmail OAuth). Optional email uses `mailto:` via the user's own email app.
- Team Chat is intentionally displayed as **Coming Soon** only.
- Never commit `.env`, `.env.local`, or `backend/uploads/`.

© 2026 Hulaxis
