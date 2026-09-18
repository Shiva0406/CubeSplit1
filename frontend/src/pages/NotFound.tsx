import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle, ArrowLeft, Home } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      <div className="ambient-glow-orb-1" />
      <div className="ambient-glow-orb-2" />
      <div className="fixed inset-0 cyber-grid-bg opacity-30 pointer-events-none" />

      <div className="glass-panel p-12 rounded-3xl border border-slate-200 text-center max-w-md w-full relative z-10 shadow-2xl space-y-6 bg-white">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
          <AlertCircle className="w-10 h-10 animate-bounce" />
        </div>

        <div>
          <h1 className="text-6xl font-black font-outfit text-slate-900">404</h1>
          <p className="text-xl font-bold font-outfit text-slate-900 mt-2">Quantum Void</p>
          <p className="text-sm text-slate-400 font-mono mt-1">
            The page <span className="text-cyan-400">{location.pathname}</span> does not exist in this sector.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Button
            onClick={() => navigate('/app')}
            className="h-12 px-6 rounded-2xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 hover:scale-105 transition-all"
          >
            <Home className="w-4 h-4 mr-2" /> Go to App Hub
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
