# DevSpace

DevSpace is a project and team collaboration app for managing projects, tasks, bugs, reviews, and team activity.

## Stack

- **Frontend:** Next.js 16, React 19, JavaScript
- **Backend:** Node.js, Express, MongoDB, Mongoose
- **Authentication:** JWT and bcrypt

## Run locally

Requirements: Node.js and a local MongoDB server.

After installing dependencies and configuring the environment files once, run `start.bat` from the project folder to open the backend and frontend in separate terminals, then launch DevSpace in Microsoft Edge (or your default browser if Edge is not installed in a standard location).

1. Configure the backend:

   ```powershell
   cd backend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

2. In another terminal, configure and run the frontend:

   ```powershell
   cd frontend
   Copy-Item .env.local.example .env.local
   npm install
   npm run dev
   ```

Open `http://localhost:3000`. The API health check is at `http://localhost:5000/api/health`.

To load demo data, run `npm run seed` from `backend`.

## Project layout

```text
backend/    Express API, MongoDB models, controllers, and utilities
frontend/   Next.js app, components, styles, and static assets
```

Local environment files, dependencies, build output, and uploaded files are ignored by Git. Use the `.env.example` files as templates; never commit real credentials.
