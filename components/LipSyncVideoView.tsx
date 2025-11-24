



import React, { useState, useEffect, useRef } from 'react';
import { generateVideo, checkVideoStatus, transcribeAudio } from '../services/geminiService';
import { fileToMimeAndBase64 } from '../utils/blobUtils';
import Loader from './Loader';

// Icons
const DownloadIcon = (props: React.SVGProps<SVGSVGElement>) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"> <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /> </svg> );
const UploadIcon = (props: React.SVGProps<SVGSVGElement>) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"> <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /> </svg> );
const XIcon = (props: React.SVGProps<SVGSVGElement>) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"> <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /> </svg> );

const LOADING_MESSAGES = [
    "Transcribing your audio...",
    "Sending request to the video model...",
    "Your video is being created. This can take a few minutes...",
    "The AI is working its magic...",
    "Checking on the progress...",
    "Rendering frames...",
    "Almost there..."
];

type AvatarStyle = 'realistic' | 'cartoon' | 'professional';

const LipSyncVideoView: React.FC = () => {
    const [audioFile, setAudioFile] = useState<File | null>(null);
    const [style, setStyle] = useState<AvatarStyle>('realistic');
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
    const [apiKeySelected, setApiKeySelected] = useState(false);
    const [uploadedImage, setUploadedImage] = useState<{ url: string; data: string; mimeType: string; } | null>(null);
    
    const loadingIntervalRef = useRef<number | null>(null);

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
    
    useEffect(() => {
        return () => {
            if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
            if (uploadedImage) URL.revokeObjectURL(uploadedImage.url);
        };
    }, [generatedVideoUrl, uploadedImage]);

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

    const handleSelectKey = async () => {
        if (window.aistudio) {
            await window.aistudio.openSelectKey();
            setApiKeySelected(true);
        }
    };
    
    const handleAudioFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const audio = document.createElement('audio');
            const fileUrl = URL.createObjectURL(file);
            audio.src = fileUrl;
            audio.onloadedmetadata = () => {
                if (audio.duration > 240) { // 4 minutes
                    setError("Audio file is too long. Please select a file up to 4 minutes.");
                    setAudioFile(null);
                } else {
                    setAudioFile(file);
                    setError(null);
                }
                URL.revokeObjectURL(fileUrl);
            };
            audio.onerror = () => {
                setError("Could not read audio file metadata.");
                URL.revokeObjectURL(fileUrl);
            };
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
                setError(null);
            } catch (e) {
                setError('Failed to load image.');
            } finally {
                event.target.value = '';
            }
        }
    };

    const handleGenerate = async () => {
        if (!audioFile) {
            setError("Please upload an audio file first.");
            return;
        }

        setIsLoading(true);
        setError(null);
        if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
        setGeneratedVideoUrl(null);

        try {
            setLoadingMessage("Transcribing audio...");
            const transcribedText = await transcribeAudio(audioFile);
            if (!transcribedText || !transcribedText.trim()) {
                throw new Error("Could not understand the audio. The file might be silent.");
            }

            setLoadingMessage("Constructing video prompt...");
            const imagePayload = uploadedImage ? { imageBytes: uploadedImage.data, mimeType: uploadedImage.mimeType } : undefined;
            let finalPrompt = '';
    
            if (uploadedImage) {
                finalPrompt = `Animate this person to speak the following words naturally, with lip movements synced to the audio. The background should remain similar to the original image. The person is saying: "${transcribedText}"`;
            } else {
                let styleDescription = '';
                switch(style) {
                    case 'realistic':
                        styleDescription = 'A realistic human avatar, confident and friendly, like a district guide explaining information, with a clean, soft gradient background.';
                        break;
                    case 'cartoon':
                        styleDescription = 'A warm and engaging cartoon-style animated avatar, suitable for educational videos, with a simple, colorful background.';
                        break;
                    case 'professional':
                        styleDescription = 'A professional presenter in formal clothing with a neutral background, with clear eye contact with the camera.';
                        break;
                }
                finalPrompt = `${styleDescription} The avatar must move its lips naturally to be in sync with the audio. It should have subtle head, eye, and facial motions that match the audio’s tone. The video has a polished look with mild lighting. The avatar is speaking the following words: "${transcribedText}"`;
            }

            let operation = await generateVideo(finalPrompt, imagePayload);

            while (!operation.done) {
                await new Promise(resolve => setTimeout(resolve, 10000));
                operation = await checkVideoStatus(operation);
            }
            
            if (operation.error) throw new Error(operation.error.message || "Video generation failed in operation.");

            const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
            if (!downloadLink) throw new Error("No video URI found in the response.");
            
            const apiKey = process.env.API_KEY;
            if (!apiKey) throw new Error("API Key not found for downloading video.");
            
            setLoadingMessage("Downloading generated video...");
            const videoResponse = await fetch(`${downloadLink}&key=${apiKey}`);
            if (!videoResponse.ok) throw new Error(`Failed to download video: ${videoResponse.statusText}`);
            
            const videoBlob = await videoResponse.blob();
            const videoUrl = URL.createObjectURL(videoBlob);
            setGeneratedVideoUrl(videoUrl);

        } catch (e) {
            // FIX: Argument of type 'unknown' is not assignable to parameter of type 'string'.
            let errorMessage = "An unknown error occurred during video generation.";
            if (e instanceof Error) {
                if (e.message?.includes("Requested entity was not found.")) {
                    errorMessage = "API Key error. Please re-select your API key.";
                    setApiKeySelected(false);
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
    
    const StyleButton: React.FC<{id: AvatarStyle, label: string}> = ({id, label}) => (
        <button
            onClick={() => setStyle(id)}
            disabled={isLoading || !!uploadedImage}
            className={`p-3 rounded-lg text-center transition-all duration-150 ease-in-out border-2 ${
                style === id && !uploadedImage 
                ? 'bg-ai-accent/20 border-ai-accent' 
                : 'bg-ai-dark-secondary border-ai-dark-tertiary hover:border-ai-accent/50 disabled:opacity-50'
            }`}
        >
            <p className="font-bold">{label}</p>
        </button>
    );

    return (
        <div className="flex flex-col h-full gap-4">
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
                        <p className="text-lg font-medium">Your lip-synced video will appear here.</p>
                        <p className="text-sm">Upload an audio file to begin.</p>
                    </div>
                )}
            </div>
            
            <div className="flex flex-col gap-3">
                <div>
                  <label className="block text-sm font-medium text-ai-text-secondary mb-2">1. Upload Audio (up to 4 minutes)</label>
                  {audioFile ? (
                     <div className="flex items-center justify-between p-2 bg-ai-dark-secondary rounded-lg">
                        <span className="text-sm text-ai-text-primary truncate">{audioFile.name}</span>
                        <button onClick={() => setAudioFile(null)} disabled={isLoading}>
                            <XIcon className="w-5 h-5 text-ai-text-secondary hover:text-white" />
                        </button>
                     </div>
                  ) : (
                    <label className={`w-full flex items-center justify-center gap-2 px-6 py-3 bg-ai-dark-tertiary text-white font-bold rounded-lg transition-colors ${isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-ai-dark cursor-pointer'}`}>
                        <UploadIcon className="w-6 h-6" />
                        <span>Select Audio File</span>
                        <input type="file" accept="audio/*" onChange={handleAudioFileChange} className="hidden" disabled={isLoading} />
                    </label>
                  )}
                </div>

                <div>
                    <label className="block text-sm font-medium text-ai-text-secondary mb-2">2. Choose Avatar</label>
                    <div className="p-3 bg-ai-dark-tertiary rounded-lg space-y-3">
                        {uploadedImage ? (
                            <div className="relative w-24 h-24">
                                <img src={uploadedImage.url} className="rounded-lg object-cover w-full h-full" alt="Uploaded for avatar"/>
                                <button onClick={() => setUploadedImage(null)} className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full p-0.5 shadow-md" aria-label="Remove image" disabled={isLoading}>
                                    <XIcon className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <label className={`w-full flex items-center justify-center gap-2 py-2 bg-ai-dark-secondary text-white font-semibold rounded-lg transition-colors text-sm ${isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-ai-dark cursor-pointer'}`}>
                                <UploadIcon className="w-5 h-5" />
                                <span>Upload Image (Optional)</span>
                                <input type="file" accept="image/*" onChange={handleImageFileChange} className="hidden" disabled={isLoading} />
                            </label>
                        )}
                        
                        <p className={`text-xs text-center ${uploadedImage ? 'text-ai-text-secondary/50' : 'text-ai-text-secondary'}`}>
                            {uploadedImage ? 'Using uploaded image. Style selection is disabled.' : 'Or select a generated style below:'}
                        </p>

                        <div className="grid grid-cols-3 gap-2">
                            <StyleButton id="realistic" label="Realistic" />
                            <StyleButton id="cartoon" label="Cartoon" />
                            <StyleButton id="professional" label="Professional" />
                        </div>
                    </div>
                </div>

                 <button
                    onClick={handleGenerate}
                    disabled={isLoading || !audioFile}
                    className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
                >
                    Generate Video
                </button>
            </div>
            
            {generatedVideoUrl && !isLoading && (
                <a
                    href={generatedVideoUrl}
                    download={`muzamil-pro-lipsync-${Date.now()}.mp4`}
                    className="w-full py-3 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-all duration-150 ease-in-out border-b-4 border-emerald-800 active:border-b-0 active:translate-y-1 flex items-center justify-center gap-2"
                >
                    <DownloadIcon className="w-5 h-5" />
                    <span>Download Video</span>
                </a>
            )}
        </div>
    );
};

export default LipSyncVideoView;