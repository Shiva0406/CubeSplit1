import { useState } from 'react';
import { Users, Plus, Pencil, Trash2, ArrowRight, Layers, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Group } from '@/types/splittoes';
import { cn } from '@/lib/utils';

interface GroupsPageProps {
  groups: Group[];
  activeGroupId: string | null;
  onAdd: (name: string) => void;
  onUpdate: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onSelect: (id: string) => void;
  onOpen: (id: string) => void;
}

export const GroupsPage = ({
  groups,
  activeGroupId,
  onAdd,
  onUpdate,
  onDelete,
  onSelect,
  onOpen
}: GroupsPageProps) => {
  const [input, setInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    if (editId) {
      onUpdate(editId, input.trim());
    } else {
      onAdd(input.trim());
    }

    setInput('');
    setEditId(null);
    setIsComposerOpen(false);
  };

  const handleEdit = (group: Group) => {
    setInput(group.name);
    setEditId(group.id);
    setIsComposerOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this group and all its data?')) {
      onDelete(id);
    }
  };

  const cancelEdit = () => {
    setInput('');
    setEditId(null);
    setIsComposerOpen(false);
  };

  const totalExpenses = groups.reduce((sum, g) => {
    return sum + Object.values(g.bills).reduce((s, b) => s + b.amount, 0);
  }, 0);

  const filteredGroups = groups.filter((group) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;

    const groupName = group.name.toLowerCase();
    const memberNames = Object.values(group.members).map((member) => member.name.toLowerCase()).join(' ');
    const billNames = Object.values(group.bills).map((bill) => bill.title.toLowerCase()).join(' ');

    return groupName.includes(query) || memberNames.includes(query) || billNames.includes(query);
  });

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Groups</h1>
          <p className="text-xs text-slate-400 mt-0.5">Manage expense sharing for trips, roommates, or events.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
            <span className="text-slate-400"></span>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search groups"
              className="w-44 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 sm:w-56"
            />
          </div>
          {groups.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
              <span>Total Spend:</span>
              <span className="font-bold text-emerald-500">₹{totalExpenses.toFixed(0)}</span>
            </div>
          )}
          <Button
            type="button"
            onClick={() => {
              setInput('');
              setEditId(null);
              setIsComposerOpen(true);
            }}
            className="h-10 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Create Group
          </Button>
        </div>
      </div>

      {isComposerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-2xl">
            <div className="mb-3">
              <h2 className="text-lg font-semibold text-slate-900">{editId ? 'Edit group' : 'Create group'}</h2>
              <p className="mt-1 text-sm text-slate-500">Give your new group a clear name.</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Enter a group name"
                className="h-11 rounded-xl border-slate-200 bg-slate-50 text-sm text-slate-700 placeholder:text-slate-400 focus:border-indigo-500"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={cancelEdit} className="h-10 border-slate-200 bg-white text-slate-600">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!input.trim()}
                  className="h-10 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  {editId ? 'Save' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Groups Feed */}
      {filteredGroups.length === 0 ? (
        <div className="p-12 rounded-2xl bg-slate-50 border border-slate-200 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">No groups created</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            Create your first group above to begin logging shared expenses.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filteredGroups.map((group) => {
            const isActive = activeGroupId === group.id;
            const memberCount = Object.keys(group.members).length;
            const billCount = Object.keys(group.bills).length;
            const groupTotal = Object.values(group.bills).reduce((s, b) => s + b.amount, 0);

            return (
              <div
                key={group.id}
                onClick={() => onOpen(group.id)}
                className={cn(
                  "group flex items-start justify-between gap-6 rounded-[2rem] border p-8 transition-all cursor-pointer shadow-sm",
                  isActive
                    ? "border-indigo-500/80 bg-gradient-to-br from-indigo-50 via-white to-fuchsia-50 shadow-md shadow-indigo-500/10"
                    : "border-slate-200 bg-gradient-to-br from-slate-50 via-white to-slate-100 hover:border-slate-300 hover:shadow-md"
                )}
              >
                <div className="flex min-w-0 flex-1 items-start gap-4">
                  <div className={cn(
                    "flex h-16 w-16 shrink-0 items-center justify-center rounded-[1.35rem] text-xl font-black font-sans ring-1",
                    isActive
                      ? "bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-white ring-indigo-200"
                      : "bg-gradient-to-br from-slate-100 to-slate-200 text-slate-700 ring-slate-200"
                  )}>
                    {group.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-lg font-semibold leading-6 text-slate-900">{group.name}</h3>
                      <span className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]",
                        isActive
                          ? "bg-indigo-100 text-indigo-700"
                          : "bg-emerald-100 text-emerald-700"
                      )}>
                        {groupTotal > 0 ? 'Active' : 'New'}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <span className="rounded-full border border-slate-200 bg-white/80 px-2.5 py-1">{memberCount} {memberCount === 1 ? 'member' : 'members'}</span>
                      <span className="rounded-full border border-slate-200 bg-white/80 px-2.5 py-1">{billCount} {billCount === 1 ? 'bill' : 'bills'}</span>
                      {groupTotal > 0 && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-700">₹{groupTotal.toFixed(0)}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 self-stretch">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => { e.stopPropagation(); handleEdit(group); }}
                    className="h-11 w-11 text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  >
                    <Pencil className="h-5 w-5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => { e.stopPropagation(); handleDelete(group.id); }}
                    className="h-11 w-11 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-5 w-5" />
                  </Button>
                  <ArrowRight className="ml-1 h-5 w-5 text-slate-500 transition-colors group-hover:text-indigo-400" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
