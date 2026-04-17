import { X, FileText, Image, Download, RefreshCcw, XCircle, Building2, CheckCircle2 } from 'lucide-react';

export const DocumentPreviewModal = ({ previewFile, setPreviewFile }) => {
  if (!previewFile) return null;

  return (
    <div onClick={() => setPreviewFile(null)} className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl z-[150] flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-4xl rounded-[3rem] overflow-hidden shadow-2xl animate-zoomIn flex flex-col max-h-[90vh]">
        <div className="p-6 border-b flex justify-between items-center bg-white sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-[#143E78]/5 rounded-2xl flex items-center justify-center text-[#143E78]">
              {previewFile.url?.toLowerCase().endsWith('.pdf') ? <FileText className="w-6 h-6" /> : <Image className="w-6 h-6" />}
            </div>
            <div>
              <h3 className="text-lg font-black text-[#143E78] uppercase tracking-tighter">Document Preview</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase mt-0.5 max-w-[300px] truncate">{previewFile.name}</p>
            </div>
          </div>
          <button onClick={() => setPreviewFile(null)} className="p-3 bg-slate-100 hover:bg-red-50 hover:text-red-500 rounded-2xl transition-all group">
            <X className="w-6 h-6 group-hover:rotate-90 transition-transform" />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-4 sm:p-8 bg-slate-50 flex items-center justify-center min-h-[400px]">
          {previewFile.url?.toLowerCase().endsWith('.pdf') ? (
            <iframe src={`${previewFile.url}#toolbar=0`} className="w-full h-full min-h-[500px] sm:min-h-[600px] rounded-2xl border-none" title="PDF Preview" />
          ) : (
            <div className="relative group">
              <img src={previewFile.url} alt="Preview" className="max-w-full h-auto rounded-2xl shadow-2xl border-4 border-white" />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-all rounded-2xl pointer-events-none" />
            </div>
          )}
        </div>
        <div className="p-6 border-t bg-white flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black text-slate-400 uppercase">File Info:</span>
            <span className="text-[10px] font-bold text-[#143E78] bg-blue-50 px-2 py-1 rounded">
              {previewFile.type || (previewFile.url?.endsWith('.pdf') ? 'application/pdf' : 'image/generic')}
            </span>
          </div>
          <button onClick={() => {
            const link = document.createElement('a');
            link.href = previewFile.url;
            link.download = previewFile.name || 'document';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }} className="w-full sm:w-auto px-8 py-3 bg-[#143E78] text-white font-black rounded-2xl shadow-xl shadow-blue-900/20 uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all">
            <Download className="w-4 h-4" /> Download Original File
          </button>
        </div>
      </div>
    </div>
  );
};

export const RevertModal = ({ showRevertModal, setShowRevertModal, handleRevertLead, updating }) => {
  if (!showRevertModal) return null;

  return (
    <div className="fixed inset-0 bg-[#143E78]/40 backdrop-blur-md z-[100] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-slideUp">
        <div className="bg-amber-500 p-8 text-white flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
            <RefreshCcw className="w-8 h-8 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-black uppercase tracking-tighter">Confirm Lead Reversion</h2>
            <p className="text-[10px] font-bold text-amber-100 uppercase tracking-widest mt-1">This will move the lead back to the Follow-up queue</p>
          </div>
        </div>
        <div className="p-8 space-y-6">
          <p className="text-sm font-bold text-slate-500 text-center leading-relaxed">
            Are you sure you want to re-open this deal? Existing readiness data or closure reasons will be archived and the lead will appear in the Pre-Screening dashboard.
          </p>
          <div className="flex flex-col gap-3">
            <button onClick={handleRevertLead} disabled={updating} className="w-full py-5 bg-amber-600 text-white font-black rounded-2xl shadow-lg shadow-amber-200 uppercase text-xs tracking-[0.2em] transition-all hover:scale-[1.02]">
              Yes, Re-open Lead
            </button>
            <button onClick={() => setShowRevertModal(false)} className="w-full py-4 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-slate-600 transition-all">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const NotInterestedModal = ({ showNotInterestedModal, setShowNotInterestedModal, handleMarkNotInterested, notInterestedReason, setNotInterestedReason, updating }) => {
  if (!showNotInterestedModal) return null;

  return (
    <div className="fixed inset-0 bg-red-900/40 backdrop-blur-md z-[110] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-slideUp">
        <div className="bg-red-600 p-8 text-white flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
            <XCircle className="w-8 h-8 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-black uppercase tracking-tighter">Close This Deal</h2>
            <p className="text-[10px] font-bold text-red-100 uppercase tracking-widest mt-1">This will archive the lead and stop all notifications</p>
          </div>
        </div>
        <div className="p-8 space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Reason for Closure</label>
            <select 
              className="w-full p-5 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-red-500/10 text-slate-700"
              value={notInterestedReason}
              onChange={(e) => setNotInterestedReason(e.target.value)}
            >
              <option value="">Select a reason...</option>
              <option value="Not Interested">Not Interested</option>
              <option value="Delaying Surgery">Delaying Surgery</option>
              <option value="Financial Constraints">Financial Constraints</option>
              <option value="Hospital/Doctor Choice">Hospital/Doctor Choice</option>
              <option value="Already Operated">Already Operated</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="flex flex-col gap-3">
            <button 
              onClick={handleMarkNotInterested} 
              disabled={updating || !notInterestedReason} 
              className="w-full py-5 bg-red-600 text-white font-black rounded-2xl shadow-lg shadow-red-200 uppercase text-xs tracking-[0.2em] transition-all hover:scale-[1.02] disabled:opacity-50"
            >
              Confirm Deal Closure
            </button>
            <button 
              onClick={() => {
                setShowNotInterestedModal(false);
                setNotInterestedReason('');
              }} 
              className="w-full py-4 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-slate-600 transition-all"
            >
              Wait, Go Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
