# UniEvent Hub

> **One Campus. Every Event.**  
> A full-stack university event management platform with role-based dashboards for students, club organizers, and administrators — featuring event approvals, seat tracking, UE/EE academic credit policies, proof verification, feedback monitoring, CSV exports, and live active-user updates.

---

## Features

### Student Dashboard
- Browse and search administrator-approved campus events by category and credit type
- Register and cancel registrations with automatic seat/vacancy tracking
- Submit completion proof for attended events and claims for previous achievements
- Track verified **UE / EE credits** and certificate groups (**Group 1–3**) with a per-semester progress selector
- Submit post-event ratings and feedback (overall, content, organization, and comments)

### Organizer Dashboard
- Create, edit, and delete events with venue, capacity, deadline, fee/UPI, semester, and credit classification
- Automatic re-approval workflow when an approved event is modified
- Track event approval status and view registered student rosters

### Admin Dashboard
- Overview analytics with charts and **real-time active user count** via Socket.IO
- Verify or reject pending organizer accounts and event submissions
- Review student achievement claims with proof links and **required rejection reasons**
- Transactional approval engine that enforces per-semester **UE**, **EE**, and **maximum credit limits**
- Full user management (create, edit, activate/deactivate, delete) with bcrypt password hashing and login enforcement
- Configure per-semester credit policies and inspect saved policies across semesters
- Monitor submitted student feedback and export platform events to CSV

### Authentication & Security
- JWT-based authentication (`Authorization: Bearer <token>`) with role-based route protection (`student`, `organizer`, `admin`)
- Secret-gated administrator registration (`/admin-secret-register`)
- Passwords hashed with `bcryptjs`; deactivated accounts are blocked from logging in
- Input validation with `express-validator` and CSV formula-injection neutralization

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router 7, Axios, Framer Motion, Recharts, React Hot Toast, Socket.IO Client |
| **Backend** | Node.js, Express 5, Mongoose 8, JWT, bcryptjs, express-validator, Socket.IO, CORS, dotenv |
| **Database** | MongoDB (Atlas or replica set recommended for transactional achievement approvals) |

---

## Project Structure

```text
university-event-platform/
├── backend/
│   ├── config/db.js              # MongoDB connection setup
│   ├── controllers/              # Route handlers (auth, events, registrations, achievements, students, feedback, admin)
│   ├── middleware/               # JWT auth & admin authorization guards
│   ├── models/                   # Mongoose schemas (User, Event, Registration, Achievement, CreditPolicy, Feedback)
│   ├── routes/                   # Express API routers
│   ├── package.json
│   └── server.js                 # Express + Socket.IO server serving API and built frontend
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/               # Brand logo and assets
│   │   ├── lib/api.js            # Axios instance & Socket base URL
│   │   ├── pages/                # Landing, Login, Register, AdminSecretRegister, Student/Organizer/Admin Dashboards
│   │   ├── App.jsx               # Router & role-protected routes
│   │   ├── index.css
│   │   └── main.jsx
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
├── package.json                  # Root npm workspace scripts
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ (Node.js 22 recommended)
- **npm**
- **MongoDB** (MongoDB Atlas or a local replica set — required for transactional achievement credit approvals)

### 1. Clone & Install

```bash
git clone https://github.com/koushikreddyyy/university-event-platform.git
cd university-event-platform
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the repository root and fill in your values:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_signing_secret
ADMIN_SECRET=your_admin_registration_secret
PORT=3000
VITE_API_URL=
```

> **Note:** Leave `VITE_API_URL` empty when running from the root (same-origin `/api`). Set `VITE_API_URL=http://localhost:5000/api` only if you run `frontend` and `backend` as separate servers.

### 3. Run the Application

**Single-process mode (recommended):** Builds the frontend and serves both the app and API (plus Socket.IO) on `http://localhost:3000`.

```bash
npm run dev
```

**Production start (after build):**

```bash
npm run build
npm start
```

**Lint frontend:**

```bash
npm run lint
```

Verify the server and database connection at `http://localhost:3000/api/health`.

### 4. Create the First Admin Account

Navigate to `/admin-secret-register` and register using the `ADMIN_SECRET` configured in your `.env`. Once created, students and organizers can sign up from `/register`, and organizers can be approved from the Admin Dashboard.

---

## API Overview

| Group | Method & Endpoint | Access | Description |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Server & database status |
| **Auth** | `POST /api/auth/register` | Public | Register a student or organizer |
| | `POST /api/auth/login` | Public | Sign in and receive a JWT |
| | `GET /api/users/me` | Auth | Verify current token |
| **Events** | `GET /api/events/approved` | Public | List approved events |
| | `GET /api/events/my-events` | Organizer | List organizer's own events |
| | `POST /api/events` | Organizer | Submit a new event for approval |
| | `PUT /api/events/:id` | Organizer / Admin | Update an event (triggers re-approval if approved) |
| | `DELETE /api/events/:id` | Organizer / Admin | Delete an event without active registrations |
| **Registrations** | `POST /api/registrations/:eventId` | Student | Register for an approved event |
| | `DELETE /api/registrations/:eventId` | Student | Cancel a registration |
| | `GET /api/registrations/my` | Student | View registered events |
| | `GET /api/registrations/event/:eventId` | Organizer / Admin | View event participant roster |
| | `POST /api/registrations/:registrationId/feedback` | Student | Submit event ratings & feedback |
| **Achievements** | `POST /api/achievements` | Student | Submit a previous achievement claim |
| | `POST /api/achievements/event-completion` | Student | Submit proof for a completed event |
| | `GET /api/achievements/my` | Student | List submitted achievements |
| **Students** | `GET /api/students/performance` | Student | Credit summary & semester progress (`?semester=`) |
| | `GET /api/students/achievements` | Student | Student achievements with verification details |
| **Admin** | `POST /api/admin/register` | Secret | Register the administrator account |
| | `GET /api/admin/stats` | Admin | Dashboard statistics |
| | `GET /api/admin/organizers/pending` | Admin | Pending organizer accounts |
| | `PATCH /api/admin/organizers/verify` | Admin | Approve or reject an organizer |
| | `GET /api/admin/events` | Admin | List all events |
| | `GET /api/admin/events/pending` | Admin | Pending events awaiting review |
| | `PATCH /api/admin/events/verify` | Admin | Approve or reject an event |
| | `GET /api/admin/achievements` | Admin | Pending achievement claims |
| | `PUT /api/admin/achievements/:id` | Admin | Approve/reject claim (enforces credit limits) |
| | `GET /api/admin/credit-policy` | Admin | List all semester credit policies |
| | `PUT /api/admin/credit-policy` | Admin | Create or update a semester credit policy |
| | `GET /api/admin/users` | Admin | List all users |
| | `POST /api/admin/users` | Admin | Create a user |
| | `PUT /api/admin/users/:id` | Admin | Update user details |
| | `PUT /api/admin/users/:id/toggle-status` | Admin | Activate or deactivate a user |
| | `DELETE /api/admin/users/:id` | Admin | Delete a user |
| | `GET /api/admin/feedback` | Admin | List all student feedback |
| | `GET /api/admin/export-csv` | Admin | Download events dataset as CSV |

---

## Author

Built by **[Koushik Reddy](https://github.com/koushikreddyyy)**
