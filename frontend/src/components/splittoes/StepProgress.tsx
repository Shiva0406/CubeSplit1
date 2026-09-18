import { Users, User, Receipt, PieChart } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PageId } from '@/types/splittoes';

const steps: { id: PageId; label: string; icon: typeof Users }[] = [
  { id: 'groups', label: 'Groups', icon: Users },
  { id: 'members', label: 'Members', icon: User },
  { id: 'bills', label: 'Bills', icon: Receipt },
  { id: 'settlement', label: 'Settle Up', icon: PieChart },
];

interface StepProgressProps {
  currentPage: PageId;
  onStepClick: (page: PageId) => void;
}

export const StepProgress = ({ currentPage, onStepClick }: StepProgressProps) => {
  return (
    <div className="flex items-center gap-2 mb-6 border-b border-slate-200 pb-3 font-sans">
      {steps.map((step) => {
        const isActive = step.id === currentPage;
        const Icon = step.icon;

        return (
          <button
            key={step.id}
            onClick={() => onStepClick(step.id)}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border",
              isActive
                ? "bg-indigo-600 text-white border-indigo-500 shadow-sm"
                : "bg-white text-slate-500 border-slate-200 hover:text-slate-700 hover:bg-slate-100"
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{step.label}</span>
          </button>
        );
      })}
    </div>
  );
};
