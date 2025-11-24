import React, { useState, useEffect, useRef } from 'react';
import { generateSpeechWithVoice, transcribeAudio } from '../services/geminiService';
import { decode, decodeAudioData } from '../utils/audioUtils';
import Loader from './Loader';

const PREBUILT_VOICES = [
  { id: 'Fenrir', name: 'Muzamil', gender: 'Male' },
  { id: 'Charon', name: 'Ajmal', gender: 'Male' },
  { id: 'Zephyr', name: 'Azlan', gender: 'Male' },
  { id: 'Kore', name: 'Fazan', gender: 'Male' },
  { id: 'Puck', name: 'Muzamil 2.0', gender: 'Male' },
];

const LANGUAGES = ['Urdu', 'Punjabi'];

// Storage Keys
const VOICE_STORAGE_KEY = 'muzamilpro96_voicelab_voice';
const LANGUAGE_STORAGE_KEY = 'muzamilpro96_voicelab_language';
const SPEED_STORAGE_KEY = 'muzamilpro96_voicelab_speed';
const PITCH_STORAGE_KEY = 'muzamilpro96_voicelab_pitch';

const DownloadIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
);

const PlayIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" >
      <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.647c1.295.748 1.295 2.539 0 3.286L7.279 20.99c-1.25.72-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
    </svg>
);

const PauseIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
      <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 01.75.75v12a.75.75 0 01-1.5 0V6a.75.75 0 01.75-.75zm9 0a.75.75 0 01.75.75v12a.75.75 0 01-1.5 0V6a.75.75 0 01.75-.75z" clipRule="evenodd" />
    </svg>
);

const MicrophoneIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a3.375 3.375 0 003.375-3.375V11.25a3.375 3.375 0 00-6.75 0v4.125A3.375 3.375 0 0012 18.75z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5v2.25a7.5 7.5 0 01-15 0v-2.25" />
    </svg>
);

const StopIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
        <path fillRule="evenodd" d="M4.5 7.5a3 3 0 013-3h9a3 3 0 013 3v9a3 3 0 01-3-3h-9a3 3 0 01-3-3v-9z" clipRule="evenodd" />
    </svg>
);

const UploadIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
);

