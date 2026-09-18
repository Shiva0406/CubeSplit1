from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.routes.auth import get_current_user, get_password_hash
from app.db.database import get_db
from app.db.models import Group, User
from app.schemas.group import GroupCreate, GroupOut, GroupUpdate, MemberCreate
from app.schemas.user import UserOut
from decimal import Decimal

router = APIRouter()


@router.get("", response_model=list[GroupOut])
def list_groups(
    current_user: Annotated[UserOut, Depends(get_current_user)],
    db: Session = Depends(get_db),
) -> list[GroupOut]:
    groups = (
        db.query(Group)
        .join(Group.members)
        .filter(User.id == current_user.id)
        .all()
    )
    return [
        GroupOut(
            id=group.id,
            name=group.name,
            members=[{"id": member.id, "email": member.email, "name": member.name, "avatar": member.avatar} for member in group.members],
            bills=[{"id": bill.id, "description": bill.description, "amount": float(bill.amount), "paid_by": bill.created_by, "group_id": bill.group_id} for bill in group.bills],
        )
        for group in groups
    ]


@router.post("", response_model=GroupOut)
def create_group(
    payload: GroupCreate,
    current_user: Annotated[UserOut, Depends(get_current_user)],
    db: Session = Depends(get_db),
) -> GroupOut:
    user = db.query(User).filter(User.id == current_user.id).first()
    group = Group(id=str(uuid4()), name=payload.name, created_by=current_user.id)
    group.members.append(user)
    db.add(group)
    db.commit()
    db.refresh(group)
    return GroupOut(
        id=group.id,
        name=group.name,
        members=[{"id": member.id, "email": member.email, "name": member.name, "avatar": member.avatar} for member in group.members],
        bills=[],
    )


@router.get("/{group_id}", response_model=GroupOut)
def get_group(
    group_id: str,
    current_user: Annotated[UserOut, Depends(get_current_user)],
    db: Session = Depends(get_db),
) -> GroupOut:
    group = db.query(Group).filter(Group.id == group_id).first()
    if not group or current_user.id not in [member.id for member in group.members]:
        raise HTTPException(status_code=404, detail="Group not found")
    return GroupOut(
        id=group.id,
        name=group.name,
        members=[{"id": member.id, "email": member.email, "name": member.name, "avatar": member.avatar} for member in group.members],
        bills=[{"id": bill.id, "description": bill.description, "amount": float(bill.amount), "paid_by": bill.created_by, "group_id": bill.group_id} for bill in group.bills],
    )


@router.get("/{group_id}/settle")
def settle_group(
    group_id: str,
    current_user: Annotated[UserOut, Depends(get_current_user)],
    db: Session = Depends(get_db),
):
    """Return per-member net balances for a group (positive = they should receive money).

    Assumes equal split across all group members and that each Bill.amount is
    the total paid by `bill.created_by` for the group.
    """
    group = db.query(Group).filter(Group.id == group_id).first()
    if not group or current_user.id not in [m.id for m in group.members]:
        raise HTTPException(status_code=404, detail="Group not found")

    # sum total amount
    total = sum((Decimal(bill.amount) for bill in group.bills), Decimal(0))
    members = group.members
    count = len(members) if members else 1
    per_share = (total / count) if count else Decimal(0)

    results: list[dict] = []
    for member in members:
        paid = sum((Decimal(b.amount) for b in group.bills if b.created_by == member.id), Decimal(0))
        net = paid - per_share
        results.append({
            "id": member.id,
            "name": member.name,
            "email": member.email,
            "balance": float(net),
        })

    # Build settlements (who pays whom) from member nets
    creditors: list[dict] = []
    debtors: list[dict] = []
    for r in results:
        bal = Decimal(str(r["balance"]))
        if bal > Decimal("0.01"):
            creditors.append({"id": r["id"], "name": r["name"], "amount": bal})
        elif bal < Decimal("-0.01"):
            debtors.append({"id": r["id"], "name": r["name"], "amount": -bal})

    settlements: list[dict] = []
    i = 0
    j = 0
    while i < len(debtors) and j < len(creditors):
        pay = min(debtors[i]["amount"], creditors[j]["amount"])
        settlements.append({
            "from": debtors[i]["name"],
            "to": creditors[j]["name"],
            "amount": float(pay),
        })
        debtors[i]["amount"] -= pay
        creditors[j]["amount"] -= pay
        if debtors[i]["amount"] <= Decimal("0.01"):
            i += 1
        if creditors[j]["amount"] <= Decimal("0.01"):
            j += 1

    return {
        "total": float(total),
        "per_share": float(per_share),
        "members": results,
        "settlements": settlements,
    }


@router.put("/{group_id}", response_model=GroupOut)
def update_group(
    group_id: str,
    payload: GroupUpdate,
    current_user: Annotated[UserOut, Depends(get_current_user)],
    db: Session = Depends(get_db),
) -> GroupOut:
    group = db.query(Group).filter(Group.id == group_id).first()
    if not group or current_user.id not in [member.id for member in group.members]:
        raise HTTPException(status_code=404, detail="Group not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(group, key, value)
    db.commit()
    db.refresh(group)
    return GroupOut(
        id=group.id,
        name=group.name,
        members=[{"id": member.id, "email": member.email, "name": member.name, "avatar": member.avatar} for member in group.members],
        bills=[{"id": bill.id, "description": bill.description, "amount": float(bill.amount), "paid_by": bill.created_by, "group_id": bill.group_id} for bill in group.bills],
    )


@router.delete("/{group_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_group(
    group_id: str,
    current_user: Annotated[UserOut, Depends(get_current_user)],
    db: Session = Depends(get_db),
) -> None:
    group = db.query(Group).filter(Group.id == group_id).first()
    if not group or current_user.id not in [member.id for member in group.members]:
        raise HTTPException(status_code=404, detail="Group not found")
    db.delete(group)
    db.commit()


@router.post("/{group_id}/members", response_model=GroupOut)
def add_member(
    group_id: str,
    payload: MemberCreate,
    current_user: Annotated[UserOut, Depends(get_current_user)],
    db: Session = Depends(get_db),
) -> GroupOut:
    group = db.query(Group).filter(Group.id == group_id).first()
    if not group or current_user.id not in [member.id for member in group.members]:
        raise HTTPException(status_code=404, detail="Group not found")

    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        user = User(
            id=str(uuid4()),
            email=payload.email,
            name=payload.name,
            avatar=None,
            password=get_password_hash(str(uuid4())),
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    if user in group.members:
        raise HTTPException(status_code=400, detail="Member already added")

    group.members.append(user)
    db.commit()
    db.refresh(group)
    return GroupOut(
        id=group.id,
        name=group.name,
        members=[{"id": member.id, "email": member.email, "name": member.name, "avatar": member.avatar} for member in group.members],
        bills=[{"id": bill.id, "description": bill.description, "amount": float(bill.amount), "paid_by": bill.created_by, "group_id": bill.group_id} for bill in group.bills],
    )
