


import React, { useState, useEffect, useRef } from 'react';
import { generateVideo, checkVideoStatus, transcribeAudio } from '../services/geminiService';
import { fileToMimeAndBase64 } from '../utils/blobUtils';
import Loader from './Loader';

// Icons
const MicrophoneIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a3.375 3.375 0 003.375-3.375V11.25a3.375 3.375 0 00-6.75 0v4.125A3.375 3.375 0 0012 18.75z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5v2.25a7.5 7.5 0 01-15 0v-2.25" />
    </svg>
);
const StopIcon = (props: React.SVGProps<SVGSVGElement>) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"> <path fillRule="evenodd" d="M4.5 7.5a3 3 0 013-3h9a3 3 0 013 3v9a3 3 0 01-3-3h-9a3 3 0 01-3-3v-9z" clipRule="evenodd" /> </svg> );
const DownloadIcon = (props: React.SVGProps<SVGSVGElement>) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"> <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /> </svg> );
const UploadIcon = (props: React.SVGProps<SVGSVGElement>) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"> <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /> </svg> );
const XIcon = (props: React.SVGProps<SVGSVGElement>) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"> <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /> </svg> );


const LOADING_MESSAGES = [
    "Sending request to the video model...",
    "Your video is being created. This can take a few minutes...",
    "The AI is working its magic...",
    "Checking on the progress...",
    "Rendering frames...",
    "Almost there..."
];

