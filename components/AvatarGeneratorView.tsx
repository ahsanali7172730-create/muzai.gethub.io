
import React, { useState } from 'react';
import { editImage } from '../services/geminiService';
import Loader from './Loader';

const UploadIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
);

const AvatarGeneratorView: React.FC = () => {
    const [originalImage, setOriginalImage] = useState<{ url: string; data: string; mimeType: string; } | null>(null);
    const [prompt, setPrompt] = useState('Turn this into a professional-looking avatar for a social media profile.');
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fileToDataUrl = (file: File): Promise<{ data: string, mimeType: string }> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                const [header, data] = result.split(',');
                const mimeType = header.match(/:(.*?);/)?.[1];
                if (data && mimeType) {
                    resolve({ data, mimeType });
                } else {
                    reject(new Error("Invalid file format"));
                }
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    };
    
    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setGeneratedImage(null);
            setError(null);
            const url = URL.createObjectURL(file);
            try {
                const { data, mimeType } = await fileToDataUrl(file);
                setOriginalImage({ url, data, mimeType });
            } catch (e) {
                setError("Could not read the selected file. Please try another image.");
                console.error(e);
            }
        }
    };

    const handleGenerate = async () => {
        if (!originalImage || !prompt.trim()) {
            setError('Please upload an image and provide a prompt.');
            return;
        }
        setIsLoading(true);
        setError(null);
        setGeneratedImage(null);

        try {
            const resultUrl = await editImage(originalImage.data, originalImage.mimeType, prompt);
            setGeneratedImage(resultUrl);
        } catch (e) {
            setError('Failed to generate avatar. The model may not be suitable for this type of image editing.');
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    const ImagePlaceholder: React.FC<{ children: React.ReactNode }> = ({ children }) => (
        <div className="flex-1 bg-ai-dark-secondary rounded-lg overflow-hidden flex items-center justify-center relative aspect-square p-2">
            {children}
        </div>
    );
    
    return (
        <div className="flex flex-col h-full gap-4">
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                <ImagePlaceholder>
                    {!originalImage ? (
                        <div className="text-center text-ai-text-secondary p-4 w-full h-full">
                            <label htmlFor="image-upload" className="cursor-pointer flex flex-col items-center justify-center w-full h-full border-2 border-dashed border-ai-dark-tertiary rounded-lg p-4 hover:bg-ai-dark-tertiary/50 transition-colors">
                                <UploadIcon className="w-12 h-12 mb-2" />
                                <span className="font-semibold">Upload an Image</span>
                                <span className="text-xs">Click here to select your photo</span>
                            </label>
                            <input id="image-upload" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                        </div>
                    ) : (
                        <img src={originalImage.url} alt="Original" className="object-contain max-h-full max-w-full" />
                    )}
                </ImagePlaceholder>
                
                <ImagePlaceholder>
                     {isLoading && <Loader />}
                     {error && <p className="text-red-500 p-4 text-center">{error}</p>}
                     {generatedImage && (
                        <img src={generatedImage} alt="Generated Avatar" className="object-contain max-h-full max-w-full" />
                     )}
                     {!isLoading && !error && !generatedImage && (
                        <div className="text-center text-ai-text-secondary p-4">
                            <p className="text-lg font-medium">Your new avatar will appear here.</p>
                        </div>
                     )}
                </ImagePlaceholder>
            </div>
            
            <div className="flex flex-col gap-2">
                <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe the avatar style you want..."
                    className="w-full h-20 p-3 bg-ai-dark-secondary text-ai-text-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-ai-accent resize-none"
                    disabled={isLoading}
                />
                <button
                    onClick={handleGenerate}
                    disabled={isLoading || !originalImage}
                    className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
                >
                    {isLoading ? 'Generating...' : 'Generate Avatar'}
                </button>
            </div>
        </div>
    );
};

export default AvatarGeneratorView;
