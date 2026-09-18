import { useState, useEffect } from 'react';
import { Receipt, Plus, Pencil, Trash2, DivideCircle, Calendar, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import type { Bill, Member, Group } from '@/types/splittoes';
import { cn } from '@/lib/utils';

interface BillsPageProps {
  activeGroup: Group | null;
  members: Member[];
  bills: Bill[];
  onAdd: (bill: Omit<Bill, 'id'>) => void;
  onUpdate: (id: string, bill: Omit<Bill, 'id'>) => void;
  onDelete: (id: string) => void;
}

export const BillsPage = ({
  activeGroup,
  members,
  bills,
  onAdd,
  onUpdate,
  onDelete
}: BillsPageProps) => {
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [date, setDate] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [shares, setShares] = useState<Record<string, { checked: boolean; amount: number }>>({});
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    setShares(prev => {
      const newShares: Record<string, { checked: boolean; amount: number }> = {};
      members.forEach(m => {
        newShares[m.id] = prev[m.id] || { checked: true, amount: 0 };
      });
      return newShares;
    });
  }, [members]);

  const redistributeShares = (total: number, currentShares: Record<string, { checked: boolean; amount: number }>) => {
    const checkedIds = Object.entries(currentShares).filter(([_, v]) => v.checked).map(([id]) => id);
    if (checkedIds.length === 0 || total <= 0) return currentShares;

    const base = Math.floor((total / checkedIds.length) * 100) / 100;
    const remainder = Math.round((total - base * checkedIds.length) * 100) / 100;

    const newShares = { ...currentShares };
    checkedIds.forEach((id, i) => {
      newShares[id] = { ...newShares[id], amount: i === 0 ? base + remainder : base };
    });
    Object.keys(newShares).forEach(id => {
      if (!newShares[id].checked) newShares[id] = { ...newShares[id], amount: 0 };
    });
    return newShares;
  };

  const splitEqually = () => {
    const total = parseFloat(amount) || 0;
    setShares(redistributeShares(total, shares));
  };

  const handleShareChange = (changedId: string, newAmount: number) => {
    const total = parseFloat(amount) || 0;
    const otherChecked = Object.entries(shares)
      .filter(([id, v]) => v.checked && id !== changedId)
      .map(([id]) => id);

    const newShares = { ...shares };
    newShares[changedId] = { ...newShares[changedId], amount: newAmount };

    if (otherChecked.length > 0 && total > 0) {
      const remaining = Math.max(0, total - newAmount);
      const base = Math.floor((remaining / otherChecked.length) * 100) / 100;
      const rem = Math.round((remaining - base * otherChecked.length) * 100) / 100;
      otherChecked.forEach((id, i) => {
        newShares[id] = { ...newShares[id], amount: i === 0 ? base + rem : base };
      });
    }
    setShares(newShares);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const total = parseFloat(amount);
    if (!total || !paidBy) return;

    const billShares: Record<string, number> = {};
    let sum = 0;
    Object.entries(shares).forEach(([id, v]) => {
      if (v.checked) {
        billShares[id] = v.amount;
        sum += v.amount;
      }
    });

    if (Math.abs(sum - total) > 0.01) {
      alert(`Split total (₹${sum.toFixed(2)}) must match bill total (₹${total.toFixed(2)})`);
      return;
    }

    const bill = {
      amount: total,
      desc: desc || 'Expense',
      date: date || new Date().toISOString().split('T')[0],
      paidBy,
      shares: billShares
    };

    if (editId) {
      onUpdate(editId, bill);
      setEditId(null);
    } else {
      onAdd(bill);
    }
    resetForm();
  };

  const resetForm = () => {
    setAmount('');
    setDesc('');
    setDate('');
    setPaidBy('');
    const newShares: Record<string, { checked: boolean; amount: number }> = {};
    members.forEach(m => {
      newShares[m.id] = { checked: true, amount: 0 };
    });
    setShares(newShares);
    setEditId(null);
    setShowForm(false);
  };

  const handleEdit = (bill: Bill) => {
    setAmount(bill.amount.toString());
    setDesc(bill.desc);
    setDate(bill.date);
    setPaidBy(bill.paidBy);

    const newShares: Record<string, { checked: boolean; amount: number }> = {};
    members.forEach(m => {
      newShares[m.id] = {
        checked: m.id in bill.shares,
        amount: bill.shares[m.id] || 0
      };
    });
    setShares(newShares);
    setEditId(bill.id);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this expense?')) {
      onDelete(id);
    }
  };

  const totalBills = bills.reduce((sum, b) => sum + b.amount, 0);

  if (!activeGroup) {
    return (
      <div className="space-y-6 font-sans">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Bills</h1>
        <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center">
          <p className="text-sm text-slate-400">Please select a group first to manage bills.</p>
        </div>
      </div>
    );
  }

  if (members.length < 2) {
    return (
      <div className="space-y-6 font-sans">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Bills</h1>
        <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center">
          <p className="text-sm text-slate-400">Please add at least 2 members before adding bills.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Bills</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Expenses in <span className="font-semibold text-slate-900">{activeGroup.name}</span>
          </p>
        </div>

        {!showForm && (
          <Button
            onClick={() => setShowForm(true)}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4 mr-1" /> Add Expense
          </Button>
        )}
      </div>

      {/* Summary */}
      {bills.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <p className="text-xs text-slate-400 font-medium">Total Spent</p>
            <p className="text-xl font-bold text-emerald-600 mt-0.5">₹{totalBills.toFixed(2)}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <p className="text-xs text-slate-400 font-medium">Expenses</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{bills.length}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 hidden sm:block">
            <p className="text-xs text-slate-400 font-medium">Average per Bill</p>
            <p className="text-xl font-bold text-indigo-600 mt-0.5">₹{(totalBills / bills.length).toFixed(0)}</p>
          </div>
        </div>
      )}

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {editId ? 'Edit Expense' : 'New Expense'}
            </h3>
            <Button type="button" variant="ghost" size="sm" onClick={resetForm} className="text-slate-400 hover:text-white text-xs">
              Cancel
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-slate-400 mb-1 block font-medium">Amount (₹) *</label>
              <Input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  const total = parseFloat(e.target.value) || 0;
                  setShares(redistributeShares(total, shares));
                }}
                placeholder="0.00"
                className="h-10 bg-white border-slate-200 text-slate-700 rounded-xl text-sm font-semibold"
                required
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 mb-1 block font-medium">Description</label>
              <Input
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Description (e.g. Dinner)"
                className="h-10 bg-white border-slate-200 text-slate-700 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 mb-1 block font-medium">Date</label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-10 bg-white border-slate-200 text-slate-700 rounded-xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400 mb-1 block font-medium">Paid by *</label>
            <Select value={paidBy} onValueChange={setPaidBy}>
              <SelectTrigger className="h-10 bg-white border-slate-200 text-slate-700 rounded-xl text-sm">
                <SelectValue placeholder="Who paid?" />
              </SelectTrigger>
              <SelectContent className="bg-white border-slate-200 text-slate-700">
                {members.map(m => (
                  <SelectItem key={m.id} value={m.name} className="focus:bg-indigo-600 focus:text-white cursor-pointer text-xs">
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-slate-400 font-medium">Split between members</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={splitEqually}
                disabled={!amount}
                className="h-7 text-[11px] gap-1 border-slate-200 bg-white text-indigo-600 hover:text-slate-900"
              >
                <DivideCircle className="w-3 h-3" /> Split equally
              </Button>
            </div>

            <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
              {members.map(member => (
                <div key={member.id} className="flex items-center justify-between gap-3 py-1 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Checkbox
                      checked={shares[member.id]?.checked || false}
                      onCheckedChange={(checked) => {
                        const total = parseFloat(amount) || 0;
                        const newShares = { ...shares };
                        newShares[member.id] = { ...newShares[member.id], checked: !!checked, amount: 0 };
                        setShares(redistributeShares(total, newShares));
                      }}
                      className="border-slate-200 data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-500"
                    />
                    <span className="font-medium text-slate-900">{member.name}</span>
                  </div>

                  <Input
                    type="number"
                    step="0.01"
                    value={shares[member.id]?.amount || ''}
                    onChange={(e) => handleShareChange(member.id, parseFloat(e.target.value) || 0)}
                    disabled={!shares[member.id]?.checked}
                    placeholder="₹0"
                    className="w-24 h-8 text-right bg-white border-slate-200 text-slate-700 rounded-lg text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            disabled={!amount || !paidBy}
            className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4 mr-1" />
            {editId ? 'Save Changes' : 'Add Expense'}
          </Button>
        </form>
      )}

      {/* Bills Feed */}
      {bills.length > 0 ? (
        <div className="space-y-2">
          {bills.map((bill) => {
            const splitCount = Object.keys(bill.shares).length;
            return (
              <div
                key={bill.id}
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                    <Receipt className="w-5 h-5" />
                  </div>

                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 text-sm truncate">{bill.desc}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                      <span>Paid by {bill.paidBy}</span>
                      <span>•</span>
                      <span>{splitCount} {splitCount === 1 ? 'person' : 'people'}</span>
                      {bill.date && (
                        <>
                          <span>•</span>
                          <span>{new Date(bill.date).toLocaleDateString()}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-bold text-slate-900 text-base">₹{bill.amount.toFixed(2)}</span>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEdit(bill)}
                      className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(bill.id)}
                      className="h-8 w-8 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : !showForm ? (
        <div className="p-10 rounded-2xl bg-slate-50 border border-slate-200 text-center">
          <p className="text-xs text-slate-400">No bills added yet. Click 'Add Expense' above to get started.</p>
        </div>
      ) : null}
    </div>
  );
};