const VoiceLabView: React.FC = () => {
  const [text, setText] = useState('');
  const [selectedVoiceName, setSelectedVoiceName] = useState(() => {
    const savedVoice = localStorage.getItem(VOICE_STORAGE_KEY);
    return PREBUILT_VOICES.some(v => v.id === savedVoice) ? savedVoice! : PREBUILT_VOICES[0].id;
  });
  const [language, setLanguage] = useState(() => {
    const savedLang = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return LANGUAGES.includes(savedLang!) ? savedLang! : LANGUAGES[0];
  });
  const [speed, setSpeed] = useState<'slow' | 'normal' | 'fast'>(() => {
    return (localStorage.getItem(SPEED_STORAGE_KEY) as 'slow' | 'normal' | 'fast') || 'normal';
  });
  const [pitch, setPitch] = useState<'low' | 'normal' | 'high'>(() => {
    return (localStorage.getItem(PITCH_STORAGE_KEY) as 'low' | 'normal' | 'high') || 'normal';
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioData, setAudioData] = useState<{ base64: string; buffer: AudioBuffer | null }>({ base64: '', buffer: null });
  const [isPlaying, setIsPlaying] = useState(false);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  const playbackStartContextTimeRef = useRef(0);
  const playbackOffsetRef = useRef(0);

  // Save preferences to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(VOICE_STORAGE_KEY, selectedVoiceName);
  }, [selectedVoiceName]);

  useEffect(() => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem(SPEED_STORAGE_KEY, speed);
  }, [speed]);

  useEffect(() => {
    localStorage.setItem(PITCH_STORAGE_KEY, pitch);
  }, [pitch]);

  useEffect(() => {
    const initializeAudioContext = () => {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
    };
    window.addEventListener('click', initializeAudioContext, { once: true });
    window.addEventListener('touchend', initializeAudioContext, { once: true });
    return () => {
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
        }
        window.removeEventListener('click', initializeAudioContext);
        window.removeEventListener('touchend', initializeAudioContext);
        if (audioSourceRef.current) {
            audioSourceRef.current.stop();
        }
    };
  }, []);
  
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setError(null);
      setText('');
      setIsUploading(true);
      try {
        const result = await transcribeAudio(file);
        setText(result);
      } catch (e) {
        console.error(e);
        setError("Failed to process audio file. Please try a different file.");
      } finally {
        setIsUploading(false);
        event.target.value = '';
      }
    }
  };

  const handleStartRecording = async () => {
    setError(null);
    setText('');
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream);
        mediaRecorderRef.current.ondataavailable = (event) => audioChunksRef.current.push(event.data);
        
        mediaRecorderRef.current.onstop = async () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            setIsTranscribing(true);
            try {
                const result = await transcribeAudio(audioBlob);
                setText(result);
            } catch (e) {
                console.error(e);
                setError("Failed to transcribe audio. Please try again.");
            } finally {
                setIsTranscribing(false);
            }
        };

        audioChunksRef.current = [];
        mediaRecorderRef.current.start();
        setIsRecording(true);
    } catch (err: any) {
        console.error("Error accessing microphone:", err);
        let errorMessage = "Could not access microphone. Please check permissions.";
        if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            errorMessage = "No microphone found. Please connect a microphone or upload an audio file instead.";
        } else if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            errorMessage = "Microphone access was denied. Please allow microphone access in your browser settings.";
        }
        setError(errorMessage);
    }
  };

  const handleStopRecording = () => {
      if (mediaRecorderRef.current) {
          mediaRecorderRef.current.stop();
          mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
          setIsRecording(false);
      }
  };

  const playAudio = (buffer: AudioBuffer, offset: number) => {
    if (!audioContextRef.current) return;
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }

    if (audioSourceRef.current) {
      audioSourceRef.current.onended = null;
      audioSourceRef.current.stop();
    }

    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current.destination);
    
    source.start(0, offset);
    
    playbackStartContextTimeRef.current = audioContextRef.current.currentTime - offset;
    audioSourceRef.current = source;
    setIsPlaying(true);

    source.onended = () => {
      if (audioSourceRef.current === source) {
        setIsPlaying(false);
        const duration = source.buffer?.duration ?? 0;
        // A small tolerance for timing inaccuracies
        if (audioContextRef.current && (audioContextRef.current.currentTime - playbackStartContextTimeRef.current >= duration - 0.05)) {
            playbackOffsetRef.current = 0;
        }
      }
    };
  }

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setIsLoading(true);
    setError(null);
    setAudioData({ base64: '', buffer: null });
    
    if (audioSourceRef.current) {
        audioSourceRef.current.onended = null;
        audioSourceRef.current.stop();
        audioSourceRef.current = null;
    }
    setIsPlaying(false);
    playbackOffsetRef.current = 0;

    try {
        const base64Audio = await generateSpeechWithVoice(text, selectedVoiceName, language, speed, pitch);
        if (!audioContextRef.current) {
             audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const buffer = await decodeAudioData(decode(base64Audio), audioContextRef.current, 24000, 1);
        setAudioData({ base64: base64Audio, buffer: buffer });
        playAudio(buffer, 0); // Autoplay new audio
    } catch (e) {
        setError('Failed to generate speech. Please try again.');
        console.error(e);
    } finally {
        setIsLoading(false);
    }
  };
  
  const handleTogglePlayPause = () => {
    if (isPlaying) {
      if (audioSourceRef.current && audioContextRef.current) {
        // We are pausing
        const currentPosition = audioContextRef.current.currentTime - playbackStartContextTimeRef.current;
        playbackOffsetRef.current = currentPosition;
        
        audioSourceRef.current.onended = null;
        audioSourceRef.current.stop();
        audioSourceRef.current = null;
        setIsPlaying(false);
      }
    } else {
      // We are playing/resuming
      if (audioData.buffer) {
        playAudio(audioData.buffer, playbackOffsetRef.current);
      }
    }
  };
  
  const handleDownload = () => {
    if (!audioData.base64) return;
    const audioBytes = decode(audioData.base64);
    const wavHeader = new Uint8Array(44);
    const dataView = new DataView(wavHeader.buffer);
    const audioDataLength = audioBytes.length;
    const sampleRate = 24000;
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    
    dataView.setUint32(0, 1380533830, false); // "RIFF"
    dataView.setUint32(4, 36 + audioDataLength, true); // file size
    dataView.setUint32(8, 1463899717, false); // "WAVE"
    dataView.setUint32(12, 1718449184, false); // "fmt "
    dataView.setUint32(16, 16, true); // PCM chunk size
    dataView.setUint16(20, 1, true); // audio format
    dataView.setUint16(22, numChannels, true);
    dataView.setUint32(24, sampleRate, true);
    dataView.setUint32(28, byteRate, true);
    dataView.setUint16(32, blockAlign, true);
    dataView.setUint16(34, bitsPerSample, true);
    dataView.setUint32(36, 1684108385, false); // "data"
    dataView.setUint32(40, audioDataLength, true); // data chunk size

    const audioBlob = new Blob([wavHeader, audioBytes], { type: 'audio/wav' });
    const url = URL.createObjectURL(audioBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `muzamil-pro-voice-lab.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePitchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    switch (value) {
        case 1:
            setPitch('low');
            break;
        case 3:
            setPitch('high');
            break;
        default:
            setPitch('normal');
            break;
    }
  };
  
  const handlePreview = async (voiceId: string) => {
    if (previewingVoiceId) return;
    setPreviewingVoiceId(voiceId);
    setError(null);
    
    const sampleText = language === 'Urdu' 
      ? "ہیلو، اب آپ میری آواز سن سکتے ہیں۔" 
      : "ہیلو، ہن تسیں میری آواز سن سکدے او۔";

    try {
      const base64Audio = await generateSpeechWithVoice(sampleText, voiceId, language, 'normal', 'normal');
      
      if (!audioContextRef.current) {
           audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }

      if (audioContextRef.current.state === 'suspended') {
          await audioContextRef.current.resume();
      }
      
      if (audioSourceRef.current) {
          audioSourceRef.current.stop();
          audioSourceRef.current = null;
          setIsPlaying(false);
          playbackOffsetRef.current = 0;
      }

      const buffer = await decodeAudioData(decode(base64Audio), audioContextRef.current, 24000, 1);
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      source.start();

    } catch (e) {
      console.error("Preview failed", e);
      setError("Could not generate voice preview.");
    } finally {
      setPreviewingVoiceId(null);
    }
  };

  const getPitchValue = () => {
      switch(pitch) {
          case 'low': return 1;
          case 'high': return 3;
          default: return 2;
      }
  }

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-ai-text-secondary mb-2">Step 1: Provide Text</label>
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {!isRecording ? (
                    <button
                        onClick={handleStartRecording}
                        disabled={isLoading || isTranscribing || isUploading}
                        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-ai-dark-secondary text-white font-bold rounded-lg hover:bg-ai-dark-tertiary transition-all duration-150 ease-in-out border-b-2 border-ai-dark-tertiary disabled:opacity-50"
                    >
                        <MicrophoneIcon className="w-6 h-6" />
                        <span>{isTranscribing ? 'Processing...' : 'Record Voice'}</span>
                    </button>
                ) : (
                    <button
                        onClick={handleStopRecording}
                        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-all duration-150 ease-in-out animate-pulse"
                    >
                        <StopIcon className="w-6 h-6" />
                        <span>Stop Recording</span>
                    </button>
                )}
                <label htmlFor="audio-upload" className={`w-full flex items-center justify-center gap-2 px-6 py-3 bg-ai-dark-secondary text-white font-bold rounded-lg hover:bg-ai-dark-tertiary transition-all duration-150 ease-in-out border-b-2 border-ai-dark-tertiary ${isLoading || isTranscribing || isRecording || isUploading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                    <UploadIcon className="w-6 h-6" />
                    <span>{isUploading ? 'Uploading...' : 'Upload Audio'}</span>
                </label>
                <input 
                    id="audio-upload" 
                    type="file" 
                    accept="audio/*" 
                    onChange={handleFileChange} 
                    className="hidden" 
                    disabled={isLoading || isTranscribing || isRecording || isUploading}
                />
            </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-ai-text-secondary mb-2">Step 2: Select AI Voice</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {PREBUILT_VOICES.map((voice) => (
              <div 
                key={voice.id} 
                onClick={() => setSelectedVoiceName(voice.id)}
                className={`relative p-3 rounded-lg text-center transition-all duration-150 ease-in-out border-2 cursor-pointer ${
                  selectedVoiceName === voice.id 
                    ? 'bg-ai-accent/20 border-ai-accent' 
                    : 'bg-ai-dark-secondary border-ai-dark-tertiary hover:border-ai-accent/50'
                }`}
              >
                <p className="font-bold">{voice.name}</p>
                <p className="text-xs text-ai-text-secondary">{voice.gender}</p>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePreview(voice.id);
                  }}
                  disabled={!!previewingVoiceId}
                  className="absolute top-1 right-1 p-1.5 bg-ai-dark-tertiary/50 rounded-full text-ai-text-secondary hover:text-white hover:bg-ai-dark-tertiary disabled:opacity-50"
                  aria-label={`Preview voice ${voice.name}`}
                >
                  {previewingVoiceId === voice.id ? (
                    <div className="w-5 h-5 flex items-center justify-center"><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-ai-accent"></div></div>
                  ) : (
                    <PlayIcon className="w-5 h-5" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-ai-text-secondary mb-2">Step 3: Select Language</label>
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGES.map(lang => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={`p-2 rounded-lg text-center transition-all duration-150 ease-in-out border-2 ${language === lang ? 'bg-ai-accent/20 border-ai-accent' : 'bg-ai-dark-secondary border-ai-dark-tertiary hover:border-ai-accent/50'}`}
              >{lang}</button>
            ))}
          </div>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-ai-text-secondary mb-2">Step 4: Voice Speed</label>
          <div className="grid grid-cols-3 gap-2">
              <button
                  onClick={() => setSpeed('slow')}
                  className={`p-2 rounded-lg text-center transition-all duration-150 ease-in-out border-2 ${speed === 'slow' ? 'bg-ai-accent/20 border-ai-accent' : 'bg-ai-dark-secondary border-ai-dark-tertiary hover:border-ai-accent/50'}`}
              >Slow</button>
              <button
                  onClick={() => setSpeed('normal')}
                  className={`p-2 rounded-lg text-center transition-all duration-150 ease-in-out border-2 ${speed === 'normal' ? 'bg-ai-accent/20 border-ai-accent' : 'bg-ai-dark-secondary border-ai-dark-tertiary hover:border-ai-accent/50'}`}
              >Normal</button>
              <button
                  onClick={() => setSpeed('fast')}
                  className={`p-2 rounded-lg text-center transition-all duration-150 ease-in-out border-2 ${speed === 'fast' ? 'bg-ai-accent/20 border-ai-accent' : 'bg-ai-dark-secondary border-ai-dark-tertiary hover:border-ai-accent/50'}`}
              >Fast</button>
          </div>
        </div>

        <div>
            <label className="block text-sm font-medium text-ai-text-secondary mb-2">Step 5: Voice Pitch</label>
            <div className="bg-ai-dark-secondary p-3 rounded-lg flex items-center gap-4">
                <span className="text-sm font-semibold text-ai-text-primary">Low</span>
                <input
                    type="range"
                    min="1"
                    max="3"
                    step="1"
                    value={getPitchValue()}
                    onChange={handlePitchChange}
                    className="w-full h-2 bg-ai-dark-tertiary rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-ai-accent [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-ai-accent"
                    disabled={isLoading}
                    aria-label="Voice pitch"
                />
                <span className="text-sm font-semibold text-ai-text-primary">High</span>
            </div>
        </div>

        <div>
          <label htmlFor="tts-text" className="block text-sm font-medium text-ai-text-secondary mb-2">Step 6: Edit & Generate Speech</label>
          <textarea
            id="tts-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Your transcribed or typed text will appear here..."
            className="w-full h-24 p-3 bg-ai-dark-secondary text-ai-text-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-ai-accent resize-none"
            disabled={isLoading || isRecording || isTranscribing || isUploading}
          />
        </div>

        <button
          onClick={handleGenerate}
          disabled={isLoading || !text.trim() || isRecording || isTranscribing || isUploading}
          className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
        >
          {isLoading ? 'Generating...' : 'Generate Speech'}
        </button>
      </div>
      
      <div className="flex-1 bg-ai-dark-secondary rounded-lg p-4 flex flex-col items-center justify-center min-h-[150px]">
        {isLoading && <Loader />}
        {error && <p className="text-red-500 text-center">{error}</p>}
        {audioData.buffer && !isLoading && !error && (
          <div className="w-full flex flex-col items-center gap-4">
            <button 
              onClick={handleTogglePlayPause}
              aria-label={isPlaying ? "Pause audio" : "Play generated audio"}
              className="flex items-center justify-center w-20 h-20 bg-ai-accent rounded-full text-white disabled:bg-ai-dark-tertiary transition-transform duration-150 active:scale-95"
            >
              {isPlaying ? <PauseIcon className="w-10 h-10" /> : <PlayIcon className="w-10 h-10" />}
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-6 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-all duration-150 ease-in-out border-b-4 border-emerald-800 active:border-b-0 active:translate-y-1"
            >
              <DownloadIcon className="w-5 h-5"/>
              <span>Download Audio (WAV)</span>
            </button>
          </div>
        )}
        {!isLoading && !error && !audioData.buffer && (
          <p className="text-ai-text-secondary text-center">Your generated speech audio will appear here.</p>
        )}
      </div>
    </div>
  );
};

export default VoiceLabView;