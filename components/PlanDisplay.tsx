
import React, { useState, useEffect } from 'react';
import { GeneratedPlan, SophosState, QCAnalysis, MediaResource } from '../types';
import { improveLessonSection, generateQCAnalysis, generateAssetContent } from '../services/geminiService';
import { Clock, CheckCircle2, AlertTriangle, Book, Target, BrainCircuit, Users, FileCheck, Printer, FileText, Image as ImageIcon, Box, MonitorPlay, Speaker, Sparkles, Send, Loader2, Gauge, ThumbsUp, Activity, Lightbulb, FileCode, FileQuestion, Monitor, Beaker, HelpCircle, CheckSquare, Square, RefreshCw, Edit2, Check, X, Download, Save } from 'lucide-react';

// Declare JSZip from global scope (CDN)
declare var JSZip: any;

interface PlanDisplayProps {
  plan: GeneratedPlan;
  originalState: SophosState;
  onPlanUpdate?: (newPlan: GeneratedPlan) => void;
  onSave?: () => void;
  isSaved?: boolean;
}

const StageIcon = ({ stage }: { stage: string }) => {
  switch (stage) {
    case 'Bridge-In': return <BrainCircuit className="text-pink-500" size={24} />;
    case 'Objectives': return <Target className="text-blue-500" size={24} />;
    case 'Pre-Assessment': return <AlertTriangle className="text-yellow-500" size={24} />;
    case 'Participatory Learning': return <Users className="text-emerald-500" size={24} />;
    case 'Post-Assessment': return <FileCheck className="text-indigo-500" size={24} />;
    case 'Summary': return <Book className="text-purple-500" size={24} />;
    default: return <Clock className="text-slate-400" size={24} />;
  }
};

const ResourceIcon = ({ category }: { category: string }) => {
  const cat = category.toLowerCase();
  
  if (cat === 'code') return <FileCode size={18} className="text-emerald-500" />;
  if (cat === 'presentation') return <Monitor size={18} className="text-orange-500" />;
  if (cat === 'assessment') return <FileQuestion size={18} className="text-indigo-500" />;
  if (cat === 'item') return <Box size={18} className="text-amber-600" />;
  if (cat === 'equipment') return <Beaker size={18} className="text-purple-500" />;
  
  if (cat.includes('image')) return <ImageIcon size={18} className="text-blue-500" />;
  if (cat.includes('video')) return <MonitorPlay size={18} className="text-red-500" />;
  if (cat.includes('audio')) return <Speaker size={18} className="text-purple-500" />;
  
  // Fallback / Other
  if (cat === 'other') return <HelpCircle size={18} className="text-slate-400" />;
  
  // Legacy Fallbacks
  if (cat.includes('object') || cat.includes('material')) return <Box size={18} className="text-amber-500" />;
  return <BookOpenIcon size={18} className="text-slate-400" />;
};

