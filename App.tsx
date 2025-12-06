import React, { useState, useEffect } from 'react';
import { User, Lesson, AppTab } from './types';
import Dashboard from './components/Dashboard';
import LessonPlayer from './components/LessonPlayer';
import BottomNav from './components/BottomNav';
import VocabularyTab from './components/VocabularyTab';
import ProfileTab from './components/ProfileTab';
import StoriesTab from './components/StoriesTab';
import ChatTab from './components/ChatTab';
import { generateLessonContent } from './services/geminiService';

const INITIAL_USER: User = {
  id: 1,
  name: "Learner",
  level: 1,
  xp: 1200,
  streak: 5,
  isVoiceCloned: false,
  avatarGender: undefined
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.HOME);
  const [user, setUser] = useState<User>(INITIAL_USER);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [isLoadingLesson, setIsLoadingLesson] = useState(false);

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ audio: true })
      .catch(err => console.log("Mic check failed"));
  }, []);

  const handleStartLesson = async (topic: string) => {
    setIsLoadingLesson(true);
    try {
      const lesson = await generateLessonContent(user.level, topic);
      // If user has a custom avatar, inject it into the lesson data for consistency
      if (user.customAvatarUrl) {
        lesson.avatar.imageUrl = user.customAvatarUrl;
      }
      setCurrentLesson(lesson);
    } catch (error) {
      console.error("Failed to generate lesson:", error);
      alert("Ders oluşturulamadı. Lütfen tekrar deneyin.");
    } finally {
      setIsLoadingLesson(false);
    }
  };

  const handleLessonComplete = (earnedXp: number) => {
    setUser(prev => ({
      ...prev,
      xp: prev.xp + earnedXp,
      level: Math.floor((prev.xp + earnedXp) / 1000) + 1 
    }));
    
    setTimeout(() => {
        setCurrentLesson(null);
    }, 500);
  };

  const handleExitLesson = () => {
    setCurrentLesson(null);
  };

  const handleEarnXP = (amount: number) => {
     setUser(prev => ({ ...prev, xp: prev.xp + amount }));
  };

  const handleUpdateUser = (updatedFields: Partial<User>) => {
     setUser(prev => ({ ...prev, ...updatedFields }));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-safe">
      
      {!currentLesson && (
        <>
          <div className="h-full">
            {activeTab === AppTab.HOME && (
              <Dashboard 
                user={user} 
                onStartLesson={handleStartLesson}
                isLoadingLesson={isLoadingLesson}
              />
            )}
            
            {activeTab === AppTab.STORIES && (
                <StoriesTab userLevel={user.level} />
            )}

            {activeTab === AppTab.VOCAB && (
              <VocabularyTab 
                userLevel={user.level}
                onXPEarned={handleEarnXP}
              />
            )}

            {activeTab === AppTab.CHAT && (
                <ChatTab />
            )}

            {activeTab === AppTab.PROFILE && (
              <ProfileTab 
                user={user} 
                onUpdateUser={handleUpdateUser}
              />
            )}
          </div>
          
          <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
        </>
      )}

      {/* Lesson Overlay */}
      {currentLesson && (
        <div className="fixed inset-0 bg-slate-950 z-[100] flex flex-col overflow-y-auto">
          <LessonPlayer 
            lesson={currentLesson}
            onComplete={handleLessonComplete}
            onExit={handleExitLesson}
            isVoiceCloned={user.isVoiceCloned || false}
            avatarGender={user.avatarGender}
          />
        </div>
      )}
    </div>
  );
};

export default App;