from typing import Optional

from pydantic import BaseModel, EmailStr


class GroupBase(BaseModel):
    name: str


class GroupCreate(GroupBase):
    pass


class MemberCreate(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None


class GroupOut(GroupBase):
    id: str
    members: list[dict] = []
    bills: list[dict] = []


class GroupUpdate(GroupBase):
    pass
