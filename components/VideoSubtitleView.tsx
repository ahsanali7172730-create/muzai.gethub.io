
import React, { useState, useEffect } from 'react';
import { generateSubtitles } from '../services/geminiService';
import EditableOutput from './EditableOutput';

const DownloadIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
);


const VideoSubtitleView: React.FC = () => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [srtContent, setSrtContent] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setVideoFile(file);
      setSrtContent(null);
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

  const handleGenerate = async () => {
    if (!videoFile) {
      setError("Please select a video file first.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setSrtContent(null);

    try {
      const result = await generateSubtitles(videoFile);
      setSrtContent(result);
    } catch (e) {
      setError('Failed to generate subtitles. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleDownload = () => {
      if(!srtContent) return;

      const blob = new Blob([srtContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'subtitles.srt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
  };

  const placeholder = videoFile ? 'Click the button above to generate subtitles.' : 'Subtitles will appear here in SRT format.';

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
        onClick={handleGenerate}
        disabled={isLoading || !videoFile}
        className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
      >
        {isLoading ? 'Generating...' : 'Generate Subtitles'}
      </button>

      <div className="flex-1 group">
         <EditableOutput 
            content={srtContent}
            setContent={setSrtContent}
            isLoading={isLoading}
            error={error}
            placeholder={placeholder}
            isCode={true}
        />
      </div>

       {srtContent && !isLoading && (
            <button
                onClick={handleDownload}
                className="w-full py-3 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-all duration-150 ease-in-out border-b-4 border-emerald-800 active:border-b-0 active:translate-y-1 flex items-center justify-center gap-2"
            >
                <DownloadIcon className="w-5 h-5" />
                <span>Download .srt File</span>
            </button>
        )}
    </div>
  );
};

export default VideoSubtitleView;