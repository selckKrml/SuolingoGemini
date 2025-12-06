import React from 'react';
import { AppTab } from '../types';
import { Home, Brain, User as UserIcon, BookOpen, MessageCircle } from 'lucide-react';

interface BottomNavProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const NavItem = ({ tab, icon: Icon, label }: { tab: AppTab, icon: any, label: string }) => (
    <button
      onClick={() => onTabChange(tab)}
      className={`flex flex-col items-center space-y-1 transition-all duration-200 ${
        activeTab === tab ? 'text-indigo-400 scale-110' : 'text-slate-500 hover:text-slate-300'
      }`}
    >
      <Icon size={24} strokeWidth={activeTab === tab ? 2.5 : 2} />
      <span className="text-[10px] font-bold tracking-wide">{label}</span>
    </button>
  );

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-slate-900/90 backdrop-blur-lg border-t border-slate-800 px-4 py-3 flex justify-between items-center z-50 pb-safe shadow-[0_-5px_20px_rgba(0,0,0,0.3)]">
      <NavItem tab={AppTab.HOME} icon={Home} label="Ana Sayfa" />
      <NavItem tab={AppTab.STORIES} icon={BookOpen} label="Hikaye" />
      <NavItem tab={AppTab.VOCAB} icon={Brain} label="Kelime" />
      <NavItem tab={AppTab.CHAT} icon={MessageCircle} label="Sohbet" />
      <NavItem tab={AppTab.PROFILE} icon={UserIcon} label="Profil" />
    </div>
  );
};

export default BottomNav;