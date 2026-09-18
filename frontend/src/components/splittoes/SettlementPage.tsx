import { useState, useEffect } from 'react';
import { Calculator, Download, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Bill, Group } from '@/types/splittoes';
import { cn } from '@/lib/utils';
import { isRemoteBackendConfigured, getSettlement } from '@/services/api';

interface SettlementPageProps {
  activeGroup: Group | null;
  calculateSettlement: () => { bills: Bill[]; settlements: { from: string; to: string; amount: number }[] };
}

export const SettlementPage = ({
  activeGroup,
  calculateSettlement
}: SettlementPageProps) => {
  const [result, setResult] = useState<{ bills: Bill[]; settlements: { from: string; to: string; amount: number }[] } | null>(null);

  useEffect(() => {
    const run = async () => {
      if (!activeGroup) return;
      if (isRemoteBackendConfigured()) {
        try {
          const remote = await getSettlement(activeGroup.id);
          setResult({ bills: Object.values(activeGroup.bills), settlements: remote.settlements || [] });
          return;
        } catch (e) {
          // fall back
        }
      }
      if (Object.keys(activeGroup.bills).length > 0) {
        setResult(calculateSettlement());
      }
    };
    run();
  }, [activeGroup, calculateSettlement]);

  const handleCalculate = async () => {
    if (!activeGroup) return;
    if (isRemoteBackendConfigured()) {
      try {
        const remote = await getSettlement(activeGroup.id);
        setResult({ bills: Object.values(activeGroup.bills), settlements: remote.settlements || [] });
        return;
      } catch (e) {
        // fallback
      }
    }
    setResult(calculateSettlement());
  };

  const downloadReport = () => {
    if (!result || !activeGroup) return;

    let content = `SPLITTOES SETTLEMENT REPORT\n`;
    content += `=========================\n\n`;
    content += `Group: ${activeGroup.name}\n`;
    content += `Date: ${new Date().toLocaleString()}\n`;
    content += `Total Spend: ₹${result.bills.reduce((sum, b) => sum + b.amount, 0).toFixed(2)}\n\n`;

    content += `PAYMENTS REQUIRED:\n`;
    content += `-----------------\n`;

    if (result.settlements.length === 0) {
      content += `✓ All debts are settled! No payments required.\n`;
    } else {
      result.settlements.forEach((s, i) => {
        content += `${i + 1}. ${s.from} pays ${s.to} -> ₹${s.amount.toFixed(2)}\n`;
      });
    }

    content += `\nEXPENSE LIST:\n`;
    content += `-------------\n`;
    result.bills.forEach((bill, idx) => {
      content += `${idx + 1}. ${bill.desc} (₹${bill.amount.toFixed(2)}) - Paid by ${bill.paidBy}\n`;
    });

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `settlement_${activeGroup.name.replace(/\s+/g, '_')}_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!activeGroup) {
    return (
      <div className="space-y-6 font-sans">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Settle Up</h1>
        <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center">
          <p className="text-sm text-slate-400">Please select a group first to view settlements.</p>
        </div>
      </div>
    );
  }

  const billCount = Object.keys(activeGroup.bills).length;
  const totalExpenses = result?.bills.reduce((sum, b) => sum + b.amount, 0) || 0;
  const memberCount = Object.keys(activeGroup.members).length;
  const perPerson = memberCount > 0 ? totalExpenses / memberCount : 0;

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Settle Up</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Balances for <span className="font-semibold text-slate-900">{activeGroup.name}</span>
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={handleCalculate}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-md shadow-indigo-600/20"
          >
            <Calculator className="w-4 h-4 mr-1.5" /> Recalculate
          </Button>

          {result && result.bills.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={downloadReport}
              className="h-10 px-4 rounded-xl border-slate-200 bg-white text-slate-600 hover:text-slate-900 text-xs font-semibold"
            >
              <Download className="w-4 h-4 mr-1.5" /> Export Report
            </Button>
          )}
        </div>
      </div>

      {billCount === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-50 border border-slate-200 text-center">
          <p className="text-xs text-slate-400">No expenses logged yet. Add bills under the Bills tab first.</p>
        </div>
      ) : result && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white border border-slate-200">
              <p className="text-xs text-slate-400 font-medium">Total Spend</p>
              <p className="text-xl font-bold text-slate-900 mt-0.5">₹{totalExpenses.toFixed(2)}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200">
              <p className="text-xs text-slate-400 font-medium">Expenses</p>
              <p className="text-xl font-bold text-slate-900 mt-0.5">{result.bills.length}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200">
              <p className="text-xs text-slate-400 font-medium">Per Person</p>
              <p className="text-xl font-bold text-indigo-600 mt-0.5">₹{perPerson.toFixed(0)}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200">
              <p className="text-xs text-slate-400 font-medium">Payments</p>
              <p className="text-xl font-bold text-emerald-600 mt-0.5">{result.settlements.length}</p>
            </div>
          </div>

          {/* Payments Section */}
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Who Pays Whom</h3>

            {result.settlements.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                <p className="text-base font-bold text-slate-900">All settled!</p>
                <p className="text-xs text-slate-400 mt-0.5">No payments needed.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {result.settlements.map((s, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3 text-sm font-semibold"
                  >
                    <span className="text-slate-900 truncate">{s.from}</span>
                    <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-xs text-indigo-600 shrink-0">
                      <span>pays ₹{s.amount.toFixed(2)}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-900 truncate text-right">{s.to}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
