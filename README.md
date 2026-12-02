# EcoTrack — Smart Waste Management Platform

EcoTrack is a responsive, full-stack waste management application for recording and classifying waste, arranging pickups, and understanding personal recycling activity. The existing Python command-line tool is preserved as a lightweight alternative.

## What it does

- **Personal dashboard:** live totals for recorded waste, recyclable share, biodegradable material, open pickup requests, monthly trends, and recent activity.
- **Waste log and sorting guide:** record material and quantity in kilograms, see category-specific guidance, and browse your own history.
- **Pickup management:** request a collection date, review pickup history, and follow Pending, Scheduled, Collected, or Cancelled status updates.
- **Recycling analytics:** view real monthly and category breakdowns, with a CSV export for a selected month.
- **Environmental impact:** see recorded recyclable quantities, a personal progress goal, and a clearly disclosed illustrative emissions estimate.
- **Accounts and administration:** register and sign in, edit your profile, manage pickup statuses, view registered users and platform-wide totals, and edit or pause category guidance.
- **Display preferences:** responsive layouts, a collapsible desktop navigation, and persistent light/dark mode.

EcoTrack does not create demo accounts or seed sample activity. Dashboard figures and charts come from records users actually add.

## Technology

- **Frontend:** React, JavaScript, Vite, Tailwind CSS, Chart.js, React Router, Lucide icons
- **Backend:** Python, Flask, SQLite
- **Authentication:** Werkzeug scrypt password hashes and HTTP-only, same-site session cookies

## Project layout

```text
smart-waste-management-system/
├── backend/
│   ├── app.py
│   ├── database.py
│   ├── models.py
│   ├── requirements.txt
│   ├── routes/
│   └── tests/
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── screenshots/
├── main.py                 # Preserved command-line application
├── README.md
└── .gitignore
```

## Requirements

- Python 3.10 or later
- Node.js 20.19+ or 22.12+
- npm

## Run locally

From the project root, create and activate a Python virtual environment, then install the backend dependency:

**Windows PowerShell**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
```

**macOS / Linux**

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
```

Install the frontend dependencies:

```bash
cd frontend
npm install
cd ..
```

Start the Flask API in one terminal:

```bash
python -m backend.app
```

Start the React development server in a second terminal:

```bash
cd frontend
npm run dev
```

Open the local URL printed by Vite (by default `http://127.0.0.1:5173`). Vite proxies `/api` requests to Flask on `http://127.0.0.1:5000`. SQLite creates `backend/data/ecotrack.db` automatically the first time the backend starts.

For repeatable local sessions, set a persistent secret before starting Flask. Without one, EcoTrack generates a development-only secret when the process starts, so signing out/in may be necessary after restarting the API.

```powershell
$env:ECOTRACK_SECRET_KEY = python -c "import secrets; print(secrets.token_hex(32))"
python -m backend.app
```

## Administrator setup

1. Register a normal account in the web app.
2. From the project root, promote that account using its registered email:

   ```bash
   python -m backend.app create-admin admin@example.com
   ```

3. Sign out and sign back in to refresh the account role and open **Admin console** from the workspace navigation.

The command only promotes an existing account; it does not create a default or publicly known administrator password.

## Build and serve the frontend

Create a production frontend bundle:

```bash
cd frontend
npm run build
```

The built files are written to `frontend/dist`. When this directory exists, Flask serves the built single-page application and its `/assets` files alongside the API. Configure a production WSGI server and HTTPS reverse proxy for deployment; do not use Flask's development server in production.

In production, set a long, unique `ECOTRACK_SECRET_KEY`, set `ECOTRACK_ENV=production`, and enable secure cookies with `ECOTRACK_COOKIE_SECURE=1` when serving over HTTPS. The application refuses production startup if the secret key is missing.

Optional environment settings:

| Variable | Purpose | Default |
| --- | --- | --- |
| `ECOTRACK_SECRET_KEY` | Flask session signing key | Random development-only value |
| `ECOTRACK_ENV` | Set to `production` to require a secret key | Unset |
| `ECOTRACK_DATABASE` | SQLite database file path | `backend/data/ecotrack.db` |
| `ECOTRACK_COOKIE_SECURE` | Set to `1` when HTTPS is enabled | Disabled for local development |
| `ECOTRACK_HOST` | Flask development-server host | `127.0.0.1` |
| `ECOTRACK_PORT` | Flask development-server port | `5000` |
| `ECOTRACK_DEBUG` | Enable Flask debug mode locally | Disabled |

## API overview

All JSON endpoints are prefixed with `/api`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register and sign in |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Sign out |
| `GET`, `PATCH` | `/api/auth/profile` | Read or update the signed-in profile |
| `GET`, `POST` | `/api/records` | List or record personal waste |
| `GET` | `/api/categories` | List active waste categories and guidance |
| `GET`, `POST` | `/api/requests` | List or request a pickup |
| `PATCH` | `/api/requests/<id>/status` | Update a pickup status (administrator only) |
| `GET` | `/api/dashboard` | Read personal dashboard totals and activity |
| `GET` | `/api/analytics` | Read monthly and category statistics |
| `GET` | `/api/impact` | Read recorded recycling and disclosed estimates |
| `GET` | `/api/export/monthly.csv?month=YYYY-MM` | Download a monthly CSV |
| `GET` | `/api/admin/overview` | View platform-wide users, requests, and totals |
| `GET` | `/api/admin/categories` | View category guidance and availability (administrator only) |
| `PATCH` | `/api/admin/categories/<name>` | Update category guidance or availability (administrator only) |
| `GET` | `/api/health` | Check API availability |

## Impact estimate and data notes

The impact page uses a simplified factor of **0.9 kg CO₂e per kg recorded as recyclable**. It is an educational estimate—not a measured outcome, lifecycle assessment, or guaranteed emissions reduction. Material type, contamination, local recycling infrastructure, and the materials replaced can substantially change actual impacts. The progress target is a personal tracking milestone, not an externally validated standard.

Household waste classifications and disposal recommendations are general guidance. Follow local municipal rules, especially for hazardous materials.

## Run tests

From the project root:

```bash
python -m unittest backend.tests.test_api -v
```

Build and audit the frontend:

```bash
cd frontend
npm run build
npm audit --omit=dev
```

## Keep using the original CLI

The original command-line workflow is still available from the project root:

```bash
python main.py
```

It supports waste classification, disposal suggestions, saved records, and quantity summaries, including the hazardous household waste category.
