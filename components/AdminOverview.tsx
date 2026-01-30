
import React, { useMemo, useState } from 'react';
import { Layers, Activity, Star, PieChart, TrendingUp, BarChart3, Database, CheckCircle2, Shield, Layout, Users, Settings, Trash2, Edit2, ChevronRight, Filter, Download, ArrowRight, UserCheck, Plus, GraduationCap } from 'lucide-react';
import { SavedPlanRecord, SubjectMeta } from '../types';

interface AdminOverviewProps {
  history: SavedPlanRecord[];
  subjects: SubjectMeta[];
  onUpdateSubject: (sub: SubjectMeta) => void;
  onDeleteSubject: (name: string, program: string) => void;
}

type AdminView = 'program-analytics' | 'faculty-analytics' | 'program-management';

export default function AdminOverview({ history, subjects, onUpdateSubject, onDeleteSubject }: AdminOverviewProps) {
  const [activeSubView, setActiveSubView] = useState<AdminView>('program-analytics');

  const stats = useMemo(() => {
    const totalSessions = history.length;
    const avgScore = totalSessions > 0 
        ? history.reduce((acc, h) => acc + (h.qcScore || 0), 0) / totalSessions 
        : 0;
    
    const programDistribution = history.reduce((acc: Record<string, { count: number, totalScore: number }>, h) => {
        const prog = h.originalState.curriculum.program;
        if (!acc[prog]) acc[prog] = { count: 0, totalScore: 0 };
        acc[prog].count += 1;
        acc[prog].totalScore += h.qcScore;
        return acc;
    }, {});

    const qualityTiers = {
        exceptional: history.filter(h => h.qcScore >= 9.1).length,
        target: history.filter(h => h.qcScore > 8 && h.qcScore <= 9).length,
        baseline: history.filter(h => h.qcScore > 7 && h.qcScore <= 8).length,
        underperforming: history.filter(h => h.qcScore <= 7).length,
    };

    return { totalSessions, avgScore, programDistribution, qualityTiers, totalSubjects: subjects.length };
  }, [history, subjects]);

  return (
    <div className="flex flex-col lg:flex-row gap-8 animate-fadeIn min-h-[700px]">
      
      {/* Admin Sidebar Navigation */}
      <aside className="w-full lg:w-72 shrink-0">
        <div className="neu-flat p-6 sticky top-28 space-y-4">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-6 px-2">Control Matrix</h3>
            
            <NavBtn 
                active={activeSubView === 'program-analytics'} 
                onClick={() => setActiveSubView('program-analytics')}
                icon={BarChart3}
                label="Program Analytics"
            />
            <NavBtn 
                active={activeSubView === 'faculty-analytics'} 
                onClick={() => setActiveSubView('faculty-analytics')}
                icon={UserCheck}
                label="Faculty Analytics"
            />
            <NavBtn 
                active={activeSubView === 'program-management'} 
                onClick={() => setActiveSubView('program-management')}
                icon={Settings}
                label="Program Management"
            />

            <div className="pt-10 space-y-4">
                <div className="neu-pressed p-4 bg-slate-50 border border-slate-100">
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">System Health</span>
                    <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500" style={{width: '92%'}}></div>
                        </div>
                        <span className="text-[10px] font-black text-slate-700">Stable</span>
                    </div>
                </div>
            </div>
        </div>
      </aside>

      {/* Admin Main Content Area */}
      <section className="flex-1 space-y-8">
          {activeSubView === 'program-analytics' && (
              <ProgramAnalyticsView stats={stats} history={history} />
          )}
          {activeSubView === 'faculty-analytics' && (
              <FacultyAnalyticsView history={history} />
          )}
          {activeSubView === 'program-management' && (
              <ProgramManagementView subjects={subjects} onUpdate={onUpdateSubject} onDelete={onDeleteSubject} />
          )}
      </section>
    </div>
  );
}

/* --- SUB-VIEW COMPONENTS --- */

