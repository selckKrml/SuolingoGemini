import React, { useState, useRef } from 'react';
import { Mic, Square, Loader2 } from 'lucide-react';

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void;
  isProcessing: boolean;
}

const AudioRecorder: React.FC<AudioRecorderProps> = ({ onRecordingComplete, isProcessing }) => {
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        onRecordingComplete(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Mikrofon erişimi gerekli.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center">
      {isProcessing ? (
        <div className="flex flex-col items-center space-y-2 text-white animate-pulse">
          <Loader2 className="w-10 h-10 animate-spin" />
          <span className="font-bold text-lg">Analiz Ediliyor...</span>
        </div>
      ) : (
        <button
          onClick={isRecording ? stopRecording : startRecording}
          className={`
            relative flex items-center justify-center w-20 h-20 rounded-full transition-all duration-300 shadow-xl border-4
            ${isRecording 
              ? 'bg-red-500 hover:bg-red-600 scale-110 border-red-300' 
              : 'bg-white hover:bg-gray-100 border-indigo-300'}
          `}
        >
          {isRecording ? (
            <Square className="w-8 h-8 text-white fill-current" />
          ) : (
            <Mic className="w-10 h-10 text-indigo-600" />
          )}
          {isRecording && (
            <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-50 animate-ping"></span>
          )}
        </button>
      )}
      
      {!isProcessing && (
          <p className="mt-3 text-indigo-200 text-sm font-medium">
            {isRecording ? "Durdurmak için dokun" : "Konuşmak için dokun"}
          </p>
      )}
    </div>
  );
};

export default AudioRecorder;