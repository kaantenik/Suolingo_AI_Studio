import React from 'react';
import { Bot } from 'lucide-react';

interface AvatarDisplayProps {
  videoUrl: string | null;
  isSpeaking: boolean;
  isLoading: boolean;
}

const AvatarDisplay: React.FC<AvatarDisplayProps> = ({ videoUrl, isSpeaking, isLoading }) => {
  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center p-8">
        <div className="text-center animate-pulse">
          <div className="w-20 h-20 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-6 shadow-lg shadow-indigo-500/20"></div>
          <p className="text-indigo-300 font-semibold text-lg tracking-wide">AI Koçunuz Hazırlanıyor...</p>
          <p className="text-xs text-slate-500 mt-2 uppercase tracking-widest">Veo Altyapısı</p>
        </div>
      </div>
    );
  }

  if (!videoUrl) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 transition-all duration-500">
         <div className="relative">
            {isSpeaking && (
              <div className="absolute inset-0 bg-indigo-500 rounded-full animate-ping opacity-20"></div>
            )}
            <div className={`w-40 h-40 bg-gradient-to-br from-indigo-600 to-purple-700 rounded-full flex items-center justify-center mb-8 relative shadow-2xl shadow-indigo-500/30 ring-4 ring-indigo-500/20 transition-all duration-300 ${isSpeaking ? 'scale-105' : ''}`}>
               <div className={`absolute inset-0 border-2 border-white/20 rounded-full ${isSpeaking ? 'talking-ring' : ''}`}></div>
               <Bot size={80} className="text-white relative z-10 drop-shadow-lg" />
            </div>
         </div>
         <p className="text-white font-bold text-2xl tracking-tight">Varsayılan Koç</p>
         <p className="text-sm text-slate-400 mt-2 font-medium">Sizi dinlemeye hazır</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative group">
      <video 
        src={videoUrl}
        className="w-full h-full object-cover object-center"
        autoPlay
        loop
        muted
        playsInline
      />
      
      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-slate-900/20 pointer-events-none" />

      {/* Speaking Overlay Effect */}
      {isSpeaking && (
        <div className="absolute bottom-8 right-6 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full flex gap-1.5 items-center border border-white/10 shadow-xl">
           <span className="w-1.5 h-3 bg-indigo-400 rounded-full animate-[bounce_1s_infinite_100ms]"></span>
           <span className="w-1.5 h-5 bg-purple-400 rounded-full animate-[bounce_1s_infinite_200ms]"></span>
           <span className="w-1.5 h-3 bg-indigo-400 rounded-full animate-[bounce_1s_infinite_300ms]"></span>
           <span className="ml-2 text-xs font-bold text-white tracking-wide">KONUŞUYOR</span>
        </div>
      )}
    </div>
  );
};

export default AvatarDisplay;