function ProgramAnalyticsView({ stats, history }: any) {
    return (
        <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <KPICard title="Total Yield" value={stats.totalSessions} icon={Database} subValue="Sessions Built" />
                <KPICard title="Global Quality" value={stats.avgScore.toFixed(1)} icon={Star} subValue="Avg QC Rating" colorClass="text-emerald-500" />
                <KPICard title="Assets Linked" value={stats.totalSubjects} icon={Layers} subValue="Active Modules" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="neu-flat p-8">
                    <h3 className="text-lg font-bold text-slate-700 mb-8 flex items-center gap-3">
                        <PieChart size={20} className="text-indigo-500"/> Quality Tier Distribution
                    </h3>
                    <div className="space-y-6">
                        <TierRow label="Exceptional (9.1+)" count={stats.qualityTiers.exceptional} total={stats.totalSessions} color="bg-blue-500" />
                        <TierRow label="Target (8.1-9.0)" count={stats.qualityTiers.target} total={stats.totalSessions} color="bg-emerald-500" />
                        <TierRow label="Baseline (7.1-8.0)" count={stats.qualityTiers.baseline} total={stats.totalSessions} color="bg-orange-500" />
                        <TierRow label="Low Quality (<7.0)" count={stats.qualityTiers.underperforming} total={stats.totalSessions} color="bg-red-500" />
                    </div>
                </div>

                <div className="neu-flat p-8">
                    <h3 className="text-lg font-bold text-slate-700 mb-8 flex items-center gap-3">
                        <BarChart3 size={20} className="text-indigo-500"/> Program Volume Breakdown
                    </h3>
                    <div className="space-y-4">
                        {Object.entries(stats.programDistribution).map(([prog, data]: any) => (
                            <div key={prog} className="neu-pressed p-4 flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-700">{prog}</span>
                                <div className="text-right">
                                    <span className="block text-xl font-black text-indigo-600">{data.count}</span>
                                    <span className="text-[9px] font-black text-slate-300 uppercase">Sessions</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="neu-flat p-8">
                <h3 className="text-lg font-bold text-slate-700 mb-8 flex items-center gap-3">
                    <Activity size={20} className="text-indigo-500"/> Global Activity Stream
                </h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-slate-200">
                                <th className="pb-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                                <th className="pb-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Asset Title</th>
                                <th className="pb-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">QC Score</th>
                                <th className="pb-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Yield Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {history.slice(0, 10).map((rec: any) => (
                                <tr key={rec.id} className="group hover:bg-slate-50 transition-colors">
                                    <td className="py-4 text-[10px] text-slate-400 font-mono">{new Date(rec.timestamp).toLocaleDateString()}</td>
                                    <td className="py-4">
                                        <span className="text-xs font-bold text-slate-700 block">{rec.plan.metadata.lectureTitle}</span>
                                        <span className="text-[9px] text-indigo-500 font-black uppercase">LEC {rec.lectureNumber}</span>
                                    </td>
                                    <td className="py-4 text-center font-black text-sm text-indigo-600">{rec.qcScore.toFixed(1)}</td>
                                    <td className="py-4 text-right">
                                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase border border-emerald-100">
                                            Committed
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function FacultyAnalyticsView({ history }: any) {
    const faculty = [
        { id: 'f1', name: "Abhijit Zimare", role: "Sr Manager", sessions: history.length, score: history.length > 0 ? (history.reduce((a:any,b:any)=>a+b.qcScore,0)/history.length).toFixed(1) : "0.0" },
        { id: 'f2', name: "Prof. Sarah Chen", role: "Instructor", sessions: 24, score: "8.9" },
        { id: 'f3', name: "Dr. Marcus Thorne", role: "Lead Dev", sessions: 18, score: "9.2" },
        { id: 'f4', name: "Elena Rodriguez", role: "SME", sessions: 42, score: "8.1" }
    ];

    return (
        <div className="space-y-8 animate-fadeIn">
            <h3 className="text-2xl font-black text-slate-800 tracking-tight">Faculty Intelligence</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {faculty.map((f, i) => (
                    <div key={i} className="neu-flat p-6 flex items-center justify-between group">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl neu-pressed flex items-center justify-center text-indigo-500 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                <UserCheck size={24} />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-700">{f.name}</h4>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{f.role}</span>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="flex items-center gap-2 justify-end">
                                <span className="text-2xl font-black text-indigo-600">{f.sessions}</span>
                                <span className="text-[10px] font-black text-slate-300 uppercase">Yield</span>
                            </div>
                            <div className="text-[10px] font-bold text-emerald-500 uppercase flex items-center gap-1 justify-end">
                                <Star size={10}/> Q-Index: {f.score}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="neu-flat p-8">
                <h3 className="text-lg font-bold text-slate-700 mb-6 flex items-center gap-2">
                    <TrendingUp size={20} className="text-emerald-500"/> Faculty Quality Benchmarks
                </h3>
                <div className="space-y-6">
                    {faculty.sort((a,b) => parseFloat(b.score) - parseFloat(a.score)).map((f, i) => (
                        <div key={i} className="flex items-center gap-6">
                            <span className="text-xl font-black text-slate-200 w-8">0{i+1}</span>
                            <div className="flex-1">
                                <div className="flex justify-between mb-2">
                                    <span className="text-xs font-bold text-slate-700">{f.name}</span>
                                    <span className="text-xs font-black text-indigo-600">{f.score}</span>
                                </div>
                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div className="h-full bg-emerald-500" style={{width: `${parseFloat(f.score)*10}%`}}></div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function ProgramManagementView({ subjects, onUpdate, onDelete }: any) {
    const [editingSub, setEditingSub] = useState<SubjectMeta | null>(null);

    const handleEdit = (sub: SubjectMeta) => {
        setEditingSub({...sub});
    };

    const handleSaveEdit = () => {
        if (editingSub) {
            onUpdate(editingSub);
            setEditingSub(null);
        }
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            <div className="flex items-center justify-between">
                <h3 className="text-2xl font-black text-slate-800 tracking-tight">Portfolio Configuration</h3>
                <button className="neu-btn text-xs text-indigo-600 border border-indigo-100 h-10 px-6">
                    <Plus size={16} className="mr-2" /> Register Program
                </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {subjects.map((sub: SubjectMeta, i: number) => (
                    <div key={i} className="neu-flat p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 group">
                        <div className="flex items-center gap-5">
                            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center shrink-0">
                                <GraduationCap size={24} />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-700">{sub.name}</h4>
                                <div className="flex items-center gap-3 mt-1">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{sub.program}</span>
                                    <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                                    <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Semester {sub.semester}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-8">
                            <div className="text-center md:text-right min-w-[80px]">
                                <span className="block text-xl font-black text-slate-700">{sub.totalSessions}</span>
                                <span className="text-[9px] font-black text-slate-300 uppercase">Cap</span>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => handleEdit(sub)} className="neu-icon-btn w-9 h-9 text-slate-400 hover:text-indigo-600 transition-colors">
                                    <Edit2 size={14} />
                                </button>
                                <button onClick={() => onDelete(sub.name, sub.program)} className="neu-icon-btn w-9 h-9 text-slate-400 hover:text-red-500 transition-colors">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}

                {subjects.length === 0 && (
                    <div className="neu-pressed p-20 flex flex-col items-center justify-center text-slate-400 italic">No programs registered.</div>
                )}
            </div>

            {editingSub && (
                <div className="fixed inset-0 z-[200] bg-black/40 backdrop-blur-md flex items-center justify-center p-4">
                    <div className="neu-flat bg-white w-full max-w-md p-8 animate-fadeIn">
                        <h3 className="text-xl font-bold text-slate-700 mb-8">Edit Configuration</h3>
                        <div className="space-y-6">
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 pl-1">Name</label>
                                <input type="text" value={editingSub.name} onChange={(e) => setEditingSub({...editingSub, name: e.target.value})} className="neu-input" />
                            </div>
                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 pl-1">Credits</label>
                                    <input type="number" value={editingSub.credits} onChange={(e) => setEditingSub({...editingSub, credits: parseInt(e.target.value)})} className="neu-input" />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 pl-1">Session Limit</label>
                                    <input type="number" value={editingSub.totalSessions} onChange={(e) => setEditingSub({...editingSub, totalSessions: parseInt(e.target.value)})} className="neu-input" />
                                </div>
                            </div>
                            <div className="flex gap-4 pt-4">
                                <button onClick={() => setEditingSub(null)} className="flex-1 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Cancel</button>
                                <button onClick={handleSaveEdit} className="flex-1 neu-btn-primary py-4 rounded-xl font-bold uppercase tracking-widest text-xs">Commit Changes</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/* --- SHARED ADMIN COMPONENTS --- */

function NavBtn({ active, onClick, icon: Icon, label }: any) {
    return (
        <button 
            onClick={onClick}
            className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all group ${
                active ? 'neu-pressed text-indigo-600' : 'text-slate-500 hover:text-indigo-500 hover:translate-x-1'
            }`}
        >
            <Icon size={20} className={active ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-500'} />
            <span className={`text-sm font-bold ${active ? 'opacity-100' : 'opacity-60'}`}>{label}</span>
        </button>
    );
}

function KPICard({ title, value, icon: Icon, subValue, colorClass }: any) {
    return (
        <div className="neu-flat p-6 relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 opacity-[0.03] text-slate-900 group-hover:scale-110 transition-transform">
                <Icon size={120} />
            </div>
            <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl neu-pressed flex items-center justify-center text-indigo-500 bg-white">
                    <Icon size={18} />
                </div>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</span>
            </div>
            <div className={`text-4xl font-black tracking-tighter mb-1 ${colorClass || 'text-slate-700'}`}>
                {value}
            </div>
            <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">
                {subValue}
            </div>
        </div>
    );
}

function TierRow({ label, count, total, color }: any) {
    const percentage = total > 0 ? (count / total) * 100 : 0;
    return (
        <div className="space-y-2">
            <div className="flex justify-between items-end">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</span>
                <span className="text-xs font-black text-slate-700">{count} <span className="text-slate-300">/ {total}</span></span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div 
                    className={`h-full ${color} transition-all duration-1000`} 
                    style={{ width: `${percentage}%` }} 
                />
            </div>
        </div>
    );
}
