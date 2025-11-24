import React from 'react';

const CopyIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75c-.621 0-1.125-.504-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
    </svg>
);

const EditIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
    </svg>
);

const CheckIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
);

const XIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);


interface ActionButtonsProps {
    isEditing: boolean;
    copyFeedback: boolean;
    onCopy: () => void;
    onEdit: () => void;
    onSave: () => void;
    onCancel: () => void;
}

const ActionButtons: React.FC<ActionButtonsProps> = ({ isEditing, copyFeedback, onCopy, onEdit, onSave, onCancel }) => {
    if (isEditing) {
        return (
            <div className="flex gap-2 items-center">
                <button onClick={onSave} className="p-1.5 rounded-md text-green-400 hover:bg-ai-dark-tertiary transition-colors" aria-label="Save changes">
                    <CheckIcon className="w-5 h-5" />
                </button>
                <button onClick={onCancel} className="p-1.5 rounded-md text-red-400 hover:bg-ai-dark-tertiary transition-colors" aria-label="Cancel editing">
                    <XIcon className="w-5 h-5" />
                </button>
            </div>
        );
    }

    return (
        <div className="flex gap-2 items-center">
            <button onClick={onCopy} className="p-1.5 rounded-md text-ai-text-secondary hover:text-ai-text-primary hover:bg-ai-dark-tertiary transition-colors" aria-label="Copy text">
                <CopyIcon className="w-5 h-5" />
            </button>
            <button onClick={onEdit} className="p-1.5 rounded-md text-ai-text-secondary hover:text-ai-text-primary hover:bg-ai-dark-tertiary transition-colors" aria-label="Edit text">
                <EditIcon className="w-5 h-5" />
            </button>
            {copyFeedback && <span className="text-xs text-green-400 animate-pulse">Copied!</span>}
        </div>
    );
};

export default ActionButtons;
