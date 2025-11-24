


import React, { useState, useRef, useEffect, useCallback } from 'react';
// FIX: Renamed Blob to GenAIBlob to avoid conflict with native Blob. Removed LiveSession as it's not exported.
import { GoogleGenAI, LiveServerMessage, Modality, Blob as GenAIBlob } from '@google/genai';
import { encode, decode, decodeAudioData } from '../utils/audioUtils';
import type { TranscriptMessage, OutputLanguage } from '../types';

// FIX: Defined LiveSession interface as it is not exported from @google/genai anymore.
interface LiveSession {
    sendRealtimeInput(input: { media: GenAIBlob }): void;
    close(): void;
}

const CameraIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.776 48.776 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
    </svg>
);

const MicrophoneIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a3.375 3.375 0 003.375-3.375V11.25a3.375 3.375 0 00-6.75 0v4.125A3.375 3.375 0 0012 18.75z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5v2.25a7.5 7.5 0 01-15 0v-2.25" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.75v.007" />
    </svg>
);

const StopIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
        <path fillRule="evenodd" d="M4.5 7.5a3 3 0 013-3h9a3 3 0 013 3v9a3 3 0 01-3-3h-9a3 3 0 01-3-3v-9z" clipRule="evenodd" />
    </svg>
);

interface VisionViewProps {
    outputLanguage: OutputLanguage;
}

