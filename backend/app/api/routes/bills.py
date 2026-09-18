from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.routes.auth import get_current_user
from app.db.database import get_db
from app.db.models import Bill, Group
from app.schemas.bill import BillCreate, BillOut
from app.schemas.user import UserOut

router = APIRouter()


@router.get("/group/{group_id}", response_model=list[BillOut])
def list_bills(
    group_id: str,
    current_user: Annotated[UserOut, Depends(get_current_user)],
    db: Session = Depends(get_db),
) -> list[BillOut]:
    group = db.query(Group).filter(Group.id == group_id).first()
    if not group or current_user.id not in [member.id for member in group.members]:
        raise HTTPException(status_code=404, detail="Group not found")
    return [
        BillOut(
            id=bill.id,
            description=bill.description,
            amount=float(bill.amount),
            paid_by=bill.created_by,
            group_id=bill.group_id,
        )
        for bill in group.bills
    ]


@router.post("", response_model=BillOut)
def create_bill(
    payload: BillCreate,
    current_user: Annotated[UserOut, Depends(get_current_user)],
    db: Session = Depends(get_db),
) -> BillOut:
    group = db.query(Group).filter(Group.id == payload.group_id).first()
    if not group or current_user.id not in [member.id for member in group.members]:
        raise HTTPException(status_code=404, detail="Group not found")
    bill = Bill(
        id=str(uuid4()),
        description=payload.description,
        amount=payload.amount,
        created_by=current_user.id,
        group_id=payload.group_id,
    )
    db.add(bill)
    db.commit()
    db.refresh(bill)
    return BillOut(
        id=bill.id,
        description=bill.description,
        amount=float(bill.amount),
        paid_by=bill.created_by,
        group_id=bill.group_id,
    )
