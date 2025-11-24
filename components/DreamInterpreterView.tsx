import React, { useState } from 'react';
import { interpretDream } from '../services/geminiService';
import EditableOutput from './EditableOutput';
import type { OutputLanguage } from '../types';

interface DreamInterpreterViewProps {
  outputLanguage: OutputLanguage;
}

const DreamInterpreterView: React.FC<DreamInterpreterViewProps> = ({ outputLanguage }) => {
  const [inputText, setInputText] = useState('');
  const [interpretation, setInterpretation] = useState<string | null>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInterpret = async () => {
    if (!inputText.trim()) return;
    setIsLoading(true);
    setError(null);
    setInterpretation('');

    try {
      const result = await interpretDream(inputText, outputLanguage);
      setInterpretation(result);
    } catch (e) {
      setError('Failed to interpret dream. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <h2 className="text-lg font-semibold text-center">Dream Interpreter</h2>
      <div className="flex-1 flex flex-col gap-4">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Describe your dream in as much detail as you can remember..."
          className="w-full h-32 p-3 bg-ai-dark-secondary text-ai-text-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-ai-accent resize-none"
          disabled={isLoading}
        />
        <button
          onClick={handleInterpret}
          disabled={isLoading || !inputText.trim()}
          className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
        >
          {isLoading ? 'Interpreting...' : 'Interpret Dream'}
        </button>
      </div>
      <div className="flex-1 group">
         <EditableOutput 
            content={interpretation}
            setContent={(newContent) => setInterpretation(newContent)}
            isLoading={isLoading}
            error={error}
            placeholder="Your dream interpretation will appear here."
        />
      </div>
    </div>
  );
};

export default DreamInterpreterView;