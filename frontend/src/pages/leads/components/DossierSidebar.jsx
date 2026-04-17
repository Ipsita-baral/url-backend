import { Activity, UserPlus, FileText, ExternalLink, Image, LayoutGrid, MessageSquare } from 'lucide-react';

const DossierSidebar = ({
  lead,
  handleFilePreview,
  stakeholderNote,
  setStakeholderNote,
  handleAddNote,
  addingNote
}) => {
  if (!lead) return null;

  return (
    <div className="lg:col-span-1 space-y-6">
      {/* Patient Dossier */}
      <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <h2 className="text-[16px] font-bold text-gray-800 border-b pb-2 mb-4">Patient Dossier</h2>
        <div className="space-y-3">
          <div><p className="text-xs text-gray-500 uppercase font-semibold">Name</p><p className="font-bold text-lg">{lead.patientName}</p></div>
          <div><p className="text-xs text-gray-500 uppercase font-semibold">Phone</p><p className="font-semibold">{lead.patientPhone}</p></div>
          <div><p className="text-xs text-gray-500 uppercase font-semibold">Med. Need</p><p className="font-medium text-blue-700 bg-blue-50 py-1.5 px-3 rounded-md mt-1 inline-block border border-blue-100">{lead.disease || lead.treatmentRequired}</p></div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Patient Compliance Vault</h3>

          {lead.documents && lead.documents.length > 0 ? (
            <div className="space-y-6">
              {[
                { type: 'ayushman_card', label: 'Ayushman Card', color: 'green', icon: <Activity className="w-3.5 h-3.5" /> },
                { type: 'id_proof', label: 'Identity Proof', color: 'blue', icon: <UserPlus className="w-3.5 h-3.5" /> },
                { type: 'medical_report', label: 'Medical Documents', color: 'purple', icon: <FileText className="w-3.5 h-3.5" /> }
              ].map(category => {
                const categoryDocs = lead.documents.filter(d => d.type === category.type);
                if (categoryDocs.length === 0) return null;

                return (
                  <div key={category.type} className="space-y-2.5">
                    <div className={`flex items-center gap-2 text-${category.color}-600`}>
                      {category.icon}
                      <span className="text-[10px] font-black uppercase tracking-widest">{category.label}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {categoryDocs.map((doc, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleFilePreview(doc)}
                          className={`group relative aspect-[4/3] bg-white border border-slate-200 rounded-2xl flex flex-col items-center justify-center p-3 hover:border-${category.color}-500 hover:shadow-lg transition-all overflow-hidden`}
                        >
                          <div className={`absolute top-2 right-2 w-4 h-4 bg-${category.color}-50 text-${category.color}-600 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity`}>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </div>
                          {doc.url?.toLowerCase().endsWith('.pdf') ? (
                            <FileText className="w-6 h-6 text-red-500 mb-1" />
                          ) : (
                            <Image className={`w-6 h-6 text-${category.color}-500 mb-1`} />
                          )}
                          <span className="text-[8px] font-black text-slate-500 truncate w-full text-center px-2">
                            {doc.name || `View File`}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}

              {lead.documents.filter(d => !['ayushman_card', 'id_proof', 'medical_report'].includes(d.type)).length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-slate-400">
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Additional Vault</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {lead.documents.filter(d => !['ayushman_card', 'id_proof', 'medical_report'].includes(d.type)).map((doc, idx) => (
                      <button key={idx} onClick={() => handleFilePreview(doc)} className="aspect-[4/3] bg-slate-50 border border-slate-200 rounded-2xl flex flex-col items-center justify-center p-2 hover:bg-slate-100 transition-all overflow-hidden">
                        {doc.url?.toLowerCase().endsWith('.pdf') ? <FileText className="w-5 h-5 text-red-500" /> : <Image className="text-blue-500 w-5 h-5" />}
                        <span className="text-[8px] font-black text-slate-400 truncate w-full text-center mt-1 px-1">{doc.name || 'Other File'}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
              <LayoutGrid className="w-8 h-8 text-slate-200 mb-2" />
              <p className="text-[10px] uppercase font-black text-slate-300 tracking-[0.2em]">No Documents Found</p>
            </div>
          )}
        </div>
      </div>

      {/* Audit Trail */}
      <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <h2 className="text-[14px] font-bold text-gray-800 mb-3 border-b pb-2">Audit Trail</h2>
        <div className="space-y-4 max-h-[200px] overflow-y-auto pr-2">
          {lead.statusHistory?.map((log, idx) => (
            <div key={idx} className="relative pl-4 border-l-2 border-gray-200 text-xs">
              <p className="font-semibold text-gray-800 capitalize">{log.status?.replace(/_/g, ' ')}</p>
              <p className="text-gray-500">{new Date(log.changedAt).toLocaleString()}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Stakeholder Discussion */}
      <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <h2 className="text-[14px] font-bold text-gray-800 mb-4 border-b pb-2 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-blue-500" /> Stakeholder Discussion
        </h2>
        <div className="space-y-4 mb-6 max-h-[300px] overflow-y-auto pr-2">
          {lead.notes?.map((note, idx) => (
            <div key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1">
              <div className="flex justify-between text-[10px] font-bold text-slate-400">
                <span>{note.addedBy?.role?.toUpperCase()}</span>
                <span>{new Date(note.addedAt).toLocaleTimeString()}</span>
              </div>
              <p className="text-sm font-medium text-gray-700">{note.content}</p>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <textarea
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white transition-all"
            rows={3}
            placeholder="Add a note..."
            value={stakeholderNote}
            onChange={(e) => setStakeholderNote(e.target.value)}
          />
          <button
            onClick={handleAddNote}
            disabled={addingNote || !stakeholderNote.trim()}
            className="w-full py-2 bg-[#143E78] text-white font-black rounded-lg text-xs uppercase disabled:opacity-50"
          >
            Post Note
          </button>
        </div>
      </div>
    </div>
  );
};

export default DossierSidebar;
