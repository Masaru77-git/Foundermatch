"""Pydantic request/response models (the API's data contract)."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


# --- Roles & Skills --------------------------------------------------------
class NameIn(BaseModel):
    """Shared input for creating/updating a role or skill."""

    name: str = Field(min_length=1, max_length=60)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Name cannot be empty.")
        return v


class RoleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str


class SkillOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str


# --- Users -----------------------------------------------------------------
class SignupIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    role_id: int
    skill_ids: list[int] = Field(default_factory=list)
    location: str | None = Field(default=None, max_length=120)
    latitude: float | None = None
    longitude: float | None = None

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Name cannot be empty.")
        return v

    @field_validator("skill_ids")
    @classmethod
    def at_least_one_skill(cls, v: list[int]) -> list[int]:
        if not v:
            raise ValueError("Select at least one skill.")
        # de-duplicate while preserving order
        return list(dict.fromkeys(v))

    @field_validator("location")
    @classmethod
    def strip_location(cls, v: str | None) -> str | None:
        if v is None:
            return None
        v = v.strip()
        return v or None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    role: RoleOut
    skills: list[SkillOut]
    location: str | None
    latitude: float | None
    longitude: float | None
    created_at: datetime


class SimilarUserOut(UserOut):
    """A user plus why they matched the viewer."""

    score: int
    same_role: bool
    shared_skills: list[str]


class PaginatedUsers(BaseModel):
    items: list[UserOut]
    total: int
    page: int
    page_size: int
    pages: int
