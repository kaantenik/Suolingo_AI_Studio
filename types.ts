export interface WordAnalysis {
  word: string;
  status: 'correct' | 'incorrect' | 'missing';
}

export interface PronunciationResult {
  score: number;
  transcription: string;
  feedback: string;
  wordAnalysis: WordAnalysis[];
}

export enum AppState {
  ONBOARDING = 'ONBOARDING',
  CREATE_AVATAR = 'CREATE_AVATAR',
  PRACTICE = 'PRACTICE',
  RESULTS = 'RESULTS'
}

export interface Lesson {
  id: string;
  text: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

// Augment window for AI Studio key selection and AudioContext
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    webkitAudioContext: typeof AudioContext;
    aistudio?: AIStudio;
  }
}
