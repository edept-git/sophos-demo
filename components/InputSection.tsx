import React, { useRef, useState, useEffect, useMemo } from 'react';
import { SophosState, BeltLevel, Attachment } from '../types';
import { BELT_COLORS, ACTIVITY_CATEGORIES, QUICK_ACTIVITIES } from '../constants';
import { suggestActivities } from '../services/geminiService';
import { BookOpen, Users, LayoutTemplate, History, Clock, Activity, ChevronDown, Upload, Check, X, Paperclip, File as FileIcon, Trash2, Plus, Zap, Loader2, Sparkles, ShieldCheck, ShieldAlert } from 'lucide-react';

interface InputSectionProps {
  state: SophosState;
  onChange: (newState: SophosState) => void;
  isGenerating: boolean;
}

const BELT_SELECTION_STYLES: Record<BeltLevel, string> = {
  [BeltLevel.White]: 'bg-white border-2 border-slate-200 text-slate-600 shadow-sm',
  [BeltLevel.Yellow]: 'bg-yellow-400 text-yellow-900 shadow-md shadow-yellow-200 border border-yellow-500',
  [BeltLevel.Orange]: 'bg-orange-500 text-white shadow-md shadow-orange-200 border border-orange-600',
  [BeltLevel.Red]: 'bg-red-600 text-white shadow-md shadow-red-200 border border-red-700',
  [BeltLevel.Green]: 'bg-emerald-600 text-white shadow-md shadow-emerald-200 border border-emerald-700',
  [BeltLevel.Blue]: 'bg-blue-600 text-white shadow-md shadow-blue-200 border border-blue-700',
  [BeltLevel.Purple]: 'bg-purple-600 text-white shadow-md shadow-purple-200 border border-purple-700',
};

// Expanded aliases for fuzzy matching of Excel columns
const KEY_ALIASES = {
  session: ['srno', 'sn', 'no', 'session', 'lecture', 'lec', 'slno', 'serialno', 'number', 'sno', 'sessionno', 'lectureno'],
  module: ['module', 'mod', 'block', 'unit', 'modulename', 'unitname', 'section', 'part', 'theme'],
  chapter: ['chapter', 'chap', 'lesson', 'week', 'chaptername', 'lessonname', 'subtheme'],
  topic: ['listofconceptsprimarytopic', 'topic', 'concepts', 'primarytopic', 'content', 'topics', 'concept', 'title'],
  objectives: ['learningobjectives', 'objectives', 'outcome', 'learningoutcome', 'learningoutcomes', 'los'],
  prereqs: ['prerequisites', 'prereqs', 'previousknowledge', 'prerequisite']
};

// Helper to normalize keys and safely access data
const getSafeValue = (row: any, keys: string[]) => {
  if (!row) return '';
  const normalizedRow = Object.keys(row).reduce((acc: any, key) => {
    acc[key.toLowerCase().replace(/[^a-z0-9]/g, '')] = row[key];
    return acc;
  }, {});
  
  for (const k of keys) {
    const normalizedKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normalizedRow[normalizedKey] !== undefined) return normalizedRow[normalizedKey];
  }
  return '';
};

const extractSessionNumber = (row: any): number => {
    const val = getSafeValue(row, KEY_ALIASES.session);
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
        const match = val.match(/\d+/);
        return match ? parseInt(match[0], 10) : 0;
    }
    return 0;
};

