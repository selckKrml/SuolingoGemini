import React, { useState, useEffect } from 'react';
import { generateVocabularyQuiz } from '../services/geminiService';
import { VocabQuestion } from '../types';
import { Loader2, RefreshCw, Layers, ChevronLeft } from 'lucide-react';

interface VocabularyTabProps {
  userLevel: number;
  onXPEarned: (xp: number) => void;
}

const LEVELS = [
  { id: 'A1', label: 'Başlangıç', color: 'bg-green-600', border: 'border-green-400', desc: 'Temel kelimeler' },
  { id: 'A2', label: 'Temel', color: 'bg-emerald-600', border: 'border-emerald-400', desc: 'Günlük ifadeler' },
  { id: 'B1', label: 'Orta', color: 'bg-yellow-600', border: 'border-yellow-400', desc: 'İş ve seyahat' },
  { id: 'B2', label: 'Orta Üstü', color: 'bg-orange-600', border: 'border-orange-400', desc: 'Akıcı konuşma' },
  { id: 'C1', label: 'İleri', color: 'bg-red-600', border: 'border-red-400', desc: 'Akademik düzey' },
  { id: 'C2', label: 'Uzman', color: 'bg-purple-600', border: 'border-purple-400', desc: 'Ana dil seviyesi' },
];

