import React, { useState, useRef } from 'react';
import { User } from '../types';
import { User as UserIcon, Settings, Star, Zap, Award, Camera, Wand2, Mic, CheckCircle, Upload } from 'lucide-react';
import { editUserAvatar } from '../services/geminiService';
import AudioRecorder from './AudioRecorder';

interface ProfileTabProps {
  user: User;
  onUpdateUser: (updatedFields: Partial<User>) => void;
}

const ProfileTab: React.FC<ProfileTabProps> = ({ user, onUpdateUser }) => {
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isCloningVoice, setIsCloningVoice] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUploading(true);
      try {
        // Step 1: Read locally for preview (optional logic)
        
        // Step 2: Send to Gemini for gender detection AND styling
        const result = await editUserAvatar(file);
        
        // Step 3: Update User Profile
        onUpdateUser({ 
            customAvatarUrl: result.imageUrl,
            avatarGender: result.gender 
        });
        
        setIsEditingAvatar(false);
        alert(`Avatar oluşturuldu! Tespit edilen cinsiyet: ${result.gender === 'male' ? 'Erkek' : 'Kadın'}. Ses buna göre ayarlandı.`);
        
      } catch (err) {
        console.error(err);
        alert("Avatar oluşturulamadı. Lütfen tekrar dene.");
      } finally {
        setUploading(false);
      }
    }
  };

  const handleVoiceRecording = async (blob: Blob) => {
     // Simulate "Analyzing" and "Cloning" delay
     setIsCloningVoice(true);
     setTimeout(() => {
        setIsCloningVoice(false);
        onUpdateUser({ isVoiceCloned: true });
        alert("Sesin başarıyla analiz edildi! Yapay zeka, ses tonuna en yakın dijital frekansı eşleştirdi. Artık avatarın bu sesle konuşacak.");
     }, 3000);
  };

  return (
    <div className="max-w-2xl mx-auto p-6 pt-10 pb-24 overflow-y-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-black text-white">Profil & Stüdyo</h1>
        <button className="p-2 text-slate-400 hover:text-indigo-400 transition-colors">
            <Settings size={24} />
        </button>
      </div>

      {/* AVATAR SECTION */}
      <div className="bg-slate-800 rounded-3xl p-6 border border-slate-700 shadow-xl mb-8 relative overflow-hidden">
         <div className="absolute top-0 right-0 p-4 opacity-20">
            <Camera size={120} className="text-indigo-400" />
         </div>
         
         <div className="flex flex-col items-center relative z-10">
            <div className="w-32 h-32 rounded-full border-4 border-indigo-500 shadow-2xl overflow-hidden bg-slate-700 mb-4 group relative">
                {user.customAvatarUrl ? (
                    <img src={user.customAvatarUrl} alt="Custom" className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-500">
                        <UserIcon size={60} />
                    </div>
                )}
                
                {/* Edit Overlay */}
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                    <Upload className="text-white mb-1" />
                    <span className="text-white text-xs font-bold">Fotoğraf Yükle</span>
                </button>
            </div>
            
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept="image/*"
            />

            <h2 className="text-2xl font-bold text-white mb-1">{user.name}</h2>
            <div className="flex items-center space-x-2 mb-6">
                <span className="text-indigo-400 text-sm font-semibold">Seviye {user.level} Siber-Öğrenci</span>
                {user.avatarGender && (
                    <span className="text-xs bg-slate-700 px-2 py-1 rounded text-slate-300 border border-slate-600 uppercase">
                        {user.avatarGender === 'male' ? '♂ Erkek' : '♀ Kadın'}
                    </span>
                )}
            </div>

            {uploading ? (
                <div className="flex flex-col items-center text-indigo-400 animate-pulse font-bold">
                    <div className="flex items-center mb-1">
                        <Wand2 className="mr-2 animate-spin" /> Avatar İşleniyor...
                    </div>
                    <span className="text-xs text-slate-500 font-normal">Cinsiyet tespiti & stil transferi yapılıyor</span>
                </div>
            ) : (
                <div className="text-slate-500 text-xs text-center max-w-xs">
                    Fotoğrafını yükle, Gemini Vision seni analiz edip uygun seste bir siber karaktere dönüştürsün.
                </div>
            )}
         </div>
      </div>

      {/* VOICE CLONING LAB */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 border border-slate-700 shadow-lg mb-8 relative">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center">
            <Mic className="mr-2 text-cyan-400" /> Ses Laboratuvarı
        </h3>
        
        {user.isVoiceCloned ? (
            <div className="bg-green-900/30 border border-green-500/50 rounded-xl p-4 flex items-center">
                <CheckCircle className="text-green-400 mr-3 w-8 h-8" />
                <div>
                    <h4 className="font-bold text-green-300">Ses Klonlama Aktif</h4>
                    <p className="text-sm text-slate-400">Dijital ikizin artık senin sesinle (simüle edilmiş) konuşuyor.</p>
                </div>
            </div>
        ) : (
            <div className="text-center">
                 <p className="text-slate-400 text-sm mb-4">
                    Kendi sesini kaydet. Yapay zeka ses vektörlerini analiz edecek ve avatarın senin gibi konuşacak.
                 </p>
                 <div className="flex justify-center mb-4">
                    {isCloningVoice ? (
                        <div className="w-full bg-slate-700 rounded-full h-4 relative overflow-hidden max-w-xs">
                            <div className="bg-cyan-500 h-full animate-[width_3s_ease-in-out_forwards] w-0"></div>
                        </div>
                    ) : (
                        <AudioRecorder onRecordingComplete={handleVoiceRecording} isProcessing={false} />
                    )}
                 </div>
                 {isCloningVoice && <p className="text-cyan-400 text-xs animate-pulse">Ses Vektörleri Çıkarılıyor...</p>}
            </div>
        )}
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 shadow-sm flex flex-col items-center justify-center text-center">
            <Star className="text-yellow-400 mb-2 w-8 h-8 fill-current drop-shadow-md" />
            <span className="text-3xl font-black text-white">{user.xp}</span>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Toplam XP</span>
        </div>
        <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 shadow-sm flex flex-col items-center justify-center text-center">
            <Zap className="text-red-500 mb-2 w-8 h-8 fill-current drop-shadow-md" />
            <span className="text-3xl font-black text-white">{user.streak}</span>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Günlük Seri</span>
        </div>
      </div>
    </div>
  );
};

export default ProfileTab;