

import React from 'react';
import type { ViewID, OutputLanguage } from '../types';
import { TABS } from '../constants';

const Logo = () => (
    <svg className="w-12 h-12 text-cyan-400" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
        <path d="M9.42169 3.00015C10.0815 3.00015 10.6558 3.44788 10.8143 4.0881L12 8.447L13.1857 4.0881C13.3442 3.44788 13.9185 3.00015 14.5783 3.00015H17.6667C18.8875 3.00015 19.7123 4.22104 19.1558 5.28913L13.2183 15.7111C12.5484 16.9242 11.4516 16.9242 10.7817 15.7111L4.84419 5.28913C4.28766 4.22104 5.11252 3.00015 6.33333 3.00015H9.42169Z"/>
        <path d="M6.33267 20.9999C5.46203 20.9999 4.86835 20.2503 5.09914 19.4123L8.14689 8.44755L5.09914 19.4123C4.86835 20.2503 5.46203 20.9999 6.33267 20.9999H17.6673C18.538 20.9999 19.1316 20.2503 18.9009 19.4123L15.8531 8.44755L18.9009 19.4123C19.1316 20.2503 18.538 20.9999 17.6673 20.9999H6.33267Z"/>
    </svg>
);

const HomeIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955a.75.75 0 011.06 0l8.955 8.955M3 10.5v.75a7.5 7.5 0 007.5 7.5h3a7.5 7.5 0 007.5-7.5v-.75m-15 0V21a.75.75 0 00.75.75h13.5a.75.75 0 00.75-.75V10.5" />
    </svg>
);

const CloseIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);


interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
    currentView: ViewID;
    onNavigate: (view: ViewID) => void;
    outputLanguage: OutputLanguage;
    onLanguageChange: (lang: OutputLanguage) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, currentView, onNavigate, outputLanguage, onLanguageChange }) => {
    return (
        <>
            <div 
                className={`fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
                onClick={onClose}
                aria-hidden="true"
            ></div>
            <aside 
                aria-label="Main navigation"
                className={`absolute md:relative flex flex-col bg-ai-dark-secondary h-full w-64 shrink-0 z-30 transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}
            >
                <div className="flex items-center justify-between p-4 border-b border-ai-dark-tertiary">
                    <div className="flex items-center gap-2">
                        <Logo />
                        <h1 className="text-xl font-bold text-ai-text-primary">Muzamil<span className="text-cyan-400">PRO</span></h1>
                    </div>
                    <button onClick={onClose} className="md:hidden p-1 text-ai-text-secondary hover:text-white" aria-label="Close menu">
                        <CloseIcon className="w-6 h-6"/>
                    </button>
                </div>
                <nav className="flex-1 overflow-y-auto p-2 flex flex-col justify-between">
                    <ul className="space-y-1">
                        <li>
                            <button
                                onClick={() => onNavigate('home')}
                                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                                    currentView === 'home' ? 'bg-ai-accent text-white' : 'text-ai-text-secondary hover:bg-ai-dark-tertiary hover:text-ai-text-primary'
                                }`}
                            >
                                <HomeIcon className="w-6 h-6" />
                                <span>Home</span>
                            </button>
                        </li>
                        {TABS.map(tab => (
                            <li key={tab.id}>
                                <button
                                    onClick={() => onNavigate(tab.id)}
                                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                                        currentView === tab.id ? 'bg-ai-accent text-white' : 'text-ai-text-secondary hover:bg-ai-dark-tertiary hover:text-ai-text-primary'
                                    }`}
                                >
                                    {/* FIX: The React.cloneElement call was redundant as the icons passed in TABS already had the required className. It also caused a TypeScript error because the props of the icon ReactElement were not correctly inferred. Rendering the icon directly fixes the error and simplifies the code. */}
                                    {tab.icon}
                                    <span>{tab.label}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                     <div className="p-2 border-t border-ai-dark-tertiary mt-2">
                        <h3 className="px-3 py-2 text-xs font-semibold text-ai-text-secondary uppercase tracking-wider">Output Language</h3>
                        <div className="flex flex-col gap-1">
                            <button 
                                onClick={() => onLanguageChange('Urdu')} 
                                className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                                    outputLanguage === 'Urdu' ? 'bg-ai-accent text-white' : 'text-ai-text-secondary hover:bg-ai-dark-tertiary hover:text-ai-text-primary'
                                }`}
                            >
                                Urdu
                            </button>
                            <button 
                                onClick={() => onLanguageChange('Punjabi')} 
                                className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                                    outputLanguage === 'Punjabi' ? 'bg-ai-accent text-white' : 'text-ai-text-secondary hover:bg-ai-dark-tertiary hover:text-ai-text-primary'
                                }`}
                            >
                                Punjabi
                            </button>
                        </div>
                    </div>
                </nav>
            </aside>
        </>
    );
};

export default Sidebar;