from pydantic import BaseModel


class BillBase(BaseModel):
    description: str
    amount: float
    paid_by: str
    group_id: str


class BillCreate(BillBase):
    pass


class BillOut(BillBase):
    id: str
