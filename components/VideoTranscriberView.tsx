import React, { useState, useEffect } from 'react';
import { transcribeVideo } from '../services/geminiService';
import EditableOutput from './EditableOutput';
import type { OutputLanguage } from '../types';

interface VideoTranscriberViewProps {
  outputLanguage: OutputLanguage;
}

const VideoTranscriberView: React.FC<VideoTranscriberViewProps> = ({ outputLanguage }) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setVideoFile(file);
      setTranscription(null);
      setError(null);
      const url = URL.createObjectURL(file);
      setVideoPreviewUrl(url);
    }
  };

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

  const handleTranscribe = async () => {
    if (!videoFile) {
      setError("Please select a video file first.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setTranscription(null);

    try {
      const result = await transcribeVideo(videoFile, outputLanguage);
      setTranscription(result);
    } catch (e) {
      setError('Failed to transcribe video. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const placeholder = videoFile ? 'Click the button above to transcribe the video.' : 'Transcription will appear here.';

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex-1 bg-ai-dark-secondary rounded-lg overflow-hidden flex items-center justify-center relative">
        {!videoPreviewUrl ? (
          <div className="text-center text-ai-text-secondary p-4">
            <label htmlFor="video-upload" className="cursor-pointer bg-ai-accent hover:bg-ai-accent-hover text-white font-bold py-2 px-4 rounded-lg">
                Select a Video
            </label>
            <input id="video-upload" type="file" accept="video/*" onChange={handleFileChange} className="hidden" />
          </div>
        ) : (
          <>
            <video src={videoPreviewUrl} controls className="max-h-full max-w-full" />
            <label htmlFor="video-upload" className="absolute top-2 right-2 cursor-pointer bg-ai-dark-tertiary/80 hover:bg-ai-dark-tertiary text-white font-bold py-1 px-3 rounded-lg text-sm">
                Change Video
            </label>
             <input id="video-upload" type="file" accept="video/*" onChange={handleFileChange} className="hidden" />
          </>
        )}
      </div>
      
      <button
        onClick={handleTranscribe}
        disabled={isLoading || !videoFile}
        className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
      >
        {isLoading ? 'Transcribing...' : 'Transcribe Video'}
      </button>

      <div className="flex-1 group">
         <EditableOutput 
            content={transcription}
            setContent={setTranscription}
            isLoading={isLoading}
            error={error}
            placeholder={placeholder}
        />
      </div>
    </div>
  );
};

export default VideoTranscriberView;