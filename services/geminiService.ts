import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Avatar, Lesson, AnalysisResult, Sentence, VocabQuestion, Story } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Helpers ---

let decodingContext: AudioContext | null = null;
const getDecodingContext = () => {
  if (!decodingContext) {
    decodingContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  }
  return decodingContext;
};

const decodePCM = (base64Data: string): AudioBuffer => {
  const ctx = getDecodingContext();
  const binaryString = atob(base64Data);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const bufferLength = bytes.length % 2 === 0 ? bytes.length : bytes.length - 1;
  const dataInt16 = new Int16Array(bytes.buffer, 0, bufferLength / 2);
  
  const numChannels = 1;
  const sampleRate = 24000;
  const frameCount = dataInt16.length / numChannels;
  
  const audioBuffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  const channelData = audioBuffer.getChannelData(0);
  
  for (let i = 0; i < frameCount; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  
  return audioBuffer;
};

export const blobToBase64 = (blob: Blob): Promise<string> => {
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

// --- API Functions ---

export const generateLessonContent = async (level: number, topic: string): Promise<Lesson> => {
  const prompt = `
    Sen uzman bir İngilizce Dil Koçusun. Seviye ${level} için "${topic}" konulu roleplay dersi hazırla.
    4 replik (cümle) olsun. Cümleler orta uzunlukta olsun.

    JSON Şeması:
    - title: TR Başlık
    - description: TR Açıklama
    - scenario: TR Senaryo Detayı
    - userRole: TR
    - avatarRole: TR
    - sentences: [{id, text (EN), translation (TR), contextHint (TR), difficulty}]
    - avatar: {name, language, personality, imageUrl}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          scenario: { type: Type.STRING },
          userRole: { type: Type.STRING },
          avatarRole: { type: Type.STRING },
          sentences: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                text: { type: Type.STRING },
                translation: { type: Type.STRING },
                contextHint: { type: Type.STRING },
                difficulty: { type: Type.STRING }
              },
              required: ["id", "text", "translation", "contextHint", "difficulty"]
            }
          },
          avatar: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.INTEGER },
              name: { type: Type.STRING },
              language: { type: Type.STRING },
              personality: { type: Type.STRING, enum: ["friendly", "strict"] },
              imageUrl: { type: Type.STRING }
            },
            required: ["name", "language", "personality"]
          }
        },
        required: ["title", "description", "scenario", "sentences", "avatar", "userRole", "avatarRole"]
      }
    }
  });

  const data = JSON.parse(response.text || "{}");
  const avatarSeed = data.avatar.name.replace(/\s/g, '') + "ProTutor";
  const avatarUrl = `https://api.dicebear.com/9.x/avataaars/svg?seed=${avatarSeed}&clothing=blazerAndShirt&accessories=prescription02&topChance=100&backgroundColor=c7d2fe`;

  return {
    id: Date.now(),
    completed: false,
    ...data,
    avatar: { ...data.avatar, id: Math.floor(Math.random() * 1000), imageUrl: avatarUrl }
  };
};

export const generateSpeech = async (
    text: string, 
    voiceName: string = 'Kore', 
    useClonedVoice: boolean = false,
    gender?: 'male' | 'female'
): Promise<AudioBuffer> => {
  
  // Logic: 
  // 1. If explicitly detected gender is provided, prioritize that. Male -> Fenrir, Female -> Kore.
  // 2. If no gender but 'useClonedVoice' is true, default to Fenrir (simulating a switch).
  // 3. Otherwise use default 'voiceName'.
  
  let selectedVoice = voiceName;

  if (gender === 'male') {
      selectedVoice = 'Fenrir'; // Deep male voice
  } else if (gender === 'female') {
      selectedVoice = 'Kore'; // Clear female voice
  } else if (useClonedVoice) {
      selectedVoice = 'Fenrir'; // Fallback for "cloned" if no gender detected
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: selectedVoice } } },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio data returned");
  return decodePCM(base64Audio);
};