const InputSection: React.FC<InputSectionProps> = ({ state, onChange, isGenerating }) => {
  const [activeTab, setActiveTab] = React.useState<'curriculum' | 'class' | 'design' | 'context'>('curriculum');
  const [syllabusData, setSyllabusData] = useState<any[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  
  // Activity Selection State
  const [selectedActivityCategory, setSelectedActivityCategory] = useState<string>("");
  const [selectedActivityItem, setSelectedActivityItem] = useState<string>("");
  const [isAutoSelecting, setIsAutoSelecting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentRef = useRef<HTMLInputElement>(null);

  const updateCurriculum = (field: string, value: any) => {
    onChange({ ...state, curriculum: { ...state.curriculum, [field]: value } });
  };
  const updateClass = (field: string, value: any) => {
    onChange({ ...state, classProfile: { ...state.classProfile, [field]: value } });
  };
  const updateDesign = (field: string, value: any) => {
    onChange({ ...state, instructionalDesign: { ...state.instructionalDesign, [field]: value } });
  };
  const updateContext = (field: string, value: any) => {
    onChange({ ...state, previousContext: { ...state.previousContext, [field]: value } });
  };

  const handleAddActivity = () => {
      if (selectedActivityItem && !state.instructionalDesign.sessionActivity.includes(selectedActivityItem)) {
          const newActivities = [...state.instructionalDesign.sessionActivity, selectedActivityItem];
          updateDesign('sessionActivity', newActivities);
          setSelectedActivityItem(""); // Reset item selection but keep category for rapid adding
      }
  };

  const toggleQuickActivity = (activity: string) => {
    const current = state.instructionalDesign.sessionActivity;
    let updated;
    if (current.includes(activity)) {
      updated = current.filter(a => a !== activity);
    } else {
      updated = [...current, activity];
    }
    updateDesign('sessionActivity', updated);
  };

  const removeActivity = (activity: string) => {
      const newActivities = state.instructionalDesign.sessionActivity.filter(a => a !== activity);
      updateDesign('sessionActivity', newActivities);
  };
  
  const handleAutoSelect = async () => {
      setIsAutoSelecting(true);
      try {
          const suggestions = await suggestActivities(state);
          const uniqueSuggestions = suggestions.filter(s => !state.instructionalDesign.sessionActivity.includes(s));
          const updated = [...state.instructionalDesign.sessionActivity, ...uniqueSuggestions];
          updateDesign('sessionActivity', updated);
      } catch (error) {
          console.error("Auto select failed", error);
      } finally {
          setIsAutoSelecting(false);
      }
  };

  // Syllabus Upload Logic
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = (window as any).XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = (window as any).XLSX.utils.sheet_to_json(ws);
      setSyllabusData(data);
      
      updateCurriculum('totalLectures', data.length);
      
      if (state.curriculum.lectureNumber > 0 && state.curriculum.lectureNumber <= data.length) {
         applySyllabusData(state.curriculum.lectureNumber, data);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleRemoveFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSyllabusData([]);
    setFileName(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  // Virus Scan Simulation
  useEffect(() => {
    const scanningItems = state.curriculum.attachments?.filter(a => a.status === 'scanning');
    if (scanningItems && scanningItems.length > 0) {
        // Simulate a virus scan delay (2 seconds)
        const timer = setTimeout(() => {
            const nextAttachments = state.curriculum.attachments.map(a => 
                a.status === 'scanning' ? { ...a, status: 'clean' as const } : a
            );
            updateCurriculum('attachments', nextAttachments);
        }, 2000);
        return () => clearTimeout(timer);
    }
  }, [state.curriculum.attachments]);

  // Attachment Logic
  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newAttachments: Attachment[] = [];
      const currentAttachments = state.curriculum.attachments || [];
      
      for (let i = 0; i < e.target.files.length; i++) {
        const file = e.target.files[i];
        
        // Skip duplicate names
        if (currentAttachments.some(a => a.name === file.name)) continue;

        try {
          const result = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const base64 = (reader.result as string).split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          
          newAttachments.push({
            id: Math.random().toString(36).substring(7),
            name: file.name,
            mimeType: file.type || 'application/octet-stream',
            data: result,
            status: 'scanning' // Initial status
          });
        } catch (err) {
          console.error("Failed to read file", file.name, err);
        }
      }
      
      updateCurriculum('attachments', [...currentAttachments, ...newAttachments]);
      if (attachmentRef.current) attachmentRef.current.value = '';
    }
  };

  const removeAttachment = (id: string) => {
    const updated = state.curriculum.attachments.filter(a => a.id !== id);
    updateCurriculum('attachments', updated);
  };

  const applySyllabusData = (lectureNum: number, data: any[] = syllabusData) => {
    if (!data || data.length === 0) return;
    if (!lectureNum) return;

    const totalLectures = data.length;
    const currentRow = data.find(r => extractSessionNumber(r) === lectureNum);

    if (currentRow) {
      const moduleVal = getSafeValue(currentRow, KEY_ALIASES.module);
      const chapterVal = getSafeValue(currentRow, KEY_ALIASES.chapter);
      const topicVal = getSafeValue(currentRow, KEY_ALIASES.topic);
      const objectivesVal = getSafeValue(currentRow, KEY_ALIASES.objectives);
      const prereqsVal = getSafeValue(currentRow, KEY_ALIASES.prereqs);

      onChange({
        ...state,
        curriculum: {
          ...state.curriculum,
          lectureNumber: lectureNum,
          totalLectures: totalLectures,
          module: moduleVal || state.curriculum.module,
          chapter: chapterVal || state.curriculum.chapter,
          topic: topicVal, 
          objectives: objectivesVal,
        },
        previousContext: {
          ...state.previousContext,
          prevObjectives: lectureNum > 1 
            ? getSafeValue(data.find(r => extractSessionNumber(r) === lectureNum - 1), KEY_ALIASES.objectives) 
            : "Initial Lecture - No previous context",
          unfinishedConcepts: prereqsVal || "None specified"
        }
      });
    }
  };

  const uniqueModules = useMemo(() => {
    if (!syllabusData.length) return [];
    const modules = new Set<string>();
    syllabusData.forEach(row => {
        const val = getSafeValue(row, KEY_ALIASES.module);
        if (val) modules.add(String(val).trim());
    });
    return Array.from(modules).sort();
  }, [syllabusData]);

  const uniqueChapters = useMemo(() => {
    if (!syllabusData.length) return [];
    const chapters = new Set<string>();
    const currentModule = state.curriculum.module;
    
    syllabusData.forEach(row => {
        const rowModule = getSafeValue(row, KEY_ALIASES.module);
        if (currentModule && String(rowModule).trim() !== currentModule) return;
        
        const val = getSafeValue(row, KEY_ALIASES.chapter);
        if (val) chapters.add(String(val).trim());
    });
    return Array.from(chapters).sort();
  }, [syllabusData, state.curriculum.module]);

  const sessions = useMemo(() => {
    if (!syllabusData.length) return [];
    
    let filtered = syllabusData;

    if (state.curriculum.module) {
        filtered = filtered.filter(row => String(getSafeValue(row, KEY_ALIASES.module)).trim() === state.curriculum.module);
    }

    if (state.curriculum.chapter) {
        filtered = filtered.filter(row => String(getSafeValue(row, KEY_ALIASES.chapter)).trim() === state.curriculum.chapter);
    }

    const uniqueSessions = new Map<number, { sn: number, topic: string }>();
    
    filtered.forEach(row => {
        const sn = extractSessionNumber(row);
        if (sn > 0 && !uniqueSessions.has(sn)) {
            const topic = getSafeValue(row, KEY_ALIASES.topic);
            uniqueSessions.set(sn, { sn, topic: String(topic) });
        }
    });

    return Array.from(uniqueSessions.values()).sort((a,b) => a.sn - b.sn);
  }, [syllabusData, state.curriculum.module, state.curriculum.chapter]);

  const handleModuleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    onChange({
        ...state,
        curriculum: {
            ...state.curriculum,
            module: value,
            chapter: '',
            lectureNumber: 0,
            topic: '',
            objectives: ''
        }
    });
  };

  const handleChapterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    onChange({
        ...state,
        curriculum: {
            ...state.curriculum,
            chapter: value,
            lectureNumber: 0,
            topic: '',
            objectives: ''
        }
    });
  };

  const handleSessionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = parseInt(e.target.value);
    applySyllabusData(val, syllabusData);
  };

  const TabButton = ({ id, label, icon: Icon }: { id: typeof activeTab, label: string, icon: any }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-1 text-[10px] sm:text-xs font-bold rounded-xl transition-all w-full h-full ${
        activeTab === id
          ? 'neu-pressed text-indigo-600 shadow-inner'
          : 'text-slate-400 hover:text-indigo-500 hover:bg-slate-100/50'
      }`}
    >
      <Icon size={16} className="shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );

  return (
    <div className="neu-flat p-4">
      {/* Tab Navigation */}
      <div className="grid grid-cols-4 gap-3 mb-6 bg-slate-100/50 p-2 rounded-2xl">
        <TabButton id="curriculum" label="Curriculum" icon={BookOpen} />
        <TabButton id="class" label="Class" icon={Users} />
        <TabButton id="design" label="Design" icon={LayoutTemplate} />
        <TabButton id="context" label="Context" icon={History} />
      </div>

      <div className="min-h-[500px] animate-fadeIn">
        {activeTab === 'curriculum' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Syllabus Upload */}
            <div className="md:col-span-2">
               <input 
                 type="file" 
                 accept=".xlsx, .xls" 
                 ref={fileInputRef} 
                 className="hidden" 
                 onChange={handleFileUpload} 
               />
               <button 
                 onClick={() => !fileName && fileInputRef.current?.click()}
                 className={`w-full py-4 px-6 rounded-2xl flex items-center justify-between font-bold transition-all border border-dashed group ${
                    fileName 
                      ? 'bg-emerald-50 text-emerald-600 border-emerald-200 cursor-default shadow-sm' 
                      : 'neu-pressed text-slate-500 hover:text-indigo-500 border-slate-300 hover:border-indigo-300'
                 }`}
               >
                 {fileName ? (
                   <>
                     <div className="flex items-center gap-3">
                         <div className="bg-emerald-100 p-2 rounded-full"><Check size={16} /></div>
                         <div className="text-left">
                            <span className="block text-xs uppercase tracking-wider opacity-70">File Loaded</span>
                            <span className="truncate block max-w-[200px]">{fileName}</span>
                         </div>
                     </div>
                     <div 
                        onClick={handleRemoveFile}
                        className="p-2 rounded-xl hover:bg-emerald-100 cursor-pointer text-emerald-700 transition-colors"
                        title="Remove file"
                     >
                         <X size={20} />
                     </div>
                   </>
                 ) : (
                   <div className="flex items-center justify-center gap-3 w-full">
                     <div className="bg-slate-200 group-hover:bg-indigo-100 p-2 rounded-full transition-colors"><Upload size={18} /></div>
                     <span>Upload Syllabus (Excel)</span>
                   </div>
                 )}
               </button>
            </div>

            <div className="md:col-span-2 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="input-label">Program</label>
                        <input type="text" value={state.curriculum.program} onChange={(e) => updateCurriculum('program', e.target.value)} className="neu-input" disabled={isGenerating} />
                    </div>
                    <div>
                        <label className="input-label">Course</label>
                        <input type="text" value={state.curriculum.course} onChange={(e) => updateCurriculum('course', e.target.value)} className="neu-input" disabled={isGenerating} />
                    </div>
                </div>
            </div>

            {/* Dropdowns */}
            <div>
              <label className="input-label">Module</label>
              {syllabusData.length > 0 ? (
                <div className="relative">
                    <select 
                        value={state.curriculum.module} 
                        onChange={handleModuleChange}
                        className="neu-input appearance-none text-sm pr-8"
                        disabled={isGenerating}
                    >
                        <option value="">Select Module...</option>
                        {uniqueModules.map((m, i) => <option key={i} value={m}>{m}</option>)}
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                </div>
              ) : (
                <input type="text" value={state.curriculum.module} onChange={(e) => updateCurriculum('module', e.target.value)} className="neu-input" disabled={isGenerating} />
              )}
            </div>

            <div>
              <label className="input-label">Chapter</label>
              {syllabusData.length > 0 ? (
                <div className="relative">
                    <select 
                        value={state.curriculum.chapter} 
                        onChange={handleChapterChange}
                        className="neu-input appearance-none text-sm pr-8"
                        disabled={isGenerating}
                    >
                        <option value="">Select Chapter...</option>
                        {uniqueChapters.map((c, i) => <option key={i} value={c}>{c}</option>)}
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                </div>
              ) : (
                <input type="text" value={state.curriculum.chapter} onChange={(e) => updateCurriculum('chapter', e.target.value)} className="neu-input" disabled={isGenerating} />
              )}
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="input-label">Lecture No.</label>
                {syllabusData.length > 0 ? (
                    <div className="relative">
                        <select
                            value={state.curriculum.lectureNumber || ''}
                            onChange={handleSessionChange}
                            className="neu-input appearance-none pl-3 pr-8 text-sm truncate"
                            disabled={isGenerating}
                        >
                            <option value="" disabled>Select...</option>
                            {sessions.map((s) => (
                                <option key={s.sn} value={s.sn}>
                                    {s.sn}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                    </div>
                ) : (
                    <input type="number" value={state.curriculum.lectureNumber} onChange={(e) => updateCurriculum('lectureNumber', parseInt(e.target.value))} className="neu-input" disabled={isGenerating} />
                )}
              </div>
              
              <div>
                <label className="input-label">Total</label>
                <input 
                    type="number" 
                    value={syllabusData.length > 0 ? syllabusData.length : state.curriculum.totalLectures} 
                    onChange={(e) => updateCurriculum('totalLectures', parseInt(e.target.value))} 
                    className="neu-input" 
                    disabled={isGenerating || syllabusData.length > 0} 
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="input-label">Primary Topic</label>
              <input type="text" value={state.curriculum.topic} onChange={(e) => updateCurriculum('topic', e.target.value)} className="neu-input" disabled={isGenerating} />
            </div>

            <div className="md:col-span-2">
              <label className="input-label">Learning Objectives</label>
              <textarea value={state.curriculum.objectives} onChange={(e) => updateCurriculum('objectives', e.target.value)} className="neu-input min-h-[100px]" disabled={isGenerating} />
            </div>
            
            {/* Bibliography & Attachments Integrated Section */}
            <div className="md:col-span-2">
               <div className="flex items-center justify-between mb-2">
                   <label className="input-label mb-0">Bibliography</label>
                   <button 
                     onClick={() => attachmentRef.current?.click()}
                     disabled={isGenerating}
                     className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors border border-indigo-100"
                   >
                       <Paperclip size={12}/> ATTACH FILE
                   </button>
               </div>
               
               <textarea 
                value={state.curriculum.bibliography} 
                onChange={(e) => updateCurriculum('bibliography', e.target.value)} 
                className="neu-input min-h-[100px]" 
                placeholder="Text citation (e.g. 'Chapter 4, Page 20')"
                disabled={isGenerating} 
              />
              
              <input 
                  type="file" 
                  multiple
                  accept=".txt,.pdf,.doc,.docx"
                  ref={attachmentRef}
                  className="hidden"
                  onChange={handleAttachmentUpload}
              />

              {/* Attachments Tiles - Only visible if attachments exist */}
              {state.curriculum.attachments && state.curriculum.attachments.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 animate-fadeIn">
                      {state.curriculum.attachments.map(att => (
                          <div key={att.id} className="relative p-3 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all group">
                              <div className="flex items-start gap-3">
                                  {/* Icon / Status */}
                                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${att.status === 'scanning' ? 'bg-blue-50' : 'bg-indigo-50'} text-indigo-500`}>
                                      {att.status === 'scanning' ? <Loader2 className="animate-spin" size={18}/> : 
                                       att.status === 'clean' ? <ShieldCheck className="text-emerald-500" size={18}/> : 
                                       <ShieldAlert className="text-red-500" size={18}/>}
                                  </div>
                                  
                                  {/* Info */}
                                  <div className="min-w-0 flex-1">
                                      <p className="truncate text-xs font-bold text-slate-700 mb-0.5" title={att.name}>{att.name}</p>
                                      <span className="text-[10px] text-slate-400 font-mono uppercase">
                                          {att.status === 'scanning' ? 'Scanning...' : (att.mimeType.split('/')[1] || 'FILE')}
                                      </span>
                                  </div>
                              </div>
                              
                              {/* Delete Action (Top Right) */}
                              <button 
                                onClick={() => removeAttachment(att.id)} 
                                className="absolute -top-2 -right-2 bg-white text-slate-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-full shadow-sm border border-slate-100 opacity-0 group-hover:opacity-100 transition-all scale-90 group-hover:scale-100"
                              >
                                  <X size={12} />
                              </button>
                          </div>
                      ))}
                  </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'class' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
             <div className="md:col-span-2">
              <label className="input-label">Median Belt Level</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
                {(Object.keys(BeltLevel) as Array<keyof typeof BeltLevel>).map((level) => (
                  <button
                    key={level}
                    onClick={() => updateClass('medianBelt', level)}
                    disabled={isGenerating}
                    className={`py-3 px-2 rounded-xl text-xs font-bold transition-all transform duration-200 ${
                      state.classProfile.medianBelt === level
                        ? BELT_SELECTION_STYLES[level] + ' scale-105'
                        : 'neu-flat text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="input-label">Class Size</label>
              <input type="number" value={state.classProfile.classSize} onChange={(e) => updateClass('classSize', parseInt(e.target.value))} className="neu-input" disabled={isGenerating} />
            </div>
            <div>
              <label className="input-label">Language Proficiency</label>
              <input type="text" value={state.classProfile.languageProficiency} onChange={(e) => updateClass('languageProficiency', e.target.value)} className="neu-input" disabled={isGenerating} />
            </div>
            <div className="md:col-span-2">
              <label className="input-label">Prerequisite History</label>
              <input type="text" value={state.classProfile.prerequisitePerformance} onChange={(e) => updateClass('prerequisitePerformance', e.target.value)} className="neu-input" disabled={isGenerating} />
            </div>
            <div className="md:col-span-2">
              <label className="input-label">Classroom Setup</label>
              <input type="text" value={state.classProfile.setup} onChange={(e) => updateClass('setup', e.target.value)} className="neu-input" disabled={isGenerating} />
            </div>
          </div>
        )}

        {activeTab === 'design' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
             <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-2">
                  <label className="input-label mb-0 flex items-center gap-2">
                    <Activity size={16} /> Session Activities
                  </label>
                  <button
                      onClick={handleAutoSelect}
                      disabled={isAutoSelecting || isGenerating}
                      className="text-[10px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 border border-indigo-200"
                  >
                      {isAutoSelecting ? <Loader2 className="animate-spin" size={12}/> : <Sparkles size={12}/>}
                      AUTO SELECT
                  </button>
              </div>

              {/* Quick Select Pills */}
              <div className="mb-6 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-2 mb-3">
                    <Zap size={14} className="text-amber-500" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quick Select</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_ACTIVITIES.map(act => (
                       <button
                         key={act}
                         onClick={() => toggleQuickActivity(act)}
                         disabled={isGenerating}
                         className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                            state.instructionalDesign.sessionActivity.includes(act)
                            ? 'neu-pressed text-indigo-600 border-indigo-100 bg-white'
                            : 'neu-flat text-slate-500 hover:text-indigo-500 border-transparent hover:border-slate-200'
                         }`}
                       >
                         {act}
                       </button>
                    ))}
                  </div>
                  <div className="mt-3 text-center">
                    <span className="text-[10px] text-slate-300 font-medium uppercase tracking-widest">- OR -</span>
                  </div>
              </div>
              
              {/* Category Selector */}
              <div className="mb-3 relative">
                  <select 
                    value={selectedActivityCategory} 
                    onChange={(e) => { setSelectedActivityCategory(e.target.value); setSelectedActivityItem(""); }}
                    className="neu-input text-sm appearance-none pr-8 font-bold text-slate-600"
                    disabled={isGenerating}
                  >
                      <option value="">Browse by Category...</option>
                      {Object.keys(ACTIVITY_CATEGORIES).map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                      ))}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
              </div>

              {/* Activity Selector & Add Button */}
              {selectedActivityCategory && (
                   <div className="flex gap-2 mb-4 animate-fadeIn">
                       <div className="relative flex-1">
                           <select 
                            value={selectedActivityItem}
                            onChange={(e) => setSelectedActivityItem(e.target.value)}
                            className="neu-input text-sm appearance-none pr-8"
                            disabled={isGenerating}
                           >
                               <option value="">Select Activity...</option>
                               {ACTIVITY_CATEGORIES[selectedActivityCategory].map(act => (
                                   <option key={act} value={act}>{act}</option>
                               ))}
                           </select>
                           <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                       </div>
                       <button 
                        onClick={handleAddActivity}
                        disabled={!selectedActivityItem || isGenerating}
                        className="neu-btn px-4 bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                       >
                           <Plus size={20} />
                       </button>
                   </div>
              )}

              {/* Selected Activity Pills */}
              <div className="min-h-[50px] p-3 rounded-2xl bg-slate-50 border border-slate-100 flex flex-wrap gap-2">
                {state.instructionalDesign.sessionActivity.length > 0 ? (
                    state.instructionalDesign.sessionActivity.map((activity, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-indigo-600 border border-indigo-100 shadow-sm animate-fadeIn"
                      >
                        {activity}
                        <button 
                            onClick={() => removeActivity(activity)}
                            className="text-indigo-300 hover:text-red-500 transition-colors"
                        >
                            <X size={14} />
                        </button>
                      </span>
                    ))
                ) : (
                    <span className="text-xs text-slate-400 italic py-2 px-1">No specific activities selected. System will select based on best practices.</span>
                )}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="input-label">Allowed Teaching Methods</label>
              <input 
                type="text" 
                placeholder="Comma separated"
                value={state.instructionalDesign.allowedMethods.join(', ')} 
                onChange={(e) => updateDesign('allowedMethods', e.target.value.split(',').map(s => s.trim()))} 
                className="neu-input" 
                disabled={isGenerating}
              />
            </div>
             <div className="md:col-span-2">
              <label className="input-label">Preferred Methods</label>
              <input 
                type="text" 
                value={state.instructionalDesign.preferredMethods} 
                onChange={(e) => updateDesign('preferredMethods', e.target.value)} 
                className="neu-input" 
                disabled={isGenerating}
              />
            </div>
             <div>
              <label className="input-label">Teaching Style</label>
              <div className="relative">
                <select 
                    value={state.instructionalDesign.teachingStyle} 
                    onChange={(e) => updateDesign('teachingStyle', e.target.value)} 
                    className="neu-input appearance-none"
                    disabled={isGenerating}
                >
                    <option value="Structured">Structured</option>
                    <option value="Adaptive">Adaptive</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Storytelling">Storytelling</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
              </div>
            </div>
             <div>
              <label className="input-label">Duration (Minutes)</label>
              <div className="relative">
                <Clock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                <input 
                  type="number" 
                  value={state.durationMinutes} 
                  onChange={(e) => onChange({...state, durationMinutes: parseInt(e.target.value)})} 
                  className="neu-input pl-12" 
                  disabled={isGenerating}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'context' && (
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
            <div className="md:col-span-2">
              <label className="input-label">Previous Learning Objectives (From Syllabus Row N-1)</label>
              <input type="text" value={state.previousContext.prevObjectives} onChange={(e) => updateContext('prevObjectives', e.target.value)} className="neu-input" disabled={isGenerating} />
            </div>
            <div className="md:col-span-2">
              <label className="input-label">Unfinished Concepts / Prereqs (From Syllabus 'Pre-requisites')</label>
              <input type="text" value={state.previousContext.unfinishedConcepts} onChange={(e) => updateContext('unfinishedConcepts', e.target.value)} className="neu-input" disabled={isGenerating} />
            </div>
             <div className="md:col-span-2">
              <label className="input-label">Known Misconceptions</label>
              <input type="text" value={state.previousContext.misconceptions} onChange={(e) => updateContext('misconceptions', e.target.value)} className="neu-input" disabled={isGenerating} />
            </div>
           </div>
        )}
      </div>
      <style>{`
        .input-label {
          @apply block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 pl-1;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.4s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default InputSection;