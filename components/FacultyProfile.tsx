
import React, { useMemo } from 'react';
import { User, Briefcase, Award, Star, Clock, Layers, Calendar, Eye, Trash2, Hash, BookOpen, GraduationCap, TrendingUp, Activity, CheckCircle2 } from 'lucide-react';
import { SavedPlanRecord, SubjectMeta } from '../types';

interface FacultyProfileProps {
  history: SavedPlanRecord[];
  subjects: SubjectMeta[];
  onLoadPlan: (record: SavedPlanRecord) => void;
  onDeletePlan: (id: string) => void;
  onBack: () => void;
}

export default function FacultyProfile({ history, subjects, onLoadPlan, onDeletePlan, onBack }: FacultyProfileProps) {
  const facultyData = {
    name: 'Abhijit Zimare',
    designation: 'Sr Manager, Learning & Product',
    facultyId: 'f1',
    bio: 'Dedicated to instructional engineering and curriculum manufacturing with a focus on adaptive learning frameworks.'
  };

  const personalStats = useMemo(() => {
    const totalSessions = history.length;
    const avgScore = totalSessions > 0 
        ? history.reduce((acc, h) => acc + (h.qcScore || 0), 0) / totalSessions 
        : 0;
    const assignedSubjects = subjects.filter(s => s.assignedFacultyId === facultyData.facultyId);
    
    return { totalSessions, avgScore, subjectCount: assignedSubjects.length };
  }, [history, subjects]);

  const getScoreStyles = (score: number) => {
    if (score >= 9.1) return { text: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' };
    if (score >= 8.1) return { text: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' };
    if (score >= 7.1) return { text: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100' };
    return { text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' };
  };

  return (
    <div className="animate-fadeIn space-y-10">
      {/* Faculty Hero Banner */}
      <div className="neu-flat p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full -mr-20 -mt-20 blur-3xl"></div>
        <div className="flex flex-col lg:flex-row items-center lg:items-start gap-10 relative z-10">
            <div className="w-32 h-32 rounded-3xl neu-pressed border-4 border-[#eff2f9] flex items-center justify-center mb-4 text-indigo-500 bg-white shadow-xl">
                <User size={64} />
            </div>
            <div className="flex-1 text-center lg:text-left pt-2">
                <h2 className="text-3xl font-black text-slate-800 tracking-tight">{facultyData.name}</h2>
                <p className="text-sm font-bold text-indigo-500 uppercase tracking-widest mt-1 mb-4 flex items-center gap-2 justify-center lg:justify-start">
                    <Briefcase size={16} /> {facultyData.designation}
                </p>
                <p className="text-slate-500 text-sm max-w-2xl leading-relaxed">{facultyData.bio}</p>
                
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-10">
                    <StatBox label="Sessions Built" value={personalStats.totalSessions} icon={Layers} color="text-indigo-600" />
                    <StatBox label="Q-Index (Avg)" value={personalStats.avgScore.toFixed(1)} icon={Award} color="text-emerald-600" />
                    <StatBox label="Modules Owned" value={personalStats.subjectCount} icon={BookOpen} color="text-blue-600" />
                </div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Performance Dashboard */}
          <div className="lg:col-span-2 space-y-8">
              <div className="neu-flat p-8">
                  <h3 className="text-lg font-bold text-slate-700 mb-8 flex items-center gap-3">
                      <TrendingUp size={20} className="text-emerald-500"/> Pedagogical Productivity Trend
                  </h3>
                  <div className="h-48 flex items-end gap-2 pb-2">
                      {[40, 60, 45, 80, 50, 70, 90, 55, 75, 65, 85, 100].map((h, i) => (
                          <div key={i} className="flex-1 bg-slate-100 rounded-t-lg relative group overflow-visible">
                              <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-indigo-500 to-indigo-400 rounded-t-lg transition-all group-hover:from-indigo-400" style={{height: `${h}%`}}></div>
                              <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[10px] py-1 px-2 rounded font-bold whitespace-nowrap z-20">
                                  Yield: {Math.round(h/10)} sessions
                              </div>
                          </div>
                      ))}
                  </div>
                  <div className="flex justify-between mt-4 px-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Q1 Production</span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Target Yield Achieved</span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Q4 Projection</span>
                  </div>
              </div>

              {/* Recent Sessions List */}
              <div className="space-y-4">
                  <h3 className="text-lg font-bold text-slate-700 flex items-center gap-3 pl-2">
                      <Activity size={20} className="text-indigo-500"/> Built Session Portfolio
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {history.map(record => {
                          const styles = getScoreStyles(record.qcScore);
                          return (
                              <div key={record.id} className="neu-flat p-6 hover:shadow-lg transition-all group border-2 border-transparent hover:border-indigo-50">
                                  <div className="flex justify-between items-start mb-6">
                                      <div className="flex items-center gap-3">
                                          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center shadow-inner">
                                              <Hash size={18}/>
                                          </div>
                                          <div>
                                              <span className="text-xs font-black text-slate-700 block leading-none">LEC {record.lectureNumber}</span>
                                              <span className="text-[9px] text-slate-400 font-bold uppercase mt-1">{record.plan.metadata.duration}</span>
                                          </div>
                                      </div>
                                      <div className={`px-2 py-1 rounded text-[9px] font-black border uppercase ${styles.bg} ${styles.text} ${styles.border}`}>
                                          {record.qcScore.toFixed(1)}
                                      </div>
                                  </div>
                                  <h5 className="font-bold text-slate-600 line-clamp-2 min-h-[3rem] mb-6 leading-relaxed">{record.plan.metadata.lectureTitle}</h5>
                                  <div className="flex items-center justify-between mt-auto">
                                      <div className="flex items-center gap-2 text-slate-300">
                                          <Calendar size={12}/>
                                          <span className="text-[10px] font-bold uppercase">{new Date(record.timestamp).toLocaleDateString()}</span>
                                      </div>
                                      <div className="flex gap-2">
                                          <button onClick={() => onLoadPlan(record)} className="w-9 h-9 neu-icon-btn hover:text-indigo-600 transition-colors"><Eye size={16}/></button>
                                          <button onClick={() => onDeletePlan(record.id)} className="w-9 h-9 neu-icon-btn hover:text-red-500 transition-colors"><Trash2 size={16}/></button>
                                      </div>
                                  </div>
                              </div>
                          );
                      })}
                      {history.length === 0 && (
                          <div className="col-span-full neu-pressed p-20 flex flex-col items-center justify-center text-slate-400">
                              <Layers size={48} className="mb-4 opacity-20"/>
                              <p className="text-sm font-bold uppercase tracking-widest opacity-40">Zero session records detected</p>
                          </div>
                      )}
                  </div>
              </div>
          </div>

          {/* Right Column: Owned Subjects */}
          <div className="space-y-6">
              <h3 className="text-lg font-bold text-slate-700 flex items-center gap-3 pl-1">
                  <GraduationCap size={20} className="text-blue-500"/> Subjects Owned
              </h3>
              <div className="space-y-4">
                  {subjects.filter(s => s.assignedFacultyId === facultyData.facultyId).map((sub, idx) => (
                      <div key={idx} className="neu-flat p-5 group hover:border-indigo-100 transition-all">
                          <div className="flex items-center gap-4 mb-4">
                              <div className="w-10 h-10 rounded-xl neu-pressed flex items-center justify-center text-indigo-500 bg-white group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                  <BookOpen size={20} />
                              </div>
                              <div className="min-w-0">
                                  <h4 className="text-sm font-bold text-slate-700 truncate">{sub.name}</h4>
                                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{sub.program}</span>
                              </div>
                          </div>
                          <div className="flex items-center justify-between">
                             <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                                 <CheckCircle2 size={12} className="text-emerald-500"/> 
                                 {history.filter(h => h.courseName === sub.name).length} / {sub.totalSessions} Sessions
                             </div>
                             <div className="w-24 h-1 bg-slate-100 rounded-full overflow-hidden">
                                 <div 
                                    className="h-full bg-indigo-500 rounded-full" 
                                    style={{width: `${Math.min(100, (history.filter(h => h.courseName === sub.name).length / sub.totalSessions) * 100)}%`}}
                                 ></div>
                             </div>
                          </div>
                      </div>
                  ))}
                  {subjects.filter(s => s.assignedFacultyId === facultyData.facultyId).length === 0 && (
                      <div className="neu-pressed p-10 text-center text-slate-400 text-xs italic">No subjects assigned.</div>
                  )}
              </div>
          </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, icon: Icon, color }: any) {
    return (
        <div className="neu-pressed p-4 rounded-2xl bg-white/50 border border-white/50">
            <div className="flex items-center gap-2 mb-2">
                <Icon size={14} className={color} />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</span>
            </div>
            <div className={`text-2xl font-black ${color}`}>{value}</div>
        </div>
    );
}