export const analyzeSpeech = async (audioBlob: Blob, targetSentence: string): Promise<AnalysisResult> => {
  const base64Audio = await blobToBase64(audioBlob);
  const prompt = `Analiz et: "${targetSentence}". JSON: score, pronunciationScore, feedback (TR), intonationTips (TR), matchedWords, missedWords.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: { parts: [{ inlineData: { mimeType: audioBlob.type || 'audio/webm', data: base64Audio } }, { text: prompt }] },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          pronunciationScore: { type: Type.INTEGER },
          feedback: { type: Type.STRING },
          intonationTips: { type: Type.STRING },
          matchedWords: { type: Type.ARRAY, items: { type: Type.STRING } },
          missedWords: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["score", "feedback", "matchedWords", "missedWords", "pronunciationScore", "intonationTips"]
      }
    }
  });
  return JSON.parse(response.text || "{}");
};

export const generateVocabularyQuiz = async (level: string): Promise<VocabQuestion[]> => {
  const prompt = `
    CEFR Level ${level} (İngilizce Seviye ${level}) için 5 adet kelime sorusu hazırla.
    Kelimeler bu seviyeye uygun zorlukta olmalı.
    
    JSON Array formatında döndür: 
    - id, word (İngilizce), correctMeaning (Türkçe), options (4 Türkçe şık), exampleSentence (İngilizce).
  `;
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
           type: Type.OBJECT,
           properties: {
              id: { type: Type.STRING },
              word: { type: Type.STRING },
              correctMeaning: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              exampleSentence: { type: Type.STRING }
           },
           required: ["id", "word", "correctMeaning", "options", "exampleSentence"]
        }
      }
    }
  });
  return JSON.parse(response.text || "[]");
};

export const generateShortStory = async (level: number): Promise<Story> => {
    const prompt = `
      Write a very short, interesting story (max 60 words) in English for a Level ${level} student.
      Include a comprehension question.
      
      JSON:
      - id: string
      - title: Story Title
      - content: English Text
      - question: Simple Question about the story (English)
      - options: 4 answers (English)
      - correctOption: index (0-3)
    `;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    content: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctOption: { type: Type.INTEGER }
                },
                required: ["title", "content", "question", "options", "correctOption"]
            }
        }
    });
    return JSON.parse(response.text || "{}");
};

export const chatWithTutor = async (history: {role: string, parts: [{text: string}]}[], message: string): Promise<string> => {
    const contents = [
      ...history,
      { role: 'user', parts: [{ text: message }] }
    ];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: contents,
      config: {
        systemInstruction: "You are a helpful, friendly, and cool English tutor named 'Suo'. Correct the user's grammar briefly if they make a mistake, but mostly keep the conversation flowing naturally. Keep responses concise.",
        maxOutputTokens: 150,
      }
    });

    return response.text || "";
};

/**
 * UPDATED: Edit User Avatar AND Detect Gender
 */
export const editUserAvatar = async (imageBlob: Blob): Promise<{ imageUrl: string, gender: 'male' | 'female' }> => {
    const base64Data = await blobToBase64(imageBlob);
    const mimeType = imageBlob.type || 'image/png';
    
    // Step 1: Detect Gender using multimodal Vision capabilities
    // We use gemini-2.5-flash for analysis as it is efficient
    const analysisResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                { inlineData: { mimeType: mimeType, data: base64Data } },
                { text: "Look at the person in this image. Is the person biologically male or female? Reply with ONLY the word 'male' or 'female'. If unsure, reply 'female'." }
            ]
        }
    });
    
    let detectedGender: 'male' | 'female' = 'female';
    const textResult = analysisResponse.text?.trim().toLowerCase();
    if (textResult && textResult.includes('male') && !textResult.includes('fe')) {
        detectedGender = 'male';
    } else if (textResult && textResult.includes('female')) {
        detectedGender = 'female';
    }

    // Step 2: Generate Stylized Avatar
    const imageResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { inlineData: { mimeType: mimeType, data: base64Data } },
                { text: `Transform this person into a cool 2D vector art style profile avatar. Use cyberpunk neon colors, dark background, clean lines. Keep the face recognizable but stylized. Return only the image.` }
            ]
        }
    });

    let generatedImageUrl = "";
    // Iterate to find image part
    if (imageResponse.candidates && imageResponse.candidates[0].content.parts) {
        for (const part of imageResponse.candidates[0].content.parts) {
            if (part.inlineData) {
                generatedImageUrl = `data:image/png;base64,${part.inlineData.data}`;
                break;
            }
        }
    }
    
    if (!generatedImageUrl) {
         throw new Error("Görüntü oluşturulamadı.");
    }

    return {
        imageUrl: generatedImageUrl,
        gender: detectedGender
    };
};
