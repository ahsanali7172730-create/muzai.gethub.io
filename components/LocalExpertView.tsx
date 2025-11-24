import React, { useState, useRef, useEffect } from 'react';
import { getLocalInfo } from '../services/geminiService';
import type { ChatMessage, OutputLanguage } from '../types';
import MessageBox from './MessageBox';
import InputBar from './InputBar';
import Loader from './Loader';

interface LocalExpertViewProps {
  outputLanguage: OutputLanguage;
}

const LocalExpertView: React.FC<LocalExpertViewProps> = ({ outputLanguage }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{ latitude: number, longitude: number } | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Get user's location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setMessages([{
              role: 'model',
              content: 'I have your location. Ask me about nearby places!'
          }]);
        },
        (err) => {
          setError(`Error getting location: ${err.message}. Please enable location services.`);
          console.error(err);
        }
      );
    } else {
      setError("Geolocation is not supported by this browser.");
    }
  }, []);

  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);


  const handleSend = async (message: string) => {
    if (!location) {
        setError("Cannot send message without your location.");
        return;
    }
    setIsLoading(true);
    setError(null);
    const userMessage: ChatMessage = { role: 'user', content: message };
    setMessages(prev => [...prev, userMessage]);

    try {
      const response = await getLocalInfo(message, location, outputLanguage);
      const modelMessage: ChatMessage = {
          role: 'model',
          content: response.text,
          sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks
      };
      setMessages(prev => [...prev, modelMessage]);

    } catch (e) {
      const err = e as Error;
      setError('Sorry, something went wrong. Please try again.');
      setMessages(prev => prev.slice(0, -1)); // Remove user message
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

  return (
    <div className="flex flex-col h-full">
      <div ref={messagesContainerRef} className="flex-1 overflow-y-auto">
        {messages.map((msg, index) => (
          <MessageBox key={index} message={msg} onEdit={(newContent) => handleEditMessage(index, newContent)} />
        ))}
        {isLoading && (
           <div className="flex justify-start">
             <div className="bg-ai-dark-tertiary rounded-2xl rounded-bl-none p-2">
                <Loader />
             </div>
           </div>
        )}
      </div>
      {error && <div className="text-red-500 text-center p-2">{error}</div>}
      <div className="p-2">
        <InputBar onSend={handleSend} placeholder="e.g., 'Good pizza places nearby?'" isLoading={isLoading} disabled={!location} />
      </div>
    </div>
  );
};

export default LocalExpertView;