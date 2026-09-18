import { useState } from 'react';
import { Plus, Pencil, Trash2, UserPlus, Mail, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Member, Group } from '@/types/splittoes';
import { cn } from '@/lib/utils';

interface MembersPageProps {
  activeGroup: Group | null;
  members: Member[];
  onAdd: (name: string, email: string, phone?: string) => void;
  onUpdate: (id: string, name: string, email: string, phone?: string) => void;
  onDelete: (id: string) => void;
}

export const MembersPage = ({
  activeGroup,
  members,
  onAdd,
  onUpdate,
  onDelete
}: MembersPageProps) => {
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [touched, setTouched] = useState({ name: false, email: false });

  const isValidEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const canSubmit =
    nameInput.trim().length > 0 &&
    emailInput.trim().length > 0 &&
    isValidEmail(emailInput);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, email: true });
    if (!canSubmit) return;

    const isDuplicate = members.some(m =>
      m.name.toLowerCase() === nameInput.trim().toLowerCase() && m.id !== editId
    );
    if (isDuplicate) {
      alert('A member with this name already exists!');
      return;
    }

    const emailDuplicate = members.some(m =>
      m.email.toLowerCase() === emailInput.trim().toLowerCase() && m.id !== editId
    );
    if (emailDuplicate) {
      alert('A member with this email already exists!');
      return;
    }

    if (editId) {
      onUpdate(editId, nameInput.trim(), emailInput.trim(), phoneInput.trim() || undefined);
      setEditId(null);
    } else {
      onAdd(nameInput.trim(), emailInput.trim(), phoneInput.trim() || undefined);
    }
    setNameInput('');
    setEmailInput('');
    setPhoneInput('');
    setTouched({ name: false, email: false });
  };

  const handleEdit = (member: Member) => {
    setNameInput(member.name);
    setEmailInput(member.email);
    setPhoneInput(member.phone || '');
    setEditId(member.id);
    setTouched({ name: false, email: false });
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete member? They will be removed from existing bill splits.')) {
      onDelete(id);
    }
  };

  const cancelEdit = () => {
    setNameInput('');
    setEmailInput('');
    setPhoneInput('');
    setEditId(null);
    setTouched({ name: false, email: false });
  };

  if (!activeGroup) {
    return (
      <div className="space-y-6 font-sans">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Members</h1>
        <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center">
          <p className="text-sm text-slate-400">Please select a group first to manage members.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Members</h1>
        <p className="text-xs text-slate-400 mt-0.5">
          People in <span className="font-semibold text-slate-900">{activeGroup.name}</span>
        </p>
      </div>

      {/* Add / Edit Form */}
      <form onSubmit={handleSubmit} className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
        <h3 className="text-sm font-semibold text-slate-900">
          {editId ? 'Edit Member' : 'Add Member'}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-slate-400 mb-1 block font-medium">Name *</label>
            <Input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onBlur={() => setTouched(t => ({ ...t, name: true }))}
              placeholder="Full name"
              className="h-10 bg-white border-slate-200 text-slate-700 rounded-xl text-sm"
              autoFocus
            />
            {touched.name && !nameInput.trim() && (
              <p className="text-[11px] text-rose-400 mt-1">Name required</p>
            )}
          </div>

          <div>
            <label className="text-xs text-slate-400 mb-1 block font-medium">Email *</label>
            <Input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              onBlur={() => setTouched(t => ({ ...t, email: true }))}
              placeholder="Email address"
              className="h-10 bg-white border-slate-200 text-slate-700 rounded-xl text-sm"
            />
            {touched.email && !emailInput.trim() && (
              <p className="text-[11px] text-rose-400 mt-1">Email required</p>
            )}
            {touched.email && emailInput.trim() && !isValidEmail(emailInput) && (
              <p className="text-[11px] text-rose-400 mt-1">Invalid email</p>
            )}
          </div>

          <div>
            <label className="text-xs text-slate-400 mb-1 block font-medium">Phone (optional)</label>
            <Input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="Phone number"
              className="h-10 bg-white border-slate-200 text-slate-700 rounded-xl text-sm"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            type="submit"
            disabled={!canSubmit}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4 mr-1" />
            {editId ? 'Save Changes' : 'Add Member'}
          </Button>
          {editId && (
            <Button type="button" variant="outline" onClick={cancelEdit} className="h-10 border-slate-200 bg-white text-slate-600 text-xs">
              Cancel
            </Button>
          )}
        </div>
      </form>

      {/* Roster List */}
      {members.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-50 border border-slate-200 text-center">
          <p className="text-xs text-slate-400">No members added yet. Add at least 2 members to split expenses.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {members.map((member) => (
            <div
              key={member.id}
              className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition-all flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-xs shrink-0">
                  {member.name.charAt(0).toUpperCase()}
                </div>

                <div className="min-w-0">
                  <span className="font-semibold text-slate-900 text-sm block truncate">{member.name}</span>
                  <span className="text-xs text-slate-400 flex items-center gap-1 truncate">
                    <Mail className="w-3 h-3 text-slate-500 shrink-0" />
                    {member.email}
                  </span>
                  {member.phone && (
                    <span className="text-xs text-slate-400 flex items-center gap-1 truncate">
                      <Phone className="w-3 h-3 text-slate-500 shrink-0" />
                      {member.phone}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleEdit(member)}
                  className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDelete(member.id)}
                  className="h-8 w-8 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
