import { useState, useEffect } from 'react';
import { 
  DndContext, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragOverlay,
  defaultDropAnimationSideEffects
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  User, 
  MapPin, 
  Activity, 
  Phone, 
  ChevronRight, 
  Clock, 
  Calendar,
  AlertCircle,
  MoreVertical
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

const STAGES = [
  { id: 'new', label: 'Intake / New', color: 'bg-blue-500' },
  { id: 'screening', label: 'Screening', color: 'bg-amber-500' },
  { id: 'doc_verification', label: 'Documents', color: 'bg-indigo-500' },
  { id: 'clinical_approval', label: 'Clinical Review', color: 'bg-purple-500' },
  { id: 'hospital_assignment', label: 'Hospital Match', color: 'bg-indigo-600' },
  { id: 'scheduling', label: 'Scheduling', color: 'bg-violet-600' },
  { id: 'payment_pending', label: 'Payment', color: 'bg-emerald-600' },
  { id: 'surgery', label: 'In Surgery', color: 'bg-pink-600' }
];

const SortableCard = ({ lead, stageId }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: lead._id,
    data: {
      type: 'Lead',
      lead,
      stageId
    }
  });

  const style = {
    transition,
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md hover:border-indigo-100 transition-all cursor-grab active:cursor-grabbing group"
    >
      <div className="flex justify-between items-start mb-3">
        <h4 className="font-black text-slate-800 text-sm leading-tight tracking-tight">{lead.patientName}</h4>
        <button className="text-slate-300 hover:text-slate-500"><MoreVertical className="w-4 h-4" /></button>
      </div>
      
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
           <Activity className="w-3 h-3 text-slate-400" />
           <span className="text-[10px] font-bold text-slate-600 truncate">{lead.treatmentRequired || 'General Consultation'}</span>
        </div>
        
        <div className="flex items-center gap-2">
           <MapPin className="w-3 h-3 text-slate-400" />
           <span className="text-[10px] font-bold text-slate-500">{lead.city || 'Regional'}</span>
        </div>

        <div className="pt-3 mt-3 border-t border-slate-50 flex items-center justify-between">
           <div className="flex flex-col gap-0.5">
              <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Ownership</span>
              <span className="text-[9px] font-black text-indigo-600 uppercase">
                Gen: {lead.assignedCustomerCare?.firstName || 'Auto-Routing'}
              </span>
              <span className="text-[9px] font-bold text-slate-600 truncate">
                CC: {lead.leadGeneratedByName || lead.createdBy?.firstName || 'System'}
              </span>
           </div>
           
           <Link 
             to={`/leads/${lead._id}`}
             onPointerDown={(e) => e.stopPropagation()} // Prevent drag when clicking link
             className="p-1.5 bg-slate-50 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
           >
             <ChevronRight className="w-4 h-4" />
           </Link>
        </div>
      </div>
    </div>
  );
};

const KanbanColumn = ({ stage, leads, onAdd }) => {
  const { setNodeRef } = useSortable({
    id: stage.id,
    data: {
      type: 'Column',
      stageId: stage.id
    }
  });

  return (
    <div className="flex-shrink-0 w-80 flex flex-col h-full bg-slate-50/50 rounded-3xl p-4 border border-slate-100/50 shadow-inner">
      <div className="flex items-center justify-between mb-6 px-2">
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${stage.color} shadow-lg shadow-${stage.color}/20`}></div>
          <h3 className="font-black text-slate-800 uppercase tracking-widest text-[11px]">{stage.label}</h3>
          <span className="px-2 py-0.5 bg-white rounded-full text-[10px] font-black text-slate-400 border border-slate-100">{leads.length}</span>
        </div>
      </div>

      <div ref={setNodeRef} className="flex-1 space-y-4 overflow-y-auto no-scrollbar pb-20">
        <SortableContext items={leads.map(l => l._id)} strategy={verticalListSortingStrategy}>
          {leads.map((lead) => (
            <SortableCard key={lead._id} lead={lead} stageId={stage.id} />
          ))}
        </SortableContext>
      </div>
    </div>
  );
};

const LeadKanban = ({ leads: initialLeads, onStatusUpdate }) => {
  const [leads, setLeads] = useState(initialLeads);
  const [activeId, setActiveId] = useState(null);
  const [activeLead, setActiveLead] = useState(null);

  useEffect(() => {
    setLeads(initialLeads);
  }, [initialLeads]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event) => {
    const { active } = event;
    setActiveId(active.id);
    setActiveLead(leads.find(l => l._id === active.id));
  };

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveACard = active.data.current?.type === 'Lead';
    const isOverACard = over.data.current?.type === 'Lead';
    const isOverAColumn = over.data.current?.type === 'Column';

    if (!isActiveACard) return;

    // Dropping a card over another card
    if (isOverACard) {
      const activeStageId = active.data.current.stageId;
      const overStageId = over.data.current.stageId;

      if (activeStageId !== overStageId) {
        setLeads(leads => {
          const activeIndex = leads.findIndex(l => l._id === activeId);
          const overIndex = leads.findIndex(l => l._id === overId);
          
          const updatedLeads = [...leads];
          updatedLeads[activeIndex] = {
            ...updatedLeads[activeIndex],
            status: overStageId
          };
          
          return arrayMove(updatedLeads, activeIndex, overIndex);
        });
      }
    }

    // Dropping a card over a column
    if (isOverAColumn) {
      const activeStageId = active.data.current.stageId;
      const overStageId = over.data.current.stageId;

      if (activeStageId !== overStageId) {
        setLeads(leads => {
          const activeIndex = leads.findIndex(l => l._id === activeId);
          const updatedLeads = [...leads];
          updatedLeads[activeIndex] = {
            ...updatedLeads[activeIndex],
            status: overStageId
          };
          
          return arrayMove(updatedLeads, activeIndex, activeIndex);
        });
      }
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveId(null);
    setActiveLead(null);

    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    const activeStageId = active.data.current.stageId;
    const overStageId = over.data.current?.stageId || over.data.current?.type === 'Column' ? overId : null;

    if (activeStageId !== overStageId && overStageId) {
      try {
        await onStatusUpdate(activeId, overStageId);
        toast.success(`Pipeline Updated: Lead transitioned to ${overStageId}`);
      } catch (error) {
        setLeads(initialLeads); // Rollback on failure
        toast.error('Automation failed: Status transition not allowed');
      }
    }
  };

  return (
    <div className="w-full overflow-x-auto no-scrollbar">
      <div className="flex gap-6 h-[720px] pb-4 min-w-max">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          {STAGES.map((stage) => (
            <KanbanColumn
              key={stage.id}
              stage={stage}
              leads={leads.filter(l => l.status === stage.id)}
            />
          ))}

          <DragOverlay dropAnimation={{
            sideEffects: defaultDropAnimationSideEffects({
              styles: {
                active: {
                  opacity: '0.5',
                },
              },
            }),
          }}>
            {activeId && activeLead ? (
              <div className="bg-white p-4 rounded-2xl shadow-2xl border-2 border-indigo-600 rotate-2 w-72">
                <h4 className="font-black text-slate-800 text-sm">{activeLead.patientName}</h4>
                <p className="text-[10px] font-bold text-slate-500 mt-2">{activeLead.treatmentRequired}</p>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
};

export default LeadKanban;
