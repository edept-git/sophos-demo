
import React from 'react';
import { Cpu, User, ShieldCheck, ArrowRight } from 'lucide-react';
import { UserRole } from './types';

interface LoginScreenProps {
  onLogin: (role: UserRole) => void;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#eff2f9] p-6 animate-fadeIn">
      <div className="w-full max-w-[800px] flex flex-col items-center">
        
        {/* Branding */}
        <div className="flex flex-col items-center mb-16 text-center">
            <div className="neu-icon-btn w-24 h-24 bg-indigo-600 text-white rounded-full flex items-center justify-center mb-6 shadow-2xl">
                <Cpu size={48} />
            </div>
            <h1 className="text-4xl font-black text-slate-800 tracking-tighter">SOPHOS</h1>
            <p className="text-xs uppercase tracking-[0.4em] text-indigo-500 font-bold mt-3">Instructional Execution Layer</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 w-full">
            {/* Author Portal */}
            <button 
                onClick={() => onLogin('Author')}
                className="neu-flat p-10 group text-left hover:scale-[1.02] transition-all border-2 border-transparent hover:border-indigo-200"
            >
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-8 ring-4 ring-[#eff2f9] group-hover:bg-indigo-600 group-hover:text-white transition-all">
                    <User size={32} />
                </div>
                <h3 className="text-2xl font-bold text-slate-700 mb-2">Author</h3>
                <p className="text-slate-400 text-sm leading-relaxed mb-8">
                    Pedagogical Session Manufacturing. Create, refine and manage individual lesson trajectories.
                </p>
                <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-widest">
                    Enter Workspace <ArrowRight size={16} className="group-hover:translate-x-2 transition-transform" />
                </div>
            </button>

            {/* Admin Control */}
            <button 
                onClick={() => onLogin('Admin')}
                className="neu-flat p-10 group text-left hover:scale-[1.02] transition-all border-2 border-transparent hover:border-emerald-200"
            >
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-8 ring-4 ring-[#eff2f9] group-hover:bg-emerald-600 group-hover:text-white transition-all">
                    <ShieldCheck size={32} />
                </div>
                <h3 className="text-2xl font-bold text-slate-700 mb-2">Admin</h3>
                <p className="text-slate-400 text-sm leading-relaxed mb-8">
                    Global Data Overview. Monitor system KPIs, production volume, and quality benchmarks.
                </p>
                <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-widest">
                    View Analytics <ArrowRight size={16} className="group-hover:translate-x-2 transition-transform" />
                </div>
            </button>
        </div>
      </div>
    </div>
  );
}
