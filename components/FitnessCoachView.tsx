import React, { useState } from 'react';
import { generateFitnessPlan } from '../services/geminiService';
import EditableOutput from './EditableOutput';
import type { OutputLanguage } from '../types';

interface FitnessCoachViewProps {
  outputLanguage: OutputLanguage;
}

const FitnessCoachView: React.FC<FitnessCoachViewProps> = ({ outputLanguage }) => {
  const [inputText, setInputText] = useState('');
  const [plan, setPlan] = useState<string | null>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!inputText.trim()) return;
    setIsLoading(true);
    setError(null);
    setPlan('');

    try {
      const result = await generateFitnessPlan(inputText, outputLanguage);
      setPlan(result);
    } catch (e) {
      setError('Failed to generate fitness plan. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <h2 className="text-lg font-semibold text-center">Fitness Coach</h2>
      <div className="flex-1 flex flex-col gap-4">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Describe your fitness goals, current level, available equipment, and any limitations..."
          className="w-full h-32 p-3 bg-ai-dark-secondary text-ai-text-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-ai-accent resize-none"
          disabled={isLoading}
        />
        <button
          onClick={handleGenerate}
          disabled={isLoading || !inputText.trim()}
          className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
        >
          {isLoading ? 'Generating...' : 'Get My Plan'}
        </button>
      </div>
       <div className="flex-1 group">
        <EditableOutput 
            content={plan}
            setContent={(newContent) => setPlan(newContent)}
            isLoading={isLoading}
            error={error}
            placeholder="Your personalized fitness plan will appear here."
        />
      </div>
    </div>
  );
};

export default FitnessCoachView;