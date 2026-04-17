import React from 'react';
import { Activity, Heart } from 'lucide-react';

const GlobalLoader = () => {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#F8FAFC]">
      <div className="relative flex flex-col items-center">
        {/* Heartbeat Pulse Animation */}
        <div className="relative mb-8">
            <div className="absolute inset-0 bg-red-100 rounded-full animate-ping opacity-40 scale-150"></div>
            <div className="relative w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-xl border border-red-50">
                <Heart className="text-red-500 w-12 h-12 fill-red-500 animate-pulse-heart" />
            </div>
        </div>

        {/* ECG Line Animation (SVG) */}
        <div className="w-64 h-16 relative overflow-hidden mb-6">
            <svg viewBox="0 0 200 60" className="w-full h-full stroke-blue-500 fill-none stroke-[3] opacity-60">
                <path className="ecg-line" d="M0,30 L40,30 L50,10 L60,50 L70,30 L110,30 L120,5 L130,55 L140,30 L200,30" />
            </svg>
        </div>
        
        <div className="text-center space-y-4">
            <div className="flex items-center gap-3 px-6 py-2.5 bg-white border border-slate-100 rounded-2xl shadow-sm">
                <Activity className="w-4 h-4 text-blue-500 animate-pulse" />
                <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em]">
                    Vitalizing System...
                </span>
            </div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Optimizing Patient Care Path
            </p>
        </div>
      </div>
      
      {/* Subtle Bottom Shimmer */}
      <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-slate-100 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-500 animate-shimmer" style={{ width: '200%', transform: 'translateX(-50%)' }}></div>
      </div>
      
      <style jsx>{`
        @keyframes pulse-heart {
          0%, 100% { transform: scale(1); }
          15% { transform: scale(1.15); }
          30% { transform: scale(1); }
          45% { transform: scale(1.1); }
        }
        .animate-pulse-heart {
          animation: pulse-heart 1.2s infinite ease-in-out;
        }
        
        @keyframes ecg-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-40px); }
        }
        .ecg-line {
          stroke-dasharray: 1000;
          stroke-dashoffset: 1000;
          animation: ecg-draw 2s linear infinite;
        }
        @keyframes ecg-draw {
          to { stroke-dashoffset: 0; }
        }
        @keyframes shimmer {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0%); }
        }
        .animate-shimmer {
          animation: shimmer 2s infinite linear;
        }
      `}</style>
    </div>
  );
};

export default GlobalLoader;
