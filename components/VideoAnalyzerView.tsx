import React, { useState, useEffect } from 'react';
import { analyzeVideo, checkForCopyright } from '../services/geminiService';
import InputBar from './InputBar';
import EditableOutput from './EditableOutput';
import type { OutputLanguage } from '../types';

const ShieldCheckIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.286zm0 13.036h.008v.008h-.008v-.008z" />
    </svg>
);

interface VideoAnalyzerViewProps {
  outputLanguage: OutputLanguage;
}

const VideoAnalyzerView: React.FC<VideoAnalyzerViewProps> = ({ outputLanguage }) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setVideoFile(file);
      setAnalysis(null);
      setError(null);
      // Create a URL for video preview
      const url = URL.createObjectURL(file);
      setVideoPreviewUrl(url);
    }
  };

  useEffect(() => {
    // Clean up the object URL when the component unmounts or the file changes
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

  const handleAnalyze = async (prompt: string) => {
    if (!videoFile) {
      setError("Please select a video file first.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setAnalysis(null);

    try {
      const result = await analyzeVideo(videoFile, prompt, outputLanguage);
      setAnalysis(result);
    } catch (e) {
      setError('Failed to analyze video. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleCopyrightCheck = async () => {
    if (!videoFile) {
      setError("Please select a video file first.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setAnalysis(null);

    try {
      const result = await checkForCopyright(videoFile, outputLanguage);
      setAnalysis(result);
    } catch (e) {
      setError('Failed to check for copyright. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const placeholder = videoFile ? 'Ask a question about the video or check for copyright risk.' : 'Analysis will appear here.';

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex flex-col gap-2 p-2">
        <InputBar 
            onSend={handleAnalyze} 
            placeholder="Ask a question about the video..." 
            isLoading={isLoading} 
            disabled={!videoFile}
        />
        <button
          onClick={handleCopyrightCheck}
          disabled={isLoading || !videoFile}
          className="w-full py-2 px-4 bg-ai-dark-tertiary text-white font-semibold rounded-lg hover:bg-slate-600 disabled:bg-ai-dark-secondary disabled:cursor-not-allowed transition-all duration-150 ease-in-out flex items-center justify-center gap-2"
        >
          <ShieldCheckIcon className="w-5 h-5" />
          <span>Check for YouTube Copyright Risk</span>
        </button>
      </div>

      <div className="flex-1 bg-ai-dark-secondary rounded-lg overflow-hidden flex items-center justify-center">
        {!videoPreviewUrl ? (
          <div className="text-center text-ai-text-secondary p-4">
            <label htmlFor="video-upload" className="cursor-pointer bg-ai-accent hover:bg-ai-accent-hover text-white font-bold py-2 px-4 rounded-lg">
                Select a Video
            </label>
            <input id="video-upload" type="file" accept="video/*" onChange={handleFileChange} className="hidden" />
          </div>
        ) : (
          <video src={videoPreviewUrl} controls className="max-h-full max-w-full" />
        )}
      </div>
      <div className="flex-1 group">
         <EditableOutput
            content={analysis}
            setContent={setAnalysis}
            isLoading={isLoading}
            error={error}
            placeholder={placeholder}
        />
      </div>
    </div>
  );
};

export default VideoAnalyzerView;