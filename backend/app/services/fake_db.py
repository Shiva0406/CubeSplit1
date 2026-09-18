from collections import defaultdict
from typing import Optional
from uuid import uuid4


class FakeDB:
    def __init__(self) -> None:
        self.users: dict[str, dict] = {}
        self.groups: dict[str, dict] = {}
        self.bills: dict[str, dict] = {}
        self.user_groups: dict[str, set[str]] = defaultdict(set)

    def create_user(self, payload: dict) -> dict:
        user_id = str(uuid4())
        user = {"id": user_id, **payload}
        self.users[user_id] = user
        return user

    def get_user_by_email(self, email: str) -> Optional[dict]:
        for user in self.users.values():
            if user.get("email") == email:
                return user
        return None

    def get_user(self, user_id: str) -> Optional[dict]:
        return self.users.get(user_id)

    def update_user(self, user_id: str, payload: dict) -> Optional[dict]:
        user = self.users.get(user_id)
        if not user:
            return None
        user.update(payload)
        return user

    def create_group(self, user_id: str, name: str) -> dict:
        group_id = str(uuid4())
        group = {"id": group_id, "name": name, "members": [user_id], "bills": []}
        self.groups[group_id] = group
        self.user_groups[user_id].add(group_id)
        return group

    def list_groups_for_user(self, user_id: str) -> list[dict]:
        return [self.groups[group_id] for group_id in self.user_groups.get(user_id, set())]

    def get_group(self, group_id: str) -> Optional[dict]:
        return self.groups.get(group_id)

    def update_group(self, group_id: str, payload: dict) -> Optional[dict]:
        group = self.groups.get(group_id)
        if not group:
            return None
        group.update(payload)
        return group

    def delete_group(self, group_id: str) -> bool:
        if group_id not in self.groups:
            return False
        del self.groups[group_id]
        for user_id, group_ids in self.user_groups.items():
            group_ids.discard(group_id)
        return True

    def add_member(self, group_id: str, user_id: str) -> Optional[dict]:
        group = self.groups.get(group_id)
        if not group or user_id in group["members"]:
            return None
        group["members"].append(user_id)
        self.user_groups[user_id].add(group_id)
        return group

    def create_bill(self, payload: dict) -> dict:
        bill_id = str(uuid4())
        bill = {"id": bill_id, **payload}
        self.bills[bill_id] = bill
        group = self.groups.get(payload["group_id"])
        if group:
            group["bills"].append(bill_id)
        return bill

    def list_bills_for_group(self, group_id: str) -> list[dict]:
        group = self.groups.get(group_id)
        if not group:
            return []
        return [self.bills[bill_id] for bill_id in group["bills"] if bill_id in self.bills]

    def get_bill(self, bill_id: str) -> Optional[dict]:
        return self.bills.get(bill_id)


db = FakeDB()
