import React, { useState } from 'react';
import { generateStory } from '../services/geminiService';
import InputBar from './InputBar';
import EditableOutput from './EditableOutput';
import type { OutputLanguage } from '../types';

interface StoryWriterViewProps {
  outputLanguage: OutputLanguage;
}

const StoryWriterView: React.FC<StoryWriterViewProps> = ({ outputLanguage }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [story, setStory] = useState<string | null>(null);

  const handleGenerate = async (prompt: string) => {
    setIsLoading(true);
    setError(null);
    setStory(null);

    try {
      const result = await generateStory(prompt, outputLanguage);
      setStory(result);
    } catch (e) {
      setError('Failed to write story. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };
  
  const placeholder = (
     <div>
        <p className="text-lg font-medium">Your story will appear here.</p>
        <p className="text-sm">Try "a lost robot in a magical forest"</p>
    </div>
  );

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="p-2">
        <InputBar onSend={handleGenerate} placeholder="Give me a prompt for a story..." isLoading={isLoading} />
      </div>
      <div className="flex-1 group">
         <EditableOutput 
            content={story}
            setContent={setStory}
            isLoading={isLoading}
            error={error}
            placeholder={placeholder}
        />
      </div>
    </div>
  );
};

export default StoryWriterView;