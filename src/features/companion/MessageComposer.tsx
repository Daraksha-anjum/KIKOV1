import React, { useState, useEffect, useRef } from 'react';
import { ArrowUp, Paperclip, Mic } from 'lucide-react';
import { motion } from 'framer-motion';
import { getRandomPlaceholder } from '../../utils/companionUtils';

interface MessageComposerProps {
  onSend: (text: string) => void;
  disabled?: boolean;
  compact?: boolean;
}

export const MessageComposer: React.FC<MessageComposerProps> = ({
  onSend,
  disabled = false,
  compact = false,
}) => {
  const [text, setText] = useState('');
  const [placeholder, setPlaceholder] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setPlaceholder(getRandomPlaceholder());
  }, []);

  const handleSend = () => {
    if (text.trim() && !disabled) {
      onSend(text.trim());
      setText('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  };

  return (
    <div className={`w-full relative max-w-3xl mx-auto ${compact ? '' : 'my-2'}`}>
      <div 
        className="relative flex flex-col rounded-2xl bg-slate-900/90 border border-slate-800 focus-within:border-purple-500/60 focus-within:ring-1 focus-within:ring-purple-500/40 shadow-xl shadow-purple-950/10 transition-all duration-300 backdrop-blur-md overflow-hidden p-3"
      >
        {/* Text Area */}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={compact ? 1 : 2}
          disabled={disabled}
          className="w-full bg-transparent text-slate-100 placeholder-slate-500 resize-none outline-none text-sm md:text-base px-2 py-1 leading-relaxed"
        />

        {/* Action Controls Bar */}
        <div className="flex items-center justify-between pt-2 px-1 border-t border-slate-800/40 mt-1">
          <div className="flex items-center gap-1.5 text-slate-500">
            <button 
              type="button"
              className="p-1.5 rounded-lg hover:text-slate-300 hover:bg-slate-800/60 transition-colors"
              title="Attach File (UI Placeholder)"
            >
              <Paperclip size={17} />
            </button>
            <button 
              type="button"
              className="p-1.5 rounded-lg hover:text-slate-300 hover:bg-slate-800/60 transition-colors"
              title="Voice Input (UI Placeholder)"
            >
              <Mic size={17} />
            </button>
            <span className="text-[11px] text-slate-600 font-mono hidden sm:inline ml-2">
              Press <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-400">Enter</kbd> to send
            </span>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSend}
            disabled={!text.trim() || disabled}
            className={`flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-200 ${
              text.trim() && !disabled
                ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-purple-900/50 hover:brightness-110'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            <ArrowUp size={18} />
          </motion.button>
        </div>
      </div>
    </div>
  );
};
