# Foundermatch

A simple platform where people sign up with their **role** and **skills**, then
discover other members who are similar to them. It comes with an **admin panel**
to manage roles, skills, and users.

This is the MVP. It runs entirely on your own computer — no accounts, no cloud,
no payment. Everything is stored in a single local database file.

---

## What's inside

| Part | What it does | Address when running |
|------|--------------|----------------------|
| **User website** | Sign up (name, role, skills, location) and find similar people | http://localhost:3000 |
| **Admin website** | Manage roles & skills, search users, view all users | http://localhost:3001 |
| **Backend (API)** | Stores the data and does the matching | http://localhost:8000 |
| **Database** | A single SQLite file (`backend/app.db`), created automatically | — |

---

## How to run it (the easy way)

You only need two free programs installed first:

1. **Python** (version 3.9 or newer) — https://www.python.org/downloads/
2. **Node.js** (LTS version) — https://nodejs.org

Once those are installed:

1. Open a terminal **in this project folder**.
2. Run this single command:

   ```
   python run-project.py
   ```

   (On some systems the command is `python3 run-project.py`.)

That's it. The script sets everything up the first time and starts all three
parts. The first run takes a few minutes because it downloads the required
packages; later runs are fast.

When you see the message that everything is ready, open your web browser:

- **User website:** http://localhost:3000
- **Admin website:** http://localhost:3001

**To stop everything:** click on the terminal window and press **Ctrl + C** once.
All three parts shut down together.

---

## How to use it

### As a user (http://localhost:3000)
1. Fill in your **name**, pick **one role**, choose one or more **skills**, and
   optionally type your **location**.
2. Click **Sign up & find matches**.
3. You'll land on the **matches** page showing other people similar to you,
   ranked by how many skills you share (and whether you have the same role).

### As an admin (http://localhost:3001)
- **Roles & Skills** — add, rename, or delete roles and skills. Duplicate names
  are blocked, and you can't delete something that's still being used by a user.
  Click a column heading to sort.
- **Search** — pick a role and/or some skills at the top, then click **Search**.
  Results appear in a sortable, paginated table.
- **Users** — see every registered user. Toggle between **Table** and **Card**
  views in the top-right.

---

## A few notes

- **Sample data:** the database starts with the four roles (Technical, Business,
  Creative, Operations), a list of common skills, and a handful of example users
  so the pages aren't empty. You can change all of this from the admin panel.
- **Roles & skills come from text files:** the starter lists live in
  [backend/data/roles.txt](backend/data/roles.txt) and
  [backend/data/skills.txt](backend/data/skills.txt). They are loaded the first
  time the backend runs.
- **Location:** location is collected and stored, but the MVP does **not** yet
  rank matches by distance — matching is based on shared skills and role. The
  database already has the columns needed to add distance-based matching later.
- **Starting fresh:** to wipe all data and start over, stop the app and delete
  the file `backend/app.db`. It will be recreated with the sample data next time.

---

## Folder structure

```
.
├── run-project.py        ← run this to start everything
├── README.md
├── backend/              ← FastAPI + SQLite API
│   ├── main.py           ← all API endpoints
│   ├── models.py         ← database tables
│   ├── schemas.py        ← request/response shapes + validation
│   ├── seed.py           ← loads initial roles, skills, sample users
│   ├── database.py       ← SQLite connection
│   ├── requirements.txt  ← Python libraries
│   └── data/
│       ├── roles.txt
│       └── skills.txt
├── user-frontend/        ← user website (Next.js, port 3000)
└── admin-frontend/       ← admin website (Next.js, port 3001)
```

---

## For developers (optional)

Each part can also be run on its own:

```bash
# Backend
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# interactive API docs: http://localhost:8000/docs

# User website
cd user-frontend && npm install && npm run dev      # port 3000

# Admin website
cd admin-frontend && npm install && npm run dev     # port 3001
```

The frontends call the backend at `http://localhost:8000` by default. To point
them elsewhere, create a `.env.local` file in a frontend folder with:

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Main API endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/roles` | list roles |
| POST / PUT / DELETE | `/api/roles[/{id}]` | manage roles (admin) |
| GET | `/api/skills` | list skills |
| POST / PUT / DELETE | `/api/skills[/{id}]` | manage skills (admin) |
| POST | `/api/users/signup` | create a user |
| GET | `/api/users/{id}/similar` | find users similar to a user |
| GET | `/api/users/search` | filter by role/skills, sortable + paginated |
| GET | `/api/users` | list all users (admin) |
