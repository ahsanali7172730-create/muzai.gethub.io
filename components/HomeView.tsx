

import React from 'react';
import type { ViewID } from '../types';
import { TABS } from '../constants';
import RecentActivity from './RecentActivity';


// SVG Components for icons to match the design
const Logo = () => (
    <svg className="w-24 h-24 text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.7)]" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
        <path d="M9.42169 3.00015C10.0815 3.00015 10.6558 3.44788 10.8143 4.0881L12 8.447L13.1857 4.0881C13.3442 3.44788 13.9185 3.00015 14.5783 3.00015H17.6667C18.8875 3.00015 19.7123 4.22104 19.1558 5.28913L13.2183 15.7111C12.5484 16.9242 11.4516 16.9242 10.7817 15.7111L4.84419 5.28913C4.28766 4.22104 5.11252 3.00015 6.33333 3.00015H9.42169Z"/>
        <path d="M6.33267 20.9999C5.46203 20.9999 4.86835 20.2503 5.09914 19.4123L8.14689 8.44755L5.09914 19.4123C4.86835 20.2503 5.46203 20.9999 6.33267 20.9999H17.6673C18.538 20.9999 19.1316 20.2503 18.9009 19.4123L15.8531 8.44755L18.9009 19.4123C19.1316 20.2503 18.538 20.9999 17.6673 20.9999H6.33267Z"/>
    </svg>
);
const MicrophoneIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a3.375 3.375 0 003.375-3.375V11.25a3.375 3.375 0 00-6.75 0v4.125A3.375 3.375 0 0012 18.75zM19.5 10.5v2.25a7.5 7.5 0 01-15 0v-2.25" /></svg>);

interface HomeViewProps {
  onNavigate: (view: ViewID) => void;
}

const HomeView: React.FC<HomeViewProps> = ({ onNavigate }) => {
    const displayItems = TABS
        .filter(tab => tab.homeConfig)
        .map(tab => ({
            id: tab.id,
            label: tab.homeConfig!.label,
            icon: tab.homeConfig!.icon,
            gradient: tab.homeConfig!.gradient,
        }));

    return (
        <div className="flex flex-col h-full items-center justify-start text-center overflow-y-auto">
            {/* Top part: Logo, Title */}
            <div className="flex flex-col items-center shrink-0 mt-6">
                <Logo />
                <h1 className="text-4xl sm:text-5xl font-bold mt-4 text-ai-text-primary">Muzamil <span className="text-cyan-400">PRO</span></h1>
                <span className="bg-cyan-400 text-ai-dark font-bold text-xs rounded-full px-3 py-1 mt-2">9.6</span>
            </div>

            {/* Middle part: Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-6 w-full max-w-6xl mx-auto my-6 px-4">
                {displayItems.map(item => (
                    <button key={item.id} onClick={() => onNavigate(item.id as ViewID)} className="flex flex-col items-center gap-2 group focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-lg">
                        <div className={`relative aspect-square rounded-3xl flex items-center justify-center w-full bg-gradient-to-br ${item.gradient} group-hover:scale-105 group-active:scale-95 transition-transform duration-150 shadow-lg shadow-black/30`}>
                            <div className="absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/20"></div>
                            {item.icon}
                        </div>
                        <span className="text-xs text-ai-text-secondary font-medium text-center">{item.label}</span>
                    </button>
                ))}
            </div>

            <RecentActivity onNavigate={onNavigate} />

            {/* Bottom part: Voice Command */}
            <div className="flex flex-col items-center shrink-0 mb-6">
                <button onClick={() => onNavigate('vision')} className="bg-white text-black rounded-full px-8 py-3 text-sm font-semibold hover:bg-gray-200 active:bg-gray-300 transition-colors shadow-lg">
                    Voice Command
                </button>
                <button onClick={() => onNavigate('vision')} className="mt-4 text-ai-text-secondary hover:text-white transition-colors" aria-label="Voice Command">
                    <MicrophoneIcon />
                </button>
            </div>
        </div>
    );
}

export default HomeView;