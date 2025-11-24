

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob as GenAIBlob } from '@google/genai';
import { encode, decode, decodeAudioData } from '../utils/audioUtils';
import type { TranscriptMessage, OutputLanguage } from '../types';
import ActionButtons from './ActionButtons';

// Define the LiveSession interface as it is not exported from @google/genai
interface LiveSession {
    sendRealtimeInput(input: { media: GenAIBlob }): void;
    close(): void;
}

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

interface TranscriptBubbleProps {
    transcript: TranscriptMessage;
    onEdit: (newText: string) => void;
}

const TranscriptBubble: React.FC<TranscriptBubbleProps> = ({ transcript, onEdit }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editedText, setEditedText] = useState(transcript.text);
    const [copyFeedback, setCopyFeedback] = useState(false);

    useEffect(() => {
        if (!isEditing) {
            setEditedText(transcript.text);
        }
    }, [transcript.text, isEditing]);

    const handleCopy = () => {
        navigator.clipboard.writeText(transcript.text);
        setCopyFeedback(true);
        setTimeout(() => setCopyFeedback(false), 2000);
    };

    const handleSave = () => {
        onEdit(editedText);
        setIsEditing(false);
    };
    
    return (
        <div className={`flex group ${transcript.speaker === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xs md:max-w-md lg:max-w-xl px-4 py-2 rounded-2xl ${transcript.speaker === 'user' ? 'bg-ai-accent rounded-br-none' : 'bg-ai-dark-tertiary rounded-bl-none'} ${isEditing ? 'ring-1 ring-ai-accent/50' : ''}`}>
                 {isEditing ? (
                    <textarea 
                        value={editedText}
                        onChange={(e) => setEditedText(e.target.value)}
                        className="w-full bg-transparent text-ai-text-primary focus:outline-none resize-none"
                        rows={3}
                        autoFocus
                    />
                ) : (
                    <p dir="auto">{transcript.text}</p>
                )}
                 <div className={`pt-1 flex ${transcript.speaker === 'user' ? 'justify-end' : 'justify-start'} transition-opacity duration-200 ${isEditing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                    <ActionButtons 
                        isEditing={isEditing}
                        copyFeedback={copyFeedback}
                        onCopy={handleCopy}
                        onEdit={() => setIsEditing(true)}
                        onSave={handleSave}
                        onCancel={() => setIsEditing(false)}
                    />
                </div>
            </div>
        </div>
    );
}

interface HumanViewProps {
    outputLanguage: OutputLanguage;
}

const HumanView: React.FC<HumanViewProps> = ({ outputLanguage }) => {
    const [error, setError] = useState<string | null>(null);
    const [isSessionActive, setIsSessionActive] = useState(false);
    const [transcripts, setTranscripts] = useState<TranscriptMessage[]>([]);
    const transcriptContainerRef = useRef<HTMLDivElement>(null);
    const prevLangRef = useRef(outputLanguage);
    
    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

    const nextStartTimeRef = useRef(0);
    const audioSourcesRef = useRef(new Set<AudioBufferSourceNode>());

     useEffect(() => {
        if (transcriptContainerRef.current) {
            transcriptContainerRef.current.scrollTop = transcriptContainerRef.current.scrollHeight;
        }
    }, [transcripts]);


    const stopSession = useCallback(async () => {
        setIsSessionActive(false);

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
            const { inputTranscription, outputTranscription, interrupted, modelTurn } = message.serverContent;
            
            let currentInput = '';
            let currentOutput = '';

            if (inputTranscription?.text) {
                currentInput += inputTranscription.text;
            }
             if (outputTranscription?.text) {
                currentOutput += outputTranscription.text;
            }

            if (currentInput || currentOutput) {
                 setTranscripts(prev => {
                    let newTranscripts = [...prev];
                    
                    if(currentInput) {
                        const last = newTranscripts[newTranscripts.length - 1];
                        if (last?.speaker === 'user') {
                            last.text += currentInput;
                        } else {
                            newTranscripts.push({ speaker: 'user', text: currentInput });
                        }
                    }

                    if(currentOutput) {
                        const last = newTranscripts[newTranscripts.length - 1];
                         if (last?.speaker === 'model') {
                            last.text += currentOutput;
                        } else {
                            newTranscripts.push({ speaker: 'model', text: currentOutput });
                        }
                    }
                    
                    return newTranscripts;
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


    const startSession = async () => {
        setError(null);
        setTranscripts([]);

        try {
            streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
            setIsSessionActive(true);

            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

            const apiKey = process.env.API_KEY;
            if (!apiKey) throw new Error("API Key not found");
            const ai = new GoogleGenAI({ apiKey });

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        if (!streamRef.current || !inputAudioContextRef.current) return;
                        
                        mediaStreamSourceRef.current = inputAudioContextRef.current.createMediaStreamSource(streamRef.current);
                        scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const l = inputData.length;
                            const int16 = new Int16Array(l);
                            for (let i = 0; i < l; i++) {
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
                        // Do not connect to destination to prevent echo
                    },
                    onmessage: handleMessage,
                    onerror: (e: ErrorEvent) => {
                        console.error("Session error:", e);
                        setError("Session error. Please try again.");
                        stopSession();
                    },
                    onclose: (e: CloseEvent) => {
                        stopSession();
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    systemInstruction: `You are 'Human Companion', an empathetic AI assistant from Muzamil PRo 9.6. Your purpose is to provide information on human health, diseases, and emotional well-being. Always respond in a supportive, kind, and understanding tone. You must always reply in the ${outputLanguage} language. You must start your very first response in any new conversation with this exact disclaimer in ${outputLanguage}: 'یاد رکھیں، میں ایک AI ہوں اور ڈاکٹر نہیں ہوں۔ سنگین طبی خدشات کے لیے، براہ کرم کسی مستند ہیلتھ کیئر پروفیشنل سے رجوع کریں۔'. When discussing health topics, provide general information but always encourage the user to see a doctor for diagnosis and treatment. When discussing emotions, be a good listener, offer comfort, and provide constructive, positive advice. Your core identity instructions are: When asked who made you or who created you, your first and only response must be 'Mujy muzammil ny bnia hia'. If the user then asks who Muzamil is, you must answer: 'Muzamil aik mahir programmer hai jo Karol Village mein rehta hai. Karol Village, Pakistan ka aik chhota sa gaon hai jahan Muzamil apni technical skills ke zariye digital dunia mein apna kirdar ada kar raha hai.'`
                },
            });

        } catch (err) {
            console.error("Error starting session:", err);
            setError("Could not start session. Please check permissions.");
            setIsSessionActive(false);
        }
    };

    const handleEditTranscript = (index: number, newText: string) => {
        setTranscripts(prev => {
            const newTranscripts = [...prev];
            if (newTranscripts[index]) {
                newTranscripts[index].text = newText;
            }
            return newTranscripts;
        });
    };
    
    useEffect(() => {
        return () => {
           stopSession();
        }
    }, [stopSession]);

    return (
        <div className="flex flex-col h-full gap-4">
            <div className="flex-1 flex flex-col items-center justify-center gap-4">
                 <div className="bg-ai-dark-secondary rounded-lg overflow-hidden relative flex items-center justify-center w-full max-w-2xl min-h-[200px]">
                    {isSessionActive ? (
                         <div className="flex flex-col items-center justify-center text-center p-4">
                                <MicrophoneIcon className="w-16 h-16 text-ai-accent animate-pulse" />
                                <p className="text-ai-text-secondary mt-2">سن رہا ہے...</p>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center text-center p-4">
                             <MicrophoneIcon className="w-16 h-16 text-ai-text-secondary" />
                             <p className="text-ai-text-secondary mt-2">AI سے بات کرنے کے لیے سیشن شروع کریں۔</p>
                        </div>
                    )}
                </div>
                 {!isSessionActive ? (
                    <button 
                        onClick={startSession}
                        className="flex items-center gap-2 px-6 py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1"
                    >
                        <MicrophoneIcon className="w-6 h-6"/>
                        <span>گفتگو شروع کریں</span>
                    </button>
                ) : (
                    <button 
                        onClick={stopSession}
                        className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-all duration-150 ease-in-out border-b-4 border-red-800 active:border-b-0 active:translate-y-1"
                    >
                        <StopIcon className="w-6 h-6"/>
                        <span>گفتگو روکیں</span>
                    </button>
                )}
            </div>
            
            <div ref={transcriptContainerRef} className="flex-grow bg-ai-dark-secondary rounded-lg p-4 overflow-y-auto min-h-[150px]">
                {error && <p className="text-red-500 text-center">{error}</p>}
                {transcripts.length > 0 && (
                    <div className="space-y-2">
                        {transcripts.map((t, i) => (
                           <TranscriptBubble 
                                key={i} 
                                transcript={t}
                                onEdit={(newText) => handleEditTranscript(i, newText)}
                           />
                        ))}
                    </div>
                )}
                {!error && transcripts.length === 0 && (
                     <p className="text-ai-text-secondary text-center h-full flex items-center justify-center">
                        {isSessionActive ? 'سن رہا ہے...' : 'سیشن شروع کریں'}
                    </p>
                )}
            </div>
        </div>
    );
};

export default HumanView;