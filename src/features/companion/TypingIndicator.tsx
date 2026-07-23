import React from 'react';
import { motion } from 'framer-motion';
import { KikoLogo } from '../../components/KikoLogo';

export const TypingIndicator: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="flex items-center gap-3 my-4"
    >
      <KikoLogo size={32} />

      <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900/90 border border-slate-800 rounded-tl-sm">
        <span className="text-xs text-purple-300 font-medium tracking-wide">KIKO</span>
        <div className="flex items-center gap-1">
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1, repeat: Infinity, delay: 0 }}
            className="w-1.5 h-1.5 rounded-full bg-purple-400"
          />
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
            className="w-1.5 h-1.5 rounded-full bg-purple-400"
          />
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
            className="w-1.5 h-1.5 rounded-full bg-purple-400"
          />
        </div>
      </div>
    </motion.div>
  );
};
