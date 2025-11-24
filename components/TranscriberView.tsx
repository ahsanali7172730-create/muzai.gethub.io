import React, { useState, useRef } from 'react';
import { transcribeAudio } from '../services/geminiService';
import EditableOutput from './EditableOutput';
import type { OutputLanguage } from '../types';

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

interface TranscriberViewProps {
  outputLanguage: OutputLanguage;
}

const TranscriberView: React.FC<TranscriberViewProps> = ({ outputLanguage }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [transcription, setTranscription] = useState<string | null>('');
    const [error, setError] = useState<string | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    const handleStartRecording = async () => {
        setError(null);
        setTranscription('');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };
            mediaRecorderRef.current.onstop = handleStop;
            audioChunksRef.current = [];
            mediaRecorderRef.current.start();
            setIsRecording(true);
        } catch (err) {
            console.error("Error accessing microphone:", err);
            setError("Could not access microphone. Please check permissions.");
        }
    };

    const handleStopRecording = () => {
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.stop();
            // Stop mic access
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
        }
    };

    const handleStop = async () => {
        setIsRecording(false);
        setIsLoading(true);
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        try {
            const result = await transcribeAudio(audioBlob, outputLanguage);
            setTranscription(result);
        } catch (e) {
            console.error(e);
            setError("Failed to transcribe audio. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full gap-4">
            <h2 className="text-lg font-semibold text-center">Audio Transcriber</h2>
            <div className="flex flex-col items-center justify-center gap-4">
                {!isRecording ? (
                    <button
                        onClick={handleStartRecording}
                        disabled={isLoading}
                        className="flex items-center gap-2 px-6 py-3 bg-ai-accent text-white font-bold rounded-full hover:bg-ai-accent-hover transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:opacity-50"
                    >
                        <MicrophoneIcon className="w-6 h-6" />
                        <span>Start Recording</span>
                    </button>
                ) : (
                    <button
                        onClick={handleStopRecording}
                        className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-bold rounded-full hover:bg-red-700 transition-all duration-150 ease-in-out border-b-4 border-red-800 active:border-b-0 active:translate-y-1 animate-pulse"
                    >
                        <StopIcon className="w-6 h-6" />
                        <span>Stop Recording</span>
                    </button>
                )}
            </div>
             <div className="flex-1 group">
                <EditableOutput 
                    content={transcription}
                    setContent={(newContent) => setTranscription(newContent)}
                    isLoading={isLoading}
                    error={error}
                    placeholder="Your transcription will appear here."
                />
            </div>
        </div>
    );
};

export default TranscriberView;