const PlanDisplay: React.FC<PlanDisplayProps> = ({ plan, originalState, onPlanUpdate, onSave, isSaved }) => {
  const [improvingSectionIndex, setImprovingSectionIndex] = useState<number | null>(null);
  const [improvePrompt, setImprovePrompt] = useState("");
  const [isImproving, setIsImproving] = useState(false);
  
  // QC State
  const [qcAnalysis, setQcAnalysis] = useState<QCAnalysis | null>(null);
  const [isScanningQC, setIsScanningQC] = useState(false);
  const [hasUnscannedChanges, setHasUnscannedChanges] = useState(true);
  
  // QC Application State
  const [selectedSuggestions, setSelectedSuggestions] = useState<Set<string>>(new Set());
  const [isApplyingChanges, setIsApplyingChanges] = useState(false);

  // Asset State
  const [editingAssetIndex, setEditingAssetIndex] = useState<number | null>(null);
  const [editingDescription, setEditingDescription] = useState("");
  const [selectedAssets, setSelectedAssets] = useState<Set<number>>(new Set());
  const [showGenerationConfirm, setShowGenerationConfirm] = useState(false);
  const [isGeneratingAssets, setIsGeneratingAssets] = useState(false);

  // Construct the locked format string directly from inputs
  const formattedContext = `${originalState.curriculum.program} / ${originalState.curriculum.course} / ${originalState.curriculum.module} / ${originalState.curriculum.chapter} / Lecture ${originalState.curriculum.lectureNumber}`;

  // Track plan changes to enable re-scan
  useEffect(() => {
    setHasUnscannedChanges(true);
  }, [plan]);

  // Automatic First QC Scan
  useEffect(() => {
      if (!qcAnalysis && !isScanningQC) {
          handleRunQC();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadDoc = () => {
    const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>${plan.metadata.lectureTitle}</title>
    <style>
      body { font-family: 'Arial', sans-serif; line-height: 1.6; }
      h1 { font-size: 24px; color: #1a202c; }
      h2 { font-size: 20px; color: #2d3748; margin-top: 20px; }
      h3 { font-size: 16px; color: #4a5568; background-color: #f7fafc; padding: 5px; }
      p { font-size: 12px; margin-bottom: 10px; }
      strong { color: #2b6cb0; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      th, td { border: 1px solid #cbd5e0; padding: 8px; text-align: left; font-size: 12px; }
      th { background-color: #edf2f7; }
    </style>
    </head><body>`;
    const footer = "</body></html>";
    
    let content = `<h1>${plan.metadata.lectureTitle}</h1>`;
    content += `<p><strong>Context:</strong> ${formattedContext}</p>`;
    content += `<p><strong>Duration:</strong> ${plan.metadata.duration} | <strong>Belt:</strong> ${plan.metadata.medianBelt} | <strong>Coverage:</strong> ${plan.metadata.coveragePercentage}</p>`;
    content += `<hr/>`;
    
    content += `<h2>Instructional Execution Plan (BOPPPS)</h2>`;
    plan.boppps.forEach(bucket => {
        content += `<h3>${bucket.stage}: ${bucket.purpose} (${bucket.timeAllocation})</h3>`;
        content += `<p><strong>Structured Plan:</strong><br/>${bucket.structuredPlan}</p>`;
        if(bucket.adaptiveRules) content += `<p style="color:#d97706"><em><strong>Adaptive Logic:</strong> ${bucket.adaptiveRules}</em></p>`;
        content += `<p><strong>Teacher Actions:</strong> ${bucket.teacherActions}</p>`;
        content += `<p><strong>Student Actions:</strong> ${bucket.studentActions}</p>`;
        content += `<br/>`;
    });

    content += `<h2>Curriculum & Assessment</h2>`;
    content += `<p><strong>Covered Topics:</strong> ${plan.curriculumMap.covered.join(', ')}</p>`;
    content += `<p><strong>Post-Assessment Strategy:</strong> ${plan.postAssessment.questionTypes} (${plan.postAssessment.difficulty})</p>`;

    if (plan.mediaAndResources && plan.mediaAndResources.length > 0) {
      content += `<h2>Assets</h2>`;
      content += `<table><thead><tr><th>Label</th><th>Category</th><th>Description / Prompt</th></tr></thead><tbody>`;
      plan.mediaAndResources.forEach(item => {
        content += `<tr><td><strong>${item.label}</strong></td><td>${item.category}</td><td>${item.description}</td></tr>`;
      });
      content += `</tbody></table>`;
    }

    const sourceHTML = header + content + footer;
    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = `${plan.metadata.lectureTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.doc`;
    fileDownload.click();
    document.body.removeChild(fileDownload);
  };

  const mergeAndCleanPlan = (newBoppps: typeof plan.boppps, newMediaItems: typeof plan.mediaAndResources) => {
        // Merge New Media
        const currentMedia = plan.mediaAndResources || [];
        const combinedMedia = [...currentMedia, ...newMediaItems];
        
        // Cleanup: Scan ALL text to see which media labels are actually still in use
        const fullPlanText = newBoppps.map(b => 
            b.structuredPlan + " " + b.teacherActions + " " + b.studentActions
        ).join(" ");
        
        // Filter media: Keep only if the label (e.g. "Fig.1.1") appears in the text
        const finalMediaMap = new Map<string, MediaResource>();
        combinedMedia.forEach(m => {
            if (fullPlanText.includes(`[${m.label}]`)) {
                finalMediaMap.set(m.label, m);
            }
        });
        return Array.from(finalMediaMap.values());
  };

  const handleImproveSection = async (index: number) => {
    if (!improvePrompt.trim()) return;
    setIsImproving(true);
    
    try {
        const bucket = plan.boppps[index];
        const result = await improveLessonSection(plan.metadata, bucket, improvePrompt);
        
        const newBoppps = [...plan.boppps];
        newBoppps[index] = result.bucket;
        
        const finalMedia = mergeAndCleanPlan(newBoppps, result.newMedia || []);

        const newPlan = { 
            ...plan, 
            boppps: newBoppps,
            mediaAndResources: finalMedia
        };
        
        if (onPlanUpdate) onPlanUpdate(newPlan);
        
        setImprovePrompt("");
        setImprovingSectionIndex(null);
    } catch (error: any) {
        alert("Failed to improve section. Please try again.");
        console.error(error);
    } finally {
        setIsImproving(false);
    }
  };

  const handleRunQC = async () => {
      setIsScanningQC(true);
      try {
          const analysis = await generateQCAnalysis(plan);
          setQcAnalysis(analysis);
          setHasUnscannedChanges(false);
          setSelectedSuggestions(new Set()); // Reset selections on new scan
      } catch (e: any) {
          console.error(e);
          // Silent fail for auto-run, or alert
      } finally {
          setIsScanningQC(false);
      }
  };

  const toggleSuggestion = (stage: string) => {
      const next = new Set(selectedSuggestions);
      if (next.has(stage)) next.delete(stage);
      else next.add(stage);
      setSelectedSuggestions(next);
  };

  const handleApplySuggestions = async () => {
    if (!qcAnalysis || !qcAnalysis.sectionSuggestions || selectedSuggestions.size === 0) return;
    setIsApplyingChanges(true);

    try {
        const stagesToImprove = Array.from(selectedSuggestions);
        const improvementPromises = stagesToImprove.map((stage: string) => {
            const bucket = plan.boppps.find(b => b.stage === stage);
            const suggestion = qcAnalysis.sectionSuggestions[stage];
            if (!bucket || !suggestion) return null;
            return improveLessonSection(plan.metadata, bucket, suggestion).then(res => ({ stage, res }));
        });

        const results = await Promise.all(improvementPromises);
        
        const newBoppps = [...plan.boppps];
        let newMediaItems: any[] = [];

        results.forEach(item => {
            if (!item) return;
            const idx = newBoppps.findIndex(b => b.stage === item.stage);
            if (idx !== -1) {
                newBoppps[idx] = item.res.bucket;
            }
            if (item.res.newMedia) {
                newMediaItems = [...newMediaItems, ...item.res.newMedia];
            }
        });

        const finalMedia = mergeAndCleanPlan(newBoppps, newMediaItems);

        const newPlan = { 
            ...plan, 
            boppps: newBoppps,
            mediaAndResources: finalMedia
        };
        
        if (onPlanUpdate) onPlanUpdate(newPlan);
        
        // Reset QC since we changed the plan
        setQcAnalysis(null);
        setSelectedSuggestions(new Set());

    } catch (error: any) {
        alert("Failed to apply changes. Please try again.");
        console.error(error);
    } finally {
        setIsApplyingChanges(false);
    }
  };

  // --- Asset Management Functions ---

  const startEditingAsset = (index: number, currentDesc: string) => {
      setEditingAssetIndex(index);
      setEditingDescription(currentDesc);
  };

  const saveAssetDescription = (index: number) => {
      if (!plan.mediaAndResources) return;
      const updatedAssets = [...plan.mediaAndResources];
      updatedAssets[index] = { ...updatedAssets[index], description: editingDescription };
      
      const newPlan = { ...plan, mediaAndResources: updatedAssets };
      if (onPlanUpdate) onPlanUpdate(newPlan);
      setEditingAssetIndex(null);
  };

  const toggleAssetSelection = (index: number) => {
      const next = new Set(selectedAssets);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      setSelectedAssets(next);
  };

  const handleGenerateAssets = async () => {
      setShowGenerationConfirm(false);
      setIsGeneratingAssets(true);
      
      try {
          const zip = new JSZip();
          const assetsToGenerate = Array.from(selectedAssets).map((idx: number) => plan.mediaAndResources[idx]);
          const folderName = `assets-${plan.metadata.lectureTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}`;
          const rootFolder = zip.folder(folderName);
          
          for (const asset of assetsToGenerate) {
              try {
                  const result = await generateAssetContent(asset, plan.metadata.context);
                  const safeLabel = asset.label.replace(/[^a-z0-9]/gi, '_');
                  let extension = 'txt';
                  
                  if (result.type === 'image') extension = 'png';
                  else if (asset.category.toLowerCase() === 'code') extension = 'js'; // Default, but code might be anything
                  else if (asset.category.toLowerCase() === 'presentation') extension = 'md';

                  rootFolder.file(`${safeLabel}.${extension}`, result.data);
              } catch (e: any) {
                  console.error(`Failed to generate asset ${asset.label}`, e);
                  rootFolder.file(`ERROR_${asset.label}.txt`, `Failed to generate: ${e}`);
              }
          }

          const content = await zip.generateAsync({ type: "blob" });
          const url = window.URL.createObjectURL(content);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${folderName}.zip`;
          a.click();
          window.URL.revokeObjectURL(url);
          
      } catch (e: any) {
          alert("Failed to generate asset bundle.");
          console.error(e);
      } finally {
          setIsGeneratingAssets(false);
      }
  };

  return (
    <div className="space-y-12 animate-slideUp">
      
      {/* Action Bar */}
      <div className="flex justify-end gap-3 no-print">
        {onSave && (
            <button 
              onClick={onSave}
              disabled={isSaved}
              className={`neu-btn text-xs px-4 border ${isSaved ? 'text-emerald-600 border-emerald-200 bg-emerald-50' : 'hover:border-indigo-300'}`}
            >
              {isSaved ? <Check size={16} className="mr-2"/> : <Save size={16} className="mr-2"/>}
              {isSaved ? 'Saved to Profile' : 'Save Plan'}
            </button>
        )}
        <button 
          onClick={handlePrint}
          className="neu-btn text-xs px-4"
        >
          <Printer size={16} className="mr-2"/> Print
        </button>
        <button 
          onClick={handleDownloadDoc}
          className="neu-btn text-xs px-4"
        >
          <FileText size={16} className="mr-2"/> Export .doc
        </button>
      </div>

      {/* Header Metadata */}
      <div className="neu-flat p-8 break-inside-avoid">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-slate-200 pb-6 mb-6">
          <div>
            <h2 className="text-3xl font-bold text-slate-700 tracking-tight">{plan.metadata.lectureTitle}</h2>
            <p className="text-sm text-indigo-500 font-mono mt-1 font-bold">{formattedContext}</p>
          </div>
          <div className="flex items-center space-x-4 text-xs font-bold">
             <div className="px-4 py-2 neu-pressed text-slate-500">
               {plan.metadata.duration}
             </div>
             <div className="px-4 py-2 neu-pressed text-indigo-500">
               Belt: {plan.metadata.medianBelt}
             </div>
             <div className="px-4 py-2 neu-pressed text-emerald-500">
               Cov: {plan.metadata.coveragePercentage}
             </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
           <div className="neu-pressed p-6 rounded-2xl">
              <h4 className="font-bold text-emerald-600 mb-3 flex items-center gap-2 text-xs uppercase tracking-wider"><CheckCircle2 size={16}/> Covered Topics</h4>
              <ul className="list-disc list-inside text-slate-600 space-y-1">
                {plan.curriculumMap.covered.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
           </div>
           {plan.curriculumMap.deferred.length > 0 && (
             <div className="neu-pressed p-6 rounded-2xl">
                <h4 className="font-bold text-amber-600 mb-3 flex items-center gap-2 text-xs uppercase tracking-wider"><Clock size={16}/> Deferred</h4>
                <ul className="list-disc list-inside text-slate-600 space-y-1">
                  {plan.curriculumMap.deferred.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
             </div>
           )}
           <div className="neu-pressed p-6 rounded-2xl">
              <h4 className="font-bold text-blue-600 mb-3 flex items-center gap-2 text-xs uppercase tracking-wider"><BookOpenIcon size={16}/> References</h4>
              <ul className="text-slate-600 space-y-2">
                {plan.bibliographyMap.map((b, i) => (
                  <li key={i} className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 pb-2 border-b border-slate-200/50 last:border-0 last:pb-0">
                    <span className="font-medium">{b.topic}</span>
                    <span className="text-slate-500 text-xs font-mono bg-slate-200/50 px-2 py-1 rounded">{b.reference}</span>
                  </li>
                ))}
              </ul>
           </div>
        </div>
      </div>

      {/* BOPPPS Sections - Full Width Stack */}
      <div className="space-y-8">
        {plan.boppps.map((bucket, index) => (
          <div key={index} className="neu-flat p-8 w-full break-inside-avoid transition-all hover:translate-y-[-4px] duration-300 relative group">
            
            {/* Header */}
            <div className="flex flex-col md:flex-row gap-6 items-start md:items-center border-b border-slate-200 pb-6 mb-6">
              
              {/* Icon Container */}
              <div className="neu-icon-btn w-16 h-16 shrink-0 bg-slate-50 border-4 border-[#eff2f9]">
                <StageIcon stage={bucket.stage} />
              </div>
              
              {/* Title & Purpose */}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                   <span className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-md text-[10px] font-bold tracking-widest uppercase border border-indigo-100">
                     Step 0{index + 1}
                   </span>
                   <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                     {bucket.stage}
                   </span>
                   {/* QC Indicator */}
                   {qcAnalysis && qcAnalysis.sectionSuggestions && qcAnalysis.sectionSuggestions[bucket.stage] && (
                       <span className="flex items-center gap-1 text-[10px] bg-red-100 text-red-600 px-2 py-1 rounded-full font-bold border border-red-200">
                           <Lightbulb size={12}/> QC Suggestion
                       </span>
                   )}
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-700 leading-tight">
                  {bucket.purpose}
                </h3>
              </div>

              {/* Time Allocation */}
              <div className="px-5 py-3 neu-pressed rounded-xl text-slate-600 font-mono font-bold text-sm whitespace-nowrap flex items-center gap-2">
                <Clock size={16} className="text-slate-400"/>
                {bucket.timeAllocation}
              </div>
            </div>
            
            {/* Content Body */}
            <div className="space-y-6">
               
               {/* Main Plan */}
               <div className="prose prose-slate max-w-none">
                 <p className="text-xs font-bold text-slate-400 uppercase mb-2 flex items-center gap-2">
                    <LayoutTemplateIcon size={14}/> Structured Plan
                 </p>
                 <div 
                    className="text-base text-slate-600 leading-relaxed bg-white/40 p-6 rounded-2xl border border-white/50"
                    dangerouslySetInnerHTML={{
                      __html: bucket.structuredPlan.replace(/\[((?:Fig|Item|Code)\.[^\]]+)\]/g, '<span class="inline-flex items-center gap-1 text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-100 text-xs mx-1"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>$1</span>')
                    }}
                 />
               </div>

               {/* Adaptive Logic */}
               {bucket.adaptiveRules && (
                  <div className="neu-pressed bg-amber-50/50 p-5 rounded-xl border border-amber-100/50">
                    <p className="text-xs font-bold text-amber-600 uppercase mb-2 flex items-center gap-2">
                      <BrainCircuit size={16}/> Adaptive Logic
                    </p>
                    <p className="text-sm text-amber-900 leading-relaxed font-medium">{bucket.adaptiveRules}</p>
                  </div>
               )}

               {/* Actions Grid */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                    <span className="block font-bold text-slate-400 mb-2 uppercase text-[10px] tracking-wider flex items-center gap-2">
                       <Users size={14}/> Teacher Actions
                    </span>
                    <div className="text-slate-700 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: bucket.teacherActions }} />
                  </div>
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                    <span className="block font-bold text-slate-400 mb-2 uppercase text-[10px] tracking-wider flex items-center gap-2">
                       <Users size={14}/> Student Actions
                    </span>
                    <div className="text-slate-700 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: bucket.studentActions }} />
                  </div>
               </div>
            </div>

            {/* Improve Section Interface */}
            {/* Hide improve controls if onSave is not present (implies read-only viewer mode) */}
            {onSave && (
                <div className="mt-8 pt-6 border-t border-slate-200 no-print">
                     {/* QC Suggestion Display inside Improve Block */}
                     {improvingSectionIndex === index && qcAnalysis && qcAnalysis.sectionSuggestions && qcAnalysis.sectionSuggestions[bucket.stage] && (
                         <div className="mb-4 bg-red-50 border border-red-100 rounded-xl p-4 flex items-start gap-3">
                             <Lightbulb className="text-red-500 shrink-0 mt-0.5" size={18} />
                             <div>
                                 <span className="block text-xs font-bold text-red-600 uppercase mb-1">Quality Control Suggestion</span>
                                 <p className="text-sm text-red-800">{qcAnalysis.sectionSuggestions[bucket.stage]}</p>
                                 <button 
                                    onClick={() => setImprovePrompt(qcAnalysis.sectionSuggestions[bucket.stage])}
                                    className="text-xs text-red-600 underline mt-2 font-medium"
                                 >
                                     Use this suggestion
                                 </button>
                             </div>
                         </div>
                     )}

                     {improvingSectionIndex === index ? (
                         <div className="animate-fadeIn space-y-4">
                             <div className="flex items-center gap-2 text-indigo-600 font-bold text-sm mb-2">
                                 <Sparkles size={16} /> 
                                 Improve {bucket.stage}
                             </div>
                             <div className="flex flex-col sm:flex-row gap-3">
                                 <input 
                                     type="text" 
                                     value={improvePrompt}
                                     onChange={(e) => setImprovePrompt(e.target.value)}
                                     placeholder={`How should I improve the ${bucket.stage} section? (e.g., 'Make it more interactive', 'Use a video example')`}
                                     className="neu-input flex-1 text-sm"
                                     autoFocus
                                 />
                                 <div className="flex gap-2">
                                    <button 
                                        onClick={() => handleImproveSection(index)}
                                        disabled={isImproving || !improvePrompt.trim()}
                                        className="neu-btn-primary px-6 h-12 rounded-xl flex items-center gap-2 text-sm whitespace-nowrap"
                                    >
                                        {isImproving ? <Loader2 className="animate-spin" size={16}/> : <Send size={16} />}
                                        {isImproving ? 'Generating...' : 'Submit'}
                                    </button>
                                    <button 
                                        onClick={() => {
                                            setImprovingSectionIndex(null);
                                            setImprovePrompt("");
                                        }}
                                        className="neu-btn px-4 h-12 rounded-xl text-slate-400 hover:text-red-500"
                                    >
                                        Cancel
                                    </button>
                                 </div>
                             </div>
                         </div>
                     ) : (
                        <button 
                            onClick={() => setImprovingSectionIndex(index)}
                            className="neu-btn text-xs text-indigo-600 flex items-center gap-2 w-full justify-center md:w-auto"
                        >
                            <Sparkles size={14} /> Improve with Gemini
                        </button>
                     )}
                </div>
            )}

          </div>
        ))}
      </div>

       {/* Assets Section */}
       {plan.mediaAndResources && plan.mediaAndResources.length > 0 && (
         <div className="neu-flat p-8 break-inside-avoid">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-slate-700 font-bold text-lg flex items-center gap-3">
                  <Box size={20} className="text-blue-500" /> Assets
                </h3>
                {selectedAssets.size > 0 && (
                    <button 
                        onClick={() => setShowGenerationConfirm(true)}
                        disabled={isGeneratingAssets}
                        className="neu-btn-primary px-4 py-2 text-xs rounded-xl flex items-center gap-2 animate-fadeIn"
                    >
                        {isGeneratingAssets ? <Loader2 className="animate-spin" size={14}/> : <Download size={14} />}
                        {isGeneratingAssets ? 'Generating Bundle...' : 'Generate & Download'}
                    </button>
                )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plan.mediaAndResources.map((item, idx) => {
                  const isSelected = selectedAssets.has(idx);
                  const isEditing = editingAssetIndex === idx;

                  return (
                    <div 
                        key={idx} 
                        onClick={() => !isEditing && toggleAssetSelection(idx)}
                        className={`p-4 rounded-2xl flex items-start gap-3 transition-all cursor-pointer border-2 ${
                            isSelected 
                             ? 'bg-indigo-50 border-indigo-300 shadow-md' 
                             : 'neu-pressed bg-slate-50/50 border-transparent hover:border-slate-200'
                        }`}
                    >
                       <div className="shrink-0 pt-1">
                           {isSelected 
                            ? <CheckSquare size={20} className="text-indigo-600"/> 
                            : <Square size={20} className="text-slate-300"/> 
                           }
                       </div>

                       <div className="flex-1">
                         <div className="flex items-center justify-between gap-2 mb-2">
                             <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider bg-slate-200 px-2 rounded-md">{item.label}</span>
                                <span className="text-[10px] font-bold text-indigo-500 uppercase flex items-center gap-1">
                                    <ResourceIcon category={item.category} /> {item.category}
                                </span>
                             </div>
                             
                             {/* Only allow editing if saving is enabled (not readonly viewer) */}
                             {onSave && (
                                 <button 
                                    onClick={(e) => { e.stopPropagation(); startEditingAsset(idx, item.description); }}
                                    className="text-slate-400 hover:text-indigo-600 p-1 rounded-md hover:bg-white"
                                 >
                                     <Edit2 size={14} />
                                 </button>
                             )}
                         </div>
                         
                         {isEditing ? (
                             <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                                 <textarea 
                                    value={editingDescription}
                                    onChange={(e) => setEditingDescription(e.target.value)}
                                    className="neu-input text-xs w-full min-h-[80px] mb-2"
                                 />
                                 <div className="flex justify-end gap-2">
                                     <button onClick={() => setEditingAssetIndex(null)} className="p-1 text-slate-400 hover:text-red-500"><X size={16}/></button>
                                     <button onClick={() => saveAssetDescription(idx)} className="p-1 text-emerald-500 hover:text-emerald-700"><Check size={16}/></button>
                                 </div>
                             </div>
                         ) : (
                             <p className="text-slate-600 text-xs leading-relaxed">{item.description}</p>
                         )}
                       </div>
                    </div>
                  );
              })}
            </div>
         </div>
       )}

       {/* Generation Confirmation Modal */}
       {showGenerationConfirm && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
               <div className="neu-flat bg-white p-8 max-w-md w-full animate-fadeIn">
                   <div className="text-center mb-6">
                       <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-500 mx-auto flex items-center justify-center mb-4">
                           <AlertTriangle size={32} />
                       </div>
                       <h3 className="text-xl font-bold text-slate-700">Confirm Asset Generation</h3>
                       <p className="text-slate-500 text-sm mt-2">
                           You are about to generate <strong>{selectedAssets.size} assets</strong> using Generative AI. 
                           This process may consume significant tokens.
                       </p>
                       <div className="mt-4 p-4 bg-slate-50 rounded-xl text-left border border-slate-100">
                           <p className="text-xs font-bold text-slate-400 uppercase mb-2">Please verify descriptions:</p>
                           <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside max-h-32 overflow-y-auto">
                               {Array.from(selectedAssets).map((idx: number) => (
                                   <li key={idx} className="truncate">{plan.mediaAndResources[idx].description}</li>
                               ))}
                           </ul>
                       </div>
                   </div>
                   <div className="flex gap-3">
                       <button 
                        onClick={() => setShowGenerationConfirm(false)}
                        className="flex-1 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-colors"
                       >
                           Cancel
                       </button>
                       <button 
                        onClick={handleGenerateAssets}
                        className="flex-1 py-3 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                       >
                           Generate & Download
                       </button>
                   </div>
               </div>
           </div>
       )}
       
       {/* Quality Control Layer - Hide in View Only Mode */}
       {onSave && (
           <div className="neu-flat p-8 break-inside-avoid border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/30">
              <div className="flex items-center justify-between mb-6">
                  <h3 className="text-slate-700 font-bold text-lg flex items-center gap-3">
                    <Gauge size={20} className="text-emerald-500" /> Quality Control Scan
                  </h3>
                  
                  <div className="flex gap-2">
                      {/* Apply Selected Improvements Button */}
                      {selectedSuggestions.size > 0 && (
                          <button 
                            onClick={handleApplySuggestions}
                            disabled={isApplyingChanges}
                            className="neu-btn-primary px-6 py-2 text-xs rounded-xl flex items-center gap-2 animate-fadeIn"
                          >
                             {isApplyingChanges ? <Loader2 className="animate-spin" size={14}/> : <Sparkles size={14} />}
                             {isApplyingChanges ? 'Applying...' : `Apply ${selectedSuggestions.size} Changes`}
                          </button>
                      )}

                      {/* Scan / Re-scan Button */}
                      <button 
                        onClick={handleRunQC}
                        disabled={isScanningQC || (!!qcAnalysis && !hasUnscannedChanges)}
                        className={`px-6 py-2 text-xs rounded-xl flex items-center gap-2 transition-all ${
                             isScanningQC || (!!qcAnalysis && !hasUnscannedChanges)
                             ? 'neu-flat text-slate-400 cursor-not-allowed'
                             : 'neu-btn text-indigo-600'
                        }`}
                      >
                         {isScanningQC ? <Loader2 className="animate-spin" size={14}/> : (qcAnalysis ? <RefreshCw size={14} /> : <Activity size={14} />)}
                         {isScanningQC ? 'Analyzing...' : (qcAnalysis ? 'Re-scan Plan' : 'Run Analysis')}
                      </button>
                  </div>
              </div>
              
              {qcAnalysis ? (
                 <div className="animate-fadeIn space-y-6">
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                         <QCCard 
                            title="Session Flow" 
                            rating={qcAnalysis.sessionFlow.rating} 
                            comment={qcAnalysis.sessionFlow.comment}
                            icon={Activity}
                         />
                         <QCCard 
                            title="Interactivity" 
                            rating={qcAnalysis.interactivity.rating} 
                            comment={qcAnalysis.interactivity.comment}
                            icon={Users}
                         />
                         <QCCard 
                            title="Ease of Demo" 
                            rating={qcAnalysis.easeOfDemonstration.rating} 
                            comment={qcAnalysis.easeOfDemonstration.comment}
                            icon={ThumbsUp}
                         />
                     </div>
                     
                     {qcAnalysis && qcAnalysis.sectionSuggestions && Object.keys(qcAnalysis.sectionSuggestions).length > 0 && (
                         <div className="bg-white/60 p-6 rounded-2xl border border-white/50">
                             <h4 className="font-bold text-slate-600 mb-4 text-xs uppercase tracking-wider flex items-center gap-2">
                                 <Lightbulb size={16} className="text-amber-500"/> Suggested Improvements
                             </h4>
                             <div className="space-y-3">
                                 {Object.entries(qcAnalysis.sectionSuggestions).map(([stage, suggestion]) => (
                                     <div 
                                        key={stage} 
                                        onClick={() => toggleSuggestion(stage)}
                                        className={`flex items-start gap-4 p-4 rounded-xl transition-all cursor-pointer border ${
                                            selectedSuggestions.has(stage) 
                                            ? 'bg-indigo-50 border-indigo-200' 
                                            : 'hover:bg-white border-transparent'
                                        }`}
                                    >
                                        <div className={`mt-0.5 transition-colors ${selectedSuggestions.has(stage) ? 'text-indigo-600' : 'text-slate-300'}`}>
                                            {selectedSuggestions.has(stage) ? <CheckSquare size={20} /> : <Square size={20} />}
                                        </div>
                                        <div className="flex-1">
                                            <span className="text-xs font-bold text-indigo-600 block mb-1">{stage}</span>
                                            <p className="text-sm text-slate-600 leading-relaxed">{suggestion}</p>
                                        </div>
                                    </div>
                                 ))}
                             </div>
                         </div>
                     )}
                 </div>
              ) : (
                  <div className="text-center py-8 text-slate-400 text-sm">
                      {isScanningQC ? (
                          <div className="flex flex-col items-center gap-2">
                              <Loader2 className="animate-spin text-indigo-400" size={24}/>
                              <p>Running initial pedagogical quality analysis...</p>
                          </div>
                      ) : (
                          <p>Run a pedagogical quality scan to evaluate flow, engagement, and feasibility.</p>
                      )}
                  </div>
              )}
           </div>
       )}

       {/* Footer / Post Assessment Summary */}
       <div className="neu-flat p-8 break-inside-avoid">
          <h3 className="text-slate-700 font-bold text-lg mb-6 flex items-center gap-3">
            <Target size={20} className="text-indigo-500" /> Exit Ticket Strategy
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="neu-pressed p-5 rounded-2xl">
              <span className="block text-[10px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Assessment Type</span>
              <p className="text-slate-700 font-semibold text-sm">{plan.postAssessment.questionTypes}</p>
            </div>
            <div className="neu-pressed p-5 rounded-2xl">
              <span className="block text-[10px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Difficulty Level</span>
              <p className="text-slate-700 font-semibold text-sm">{plan.postAssessment.difficulty}</p>
            </div>
             <div className="neu-pressed p-5 rounded-2xl">
              <span className="block text-[10px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Mapped Objective</span>
              <p className="text-slate-700 font-semibold text-sm">{plan.postAssessment.mappedObjective}</p>
            </div>
          </div>
       </div>

       <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(40px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slideUp {
          animation: slideUp 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
        }
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        .animate-fadeIn {
            animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

const QCCard = ({ title, rating, comment, icon: Icon }: { title: string, rating: number, comment: string, icon: any }) => {
    // Color coding based on rating
    let colorClass = "text-emerald-500";
    let bgClass = "bg-emerald-50";
    if (rating < 5) { colorClass = "text-red-500"; bgClass = "bg-red-50"; }
    else if (rating < 8) { colorClass = "text-amber-500"; bgClass = "bg-amber-50"; }

    return (
        <div className="neu-pressed p-5 rounded-2xl relative overflow-hidden">
            <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                    <div className={`p-2 rounded-lg ${bgClass} ${colorClass}`}>
                        <Icon size={16} />
                    </div>
                    <span className="font-bold text-slate-600 text-sm">{title}</span>
                </div>
                <div className={`text-2xl font-black ${colorClass}`}>
                    {rating}<span className="text-xs text-slate-300 font-normal">/10</span>
                </div>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed font-medium">
                {comment}
            </p>
        </div>
    );
};

const BookOpenIcon = ({className, size}: {className?: string, size?: number}) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size || 24} height={size || 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
);

const LayoutTemplateIcon = ({className, size}: {className?: string, size?: number}) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size || 24} height={size || 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><line x1="3" x2="21" y1="9" y2="9"/><line x1="9" x2="9" y1="9" y2="21"/></svg>
);

export default PlanDisplay;
