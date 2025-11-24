import React, { useState, useRef, useEffect } from 'react';
import { createChat, getChatResponseStream } from '../services/geminiService';
import type { ChatMessage, OutputLanguage } from '../types';
import MessageBox from './MessageBox';
import InputBar from './InputBar';
import type { Chat } from '@google/genai';

const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.067-2.09 1.02-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
);

const TypingIndicator = () => (
    <div className="flex items-center space-x-1.5">
        <div className="w-2 h-2 bg-ai-text-secondary rounded-full animate-pulse [animation-delay:0s]"></div>
        <div className="w-2 h-2 bg-ai-text-secondary rounded-full animate-pulse [animation-delay:0.2s]"></div>
        <div className="w-2 h-2 bg-ai-text-secondary rounded-full animate-pulse [animation-delay:0.4s]"></div>
    </div>
);

interface ChatViewProps {
    outputLanguage: OutputLanguage;
}

const ChatView: React.FC<ChatViewProps> = ({ outputLanguage }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatRef = useRef<Chat | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const chatHistoryKey = `muzamilpro96_chat_history_${outputLanguage}`;

  useEffect(() => {
    // Load chat history from localStorage and re-initialize chat when language changes
    const savedHistoryJSON = localStorage.getItem(chatHistoryKey);
    let initialMessages: ChatMessage[] = [];
    if (savedHistoryJSON) {
        try {
            const parsedHistory = JSON.parse(savedHistoryJSON);
            if (Array.isArray(parsedHistory)) {
                initialMessages = parsedHistory;
            }
        } catch (e) {
            console.error("Failed to parse chat history from localStorage", e);
            localStorage.removeItem(chatHistoryKey);
        }
    }
    setMessages(initialMessages);
    chatRef.current = createChat(initialMessages, outputLanguage);
  }, [outputLanguage, chatHistoryKey]);

  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Save chat history to localStorage
  useEffect(() => {
    if (!isLoading && messages.length > 0) {
        // Don't save while a response is streaming or if the last message is an empty placeholder.
        const lastMessage = messages[messages.length - 1];
        if (lastMessage.role === 'model' && lastMessage.content === '') {
            return;
        }
        localStorage.setItem(chatHistoryKey, JSON.stringify(messages));
    } else if (!isLoading && messages.length === 0) {
        // If messages are cleared, remove from storage
        localStorage.removeItem(chatHistoryKey);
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
      const err = e as Error;
      setError('Sorry, something went wrong. Please try again.');
      setMessages(prev => prev.slice(0, -2)); // Remove user message and placeholder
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
    // Note: This only updates the local display. 
    // For a true "edit and resubmit", more complex logic would be needed.
  };


  const handleClearChat = () => {
    if (window.confirm('کیا آپ واقعی چیٹ ہسٹری صاف کرنا چاہتے ہیں؟ یہ عمل واپس نہیں کیا جا سکتا۔')) {
      setMessages([]);
      chatRef.current = createChat([], outputLanguage); // Re-initialize chat
      setError(null);
    }
  };

  return (
    <div className="flex flex-col h-full relative">
       {messages.length > 0 && (
            <button
              onClick={handleClearChat}
              className="absolute top-2 right-2 p-2 text-ai-text-secondary hover:text-red-500 transition-all duration-100 ease-in-out active:scale-90 z-10"
              aria-label="Clear chat history"
              title="Clear chat history"
            >
              <TrashIcon className="w-5 h-5" />
            </button>
        )}
      <div ref={messagesContainerRef} className={`flex-1 overflow-y-auto ${messages.length > 0 ? 'pt-10' : ''}`}>
        {messages.length === 0 && !isLoading && (
          <div className="flex items-center justify-center h-full">
            <p className="text-ai-text-secondary">Ask me anything...</p>
          </div>
        )}
        {messages.map((msg, index) => (
          <MessageBox
            key={index}
            message={msg}
            onEdit={(newContent) => handleEditMessage(index, newContent)}
            isStreaming={isLoading && index === messages.length - 1}
          />
        ))}
        {isLoading && messages[messages.length -1]?.role === 'model' && messages[messages.length -1]?.content === '' && (
           <div className="flex justify-start my-2">
             <div className="bg-ai-dark-tertiary rounded-2xl rounded-bl-none px-4 py-3">
                <TypingIndicator />
             </div>
           </div>
        )}
      </div>
      {error && <div className="text-red-500 text-center p-2">{error}</div>}
      <div className="p-2">
        <InputBar onSend={handleSend} placeholder="Type a message..." isLoading={isLoading} />
      </div>
    </div>
  );
};

export default ChatView;