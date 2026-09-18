import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import logo from '@/assets/logo.jpeg';

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(129,140,248,0.18),_transparent_30%),radial-gradient(circle_at_bottom_right,_rgba(16,185,129,0.16),_transparent_32%),#f8fafc] text-slate-900 font-sans">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src={logo} alt="SplitEase" className="h-10 w-10 rounded-2xl object-cover" />
            <div>
              <p className="text-sm font-semibold text-slate-900">SplitEase</p>
              <p className="text-xs text-slate-500">Expense sharing made simple</p>
            </div>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <button className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white">Dashboard</button>
            <button className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">Groups</button>
            <button className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">Friends</button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Log in
            </button>
            <Button onClick={() => navigate('/signup')} className="rounded-full px-4 py-2 text-sm font-semibold">
              Sign up
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200 bg-white/90 p-10 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.25)] sm:p-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(129,140,248,0.20),_transparent_40%),radial-gradient(circle_at_bottom_right,_rgba(16,185,129,0.16),_transparent_35%)]" />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-500">Overview</p>
              <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">
                You're in the clear
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
                You're all squared away across every group and friend.
              </p>
            </div>

            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-8">
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.35em] text-slate-500">
                  <span>Owed to you</span>
                  <span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-700">↘</span>
                </div>
                <p className="mt-7 text-4xl font-black text-emerald-700">$0.00</p>
              </div>
              <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-8">
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.35em] text-slate-500">
                  <span>You owe</span>
                  <span className="rounded-full bg-rose-100 px-2 py-1 text-rose-700">↗</span>
                </div>
                <p className="mt-7 text-4xl font-black text-rose-700">$0.00</p>
              </div>
              <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-8">
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.35em] text-slate-500">
                  <span>Net balance</span>
                  <span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-700">Σ</span>
                </div>
                <p className="mt-7 text-4xl font-black text-slate-900">$0.00</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-10 rounded-[2.5rem] border border-slate-200 bg-white/80 p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-4 rounded-[2rem] border border-slate-200 bg-gradient-to-br from-indigo-50 via-white to-emerald-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-500">Find a group</p>
              <h2 className="mt-2 text-2xl font-black text-slate-900">Search your groups in seconds</h2>
              <p className="mt-2 text-sm text-slate-600">Jump into trips, roommates, or shared plans with a quick search.</p>
            </div>
            <div className="flex w-full max-w-xl items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-3 shadow-sm sm:w-auto">
              <span className="ml-2 text-slate-400"></span>
              <input
                type="text"
                placeholder="Search groups, friends, or trip names"
                className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
              />
              <button className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800">
                Search
              </button>
            </div>
          </div>
        </section>

        <section className="mt-10 grid gap-6 lg:grid-cols-[1.55fr_1.05fr]">
          <div className="rounded-[2.5rem] border border-slate-200 bg-white p-10 shadow-sm sm:p-12">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Groups</p>
                <h2 className="mt-3 text-2xl font-black text-slate-900">Your groups</h2>
              </div>
              <button className="rounded-full border border-slate-200 bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-900">
                View all →
              </button>
            </div>

            <div className="mt-8 space-y-4">
              <div className="rounded-[1.8rem] border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-7 text-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-200">Weekend trip</p>
                    <p className="mt-2 text-3xl font-black">$324.00</p>
                  </div>
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-100">
                    Active
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm text-slate-300">
                  <span>4 members</span>
                  <span>3 expenses</span>
                </div>
              </div>

              <div className="rounded-[1.8rem] border border-slate-200 bg-gradient-to-br from-emerald-50 to-white p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Apartment bills</p>
                    <p className="mt-2 text-3xl font-black text-slate-900">$1,280.00</p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
                    Settled
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
                  <span>3 members</span>
                  <span>8 expenses</span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[2.5rem] border border-slate-200 bg-white p-10 shadow-sm sm:p-12">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Friends</p>
                <h2 className="mt-3 text-2xl font-black text-slate-900">Friends</h2>
              </div>
              <button className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                View all →
              </button>
            </div>

            <div className="mt-8 rounded-[1.8rem] border border-slate-200 bg-slate-50 p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-base font-semibold text-white">
                  AJ
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Alicia Jones</p>
                  <p className="text-sm text-slate-500">You are owed $42.00</p>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-[1.8rem] border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-base font-semibold text-emerald-700">
                  MK
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Marcus Kim</p>
                  <p className="text-sm text-slate-500">You owe $18.00</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-10 rounded-[2.5rem] border border-slate-200 bg-slate-950 p-10 text-white shadow-sm sm:p-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-cyan-200/70">Perfect timing</p>
              <h3 className="mt-3 text-xl font-bold">Start splitting expenses the easy way.</h3>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => navigate('/signup')} className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-slate-950">
                Get Started
              </Button>
              <Button variant="outline" onClick={() => navigate('/login')} className="rounded-full border-white/20 px-5 py-2 text-sm text-white">
                Log in
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Landing;
