
import React, { useState, useEffect, useRef } from 'react';
import { SophosState, GeneratedPlan, SavedPlanRecord, SubjectMeta, UserRole, AppView, Faculty } from './types';
import { INITIAL_STATE } from './constants';
import InputSection from './components/InputSection';
import PlanDisplay from './components/PlanDisplay';
import LoginScreen from './LoginScreen';
import ProgramDirectory from './components/ProgramDirectory';
import FacultyProfile from './components/FacultyProfile';
import AdminOverview from './components/AdminOverview';
import { generateLessonPlan, generateQCAnalysis } from './services/geminiService';
import { Cpu, Loader2, Package, Sparkles, AlertTriangle, CircleSlash, LogOut, User as UserIcon, LayoutDashboard, Shield, ArrowLeft, RotateCcw } from 'lucide-react';

const INITIAL_FACULTY: Faculty[] = [
  { id: 'f1', name: 'Abhijit Zimare', avatar: 'AZ', designation: 'Sr Manager, Learning' },
  { id: 'f2', name: 'Dr. Sarah Chen', avatar: 'SC', designation: 'Asst Professor' },
  { id: 'f3', name: 'Marcus Thorne', avatar: 'MT', designation: 'Technical Lead' }
];

function Dashboard({ role, onLogout }: { role: UserRole, onLogout: () => void }) {
  const [view, setView] = useState<AppView>(role === 'Admin' ? 'admin' : 'dashboard');
  const [state, setState] = useState<SophosState>(INITIAL_STATE);
  const [plan, setPlan] = useState<GeneratedPlan | null>(null);
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [viewingRecord, setViewingRecord] = useState<SavedPlanRecord | null>(null);
  const [duplicateConflict, setDuplicateConflict] = useState<SavedPlanRecord | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  const [history, setHistory] = useState<SavedPlanRecord[]>(() => {
    try {
        const saved = localStorage.getItem('sophos_history_v8');
        return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  const [subjects, setSubjects] = useState<SubjectMeta[]>(() => {
    try {
        const saved = localStorage.getItem('sophos_subjects_v8');
        return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  useEffect(() => { localStorage.setItem('sophos_history_v8', JSON.stringify(history)); }, [history]);
  useEffect(() => { localStorage.setItem('sophos_subjects_v8', JSON.stringify(subjects)); }, [subjects]);
  useEffect(() => { setIsSaved(false); }, [plan]);

  const handleCancelGeneration = () => {
    if (abortControllerRef.current) { abortControllerRef.current.abort(); abortControllerRef.current = null; }
    setLoading(false);
    setError("Execution aborted by user.");
  };

  const checkDuplicate = (): SavedPlanRecord | null => {
    return history.find(rec => 
        rec.id !== activeRecordId &&
        rec.originalState.curriculum.program === state.curriculum.program && 
        rec.courseName === state.curriculum.course && 
        rec.lectureNumber === state.curriculum.lectureNumber 
    ) || null;
  };

  const handleGenerateClick = () => {
    const duplicate = checkDuplicate();
    if (duplicate) { setDuplicateConflict(duplicate); return; }
    handleExecuteEngine();
  };

  const handleExecuteEngine = async (replacementId?: string) => {
    setLoading(true);
    setError(null);
    setDuplicateConflict(null);
    abortControllerRef.current = new AbortController();
    try {
      const generatedPlan = await generateLessonPlan(state);
      const qc = await generateQCAnalysis(generatedPlan);
      const avg = (qc.sessionFlow.rating + qc.interactivity.rating + qc.easeOfDemonstration.rating) / 3;
      const planWithScore = { ...generatedPlan, metadata: { ...generatedPlan.metadata, qcAverage: avg } };
      setPlan(planWithScore);
      
      if (replacementId) {
        setHistory(prev => prev.map(rec => rec.id === replacementId ? { ...rec, plan: planWithScore, originalState: JSON.parse(JSON.stringify(state)), timestamp: Date.now(), qcScore: avg } : rec ));
        setIsSaved(true);
        setActiveRecordId(replacementId);
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      setError(err.message || "An unexpected error occurred.");
    } finally { setLoading(false); abortControllerRef.current = null; }
  };

  const handleManualSave = () => {
    if(!plan) return;
    const avg = plan.metadata.qcAverage || 0;
    
    if (activeRecordId) {
        setHistory(prev => prev.map(rec => 
            rec.id === activeRecordId 
            ? { ...rec, plan, originalState: JSON.parse(JSON.stringify(state)), timestamp: Date.now(), qcScore: avg }
            : rec
        ));
    } else {
        const newId = Math.random().toString(36).substring(7);
        const newRecord: SavedPlanRecord = { id: newId, plan: plan, originalState: JSON.parse(JSON.stringify(state)), courseName: state.curriculum.course || "Untitled Course", lectureNumber: state.curriculum.lectureNumber || 0, timestamp: Date.now(), qcScore: avg };
        setHistory(prev => [newRecord, ...prev]);
        setActiveRecordId(newId);
    }
    setIsSaved(true);
  };

  const handleEnterEditMode = (record: SavedPlanRecord) => {
      setState(JSON.parse(JSON.stringify(record.originalState)));
      setPlan(JSON.parse(JSON.stringify(record.plan)));
      setActiveRecordId(record.id);
      setViewingRecord(null);
      setView('dashboard');
      setIsSaved(true);
  };

  const handleResetEngine = () => {
      setPlan(null);
      setState(INITIAL_STATE);
      setActiveRecordId(null);
      setIsSaved(false);
  };

  const handlePlanUpdate = (updatedPlan: GeneratedPlan) => {
      setPlan(updatedPlan);
      setIsSaved(false);
  };

  const handleDeletePlan = (id: string) => setHistory(prev => prev.filter(rec => rec.id !== id));

  return (
    <div className="min-h-screen pb-20 animate-fadeIn bg-neu-base">
      <header className="sticky top-0 z-30 pt-4 px-6 print:hidden">
        <div className="neu-flat max-w-[1400px] mx-auto px-6 h-20 flex items-center justify-between rounded-2xl">
          <div className="flex items-center gap-4 cursor-pointer" onClick={() => { setView(role === 'Admin' ? 'admin' : 'dashboard'); setViewingRecord(null); }}>
            <div className="neu-icon-btn text-indigo-600 shadow-md"><Cpu size={22} /></div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-700">SOPHOS</h1>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">{role === 'Admin' ? 'ADMIN OVERVIEW' : 'Faculty Workspace'}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
             {role === 'Author' && (
                 <>
                    <button onClick={() => { setView('dashboard'); setViewingRecord(null); }} className={`neu-icon-btn transition-all ${view === 'dashboard' && !viewingRecord ? 'text-indigo-600 shadow-inner bg-indigo-50' : 'text-slate-500'}`} title="Dashboard"><LayoutDashboard size={20} /></button>
                    <button onClick={() => { setView('faculty-profile'); setViewingRecord(null); }} className={`neu-icon-btn transition-all ${view === 'faculty-profile' ? 'text-indigo-600 shadow-inner bg-indigo-50' : 'text-slate-500'}`} title="Profile"><UserIcon size={20} /></button>
                 </>
             )}
             {role === 'Admin' && (
                 <>
                    <button onClick={() => { setView('program-directory'); setViewingRecord(null); }} className={`neu-icon-btn transition-all ${view === 'program-directory' ? 'text-indigo-600 shadow-inner bg-indigo-50' : 'text-slate-500'}`} title="Directory"><Package size={20} /></button>
                    <button onClick={() => setView('admin')} className={`neu-icon-btn transition-all ${view === 'admin' ? 'text-indigo-600 shadow-inner bg-indigo-50' : 'text-slate-500'}`} title="Admin Panel"><Shield size={20} /></button>
                 </>
             )}
             <button onClick={onLogout} className="neu-icon-btn text-slate-400 hover:text-red-500 transition-colors ml-2" title="Logout"><LogOut size={20}/></button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-6 py-8 print:p-0">
        {viewingRecord ? (
            <div className="animate-fadeIn flex flex-col items-center">
                 <div className="w-full flex items-center justify-between mb-8 no-print">
                     <button onClick={() => setViewingRecord(null)} className="neu-btn text-xs gap-2 py-2.5 px-5"><ArrowLeft size={16}/> Back to Inventory</button>
                     <div className="flex gap-3">
                         <button onClick={() => handleEnterEditMode(viewingRecord)} className="neu-btn-primary px-6 py-2.5 rounded-xl text-xs gap-2 shadow-indigo-100 font-bold uppercase tracking-wider"><Sparkles size={14}/> Enter Edit Mode</button>
                     </div>
                 </div>
                 <div className="w-full max-w-[1000px]">
                     <PlanDisplay 
                        plan={viewingRecord.plan}
                        originalState={viewingRecord.originalState}
                        onSave={handleManualSave}
                        isSaved={isSaved}
                        onPlanUpdate={handlePlanUpdate}
                     />
                 </div>
            </div>
        ) : (
          <>
            {view === 'dashboard' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-5 sticky top-32">
                   <InputSection state={state} onChange={setState} isGenerating={loading} />
                   <div className="mt-8 flex gap-3">
                      <button 
                        onClick={handleGenerateClick} 
                        disabled={loading}
                        className="flex-1 neu-btn-primary py-4 rounded-2xl flex items-center justify-center gap-3 font-bold text-sm tracking-tight shadow-xl shadow-indigo-100 group"
                      >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} className="group-hover:scale-125 transition-transform" />}
                        {loading ? 'SOPHOS EXECUTING...' : 'MANUFACTURE SESSION'}
                      </button>
                      <button 
                        onClick={handleResetEngine}
                        disabled={loading}
                        className="neu-btn px-6 rounded-2xl text-slate-400 hover:text-red-500 transition-colors"
                        title="Reset Engine"
                      >
                        <RotateCcw size={20} />
                      </button>
                   </div>
                   
                   {loading && (
                      <button 
                        onClick={handleCancelGeneration}
                        className="w-full mt-4 py-2 text-[10px] font-black text-red-400 hover:text-red-600 uppercase tracking-widest flex items-center justify-center gap-2"
                      >
                        <CircleSlash size={12}/> Abort Execution Trace
                      </button>
                   )}
                </div>

                <div className="lg:col-span-7 min-h-[600px]">
                  {loading && !plan && (
                    <div className="neu-flat h-full flex flex-col items-center justify-center p-20 text-center animate-pulse">
                      <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6 text-indigo-600">
                        <Loader2 className="animate-spin" size={40} />
                      </div>
                      <h3 className="text-xl font-bold text-slate-700 mb-2">Manufacturing Session Trajectory</h3>
                      <p className="text-slate-400 text-sm max-w-xs">Sophos Engine is currently processing curriculum constraints and belt profiles...</p>
                    </div>
                  )}

                  {!loading && !plan && !error && (
                    <div className="neu-flat h-full flex flex-col items-center justify-center p-20 text-center border-2 border-dashed border-slate-200">
                      <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6 text-slate-300">
                        <Cpu size={40} />
                      </div>
                      <h3 className="text-xl font-bold text-slate-700 mb-2">Engine Idle</h3>
                      <p className="text-slate-400 text-sm max-w-xs">Configure the curriculum and class profile on the left to generate a script-level session plan.</p>
                    </div>
                  )}

                  {error && (
                    <div className="neu-flat h-full flex flex-col items-center justify-center p-20 text-center border-2 border-red-100 bg-red-50/30">
                      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-6 text-red-500">
                        <AlertTriangle size={40} />
                      </div>
                      <h3 className="text-xl font-bold text-red-700 mb-2">Execution Fault</h3>
                      <p className="text-red-600 text-sm mb-6">{error}</p>
                      <button onClick={handleExecuteEngine} className="neu-btn text-xs px-6 py-2 bg-white">Retry Trace</button>
                    </div>
                  )}

                  {plan && (
                    <PlanDisplay 
                      plan={plan} 
                      originalState={state}
                      onPlanUpdate={handlePlanUpdate}
                      onSave={handleManualSave}
                      isSaved={isSaved}
                    />
                  )}
                </div>
              </div>
            )}

            {view === 'program-directory' && (
              <ProgramDirectory 
                history={history} 
                subjects={subjects}
                onAddSubject={(s) => setSubjects(prev => [...prev, s])}
                onLoadPlan={setViewingRecord}
                onDelete={handleDeletePlan}
                onBack={() => setView('dashboard')}
              />
            )}

            {view === 'faculty-profile' && (
              <FacultyProfile 
                history={history} 
                subjects={subjects}
                onLoadPlan={setViewingRecord}
                onDeletePlan={handleDeletePlan}
                onBack={() => setView('dashboard')}
              />
            )}

            {view === 'admin' && (
              <AdminOverview 
                history={history} 
                subjects={subjects}
                onUpdateSubject={(updated) => setSubjects(prev => prev.map(s => (s.name === updated.name && s.program === updated.program) ? updated : s))}
                onDeleteSubject={(name, prog) => setSubjects(prev => prev.filter(s => !(s.name === name && s.program === prog)))}
              />
            )}
          </>
        )}
      </main>

      {duplicateConflict && (
         <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-md flex items-center justify-center p-4">
             <div className="neu-flat bg-white w-full max-w-md p-8">
                 <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mb-6 mx-auto">
                     <AlertTriangle size={32} />
                 </div>
                 <h3 className="text-xl font-bold text-slate-700 text-center mb-2">Duplicate Entry Detected</h3>
                 <p className="text-slate-500 text-sm text-center mb-8">
                     A session plan already exists for <strong>{duplicateConflict.courseName}</strong> (Lec {duplicateConflict.lectureNumber}). 
                     Manufacturing a new one will create a separate version.
                 </p>
                 <div className="flex flex-col gap-3">
                     <button 
                        onClick={() => handleEnterEditMode(duplicateConflict)}
                        className="w-full py-4 rounded-xl bg-indigo-50 text-indigo-600 font-bold text-sm hover:bg-indigo-100 transition-all"
                     >
                         Load Existing Version
                     </button>
                     <button 
                        onClick={() => handleExecuteEngine()}
                        className="w-full py-4 rounded-xl bg-indigo-600 text-white font-bold text-sm shadow-lg shadow-indigo-100"
                     >
                         Manufacture New Version
                     </button>
                     <button 
                        onClick={() => setDuplicateConflict(null)}
                        className="w-full py-4 text-slate-400 font-bold text-sm"
                     >
                         Cancel
                     </button>
                 </div>
             </div>
         </div>
      )}
    </div>
  );
}

// Default export of the App component to fix the index.tsx error
export default function App() {
  const [role, setRole] = useState<UserRole | null>(null);

  const handleLogin = (selectedRole: UserRole) => {
    setRole(selectedRole);
  };

  const handleLogout = () => {
    setRole(null);
  };

  if (!role) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return <Dashboard role={role} onLogout={handleLogout} />;
}
