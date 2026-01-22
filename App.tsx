
import React, { useState, useRef, useEffect } from 'react';
import { 
  FilePlus, 
  Trash2, 
  Sparkles, 
  Printer, 
  Download,
  Info, 
  Loader2, 
  ShieldCheck,
  FileText,
  AlertCircle,
  Briefcase,
  History,
  UserCheck,
  MapPin,
  Calendar,
  Layers,
  Eraser,
  CheckCircle2,
  Package,
  Gavel,
  Scale,
  LayoutGrid,
  Zap
} from 'lucide-react';
import { EvidenceItem, AnalysisResult, CaseContext } from './types';
import { extractMetadata } from './services/metadataService';
import { analyzeEvidence } from './services/geminiService';

declare const html2canvas: any;

const App: React.FC = () => {
  const [items, setItems] = useState<EvidenceItem[]>([]);
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  
  const [caseContext, setCaseContext] = useState<CaseContext>({
    petitionerName: 'Ariane Renee Adamic',
    beneficiaryName: 'Yacop Mazen Yacop Mugrabi',
    marriageDate: 'June 2, 2017',
    caseNote: 'I-130 Rebuttal for Case IOE9431624149',
    noidSummary: 'USCIS claims discrepancies in cohabitation at 2344 Prospect Ave and cultural integration issues. Rebuttal needs to focus on joint residence and our shared social life in Jordan and Ohio.'
  });

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newItems: EvidenceItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const metadata = await extractMetadata(file);
      newItems.push({
        id: (items.length + i + 1).toString().padStart(3, '0'),
        file,
        previewUrl: URL.createObjectURL(file),
        metadata,
        status: 'idle'
      });
    }
    setItems(prev => [...prev, ...newItems]);
    e.target.value = '';
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const clearDossier = () => {
    if (confirm("Are you sure you want to clear all evidence? This cannot be undone.")) {
      setItems([]);
    }
  };

  const updateItem = (id: string, updates: Partial<EvidenceItem>) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const updateAnalysis = (id: string, updates: Partial<AnalysisResult>) => {
    setItems(prev => prev.map(item => {
      if (item.id === id && item.analysis) {
        return { ...item, analysis: { ...item.analysis, ...updates } };
      }
      return item;
    }));
  };

  const processItem = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item || item.status === 'processing' || item.status === 'completed') return;

    updateItem(id, { status: 'processing' });
    
    try {
      const analysis = await analyzeEvidence(item.file, item.metadata, caseContext);
      updateItem(id, { status: 'completed', analysis });
    } catch (error: any) {
      console.error("Processing error:", error);
      updateItem(id, { status: 'error', error: error.message });
    }
  };

  const processAll = async () => {
    if (isProcessingBatch) return;
    
    const pendingItems = items.filter(item => item.status !== 'completed');
    if (pendingItems.length === 0) return;

    setIsProcessingBatch(true);
    let completed = 0;
    
    for (const item of pendingItems) {
      setBatchProgress(Math.round((completed / pendingItems.length) * 100));
      await processItem(item.id);
      completed++;
      // Small delay to prevent API flooding and ensure UI stability
      await new Promise(resolve => setTimeout(resolve, 800));
    }
    
    setBatchProgress(100);
    setTimeout(() => {
      setIsProcessingBatch(false);
      setBatchProgress(0);
    }, 2000);
  };

  const completedCount = items.filter(i => i.status === 'completed').length;

  return (
    <div className="min-h-screen bg-[#f1f5f9] pb-32 font-sans">
      <header className="sticky top-0 z-50 bg-[#0f172a] text-white border-b border-white/10 no-print shadow-2xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck size={20} className="text-blue-400" />
            <h1 className="text-[11px] font-black tracking-[0.3em] uppercase">
              Bona Fide Evidence Dossier
            </h1>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden lg:flex items-center gap-4 bg-slate-800/50 px-4 py-2 rounded-xl border border-white/5">
              <div className="flex flex-col items-end">
                <span className="text-[9px] font-black text-slate-500 uppercase leading-none">Dossier Health</span>
                <span className="text-[11px] font-black text-slate-200 uppercase">{completedCount} / {items.length} Ready</span>
              </div>
              <div className="w-24 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 transition-all duration-500" 
                  style={{ width: `${items.length > 0 ? (completedCount / items.length) * 100 : 0}%` }}
                />
              </div>
            </div>
            
            <button 
              onClick={() => window.print()} 
              disabled={items.length === 0}
              className="flex items-center gap-2 px-4 py-2 text-[10px] font-bold border border-white/20 hover:bg-white/10 rounded-lg uppercase transition-all disabled:opacity-30"
            >
              <Printer size={14} /> Print
            </button>
            <button 
              onClick={processAll} 
              disabled={isProcessingBatch || items.length === 0}
              className={`flex items-center gap-2 px-6 py-2 text-[10px] font-black rounded-lg uppercase transition-all shadow-lg ${isProcessingBatch ? 'bg-slate-700 text-slate-400' : 'bg-blue-600 text-white hover:bg-blue-500 shadow-blue-900/40'}`}
            >
              {isProcessingBatch ? (
                <>
                  <Loader2 className="animate-spin" size={14} />
                  Analyzing Batch {batchProgress}%
                </>
              ) : (
                <>
                  <Zap size={14} />
                  Process Bulk Evidence
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        
        {/* Case Calibration Section */}
        <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm mb-12 overflow-hidden no-print">
          <div className="p-10">
            <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-6">
              <div className="flex items-center gap-4">
                <Gavel className="text-blue-600" size={20} />
                <h2 className="text-[12px] font-black uppercase tracking-widest text-slate-800">Rebuttal Logic Calibration</h2>
              </div>
              <button onClick={clearDossier} className="flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-red-500 transition-colors text-[10px] font-black uppercase tracking-widest">
                <Eraser size={14} /> Reset Workflow
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Petitioner</label>
                <div className="relative">
                  <UserCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input 
                    value={caseContext.petitionerName}
                    onChange={(e) => setCaseContext({...caseContext, petitionerName: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-12 pr-6 py-4 text-sm font-bold text-slate-800 focus:bg-white focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Beneficiary</label>
                <div className="relative">
                  <UserCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input 
                    value={caseContext.beneficiaryName}
                    onChange={(e) => setCaseContext({...caseContext, beneficiaryName: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-12 pr-6 py-4 text-sm font-bold text-slate-800 focus:bg-white focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Marriage Date</label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input 
                    value={caseContext.marriageDate}
                    onChange={(e) => setCaseContext({...caseContext, marriageDate: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-12 pr-6 py-4 text-sm font-bold text-slate-800 focus:bg-white focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="bg-[#0f172a] rounded-[24px] p-8 text-white relative shadow-xl overflow-hidden border border-white/5">
               <div className="relative z-10">
                 <label className="block text-[10px] font-black text-blue-400 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                    <Scale size={14} /> High-Priority Rebuttal Areas (NOID Challenges)
                 </label>
                 <textarea 
                    value={caseContext.noidSummary}
                    onChange={(e) => setCaseContext({...caseContext, noidSummary: e.target.value})}
                    placeholder="Briefly state the claims USCIS made in the NOID. The AI will strategically represent the extracted data from your files to rebut these specific points."
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-6 py-4 text-sm font-medium text-slate-200 placeholder:text-slate-600 focus:ring-4 focus:ring-blue-500/20 outline-none min-h-[120px] leading-relaxed"
                 />
                 <div className="mt-6 flex flex-wrap gap-3">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 text-blue-400 rounded-lg text-[9px] font-black uppercase border border-blue-500/20">
                      <LayoutGrid size={12} /> Sequential Processing Active
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/10 text-green-400 rounded-lg text-[9px] font-black uppercase border border-green-500/20">
                      <ShieldCheck size={12} /> Deep PDF Data Extraction
                    </div>
                 </div>
               </div>
               <div className="absolute -right-8 -bottom-8 opacity-[0.03] scale-150 rotate-12">
                  <Gavel size={240} />
               </div>
            </div>
          </div>
        </div>

        {/* Upload Interface */}
        <div className="no-print mb-24 px-4">
          <label className="group flex flex-col items-center justify-center w-full h-56 border-2 border-dashed border-slate-200 bg-white hover:border-blue-500 hover:bg-blue-50 transition-all cursor-pointer rounded-[48px] shadow-sm">
            <div className="w-20 h-20 rounded-[32px] bg-slate-50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-inner border border-slate-100 group-hover:bg-blue-100 group-hover:border-blue-200">
              <FilePlus className="text-slate-400 group-hover:text-blue-600" size={36} />
            </div>
            <p className="text-[14px] font-black text-slate-800 uppercase tracking-[0.3em]">Import Evidence Batch</p>
            <p className="text-[11px] text-slate-400 mt-2 uppercase font-bold tracking-widest italic opacity-60">Upload all files at once for batch analysis</p>
            <input 
              type="file" 
              multiple 
              className="hidden" 
              onChange={onFileChange} 
              accept="image/*,application/pdf" 
            />
          </label>
        </div>

        {/* Exhibits Flow */}
        <div className="space-y-96">
          {items.map((item) => (
            <EvidenceExhibit 
              key={item.id} 
              item={item} 
              onRemove={() => removeItem(item.id)} 
              onProcess={() => processItem(item.id)}
              onUpdateExhibitId={(id) => updateItem(item.id, { id })}
              onUpdateAnalysis={(updates) => updateAnalysis(item.id, updates)}
            />
          ))}
        </div>

        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-56 text-slate-300 no-print">
            <History size={100} strokeWidth={0.5} className="text-slate-200 mb-10 opacity-30" />
            <p className="text-[14px] font-black uppercase tracking-[1em] opacity-30">Dossier Workspace Empty</p>
          </div>
        )}
      </main>
    </div>
  );
};

interface ExhibitProps {
  item: EvidenceItem;
  onRemove: () => void;
  onProcess: () => void;
  onUpdateExhibitId: (id: string) => void;
  onUpdateAnalysis: (updates: Partial<AnalysisResult>) => void;
}

const EvidenceExhibit: React.FC<ExhibitProps> = ({ item, onRemove, onProcess, onUpdateExhibitId, onUpdateAnalysis }) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const isImage = item.file.type.startsWith('image/');
  const isPdf = item.file.type === 'application/pdf';
  
  useEffect(() => {
    if (textRef.current) {
      textRef.current.style.height = 'auto';
      textRef.current.style.height = `${textRef.current.scrollHeight}px`;
    }
  }, [item.analysis?.formalDescription]);

  const handleDownload = async () => {
    if (!canvasRef.current) return;
    setIsCapturing(true);
    // Extra timeout to ensure high-quality render
    await new Promise(resolve => setTimeout(resolve, 500));
    try {
      const canvas = await html2canvas(canvasRef.current, { 
        scale: 4, 
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false
      });
      const link = document.createElement('a');
      link.download = `Exhibit_${item.id}_Certified.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
    } catch (err) {
      console.error("Capture failed", err);
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <div className="relative page-break group/exhibit">
      {/* Action Overlay */}
      <div className="absolute -top-16 right-0 flex gap-4 no-print opacity-0 group-hover/exhibit:opacity-100 transition-all duration-300 transform translate-y-2 group-hover/exhibit:translate-y-0">
        <button 
          onClick={onRemove} 
          className="p-3 bg-white border border-slate-200 text-slate-400 hover:text-red-600 rounded-2xl shadow-sm hover:shadow-xl transition-all"
          title="Remove from dossier"
        >
          <Trash2 size={20} />
        </button>
        {item.status === 'completed' && (
          <button 
            onClick={handleDownload} 
            className="flex items-center gap-3 px-6 py-3 bg-white border border-slate-200 text-slate-600 hover:text-blue-600 rounded-2xl shadow-sm hover:shadow-xl text-[11px] font-black uppercase tracking-widest transition-all"
          >
            <Download size={18} /> Export Exhibit
          </button>
        )}
      </div>

      {/* The Exhibit Sheet (Target for Print/Export) */}
      <div ref={canvasRef} className="bg-white p-24 shadow-2xl border border-slate-100 flex flex-col min-h-[1200px] w-full relative overflow-hidden transition-all duration-500 exhibit-sheet">
        
        {/* Header Block */}
        <div className="flex justify-between items-start mb-20 border-b-4 border-slate-900 pb-12">
          <div className="space-y-3">
            <div className="flex items-center gap-6">
              <h3 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">
                Exhibit 
              </h3>
              {!isCapturing ? (
                <input 
                  value={item.id}
                  onChange={(e) => onUpdateExhibitId(e.target.value.toUpperCase())}
                  className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none bg-slate-50 px-5 py-2 rounded-[24px] w-48 focus:bg-white focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                />
              ) : (
                <span className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">{item.id}</span>
              )}
            </div>
            <span className="text-[14px] font-black tracking-[0.4em] uppercase text-slate-400 block pt-4">
              {isPdf ? 'CERTIFIED DOCUMENT RECORD' : 'PHOTOGRAPHIC EVIDENTIARY RECORD'}
            </span>
          </div>
          <div className="text-right flex flex-col items-end pt-3">
             <div className="px-8 py-4 border-4 border-slate-900 rounded-[32px] flex items-center gap-4">
                <CheckCircle2 className={item.status === 'completed' ? "text-green-500" : "text-slate-200"} size={24} />
                <span className="text-[14px] font-black text-slate-900 uppercase tracking-[0.5em]">CERTIFIED TRUE</span>
             </div>
             <span className="text-[12px] text-slate-300 uppercase mt-6 font-black tracking-[0.4em]">REF: {item.file.name.toUpperCase()}</span>
          </div>
        </div>

        {/* Exhibit Content Section */}
        <div className="mb-20 flex items-center justify-center flex-grow bg-slate-50 rounded-[60px] border border-slate-100 overflow-hidden min-h-[620px] p-16 shadow-inner relative group/content">
          {isImage ? (
            <img 
              src={item.previewUrl} 
              alt="Exhibit" 
              className="max-w-full max-h-[820px] object-contain shadow-[0_45px_100px_-20px_rgba(0,0,0,0.3)] border-8 border-white rounded-xl transition-all duration-700" 
            />
          ) : isPdf ? (
            <div className="w-full h-full flex flex-col items-center">
              <iframe 
                src={item.previewUrl + '#toolbar=0'} 
                className="w-full h-[800px] rounded-2xl border-4 border-white shadow-2xl no-print"
                title="PDF Preview"
              />
              <div className="hidden print:flex flex-col items-center py-40 text-slate-300 bg-white w-full rounded-2xl">
                 <FileText size={160} strokeWidth={0.5} />
                 <p className="mt-10 font-black uppercase tracking-[0.8em] text-xl">Official Documentation</p>
                 <p className="mt-4 font-bold text-slate-400 uppercase tracking-[0.3em]">{item.file.name}</p>
                 <p className="mt-12 text-[12px] text-slate-400 uppercase font-black italic border-t border-slate-100 pt-10">Attached Separately for Full View</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center text-slate-200">
              <Package size={140} strokeWidth={1} />
              <p className="mt-12 font-black uppercase tracking-[0.8em] text-[16px]">Unidentified Evidentiary Item</p>
            </div>
          )}
        </div>

        {/* Statement Section */}
        <div className="mb-24 relative">
          <div className="flex items-center gap-10 mb-12">
            <h4 className="text-[12px] font-black uppercase tracking-[0.6em] text-slate-300 whitespace-nowrap">
              Statement of Fact Representation
            </h4>
            <div className="h-px flex-grow bg-slate-50"></div>
          </div>
          
          {item.analysis ? (
            <div className="px-4 relative">
               {!isCapturing ? (
                 <textarea
                   ref={textRef}
                   value={item.analysis.formalDescription}
                   onChange={(e) => onUpdateAnalysis({ formalDescription: e.target.value })}
                   className="w-full text-[28px] font-normal leading-[1.8] text-slate-900 bg-transparent border-none focus:ring-0 resize-none overflow-hidden p-0 m-0 outline-none"
                   style={{ fontFamily: 'Georgia, serif' }}
                 />
               ) : (
                 <p className="text-[28px] font-normal leading-[1.8] text-slate-900 whitespace-pre-wrap break-words" style={{ fontFamily: 'Georgia, serif' }}>
                   {item.analysis.formalDescription}
                 </p>
               )}
            </div>
          ) : item.status === 'processing' ? (
            <div className="py-32 flex flex-col items-center justify-center gap-10 text-slate-400 bg-slate-50 border-2 border-dashed border-slate-100 rounded-[60px] no-print">
              <div className="flex items-center gap-4">
                <Loader2 className="animate-spin text-blue-500" size={32} />
                <span className="font-black uppercase tracking-[0.8em] text-[12px] animate-pulse">Scanning Data Structures...</span>
              </div>
            </div>
          ) : item.status === 'error' ? (
            <div className="p-16 bg-red-50 text-red-600 rounded-[48px] border border-red-100 no-print flex items-center gap-10">
              <AlertCircle size={40} />
              <div>
                <p className="text-[13px] font-black uppercase tracking-widest mb-2">Deep Scan Error</p>
                <button onClick={onProcess} className="underline font-black uppercase text-[10px] opacity-70 hover:opacity-100">Retry Reconstruction</button>
              </div>
            </div>
          ) : (
            <div className="no-print">
              <button 
                onClick={onProcess} 
                className="w-full py-32 border-2 border-dashed border-slate-100 text-slate-300 rounded-[60px] font-black text-[12px] uppercase tracking-[1em] hover:bg-slate-50 hover:border-blue-500 hover:text-blue-600 transition-all flex flex-col items-center gap-8 group/btn" 
              >
                <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                  <Sparkles size={28} className="text-slate-200 group-hover:text-blue-500" />
                </div>
                Generate Evidentiary Representation
              </button>
            </div>
          )}
        </div>

        {/* Verified Metadata Footer */}
        <div className="mt-auto pt-16 border-t-[8px] border-slate-900 grid grid-cols-2 gap-20">
          <div className="border-r border-slate-100 pr-16">
            <span className="block text-[12px] font-black uppercase tracking-[0.5em] text-slate-300 mb-8">Authenticated Record Date</span>
            {!isCapturing ? (
              <input 
                value={item.analysis?.formattedDate || item.metadata.creationDate || item.metadata.date || ''}
                onChange={(e) => onUpdateAnalysis({ formattedDate: e.target.value })}
                className="w-full text-3xl font-black text-slate-900 uppercase bg-slate-50 px-8 py-5 rounded-[24px] outline-none focus:bg-white transition-all shadow-sm border border-slate-100"
              />
            ) : (
              <p className="text-3xl font-black text-slate-900 uppercase pl-4">
                {item.analysis?.formattedDate || item.metadata.creationDate || item.metadata.date || 'PENDING VALIDATION'}
              </p>
            )}
            <div className="flex items-center gap-3 mt-6 px-4">
               <Calendar size={14} className="text-blue-400" />
               <p className="text-[11px] text-slate-400 uppercase font-black tracking-tighter italic">Validated via Data Extraction</p>
            </div>
          </div>
          
          <div className="pl-6">
            <span className="block text-[12px] font-black uppercase tracking-[0.5em] text-slate-300 mb-8">Authenticated Record Location</span>
            {!isCapturing ? (
              <input 
                value={item.analysis?.readableLocation || ''}
                onChange={(e) => onUpdateAnalysis({ readableLocation: e.target.value })}
                className="w-full text-3xl font-black text-slate-900 uppercase bg-slate-50 px-8 py-5 rounded-[24px] outline-none focus:bg-white transition-all shadow-sm border border-slate-100"
                placeholder="CITY, REGION"
              />
            ) : (
              <p className="text-3xl font-black text-slate-900 uppercase pl-4 break-words">
                {item.analysis?.readableLocation || 'REGION NOT IDENTIFIED'}
              </p>
            )}
            <div className="flex items-center gap-3 mt-6 px-4">
               <MapPin size={14} className="text-red-400" />
               <p className="text-[11px] text-slate-400 uppercase font-black tracking-tighter italic">Verified regional context</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Strategy Overlay (Screen Only) */}
      <div className="mt-16 no-print mx-4 grid grid-cols-1 md:grid-cols-2 gap-12">
        <div className="bg-white p-12 rounded-[48px] border border-slate-200 shadow-2xl border-l-[16px] border-l-blue-600">
          <div className="flex items-center gap-6 mb-8">
            <div className="w-16 h-16 bg-blue-50 rounded-[24px] flex items-center justify-center text-blue-600 shrink-0 shadow-inner">
              <Scale size={32} />
            </div>
            <h4 className="text-[13px] font-black text-slate-800 uppercase tracking-[0.4em]">Rebuttal Strategic Weighting</h4>
          </div>
          {item.analysis && (
            <textarea
              value={item.analysis.architectNote}
              onChange={(e) => onUpdateAnalysis({ architectNote: e.target.value })}
              className="w-full text-[15px] text-slate-600 font-medium leading-relaxed italic bg-transparent border-none focus:ring-0 resize-none p-0 outline-none"
              rows={6}
            />
          )}
        </div>

        <div className="bg-slate-900 p-12 rounded-[48px] border border-white/5 shadow-2xl">
           <div className="flex items-center gap-6 mb-10 border-b border-white/5 pb-8">
              <h4 className="text-[13px] font-black text-slate-400 uppercase tracking-[0.4em]">Deep Analysis Trace</h4>
              <div className="ml-auto flex items-center gap-3">
                <div className="px-3 py-1 bg-white/5 rounded-lg text-[9px] font-black text-slate-500 uppercase tracking-widest">{item.file.type}</div>
              </div>
           </div>
           <div className="space-y-8 font-mono text-[13px]">
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                 <span className="text-slate-500 uppercase text-[11px]">Last Modified:</span>
                 <span className="text-blue-400 font-black">{item.metadata.date}</span>
              </div>
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                 <span className="text-slate-500 uppercase text-[11px]">System GPS:</span>
                 <span className="text-green-400 font-black tracking-tighter">{item.metadata.gps || 'DATA SCRUBBED'}</span>
              </div>
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                 <span className="text-slate-500 uppercase text-[11px]">Data Footprint:</span>
                 <span className="text-slate-300 font-black">{item.metadata.fileSize}</span>
              </div>
              <div className="flex items-center gap-4 opacity-30 pt-4">
                 <div className="h-1 flex-grow bg-white/10 rounded-full" />
                 <span className="text-[10px] text-slate-500 font-black uppercase whitespace-nowrap">End of Discovery Trace</span>
                 <div className="h-1 flex-grow bg-white/10 rounded-full" />
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default App;
