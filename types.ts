
export interface User {
  id: number;
  name: string;
  level: number;
  xp: number;
  streak: number;
  customAvatarUrl?: string; // New: Stores the edited/uploaded avatar URL
  isVoiceCloned?: boolean;  // New: Tracks if voice cloning is active
  avatarGender?: 'male' | 'female'; // New: Stores detected gender of the custom avatar
}

export interface Avatar {
  id: number;
  name: string;
  language: string;
  personality: 'friendly' | 'strict' | 'humorous';
  imageUrl: string;
}

export interface Sentence {
  id: string;
  text: string; 
  translation: string;
  difficulty: string;
  speaker: 'avatar' | 'user'; 
  contextHint?: string; 
}

export interface Lesson {
  id: number;
  title: string;
  description: string;
  scenario: string; 
  userRole: string; 
  avatarRole: string; 
  sentences: Sentence[];
  completed: boolean;
  avatar: Avatar;
}

export interface AnalysisResult {
  score: number; 
  feedback: string;
  matchedWords: string[]; 
  missedWords: string[]; 
  pronunciationScore: number;
  intonationTips: string; 
}

// Vocabulary Feature
export interface VocabQuestion {
  id: string;
  word: string;
  correctMeaning: string;
  options: string[]; 
  exampleSentence: string;
}

// Story Feature
export interface Story {
  id: string;
  title: string;
  content: string; // The English story text
  question: string; // Comprehension question
  options: string[]; // Answers
  correctOption: number; // Index
}

// Chat Feature
export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: number;
}

export enum AppTab {
  HOME = 'HOME',
  STORIES = 'STORIES',
  VOCAB = 'VOCAB',
  CHAT = 'CHAT',
  PROFILE = 'PROFILE'
}
