
import React, { useState, useEffect, useRef } from 'react';
import { generateSpeechInLanguage } from '../services/geminiService';
import { decode, decodeAudioData } from '../utils/audioUtils';
import Loader from './Loader';

// Icons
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

const LANGUAGES = ['Urdu', 'Punjabi'];

const TalkingPictureView: React.FC = () => {
    const [image, setImage] = useState<{ url: string } | null>(null);
    const [text, setText] = useState('');
    const [language, setLanguage] = useState(LANGUAGES[0]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [audioData, setAudioData] = useState<{ base64: string; buffer: AudioBuffer | null }>({ base64: '', buffer: null });
    const [isPlaying, setIsPlaying] = useState(false);

    const audioContextRef = useRef<AudioContext | null>(null);
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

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

    useEffect(() => {
        return () => {
            if (image) URL.revokeObjectURL(image.url);
        };
    }, [image]);

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setAudioData({ base64: '', buffer: null });
            setError(null);
            if (image) URL.revokeObjectURL(image.url);
            const url = URL.createObjectURL(file);
            setImage({ url });
        }
    };

    const handleGenerate = async () => {
        if (!text.trim() || !image) {
            setError('Please upload an image and provide text.');
            return;
        }
        setIsLoading(true);
        setError(null);
        setAudioData({ base64: '', buffer: null });
        setIsPlaying(false);
        if (audioSourceRef.current) {
            audioSourceRef.current.stop();
        }

        try {
            const base64Audio = await generateSpeechInLanguage(text, language);
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            }
            const buffer = await decodeAudioData(decode(base64Audio), audioContextRef.current, 24000, 1);
            setAudioData({ base64: base64Audio, buffer: buffer });
        } catch (e) {
            setError('Failed to generate speech. Please try again.');
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    const handlePlay = () => {
        if (!audioData.buffer || !audioContextRef.current) return;

        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume();
        }
        
        if (audioSourceRef.current) {
            audioSourceRef.current.stop();
        }

        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioData.buffer;
        source.connect(audioContextRef.current.destination);
        source.onended = () => setIsPlaying(false);
        source.start();
        audioSourceRef.current = source;
        setIsPlaying(true);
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
        
        dataView.setUint32(0, 1380533830, false);
        dataView.setUint32(4, 36 + audioDataLength, true);
        dataView.setUint32(8, 1463899717, false);
        dataView.setUint32(12, 1718449184, false);
        dataView.setUint32(16, 16, true);
        dataView.setUint16(20, 1, true);
        dataView.setUint16(22, numChannels, true);
        dataView.setUint32(24, sampleRate, true);
        dataView.setUint32(28, byteRate, true);
        dataView.setUint16(32, blockAlign, true);
        dataView.setUint16(34, bitsPerSample, true);
        dataView.setUint32(36, 1684108385, false);
        dataView.setUint32(40, audioDataLength, true);

        const audioBlob = new Blob([wavHeader, audioBytes], { type: 'audio/wav' });
        const url = URL.createObjectURL(audioBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `muzamil-pro-talking-picture.wav`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="flex flex-col h-full gap-4">
            <div className="flex-1 bg-ai-dark-secondary rounded-lg overflow-hidden flex items-center justify-center relative aspect-square">
                {!image ? (
                    <label htmlFor="image-upload" className="cursor-pointer flex flex-col items-center justify-center w-full h-full border-2 border-dashed border-ai-dark-tertiary rounded-lg p-4 hover:bg-ai-dark-tertiary/50 transition-colors">
                        <UploadIcon className="w-12 h-12 mb-2 text-ai-text-secondary" />
                        <span className="font-semibold">Upload a Picture</span>
                        <span className="text-xs text-ai-text-secondary">Click here to select a photo</span>
                    </label>
                ) : (
                    <>
                        <img src={image.url} alt="Uploaded" className="object-contain max-h-full max-w-full" />
                        {audioData.buffer && !isLoading && (
                             <button 
                                onClick={handlePlay} 
                                disabled={isPlaying}
                                aria-label="Play audio"
                                className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 text-white disabled:bg-opacity-50 transition-opacity opacity-0 hover:opacity-100"
                            >
                                <PlayIcon className="w-16 h-16 drop-shadow-lg" />
                            </button>
                        )}
                         <label htmlFor="image-upload" className="absolute top-2 right-2 cursor-pointer bg-ai-dark-tertiary/80 hover:bg-ai-dark-tertiary text-white font-bold py-1 px-3 rounded-lg text-sm">
                            Change
                        </label>
                    </>
                )}
                 <input id="image-upload" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </div>

            <div className="flex flex-col gap-2">
                <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Enter the text for the picture to 'speak'..."
                    className="w-full h-24 p-3 bg-ai-dark-secondary text-ai-text-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-ai-accent resize-none"
                    disabled={isLoading}
                />
                <div className="flex gap-2">
                    <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="flex-1 bg-ai-dark-secondary text-ai-text-primary p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-ai-accent"
                        disabled={isLoading}
                    >
                        {LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}
                    </select>
                    <button
                        onClick={handleGenerate}
                        disabled={isLoading || !image || !text.trim()}
                        className="flex-grow py-3 px-6 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
                    >
                        {isLoading ? <Loader /> : 'Generate Audio'}
                    </button>
                </div>
                {error && <p className="text-red-500 text-center p-1 text-sm">{error}</p>}
            </div>

            {audioData.buffer && !isLoading && (
                <button
                    onClick={handleDownload}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-all duration-150 ease-in-out border-b-4 border-emerald-800 active:border-b-0 active:translate-y-1"
                >
                    <DownloadIcon className="w-5 h-5"/>
                    <span>Download Audio (WAV)</span>
                </button>
            )}
        </div>
    );
};

export default TalkingPictureView;
