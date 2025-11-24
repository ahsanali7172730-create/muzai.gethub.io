import React, { useState, useEffect } from 'react';
import type { ChatMessage } from '../types';
import ActionButtons from './ActionButtons';

interface MessageBoxProps {
  message: ChatMessage;
  onEdit: (newContent: string) => void;
  isStreaming?: boolean;
}

const MapPinIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" >
        <path fillRule="evenodd" d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.1.4-.27.662-.477.262-.207.583-.466.923-.766.34-.3.72-.664 1.135-1.088.414-.423.875-.928 1.38-1.518.504-.59.992-1.262 1.416-2.008.423-.746.776-1.566.998-2.414.221-.848.332-1.724.332-2.618 0-3.453-2.584-6.25-5.75-6.25S4.25 5.547 4.25 9c0 .894.111 1.77.332 2.618.222.848.575 1.668.998 2.414.424.746.912 1.418 1.416 2.008.505.59.966 1.095 1.38 1.518.415.424.795.788 1.135 1.088.34.3.66.56.923.766.262.207.476.377.662.477.09.058.183.11.281.14l.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" clipRule="evenodd" />
    </svg>
);

const MessageBox: React.FC<MessageBoxProps> = ({ message, onEdit, isStreaming = false }) => {
  const isModel = message.role === 'model';
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(message.content);
  const [copyFeedback, setCopyFeedback] = useState(false);

  useEffect(() => {
    // If the message content from props changes (e.g., streaming), update the editor
    if (!isEditing) {
        setEditedContent(message.content);
    }
  }, [message.content, isEditing]);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 2000);
  };

  const handleSave = () => {
    onEdit(editedContent);
    setIsEditing(false);
  };
  
  return (
    <div className={`flex my-2 group ${isModel ? 'justify-start' : 'justify-end'}`}>
      <div
        className={`relative max-w-xs md:max-w-md lg:max-w-2xl px-4 py-2 rounded-2xl transition-shadow duration-200 ${
          isModel ? 'bg-ai-dark-tertiary rounded-bl-none' : 'bg-ai-dark-secondary rounded-br-none'
        } ${isEditing ? 'shadow-lg shadow-ai-accent/20 ring-1 ring-ai-accent/50' : ''}`}
      >
        {isEditing ? (
            <textarea
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                className="w-full bg-transparent text-ai-text-primary focus:outline-none resize-none"
                rows={Math.max(3, editedContent.split('\n').length)}
                autoFocus
            />
        ) : (
             <p className="whitespace-pre-wrap">{message.content}{isModel && isStreaming && <span className="inline-block w-2 h-4 bg-ai-text-primary animate-pulse ml-1 rounded-sm align-bottom"></span>}</p>
        )}
       
        {isModel && message.sources && message.sources.length > 0 && (
            <div className="mt-3 pt-2 border-t border-ai-dark-tertiary">
                <h4 className="text-xs font-semibold text-ai-text-secondary mb-1">Sources:</h4>
                <div className="space-y-1">
                    {message.sources.map((source, index) => (
                        <div key={index}>
                            {source.maps?.uri && (
                                <a href={source.maps.uri} target="_blank" rel="noopener noreferrer" className="text-xs text-ai-accent hover:underline flex items-center gap-1">
                                    <MapPinIcon className="w-3 h-3 shrink-0"/>
                                    <span>{source.maps.title}</span>
                                </a>
                            )}
                            {source.maps?.placeAnswerSources?.reviewSnippets?.map((snippet: any, sIndex: number) => (
                                snippet.uri && (
                                    <a key={sIndex} href={snippet.uri} target="_blank" rel="noopener noreferrer" className="block text-xs text-ai-text-secondary hover:text-ai-accent mt-1 pl-4 italic">
                                        "{snippet.text}"
                                    </a>
                                )
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        )}
        <div className={`pt-1 flex ${isModel ? 'justify-start' : 'justify-end'} transition-opacity duration-200 ${isEditing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
            <ActionButtons
                isEditing={isEditing}
                copyFeedback={copyFeedback}
                onCopy={handleCopy}
                onEdit={() => setIsEditing(true)}
                onSave={handleSave}
                onCancel={() => setIsEditing(false)}
            />
        </div>
      </div>
    </div>
  );
};

export default MessageBox;