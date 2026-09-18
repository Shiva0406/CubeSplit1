import { Home, User, ChevronLeft, ChevronRight, Lock, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PageId } from '@/types/splittoes';
import logo from '@/assets/logo.jpeg';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

interface AppSidebarProps {
  currentPage: PageId;
  onPageChange: (page: PageId) => void;
  collapsed: boolean;
  onToggle: () => void;
  isTabEnabled: (id: PageId) => boolean;
  activeGroupName?: string;
}

const navItems: { id: PageId; label: string; icon: typeof Home }[] = [
  { id: 'groups', label: 'Home', icon: Home },
];

export const AppSidebar = ({ currentPage, onPageChange, collapsed, onToggle, isTabEnabled, activeGroupName }: AppSidebarProps) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <aside
      className={cn(
        "relative hidden md:flex flex-col bg-white text-slate-800 transition-all duration-300 ease-out shrink-0 sticky top-0 h-screen border-r border-slate-200 z-40",
        collapsed ? "w-20" : "w-60"
      )}
    >
      {/* Brand Header */}
      <div className={cn(
        "flex items-center gap-3 p-4 border-b border-slate-200 transition-all",
        collapsed && "justify-center px-3"
      )}>
        <img
          src={logo}
          alt="Splittoes"
          onClick={() => navigate('/app')}
          className="h-9 w-9 rounded-xl object-cover ring-1 ring-white/10 cursor-pointer shrink-0"
        />
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-base font-bold text-slate-900 tracking-tight truncate">Splittoes</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          const enabled = isTabEnabled(item.id);

          return (
            <button
              key={item.id}
              onClick={() => enabled && onPageChange(item.id)}
              disabled={!enabled}
              title={collapsed ? item.label : undefined}
              className={cn(
                "group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                  : enabled
                    ? "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    : "text-slate-600 cursor-not-allowed opacity-50",
                collapsed && "justify-center px-2"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />

              {!collapsed && (
                <div className="flex-1 flex items-center justify-between min-w-0 text-left">
                  <span className="truncate">{item.label}</span>
                  {!enabled && <Lock className="w-3.5 h-3.5 opacity-40" />}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Toggle collapse */}
      <button
        onClick={onToggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="absolute -right-3 top-16 w-6 h-6 bg-slate-100 border border-slate-200 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-900 transition-all z-20"
      >
        {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>

      {/* User & Logout Footer */}
      <div className={cn("p-3 border-t border-slate-200 space-y-2", collapsed && "px-2")}>
        {user && !collapsed && (
          <div
            onClick={() => navigate('/profile')}
            className="flex items-center gap-3 p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 cursor-pointer transition-all"
          >
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0 overflow-hidden">
              {user.avatar ? (
                <img src={user.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                user.name.charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate">{user.name}</p>
              <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
            </div>
          </div>
        )}

        {!collapsed && (
          <button
            onClick={() => navigate('/')}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 transition-all hover:border-indigo-200 hover:text-indigo-600"
          >
            <span>🏠</span>
            <span>Landing page</span>
          </button>
        )}

        <button
          onClick={() => logout()}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-500 hover:border-rose-200 transition-all",
            collapsed && "px-2"
          )}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Log out</span>}
        </button>
      </div>
    </aside>
  );
};