const VocabularyTab: React.FC<VocabularyTabProps> = ({ userLevel, onXPEarned }) => {
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  const [questions, setQuestions] = useState<VocabQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [quizComplete, setQuizComplete] = useState(false);
  const [score, setScore] = useState(0);

  const loadQuestions = async (level: string) => {
    setLoading(true);
    setQuizComplete(false);
    setCurrentIndex(0);
    setScore(0);
    setSelectedOption(null);
    setIsCorrect(null);
    setQuestions([]);
    
    try {
      const qs = await generateVocabularyQuiz(level);
      setQuestions(qs);
    } catch (e) {
      console.error(e);
      alert("Sorular yüklenemedi. İnternet bağlantınızı kontrol edin.");
      setSelectedLevel(null); // Go back to menu on error
    } finally {
      setLoading(false);
    }
  };

  const handleLevelSelect = (levelId: string) => {
    setSelectedLevel(levelId);
    loadQuestions(levelId);
  };

  const handleBackToLevels = () => {
    setSelectedLevel(null);
    setQuizComplete(false);
  };

  const handleOptionClick = (option: string) => {
    if (selectedOption) return; 

    const currentQ = questions[currentIndex];
    const correct = option === currentQ.correctMeaning;
    
    setSelectedOption(option);
    setIsCorrect(correct);

    if (correct) {
      setScore(prev => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsCorrect(null);
    } else {
      setQuizComplete(true);
      onXPEarned(score * 10);
    }
  };

  // --- LEVEL SELECTION VIEW ---
  if (!selectedLevel) {
    return (
      <div className="max-w-2xl mx-auto p-6 pt-10 pb-24 h-full overflow-y-auto">
        <div className="flex items-center mb-6">
            <Layers className="text-indigo-400 mr-3" size={32} />
            <div>
                <h1 className="text-2xl font-black text-white">Kelime Kartları</h1>
                <p className="text-slate-400 text-sm">Pratik yapmak istediğin seviyeyi seç.</p>
            </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
            {LEVELS.map((lvl) => (
                <button
                    key={lvl.id}
                    onClick={() => handleLevelSelect(lvl.id)}
                    className={`
                        p-6 rounded-2xl border-b-4 text-left transition-all hover:-translate-y-1 active:scale-95 shadow-lg
                        bg-slate-800 border-slate-700 hover:border-indigo-500 group relative overflow-hidden
                    `}
                >
                    <div className={`absolute top-0 right-0 p-2 rounded-bl-xl text-xs font-bold text-white opacity-80 ${lvl.color}`}>
                        {lvl.id}
                    </div>
                    <div className="mt-2">
                        <h3 className="text-xl font-bold text-white group-hover:text-indigo-400 transition-colors">{lvl.label}</h3>
                        <p className="text-slate-500 text-xs mt-1 font-medium">{lvl.desc}</p>
                    </div>
                </button>
            ))}
        </div>
      </div>
    );
  }

  // --- LOADING VIEW ---
  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-12 h-12 animate-spin text-indigo-500 mb-4" />
        <h2 className="text-xl font-bold text-slate-200">{selectedLevel} Seviyesi Hazırlanıyor...</h2>
        <p className="text-slate-500">Yapay zeka kelimeleri seçiyor.</p>
      </div>
    );
  }

  // --- RESULTS VIEW ---
  if (quizComplete) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center animate-fade-in-up">
        <div className="w-24 h-24 bg-yellow-500/20 rounded-full flex items-center justify-center mb-6 ring-4 ring-yellow-500/10">
            <span className="text-4xl">🏆</span>
        </div>
        <h2 className="text-3xl font-extrabold text-white mb-2">Harika İş!</h2>
        <p className="text-lg text-slate-400 mb-8">
            <span className="font-bold text-indigo-400">{score} / {questions.length}</span> doğru.
            <br/>
            <span className="font-bold text-yellow-400">+{score * 10} XP</span> kazandın!
        </p>
        
        <div className="space-y-3 w-full max-w-xs">
            <button 
                onClick={() => loadQuestions(selectedLevel)}
                className="w-full flex items-center justify-center bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-4 rounded-xl font-bold shadow-lg shadow-indigo-900/50 transition-transform active:scale-95"
            >
                <RefreshCw className="mr-2" size={20} /> Tekrar Oyna ({selectedLevel})
            </button>
            <button 
                onClick={handleBackToLevels}
                className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 px-6 py-4 rounded-xl font-bold border border-slate-700 transition-colors"
            >
                Farklı Seviye Seç
            </button>
        </div>
      </div>
    );
  }

  const question = questions[currentIndex];

  // --- QUIZ VIEW ---
  return (
    <div className="max-w-md mx-auto p-4 pt-4 pb-24 h-full flex flex-col">
      {/* Top Bar */}
      <div className="flex items-center mb-6">
          <button onClick={handleBackToLevels} className="p-2 -ml-2 text-slate-400 hover:text-white transition-colors">
            <ChevronLeft size={24} />
          </button>
          <div className="flex-1 ml-2">
            <div className="w-full bg-slate-800 h-2 rounded-full">
                <div 
                    className="bg-indigo-500 h-2 rounded-full transition-all duration-300 shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                    style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                />
            </div>
          </div>
          <span className="ml-3 text-xs font-bold text-indigo-400 bg-indigo-900/30 px-2 py-1 rounded">{selectedLevel}</span>
      </div>

      <div className="flex-1 flex flex-col justify-center">
        {/* Word Card */}
        <div className="bg-slate-800 rounded-3xl shadow-2xl border border-slate-700 p-8 text-center mb-8 relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
            <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
            <h2 className="text-4xl font-black text-white mb-3 tracking-tight">{question.word}</h2>
            <p className="text-indigo-300 italic font-medium">"{question.exampleSentence}"</p>
        </div>

        {/* Options */}
        <div className="space-y-3">
            {question.options.map((option, idx) => {
                let btnStyle = "bg-slate-800 border-2 border-slate-700 text-slate-300 hover:bg-slate-700 hover:border-slate-600";
                
                if (selectedOption) {
                    if (option === question.correctMeaning) {
                        btnStyle = "bg-green-900/50 border-2 border-green-500 text-green-400 font-bold";
                    } else if (option === selectedOption && !isCorrect) {
                        btnStyle = "bg-red-900/50 border-2 border-red-500 text-red-400 font-bold";
                    } else {
                        btnStyle = "bg-slate-900 border-slate-800 text-slate-600 opacity-50";
                    }
                }

                return (
                    <button
                        key={idx}
                        onClick={() => handleOptionClick(option)}
                        disabled={!!selectedOption}
                        className={`w-full py-4 rounded-xl text-lg font-semibold transition-all shadow-sm ${btnStyle}`}
                    >
                        {option}
                    </button>
                )
            })}
        </div>
      </div>

      {/* Continue Button */}
      <div className="h-20 flex items-center justify-center">
        {selectedOption && (
            <button 
                onClick={handleNext}
                className={`w-full py-3 rounded-xl font-bold text-white text-lg shadow-lg animate-slide-up
                    ${isCorrect ? 'bg-green-600 hover:bg-green-500 shadow-green-900/50' : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-900/50'}
                `}
            >
                {isCorrect ? 'Harika! Devam Et' : 'Anlaşıldı, Devam Et'}
            </button>
        )}
      </div>
    </div>
  );
};

export default VocabularyTab;