"""Seed the database with initial roles and skills from the txt files.

Runs on startup. It is idempotent — existing rows are left untouched, and only
missing roles/skills are inserted. It also adds a few sample users the first
time so the search pages have something to show.
"""

from pathlib import Path

from sqlalchemy.orm import Session

from models import Role, Skill, User

DATA_DIR = Path(__file__).resolve().parent / "data"


def _read_lines(filename: str) -> list[str]:
    path = DATA_DIR / filename
    if not path.exists():
        return []
    lines = path.read_text(encoding="utf-8").splitlines()
    # trim, drop blanks, de-duplicate (case-insensitive) preserving order
    seen: set[str] = set()
    out: list[str] = []
    for raw in lines:
        name = raw.strip()
        if not name:
            continue
        key = name.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(name)
    return out


def seed_roles_and_skills(db: Session) -> None:
    existing_roles = {r.name.lower() for r in db.query(Role).all()}
    for name in _read_lines("roles.txt"):
        if name.lower() not in existing_roles:
            db.add(Role(name=name))
    existing_skills = {s.name.lower() for s in db.query(Skill).all()}
    for name in _read_lines("skills.txt"):
        if name.lower() not in existing_skills:
            db.add(Skill(name=name))
    db.commit()


# A handful of demo users so the User search and Admin pages aren't empty on a
# fresh database. Only inserted when there are zero users.
SAMPLE_USERS = [
    ("Alice Chen", "Technical", ["Python", "React", "FastAPI", "SQL"], "Berlin, DE"),
    ("Bob Martinez", "Business", ["Sales", "Fundraising", "Business Strategy"], "London, UK"),
    ("Carla Reyes", "Creative", ["UI/UX Design", "Graphic Design", "Content Writing"], "Lisbon, PT"),
    ("David Okoro", "Operations", ["Operations Management", "Project Management", "Finance"], "Amsterdam, NL"),
    ("Emma Wilson", "Technical", ["Python", "Machine Learning", "Data Analysis", "SQL"], "Berlin, DE"),
    ("Frank Li", "Technical", ["JavaScript", "TypeScript", "React", "Node.js"], "Paris, FR"),
    ("Grace Kim", "Creative", ["UI/UX Design", "Product Management"], "London, UK"),
    ("Henry Adams", "Business", ["Marketing", "Sales", "Content Writing"], "Munich, DE"),
]


def seed_sample_users(db: Session) -> None:
    if db.query(User).count() > 0:
        return
    roles = {r.name: r for r in db.query(Role).all()}
    skills = {s.name: s for s in db.query(Skill).all()}
    for name, role_name, skill_names, location in SAMPLE_USERS:
        role = roles.get(role_name)
        if not role:
            continue
        user = User(name=name, role=role, location=location)
        user.skills = [skills[s] for s in skill_names if s in skills]
        db.add(user)
    db.commit()


def run_seed(db: Session) -> None:
    seed_roles_and_skills(db)
    seed_sample_users(db)
