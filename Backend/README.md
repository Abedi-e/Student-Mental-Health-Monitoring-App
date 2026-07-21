# Student Wellness Backend

Django + Django REST Framework + PostgreSQL backend for the Student Wellness
mobile app. Provides JWT authentication, role-based access (student /
counsellor / admin), a counsellor approval workflow, mood tracking,
appointment booking, student-counsellor chat, and pseudonymous "anonymous"
accounts.

Everything lives in a single Django app called **`core`** -- every table is
named `core_<modelname>` (e.g. `core_user`, `core_appointment`), matching
the SQL schema this was built from exactly. Primary keys are UUIDs, not
auto-incrementing integers.

## Setup

### 1. Install PostgreSQL and create a database

Install PostgreSQL 14+ if you haven't already, then create a database:

```sql
CREATE DATABASE student_wellness;
```

### 2. Python environment

```bash
python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # macOS/Linux
pip install -r requirements.txt
```

### 3. Environment variables

Copy `.env.example` to `.env` and fill in your own values:

```
DJANGO_SECRET_KEY=replace-with-a-long-random-string
DB_NAME=student_wellness
DB_USER=postgres
DB_PASSWORD=your-postgres-password
DB_HOST=localhost
DB_PORT=5432
```

If `DB_NAME` is left blank, Django falls back to a local SQLite file --
handy for a quick check without Postgres installed, but you should be
running Postgres for real use.

### 4. Create the tables

```bash
python manage.py migrate
```

This creates all 9 app tables (`core_user`, `core_counsellor`,
`core_availabilityslot`, `core_appointment`, `core_chatroom`,
`core_message`, `core_wellnesscontent`, `core_assessment`,
`core_moodentry`) plus Django's own auth/admin/session tables.

### 5. Create an admin account

```bash
python manage.py createsuperuser
```

Note: since login happens via **email** (not username -- see below), Django
will prompt for email address first, then username, then password.

Then open a Django shell and set its role to admin (the app distinguishes
roles via the `role` field, separate from Django's `is_staff`/`is_superuser`):

```bash
python manage.py shell -c "
from core.models import User
u = User.objects.get(email='YOUR_EMAIL')
u.role = User.Role.ADMIN
u.full_name = 'Your Name'
u.save()
"
```

### 6. (Optional) Seed sample data

```bash
python manage.py seed_data
```

Creates 4 students, 4 counsellors (one in each approval state), mood
history, appointments, and chat conversations. Safe to run more than once.
All seeded accounts use the password `DemoPass123!`.

### 7. Run the server

```bash
python manage.py runserver
```

API at `http://127.0.0.1:8000/api/`, admin site at `http://127.0.0.1:8000/admin/`.

For your phone/Expo Go to reach this, run with `python manage.py runserver 0.0.0.0:8000`
and use your computer's local network IP (not `localhost`) in the mobile app's `app/api.ts`.

## Logging in: email, not username

The mobile app's login screen only collects email + password (no separate
username field), so `USERNAME_FIELD = "email"` on the `User` model -- this
applies everywhere, including the Django admin site at `/admin/login/`.
`username` still exists as a required, unique column (matches the original
SQL schema) and is auto-generated from the email's local part at
registration time if the caller doesn't supply one -- the mobile app never
does, so this always kicks in for accounts created through the app.

## The counsellor approval workflow

Registering with `role=counsellor` creates the user immediately, but their
`Counsellor` profile starts with `approval_status=pending`. They are
**not** returned by `GET /api/counsellors/` (the student-facing list) until
an admin approves them, and the backend also rejects any attempt to book
an appointment with a non-approved counsellor directly -- this is enforced
server-side, not just by the mobile app's UI only showing approved ones.

To approve: log into `/admin/`, go to **Core → Counsellors**, select the
pending one(s), and use the "Approve selected counsellors" action -- no
custom code needed, this is plain Django admin. Or call
`POST /api/counsellors/<id>/approve/` with `{"approve": true}` as an admin.

## "Anonymous" accounts are real accounts with a pseudonym

`POST /api/register-anonymous/` (no body needed) creates a genuine `User`
row with a randomly generated display name (e.g. `Guest_4821`), a
placeholder email, and a random password nobody ever sees -- then returns
JWT tokens directly, same shape as `/api/token/`. Since no real name or
email is ever collected, the anonymity is structural: there's nothing real
on file to expose later, not just something hidden from view.

The mobile app stores these tokens exactly like a real login, so the same
pseudonymous identity persists across app restarts on that device via the
normal session-restore flow -- no separate "remember the guest name"
mechanism needed. Because it's a real account, mood check-ins, booking,
and chat all work normally for it. A fresh identity is only generated when
there's no valid saved session to restore (first install, or after an
explicit logout).

## API reference

