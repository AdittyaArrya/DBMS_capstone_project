# Smart Library and Book Circulation Management System (MERN Stack)

DBMS Capstone Project — K.R. Mangalam University, Gurugram  
Submitted by: **Vipin Tanwar** (Roll No: `2501350071`)

## Key Features
- **Modern Landing Page:** Public overview, live active libraries directory, Sign In & Create Account entry points.
- **Multi-Library Multi-Tenant Architecture:**
  - **Librarian (Admin) Signup:** Creates a dedicated Library workspace (auto-generated library code, city, rules) + Admin account.
  - **Customer / Student Signup:** Selects an existing library during signup, automatically receives a unique Member ID, and only sees books/circulation for their chosen library.
- **Automated Email Notifications (Nodemailer):** Sends welcome confirmation emails on signup / admin member registration and book issue receipts.
- **Librarian Admin Panel:**
  - Dashboard analytics (Total books/copies, available vs issued, active/overdue loans, fines, category breakdown, low stock alerts).
  - Book Catalogue CRUD + **Bulk Book Upload (CSV / JSON)** with downloadable sample CSV (`sample-books-bulk-upload.csv` included!).
  - Registered Member Management + **Direct Customer Registration from inside Admin Dashboard** (creates login + sends welcome email).
  - Full Circulation Control: Issue books, process returns with automatic `₹/day` fine calculation, renew due dates (+7 days), mark fines paid.
  - Library Rules & Settings (Fine/day, max books per member, default loan days).
- **Customer / Student Portal:**
  - Scoped to their selected library.
  - Browse & search live book catalogue and **Issue Available Books** in 1 click.
  - Track active loans, due dates, overdue alerts, fine amounts, and borrowing history.

---

## 1. Local Setup Instructions

### Prerequisites
- Node.js v18+ (`node -v`)
- MongoDB (Local MongoDB Compass OR Free MongoDB Atlas cluster)

### Step A: Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Open `backend/.env` and update:
- `MONGO_URI`: Your local MongoDB URI (`mongodb://127.0.0.1:27017/smart_library_db`) or MongoDB Atlas URI.
- `JWT_SECRET`: Any long random secret string.
- `SMTP_USER` & `SMTP_PASS`: (Optional for real emails) Your Gmail address + **Gmail App Password** (Google Account → Security → 2-Step Verification → App Passwords). If left blank, the app works smoothly and prints email previews in the backend terminal.

Seed sample libraries, books, and demo accounts (recommended):
```bash
npm run seed
```

Start the backend server:
```bash
npm run dev
```
Backend runs at `http://localhost:5000`. Health check: `http://localhost:5000/api/health`.

### Step B: Frontend Setup
Open a second terminal:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Frontend runs at `http://localhost:5173`.

### Seeded Demo Accounts (after `npm run seed`)
- **Librarian (Admin):** `librarian@krmu.edu.in` / `password123`
- **Student (Customer):** `student@krmu.edu.in` / `password123`
- **Second Library Admin:** `admin@ncrtechlibrary.in` / `password123`

---

## 2. Live Deployment Guide (Render + Vercel)

### Step 1: Push Project to GitHub
Push this entire repository (containing `backend/` and `frontend/`) to GitHub.

### Step 2: MongoDB Atlas Setup
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Network Access**, allow access from anywhere (`0.0.0.0/0`) so Render can connect.
3. Under **Database Access**, create a DB user and copy the connection string (`mongodb+srv://...`).

### Step 3: Deploy Backend on Render
1. Go to [Render](https://render.com) → **New +** → **Web Service**.
2. Connect your GitHub repo.
3. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add **Environment Variables**:
   - `MONGO_URI` = your MongoDB Atlas URI
   - `JWT_SECRET` = strong random string
   - `CLIENT_URL` = your Vercel URL (e.g. `https://your-app.vercel.app`) — you can update this right after Vercel deploys!
   - `SMTP_HOST` = `smtp.gmail.com`
   - `SMTP_PORT` = `587`
   - `SMTP_SECURE` = `false`
   - `SMTP_USER` = your Gmail address
   - `SMTP_PASS` = your 16-character Gmail App Password
   - `EMAIL_FROM` = `"SmartLibrary <your_email@gmail.com>"`
5. Click **Deploy** and copy your live Render URL (e.g. `https://smart-library-api.onrender.com`).

### Step 4: Deploy Frontend on Vercel
1. Go to [Vercel](https://vercel.com) → **Add New Project** → Import your GitHub repo.
2. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://your-render-backend.onrender.com/api`
4. Click **Deploy**.
5. Copy your live Vercel URL and paste it into Render's `CLIENT_URL` environment variable, then trigger a redeploy on Render.
