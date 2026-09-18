import { ChevronLeft, ChevronRight, Users, User, Receipt, PieChart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PageId } from '@/types/splittoes';
import { cn } from '@/lib/utils';

interface PageNavigatorProps {
  currentPage: PageId;
  onPageChange: (page: PageId) => void;
  isTabEnabled: (id: PageId) => boolean;
}

const pageConfig: { id: PageId; label: string; icon: typeof Users }[] = [
  { id: 'groups', label: 'Groups', icon: Users },
  { id: 'members', label: 'Members', icon: User },
  { id: 'bills', label: 'Bills', icon: Receipt },
  { id: 'settlement', label: 'Settle Up', icon: PieChart },
];

export const PageNavigator = ({ currentPage, onPageChange, isTabEnabled }: PageNavigatorProps) => {
  const currentIdx = pageConfig.findIndex(p => p.id === currentPage);
  const prev = currentIdx > 0 ? pageConfig[currentIdx - 1] : null;
  const next = currentIdx < pageConfig.length - 1 ? pageConfig[currentIdx + 1] : null;

  const prevEnabled = prev && isTabEnabled(prev.id);
  const nextEnabled = next && isTabEnabled(next.id);

  if (!prev && !next) return null;

  return (
    <div className="mt-10 pt-6 border-t border-slate-200">
      <div className="flex items-center justify-between gap-4">
        {prev ? (
          <Button
            variant="outline"
            onClick={() => prevEnabled && onPageChange(prev.id)}
            disabled={!prevEnabled}
            className={cn(
              "gap-2 h-10 px-4 rounded-xl border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs font-semibold",
              prevEnabled && "hover:border-slate-300"
            )}
          >
            <ChevronLeft className="w-4 h-4 text-slate-400" />
            <span>{prev.label}</span>
          </Button>
        ) : (
          <div />
        )}

        {next ? (
          <Button
            onClick={() => nextEnabled && onPageChange(next.id)}
            disabled={!nextEnabled}
            className={cn(
              "gap-2 h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/20",
              !nextEnabled && "opacity-40 cursor-not-allowed"
            )}
          >
            <span>{next.label}</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        ) : (
          <div />
        )}
      </div>
    </div>
  );
};
