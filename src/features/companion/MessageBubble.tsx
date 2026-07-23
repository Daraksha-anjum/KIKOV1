import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check } from 'lucide-react';
import type { Message } from '../../types';
import { KikoLogo } from '../../components/KikoLogo';
import { useKikoStore } from '../../store/useKikoStore';

interface MessageBubbleProps {
  message: Message;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isKiko = message.sender === 'kiko';
  const { user } = useKikoStore();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={`w-full flex gap-3.5 my-5 ${isKiko ? 'justify-start' : 'justify-end'}`}
    >
      {/* Avatar for KIKO */}
      {isKiko && (
        <div className="shrink-0 mt-0.5">
          <KikoLogo size={34} />
        </div>
      )}

      <div className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${isKiko ? 'items-start' : 'items-end'}`}>
        {/* Header Label */}
        <div className="flex items-center gap-2 mb-1 px-1">
          <span className="text-[11px] font-semibold text-slate-400">
            {isKiko ? 'KIKO' : user.name}
          </span>
          <span className="text-[10px] text-slate-600 font-mono">
            {message.timestamp}
          </span>
        </div>

        {/* Bubble Content */}
        <div
          className={`relative group px-4 py-3 rounded-2xl text-sm md:text-base leading-relaxed ${
            isKiko
              ? 'bg-slate-900/90 text-slate-200 border border-slate-800 shadow-md rounded-tl-sm'
              : 'bg-gradient-to-r from-violet-600/90 to-purple-600/90 text-white shadow-md shadow-purple-950/20 rounded-tr-sm'
          }`}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>

          {/* Copy Button for KIKO replies */}
          {isKiko && (
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={handleCopy}
                className="p-1 rounded-md bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-700/80 transition-colors"
                title="Copy message"
              >
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Avatar for User */}
      {!isKiko && (
        <div className="shrink-0 mt-0.5 w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
          {user.name.charAt(0)}
        </div>
      )}
    </motion.div>
  );
};
