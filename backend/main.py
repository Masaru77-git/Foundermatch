"""FastAPI backend for the Foundermatch MVP.

Run with:  uvicorn main:app --reload --port 8000
(or just use ../run-project.py which starts everything for you).
"""

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import case, func, literal, select
from sqlalchemy.orm import Session, selectinload

from database import Base, SessionLocal, engine, get_db
from models import Role, Skill, User, user_skills
from schemas import (
    NameIn,
    PaginatedUsers,
    RoleOut,
    SignupIn,
    SimilarUserOut,
    SkillOut,
    UserOut,
)
from seed import run_seed


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Create tables and seed initial data on startup.
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        run_seed(db)
    finally:
        db.close()
    yield


app = FastAPI(title="Foundermatch API", version="1.0.0", lifespan=lifespan)

# The two frontends run on 3000 (user) and 3001 (admin).
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _user_load_opts():
    """Eager-load a user's role and skills in two extra queries (regardless of
    how many users are returned) instead of one lazy query *per user*. This is
    what prevents the N+1 query problem when serialising lists of users."""
    return (selectinload(User.role), selectinload(User.skills))


def _ensure_unique_name(db: Session, model, name: str, exclude_id: int | None = None):
    """Raise 409 if another row of `model` already has this name (case-insensitive)."""
    q = select(model).where(func.lower(model.name) == name.lower())
    if exclude_id is not None:
        q = q.where(model.id != exclude_id)
    if db.scalars(q).first():
        label = model.__name__
        raise HTTPException(status_code=409, detail=f"A {label.lower()} named '{name}' already exists.")


def _user_out(user: User) -> UserOut:
    return UserOut.model_validate(user)


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health():
    return {"status": "ok"}


# ---------------------------------------------------------------------------
# Roles — list + CRUD (admin)
# ---------------------------------------------------------------------------
@app.get("/api/roles", response_model=list[RoleOut])
def list_roles(db: Session = Depends(get_db)):
    return db.scalars(select(Role).order_by(Role.name)).all()


@app.post("/api/roles", response_model=RoleOut, status_code=201)
def create_role(payload: NameIn, db: Session = Depends(get_db)):
    _ensure_unique_name(db, Role, payload.name)
    role = Role(name=payload.name)
    db.add(role)
    db.commit()
    db.refresh(role)
    return role


@app.put("/api/roles/{role_id}", response_model=RoleOut)
def update_role(role_id: int, payload: NameIn, db: Session = Depends(get_db)):
    role = db.get(Role, role_id)
    if not role:
        raise HTTPException(status_code=404, detail="Role not found.")
    _ensure_unique_name(db, Role, payload.name, exclude_id=role_id)
    role.name = payload.name
    db.commit()
    db.refresh(role)
    return role


@app.delete("/api/roles/{role_id}", status_code=204)
def delete_role(role_id: int, db: Session = Depends(get_db)):
    role = db.get(Role, role_id)
    if not role:
        raise HTTPException(status_code=404, detail="Role not found.")
    in_use = db.scalar(select(func.count()).select_from(User).where(User.role_id == role_id))
    if in_use:
        raise HTTPException(
            status_code=409,
            detail=f"Cannot delete '{role.name}': {in_use} user(s) still use this role.",
        )
    db.delete(role)
    db.commit()


# ---------------------------------------------------------------------------
# Skills — list + CRUD (admin)
# ---------------------------------------------------------------------------
@app.get("/api/skills", response_model=list[SkillOut])
def list_skills(db: Session = Depends(get_db)):
    return db.scalars(select(Skill).order_by(Skill.name)).all()


@app.post("/api/skills", response_model=SkillOut, status_code=201)
def create_skill(payload: NameIn, db: Session = Depends(get_db)):
    _ensure_unique_name(db, Skill, payload.name)
    skill = Skill(name=payload.name)
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


@app.put("/api/skills/{skill_id}", response_model=SkillOut)
def update_skill(skill_id: int, payload: NameIn, db: Session = Depends(get_db)):
    skill = db.get(Skill, skill_id)
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found.")
    _ensure_unique_name(db, Skill, payload.name, exclude_id=skill_id)
    skill.name = payload.name
    db.commit()
    db.refresh(skill)
    return skill


@app.delete("/api/skills/{skill_id}", status_code=204)
def delete_skill(skill_id: int, db: Session = Depends(get_db)):
    skill = db.get(Skill, skill_id)
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found.")
    in_use = db.scalar(
        select(func.count()).select_from(user_skills).where(user_skills.c.skill_id == skill_id)
    )
    if in_use:
        raise HTTPException(
            status_code=409,
            detail=f"Cannot delete '{skill.name}': {in_use} user(s) still have this skill.",
        )
    db.delete(skill)
    db.commit()


