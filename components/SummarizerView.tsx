import React, { useState } from 'react';
import { summarizeText } from '../services/geminiService';
import EditableOutput from './EditableOutput';
import type { OutputLanguage } from '../types';

interface SummarizerViewProps {
  outputLanguage: OutputLanguage;
}

const SummarizerView: React.FC<SummarizerViewProps> = ({ outputLanguage }) => {
  const [inputText, setInputText] = useState('');
  const [summary, setSummary] = useState<string | null>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSummarize = async () => {
    if (!inputText.trim()) return;
    setIsLoading(true);
    setError(null);
    setSummary('');

    try {
      const result = await summarizeText(inputText, outputLanguage);
      setSummary(result);
    } catch (e) {
      setError('Failed to summarize text. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <h2 className="text-lg font-semibold text-center">Text Summarizer</h2>
      <div className="flex-1 flex flex-col gap-4">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Paste the text you want to summarize here..."
          className="w-full h-48 p-3 bg-ai-dark-secondary text-ai-text-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-ai-accent resize-none"
          disabled={isLoading}
        />
        <p className="text-xs text-ai-text-secondary text-center -mt-2">Note: Very long text may be truncated to fit within the model's limits.</p>
        <button
          onClick={handleSummarize}
          disabled={isLoading || !inputText.trim()}
          className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
        >
          {isLoading ? 'Summarizing...' : 'Summarize'}
        </button>
      </div>
      <EditableOutput 
        content={summary}
        setContent={(newContent) => setSummary(newContent)}
        isLoading={isLoading}
        error={error}
        placeholder="Your summary will appear here."
      />
    </div>
  );
};

export default SummarizerView;