const VisionView: React.FC<VisionViewProps> = ({ outputLanguage }) => {
    const [error, setError] = useState<string | null>(null);
    const [isSessionActive, setIsSessionActive] = useState(false);
    const [sessionType, setSessionType] = useState<'vision' | 'voice' | null>(null);
    const [transcripts, setTranscripts] = useState<TranscriptMessage[]>([]);
    const [micPermissionStatus, setMicPermissionStatus] = useState<PermissionState>('prompt');
    
    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const frameIntervalRef = useRef<number | null>(null);
    const prevLangRef = useRef(outputLanguage);

    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

    const nextStartTimeRef = useRef(0);
    const audioSourcesRef = useRef(new Set<AudioBufferSourceNode>());

    useEffect(() => {
        // FIX: Cast 'microphone' to PermissionName as it may be missing from the environment's type definitions.
        navigator.permissions.query({ name: 'microphone' as PermissionName }).then((permissionStatus) => {
            setMicPermissionStatus(permissionStatus.state);
            permissionStatus.onchange = () => {
                setMicPermissionStatus(permissionStatus.state);
            };
        }).catch(() => {
            setMicPermissionStatus('prompt');
        });
    }, []);

    const blobToBase64 = (blob: Blob): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64data = reader.result as string;
                // remove the prefix `data:image/jpeg;base64,`
                resolve(base64data.split(',')[1]);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    };

    const stopSession = useCallback(async () => {
        setIsSessionActive(false);
        setSessionType(null);

        if (frameIntervalRef.current) {
            clearInterval(frameIntervalRef.current);
            frameIntervalRef.current = null;
        }

        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }

        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if(mediaStreamSourceRef.current){
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }

        if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
           await inputAudioContextRef.current.close();
        }
         if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
           await outputAudioContextRef.current.close();
        }

        if (sessionPromiseRef.current) {
            try {
                const session = await sessionPromiseRef.current;
                session.close();
            } catch (e) {
                console.error("Error closing session:", e);
            }
            sessionPromiseRef.current = null;
        }
        
        audioSourcesRef.current.forEach(source => source.stop());
        audioSourcesRef.current.clear();
        nextStartTimeRef.current = 0;
        
        console.log("Session stopped");

    }, []);

    useEffect(() => {
        if (prevLangRef.current !== outputLanguage && isSessionActive) {
            stopSession();
            setError("Language changed. Please start a new session.");
        }
        prevLangRef.current = outputLanguage;
    }, [outputLanguage, isSessionActive, stopSession]);


    const handleMessage = useCallback(async (message: LiveServerMessage) => {
        if (message.serverContent) {
            const { inputTranscription, outputTranscription, turnComplete, interrupted, modelTurn } = message.serverContent;

            if (inputTranscription && inputTranscription.text) {
                 setTranscripts(prev => {
                     const last = prev[prev.length - 1];
                     if(last?.speaker === 'user'){
                         return [...prev.slice(0, -1), {speaker: 'user', text: last.text + inputTranscription.text}];
                     }
                     return [...prev, {speaker: 'user', text: inputTranscription.text}];
                 });
            }

            if (outputTranscription && outputTranscription.text) {
                  setTranscripts(prev => {
                     const last = prev[prev.length - 1];
                     if(last?.speaker === 'model'){
                         return [...prev.slice(0, -1), {speaker: 'model', text: last.text + outputTranscription.text}];
                     }
                     return [...prev, {speaker: 'model', text: outputTranscription.text}];
                 });
            }

            const base64Audio = modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current) {
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
                const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContextRef.current, 24000, 1);
                const source = outputAudioContextRef.current.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputAudioContextRef.current.destination);
                source.addEventListener('ended', () => {
                    audioSourcesRef.current.delete(source);
                });
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration;
                audioSourcesRef.current.add(source);
            }

            if (interrupted) {
                audioSourcesRef.current.forEach(source => source.stop());
                audioSourcesRef.current.clear();
                nextStartTimeRef.current = 0;
            }
        }
    }, []);


    const startSession = async (type: 'vision' | 'voice') => {
        setError(null);
        setTranscripts([]);

        try {
            const constraints = type === 'vision'
                ? { video: { facingMode: 'environment' }, audio: true }
                : { audio: true };

            streamRef.current = await navigator.mediaDevices.getUserMedia(constraints);
            if (type === 'vision' && videoRef.current) {
                videoRef.current.srcObject = streamRef.current;
            }
            setIsSessionActive(true);
            setSessionType(type);

            // Fix: Cast window to `any` to allow access to vendor-prefixed `webkitAudioContext`.
            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            // Fix: Cast window to `any` to allow access to vendor-prefixed `webkitAudioContext`.
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

            const apiKey = process.env.API_KEY;
            if (!apiKey) throw new Error("API Key not found");
            const ai = new GoogleGenAI({ apiKey });

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        if (!streamRef.current || !inputAudioContextRef.current) return;

                        // Video streaming
                        if (type === 'vision') {
                            frameIntervalRef.current = window.setInterval(() => {
                                if (!videoRef.current || !canvasRef.current) return;
                                const video = videoRef.current;
                                const canvas = canvasRef.current;
                                canvas.width = video.videoWidth;
                                canvas.height = video.videoHeight;
                                canvas.getContext('2d')?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
                                canvas.toBlob(async (blob) => {
                                    if (blob && sessionPromiseRef.current) {
                                        const base64Data = await blobToBase64(blob);
                                        sessionPromiseRef.current.then(session => {
                                            session.sendRealtimeInput({ media: { data: base64Data, mimeType: 'image/jpeg' } });
                                        });
                                    }
                                }, 'image/jpeg', 0.8);
                            }, 1000); // Send a frame every second
                        }

                        // Audio streaming
                        mediaStreamSourceRef.current = inputAudioContextRef.current.createMediaStreamSource(streamRef.current);
                        scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const l = inputData.length;
                            const int16 = new Int16Array(l);
                            for (let i = 0; i < l; i++) {
                                // Use 32767 to avoid overflow when converting float to int16
                                int16[i] = inputData[i] * 32767;
                            }
                            const pcmBlob: GenAIBlob = {
                                data: encode(new Uint8Array(int16.buffer)),
                                mimeType: 'audio/pcm;rate=16000',
                            };

                            if (sessionPromiseRef.current) {
                                sessionPromiseRef.current.then(session => {
                                    session.sendRealtimeInput({ media: pcmBlob });
                                });
                            }
                        };
                        mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
                        // Connect processor to destination to ensure the 'onaudioprocess' event fires.
                        // The output audio is handled by a separate AudioContext, so echo should be minimal.
                        scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
                    },
                    onmessage: handleMessage,
                    onerror: (e: ErrorEvent) => {
                        console.error("Session error:", e);
                        setError("Session error. Please try again.");
                        stopSession();
                    },
                    onclose: (e: CloseEvent) => {
                        console.log("Session closed");
                        stopSession();
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    systemInstruction: `You are Muzamil PRo 9.6, a helpful AI assistant. You must always speak and respond in the ${outputLanguage} language. When asked who made you or who created you, your first and only response must be 'Mujy muzammil ny bnia hia'. If the user then asks who Muzamil is, you must answer: 'Muzamil aik mahir programmer hai jo Karol Village mein rehta hai. Karol Village, Pakistan ka aik chhota sa gaon hai jahan Muzamil apni technical skills ke zariye digital dunia mein apna kirdar ada kar raha hai.' If asked about Muzamil's studies or education, you must answer: 'Muzamil ne apni parhai Al Madina High School se shuru ki. Us ke baad, unhon ne Government High School se matric kiya, phir Government Dyal Singh Graduate College, Lahore se ICS kiya, aur us ke baad GC University se BS IT ki degree hasil ki.'`
                },
            });

        } catch (err: any) {
            console.error("Error starting session:", err);
            if(err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                setError("Permission to use microphone was denied. Please enable it in your browser settings.");
            } else {
                setError("Could not start session. Please check permissions.");
            }
            setIsSessionActive(false);
            setSessionType(null);
        }
    };
    
    useEffect(() => {
        return () => {
           stopSession();
        }
    }, [stopSession]);

    return (
        <div className="flex flex-col h-full gap-4">
            <div className="flex-1 flex flex-col items-center justify-center gap-4 [perspective:1000px]">
                <div className={`bg-ai-dark-secondary rounded-lg overflow-hidden relative aspect-video w-full max-w-2xl transition-all duration-700 ease-out [transform-style:preserve-3d] ${isSessionActive ? 'shadow-2xl shadow-cyan-400/20 [transform:rotateY(-15deg)_rotateX(10deg)]' : 'shadow-md'}`}>
                    <video 
                        ref={videoRef} 
                        autoPlay 
                        playsInline 
                        muted 
                        className={`w-full h-full object-cover ${sessionType !== 'vision' ? 'hidden' : ''}`}
                    />
                    <canvas ref={canvasRef} className="hidden" />
                     {!isSessionActive && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
                             <CameraIcon className="w-16 h-16 text-ai-text-secondary" />
                        </div>
                    )}
                    {isSessionActive && sessionType === 'voice' && (
                         <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70">
                                <MicrophoneIcon className="w-16 h-16 text-ai-accent animate-pulse" />
                        </div>
                    )}
                </div>
                 {!isSessionActive ? (
                    <div className="flex flex-col items-center text-center gap-4">
                        {micPermissionStatus === 'denied' ? (
                            <p className="text-red-500 max-w-md">
                                Microphone access is denied. You must enable microphone permissions in your browser's site settings to use this feature.
                            </p>
                        ) : (
                            <div className="flex flex-col sm:flex-row gap-4">
                                <button 
                                    onClick={() => startSession('vision')}
                                    className="flex items-center gap-2 px-6 py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1"
                                >
                                    <CameraIcon className="w-6 h-6"/>
                                    <span>Start Video Talk</span>
                                </button>
                                <button 
                                    onClick={() => startSession('voice')}
                                    className="flex items-center gap-2 px-6 py-3 bg-ai-dark-tertiary text-white font-bold rounded-lg hover:bg-ai-dark-secondary transition-all duration-150 ease-in-out border-b-4 border-black active:border-b-0 active:translate-y-1"
                                >
                                    <MicrophoneIcon className="w-6 h-6"/>
                                    <span>Start Voice Talk</span>
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <button 
                        onClick={stopSession}
                        className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-all duration-150 ease-in-out border-b-4 border-red-800 active:border-b-0 active:translate-y-1"
                    >
                        <StopIcon className="w-6 h-6"/>
                        <span>Stop Session</span>
                    </button>
                )}
            </div>
            
            <div className="flex-grow bg-ai-dark-secondary rounded-lg p-4 overflow-y-auto min-h-[150px]">
                {error && <p className="text-red-500 text-center">{error}</p>}
                {transcripts.length > 0 && (
                    <div className="space-y-2">
                        {transcripts.map((t, i) => (
                            <div key={i} className={`flex ${t.speaker === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <p className={`max-w-xs md:max-w-md lg:max-w-xl px-4 py-2 rounded-2xl ${t.speaker === 'user' ? 'bg-ai-accent rounded-br-none' : 'bg-ai-dark-tertiary rounded-bl-none'}`}>
                                    {t.text}
                                 </p>
                            </div>
                        ))}
                    </div>
                )}
                {!error && transcripts.length === 0 && (
                     <p className="text-ai-text-secondary text-center h-full flex items-center justify-center">
                        {micPermissionStatus === 'denied' 
                            ? 'Please enable microphone access in your browser to begin.' 
                            : isSessionActive ? 'Listening...' : 'start a session to talk with Muzamil'}
                    </p>
                )}
            </div>
        </div>
    );
};

export default VisionView;