
import React, { useMemo, useState } from 'react';
import { User, Briefcase, ArrowLeft, Layers, BookOpen, GraduationCap, Eye, Trash2, Folder, ChevronRight, Star, Plus, Laptop, Beaker, Globe, Terminal, Pi, Music, Palette, Hash, Calendar, Filter, Search } from 'lucide-react';
import { SavedPlanRecord, SubjectMeta, Faculty } from '../types';

interface ProgramDirectoryProps {
  onBack: () => void;
  history: SavedPlanRecord[];
  subjects: SubjectMeta[];
  onAddSubject: (s: SubjectMeta) => void;
  onLoadPlan: (record: SavedPlanRecord) => void;
  onDelete: (id: string) => void;
}

const MOCK_FACULTY: Faculty[] = [
  { id: 'f1', name: 'Abhijit Zimare', designation: 'Sr Manager, Learning', avatar: 'AZ' },
  { id: 'f2', name: 'Dr. Sarah Chen', designation: 'Asst Professor', avatar: 'SC' },
  { id: 'f3', name: 'Marcus Thorne', designation: 'Technical Lead', avatar: 'MT' },
];

const SUBJECT_ICONS = [Laptop, Beaker, Globe, Terminal, Pi, Music, Palette, BookOpen, GraduationCap];

const getSubjectIcon = (name: string) => {
    const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const Icon = SUBJECT_ICONS[hash % SUBJECT_ICONS.length];
    return <Icon size={24} />;
};

