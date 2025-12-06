import React, { useRef, useState, useEffect } from 'react';
import { User } from '../types';
import { Lock, BookOpen, Star, Zap } from 'lucide-react';
import TalkingAvatar from './TalkingAvatar'; // Re-use the avatar component

interface DashboardProps {
  user: User;
  onStartLesson: (topic: string) => void;
  isLoadingLesson: boolean;
}

const TOPICS = [
  { id: 'greetings', title: 'Greetings', titleTr: 'Tanışma', desc: 'Bir yerli gibi merhaba de', icon: '👋', color: 'from-green-500 to-emerald-600' },
  { id: 'restaurant', title: 'Restaurant', titleTr: 'Restoran', desc: 'Güvenle yemek siparişi ver', icon: '🍔', color: 'from-orange-500 to-red-600' },
  { id: 'travel', title: 'Travel', titleTr: 'Seyahat', desc: 'Havalimanı ve otellerde rahat et', icon: '✈️', color: 'from-blue-500 to-indigo-600' },
  { id: 'business', title: 'Business', titleTr: 'İş Dünyası', desc: 'Profesyonel görüşmeler yap', icon: '💼', color: 'from-purple-500 to-violet-600' },
  { id: 'shopping', title: 'Shopping', titleTr: 'Alışveriş', desc: 'Pazarlık yapmayı öğren', icon: '🛍️', color: 'from-pink-500 to-rose-600' },
  { id: 'hobbies', title: 'Hobbies', titleTr: 'Hobiler', desc: 'İlgi alanlarından bahset', icon: '🎨', color: 'from-teal-500 to-cyan-600' },
];

const Dashboard: React.FC<DashboardProps> = ({ user, onStartLesson, isLoadingLesson }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 pt-8 pb-24">
      {/* Header Stats (Mini) */}
      <div className="flex justify-between items-center mb-6 px-2">
         <h1 className="text-2xl font-black text-white">Konuşma Pratiği</h1>
         <div className="flex space-x-3">
            <div className="flex items-center text-yellow-400 font-bold bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                <Star size={16} className="mr-1" fill="currentColor"/> {user.xp}
            </div>
            <div className="flex items-center text-red-500 font-bold bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                <Zap size={16} className="mr-1" fill="currentColor"/> {user.streak}
            </div>
         </div>
      </div>

      {/* Hero Section / Avatar Display */}
      {user.customAvatarUrl ? (
        <div className="bg-slate-900 rounded-3xl p-6 mb-8 text-white shadow-xl border border-slate-800 flex items-center justify-between relative overflow-hidden">
             <div className="absolute inset-0 bg-indigo-600/10 blur-3xl"></div>
             <div className="relative z-10 max-w-[60%]">
                 <h2 className="text-2xl font-extrabold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400">
                    Siber İkizin Hazır.
                 </h2>
                 <p className="text-slate-400 text-sm mb-4 font-medium">
                    {user.isVoiceCloned ? "Ses modülü aktif." : "Ses modülü devre dışı."} Eğitime başlamaya hazırız.
                 </p>
             </div>
             <div className="relative z-10 -mr-4">
                 {/* Show the avatar in idle state (null analyser) */}
                 <div className="scale-75 origin-right">
                     <TalkingAvatar imageUrl={user.customAvatarUrl} analyser={null} />
                 </div>
             </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-indigo-600 to-violet-700 rounded-3xl p-6 mb-8 text-white shadow-lg shadow-indigo-900/40 relative overflow-hidden">
            <div className="relative z-10">
            <h2 className="text-2xl font-extrabold mb-2">Hazır mısın, {user.name}?</h2>
            <p className="text-indigo-100 text-sm mb-4 max-w-xs font-medium">
                Profil sekmesinden kendi Avatarını oluşturabilirsin!
            </p>
            </div>
            <div className="absolute -right-6 -bottom-6 opacity-20 text-white rotate-12">
            <BookOpen size={140} />
            </div>
        </div>
      )}

      {/* Learning Path */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {TOPICS.map((topic, index) => {
            const isLocked = index > (user.level % 4) + 2; 
            
            return (
              <button
                key={topic.id}
                onClick={() => !isLocked && onStartLesson(topic.title)}
                disabled={isLocked || isLoadingLesson}
                className={`
                  relative group text-left p-5 rounded-2xl border transition-all duration-200 w-full overflow-hidden
                  ${isLocked 
                    ? 'bg-slate-900 border-slate-800 opacity-60 grayscale cursor-not-allowed' 
                    : 'bg-slate-800 border-slate-700 hover:border-indigo-500 hover:bg-slate-750 hover:-translate-y-1 shadow-md'
                  }
                `}
              >
                <div className="flex items-start justify-between mb-3 relative z-10">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${topic.color} text-white flex items-center justify-center text-2xl shadow-lg`}>
                    {isLocked ? <Lock size={20} /> : topic.icon}
                  </div>
                </div>
                
                <h4 className={`text-lg font-bold relative z-10 ${isLocked ? 'text-slate-500' : 'text-slate-200'}`}>
                    {topic.titleTr}
                </h4>
                <p className="text-slate-500 text-xs font-medium relative z-10">{topic.desc}</p>
                
                {isLoadingLesson && !isLocked && (
                    <div className="absolute inset-0 bg-slate-900/80 flex items-center justify-center z-20 backdrop-blur-sm">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
                    </div>
                )}
              </button>
            )
        })}
      </div>
    </div>
  );
};

export default Dashboard;