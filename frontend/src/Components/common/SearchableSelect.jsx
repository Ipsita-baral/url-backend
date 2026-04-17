import { useState, useMemo, useRef, useEffect } from 'react';
import { Search, MapPin, Activity, Check, AlertCircle } from 'lucide-react';

const SearchableSelect = ({ 
  options, 
  value, 
  onChange, 
  placeholder, 
  label, 
  type = 'doctor', // 'doctor' or 'hospital'
  disabled = false 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = useMemo(() => {
    return options.find(opt => opt._id === value);
  }, [options, value]);

  const filteredOptions = useMemo(() => {
    return options.filter(opt => {
      const matchName = (opt.name || opt.hospitalName || '').toLowerCase().includes(search.toLowerCase());
      const matchLoc = (opt.location || opt.city || opt.address?.city || '').toLowerCase().includes(search.toLowerCase());
      const matchSpec = (opt.specialization || '').toLowerCase().includes(search.toLowerCase());
      return matchName || matchLoc || matchSpec;
    });
  }, [options, search]);

  // Sync search input with selected value on open for better visibility
  useEffect(() => {
    if (isOpen && selectedOption) {
      const name = type === 'doctor' 
        ? (selectedOption.user?.lastName || selectedOption.name || selectedOption.user?.name || '')
        : (selectedOption.hospitalName || '');
      setSearch(name);
    }
  }, [isOpen, selectedOption, type]);

  return (
    <div className="relative space-y-1" ref={dropdownRef}>
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">{label}</label>
      
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-4 py-3 bg-white border-2 rounded-xl transition-all ${
          disabled ? 'opacity-50 cursor-not-allowed bg-gray-50 border-gray-100' : 
          isOpen ? 'border-[#143E78] shadow-lg ring-2 ring-blue-50' : 'border-gray-200 hover:border-gray-300'
        }`}
      >
        {selectedOption ? (
          <div className="flex flex-col items-start overflow-hidden">
            <span className="font-bold text-slate-900 truncate">
              {type === 'doctor' 
                ? `Dr. ${selectedOption.user?.lastName || selectedOption.name || selectedOption.user?.name || 'Specialist'}` 
                : selectedOption.hospitalName}
            </span>
            <span className="text-[10px] text-slate-500 font-semibold truncate">
              {type === 'doctor' 
                ? (selectedOption.specialization || 'Consultant Surgeon') 
                : (selectedOption.address?.city || 'Primary Center')}
            </span>
          </div>
        ) : (
          <span className="text-slate-400 font-medium">{placeholder}</span>
        )}
        <div className="flex items-center gap-2">
            {!disabled && <Search className={`w-4 h-4 ${isOpen ? 'text-[#143E78]' : 'text-slate-300'}`} />}
        </div>
      </button>

      {isOpen && !disabled && (
        <div className="absolute z-[60] w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-slideDown">
          <div className="p-3 border-b border-slate-100 bg-slate-50/50">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                autoFocus
                type="text"
                placeholder={`Search by name, city or ${type === 'doctor' ? 'speciality' : 'beds'}...`}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

                  <div className="max-h-[280px] overflow-y-auto scrollbar-thin relative">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => (
                <button
                  key={opt._id}
                  type="button"
                  onClick={() => {
                    onChange(opt._id);
                    setIsOpen(false);
                    setSearch('');
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 hover:bg-blue-50/50 transition-colors border-b border-slate-50 last:border-0 ${
                    value === opt._id ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex gap-3 items-center flex-1 overflow-hidden">
                    <div className={`p-2 rounded-lg flex-shrink-0 ${type === 'doctor' ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-50 text-emerald-600'}`}>
                      {type === 'doctor' ? <Activity className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                    </div>
                    <div className="text-left overflow-hidden">
                       <p className="text-sm font-bold text-slate-900 leading-tight truncate">
                         {type === 'doctor' 
                           ? `Dr. ${opt.user?.lastName || opt.name || opt.user?.name || 'Specialist'}` 
                           : opt.hospitalName}
                       </p>
                       <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-tighter truncate">
                         {type === 'doctor' 
                           ? `${opt.specialization || 'Surgeon'} • ${opt.location || opt.city || opt.address?.city || 'Center'}` 
                           : `${opt.address?.city || 'Local Area'} • ${opt.availableBeds || 'TBD'} Beds`}
                       </p>
                    </div>
                  </div>
                  {opt.isBusy ? (
                     <span className="flex items-center gap-1 text-[9px] font-black text-orange-500 bg-orange-100 px-2 py-0.5 rounded uppercase"><AlertCircle className="w-3 h-3" /> Busy</span>
                  ) : (
                     <span className="flex items-center gap-1 text-[9px] font-black text-emerald-500 bg-emerald-100 px-2 py-0.5 rounded uppercase"><Check className="w-3 h-3" /> Avail</span>
                  )}
                </button>
              ))
            ) : (
              <div className="px-4 py-8 text-center text-slate-400 text-xs font-semibold">
                No matching results found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;
