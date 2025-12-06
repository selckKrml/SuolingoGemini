import React, { useState, useEffect, useRef } from 'react';
import { Lesson, AnalysisResult } from '../types';
import { generateSpeech, analyzeSpeech } from '../services/geminiService';
import AudioRecorder from './AudioRecorder';
import TalkingAvatar from './TalkingAvatar';
import { Volume2, ArrowRight, Trophy, LogOut, Eye, EyeOff, MessageCircle, Mic, Star } from 'lucide-react';

interface LessonPlayerProps {
  lesson: Lesson;
  onComplete: (xp: number) => void;
  onExit: () => void;
  isVoiceCloned: boolean;
  avatarGender?: 'male' | 'female';
}

const LessonPlayer: React.FC<LessonPlayerProps> = ({ lesson, onComplete, onExit, isVoiceCloned, avatarGender }) => {
  const [hasStarted, setHasStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [showTranslation, setShowTranslation] = useState(false);
  
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const currentSentence = lesson.sentences[currentIndex];
  const isLastSentence = currentIndex === lesson.sentences.length - 1;

  useEffect(() => {
    return () => {
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    };
  }, []);

  useEffect(() => {
    setShowTranslation(false);
  }, [currentIndex]);

  const playSentenceAudio = async () => {
    if (isPlayingAudio) return;
    setIsPlayingAudio(true);
    
    try {
      // Pass both isVoiceCloned (manual override) AND avatarGender (detected override)
      const audioBuffer = await generateSpeech(currentSentence.text, 'Kore', isVoiceCloned, avatarGender);
      
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        await audioContextRef.current.close();
      }
      
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = ctx;
      
      const analyserNode = ctx.createAnalyser();
      analyserNode.fftSize = 256; 
      setAnalyser(analyserNode);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(analyserNode);
      analyserNode.connect(ctx.destination);
      
      source.onended = () => {
        setIsPlayingAudio(false);
        setAnalyser(null); 
      };
      source.start();
    } catch (error) {
      console.error("Audio playback failed", error);
      setIsPlayingAudio(false);
      setAnalyser(null);
    }
  };

  const handleAudioInput = async (blob: Blob) => {
    setIsProcessing(true);
    try {
      const result = await analyzeSpeech(blob, currentSentence.text);
      setAnalysis(result);
    } catch (error) {
      alert("Ses analizi yapılamadı. Tekrar deneyin.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNext = () => {
    if (analysis) {
      setTotalScore(prev => prev + analysis.score);
    }
    
    if (isLastSentence) {
      const finalXP = Math.round((totalScore + (analysis?.score || 0)) / lesson.sentences.length);
      onComplete(finalXP);
    } else {
      setCurrentIndex(prev => prev + 1);
      setAnalysis(null);
    }
  };

  if (!lesson) return <div className="text-white">Yükleniyor...</div>;

  // --- SCENARIO INTRO SCREEN (Dark) ---
  if (!hasStarted) {
    return (
      <div className="max-w-2xl mx-auto w-full px-6 h-full flex flex-col items-center justify-center animate-fade-in-up bg-slate-950">
        <div className="bg-slate-900 p-8 rounded-3xl shadow-2xl border border-slate-800 text-center w-full relative overflow-hidden">
          <div className="absolute inset-0 bg-indigo-500/5 pointer-events-none"></div>
          
          <div className="w-20 h-20 bg-indigo-900/50 rounded-full flex items-center justify-center mx-auto mb-6 text-indigo-400 border border-indigo-500/30">
            <MessageCircle size={40} />
          </div>
          <h1 className="text-3xl font-extrabold text-white mb-2">{lesson.title}</h1>
          <p className="text-slate-400 mb-6 font-medium">{lesson.description}</p>
          
          <div className="bg-slate-800 p-6 rounded-2xl text-left mb-8 border border-slate-700">
            <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">GÖREV SENARYOSU</h3>
            <p className="text-lg text-slate-200 font-semibold leading-relaxed">
              {lesson.scenario}
            </p>
            <div className="mt-4 flex gap-4 text-sm">
               <div className="flex items-center text-indigo-300 font-bold">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2"></span>
                  Sen: {lesson.userRole}
               </div>
               <div className="flex items-center text-purple-300 font-bold">
                  <span className="w-2 h-2 rounded-full bg-purple-500 mr-2"></span>
                  Koç: {lesson.avatarRole}
               </div>
            </div>
          </div>

          <button 
            onClick={() => setHasStarted(true)}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xl font-bold py-4 rounded-xl shadow-lg shadow-indigo-900/50 transition-transform active:scale-95 flex items-center justify-center"
          >
            Macerayı Başlat <ArrowRight className="ml-2" />
          </button>
        </div>
        <button onClick={onExit} className="mt-6 text-slate-500 font-bold hover:text-slate-300 transition-colors">
          Vazgeç
        </button>
      </div>
    );
  }

  // --- MAIN LESSON SCREEN (Dark) ---
  return (
    <div className="max-w-3xl mx-auto w-full px-4 h-full flex flex-col pb-6 bg-slate-950">
      {/* Top Bar */}
      <div className="flex items-center justify-between mb-2 pt-4">
        <button 
          onClick={onExit} 
          className="flex items-center text-red-400 hover:bg-red-900/30 px-3 py-1 rounded-lg font-bold transition-colors text-sm"
        >
          <LogOut size={16} className="mr-1" /> Çıkış
        </button>
        
        <div className="flex-1 mx-4 h-3 bg-slate-800 rounded-full">
          <div 
            className="h-full bg-green-500 rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]"
            style={{ width: `${((currentIndex) / lesson.sentences.length) * 100}%` }}
          />
        </div>
        
        <div className="flex items-center text-yellow-400 font-bold bg-slate-800 px-3 py-1 rounded-full text-sm border border-slate-700">
          <Trophy size={16} className="mr-1" />
          <span>{totalScore}</span>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center animate-fade-in-up">
        
        <TalkingAvatar 
          imageUrl={lesson.avatar.imageUrl} 
          analyser={analyser} 
        />

        {/* Challenge Card */}
        <div className="bg-slate-800 p-6 rounded-3xl shadow-xl border border-slate-700 w-full relative mb-6">
          <div className="absolute top-4 right-4 bg-indigo-900/50 text-indigo-300 border border-indigo-500/30 text-xs font-bold px-2 py-1 rounded-md uppercase tracking-wide">
             {currentSentence.contextHint}
          </div>

          <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-4 mt-2 leading-tight text-center">
             {currentSentence.text}
          </h2>

          <div className="flex justify-center mb-6">
            <button 
                onClick={() => setShowTranslation(!showTranslation)}
                className="flex items-center text-slate-500 hover:text-indigo-400 transition-colors text-sm font-bold"
            >
                {showTranslation ? (
                    <>
                        <EyeOff size={16} className="mr-1"/> Gizle
                        <p className="ml-2 text-indigo-400">{currentSentence.translation}</p>
                    </>
                ) : (
                    <>
                        <Eye size={16} className="mr-1"/> Türkçe Çeviri
                    </>
                )}
            </button>
          </div>
          
          <div className="flex justify-center">
            <button 
                onClick={playSentenceAudio}
                disabled={isPlayingAudio}
                className={`
                    flex items-center justify-center w-14 h-14 rounded-full transition-all shadow-lg
                    ${isPlayingAudio 
                        ? 'bg-indigo-500/20 text-indigo-400 ring-2 ring-indigo-500' 
                        : 'bg-slate-700 text-slate-300 hover:bg-indigo-600 hover:text-white'}
                `}
            >
                <Volume2 size={24} className={isPlayingAudio ? 'animate-pulse' : ''} />
            </button>
          </div>
        </div>

        {/* Recording / Feedback Area */}
        <div className="w-full flex-1 flex flex-col justify-end min-h-[200px]">
          {!analysis ? (
            <div className="w-full bg-gradient-to-b from-slate-800 to-slate-900 rounded-2xl p-6 text-white text-center shadow-xl border border-slate-700 animate-slide-up flex flex-col items-center">
              <p className="mb-4 font-semibold text-slate-300">Sıra Sende! Bu cümleyi seslendir.</p>
              <AudioRecorder 
                onRecordingComplete={handleAudioInput}
                isProcessing={isProcessing}
              />
            </div>
          ) : (
            <div className="w-full bg-slate-800 rounded-2xl p-6 shadow-xl border border-slate-700 animate-slide-up">
              
              <div className="flex items-center justify-between mb-4 border-b border-slate-700 pb-4">
                <div className="flex flex-col">
                    <span className="text-slate-400 text-xs font-bold uppercase">Genel Skor</span>
                    <span className={`text-2xl font-black ${analysis.score >= 80 ? 'text-green-400' : 'text-orange-400'}`}>
                        {analysis.score} / 100
                    </span>
                </div>
                <div className="flex flex-col text-right">
                    <span className="text-slate-400 text-xs font-bold uppercase">Telaffuz</span>
                    <span className="text-xl font-bold text-blue-400 flex items-center justify-end">
                        <Mic size={16} className="mr-1"/> {analysis.pronunciationScore}%
                    </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-6 justify-center bg-slate-900 p-4 rounded-xl border border-slate-700">
                {currentSentence.text.split(' ').map((word, idx) => {
                    const cleanWord = word.replace(/[.,!?]/g, '');
                    const isMissed = analysis.missedWords.some(mw => mw.toLowerCase().includes(cleanWord.toLowerCase()));
                    return (
                      <span 
                        key={idx} 
                        className={`px-2 py-1 rounded text-lg font-bold
                          ${isMissed 
                            ? 'text-red-400 line-through decoration-red-500 decoration-2 opacity-70' 
                            : 'text-green-400'}
                        `}
                      >
                        {word}
                      </span>
                    );
                })}
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-start bg-blue-900/20 p-3 rounded-lg text-sm text-blue-200 border border-blue-500/20">
                    <MessageCircle size={18} className="mr-2 mt-1 flex-shrink-0" />
                    <p><span className="font-bold">Koç Tavsiyesi:</span> {analysis.feedback}</p>
                </div>
                {analysis.intonationTips && (
                    <div className="flex items-start bg-purple-900/20 p-3 rounded-lg text-sm text-purple-200 border border-purple-500/20">
                        <Star size={18} className="mr-2 mt-1 flex-shrink-0" />
                        <p><span className="font-bold">Akış & Tonlama:</span> {analysis.intonationTips}</p>
                    </div>
                )}
              </div>

              <button 
                onClick={handleNext}
                className={`w-full py-4 rounded-xl font-bold text-white text-lg shadow-lg transition-transform active:scale-95 flex items-center justify-center
                  ${analysis.score >= 80 ? 'bg-green-600 hover:bg-green-500' : 'bg-indigo-600 hover:bg-indigo-500'}
                `}
              >
                {isLastSentence ? 'Dersi Tamamla' : 'Sonraki Aşama'} <ArrowRight className="ml-2" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LessonPlayer;