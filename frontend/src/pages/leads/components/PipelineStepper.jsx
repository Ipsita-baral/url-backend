import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react';

const PipelineStepper = ({ 
  lead, 
  id, 
  canManagePipeline, 
  setShowNotInterestedModal, 
  pipelineStages, 
  currentStageIndex 
}) => {
  if (!lead) return null;

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 shadow-xl shadow-slate-200/50 border border-slate-100 border-t-8 border-t-[#143E78]">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8 sm:mb-10">
        <div className="flex items-center gap-4">
          <Link to="/leads" className="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl transition-all border border-slate-100 shadow-sm">
            <ArrowLeft className="w-5 h-5 text-[#143E78]" />
          </Link>
          <div>
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">Stage Discovery: {lead.patientName}</h1>
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mt-0.5">Pipeline Identity: {lead.leadId || id.slice(-8).toUpperCase()}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {canManagePipeline && lead.status !== 'not_interested' && (
            <button 
              onClick={() => setShowNotInterestedModal(true)} 
              className="hidden sm:flex px-4 py-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border border-red-100 rounded-full items-center gap-2 transition-all font-black shadow-sm group"
            >
              <XCircle className="w-4 h-4 group-hover:scale-110 transition-transform" />
              <span className="text-[9px] uppercase tracking-[0.2em] pt-0.5">Close Lead</span>
            </button>
          )}
          <div className={`hidden sm:flex px-3 sm:px-5 py-2 ${lead.status === 'not_interested' ? 'bg-red-50 border-red-100' : 'bg-indigo-50 border-indigo-100'} border rounded-full items-center gap-3`}>
            <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${lead.status === 'not_interested' ? 'text-red-600' : 'text-indigo-600'}`}>
              {lead.status === 'not_interested' ? 'DEAL CLOSED / ARCHIVED' : lead.status?.replace(/_/g, ' ')}
            </span>
            <div className={`w-2 h-2 rounded-full ${lead.status === 'not_interested' ? 'bg-red-500' : 'bg-indigo-500 animate-pulse'}`}></div>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="relative min-w-[700px] px-2">
          <div className={`absolute top-[30px] left-12 right-12 h-1 ${lead.status === 'not_interested' ? 'bg-red-100' : 'bg-slate-100'} rounded-full`}>
            <div className={`absolute top-0 left-0 h-1 ${lead.status === 'not_interested' ? 'bg-red-600' : 'bg-indigo-600'} rounded-full transition-all duration-1000`} style={{ width: `${lead.status === 'not_interested' ? 100 : Math.max(0, (currentStageIndex / (pipelineStages.length - 1)) * 100)}%` }}></div>
          </div>

          <div className="flex justify-between relative">
            {pipelineStages.map((stage, idx) => {
              const isPassed = lead.status === 'not_interested' ? false : idx < currentStageIndex;
              const isCurrent = lead.status === 'not_interested' ? false : idx === currentStageIndex;
              const isClosed = lead.status === 'not_interested';
              return (
                <div key={stage.key} className="flex flex-col items-center group cursor-pointer">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border-4 transition-all duration-500 z-10 ${isClosed ? 'bg-red-50 border-red-200 text-red-300' : isPassed ? 'bg-[#143E78] border-[#143E78] text-white' : isCurrent ? 'bg-white border-[#143E78] text-[#143E78] scale-125 shadow-xl ring-4 ring-blue-50' : 'bg-white border-slate-100 text-slate-200'}`}>
                    {isClosed ? <XCircle className="w-4 h-4" /> : isPassed ? <CheckCircle className="w-4 h-4" /> : <span className="text-[8px] font-black">{idx + 1}</span>}
                  </div>
                  <span className={`text-[8px] font-black uppercase tracking-tight mt-3 text-center w-12 transition-all ${isClosed ? 'text-red-300' : isCurrent ? 'text-indigo-600 scale-110' : 'text-slate-400 opacity-40'}`}>
                    {stage.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PipelineStepper;
