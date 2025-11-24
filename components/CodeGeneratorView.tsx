import React, { useState } from 'react';
import { generateCode } from '../services/geminiService';
import InputBar from './InputBar';
import EditableOutput from './EditableOutput';

const CodeGeneratorView: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);

  const handleGenerate = async (prompt: string) => {
    setIsLoading(true);
    setError(null);
    setGeneratedCode(null);

    try {
      const code = await generateCode(prompt);
      setGeneratedCode(code);
    } catch (e) {
      setError('Failed to generate code. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const placeholder = (
    <div>
        <p className="text-lg font-medium">Your code will appear here.</p>
        <p className="text-sm">Try "a python function to reverse a string"</p>
    </div>
  );

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="p-2">
        <InputBar onSend={handleGenerate} placeholder="Describe the code you need..." isLoading={isLoading} />
      </div>
      <div className="flex-1 group">
         <EditableOutput 
            content={generatedCode}
            setContent={setGeneratedCode}
            isLoading={isLoading}
            error={error}
            placeholder={placeholder}
            isCode={true}
        />
      </div>
    </div>
  );
};

export default CodeGeneratorView;
