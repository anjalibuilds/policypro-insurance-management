# PolicyPro — Insurance Management Platform

A full-stack internship-style enterprise app: Flask REST API + React (Vite/Tailwind) frontend,
covering customer, policy, claim, premium, document and reporting modules across three roles
(Administrator, Agent, Customer).

## Quick start

### 1. Backend (Flask API — runs on :5000)

```bash
cd backend
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
python seed.py           # creates the DB and demo data
python app.py             # starts the API on http://localhost:5000
```

### 2. Frontend (React — runs on :5173, proxies /api to :5000)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**.

### Demo accounts (created by `seed.py`)

| Role      | Email                       | Password     |
|-----------|------------------------------|--------------|
| Admin     | anjali@gmail.com             | anjali9812   |
| Agent     | akash@gmail.com              | akash9812    |
| Customer  | dibya@gmail.com              | dibya9812    |
| Customer  | miloni@gmail.com             | miloni9812 |

You can also register a brand-new customer account from the login screen.

---

## What's implemented

**All 6 core modules** from the spec, fully working end to end and covered by the three roles
(Admin / Agent / Customer) with matching permissions on the API:

- **Role-specific dashboards** — each role sees a genuinely different view, scoped to their
  actual responsibilities (not just the same charts with different nav items):
  - **Administrator** — business-wide overview: active policies, total customers, employee
    headcount, premium revenue, policy portfolio mix, claims pipeline, customer growth
  - **Insurance Agent** — an operational queue: claims awaiting review, overdue premiums to
    follow up on, policies expiring soon, quick actions to register a customer or create a policy
  - **Customer** — a strictly personal view: only *their own* policies, *their own* upcoming
    payments, and *their own* claim statuses — never other customers' data
- **Customer Management** — register, view, edit, search, per-customer history
- **Policy Management** — create, view, renew, cancel, automatic expiry detection, QR-code
  verification, downloadable PDF certificate
- **Claim Management** — submit, attach supporting documents, verify → approve/reject workflow,
  claim history
- **Premium Tracking** — schedule payments, mark paid, automatic overdue detection, email + SMS
  due reminders
- **Document Management** — upload identity/policy/claim documents, download, delete, automatic
  OCR text extraction on images
- **Reports Dashboard** — live charts (policy mix, claim pipeline, customer growth), PDF and
  Excel export of the full business snapshot


**Two honest scope calls**, made so the whole thing actually runs locally out of the box instead
of requiring infrastructure you'd have to stand up yourself:
- **Database:** SQLite instead of PostgreSQL. The code is 100% SQLAlchemy — to point it at
  Postgres instead, just set `DATABASE_URL=postgresql://user:pass@host/db` before running.
- **Email/SMS:** both log a fully-formed message to the console/log instead of calling a real
  provider (no SMTP/Twilio credentials exist for a demo project). Swap `MAIL_BACKEND=smtp` and
  fill in `MAIL_*` env vars in `backend/config.py` for real email; do the same in
  `services/sms_service.py` for a real SMS gateway.

Everything else — auth, roles, workflows, uploads, exports, QR, OCR hook, charts — is fully wired
and was tested end-to-end (server + browser) while building this.

---

## Project structure

```
insurance-platform/
├── backend/
│   ├── app.py                # Flask app factory + blueprint registration
│   ├── config.py              # All configuration (DB, JWT, uploads, mail, etc.)
│   ├── extensions.py          # Shared Flask extension instances
│   ├── seed.py                 # Demo data seed script
│   ├── models/                # SQLAlchemy models
│   ├── routes/                 # Blueprints: auth, customers, policies, claims, premiums, documents, reports, users
│   ├── schemas/                # Marshmallow request validation
│   ├── services/                # email, sms, pdf, excel, qr, ocr
│   ├── utils/                    # decorators, audit logging, file helpers
│   └── uploads/ / reports/       # runtime-generated files (gitignored)
└── frontend/
    ├── src/
    │   ├── pages/                # one file per module (Dashboard, Customers, Policies, ...)
    │   ├── components/           # Modal, DataTable, Stamp badge, form controls, etc.
    │   ├── context/               # Auth, Theme (dark mode), I18n
    │   ├── layouts/AppShell.jsx   # sidebar + topbar shell
    │   └── services/api.js        # axios client with JWT interceptor
    └── vite.config.js             # dev proxy to :5000
```

## Design notes

The UI follows a "ledger & seal" visual language rather than a generic dashboard template:
a navy/paper palette, a serif display font (Fraunces) paired with IBM Plex Sans/Mono, and a
signature rotated **stamp badge** (used for every policy/claim/payment status) that echoes the
physical world of insurance documents and approvals. Dark mode and the language toggle live in
the top bar; every list has search, filters and pagination; every mutation gives toast feedback.

## Deploying for real

- Swap SQLite → PostgreSQL via `DATABASE_URL`.
- Set real `SECRET_KEY` / `JWT_SECRET_KEY` env vars.
- Point `MAIL_BACKEND=smtp` at a real provider, and swap the SMS mock for a real gateway
  (Twilio, MSG91, etc.) in `services/sms_service.py`.
- `gunicorn app:app` for the backend; `npm run build` + serve `frontend/dist` as static files
  (e.g. behind Nginx, or on Vercel per the original tech-stack suggestion).