const getScoreStyles = (score: number) => {
    if (score >= 9.1) return { text: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100', label: 'Exceptional' };
    if (score >= 8.1) return { text: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', label: 'Target Quality' };
    if (score >= 7.1) return { text: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100', label: 'Baseline' };
    return { text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100', label: 'Underperforming' };
};

export default function ProgramDirectory({ onBack, history, subjects, onAddSubject, onLoadPlan, onDelete }: ProgramDirectoryProps) {
  const [selectedDegree, setSelectedDegree] = useState<string | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Filtering states
  const [facultyFilter, setFacultyFilter] = useState<string>('all');
  const [programSearch, setProgramSearch] = useState<string>('');

  // Level 1: Degrees (Filtered)
  const degrees = useMemo(() => {
      let unique = Array.from(new Set(subjects.map(s => s.program))).sort();
      if (programSearch) {
          unique = unique.filter(d => d.toLowerCase().includes(programSearch.toLowerCase()));
      }
      return unique;
  }, [subjects, programSearch]);

  // Level 2: Semesters for Degree
  const semestersAvailable = useMemo(() => {
    if (!selectedDegree) return [];
    const maxSem = selectedDegree.includes('B.Tech') ? 8 : (selectedDegree.includes('Masters') ? 4 : 6);
    return Array.from({ length: maxSem }, (_, i) => i + 1);
  }, [selectedDegree]);

  // Level 3: Subjects for Degree + Semester (Filtered by Faculty)
  const filteredSubjects = useMemo(() => {
    if (!selectedDegree || !selectedSemester) return [];
    let filtered = subjects.filter(s => s.program === selectedDegree && s.semester === selectedSemester);
    if (facultyFilter !== 'all') {
        filtered = filtered.filter(s => s.assignedFacultyId === facultyFilter);
    }
    return filtered;
  }, [subjects, selectedDegree, selectedSemester, facultyFilter]);

  // Level 4: Sessions for Subject
  const filteredSessions = useMemo(() => {
    if (!selectedDegree || !selectedSubject) return [];
    return history.filter(h => h.originalState.curriculum.program === selectedDegree && h.courseName === selectedSubject)
                  .sort((a,b) => a.lectureNumber - b.lectureNumber);
  }, [history, selectedDegree, selectedSubject]);

  const getSubjectStats = (subName: string, program: string) => {
    const sessions = history.filter(h => h.courseName === subName && h.originalState.curriculum.program === program);
    const count = sessions.length;
    const avg = count > 0 ? sessions.reduce((acc, h) => acc + h.qcScore, 0) / count : 0;
    return { count, avg };
  };

  const [newSub, setNewSub] = useState({ name: '', credits: 4, total: 45, facultyId: 'f1' });

  const handleCreateSubject = () => {
      if (!newSub.name || !selectedDegree || !selectedSemester) return;
      onAddSubject({
          name: newSub.name,
          program: selectedDegree,
          semester: selectedSemester,
          credits: newSub.credits,
          totalSessions: newSub.total,
          assignedFacultyId: newSub.facultyId
      });
      setShowAddModal(false);
      setNewSub({ name: '', credits: 4, total: 45, facultyId: 'f1' });
  };

  return (
    <div className="animate-fadeIn pb-20">
      <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
            <button 
                onClick={selectedSubject ? () => setSelectedSubject(null) : selectedSemester ? () => setSelectedSemester(null) : selectedDegree ? () => setSelectedDegree(null) : onBack} 
                className="neu-icon-btn text-slate-500 hover:text-indigo-600 transition-colors"
            >
                <ArrowLeft size={20} />
            </button>
            <div>
                <h2 className="text-2xl font-bold text-slate-700">Program Directory</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                    {selectedSubject ? `${selectedDegree} / Sem ${selectedSemester} / ${selectedSubject}` : 
                     selectedSemester ? `${selectedDegree} / Semester ${selectedSemester}` :
                     selectedDegree ? `${selectedDegree} Architecture` : 'Academic Storefront'}
                </p>
            </div>
        </div>

        {/* Global Filter Bar */}
        {!selectedSubject && (
            <div className="flex flex-col sm:flex-row gap-4">
                <div className="neu-pressed px-4 flex items-center gap-3 w-full sm:w-64">
                    <Search size={18} className="text-slate-400" />
                    <input 
                        type="text" 
                        placeholder="Search Program..." 
                        value={programSearch}
                        onChange={(e) => setProgramSearch(e.target.value)}
                        className="bg-transparent border-none outline-none py-2 text-sm text-slate-600 w-full"
                    />
                </div>
                <div className="neu-pressed px-4 flex items-center gap-3 w-full sm:w-64">
                    <Filter size={18} className="text-slate-400" />
                    <select 
                        value={facultyFilter}
                        onChange={(e) => setFacultyFilter(e.target.value)}
                        className="bg-transparent border-none outline-none py-2 text-sm text-slate-600 w-full cursor-pointer"
                    >
                        <option value="all">All Faculty</option>
                        {MOCK_FACULTY.map(f => (
                            <option key={f.id} value={f.id}>{f.name}</option>
                        ))}
                    </select>
                </div>
            </div>
        )}
      </div>

      <div className="space-y-10">
        {/* Step 1: Degrees */}
        {!selectedDegree && (
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {degrees.length > 0 ? degrees.map(degree => (
                  <button 
                    key={degree}
                    onClick={() => setSelectedDegree(degree)}
                    className="neu-flat p-8 text-left hover:scale-[1.02] transition-all group border-2 border-transparent hover:border-indigo-100"
                  >
                      <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-6 ring-4 ring-[#eff2f9] group-hover:bg-indigo-600 group-hover:text-white transition-all">
                          <GraduationCap size={32} />
                      </div>
                      <h3 className="text-xl font-bold text-slate-700 mb-2">{degree}</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Active Assets</span>
                        <div className="h-px flex-1 bg-slate-200"></div>
                        <span className="text-xs font-bold text-indigo-500">{subjects.filter(s => s.program === degree).length} Items</span>
                      </div>
                  </button>
              )) : (
                  <div className="col-span-full neu-pressed p-20 flex flex-col items-center justify-center text-slate-400">
                      <Folder size={48} className="mb-4 opacity-20"/>
                      <p className="text-sm font-bold uppercase tracking-widest opacity-40">No programs matched criteria</p>
                  </div>
              )}
           </div>
        )}

        {/* Step 2: Semesters */}
        {selectedDegree && !selectedSemester && (
            <div className="space-y-6 animate-fadeIn">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Semester Selection</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
                    {semestersAvailable.map(sem => {
                        const hasContent = subjects.some(s => s.program === selectedDegree && s.semester === sem);
                        return (
                            <button 
                                key={sem}
                                onClick={() => setSelectedSemester(sem)}
                                className={`h-24 rounded-2xl flex flex-col items-center justify-center font-bold border-2 transition-all transform hover:scale-105 ${
                                    hasContent ? 'neu-flat text-indigo-600 border-indigo-100' : 'neu-pressed text-slate-300 border-transparent hover:border-slate-200'
                                }`}
                            >
                                <span className="text-[10px] uppercase opacity-60">Sem</span>
                                <span className="text-3xl">{sem}</span>
                            </button>
                        );
                    })}
                </div>
            </div>
        )}

        {/* Step 3: Subject Inventory (Interactive Cards with Faculty) */}
        {selectedDegree && selectedSemester && !selectedSubject && (
            <div className="space-y-8 animate-fadeIn">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Subject Inventory</h3>
                    <button onClick={() => setShowAddModal(true)} className="neu-btn text-xs text-indigo-600 gap-2 border border-indigo-100 h-10 px-4">
                        <Plus size={16}/> Add Subject
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {filteredSubjects.map(sub => {
                        const { count, avg } = getSubjectStats(sub.name, sub.program);
                        const styles = getScoreStyles(avg);
                        const assignedFaculty = MOCK_FACULTY.find(f => f.id === sub.assignedFacultyId) || MOCK_FACULTY[0];
                        
                        return (
                            <div 
                                key={sub.name}
                                onClick={() => setSelectedSubject(sub.name)}
                                className="neu-flat p-6 cursor-pointer hover:shadow-xl transition-all group relative overflow-hidden flex flex-col h-full border-2 border-transparent hover:border-indigo-50"
                            >
                                {/* Score Indicator Tab */}
                                <div className={`absolute top-0 right-0 p-3 rounded-bl-2xl font-black text-[9px] uppercase tracking-tighter border-l border-b ${styles.bg} ${styles.text} ${styles.border}`}>
                                    QC SCORE: {avg > 0 ? avg.toFixed(1) : 'N/A'}
                                </div>

                                <div className="flex items-start gap-5 mb-6">
                                    <div className="w-14 h-14 rounded-2xl neu-pressed flex items-center justify-center text-indigo-500 bg-white shadow-sm shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                                        {getSubjectIcon(sub.name)}
                                    </div>
                                    <div className="pt-2 min-w-0">
                                        <h4 className="text-lg font-bold text-slate-700 leading-tight truncate">{sub.name}</h4>
                                        <div className="flex items-center gap-2 mt-2">
                                            <span className="px-2 py-0.5 bg-slate-100 text-[9px] font-black rounded text-slate-500 uppercase">{sub.credits} Credits</span>
                                            <span className="px-2 py-0.5 bg-indigo-50 text-[9px] font-black rounded text-indigo-600 uppercase">{sub.totalSessions} Cap</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Assigned Faculty Display */}
                                <div className="neu-pressed p-3 rounded-xl mb-6 flex items-center gap-3 bg-slate-50/50">
                                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-[10px] border border-white">
                                        {assignedFaculty.avatar}
                                    </div>
                                    <div className="min-w-0">
                                        <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Assigned Faculty</span>
                                        <p className="text-xs font-bold text-slate-600 truncate">{assignedFaculty.name}</p>
                                    </div>
                                </div>

                                <div className="mt-auto space-y-4">
                                    <div className="flex justify-between items-end">
                                        <div className="space-y-1">
                                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Building Yield</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-2xl font-black text-slate-700">{count}</span>
                                                <span className="text-xs text-slate-300 font-bold">/ {sub.totalSessions} Sessions</span>
                                            </div>
                                        </div>
                                        <div className="h-10 w-10 neu-icon-btn group-hover:text-indigo-600 transition-all">
                                            <ChevronRight size={20}/>
                                        </div>
                                    </div>
                                    
                                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-indigo-500 rounded-full transition-all duration-1000"
                                            style={{ width: `${Math.min(100, (count / sub.totalSessions) * 100)}%` }}
                                        ></div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {filteredSubjects.length === 0 && (
                        <div className="col-span-full neu-pressed p-16 flex flex-col items-center justify-center text-slate-400 italic">
                            No subjects registered matching current filters.
                        </div>
                    )}
                </div>
            </div>
        )}

        {/* Step 4: Session Gallery */}
        {selectedSubject && (
            <div className="space-y-6 animate-fadeIn">
                 <div className="flex items-center justify-between mb-8">
                     <div>
                        <h3 className="text-2xl font-bold text-slate-700">{selectedSubject}</h3>
                        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Pedagogical Repository</p>
                     </div>
                     <div className="flex gap-4">
                         {getSubjectStats(selectedSubject, selectedDegree!).avg > 0 && (
                             <div className={`px-4 py-2 rounded-xl border-2 font-black text-xs uppercase tracking-widest flex items-center gap-2 ${getScoreStyles(getSubjectStats(selectedSubject, selectedDegree!).avg).bg} ${getScoreStyles(getSubjectStats(selectedSubject, selectedDegree!).avg).text} ${getScoreStyles(getSubjectStats(selectedSubject, selectedDegree!).avg).border}`}>
                                <Star size={14}/> Avg Quality: {getSubjectStats(selectedSubject, selectedDegree!).avg.toFixed(1)}
                             </div>
                         )}
                     </div>
                 </div>

                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredSessions.map(record => {
                        const styles = getScoreStyles(record.qcScore);
                        return (
                            <div 
                                key={record.id}
                                className="neu-flat p-6 hover:shadow-lg transition-all group border-2 border-transparent hover:border-indigo-50"
                            >
                                <div className="flex justify-between items-start mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center shadow-inner">
                                            <Hash size={18}/>
                                        </div>
                                        <div>
                                            <span className="text-xs font-black text-slate-700 block leading-none">Lec {record.lectureNumber}</span>
                                            <span className="text-[9px] text-slate-400 font-bold uppercase mt-1">{record.plan.metadata.duration}</span>
                                        </div>
                                    </div>
                                    <div className={`px-2 py-1 rounded text-[9px] font-black border uppercase ${styles.bg} ${styles.text} ${styles.border}`}>
                                        {record.qcScore.toFixed(1)}
                                    </div>
                                </div>

                                <h5 className="font-bold text-slate-600 line-clamp-2 min-h-[3rem] mb-8 leading-relaxed">{record.plan.metadata.lectureTitle}</h5>
                                
                                <div className="flex items-center justify-between mt-auto">
                                    <div className="flex items-center gap-2 text-slate-300">
                                        <Calendar size={12}/>
                                        <span className="text-[10px] font-bold uppercase">{new Date(record.timestamp).toLocaleDateString()}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={() => onLoadPlan(record)} className="w-9 h-9 neu-icon-btn hover:text-indigo-600 transition-colors" title="View"><Eye size={16}/></button>
                                        <button onClick={() => onDelete(record.id)} className="w-9 h-9 neu-icon-btn hover:text-red-500 transition-colors" title="Delete"><Trash2 size={16}/></button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {filteredSessions.length === 0 && (
                        <div className="col-span-full neu-pressed p-20 flex flex-col items-center justify-center text-slate-400">
                            <Layers size={48} className="mb-4 opacity-20"/>
                            <p className="text-sm font-bold uppercase tracking-widest opacity-40">No sessions manufactured</p>
                        </div>
                    )}
                 </div>
            </div>
        )}
      </div>

      {/* Add Subject Modal */}
      {showAddModal && (
          <div className="fixed inset-0 z-[150] bg-black/40 backdrop-blur-md flex items-center justify-center p-4">
              <div className="neu-flat bg-white w-full max-w-md p-8 animate-fadeIn">
                  <h3 className="text-xl font-bold text-slate-700 mb-8 flex items-center gap-3">
                      <Plus size={24} className="text-indigo-600"/> Subject Registration
                  </h3>
                  <div className="space-y-6">
                      <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 pl-1">Name</label>
                          <input type="text" value={newSub.name} onChange={(e) => setNewSub({...newSub, name: e.target.value})} className="neu-input" placeholder="e.g. Design Thinking" />
                      </div>
                      <div className="grid grid-cols-2 gap-6">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 pl-1">Credits</label>
                            <input type="number" value={newSub.credits} onChange={(e) => setNewSub({...newSub, credits: parseInt(e.target.value)})} className="neu-input" />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 pl-1">Session Cap</label>
                            <input type="number" value={newSub.total} onChange={(e) => setNewSub({...newSub, total: parseInt(e.target.value)})} className="neu-input" />
                          </div>
                      </div>
                      <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 pl-1">Assign Faculty</label>
                          <select 
                            value={newSub.facultyId} 
                            onChange={(e) => setNewSub({...newSub, facultyId: e.target.value})}
                            className="neu-input"
                          >
                              {MOCK_FACULTY.map(f => (
                                  <option key={f.id} value={f.id}>{f.name}</option>
                              ))}
                          </select>
                      </div>
                      <div className="flex gap-4 pt-4">
                          <button onClick={() => setShowAddModal(false)} className="flex-1 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Cancel</button>
                          <button onClick={handleCreateSubject} className="flex-1 neu-btn-primary py-4 rounded-xl font-bold uppercase tracking-widest text-xs">Initialize Asset</button>
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
}