All endpoints are under `/api/`. Authenticated requests need
`Authorization: Bearer <access_token>`.

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| POST | `/register/` | anyone | Create a student or counsellor account. Body: `email`, `password`, `full_name`, `role` (`username` optional -- auto-generated from email if omitted) |
| POST | `/register-anonymous/` | anyone | No body. Creates a pseudonymous account, returns `{access, refresh}` directly |
| POST | `/token/` | anyone | Login -- body: `email`, `password`. Returns `{access, refresh}` |
| POST | `/token/refresh/` | anyone | Refresh an access token |
| GET/PATCH | `/me/` | authenticated | Your own profile |
| GET | `/counsellors/` | authenticated | Approved counsellors only |
| GET | `/counsellors/pending/` | admin | Counsellors awaiting approval |
| POST | `/counsellors/<id>/approve/` | admin | `{"approve": true\|false}` |
| GET/POST | `/moods/` | authenticated | Your mood history / log today's mood |
| GET | `/moods/all/` | admin | Every student's mood entries |
| GET/POST | `/appointments/` | authenticated | Your appointments |
| GET/PATCH/DELETE | `/appointments/<id>/` | authenticated | Reschedule (PATCH `appointment_date`) or cancel (PATCH `status=cancelled` recommended over DELETE, to preserve history) |
| GET | `/appointments/mine-as-counsellor/` | counsellor | Appointments booked with you |
| GET/POST | `/chatrooms/` | authenticated | Your chat threads / start one (`{"counsellor": "<id>"}`) |
| GET/POST | `/chatrooms/<id>/messages/` | participant only | Read/send messages in a thread |
| GET | `/wellness-content/` | authenticated | Breathing/music/relaxation/resource content (managed via `/admin/`) |
| GET/POST | `/tool-engagement/` | authenticated | Log a `started`/`completed` event for a wellness tool |
| GET/POST | `/resource-views/` | authenticated | Log that you opened a piece of wellness content |
| GET | `/assessment-templates/` | authenticated | PSS-10 / DASS-21 question structure (text blank until your institution adds licensed wording -- see below) |
| GET/POST | `/assessments/` | authenticated | Your submission history / submit raw answers (scores computed server-side) |
| GET | `/counsellor/students/<user_id>/insights/` | counsellor, with a relationship to that student | One student's assessment trend, engagement summary, and your appointments with them |
| GET | `/counsellor/campus-insights/` | any approved counsellor | Aggregate-only: campus DASS-21 averages, anonymous-vs-named screening breakdown, most-viewed resources |
| GET | `/admin/dashboard/` | admin | Aggregate-only: distress trend by week, counsellor load/capacity, anonymous-vs-named ratio, feature popularity |

## Standardized assessments: PSS-10 and DASS-21

`core/scoring.py` implements the published scoring methodology for both
instruments (response scales, DASS-21's three 7-item subscales, PSS-10's
reverse-scored items, severity banding) -- this is well-documented,
factual clinical scoring methodology, not the instruments' own
copyrighted question wording. **Question text is intentionally blank**
on every seeded `AssessmentQuestion` -- add the actual, properly licensed
wording via `/admin/` → Core → Assessment templates, once your
institution has secured the right to use these specific instruments.
Submitting and scoring works correctly without the text ever being
filled in (confirmed via direct API testing) -- it only affects what the
person actually reads on screen when answering.

To submit: `POST /api/assessments/` with
`{"template": "<template_id>", "answers": [{"question": "<id>", "raw_value": N}, ...]}`
-- one answer per question, in any order. The backend validates the count
and range, then computes and caches the severity/subscale scores; the
mobile app never computes this itself.

## Privacy boundaries on the insights endpoints

- A counsellor can only see detailed insights for a student they have an
  actual appointment or chat history with (any status, including
  cancelled) -- being an approved counsellor in general does not grant
  visibility into the whole student body. Verified: a counsellor with no
  such relationship gets `403`.
- `campus-insights` and `admin/dashboard` never include a student name,
  ID, or any other individual identifier -- every field is a count or
  average grouped across multiple people. Verified by inspecting the
  actual response shape, not just the code.
- Students cannot access any of the three insights/dashboard endpoints,
  including their own -- those are staff-only views by design.

## The mobile app is wired up

Unlike earlier in this project, the Expo app is **not** just using mock
data anymore. Currently connected to this real API: Login/Register,
Anonymous (pseudonymous accounts), mood check-in, the counsellor list,
booking (including reschedule/cancel), and chat (with simple polling for
replies, since there's no WebSocket/Channels push wired up).

Before testing on a phone, open the mobile project's `app/api.ts` and set
`API_BASE_URL` to your computer's actual local network IP, and make sure
Django is running with `0.0.0.0:8000` as described above.

`appointment_date` is a **single combined timestamp**, not separate
date/time fields -- the mobile app combines the calendar date and time
slot into one ISO datetime string (e.g. `2026-07-01T11:00:00Z`) before
sending.

## Counsellor and admin dashboards now live in the Expo app

Login routes to a different home screen based on `role`, all in the same
codebase: students land on the existing Dashboard, counsellors land on a
new `CounsellorDashboardScreen` (which shows a "pending approval" gate
instead of real data until an admin approves them), and admins land on a
new `AdminDashboardScreen`. This applies on fresh login *and* on session
restore on app reopen -- both were updated together so a counsellor or
admin never gets misrouted to the student dashboard.

Counsellor-facing: a student list (only people they actually have an
appointment/chat with), a per-student insights screen with real charts
(DASS-21/PSS-10 trend lines, self-care engagement bar chart, appointment
history), the Campus Insights aggregate view, and their own appointments.

Admin-facing: the institutional dashboard (distress trend line chart,
counsellor load, anonymous-vs-named, feature popularity), plus a new
in-app counsellor-approval screen -- approving someone no longer requires
leaving the app for `/admin/`.

Charts are custom-built on `react-native-svg`, which was already a
required dependency (added earlier for `lucide-react-native` icons) --
no new package install needed for this.

## What's not done yet

- The structured assessment system, tool-engagement tracking, and
  resource-view tracking have working, tested endpoints, but the mobile
  app's Start Assessment / Wellness Tools screens (student-facing) still
  use local mock data and don't log to these yet -- there's nothing for
  the new charts to show until that's connected.
- Counsellors still have no way to *reply* to chats or manage their own
  availability slots from the app -- only the insights/approval screens
  were built. Chat replies and availability management still go through
  direct API calls or `/admin/`.
- Chat uses polling (checks for new messages every few seconds while the
  screen is open), not real-time push. Fine for testing/demo purposes, but
  worth knowing if performance matters at scale.
- `CORS_ALLOW_ALL_ORIGINS=True` is fine for local development only --
  tighten this before deploying anywhere real.
