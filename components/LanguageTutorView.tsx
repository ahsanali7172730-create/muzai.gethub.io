import React, { useState, useRef, useEffect } from 'react';
import { createTutorChat, getChatResponseStream } from '../services/geminiService';
import type { ChatMessage, OutputLanguage } from '../types';
import MessageBox from './MessageBox';
import InputBar from './InputBar';
import Loader from './Loader';
import type { Chat } from '@google/genai';

const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Japanese'];

interface LanguageTutorViewProps {
  outputLanguage: OutputLanguage;
}

const LanguageTutorView: React.FC<LanguageTutorViewProps> = ({ outputLanguage }) => {
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatRef = useRef<Chat | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const chatHistoryKey = selectedLanguage ? `muzamilpro96_tutor_history_${selectedLanguage}_${outputLanguage}` : null;

  useEffect(() => {
    if (selectedLanguage) {
      const chatHistoryKey = `muzamilpro96_tutor_history_${selectedLanguage}_${outputLanguage}`;
      const savedHistoryJSON = localStorage.getItem(chatHistoryKey);
      let initialMessages: ChatMessage[] = [];
      if (savedHistoryJSON) {
          try {
              const parsedHistory = JSON.parse(savedHistoryJSON);
              if (Array.isArray(parsedHistory)) {
                  initialMessages = parsedHistory;
              }
          } catch (e) {
              console.error("Failed to parse chat history", e);
              localStorage.removeItem(chatHistoryKey);
          }
      }
      setMessages(initialMessages);
      chatRef.current = createTutorChat(selectedLanguage, initialMessages, outputLanguage);
    }
  }, [selectedLanguage, outputLanguage]);

  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  useEffect(() => {
    if (chatHistoryKey && !isLoading && messages.length > 0) {
        const lastMessage = messages[messages.length - 1];
        if (lastMessage.role === 'model' && lastMessage.content === '') {
            return;
        }
        localStorage.setItem(chatHistoryKey, JSON.stringify(messages));
    }
  }, [messages, isLoading, chatHistoryKey]);

  const handleSend = async (message: string) => {
    if (!chatRef.current) return;
    setIsLoading(true);
    setError(null);
    const userMessage: ChatMessage = { role: 'user', content: message };
    setMessages(prev => [...prev, userMessage, { role: 'model', content: '' }]);

    try {
      const stream = await getChatResponseStream(chatRef.current, message);
      let text = '';
      for await (const chunk of stream) {
        text += chunk.text;
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].content = text;
          return newMessages;
        });
      }
    } catch (e) {
      setError('Sorry, something went wrong. Please try again.');
      setMessages(prev => prev.slice(0, -2));
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleEditMessage = (index: number, newContent: string) => {
    setMessages(prev => {
        const newMessages = [...prev];
        if (newMessages[index]) {
            newMessages[index].content = newContent;
        }
        return newMessages;
    });
  };

  const handleStartSession = (lang: string) => {
    setSelectedLanguage(lang);
  };

  if (!selectedLanguage) {
    return (
        <div className="flex flex-col h-full items-center justify-center gap-4 p-4">
            <h2 className="text-xl font-bold text-center">Choose a language to learn</h2>
            <div className="grid grid-cols-2 gap-4">
                {LANGUAGES.map(lang => (
                    <button key={lang} onClick={() => handleStartSession(lang)} className="p-4 bg-ai-dark-secondary rounded-lg hover:bg-ai-dark-tertiary transition-colors">
                        {lang}
                    </button>
                ))}
            </div>
        </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div ref={messagesContainerRef} className="flex-1 overflow-y-auto">
        {messages.length === 0 && !isLoading && (
          <div className="flex items-center justify-center h-full">
            <p className="text-ai-text-secondary">Start practicing {selectedLanguage}...</p>
          </div>
        )}
        {messages.map((msg, index) => (
          <MessageBox key={index} message={msg} onEdit={(newContent) => handleEditMessage(index, newContent)} />
        ))}
        {isLoading && messages[messages.length - 1]?.role === 'model' && messages[messages.length - 1]?.content === '' && (
           <div className="flex justify-start"><div className="bg-ai-dark-tertiary rounded-2xl rounded-bl-none p-2"><Loader /></div></div>
        )}
      </div>
      {error && <div className="text-red-500 text-center p-2">{error}</div>}
      <div className="p-2">
        <InputBar onSend={handleSend} placeholder={`Message your ${selectedLanguage} tutor...`} isLoading={isLoading} />
      </div>
    </div>
  );
};

export default LanguageTutorView;