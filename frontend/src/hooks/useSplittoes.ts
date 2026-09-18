/**
 * ============================================================
 * SPLITTOES STATE HOOK — Currently uses localStorage (single-user)
 * ============================================================
 *
 * TODO: AWS — MULTI-USER SYNC MIGRATION GUIDE
 *
 * To enable real multi-user sync, replace this hook's data source:
 *
 * CURRENT (localStorage):
 *   - Data stored per-browser, no sharing between users
 *   - addGroup() writes to localStorage
 *   - Only the current user sees their data
 *
 * TARGET (MongoDB via Lambda API):
 *   - Data stored in MongoDB, shared across all group members
 *   - addGroup() calls POST /groups → Lambda writes to MongoDB
 *   - All group members see the same data via polling
 *
 * MIGRATION STEPS:
 *   1. Replace getInitialState() with: fetchGroups() from api.ts
 *   2. Replace each setState() with: API call + local state update
 *   3. Add usePolling() to detect changes from other users
 *   4. When polling finds new notifications:
 *      - "new_group"   → re-fetch groups
 *      - "new_expense" → re-fetch expenses for affected group
 *      - "new_member"  → re-fetch group details
 *   5. Keep localStorage as offline cache for faster initial load
 *
 * Example migrated addGroup():
 *   const addGroup = async (name: string) => {
 *     const group = await createGroup(name);     // POST /groups
 *     setState(prev => ({                        // Update local state
 *       ...prev,
 *       groups: { ...prev.groups, [group.id]: group },
 *       activeGroupId: group.id,
 *     }));
 *   };
 * ============================================================
 */
import { useState, useEffect, useCallback } from 'react';
import { addMemberByEmail, createExpenseApi, createGroup, deleteGroupApi, fetchGroups, isRemoteBackendConfigured, updateGroupApi } from '@/services/api';
import type { AppState, Group, Bill, Member } from '@/types/splittoes';

const STORAGE_KEY = 'splittoes';

const getInitialState = (): AppState => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      return {
        groups: parsed.groups || {},
        activeGroupId: null,
      };
    } catch {
      return { groups: {}, activeGroupId: null };
    }
  }
  return { groups: {}, activeGroupId: null };
};

const uid = () => crypto.randomUUID();