# ---------------------------------------------------------------------------
# Users — signup (user frontend)
# ---------------------------------------------------------------------------
@app.post("/api/users/signup", response_model=UserOut, status_code=201)
def signup(payload: SignupIn, db: Session = Depends(get_db)):
    # Names are unique so a returning user can be recognised; surface a clear error.
    if db.scalars(select(User).where(func.lower(User.name) == payload.name.lower())).first():
        raise HTTPException(status_code=409, detail="A user with this name already exists.")

    role = db.get(Role, payload.role_id)
    if not role:
        raise HTTPException(status_code=400, detail="Selected role does not exist.")

    skills = db.scalars(select(Skill).where(Skill.id.in_(payload.skill_ids))).all()
    if len(skills) != len(payload.skill_ids):
        raise HTTPException(status_code=400, detail="One or more selected skills do not exist.")

    user = User(
        name=payload.name,
        role=role,
        location=payload.location,
        latitude=payload.latitude,
        longitude=payload.longitude,
    )
    user.skills = list(skills)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# ---------------------------------------------------------------------------
# Users — admin search (filter by role/skills, sortable, paginated)
# NOTE: defined before /api/users/{user_id} so the literal path wins.
# ---------------------------------------------------------------------------
SORT_FIELDS = {"name": User.name, "created_at": User.created_at, "id": User.id}


@app.get("/api/users/search", response_model=PaginatedUsers)
def admin_search(
    role_id: int | None = None,
    skill_ids: list[int] | None = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    q = select(User)
    if role_id is not None:
        q = q.where(User.role_id == role_id)
    if skill_ids:
        # Users having ANY of the selected skills.
        q = (
            q.join(user_skills, user_skills.c.user_id == User.id)
            .where(user_skills.c.skill_id.in_(skill_ids))
            .distinct()
        )

    # total count for pagination
    total = db.scalar(select(func.count()).select_from(q.subquery())) or 0

    sort_col = SORT_FIELDS.get(sort_by, User.name)
    sort_col = sort_col.desc() if order == "desc" else sort_col.asc()
    # Eager-load relations only on the page of results we actually return.
    q = (
        q.order_by(sort_col)
        .offset((page - 1) * page_size)
        .limit(page_size)
        .options(*_user_load_opts())
    )

    items = db.scalars(q).all()
    pages = (total + page_size - 1) // page_size
    return PaginatedUsers(
        items=[_user_out(u) for u in items],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


# ---------------------------------------------------------------------------
# Users — list all (admin users management)
# ---------------------------------------------------------------------------
@app.get("/api/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db)):
    stmt = (
        select(User)
        .options(*_user_load_opts())
        .order_by(User.created_at.desc())
    )
    return [_user_out(u) for u in db.scalars(stmt).all()]


@app.get("/api/users/{user_id}", response_model=UserOut)
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    return user


# ---------------------------------------------------------------------------
# Users — "similar to me" (user search page)
# Similarity = shared skills + same role. Location is intentionally NOT used in
# the MVP ranking (data is stored for a future geo feature).
# ---------------------------------------------------------------------------
@app.get("/api/users/{user_id}/similar", response_model=list[SimilarUserOut])
def similar_users(
    user_id: int,
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    me = db.get(User, user_id)
    if not me:
        raise HTTPException(status_code=404, detail="User not found.")

    my_skill_ids = [s.id for s in me.skills]

    # Score, filter and rank in the DATABASE, then return only the top `limit`
    # rows — instead of loading every user into memory and sorting in Python.
    # Number of the candidate's skills that overlap mine (correlated subquery):
    shared_count = (
        select(func.count())
        .select_from(user_skills)
        .where(user_skills.c.user_id == User.id)
        .where(user_skills.c.skill_id.in_(my_skill_ids))
        .correlate(User)
        .scalar_subquery()
    ) if my_skill_ids else literal(0)
    # Same-role bonus of 2 points.
    role_bonus = case((User.role_id == me.role_id, 2), else_=0)
    score_expr = shared_count + role_bonus

    stmt = (
        select(User, score_expr.label("score"))
        .where(User.id != user_id)
        .where(score_expr > 0)
        .order_by(score_expr.desc(), User.name.asc())
        .limit(limit)
        .options(*_user_load_opts())
    )

    my_skill_id_set = set(my_skill_ids)
    results: list[SimilarUserOut] = []
    for other, score in db.execute(stmt).all():
        shared = [s.name for s in other.skills if s.id in my_skill_id_set]
        base = _user_out(other).model_dump()
        results.append(
            SimilarUserOut(
                **base,
                score=int(score),
                same_role=other.role_id == me.role_id,
                shared_skills=shared,
            )
        )
    return results
