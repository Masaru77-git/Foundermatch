"""SQLAlchemy ORM models.

Schema overview:
  roles        — fixed set of categories; a user picks exactly one.
  skills       — catalogue of skills; a user can have many.
  users        — a person who signed up.
  user_skills  — many-to-many link between users and skills.

Note on location: the spec defers the *location similarity calculation* to a
later phase, but the database still stores location data now. Each user has a
free-text `location` plus optional `latitude`/`longitude` columns so a future
geo-distance ranking can be added without a schema migration.
"""

from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Table,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base

# Many-to-many association between users and skills.
user_skills = Table(
    "user_skills",
    Base.metadata,
    Column("user_id", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("skill_id", ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True),
)


class Role(Base):
    __tablename__ = "roles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    # Stored case-sensitively but uniqueness is enforced case-insensitively in
    # the API layer (so "Technical" and "technical" can't both exist).
    name: Mapped[str] = mapped_column(String, nullable=False, unique=True)

    users: Mapped[list["User"]] = relationship(back_populates="role")


class Skill(Base):
    __tablename__ = "skills"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False, unique=True)

    users: Mapped[list["User"]] = relationship(
        secondary=user_skills, back_populates="skills"
    )


class User(Base):
    __tablename__ = "users"
    __table_args__ = (UniqueConstraint("name", name="uq_user_name"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    role_id: Mapped[int] = mapped_column(ForeignKey("roles.id"), nullable=False)

    # Location data is persisted now; similarity-by-location is a future feature.
    location: Mapped[str | None] = mapped_column(String, nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc)
    )

    role: Mapped["Role"] = relationship(back_populates="users")
    skills: Mapped[list["Skill"]] = relationship(
        secondary=user_skills, back_populates="users"
    )
