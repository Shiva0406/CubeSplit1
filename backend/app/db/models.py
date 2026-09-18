import sqlalchemy as sa
from sqlalchemy import (
    Column,
    String,
    Text,
    DECIMAL,
    ForeignKey,
    Table,
)
from sqlalchemy.orm import relationship

from app.db.database import Base


user_groups = Table(
    "user_groups",
    Base.metadata,
    Column("user_id", String(36), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("group_id", String(36), ForeignKey("groups.id", ondelete="CASCADE"), primary_key=True),
)


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True)
    email = Column(String(255), unique=True, nullable=False)
    name = Column(String(255))
    avatar = Column(String(512))
    password = Column(String(255), nullable=False)
    created_at = Column(sa.TIMESTAMP(), server_default=sa.text('CURRENT_TIMESTAMP'))

    groups = relationship("Group", secondary=user_groups, back_populates="members")
    created_groups = relationship("Group", back_populates="creator", foreign_keys='Group.created_by')


class Group(Base):
    __tablename__ = "groups"

    id = Column(String(36), primary_key=True)
    name = Column(String(255), nullable=False)
    created_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"))
    created_at = Column(sa.TIMESTAMP(), server_default=sa.text('CURRENT_TIMESTAMP'))

    members = relationship("User", secondary=user_groups, back_populates="groups")
    creator = relationship("User", back_populates="created_groups", foreign_keys=[created_by])
    bills = relationship("Bill", back_populates="group", cascade="all, delete-orphan")


class Bill(Base):
    __tablename__ = "bills"

    id = Column(String(36), primary_key=True)
    group_id = Column(String(36), ForeignKey("groups.id", ondelete="CASCADE"), nullable=False)
    description = Column(Text)
    amount = Column(DECIMAL(10, 2), nullable=False, default=0.00)
    created_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"))
    created_at = Column(sa.TIMESTAMP(), server_default=sa.text('CURRENT_TIMESTAMP'))

    group = relationship("Group", back_populates="bills")
    creator = relationship("User")
