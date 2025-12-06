import React, { useEffect, useRef, useState, useMemo } from 'react';

interface TalkingAvatarProps {
  imageUrl: string;
  analyser: AnalyserNode | null;
}

const TalkingAvatar: React.FC<TalkingAvatarProps> = ({ imageUrl, analyser }) => {
  const [audioLevel, setAudioLevel] = useState(0); 
  const [isBlinking, setIsBlinking] = useState(false);
  const requestRef = useRef<number>(0);

  // Check if it is a custom uploaded avatar (data:image or regular url not from dicebear)
  const isCustomAvatar = !imageUrl.includes('dicebear');

  // --- URL Generation (DiceBear Only) ---
  const getUrl = (params: string) => {
    if (isCustomAvatar) return imageUrl;
    const separator = imageUrl.includes('?') ? '&' : '?';
    return `${imageUrl}${separator}${params}`;
  };

  const avatars = useMemo(() => ({
    idle: getUrl('mouth=default&eyes=default'),
    talking: getUrl('mouth=smile&eyes=default'),
    blink: getUrl('mouth=default&eyes=closed'),
  }), [imageUrl, isCustomAvatar]);

  // --- Blink Logic (Only for DiceBear) ---
  useEffect(() => {
    if (isCustomAvatar) return; // Disable blinking sprite logic for custom images

    if (audioLevel > 0.05) {
        setIsBlinking(false);
        return;
    }

    const blinkLoop = () => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 200); 

      const nextBlinkDelay = Math.random() * 3000 + 3000;
      blinkTimeout.current = setTimeout(blinkLoop, nextBlinkDelay);
    };

    const blinkTimeout = { current: setTimeout(blinkLoop, 3000) };
    return () => clearTimeout(blinkTimeout.current);
  }, [audioLevel, isCustomAvatar]);

  // --- Audio Analysis ---
  useEffect(() => {
    if (!analyser) {
      setAudioLevel(0);
      return;
    }

    const updateVisuals = () => {
      try {
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyser.getByteFrequencyData(dataArray);

        let sum = 0;
        const range = Math.min(bufferLength, 64); 
        for (let i = 0; i < range; i++) {
          sum += dataArray[i];
        }
        const average = sum / range;
        
        const normalized = Math.min(Math.max((average - 10) / 80, 0), 1);
        setAudioLevel(prev => prev * 0.6 + normalized * 0.4);

        requestRef.current = requestAnimationFrame(updateVisuals);
      } catch (e) {
        cancelAnimationFrame(requestRef.current);
      }
    };

    requestRef.current = requestAnimationFrame(updateVisuals);
    return () => cancelAnimationFrame(requestRef.current);
  }, [analyser]);

  const isTalking = audioLevel > 0.1;

  return (
    <div className="relative w-48 h-48 mx-auto mb-6 flex justify-center items-center">
        {/* Dynamic Glow Effect */}
        <div 
            className={`absolute inset-0 rounded-full transition-transform duration-75 ease-out -z-10
                ${isCustomAvatar ? 'bg-cyan-500 blur-xl' : 'bg-indigo-500 blur-lg'}
            `}
            style={{
                opacity: Math.max(0.3, audioLevel * 1.5), // Brighter glow when talking
                transform: `scale(${1 + audioLevel * 0.3})`
            }}
        />
        
        {/* Avatar Container */}
        <div 
            className={`w-full h-full rounded-full border-4 shadow-2xl overflow-hidden relative z-10 transition-transform duration-75
                 ${isCustomAvatar ? 'border-cyan-400 bg-slate-900' : 'border-white bg-white'}
            `}
            style={{
                // Squash & stretch for dicebear, Scale/Pop for custom
                transform: isCustomAvatar 
                   ? `scale(${1 + audioLevel * 0.1})` // Pulse effect for custom
                   : (isTalking ? `scaleY(${1 + audioLevel * 0.03}) scaleX(${1 - audioLevel * 0.01})` : 'none')
            }}
        >
           {isCustomAvatar ? (
               <img 
                 src={imageUrl} 
                 alt="User Avatar"
                 className="w-full h-full object-cover"
               />
           ) : (
               <>
                   {/* Layered rendering for DiceBear sprites */}
                   <img 
                      src={avatars.idle} 
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-150 
                        ${(!isTalking && !isBlinking) ? 'opacity-100' : 'opacity-0'}
                      `}
                   />
                   <img 
                      src={avatars.blink} 
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-100
                         ${(isBlinking && !isTalking) ? 'opacity-100' : 'opacity-0'}
                      `}
                   />
                   <img 
                      src={avatars.talking} 
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-75
                         ${isTalking ? 'opacity-100' : 'opacity-0'}
                      `}
                   />
               </>
           )}
        </div>
    </div>
  );
};

export default TalkingAvatar;