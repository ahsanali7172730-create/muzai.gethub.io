
import React, { useState } from 'react';

interface InputBarProps {
  onSend: (message: string) => void;
  placeholder: string;
  isLoading: boolean;
  disabled?: boolean;
}

const SendIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
        <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
    </svg>
);


const InputBar: React.FC<InputBarProps> = ({ onSend, placeholder, isLoading, disabled = false }) => {
  const [input, setInput] = useState('');

  const handleSend = () => {
    if (input.trim() && !isLoading && !disabled) {
      onSend(input);
      setInput('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  return (
    <div className={`flex items-center p-2 bg-ai-dark-secondary rounded-full ${disabled ? 'opacity-50' : ''}`}>
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyPress={handleKeyPress}
        placeholder={placeholder}
        disabled={isLoading || disabled}
        className="flex-grow bg-transparent text-ai-text-primary placeholder-ai-text-secondary focus:outline-none px-4"
      />
      <button
        onClick={handleSend}
        disabled={isLoading || disabled || !input.trim()}
        className="p-2 rounded-full bg-ai-accent disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed hover:bg-ai-accent-hover transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:translate-y-1 active:border-b-0 disabled:transform-none disabled:border-0"
      >
        <SendIcon className="w-5 h-5 text-white" />
      </button>
    </div>
  );
};

export default InputBar;