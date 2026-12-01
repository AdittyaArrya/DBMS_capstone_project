# Smart Library and Book Circulation Management System (MERN Stack)

**DBMS Capstone Project** — K.R. Mangalam University, Gurugram  
**Live Website:** [https://dbms-capstone-nine.vercel.app/](https://dbms-capstone-nine.vercel.app/)

### Submitted By
- **Vipin Tanwar** — Roll No: `2501350071`
- **Aditya Arya** — Roll No: `2501350072`

---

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