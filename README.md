# ORA Gym & Padel - Gym Membership Management System

CS 341 Database Systems course project. A front desk web app for ORA Gym & Padel,
built with Next.js (React) and a PostgreSQL database hosted on Supabase.

## Folders

```
database/                   The whole database, in 5 SQL files run in order:
                            01 tables, 02 functions and procedures, 03 triggers,
                            04 views, 05 sample data
lib/db.js                   Connection to PostgreSQL (pg library) + helpers
lib/session.js, lib/auth.js Login session (signed cookie) and the logged-in user
middleware.js               Sends logged-out users to the login page; Payments is manager only
components/                 Small shared pieces (status badge, messages)
app/layout.js               Sidebar and page frame
app/login/                  Staff login and logout
app/page.js                 Dashboard
app/customers/              Customers list, add, edit, delete, customer history
app/memberships/            Create, freeze, unfreeze, delete memberships
app/bookings/               Book padel courts (members or guests), cancel
app/payments/               Record payments, change payment status
```

Each screen has a `page.js` (what you see, plus its SELECT queries) and an
`actions.js` (what the buttons do: INSERT, UPDATE, DELETE and CALL procedure).

## 1. Set up the database (Supabase)

1. Create a project at supabase.com and note the database password.
2. Open **SQL Editor** and run the files in `database/` one by one, in order:
   `01_tables.sql`, `02_functions_procedures.sql`, `03_triggers.sql`, `04_views.sql`, `05_sample_data.sql`.
3. Check **Table Editor**: 8 tables with sample data.

The files can be run again at any time (start from 01); 01 drops and recreates everything.

**Open it in pgAdmin (optional):** Supabase > **Connect** > **Session pooler**.
In pgAdmin: Register > Server, use that host, port 5432, database `postgres`,
the username shown (postgres.xxxx), your password, SSL mode `require`.

## 2. Run the app on your laptop

1. Copy `.env.example` to `.env.local`.
2. In Supabase > **Connect** > **Transaction pooler**, copy the connection string,
   put your password in it, and paste it as `DATABASE_URL` in `.env.local`.
3. Run:
   ```
   npm install
   npm run dev
   ```
4. Open http://localhost:3000 and log in.

## Logins (sample data)

| Username | Password   | Role         | Can see                                  |
|----------|------------|--------------|------------------------------------------|
| manager  | Manager123 | Manager      | Everything, including Payments and revenue |
| screen1  | Screen1Pass | Receptionist (front desk screen 1) | Everything except Payments and revenue   |
| screen2  | Screen2Pass | Receptionist (front desk screen 2) | Everything except Payments and revenue   |

Passwords are stored in the staff table as scrypt hashes, not as plain text.

## 3. Deploy on Vercel

1. Push this folder to GitHub (`.env.local` is ignored, so the password stays private).
2. In Vercel, **Add New Project** and import the repo.
3. Under **Environment Variables**, add `DATABASE_URL` with the same
   Transaction pooler string.
4. Deploy.
