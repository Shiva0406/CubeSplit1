import { useState, useEffect, useRef } from 'react';
import { Users, User, Receipt, PieChart, Navigation, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PageId } from '@/types/splittoes';

interface FloatingNavProps {
  currentPage: PageId;
  onPageChange: (page: PageId) => void;
  isTabEnabled: (id: PageId) => boolean;
}

const pages: { id: PageId; label: string; icon: typeof Users }[] = [
  { id: 'groups', label: 'Groups', icon: Users },
  { id: 'members', label: 'Members', icon: User },
  { id: 'bills', label: 'Bills', icon: Receipt },
  { id: 'settlement', label: 'Settle Up', icon: PieChart },
];

export const FloatingNav = ({ currentPage, onPageChange, isTabEnabled }: FloatingNavProps) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const currentIdx = pages.findIndex(p => p.id === currentPage);
  const CurrentIcon = pages[currentIdx]?.icon ?? Navigation;

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-xs transition-opacity duration-300",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setOpen(false)}
      />

      <div
        ref={containerRef}
        className="fixed z-50 md:hidden"
        style={{
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)',
          right: '1.5rem',
        }}
      >
        {/* Arc Menu */}
        <div className={cn(
          "absolute bottom-16 right-0 flex flex-col-reverse gap-2 transition-all duration-200",
          open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
        )}>
          {pages.map((page, idx) => {
            const Icon = page.icon;
            const enabled = isTabEnabled(page.id);
            const isActive = page.id === currentPage;

            return (
              <button
                key={page.id}
                onClick={() => {
                  if (enabled) {
                    onPageChange(page.id);
                    setOpen(false);
                  }
                }}
                disabled={!enabled}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 rounded-xl border transition-all duration-200 text-xs font-semibold shadow-md",
                  isActive
                    ? "bg-indigo-600 text-white border-indigo-500"
                    : enabled
                      ? "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                      : "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed opacity-40"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">{page.label}</span>
              </button>
            );
          })}
        </div>

        {/* FAB button */}
        <button
          onClick={() => setOpen(prev => !prev)}
          className={cn(
            "w-12 h-12 rounded-xl flex items-center justify-center shadow-xl transition-all duration-200 border",
            "active:scale-95",
            open
              ? "bg-slate-100 text-slate-700 border-slate-200"
              : "bg-indigo-600 text-white border-indigo-500 hover:bg-indigo-500"
          )}
        >
          {open ? <X className="w-5 h-5" /> : <CurrentIcon className="w-5 h-5" />}
        </button>
      </div>
    </>
  );
};
