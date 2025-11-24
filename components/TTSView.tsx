import React, { useState, useRef, useEffect } from 'react';
import { generateSpeech } from '../services/geminiService';
import { decode, decodeAudioData } from '../utils/audioUtils';
import Loader from './Loader';

const TTSView: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    // Initialize AudioContext on user interaction (or component mount)
    // It's better to create it once.
    // A user gesture is required to start audio context in some browsers.
    const initializeAudioContext = () => {
        if (!audioContextRef.current) {
            // Fix: Cast window to `any` to allow access to vendor-prefixed `webkitAudioContext`.
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
    };

    // Add a listener to create the context on the first user gesture
    window.addEventListener('click', initializeAudioContext, { once: true });
    window.addEventListener('touchend', initializeAudioContext, { once: true });


    return () => {
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
      window.removeEventListener('click', initializeAudioContext);
      window.removeEventListener('touchend', initializeAudioContext);
    };
  }, []);

  const handleSpeak = async () => {
    if (!inputText.trim() || !audioContextRef.current) return;
    setIsLoading(true);
    setError(null);

    try {
      const base64Audio = await generateSpeech(inputText);
      const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        audioContextRef.current,
        24000,
        1
      );
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.start();
    } catch (e) {
      setError('Failed to generate speech. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <h2 className="text-lg font-semibold text-center">Text to Speech</h2>
      <div className="flex-1 flex flex-col gap-4">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Enter text to convert to speech..."
          className="w-full flex-grow p-3 bg-ai-dark-secondary text-ai-text-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-ai-accent resize-none"
          disabled={isLoading}
        />
        <button
          onClick={handleSpeak}
          disabled={isLoading || !inputText.trim()}
          className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none flex items-center justify-center gap-2"
        >
          {isLoading ? <><Loader /> Speaking...</> : 'Speak'}
        </button>
      </div>
       {error && <p className="text-red-500 text-center p-2">{error}</p>}
    </div>
  );
};

export default TTSView;
