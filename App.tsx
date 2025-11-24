import React, { useState, useEffect, useRef } from 'react';
import type { ViewID, OutputLanguage } from './types';
import Header from './components/Header';
import HomeView from './components/HomeView';
import ChatView from './components/ChatView';
import ImageGeneratorView from './components/ImageGeneratorView';
import SummarizerView from './components/SummarizerView';
import CodeGeneratorView from './components/CodeGeneratorView';
import VisionView from './components/VisionView';
import LoginView from './components/LoginView';
import DrawerView from './components/DrawerView';
import ScheduleView from './components/ScheduleView';
import AppBuilderView from './components/AppBuilderView';
import StoryWriterView from './components/StoryWriterView';
import LanguageTutorView from './components/LanguageTutorView';
import FitnessCoachView from './components/FitnessCoachView';
import DreamInterpreterView from './components/DreamInterpreterView';
import RecipeGeneratorView from './components/RecipeGeneratorView';
import TranscriberView from './components/TranscriberView';
import TTSView from './components/TTSView';
import VideoAnalyzerView from './components/VideoAnalyzerView';
import LocalExpertView from './components/LocalExpertView';
import VideoTranscriberView from './components/VideoTranscriberView';
import VideoSubtitleView from './components/VideoSubtitleView';
import HumanView from './components/HumanView';
import VoiceLabView from './components/VoiceLabView';
import Sidebar from './components/Sidebar';
import TalkingPictureView from './components/TalkingPictureView';
import LipSyncVideoView from './components/LipSyncVideoView';
import VideoGeneratorView from './components/VideoGeneratorView';
import AvatarGeneratorView from './components/AvatarGeneratorView';
import FinanceTrackerView from './components/FinanceTrackerView';
import VoiceStudioView from './components/VoiceStudioView';

const RECENT_ACTIVITY_KEY = 'muzamilpro96_recent_activity';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewID>('home');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 768);
  const [outputLanguage, setOutputLanguage] = useState<OutputLanguage>('Urdu');
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);


  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 768) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };
    window.addEventListener('resize', handleResize);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);
  
  const handleInstallClick = async () => {
    if (!installPrompt) return;
    
    // Type assertion to access the prompt method
    const promptEvent = installPrompt as any;
    await promptEvent.prompt();
    
    // Wait for the user to respond to the prompt
    const { outcome } = await promptEvent.userChoice;
    
    // We've used the prompt, and can't use it again, throw it away
    setInstallPrompt(null);
  };

  const handleNavigate = (view: ViewID) => {
    setCurrentView(view);
    if (window.innerWidth <= 768) {
      setIsSidebarOpen(false);
    }

    // Track recent activity
    if (view !== 'home') {
        try {
            const recentJSON = localStorage.getItem(RECENT_ACTIVITY_KEY);
            let recent: ViewID[] = recentJSON ? JSON.parse(recentJSON) : [];
            
            // Remove if already exists to move it to the front
            recent = recent.filter(v => v !== view);

            // Add to the front
            recent.unshift(view);

            // Keep only the last 10
            const updatedRecent = recent.slice(0, 10);

            localStorage.setItem(RECENT_ACTIVITY_KEY, JSON.stringify(updatedRecent));
        } catch (e) {
            console.error("Failed to update recent activity", e);
        }
    }
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case 'home':
        return <HomeView onNavigate={handleNavigate} />;
      case 'chat':
        return <ChatView outputLanguage={outputLanguage} />;
      case 'vision':
        return <VisionView outputLanguage={outputLanguage} />;
      case 'image':
        return <ImageGeneratorView />;
      case 'summarize':
        return <SummarizerView outputLanguage={outputLanguage} />;
      case 'code':
        return <CodeGeneratorView />;
      case 'drawer':
        return <DrawerView />;
      case 'schedule':
        return <ScheduleView />;
      case 'appbuilder':
        return <AppBuilderView outputLanguage={outputLanguage} />;
      case 'story':
        return <StoryWriterView outputLanguage={outputLanguage} />;
      case 'tutor':
        return <LanguageTutorView outputLanguage={outputLanguage} />;
      case 'fitness':
        return <FitnessCoachView outputLanguage={outputLanguage} />;
      case 'dream':
        return <DreamInterpreterView outputLanguage={outputLanguage} />;
      case 'recipe':
        return <RecipeGeneratorView outputLanguage={outputLanguage} />;
      case 'finance':
        return <FinanceTrackerView />;
      case 'transcriber':
        return <TranscriberView outputLanguage={outputLanguage} />;
      case 'tts':
        return <TTSView />;
      case 'videoanalyzer':
        return <VideoAnalyzerView outputLanguage={outputLanguage} />;
      case 'localexpert':
        return <LocalExpertView outputLanguage={outputLanguage} />;
      case 'videotranscriber':
        return <VideoTranscriberView outputLanguage={outputLanguage} />;
      case 'videosubtitle':
        return <VideoSubtitleView />;
      case 'human':
        return <HumanView outputLanguage={outputLanguage} />;
      case 'voicelab':
        return <VoiceLabView />;
      case 'voicestudio':
        return <VoiceStudioView />;
      case 'talkingpicture':
        return <TalkingPictureView />;
      case 'lipsync':
        return <LipSyncVideoView />;
      case 'video':
        return <VideoGeneratorView />;
      case 'avatar':
        return <AvatarGeneratorView />;
      default:
        return <HomeView onNavigate={handleNavigate} />;
    }
  };

  if (!isAuthenticated) {
    return <LoginView onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="h-screen w-screen bg-ai-dark text-ai-text-primary flex font-sans overflow-hidden">
      <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          currentView={currentView}
          onNavigate={handleNavigate}
          outputLanguage={outputLanguage}
          onLanguageChange={setOutputLanguage}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
            currentView={currentView} 
            onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
            showInstallButton={!!installPrompt}
            onInstallClick={handleInstallClick}
        />
        <main className="flex-1 overflow-y-auto p-4">
          {renderCurrentView()}
        </main>
      </div>
    </div>
  );
};

export default App;