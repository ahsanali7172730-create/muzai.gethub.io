import React, { useState, useEffect } from 'react';
import Loader from './Loader';
import ActionButtons from './ActionButtons';

interface EditableOutputProps {
  content: string | null;
  setContent: (content: string) => void;
  isLoading: boolean;
  error: string | null;
  placeholder: React.ReactNode;
  isCode?: boolean;
}

const EditableOutput: React.FC<EditableOutputProps> = ({ content, setContent, isLoading, error, placeholder, isCode = false }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(content || '');
  const [copyFeedback, setCopyFeedback] = useState(false);

  useEffect(() => {
    setEditedContent(content || '');
  }, [content]);

  const handleCopy = () => {
    if (content) {
      navigator.clipboard.writeText(content);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSave = () => {
    setContent(editedContent);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedContent(content || '');
    setIsEditing(false);
  };

  const renderContent = () => {
    if (isLoading) return <Loader />;
    if (error) return <p className="text-red-500 text-center">{error}</p>;
    if (content) {
      if (isEditing) {
        return (
          <textarea
            value={editedContent}
            onChange={(e) => setEditedContent(e.target.value)}
            className={`w-full h-full p-2 bg-ai-dark text-ai-text-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-ai-accent resize-none ${isCode ? 'font-mono text-sm' : ''}`}
            autoFocus
          />
        );
      }
      if (isCode) {
        return (
          <pre className="p-4 h-full overflow-auto">
            <code className="text-sm font-mono text-ai-text-primary">
              {content}
            </code>
          </pre>
        );
      }
      return <p className="whitespace-pre-wrap p-2">{content}</p>;
    }
    return (
      <div className="text-center text-ai-text-secondary h-full flex items-center justify-center p-4">
        <div>{placeholder}</div>
      </div>
    );
  };

  return (
    <div className="flex-1 bg-ai-dark-secondary rounded-lg p-2 overflow-hidden flex flex-col relative min-h-[150px]">
      <div className="flex-1 overflow-y-auto">
        {renderContent()}
      </div>
      {(content || isEditing) && !isLoading && !error && (
        <div className={`absolute bottom-2 right-2 flex justify-end transition-opacity duration-200 ${isEditing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
           <div className="bg-ai-dark-tertiary/80 backdrop-blur-sm p-1 rounded-lg">
             <ActionButtons
                isEditing={isEditing}
                copyFeedback={copyFeedback}
                onCopy={handleCopy}
                onEdit={handleEdit}
                onSave={handleSave}
                onCancel={handleCancel}
            />
           </div>
        </div>
      )}
    </div>
  );
};

export default EditableOutput;
