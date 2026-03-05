import { useState, useEffect, useCallback, useRef } from 'react';
import { SpeechRecognition, SpeechRecognitionEvent } from '../types';

interface UseSpeechRecognitionProps {
  onResult: (transcript: string) => void;
  lang?: string;
}

export const useSpeechRecognition = ({ onResult, lang = 'fr-FR' }: UseSpeechRecognitionProps) => {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  // We use a ref to track the desired state across closures/renders
  const shouldListenRef = useRef(false);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = lang;
    } else {
      setError("Ce navigateur ne supporte pas la reconnaissance vocale. Essayez Chrome ou Safari.");
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [lang]);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) return;
    
    try {
      shouldListenRef.current = true;
      recognitionRef.current.start();
      setIsListening(true);
      setError(null);
    } catch (err) {
      // Often throws if already started, safe to ignore
    }
  }, []);

  const stopListening = useCallback(() => {
    if (!recognitionRef.current) return;
    shouldListenRef.current = false;
    recognitionRef.current.stop();
    setIsListening(false);
  }, []);

  useEffect(() => {
    if (!recognitionRef.current) return;

    const recognition = recognitionRef.current;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      
      onResult(finalTranscript || interimTranscript);
    };

    recognition.onerror = (event: any) => {
      // 'aborted' is common when stopping manually or switching modes, ignore it
      if (event.error === 'aborted') {
        return;
      }
      
      console.warn("Speech recognition error:", event.error);
      
      if (event.error === 'not-allowed') {
        setError("Accès au microphone refusé.");
        shouldListenRef.current = false;
        setIsListening(false);
      } else if (event.error === 'network') {
         setError("Erreur réseau. Vérifiez votre connexion.");
      }
    };

    recognition.onend = () => {
      // Only restart if we still WANT to be listening
      if (shouldListenRef.current) {
        // Add a small delay to prevent tight loop crashes
        setTimeout(() => {
          if (shouldListenRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch (e) {
              // Ignore restart errors
            }
          }
        }, 300);
      } else {
        setIsListening(false);
      }
    };

  }, [onResult]);

  return { isListening, startListening, stopListening, error };
};