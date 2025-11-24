

import type { ReactElement } from 'react';

export type ViewID = 'home' | 'chat' | 'vision' | 'image' | 'summarize' | 'code' | 'drawer' | 'schedule' | 'appbuilder' | 'story' | 'tutor' | 'fitness' | 'dream' | 'recipe' | 'transcriber' | 'tts' | 'videoanalyzer' | 'localexpert' | 'videotranscriber' | 'human' | 'voicelab' | 'talkingpicture' | 'lipsync' | 'videosubtitle' | 'video' | 'avatar' | 'finance' | 'voicestudio';

// FIX: Added TabID type to fix missing import in components/BottomNav.tsx.
export type TabID = Exclude<ViewID, 'home'>;

export type OutputLanguage = 'Urdu' | 'Punjabi';

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  sources?: any[];
}

export interface TranscriptMessage {
  speaker: 'user' | 'model';
  text: string;
}

// FIX: Added Tab interface to fix missing import in constants.tsx.
export interface Tab {
  id: TabID;
  label: string;
  icon: ReactElement;
  homeConfig?: {
    label: string;
    icon: ReactElement;
    gradient: string;
  }
}

// FIX: Add ScheduleItem interface to fix missing type in components/ScheduleView.tsx.
export interface ScheduleItem {
  id: string;
  task: string;
  time: string;
}

export interface AppGenerationResult {
  appName: string;
  description: string;
  features: string[];
  uiMockupHtml: string;
  coreLogicJs: string;
  nextSteps: string;
}

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
}