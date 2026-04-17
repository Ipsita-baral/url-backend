import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  Save
} from 'lucide-react';

const DoctorAvailability = () => {
  const { user } = useAuth();
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    availableDays: [],
    availableTimeSlots: []
  });
  const [conflicts, setConflicts] = useState([]);
  const [showConflictPanel, setShowConflictPanel] = useState(false);

  const daysOfWeek = [
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
    { value: 'friday', label: 'Friday' },
    { value: 'saturday', label: 'Saturday' },
    { value: 'sunday', label: 'Sunday' }
  ];

  const timeSlots = [
    '06:00-07:00', '07:00-08:00', '08:00-09:00', '09:00-10:00',
    '10:00-11:00', '11:00-12:00', '12:00-13:00', '13:00-14:00',
    '14:00-15:00', '15:00-16:00', '16:00-17:00', '17:00-18:00',
    '18:00-19:00', '19:00-20:00', '20:00-21:00', '21:00-22:00'
  ];

  useEffect(() => {
    fetchAvailability();
  }, []);

  const fetchAvailability = async () => {
    try {
      const res = await api.get('/doctor-availability/me');
      setAvailability(res.data.data);
      
      const data = res.data.data;
      if (data && data.weeklySchedule) {
        const days = data.weeklySchedule.filter(d => d.isAvailable).map(d => d.day.toLowerCase());
        const slots = new Set();
        data.weeklySchedule.forEach(d => {
          if (d.isAvailable && d.timeSlots) {
             d.timeSlots.forEach(ts => slots.add(`${ts.startTime}-${ts.endTime}`));
          }
        });

        setFormData({
          availableDays: days,
          availableTimeSlots: Array.from(slots)
        });
      }
    } catch (error) {
      toast.error('Failed to load availability');
    } finally {
      setLoading(false);
    }
  };

  const handleDayToggle = (day) => {
    setFormData(prev => ({
      ...prev,
      availableDays: prev.availableDays.includes(day)
        ? prev.availableDays.filter(d => d !== day)
        : [...prev.availableDays, day]
    }));
  };

  const handleTimeSlotToggle = (slot) => {
    setFormData(prev => ({
      ...prev,
      availableTimeSlots: prev.availableTimeSlots.includes(slot)
        ? prev.availableTimeSlots.filter(s => s !== slot)
        : [...prev.availableTimeSlots, slot]
    }));
  };

  const checkConflicts = async () => {
    try {
      toast.loading('Scanning Operational Conflicts...');
      const dbDays = daysOfWeek.map(d => d.label);
      const weeklySchedule = dbDays.map(dayName => {
        const isAvailable = formData.availableDays.includes(dayName.toLowerCase());
        const tSlots = isAvailable ? formData.availableTimeSlots.map(slot => {
          const [start, end] = slot.split('-');
          return { startTime: start, endTime: end, maxSurgeries: 5 };
        }) : [];
        return { day: dayName, isAvailable, timeSlots: tSlots };
      });

      const response = await api.post('/doctor-availability/check-conflicts', { weeklySchedule });
      setConflicts(response.data.conflicts || []);
      setShowConflictPanel(true);
      toast.dismiss();
      if (response.data.hasConflicts) {
        toast.error('Scheduling Conflicts Detected!');
      } else {
        toast.success('Schedule is Clear of Conflicts');
      }
    } catch (error) {
      toast.dismiss();
      toast.error('Conflict search failed');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const dbDays = daysOfWeek.map(d => d.label);
      const weeklySchedule = dbDays.map(dayName => {
        const isAvailable = formData.availableDays.includes(dayName.toLowerCase());
        const tSlots = isAvailable ? formData.availableTimeSlots.map(slot => {
          const [start, end] = slot.split('-');
          return { startTime: start, endTime: end, maxSurgeries: 5 };
        }) : [];
        
        return {
          day: dayName,
          isAvailable,
          timeSlots: tSlots
        };
      });

      await api.put('/doctor-availability/me', { weeklySchedule });
      toast.success('Availability Matrix Updated Successfully!');
      fetchAvailability();
    } catch (error) {
      toast.error('Failed to sync availability');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#143E78]"></div>
        <p className="mt-4 text-sm font-bold text-gray-400 uppercase tracking-widest">Loading Schedule...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
           <div className="flex items-center gap-2 mb-1">
             <ShieldCheck className="w-5 h-5 text-blue-600"/>
             <span className="text-xs font-black text-blue-600 uppercase tracking-widest">Verified Surgeon Dashboard</span>
           </div>
           <h1 className="text-4xl font-black text-[#143E78] tracking-tighter">Availability <span className="text-blue-500">Matrix</span></h1>
           <p className="text-gray-500 font-medium">Define your surgical windows and consultation hours for patient allocation.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={checkConflicts}
            className="px-6 py-4 rounded-2xl border-2 border-gray-200 text-gray-600 font-black text-xs hover:bg-gray-50 flex items-center gap-2 transition-all active:scale-95"
          >
            <ShieldAlert size={16} /> Run Conflict Check
          </button>
          
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-[#143E78] hover:bg-[#0f2c56] text-white px-8 py-4 rounded-2xl shadow-xl shadow-blue-900/20 disabled:opacity-50 font-black flex items-center gap-3 transition-all active:scale-95 translate-y-0 hover:-translate-y-1"
          >
            {saving ? 'Syncing...' : <><Save size={18} /> Sync Schedule</>}
          </button>
        </div>
      </div>

      {/* Conflict Warning Panel */}
      {showConflictPanel && (
        <div className="bg-white rounded-[32px] border-2 border-red-100 shadow-2xl p-8 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="bg-red-50 p-2 rounded-xl"><ShieldAlert className="text-red-500" /></div>
              <h3 className="text-xl font-black text-red-900 uppercase tracking-tighter">Surgical Integrity Check</h3>
            </div>
            <button onClick={() => setShowConflictPanel(false)} className="text-gray-400 hover:text-gray-600 font-black">✕</button>
          </div>
          
          {conflicts.length === 0 ? (
            <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
               <CheckCircle2 className="text-emerald-600" />
               <p className="text-emerald-700 font-black text-sm">Optimal Schedule: No patient bookings will be disrupted by these changes.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Warning: The following {conflicts.length} assignments will be orphaned if saved:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {conflicts.map((c, i) => (
                  <div key={i} className="p-4 bg-red-50 rounded-2xl border border-red-100 flex flex-col justify-center">
                    <p className="text-[10px] font-black text-red-900 uppercase tracking-tighter mb-1 bg-white px-2 py-0.5 rounded-full w-max shadow-sm border border-red-200">{c.bookingId}</p>
                    <p className="text-sm font-black text-gray-800">{c.patientName}</p>
                    <p className="text-[10px] font-bold text-red-600 mt-1 italic leading-tight">Reason: {c.reason}</p>
                    <p className="text-[10px] font-black text-gray-400 mt-2 uppercase">{c.date}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
        
        {/* Days Selection */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-blue-50 p-3 rounded-2xl"><Calendar className="text-blue-600" size={24}/></div>
              <h2 className="text-xl font-black text-[#143E78]">Operating Days</h2>
            </div>
            
            <div className="space-y-3">
              {daysOfWeek.map((day) => (
                <button
                  key={day.value}
                  onClick={() => handleDayToggle(day.value)}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                    formData.availableDays.includes(day.value)
                      ? 'bg-[#143E78] border-[#143E78] text-white shadow-lg shadow-blue-900/20'
                      : 'bg-white border-gray-50 text-gray-500 hover:border-blue-100 hover:bg-blue-50/30'
                  }`}
                >
                  <span className="font-bold">{day.label}</span>
                  {formData.availableDays.includes(day.value) ? <CheckCircle2 size={18} /> : <ChevronRight size={18} className="text-gray-300"/>}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Time Slots Mask */}
        <div className="lg:col-span-2 space-y-6 text-left">
          <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-emerald-50 p-3 rounded-2xl"><Clock className="text-emerald-600" size={24}/></div>
              <h2 className="text-xl font-black text-[#143E78]">Consultation Windows</h2>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {timeSlots.map((slot) => (
                <button
                  key={slot}
                  onClick={() => handleTimeSlotToggle(slot)}
                  className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all ${
                    formData.availableTimeSlots.includes(slot)
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-900/10'
                      : 'bg-white border-gray-50 text-gray-500 hover:border-emerald-100 hover:bg-emerald-50/30'
                  }`}
                >
                  <span className="text-xs font-black uppercase tracking-tighter mb-1">{slot.split('-')[0]}</span>
                  <div className="w-6 h-0.5 bg-current opacity-30 my-1 rounded-full"></div>
                  <span className="text-xs font-black uppercase tracking-tighter">{slot.split('-')[1]}</span>
                </button>
              ))}
            </div>

            <div className="mt-8 p-4 bg-orange-50 rounded-2xl border border-orange-100 flex items-start gap-4">
               <AlertCircle size={20} className="text-orange-500 mt-0.5 flex-shrink-0" />
               <p className="text-xs font-bold text-orange-800 leading-relaxed">
                 <b>Dynamic Capacity:</b> By default, each slot is configured for a maximum of 5 surgeries. 
                 To adjust individual slot depth for complex cases, please contact Department Administration.
               </p>
            </div>
          </div>

          {/* Visualization Card */}
          <div className="bg-gradient-to-br from-[#143E78] to-[#0f2c56] rounded-[32px] p-8 text-white relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
             <div className="relative z-10">
               <h3 className="text-lg font-black italic mb-4">Summary of Weekly Availability</h3>
               <div className="flex flex-wrap gap-3">
                  {formData.availableDays.length === 0 ? (
                    <p className="text-white/40 font-bold italic">No active days configured...</p>
                  ) : formData.availableDays.map(day => (
                    <div key={day} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-xl border border-white/20">
                       <p className="text-[10px] font-black uppercase tracking-widest text-blue-300 mb-1">{day}</p>
                       <p className="text-xs font-bold">{formData.availableTimeSlots.length} Active Slots</p>
                    </div>
                  ))}
               </div>
             </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default DoctorAvailability;