# Hotel Management System Setup

Follow these steps to run the application locally without errors.
This project is cleanly separated into Frontend (React/Vite) and Backend (Node.js/Express/Prisma).

## Prerequisites
- Node.js (v18 or higher recommended)
- npm

## Setup Instructions

**1. Backend:**
```bash
cd backend
npm install
npm run dev
```
*(Backend runs on http://localhost:5000)*

If port 5000 is already used before starting the backend, run:
```bash
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

Or use:
```bash
npx kill-port 5000
```

**2. Frontend:**
```bash
cd frontend
npm install
npm run dev
```
*(Frontend runs on http://localhost:3000)*

## Testing Accounts

### Admin Account
- **Email:** `tactra2019@gmail.com`
- **Password:** `06022006`

### Guest Account
- **Email:** `guest@gmail.com`
- **Password:** `123456`

## Notes
- The database uses SQLite (`backend/prisma/dev.db`)
- The only Prisma schema is `backend/prisma/schema.prisma`
- CORS has been enabled on the backend
- Frontend API requests use `http://localhost:5000/api`
