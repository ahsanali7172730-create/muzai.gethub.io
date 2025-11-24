import React, { useState } from 'react';
import { generateApp } from '../services/geminiService';
import Loader from './Loader';
import type { AppGenerationResult, OutputLanguage } from '../types';

interface AppBuilderViewProps {
  outputLanguage: OutputLanguage;
}

const AppBuilderView: React.FC<AppBuilderViewProps> = ({ outputLanguage }) => {
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState<AppGenerationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'preview' | 'details' | 'code' | 'next'>('preview');

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const generatedData = await generateApp(prompt, outputLanguage);
      setResult(generatedData);
      setActiveTab('preview');
    } catch (e) {
      setError('Failed to build app. Please try again with a different prompt.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleCopyCode = () => {
    if (result?.coreLogicJs) {
      navigator.clipboard.writeText(result.coreLogicJs);
    }
  };

  const TabButton: React.FC<{
    tabName: 'preview' | 'details' | 'code' | 'next';
    label: string;
  }> = ({ tabName, label }) => (
    <button
      onClick={() => setActiveTab(tabName)}
      className={`px-4 py-2 font-semibold text-sm transition-colors ${
        activeTab === tabName
          ? 'border-b-2 border-ai-accent text-ai-accent'
          : 'text-ai-text-secondary hover:text-ai-text-primary'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col h-full gap-4">
      <h2 className="text-lg font-semibold text-center">App Builder</h2>
      <div className="flex flex-col gap-4">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the app you want to build... For example, 'a simple to-do list app' or 'a calculator for adding two numbers'."
          className="w-full h-24 p-3 bg-ai-dark-secondary text-ai-text-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-ai-accent resize-none"
          disabled={isLoading}
        />
        <button
          onClick={handleGenerate}
          disabled={isLoading || !prompt.trim()}
          className="w-full py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none"
        >
          {isLoading ? 'Building...' : 'Build App'}
        </button>
      </div>
      <div className="flex-1 bg-ai-dark-secondary rounded-lg p-1 sm:p-4 flex flex-col overflow-hidden min-h-[300px]">
        {isLoading && <Loader />}
        {error && <p className="text-red-500 text-center p-4">{error}</p>}
        {result && (
          <div className="flex flex-col h-full">
            <div className="flex border-b border-ai-dark-tertiary shrink-0">
              <TabButton tabName="preview" label="Preview" />
              <TabButton tabName="details" label="Details" />
              <TabButton tabName="code" label="Code" />
              <TabButton tabName="next" label="Install" />
            </div>
            <div className="flex-1 overflow-y-auto pt-4">
              {activeTab === 'preview' && (
                <div className="w-full h-full bg-gray-800 rounded-lg overflow-hidden border border-ai-dark-tertiary">
                   <iframe srcDoc={result.uiMockupHtml} title="App Preview" className="w-full h-full border-0" sandbox="allow-scripts"></iframe>
                </div>
              )}
              {activeTab === 'details' && (
                <div className="space-y-4 text-sm">
                    <h3 className="text-xl font-bold text-ai-text-primary">{result.appName}</h3>
                    <p className="text-ai-text-secondary">{result.description}</p>
                    <div>
                        <h4 className="font-semibold mb-2 text-ai-text-primary">Features:</h4>
                        <ul className="list-disc list-inside space-y-1 text-ai-text-secondary">
                            {result.features.map((feature, index) => <li key={index}>{feature}</li>)}
                        </ul>
                    </div>
                </div>
              )}
              {activeTab === 'code' && (
                 <div className="relative">
                    <button onClick={handleCopyCode} className="absolute top-0 right-0 bg-ai-accent hover:bg-ai-accent-hover text-white py-1 px-3 rounded-md text-sm transition-all duration-150 ease-in-out border-b-2 border-blue-700 active:translate-y-0.5 active:border-b-0">Copy</button>
                    <pre className="bg-ai-dark p-2 rounded-md overflow-x-auto"><code className="text-sm font-mono text-ai-text-primary">{result.coreLogicJs}</code></pre>
                 </div>
              )}
              {activeTab === 'next' && (
                 <div className="space-y-3 text-sm text-ai-text-secondary whitespace-pre-wrap">
                    <h3 className="text-lg font-bold text-ai-text-primary">Next Steps</h3>
                    <p>{result.nextSteps}</p>
                 </div>
              )}
            </div>
          </div>
        )}
        {!isLoading && !result && !error && (
          <p className="text-ai-text-secondary text-center h-full flex items-center justify-center">Your generated app will appear here.</p>
        )}
      </div>
    </div>
  );
};

export default AppBuilderView;