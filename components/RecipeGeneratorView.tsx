import React, { useState } from 'react';
import { generateRecipe } from '../services/geminiService';
import EditableOutput from './EditableOutput';
import type { OutputLanguage } from '../types';

interface RecipeGeneratorViewProps {
  outputLanguage: OutputLanguage;
}

const RecipeGeneratorView: React.FC<RecipeGeneratorViewProps> = ({ outputLanguage }) => {
  const [inputText, setInputText] = useState('');
  const [recipe, setRecipe] = useState<string | null>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!inputText.trim()) return;
    setIsLoading(true);
    setError(null);
    setRecipe('');

    try {
      const result = await generateRecipe(inputText, outputLanguage);
      setRecipe(result);
    } catch (e) {
      setError('Failed to generate recipe. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <h2 className="text-lg font-semibold text-center">Recipe Generator</h2>
      <div className="flex-1 flex flex-col gap-4">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="List the ingredients you have, separated by commas..."
          className="w-full h-32 p-3 bg-ai-dark-secondary text-ai-text-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-ai-accent resize-none"
          disabled={isLoading}
        />
        <button
          onClick={handleGenerate}
          disabled={isLoading || !inputText.trim()}
          className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
        >
          {isLoading ? 'Generating...' : 'Generate Recipe'}
        </button>
      </div>
      <div className="flex-1 group">
        <EditableOutput 
            content={recipe}
            setContent={(newContent) => setRecipe(newContent)}
            isLoading={isLoading}
            error={error}
            placeholder="Your recipe will appear here."
        />
      </div>
    </div>
  );
};

export default RecipeGeneratorView;