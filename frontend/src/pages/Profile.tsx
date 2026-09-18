import { useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Camera, LogOut, ArrowLeft, User, Mail, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
  const { user, updateProfile, uploadAvatar, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  if (!user) return null;

  const handleSave = async () => {
    setSaving(true);
    setSavedSuccess(false);
    try {
      await updateProfile({ name });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadAvatar(file);
    await updateProfile({ avatar: url });
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 p-4 sm:p-8 relative overflow-hidden font-sans">
      {/* Ambient background glows */}
      <div className="ambient-glow-orb-1" />
      <div className="ambient-glow-orb-2" />
      <div className="fixed inset-0 cyber-grid-bg opacity-30 pointer-events-none" />

      <div className="max-w-xl mx-auto relative z-10">
        <button
          onClick={() => navigate('/app')}
          className="inline-flex items-center gap-2 text-xs font-mono text-indigo-600 hover:text-slate-900 mb-6 p-2 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition-all"
        >
          <ArrowLeft className="w-4 h-4" /> Return to App Hub
        </button>

        <div className="glass-panel p-8 sm:p-10 rounded-3xl border border-slate-200 shadow-2xl space-y-8 relative bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 pb-6">
            <div>
              <span className="text-xs font-mono text-indigo-600 uppercase tracking-widest block">Account Settings</span>
              <h1 className="text-3xl font-black font-outfit text-slate-900">Your Profile</h1>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>

          {savedSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-center gap-2 animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Profile details updated successfully!</span>
            </div>
          )}

          {/* Avatar Section */}
          <div className="flex items-center gap-5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div
              className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center overflow-hidden cursor-pointer group shadow-xl shrink-0"
              onClick={() => fileRef.current?.click()}
            >
              {user.avatar ? (
                <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-black text-white font-outfit">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              )}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-mono">
                <Camera className="w-5 h-5 mb-1" />
                <span>Upload</span>
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-xl font-bold text-slate-900 font-outfit truncate">{user.name}</p>
              <p className="text-xs text-slate-400 font-mono truncate">{user.email}</p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="mt-2 text-xs font-mono text-cyan-400 hover:underline"
              >
                Change Avatar Photo
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatar}
            />
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            <div>
              <label className="text-xs font-mono text-slate-300 uppercase tracking-wider mb-2 block">Display Name</label>
              <div className="relative">
                <User className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-12 pl-11 bg-white border-slate-200 rounded-xl text-slate-700 font-outfit focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-mono text-slate-300 uppercase tracking-wider mb-2 block">Registered Email (Read Only)</label>
              <div className="relative">
                <Mail className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <Input
                  value={user.email}
                  disabled
                  className="h-12 pl-11 bg-slate-50 border-slate-200 text-slate-500 rounded-xl opacity-80 font-mono cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="h-11 px-5 rounded-xl border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 gap-2 font-mono text-xs"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </Button>

            <Button
              onClick={handleSave}
              disabled={saving || name === user.name}
              className="h-11 px-6 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 hover:scale-105 transition-all"
            >
              {saving ? 'Updating…' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
