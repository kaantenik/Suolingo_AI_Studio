
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { PronunciationResult } from '../types';

// Helper to encode audio blob to base64
const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// Helper for Audio Context
let audioContext: AudioContext | null = null;
const getAudioContext = () => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
  }
  return audioContext;
};

// --- Audio Decoding Helpers (Raw PCM) ---
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function decodeRawAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): AudioBuffer {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      // Normalize 16-bit integer to float range [-1.0, 1.0]
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- API Key Management for Veo ---
export const ensureApiKey = async (): Promise<boolean> => {
  if (window.aistudio && window.aistudio.hasSelectedApiKey) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await window.aistudio.openSelectKey();
      return await window.aistudio.hasSelectedApiKey();
    }
    return true;
  }
  return true; // Fallback for dev environments if window.aistudio isn't present
};

// --- Video Generation (Veo) ---
export const generateAvatarVideo = async (prompt: string): Promise<string | null> => {
  await ensureApiKey();
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: `A professional headshot video of a friendly teacher looking directly at the camera, talking naturally. ${prompt}`,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '9:16'
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (downloadLink) {
      // Append API key as per instructions
      return `${downloadLink}&key=${process.env.API_KEY}`;
    }
    return null;
  } catch (error: any) {
    // Check for 404 Not Found which often indicates billing/project issues or missing key
    // Using string matching on message or status as the error object structure can vary
    const errorMsg = error.toString();
    const isNotFound = error.status === 404 || error.code === 404 || errorMsg.includes("Requested entity was not found") || errorMsg.includes("404");

    if (isNotFound && window.aistudio?.openSelectKey) {
        console.warn("Veo resource not found (likely billing/project issue). Prompting for key re-selection.");
        await window.aistudio.openSelectKey();
        // Optionally retry or just let the user try again. 
        // Throwing error here to reset state in UI
        throw new Error("Billing/Key issue detected. Please select a valid paid project.");
    }
    
    console.error("Veo Error:", error);
    throw error;
  }
};

// --- Text to Speech (TTS) ---
export const generateSpeech = async (text: string): Promise<AudioBuffer> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Puck' }, // Friendly voice
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio generated");

  const ctx = getAudioContext();
  const bytes = decode(base64Audio);
  
  // Use manual PCM decoding because Gemini TTS returns raw PCM without headers
  return decodeRawAudioData(bytes, ctx, 24000, 1);
};

export const playAudioBuffer = (buffer: AudioBuffer) => {
  const ctx = getAudioContext();
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();
};

// --- Pronunciation Analysis ---
export const analyzePronunciation = async (
  audioBlob: Blob, 
  targetText: string
): Promise<PronunciationResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Audio = await blobToBase64(audioBlob);

  // Define schema as object literal to avoid import issues
  const analysisSchema = {
    type: Type.OBJECT,
    properties: {
      score: { type: Type.NUMBER, description: "A score from 0 to 100 based on pronunciation accuracy." },
      transcription: { type: Type.STRING, description: "The exact text transcription of what the user said." },
      feedback: { type: Type.STRING, description: "Constructive feedback on how to improve pronunciation, specific to the user's errors." },
      wordAnalysis: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            word: { type: Type.STRING },
            status: { type: Type.STRING, enum: ['correct', 'incorrect', 'missing'] }
          }
        }
      }
    },
    required: ["score", "transcription", "feedback", "wordAnalysis"]
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: audioBlob.type || 'audio/webm',
            data: base64Audio
          }
        },
        {
          text: `You are a strict but helpful English pronunciation coach. 
          The user is trying to say: "${targetText}".
          Analyze the audio recording provided.
          1. Transcribe what you heard.
          2. Compare it to the target text.
          3. Rate the pronunciation score (0-100).
          4. Provide specific feedback in Turkish.
          5. Analyze each word in the target text.`
        }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: analysisSchema
    }
  });

  const text = response.text;
  if (!text) throw new Error("No analysis returned");
  return JSON.parse(text) as PronunciationResult;
};