const VideoGeneratorView: React.FC = () => {
    const [prompt, setPrompt] = useState('A neon hologram of a cat driving at top speed');
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
    const [isRecording, setIsRecording] = useState(false);
    const [isTranscribingFile, setIsTranscribingFile] = useState(false);
    const [apiKeySelected, setApiKeySelected] = useState(false);
    const [uploadedImage, setUploadedImage] = useState<{ url: string; data: string; mimeType: string; } | null>(null);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const loadingIntervalRef = useRef<number | null>(null);

    // API Key Check
    useEffect(() => {
        const checkKey = async () => {
            if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
                setApiKeySelected(true);
            } else {
                setApiKeySelected(false);
            }
        };
        checkKey();
    }, []);

    const handleSelectKey = async () => {
        if (window.aistudio) {
            await window.aistudio.openSelectKey();
            // Assume success to avoid race condition, as per guidelines
            setApiKeySelected(true);
        }
    };
    
    // Cleanup video and image URLs
    useEffect(() => {
        return () => {
            if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
            if (uploadedImage) URL.revokeObjectURL(uploadedImage.url);
        };
    }, [generatedVideoUrl, uploadedImage]);

    // Loading message cycle
    useEffect(() => {
        if (isLoading) {
            setLoadingMessage(LOADING_MESSAGES[0]);
            loadingIntervalRef.current = window.setInterval(() => {
                setLoadingMessage(prev => {
                    const currentIndex = LOADING_MESSAGES.indexOf(prev);
                    const nextIndex = (currentIndex + 1) % LOADING_MESSAGES.length;
                    return LOADING_MESSAGES[nextIndex];
                });
            }, 5000);
        } else {
            if (loadingIntervalRef.current) clearInterval(loadingIntervalRef.current);
        }
        return () => {
            if (loadingIntervalRef.current) clearInterval(loadingIntervalRef.current);
        };
    }, [isLoading]);
    
    const handleStartRecording = async () => {
        setError(null);
        if (isRecording) return;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            mediaRecorderRef.current.ondataavailable = (event) => audioChunksRef.current.push(event.data);
            mediaRecorderRef.current.onstop = async () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                try {
                    setPrompt("Transcribing...");
                    const result = await transcribeAudio(audioBlob);
                    setPrompt(result);
                } catch (e) {
                    console.error(e);
                    setError("Failed to transcribe audio. Please type your prompt.");
                    setPrompt("");
                }
            };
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
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
            setIsRecording(false);
        }
    };
    
    const handleAudioFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setIsTranscribingFile(true);
            setError(null);
            setPrompt('Transcribing audio file...');
            try {
                const result = await transcribeAudio(file);
                setPrompt(result);
            } catch (e) {
                setError('Failed to transcribe audio file.');
                setPrompt('');
            } finally {
                setIsTranscribingFile(false);
                event.target.value = '';
            }
        }
    };
    
    const handleImageFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            try {
                if (uploadedImage) URL.revokeObjectURL(uploadedImage.url);
                const { data, mimeType } = await fileToMimeAndBase64(file);
                const url = URL.createObjectURL(file);
                setUploadedImage({ url, data, mimeType });
            } catch (e) {
                setError('Failed to load image.');
            } finally {
                event.target.value = '';
            }
        }
    };


    const handleGenerate = async () => {
        if (!prompt.trim()) return;

        setIsLoading(true);
        setError(null);
        if(generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
        setGeneratedVideoUrl(null);

        try {
            const imagePayload = uploadedImage ? { imageBytes: uploadedImage.data, mimeType: uploadedImage.mimeType } : undefined;
            let operation = await generateVideo(prompt, imagePayload);

            while (!operation.done) {
                await new Promise(resolve => setTimeout(resolve, 10000));
                operation = await checkVideoStatus(operation);
            }
            
            if (operation.error) {
                throw new Error(operation.error.message || "Video generation failed in operation.");
            }

            const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
            if (!downloadLink) {
                throw new Error("No video URI found in the response.");
            }

            const apiKey = process.env.API_KEY;
            if (!apiKey) throw new Error("API Key not found for downloading video.");
            
            setLoadingMessage("Downloading generated video...");
            const videoResponse = await fetch(`${downloadLink}&key=${apiKey}`);
            if (!videoResponse.ok) {
                const errorText = await videoResponse.text();
                throw new Error(`Failed to download video: ${videoResponse.statusText}. Details: ${errorText}`);
            }
            
            const videoBlob = await videoResponse.blob();
            const videoUrl = URL.createObjectURL(videoBlob);
            setGeneratedVideoUrl(videoUrl);

        } catch (e) {
            // FIX: Argument of type 'unknown' is not assignable to parameter of type 'string'.
            let errorMessage = "An unknown error occurred during video generation.";
            if (e instanceof Error) {
                if (e.message?.includes("Requested entity was not found.")) {
                    errorMessage = "API Key error. Please re-select your API key.";
                    setApiKeySelected(false); // Reset key state
                } else {
                     errorMessage = `Failed to generate video: ${e.message}`;
                }
            }
            setError(errorMessage);
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    if (!apiKeySelected) {
        return (
            <div className="flex flex-col h-full items-center justify-center text-center gap-4 p-4">
                <h2 className="text-xl font-bold">API Key Required for Video Generation</h2>
                <p className="text-ai-text-secondary max-w-md">
                    This feature uses advanced video generation models which require a properly configured API key with billing enabled.
                </p>
                <button onClick={handleSelectKey} className="px-6 py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover transition-colors">
                    Select API Key
                </button>
                <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-sm text-ai-accent hover:underline">
                    Learn more about billing
                </a>
            </div>
        );
    }

    const isBusy = isLoading || isRecording || isTranscribingFile;

    return (
        <div className="flex flex-col h-full gap-4">
             <div className="flex flex-col gap-2">
                <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe the video you want to create..."
                    disabled={isBusy}
                    className="w-full bg-ai-dark-secondary rounded-lg text-ai-text-primary placeholder-ai-text-secondary focus:outline-none focus:ring-2 focus:ring-ai-accent px-4 py-2 resize-none"
                    rows={3}
                />
                 <div className="grid grid-cols-3 gap-2">
                    <button
                        onClick={isRecording ? handleStopRecording : handleStartRecording}
                        disabled={isLoading || isTranscribingFile}
                        className={`p-2 rounded-lg flex items-center justify-center gap-2 text-sm transition-colors ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'bg-ai-dark-tertiary text-ai-text-secondary hover:bg-ai-dark disabled:opacity-50'}`}
                        aria-label={isRecording ? "Stop recording" : "Start recording"}
                    >
                        <MicrophoneIcon className="w-5 h-5" />
                        <span>{isRecording ? 'Recording' : 'Record'}</span>
                    </button>

                    <label className={`p-2 rounded-lg flex items-center justify-center gap-2 text-sm transition-colors bg-ai-dark-tertiary text-ai-text-secondary ${isLoading || isRecording ? 'opacity-50 cursor-not-allowed' : 'hover:bg-ai-dark cursor-pointer'}`}>
                        <UploadIcon className="w-5 h-5" />
                        <span>{isTranscribingFile ? 'Processing...' : 'Audio'}</span>
                        <input type="file" accept="audio/*" onChange={handleAudioFileChange} className="hidden" disabled={isLoading || isRecording}/>
                    </label>

                    <label className={`p-2 rounded-lg flex items-center justify-center gap-2 text-sm transition-colors bg-ai-dark-tertiary text-ai-text-secondary ${isBusy ? 'opacity-50 cursor-not-allowed' : 'hover:bg-ai-dark cursor-pointer'}`}>
                        <UploadIcon className="w-5 h-5" />
                        <span>Image</span>
                         <input type="file" accept="image/*" onChange={handleImageFileChange} className="hidden" disabled={isBusy} />
                    </label>
                </div>
            </div>

            {uploadedImage && (
                <div className="relative w-24 h-24 self-center shrink-0">
                    <img src={uploadedImage.url} className="rounded-lg object-cover w-full h-full" alt="Uploaded preview"/>
                    <button onClick={() => setUploadedImage(null)} className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full p-0.5 shadow-md" aria-label="Remove image">
                        <XIcon className="w-4 h-4" />
                    </button>
                </div>
            )}
            
            <button
                onClick={handleGenerate}
                disabled={isBusy || !prompt.trim()}
                className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
            >
                {isLoading ? 'Generating...' : 'Generate Video'}
            </button>
            
            <div className="flex-1 bg-ai-dark-secondary rounded-lg overflow-hidden flex items-center justify-center relative min-h-[250px]">
                {isLoading && (
                    <div className="text-center">
                        <Loader />
                        <p className="mt-4 text-ai-text-secondary">{loadingMessage}</p>
                    </div>
                )}
                {error && <p className="text-red-500 p-4 text-center">{error}</p>}
                {generatedVideoUrl && !isLoading && (
                    <video src={generatedVideoUrl} controls autoPlay loop className="max-h-full max-w-full" />
                )}
                {!isLoading && !error && !generatedVideoUrl && (
                    <div className="text-center text-ai-text-secondary p-4">
                        <p className="text-lg font-medium">Your generated video will appear here.</p>
                        <p className="text-sm">e.g., "A cinematic shot of a car driving on a rainy night"</p>
                    </div>
                )}
            </div>
            
            {generatedVideoUrl && !isLoading && (
                <a
                    href={generatedVideoUrl}
                    download={`muzamil-pro-video-${Date.now()}.mp4`}
                    className="w-full py-3 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 disabled:bg-ai-dark-tertiary transition-all duration-150 ease-in-out border-b-4 border-emerald-800 active:border-b-0 active:translate-y-1 flex items-center justify-center gap-2"
                >
                    <DownloadIcon className="w-5 h-5" />
                    <span>Download Video</span>
                </a>
            )}
        </div>
    );
};

export default VideoGeneratorView;