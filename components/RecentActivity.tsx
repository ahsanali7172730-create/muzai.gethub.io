import React, { useState, useEffect } from 'react';
import type { ViewID } from '../types';
import { TABS } from '../constants';

interface RecentActivityProps {
  onNavigate: (view: ViewID) => void;
}

const RecentActivity: React.FC<RecentActivityProps> = ({ onNavigate }) => {
    const [recent, setRecent] = useState<ViewID[]>([]);

    useEffect(() => {
        try {
            const recentJSON = localStorage.getItem('muzamilpro96_recent_activity');
            if (recentJSON) {
                setRecent(JSON.parse(recentJSON));
            }
        } catch (e) {
            console.error("Failed to load recent activity", e);
        }
    }, []);

    if (recent.length === 0) {
        return null;
    }

    const recentItems = recent.map(viewId => {
        return TABS.find(tab => tab.id === viewId);
    }).filter((item): item is NonNullable<typeof item> => !!item);

    return (
        <div className="w-full max-w-6xl mx-auto my-6 px-4">
            <h2 className="text-lg font-semibold text-ai-text-primary mb-3 text-left">Recent Activity</h2>
            <div className="flex overflow-x-auto space-x-3 pb-3 -mx-4 px-4">
                {recentItems.map(item => (
                    <button
                        key={item.id}
                        onClick={() => onNavigate(item.id)}
                        className="flex flex-col items-center justify-center gap-2 p-3 bg-ai-dark-secondary rounded-lg hover:bg-ai-dark-tertiary transition-colors w-24 shrink-0"
                    >
                        {/* FIX: Replaced React.cloneElement with a div wrapper to apply custom styles and fix the TypeScript error. */}
                        <div className="w-7 h-7 text-ai-accent">{item.icon}</div>
                        <span className="text-xs text-ai-text-secondary truncate w-full">{item.label}</span>
                    </button>
                ))}
            </div>
        </div>
    );
};

export default RecentActivity;