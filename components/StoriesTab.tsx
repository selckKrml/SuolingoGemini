import React, { useState, useEffect, useRef } from 'react';
import { generateShortStory, generateSpeech } from '../services/geminiService';
import { Story } from '../types';
import { Play, Pause, Loader2, BookOpen, CheckCircle, XCircle } from 'lucide-react';

interface StoriesTabProps {
  userLevel: number;
}

const StoriesTab: React.FC<StoriesTabProps> = ({ userLevel }) => {
  const [story, setStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const loadStory = async () => {
    setLoading(true);
    setStory(null);
    setSelectedOption(null);
    setIsCorrect(null);
    setIsPlaying(false);
    stopAudio();
    
    try {
      const newStory = await generateShortStory(userLevel);
      setStory(newStory);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStory();
    return () => stopAudio();
  }, [userLevel]);

  const stopAudio = () => {
    if (sourceRef.current) {
        sourceRef.current.stop();
        sourceRef.current = null;
    }
    if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
    setIsPlaying(false);
  };

  const playStoryAudio = async () => {
    if (!story) return;
    if (isPlaying) {
        stopAudio();
        return;
    }

    setIsPlaying(true);
    try {
        const audioBuffer = await generateSpeech(story.content, 'Puck'); // Puck is good for stories
        
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        audioContextRef.current = ctx;
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.onended = () => setIsPlaying(false);
        sourceRef.current = source;
        source.start();
    } catch (e) {
        console.error(e);
        setIsPlaying(false);
    }
  };

  const handleOptionClick = (idx: number) => {
    if (selectedOption !== null || !story) return;
    
    setSelectedOption(idx);
    setIsCorrect(idx === story.correctOption);
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-400">
        <Loader2 className="w-12 h-12 animate-spin mb-4 text-purple-500" />
        <p>Hikaye Yazılıyor...</p>
      </div>
    );
  }

  if (!story) return <div className="p-8 text-center text-slate-400">Hikaye yüklenemedi.</div>;

  return (
    <div className="p-6 pb-24 max-w-2xl mx-auto h-full overflow-y-auto">
        <h1 className="text-3xl font-black text-white mb-6 flex items-center">
            <BookOpen className="mr-3 text-purple-400" /> Hikaye Zamanı
        </h1>

        {/* Story Card */}
        <div className="bg-slate-800 rounded-3xl p-6 shadow-xl border border-slate-700 mb-8 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600 rounded-full blur-3xl opacity-20 group-hover:opacity-30 transition-opacity"></div>
            
            <div className="flex justify-between items-start mb-4 relative z-10">
                <h2 className="text-xl font-bold text-white">{story.title}</h2>
                <button 
                    onClick={playStoryAudio}
                    className="bg-slate-700 hover:bg-slate-600 text-purple-400 rounded-full p-3 transition-colors"
                >
                    {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
                </button>
            </div>

            <p className="text-slate-300 text-lg leading-relaxed relative z-10 font-medium">
                {story.content}
            </p>
        </div>

        {/* Question Section */}
        <div className="mb-6 animate-fade-in-up">
            <h3 className="text-slate-400 font-bold uppercase text-xs tracking-wider mb-3">Okuduğunu Anlama</h3>
            <p className="text-white text-lg font-bold mb-4">{story.question}</p>

            <div className="space-y-3">
                {story.options.map((option, idx) => {
                    let btnClass = "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700";
                    if (selectedOption !== null) {
                        if (idx === story.correctOption) btnClass = "bg-green-900/50 border-green-500 text-green-400";
                        else if (idx === selectedOption) btnClass = "bg-red-900/50 border-red-500 text-red-400";
                        else btnClass = "bg-slate-800 border-slate-700 text-slate-500 opacity-50";
                    }

                    return (
                        <button
                            key={idx}
                            onClick={() => handleOptionClick(idx)}
                            disabled={selectedOption !== null}
                            className={`w-full p-4 rounded-xl border-2 text-left transition-all font-semibold ${btnClass}`}
                        >
                            <div className="flex items-center justify-between">
                                <span>{option}</span>
                                {selectedOption !== null && idx === story.correctOption && <CheckCircle size={20} />}
                                {selectedOption === idx && idx !== story.correctOption && <XCircle size={20} />}
                            </div>
                        </button>
                    )
                })}
            </div>
        </div>

        {selectedOption !== null && (
            <button 
                onClick={loadStory}
                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-purple-900/50 transition-all active:scale-95"
            >
                Yeni Hikaye
            </button>
        )}
    </div>
  );
};

export default StoriesTab;