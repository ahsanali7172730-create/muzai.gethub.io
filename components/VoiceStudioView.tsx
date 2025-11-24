
import React, { useState, useEffect, useRef } from 'react';
import { transcribeAudio, generateSpeechWithVoice } from '../services/geminiService';
import { decode, decodeAudioData } from '../utils/audioUtils';
import Loader from './Loader';

const UploadIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
);
const PlayIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" >
      <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.647c1.295.748 1.295 2.539 0 3.286L7.279 20.99c-1.25.72-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
    </svg>
);
const DownloadIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
);
const XIcon = (props: React.SVGProps<SVGSVGElement>) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"> <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /> </svg> );


const VoiceStudioView: React.FC = () => {
    const [audioFile, setAudioFile] = useState<File | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<{ base64: string; buffer: AudioBuffer | null } | null>(null);
    const [transcribedText, setTranscribedText] = useState<string | null>(null);
    
    const audioContextRef = useRef<AudioContext | null>(null);
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

    useEffect(() => {
        const initializeAudioContext = () => {
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            }
        };
        window.addEventListener('click', initializeAudioContext, { once: true });
        return () => {
            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                audioContextRef.current.close();
            }
        };
    }, []);
    
    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const audio = document.createElement('audio');
            const fileUrl = URL.createObjectURL(file);
            audio.src = fileUrl;
            audio.onloadedmetadata = () => {
                if (audio.duration > 7200) { // 2 hours
                    setError("Audio file is too long. Please select a file up to 2 hours.");
                    setAudioFile(null);
                } else {
                    setAudioFile(file);
                    setError(null);
                    setResult(null);
                    setTranscribedText(null);
                }
                URL.revokeObjectURL(fileUrl);
            };
        }
    };
    
    const handleGenerate = async () => {
        if (!audioFile) {
            setError("Please select an audio file first.");
            return;
        }
        setIsLoading(true);
        setError(null);
        setResult(null);
        setTranscribedText(null);

        try {
            setStatusMessage("Step 1/2: Transcribing audio... (This may take a while for large files)");
            const transcript = await transcribeAudio(audioFile, 'Urdu');
            if (!transcript || transcript.trim().length === 0) {
                throw new Error("Could not transcribe audio. The file may be silent or in an unsupported format.");
            }
            setTranscribedText(transcript);

            setStatusMessage("Step 2/2: Generating high-quality AI voice...");
            // Using 'Muzamil' voice (Fenrir) as the high-quality target voice
            const base64Audio = await generateSpeechWithVoice(transcript, 'Fenrir', 'Urdu', 'normal', 'normal');
            
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            }
            const buffer = await decodeAudioData(decode(base64Audio), audioContextRef.current, 24000, 1);
            setResult({ base64: base64Audio, buffer });

        } catch (e) {
            const err = e as Error;
            setError(err.message || 'An unknown error occurred.');
            console.error(e);
        } finally {
            setIsLoading(false);
            setStatusMessage('');
        }
    };

    const handlePlay = () => {
        if (!result?.buffer || !audioContextRef.current) return;
        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume();
        }
        if (audioSourceRef.current) {
            audioSourceRef.current.stop();
        }
        const source = audioContextRef.current.createBufferSource();
        source.buffer = result.buffer;
        source.connect(audioContextRef.current.destination);
        source.start();
        audioSourceRef.current = source;
    };
    
    const handleDownload = () => {
        if (!result?.base64) return;
        const audioBytes = decode(result.base64);
        const wavHeader = new Uint8Array(44);
        const dataView = new DataView(wavHeader.buffer);
        // ... (standard WAV header generation)
        const sampleRate = 24000, numChannels = 1, bitsPerSample = 16;
        dataView.setUint32(0, 1380533830, false); // "RIFF"
        dataView.setUint32(4, 36 + audioBytes.length, true); // file size
        dataView.setUint32(8, 1463899717, false); // "WAVE"
        dataView.setUint32(12, 1718449184, false); // "fmt "
        dataView.setUint32(16, 16, true); dataView.setUint16(20, 1, true);
        dataView.setUint16(22, numChannels, true); dataView.setUint32(24, sampleRate, true);
        dataView.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
        dataView.setUint16(32, numChannels * (bitsPerSample / 8), true);
        dataView.setUint16(34, bitsPerSample, true);
        dataView.setUint32(36, 1684108385, false); // "data"
        dataView.setUint32(40, audioBytes.length, true);

        const audioBlob = new Blob([wavHeader, audioBytes], { type: 'audio/wav' });
        const url = URL.createObjectURL(audioBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `voice-studio-output.wav`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="flex flex-col h-full gap-4">
            <h2 className="text-lg font-semibold text-center">Voice Studio</h2>
            <p className="text-sm text-ai-text-secondary text-center -mt-2">Upload a long audio file to convert its speech into a high-quality AI voice.</p>

            <div className="bg-ai-dark-secondary p-4 rounded-lg flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                    {audioFile ? (
                        <div className="w-full flex items-center justify-between p-3 bg-ai-dark-tertiary rounded-lg">
                            <span className="text-sm text-ai-text-primary truncate">{audioFile.name}</span>
                            <button onClick={() => setAudioFile(null)} disabled={isLoading}>
                                <XIcon className="w-5 h-5 text-ai-text-secondary hover:text-white" />
                            </button>
                        </div>
                    ) : (
                        <label className={`w-full flex items-center justify-center gap-2 px-6 py-4 bg-ai-dark-tertiary border-2 border-dashed border-ai-dark-tertiary text-white font-bold rounded-lg transition-colors ${isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:border-ai-accent cursor-pointer'}`}>
                            <UploadIcon className="w-6 h-6" />
                            <span>Select Audio File (Up to 2 hours)</span>
                            <input type="file" accept="audio/*" onChange={handleFileChange} className="hidden" disabled={isLoading} />
                        </label>
                    )}
                </div>
                <button
                    onClick={handleGenerate}
                    disabled={isLoading || !audioFile}
                    className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
                >
                    {isLoading ? 'Processing...' : 'Generate Voice Clone'}
                </button>
            </div>
            
            <div className="flex-1 bg-ai-dark-secondary rounded-lg p-4 flex flex-col items-center justify-center min-h-[200px]">
                {isLoading ? (
                    <div className="text-center">
                        <Loader />
                        <p className="mt-4 text-ai-text-secondary">{statusMessage}</p>
                    </div>
                ) : error ? (
                    <p className="text-red-500 text-center">{error}</p>
                ) : result ? (
                    <div className="w-full flex flex-col items-center gap-4">
                        <h3 className="text-lg font-semibold">Generation Complete!</h3>
                        <div className="w-full flex items-center justify-center gap-4">
                             <button 
                                onClick={handlePlay} 
                                aria-label="Play generated audio"
                                className="flex items-center justify-center w-16 h-16 bg-ai-accent rounded-full text-white transition-transform duration-150 active:scale-95"
                            >
                                <PlayIcon className="w-8 h-8" />
                            </button>
                             <button
                                onClick={handleDownload}
                                className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-all duration-150 ease-in-out border-b-4 border-emerald-800 active:border-b-0 active:translate-y-1"
                            >
                                <DownloadIcon className="w-5 h-5"/>
                                <span>Download (WAV)</span>
                            </button>
                        </div>
                        {transcribedText && (
                            <div className="w-full mt-4">
                                <h4 className="text-sm font-semibold text-ai-text-secondary mb-1">Transcribed Text:</h4>
                                <div className="bg-ai-dark-tertiary p-2 rounded-md text-xs text-ai-text-secondary max-h-24 overflow-y-auto">
                                    {transcribedText}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <p className="text-ai-text-secondary text-center">Your generated audio will appear here.</p>
                )}
            </div>
        </div>
    );
};

export default VoiceStudioView;
