# DevSpace

DevSpace is a project and team collaboration app for managing projects, tasks, bugs, reviews, and team activity.

## Stack

- **Frontend:** Next.js 16, React 19, JavaScript
- **Backend:** Node.js, Express, MongoDB, Mongoose
- **Authentication:** JWT and bcrypt

## Run locally

Requirements: Node.js and a local MongoDB server.

Run the backend and frontend from two integrated terminals in VS Code. Open the project folder in VS Code, then run these commands:

### Terminal 1: Backend

   ```powershell
   cd backend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

### Terminal 2: Frontend

   ```powershell
   cd frontend
   Copy-Item .env.local.example .env.local
   npm install
   npm run dev
   ```

Open `http://localhost:3000`. The API health check is at `http://localhost:5000/api/health`.

To load demo data, run `npm run seed` from `backend`.

For the full page map, API endpoints, source locations, and captured project output, see [Project Documentation](docs/PROJECT_DOCUMENTATION.md).

## Project layout

```text
backend/    Express API, MongoDB models, controllers, and utilities
frontend/   Next.js app, components, styles, and static assets
```

Local environment files, dependencies, build output, and uploaded files are ignored by Git. Use the `.env.example` files as templates; never commit real credentials.
