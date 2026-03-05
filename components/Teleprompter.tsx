import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, Mic, MicOff, RefreshCw, Maximize2, Minimize2, Play, Pause, Settings2 } from 'lucide-react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { splitIntoWords, isMatch } from '../utils/textUtils';

interface TeleprompterProps {
  script: string;
  onBack: () => void;
}

const LOOKAHEAD_WINDOW = 6; 

const Teleprompter: React.FC<TeleprompterProps> = ({ script, onBack }) => {
  const [words, setWords] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Auto-play state
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [wpm, setWpm] = useState(150); // Words Per Minute
  const [showSettings, setShowSettings] = useState(false);

  const activeWordRef = useRef<HTMLSpanElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setWords(splitIntoWords(script));
  }, [script]);

  // --- VOICE LOGIC ---
  const handleSpeechResult = useCallback((transcript: string) => {
    // Disable voice logic if in auto-play mode to prevent conflicts
    if (isAutoPlay || !transcript) return;
    
    const spokenWords = splitIntoWords(transcript).slice(-5); 
    if (spokenWords.length === 0) return;

    const lastSpokenWord = spokenWords[spokenWords.length - 1];
    let matchFoundIndex = -1;

    for (let i = 0; i < LOOKAHEAD_WINDOW; i++) {
      const scriptIndex = activeIndex + i;
      if (scriptIndex >= words.length) break;

      if (isMatch(lastSpokenWord, words[scriptIndex])) {
        matchFoundIndex = scriptIndex;
        break;
      }
    }

    if (matchFoundIndex !== -1 && matchFoundIndex >= activeIndex) {
      setActiveIndex(matchFoundIndex + 1);
    }
  }, [activeIndex, words, isAutoPlay]);

  const { isListening, startListening, stopListening, error } = useSpeechRecognition({
    onResult: handleSpeechResult,
    lang: 'fr-FR'
  });

  // Toggle Logic
  const toggleListening = () => {
    if (isAutoPlay) setIsAutoPlay(false); // Turn off auto if switching to voice
    if (isListening) stopListening();
    else startListening();
  };

  const toggleAutoPlay = () => {
    if (isListening) stopListening(); // Turn off voice if switching to auto
    setIsAutoPlay(!isAutoPlay);
  };

  // Start listening on mount (unless error)
  useEffect(() => {
    startListening();
    return () => stopListening();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- AUTO SCROLL LOGIC (Interval) ---
  useEffect(() => {
    let interval: number;
    if (isAutoPlay && activeIndex < words.length) {
      const delay = (60000 / wpm); // Calculate ms per word
      interval = window.setInterval(() => {
        setActiveIndex(prev => {
          if (prev >= words.length - 1) {
            setIsAutoPlay(false);
            return prev;
          }
          return prev + 1;
        });
      }, delay);
    }
    return () => clearInterval(interval);
  }, [isAutoPlay, wpm, words.length, activeIndex]);


  // --- VISUAL SCROLL LOGIC ---
  useEffect(() => {
    if (activeWordRef.current) {
      activeWordRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'center'
      });
    }
  }, [activeIndex]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true));
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false));
    }
  };

  const handleManualWordClick = (index: number) => {
    setActiveIndex(index);
  };

  const getWordStyle = (index: number) => {
    const isActive = index === activeIndex;
    const isPast = index < activeIndex;
    const isFutureFocus = index > activeIndex && index <= activeIndex + 3;

    if (isActive) {
      return "text-white scale-110 font-bold opacity-100 blur-none";
    }
    if (isFutureFocus) {
      return "text-zinc-100 opacity-90 blur-none scale-100";
    }
    if (isPast) {
      return "text-zinc-600 opacity-20 blur-[2px] scale-95";
    }
    return "text-zinc-500 opacity-40 blur-[1px] scale-95";
  };

  return (
    <div className="relative h-screen flex flex-col bg-black overflow-hidden select-none">
      
      {/* Top Controls */}
      <div className="absolute top-0 left-0 right-0 z-50 p-6 flex justify-between items-start bg-gradient-to-b from-black/90 to-transparent pointer-events-none">
        <button 
          onClick={onBack}
          className="pointer-events-auto p-3 rounded-full bg-zinc-800/50 backdrop-blur-md hover:bg-zinc-700/80 text-zinc-300 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>

        {/* Speed Controls (Visible only if Settings open or AutoPlay active) */}
        {(showSettings || isAutoPlay) && (
             <div className="pointer-events-auto absolute left-1/2 transform -translate-x-1/2 top-6 bg-zinc-900/80 backdrop-blur-md px-6 py-2 rounded-full border border-zinc-800 flex items-center gap-4 transition-all">
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Vitesse</span>
                <input 
                  type="range" 
                  min="50" 
                  max="400" 
                  value={wpm} 
                  onChange={(e) => setWpm(Number(e.target.value))}
                  className="w-32 accent-indigo-500 h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-sm font-mono text-indigo-400 w-12 text-right">{wpm} <span className="text-zinc-600 text-[10px]">WPM</span></span>
             </div>
        )}

        <div className="pointer-events-auto flex gap-3">
          <button 
            onClick={() => setActiveIndex(0)}
            className="p-3 rounded-full bg-zinc-800/50 backdrop-blur-md hover:bg-zinc-700/80 text-zinc-300 transition-colors"
            title="Recommencer"
          >
            <RefreshCw className="w-6 h-6" />
          </button>
          
          {/* Mode Toggle: Voice vs Auto */}
          <div className="flex bg-zinc-800/50 backdrop-blur-md rounded-full p-1 border border-white/5">
             <button 
                onClick={toggleListening}
                className={`p-2 rounded-full transition-all ${
                  isListening 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Mode Vocal"
              >
                {isListening ? <Mic className="w-6 h-6 animate-pulse" /> : <MicOff className="w-6 h-6" />}
              </button>
              
              <button 
                onClick={toggleAutoPlay}
                className={`p-2 rounded-full transition-all ${
                  isAutoPlay 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20' 
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Mode Automatique"
              >
                {isAutoPlay ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
              </button>
          </div>

          <button 
             onClick={() => setShowSettings(!showSettings)}
             className={`p-3 rounded-full bg-zinc-800/50 backdrop-blur-md hover:bg-zinc-700/80 transition-colors ${showSettings ? 'text-indigo-400' : 'text-zinc-300'}`}
          >
             <Settings2 className="w-6 h-6" />
          </button>

          <button 
            onClick={toggleFullscreen}
            className="p-3 rounded-full bg-zinc-800/50 backdrop-blur-md hover:bg-zinc-700/80 text-zinc-300 transition-colors hidden md:block"
          >
            {isFullscreen ? <Minimize2 className="w-6 h-6" /> : <Maximize2 className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Main Text Display */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-y-auto no-scrollbar relative"
      >
        <div className="max-w-5xl mx-auto px-8 py-[45vh] text-center leading-[1.8] flex flex-wrap justify-center gap-x-3 gap-y-6 min-h-full">
          {words.map((word, index) => (
            <span
              key={index}
              ref={index === activeIndex ? activeWordRef : null}
              onClick={() => handleManualWordClick(index)}
              className={`
                cursor-pointer transition-all duration-300 ease-out text-4xl md:text-6xl lg:text-7xl will-change-transform
                ${getWordStyle(index)}
              `}
            >
              {word}
            </span>
          ))}
          {words.length === 0 && (
            <span className="text-zinc-500 text-2xl">Chargement du texte...</span>
          )}
        </div>
      </div>

      {/* Error Toast */}
      {error && !isAutoPlay && (
        <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 bg-red-900/80 backdrop-blur-md text-white px-6 py-3 rounded-lg border border-red-500/30 shadow-xl z-50">
          <p className="flex items-center gap-2">
             <MicOff className="w-4 h-4" />
             {error}
          </p>
        </div>
      )}
      
      {/* Mode Indicator Toast (Optional feedback) */}
      {isAutoPlay && (
         <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 bg-emerald-900/40 backdrop-blur-md text-emerald-200 px-4 py-2 rounded-full border border-emerald-500/20 text-sm font-medium animate-fade-in-up">
            Mode Auto: {wpm} WPM
         </div>
      )}

      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 h-1 bg-zinc-800 w-full">
         <div 
            className={`h-full transition-all duration-300 ${isAutoPlay ? 'bg-emerald-500' : 'bg-indigo-600'}`}
            style={{ width: `${(activeIndex / Math.max(words.length, 1)) * 100}%` }} 
         />
      </div>
    </div>
  );
};

export default Teleprompter;