export const useSplittoes = () => {
  const [state, setState] = useState<AppState>(getInitialState);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (!isRemoteBackendConfigured()) {
      return;
    }

    let cancelled = false;

    const loadRemoteGroups = async () => {
      try {
        const remoteGroups = await fetchGroups();
        if (cancelled) return;

        const nextGroups = remoteGroups.reduce<Record<string, Group>>((acc, group) => {
          acc[group.id] = group;
          return acc;
        }, {});

        setState(prev => ({
          ...prev,
          groups: nextGroups,
          activeGroupId: prev.activeGroupId && nextGroups[prev.activeGroupId]
            ? prev.activeGroupId
            : null,
        }));
      } catch {
        // Fall back to local storage state when the backend is unavailable.
      }
    };

    loadRemoteGroups();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeGroup = state.activeGroupId ? state.groups[state.activeGroupId] : null;

  // Groups
  const addGroup = useCallback(async (name: string) => {
    try {
      const group = await createGroup(name);
      setState(prev => ({
        ...prev,
        groups: {
          ...prev.groups,
          [group.id]: group
        },
        activeGroupId: prev.activeGroupId ?? null
      }));
    } catch (error) {
      console.error('Failed to create group', error);
    }
  }, []);

  const updateGroup = useCallback(async (id: string, name: string) => {
    try {
      await updateGroupApi(id, name);
      setState(prev => ({
        ...prev,
        groups: {
          ...prev.groups,
          [id]: { ...prev.groups[id], name }
        }
      }));
    } catch (error) {
      console.error('Failed to update group', error);
    }
  }, []);

  const deleteGroup = useCallback(async (id: string) => {
    try {
      await deleteGroupApi(id);
      setState(prev => {
        const { [id]: _, ...rest } = prev.groups;
        return {
          ...prev,
          groups: rest,
          activeGroupId: prev.activeGroupId === id ? null : prev.activeGroupId
        };
      });
    } catch (error) {
      console.error('Failed to delete group', error);
    }
  }, []);

  const selectGroup = useCallback((id: string) => {
    setState(prev => ({ ...prev, activeGroupId: id }));
  }, []);

  // Members
  const addMember = useCallback(async (name: string, email: string, phone?: string) => {
    if (!state.activeGroupId) return;

    if (isRemoteBackendConfigured()) {
      try {
        const updatedGroup = await addMemberByEmail(state.activeGroupId, email, name, phone);
        setState(prev => ({
          ...prev,
          groups: {
            ...prev.groups,
            [updatedGroup.id]: updatedGroup
          }
        }));
        return;
      } catch (error) {
        console.error('Failed to add member remotely, falling back to local member creation', error);
      }
    }

    const id = uid();
    const member: Member = { id, name, email, phone };
    setState(prev => ({
      ...prev,
      groups: {
        ...prev.groups,
        [prev.activeGroupId!]: {
          ...prev.groups[prev.activeGroupId!],
          members: {
            ...prev.groups[prev.activeGroupId!].members,
            [id]: member
          }
        }
      }
    }));
  }, [state.activeGroupId]);

  const updateMember = useCallback((memberId: string, name: string, email: string, phone?: string) => {
    if (!state.activeGroupId) return;
    setState(prev => ({
      ...prev,
      groups: {
        ...prev.groups,
        [prev.activeGroupId!]: {
          ...prev.groups[prev.activeGroupId!],
          members: {
            ...prev.groups[prev.activeGroupId!].members,
            [memberId]: { ...prev.groups[prev.activeGroupId!].members[memberId], name, email, phone }
          }
        }
      }
    }));
  }, [state.activeGroupId]);

  const deleteMember = useCallback((memberId: string) => {
    if (!state.activeGroupId) return;
    setState(prev => {
      const group = prev.groups[prev.activeGroupId!];
      const { [memberId]: _, ...restMembers } = group.members;
      
      // Remove member from all bill shares
      const updatedBills: Record<string, Bill> = {};
      for (const billId in group.bills) {
        const { [memberId]: __, ...restShares } = group.bills[billId].shares;
        updatedBills[billId] = { ...group.bills[billId], shares: restShares };
      }
      
      return {
        ...prev,
        groups: {
          ...prev.groups,
          [prev.activeGroupId!]: {
            ...group,
            members: restMembers,
            bills: updatedBills
          }
        }
      };
    });
  }, [state.activeGroupId]);

  // Bills
  const addBill = useCallback(async (bill: Omit<Bill, 'id'>) => {
    if (!state.activeGroupId) return;

    try {
      const created = await createExpenseApi(state.activeGroupId, bill);
      setState(prev => ({
        ...prev,
        groups: {
          ...prev.groups,
          [prev.activeGroupId!]: {
            ...prev.groups[prev.activeGroupId!],
            bills: {
              ...prev.groups[prev.activeGroupId!].bills,
              [created.id]: created
            }
          }
        }
      }));
    } catch (error) {
      // If the remote backend is unavailable or the request fails,
      // fall back to creating the bill locally so the UI remains usable.
      console.error('Failed to create bill remotely, falling back to local creation', error);
      const id = uid();
      const localBill: Bill = {
        id,
        amount: bill.amount,
        desc: bill.desc,
        date: bill.date || new Date().toISOString(),
        paidBy: bill.paidBy,
        shares: bill.shares || {},
      };
      setState(prev => ({
        ...prev,
        groups: {
          ...prev.groups,
          [prev.activeGroupId!]: {
            ...prev.groups[prev.activeGroupId!],
            bills: {
              ...prev.groups[prev.activeGroupId!].bills,
              [localBill.id]: localBill
            }
          }
        }
      }));
    }
  }, [state.activeGroupId]);

  const updateBill = useCallback((billId: string, bill: Omit<Bill, 'id'>) => {
    if (!state.activeGroupId) return;
    setState(prev => ({
      ...prev,
      groups: {
        ...prev.groups,
        [prev.activeGroupId!]: {
          ...prev.groups[prev.activeGroupId!],
          bills: {
            ...prev.groups[prev.activeGroupId!].bills,
            [billId]: { ...bill, id: billId }
          }
        }
      }
    }));
  }, [state.activeGroupId]);

  const deleteBill = useCallback((billId: string) => {
    if (!state.activeGroupId) return;
    setState(prev => {
      const { [billId]: _, ...restBills } = prev.groups[prev.activeGroupId!].bills;
      return {
        ...prev,
        groups: {
          ...prev.groups,
          [prev.activeGroupId!]: {
            ...prev.groups[prev.activeGroupId!],
            bills: restBills
          }
        }
      };
    });
  }, [state.activeGroupId]);

  // Settlement calculation
  const calculateSettlement = useCallback(() => {
    if (!activeGroup) return { bills: [], settlements: [] };

    const balances: Record<string, number> = {};
    for (const id in activeGroup.members) {
      balances[activeGroup.members[id].name] = 0;
    }

    for (const billId in activeGroup.bills) {
      const bill = activeGroup.bills[billId];
      balances[bill.paidBy] = (balances[bill.paidBy] || 0) + bill.amount;
      for (const memberId in bill.shares) {
        const memberName = activeGroup.members[memberId]?.name;
        if (memberName) {
          balances[memberName] = (balances[memberName] || 0) - bill.shares[memberId];
        }
      }
    }

    const creditors: { name: string; amount: number }[] = [];
    const debtors: { name: string; amount: number }[] = [];

    for (const name in balances) {
      if (balances[name] > 0.01) creditors.push({ name, amount: balances[name] });
      if (balances[name] < -0.01) debtors.push({ name, amount: -balances[name] });
    }

    const settlements: { from: string; to: string; amount: number }[] = [];
    let i = 0, j = 0;

    while (i < debtors.length && j < creditors.length) {
      const pay = Math.min(debtors[i].amount, creditors[j].amount);
      settlements.push({ from: debtors[i].name, to: creditors[j].name, amount: pay });
      debtors[i].amount -= pay;
      creditors[j].amount -= pay;
      if (debtors[i].amount < 0.01) i++;
      if (creditors[j].amount < 0.01) j++;
    }

    return {
      bills: Object.values(activeGroup.bills),
      settlements
    };
  }, [activeGroup]);

  return {
    state,
    activeGroup,
    groups: Object.values(state.groups),
    members: activeGroup ? Object.values(activeGroup.members) : [],
    bills: activeGroup ? Object.values(activeGroup.bills) : [],
    addGroup,
    updateGroup,
    deleteGroup,
    selectGroup,
    addMember,
    updateMember,
    deleteMember,
    addBill,
    updateBill,
    deleteBill,
    calculateSettlement
  };
};
