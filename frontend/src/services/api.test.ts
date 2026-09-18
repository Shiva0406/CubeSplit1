import { describe, expect, it } from 'vitest';
import { mapBackendBillToFrontendBill, mapBackendGroupToFrontendGroup } from './api';

describe('API mappers', () => {
  it('maps backend groups to frontend groups', () => {
    const group = mapBackendGroupToFrontendGroup({
      id: 'g1',
      name: 'Trip',
      members: ['u1', 'u2'],
      bills: [],
    });

    expect(group.name).toBe('Trip');
    expect(group.members.u1).toMatchObject({ id: 'u1', name: 'Member 1' });
  });

  it('maps backend bills to frontend bills', () => {
    const bill = mapBackendBillToFrontendBill({
      id: 'b1',
      description: 'Dinner',
      amount: 25,
      paid_by: 'u1',
      group_id: 'g1',
    });

    expect(bill.desc).toBe('Dinner');
    expect(bill.amount).toBe(25);
    expect(bill.paidBy).toBe('u1');
  });
});
