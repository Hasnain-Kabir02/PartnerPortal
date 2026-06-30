# Betopia Partner Portal — Fullstack SaaS Application

This is a complete, production-ready, multi-role Partner Portal for **Betopia** (a software automation and technology services company) built using React, Node.js + Express, and PostgreSQL.

The system serves three user roles:
1. **PSM (Partner Success Manager)**: Registers leads, links referred projects, issues invoices, and generates HTML partnership contracts.
2. **Partner**: Refers client leads, tracks referral pipelines via Kanban boards, and signs contracts.
3. **Client**: Views project milestones via a Jira-style board, reviews outstanding invoices, and pays billing.

---

## Technical Stack

- **Frontend**: React (Vite) + Tailwind CSS + Lucide Icons + React Context API
- **Backend**: Node.js + Express (REST API)
- **Database**: PostgreSQL (v18)
- **Auth**: JWT-based cookie session management (`httpOnly`, `sameSite: strict`)

---

## Folder Structure

```text
/
├── package.json             # Root workspace runner
├── client/                  # Frontend Vite + React application
│   ├── src/                 # React source code (components, pages, context)
│   └── package.json         # Client dependencies
└── server/                  # Backend Express REST API
    ├── config/              # Pool database connection
    ├── db/                  # SQL Migrations and Seeding scripts
    ├── middleware/          # JWT Auth & RBAC Route guards
    ├── routes/              # Express Router endpoints
    ├── utils/               # Loggers, Scorer, and Mailer stubs
    └── package.json         # Server dependencies
```

---

## Getting Started

### 1. Database Setup (Port 5433)
The project is configured to run on a custom user-space PostgreSQL instance on port `5433` (to avoid password prompts or requiring administrative system modifications on default port `5432`).

If the database is not already running, start it using the following commands in PowerShell:
```powershell
# Remove stale lock file if present
Remove-Item -Path "db-data/postmaster.pid" -ErrorAction SilentlyContinue

# Start the PostgreSQL daemon process
Start-Process "C:\Program Files\PostgreSQL\18\bin\postgres.exe" -ArgumentList "-D", "db-data", "-p", "5433" -NoNewWindow
```

### 2. Environment Variables (.env)
Create a `.env` file in the `/server` directory with the following variables (already pre-configured in this repository):
```env
PORT=3001
DB_USER=postgres
DB_HOST=127.0.0.1
DB_PORT=5433
DB_NAME=postgres
DB_PASSWORD=
JWT_SECRET=betopiasecretjwtkey123!
NODE_ENV=development
```

### 3. Install Dependencies
Install all root, client, and server dependencies:
```bash
# In the root project folder
npm run install:all
```

### 4. Run the Application
Start both the backend server and the frontend client concurrently:
```bash
# In the root project folder
npm run dev
```
- Frontend will boot up at: [http://localhost:5173](http://localhost:5173)
- Backend API will listen at: [http://localhost:3001](http://localhost:3001)

---

## Demo Login Credentials

For testing and reviewing the application, you can use the **Quick Demo Access** buttons on the Login page, or enter the credentials manually. The default password for all demo accounts is **`password123`**:

| User Role | Email | Password |
| :--- | :--- | :--- |
| **PSM Manager** | `psm@betopia.io` | `password123` |
| **Partner Agent** | `partner@betopia.io` | `password123` |
| **Client Portal** | `client@betopia.io` | `password123` |

---

## Key Features Implemented

1. **Role-Based Pipelines (Kanban)**: PSM manages all leads; Partners can register and track their own referred deals. Drag-and-drop updates statuses instantly.
2. **Auto-Provisioning**: Moving a lead status to **Won** automatically creates:
   - A client user account (if not existing) with the lead email.
   - An active **Project** linked to the client and assigned PSM.
   - An initial **Sale Order** for the deal value.
   - Two starting project milestone tasks.
3. **Jira Project Milestones**: Clients and PSMs can update milestone tasks (To Do, In Progress, Review, Done) on a task board. Completing a task dispatches notification emails.
4. **Billing & Invoices**: PSMs can issue milestone bills. Clients pay invoices directly in-app, notifying both parties and recording payment timestamps.
5. **Contract Signings & Downloads**: PSMs can draft commission agreements. Partners can review and sign them in-portal, and both roles can download them as styled HTML documents.
6. **In-App Messaging**: Participating members (Partner, Client, PSM) can chat on a messaging channel attached to the lead.
7. **Copilot Assistant**: A floating AI chat bubble provides pipeline reviews, drafts email follow-ups, and alerts about at-risk deals.
