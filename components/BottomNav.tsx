
import React from 'react';
import { TABS } from '../constants';
import type { TabID } from '../types';

interface BottomNavProps {
  activeTab: TabID;
  setActiveTab: (tab: TabID) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeTab, setActiveTab }) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-ai-dark-secondary shadow-lg z-10 border-t border-ai-dark-tertiary">
      <div className="flex justify-around max-w-md mx-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center w-full pt-3 pb-2 transition-colors duration-200 ${
              activeTab === tab.id ? 'text-ai-accent' : 'text-ai-text-secondary hover:text-ai-text-primary'
            }`}
          >
            {tab.icon}
            <span className="text-xs mt-1">{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
