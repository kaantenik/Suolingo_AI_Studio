import React, { useState, useEffect } from 'react';
import { AppState, Lesson, PronunciationResult } from './types';
import { generateAvatarVideo, generateSpeech, playAudioBuffer, analyzePronunciation, ensureApiKey } from './services/geminiService';
import AvatarDisplay from './components/AvatarDisplay';
import PracticeControls from './components/PracticeControls';
import { Sparkles, Video, GraduationCap } from 'lucide-react';

const LESSONS: Lesson[] = [
  { id: '1', text: "Hello, it is nice to meet you.", difficulty: 'Beginner' },
  { id: '2', text: "The quick brown fox jumps over the lazy dog.", difficulty: 'Intermediate' },
  { id: '3', text: "She sells seashells by the seashore.", difficulty: 'Advanced' },
  { id: '4', text: "I would like to order a coffee with milk, please.", difficulty: 'Beginner' }
];

const getDifficultyLabel = (difficulty: string) => {
  switch(difficulty) {
    case 'Beginner': return 'Başlangıç';
    case 'Intermediate': return 'Orta';
    case 'Advanced': return 'İleri';
    default: return difficulty;
  }
};

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.CREATE_AVATAR);
  
  // Avatar State
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isAvatarLoading, setIsAvatarLoading] = useState(false);
  const [avatarPrompt, setAvatarPrompt] = useState("");
  
  // Practice State
  const [currentLessonIdx, setCurrentLessonIdx] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<PronunciationResult | null>(null);

  // Initialize Key Check
  useEffect(() => {
    if (window.aistudio?.hasSelectedApiKey) {
      window.aistudio.hasSelectedApiKey();
    }
  }, []);

  const handleCreateAvatar = async () => {
    if (!avatarPrompt.trim()) return;
    
    setIsAvatarLoading(true);
    try {
      const url = await generateAvatarVideo(avatarPrompt);
      if (url) {
        setAvatarUrl(url);
        setAppState(AppState.PRACTICE);
      }
    } catch (e) {
      console.error(e);
      alert("Avatar oluşturulamadı. Lütfen faturalandırma ayarlarını kontrol edin veya 'Atla' seçeneğini kullanın.");
    } finally {
      setIsAvatarLoading(false);
    }
  };

  const handleSkipAvatar = () => {
    setAvatarUrl(null);
    setAppState(AppState.PRACTICE);
  };

  const handlePlayReference = async () => {
    try {
      setIsSpeaking(true);
      const audioBuffer = await generateSpeech(LESSONS[currentLessonIdx].text);
      playAudioBuffer(audioBuffer);
      
      setTimeout(() => {
        setIsSpeaking(false);
      }, audioBuffer.duration * 1000);
      
    } catch (e) {
      console.error("TTS Error", e);
      setIsSpeaking(false);
    }
  };

  const handleRecordFinish = async (blob: Blob) => {
    setIsProcessing(true);
    try {
      const analysis = await analyzePronunciation(blob, LESSONS[currentLessonIdx].text);
      setResult(analysis);
    } catch (e) {
      console.error("Analysis Error", e);
      alert("Ses analizi başarısız oldu. Lütfen tekrar deneyin.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNextLesson = () => {
    setResult(null);
    setCurrentLessonIdx((prev) => (prev + 1) % LESSONS.length);
  };

  // --- Screens ---

  if (appState === AppState.CREATE_AVATAR) {
    return (
      <div className="min-h-[100dvh] bg-slate-900 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full space-y-8 animate-in fade-in zoom-in duration-500">
          <div className="space-y-2">
            <h1 className="text-5xl font-extrabold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Soulingo</h1>
            <p className="text-slate-400 text-lg">Yapay zeka dil koçunuz.</p>
          </div>

          <div className="bg-slate-800/80 backdrop-blur-xl p-8 rounded-3xl border border-slate-700 shadow-2xl ring-1 ring-white/10">
             <div className="w-20 h-20 bg-indigo-500/10 rounded-2xl flex items-center justify-center mx-auto mb-8 text-indigo-400 ring-1 ring-indigo-500/30">
               <Video size={36} />
             </div>
             
             <div className="space-y-4">
               <label className="block text-left text-sm font-semibold text-slate-300 ml-1">Koçunuzu Tasarlayın</label>
               <textarea 
                  value={avatarPrompt}
                  onChange={(e) => setAvatarPrompt(e.target.value)}
                  placeholder="Örn: Modern bir ofiste, profesyonel giyimli, güler yüzlü bir öğretmen..."
                  className="w-full bg-slate-900/50 border border-slate-600 rounded-xl p-4 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none h-32 resize-none transition-all"
               />

               <button
                 onClick={handleCreateAvatar}
                 disabled={isAvatarLoading || !avatarPrompt}
                 className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg ${
                   isAvatarLoading ? 'bg-slate-700 cursor-not-allowed opacity-70' : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 hover:shadow-indigo-500/25 active:scale-95'
                 }`}
               >
                 {isAvatarLoading ? (
                   <>
                     <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                     Oluşturuluyor...
                   </>
                 ) : (
                   <>
                     <Sparkles size={20} /> Koçumu Oluştur
                   </>
                 )}
               </button>

               <div className="relative py-2">
                 <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-700"></div></div>
                 <div className="relative flex justify-center text-xs uppercase"><span className="bg-slate-800 px-2 text-slate-500">veya</span></div>
               </div>

               <button
                 onClick={handleSkipAvatar}
                 className="w-full py-3 rounded-xl font-medium text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors"
               >
                 Varsayılan Koç ile Devam Et
               </button>
             </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] bg-slate-950 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex-none px-6 py-4 flex justify-between items-center bg-slate-950/80 backdrop-blur-md z-30 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
             <GraduationCap size={20} className="text-white" />
          </div>
          <span className="font-bold text-xl text-white tracking-tight">Soulingo</span>
        </div>
        <div className="bg-slate-800/80 px-4 py-1.5 rounded-full border border-white/10">
          <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">{getDifficultyLabel(LESSONS[currentLessonIdx].difficulty)}</span>
        </div>
      </header>

      {/* Main Layout: Top (Avatar) and Bottom (Controls) */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        
        {/* Avatar Section - Takes remaining space but ensures it doesn't crush controls */}
        <div className="flex-[4] relative w-full bg-gradient-to-b from-slate-900 to-slate-950 flex items-center justify-center overflow-hidden">
           <AvatarDisplay 
             videoUrl={avatarUrl}
             isSpeaking={isSpeaking}
             isLoading={isAvatarLoading}
           />
           
           {/* Gradient fade at bottom of avatar area */}
           <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none z-10" />
        </div>
        
        {/* Controls Section - Bottom Sheet style */}
        <div className="flex-[3] relative z-20 bg-slate-900 rounded-t-[2.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.5)] border-t border-white/5 overflow-hidden flex flex-col">
          <PracticeControls 
            targetText={LESSONS[currentLessonIdx].text}
            isProcessing={isProcessing}
            onRecordFinish={handleRecordFinish}
            onPlayReference={handlePlayReference}
            onNext={handleNextLesson}
            result={result}
          />
        </div>
      </main>
    </div>
  );
};

export default App;