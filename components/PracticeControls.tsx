import React, { useState, useRef } from 'react';
import { Mic, Square, Volume2, ArrowRight, Activity } from 'lucide-react';
import { WordAnalysis } from '../types';

interface PracticeControlsProps {
  targetText: string;
  isProcessing: boolean;
  onRecordFinish: (blob: Blob) => void;
  onPlayReference: () => void;
  onNext: () => void;
  result: {
    score: number;
    wordAnalysis: WordAnalysis[];
    feedback: string;
  } | null;
}

const PracticeControls: React.FC<PracticeControlsProps> = ({
  targetText,
  isProcessing,
  onRecordFinish,
  onPlayReference,
  onNext,
  result
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        onRecordFinish(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Mikrofona erişilemedi. Lütfen izinleri kontrol edin.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const renderTextWithAnalysis = () => {
    if (!result) return <p className="text-2xl md:text-3xl font-medium text-center leading-snug text-white">{targetText}</p>;

    return (
      <div className="text-2xl md:text-3xl font-medium text-center leading-snug flex flex-wrap justify-center gap-x-2 gap-y-1">
        {result.wordAnalysis.map((item, idx) => {
          let colorClass = "text-white";
          if (item.status === 'correct') colorClass = "text-emerald-400";
          if (item.status === 'incorrect') colorClass = "text-rose-400 underline decoration-rose-400/30 decoration-2 underline-offset-4";
          if (item.status === 'missing') colorClass = "text-slate-500 line-through opacity-60";
          
          return (
            <span key={idx} className={`${colorClass} transition-colors duration-500`}>
              {item.word}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full w-full max-w-2xl mx-auto">
      
      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto px-6 pt-8 pb-4 custom-scrollbar">
        <div className="flex flex-col items-center justify-center min-h-full gap-6">
          
          {/* Text Display */}
          <div className="w-full">
            {renderTextWithAnalysis()}
          </div>

          {/* Result Feedback (Only if result exists) */}
          {result && (
             <div className="w-full space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
               <div className="flex items-center justify-between bg-slate-800/50 p-4 rounded-2xl border border-white/5">
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-xl ${result.score > 75 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                      <Activity size={24} />
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Skor</p>
                      <p className="text-2xl font-bold text-white">{result.score}/100</p>
                    </div>
                  </div>
                  <button 
                    onClick={onPlayReference}
                    className="h-10 px-4 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2"
                  >
                    <Volume2 size={16} /> Dinle
                  </button>
               </div>
               
               <div className="bg-slate-800/30 p-5 rounded-2xl border border-white/5">
                 <p className="text-xs text-indigo-300 font-bold uppercase mb-2 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span> Koç Tavsiyesi
                 </p>
                 <p className="text-slate-200 text-base leading-relaxed">{result.feedback}</p>
               </div>
             </div>
          )}
        </div>
      </div>

      {/* Fixed Action Area at Bottom */}
      <div className="flex-none p-6 bg-slate-900 border-t border-white/5">
        {!result ? (
          <div className="flex items-center justify-center gap-8">
            <button 
              onClick={onPlayReference}
              className="w-14 h-14 rounded-full bg-slate-800 hover:bg-slate-700 text-indigo-400 flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-lg border border-white/5"
              disabled={isProcessing}
            >
              <Volume2 size={24} />
            </button>

            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl ${
                isRecording 
                  ? 'bg-rose-500 hover:bg-rose-600 scale-110 shadow-rose-500/40 ring-4 ring-rose-500/20' 
                  : 'bg-indigo-600 hover:bg-indigo-500 hover:scale-105 shadow-indigo-500/40'
              } text-white`}
              disabled={isProcessing}
            >
               {isProcessing ? (
                 <div className="w-8 h-8 border-3 border-white/30 border-t-white rounded-full animate-spin" />
               ) : isRecording ? (
                 <Square fill="currentColor" size={28} />
               ) : (
                 <Mic size={32} />
               )}
            </button>
            
            <div className="w-14" /> {/* Spacer for centering */}
          </div>
        ) : (
          <button 
            onClick={onNext}
            className="w-full h-14 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-indigo-500/25 active:scale-95"
          >
            Sonraki Ders <ArrowRight size={20} />
          </button>
        )}
      </div>
    </div>
  );
};

export default PracticeControls;