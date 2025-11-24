import React, { useState, useEffect } from 'react';
import type { ViewID } from '../types';

interface HeaderProps {
  currentView: ViewID;
  onToggleSidebar: () => void;
  showInstallButton: boolean;
  onInstallClick: () => void;
}

const MenuIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
    </svg>
);

const DownloadIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
);


const viewTitles: Record<ViewID, string> = {
    home: 'Muzamil PRo 9.6',
    chat: 'AI Assistant',
    vision: 'Talk Muzamil',
    image: 'Image Generator',
    summarize: 'Text Summarizer',
    code: 'Code Generator',
    drawer: 'AI Drawer',
    schedule: 'Time Schedule',
    appbuilder: 'App Builder',
    story: 'Story Writer',
    tutor: 'Language Tutor',
    fitness: 'Fitness Coach',
    dream: 'Dream Interpreter',
    recipe: 'Recipe Generator',
    finance: 'Finance Tracker',
    transcriber: 'Audio Transcriber',
    tts: 'Text to Speech',
    videoanalyzer: 'Video Analyzer',
    localexpert: 'Local Expert',
    videotranscriber: 'Video to Text',
    videosubtitle: 'Video Subtitle',
    human: 'Human Companion',
    voicelab: 'Voice Lab',
    voicestudio: 'Voice Studio',
    talkingpicture: 'Talking Picture',
    lipsync: 'Lip-Sync Video',
    video: 'Video Generator',
    avatar: 'Avatar Generator',
};


const Header: React.FC<HeaderProps> = ({ currentView, onToggleSidebar, showInstallButton, onInstallClick }) => {
  const [title, setTitle] = useState(viewTitles[currentView]);
  const [isContentVisible, setIsContentVisible] = useState(false);

  useEffect(() => {
    // Hide content to start the exit animation
    setIsContentVisible(false);

    // After a delay, update the title and trigger the enter animation
    const timer = setTimeout(() => {
      setTitle(viewTitles[currentView]);
      setIsContentVisible(true);
    }, 150); // This delay should be coordinated with your CSS transition durations

    return () => clearTimeout(timer);
  }, [currentView]);

  return (
    <header className="bg-ai-dark-secondary p-4 shadow-md z-10 flex items-center justify-center relative h-16 shrink-0">
        <button 
            onClick={onToggleSidebar} 
            aria-label="Toggle Menu"
            className={`absolute left-4 p-2 rounded-full hover:bg-ai-dark-tertiary transition-all duration-300 ease-out ${
                isContentVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
            }`}
        >
            <MenuIcon className="w-6 h-6 text-ai-text-primary" />
        </button>
      <h1 
        className={`text-xl font-bold text-center text-ai-text-primary transition-all duration-300 ease-in-out ${
            isContentVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
        }`}
      >
        {title}
      </h1>
      {showInstallButton && (
        <button
            onClick={onInstallClick}
            aria-label="Install App"
            title="Install App"
            className={`absolute right-4 flex items-center gap-2 bg-ai-accent hover:bg-ai-accent-hover text-white font-bold text-xs px-3 py-2 rounded-lg transition-all duration-300 ease-out ${
                 isContentVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
            }`}
        >
            <DownloadIcon className="w-4 h-4"/>
            <span>Install App</span>
        </button>
      )}
    </header>
  );
};

export default Header;