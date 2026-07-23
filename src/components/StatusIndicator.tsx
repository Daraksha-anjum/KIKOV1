import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useKikoStore } from '../store/useKikoStore';
import type { CompanionStatusState } from '../types';

export const StatusIndicator = () => {
  const { statusState, setStatusState } = useKikoStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const statusConfigs: Record<CompanionStatusState, { icon: string; text: string; color: string }> = {
    'Here': { icon: '🟢', text: 'Here', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
    'Thinking...': { icon: '✨', text: 'Thinking...', color: 'bg-purple-500/10 text-purple-300 border-purple-500/30' },
    'Remembering...': { icon: '🧠', text: 'Remembering...', color: 'bg-blue-500/10 text-blue-300 border-blue-500/30' },
    'Checking In...': { icon: '💙', text: 'Checking In...', color: 'bg-sky-500/10 text-sky-300 border-sky-500/30' },
    'Resting': { icon: '🌙', text: 'Resting', color: 'bg-slate-500/10 text-slate-400 border-slate-500/20' },
  };

  const current = statusConfigs[statusState] || statusConfigs['Here'];

  const allStatuses: CompanionStatusState[] = ['Here', 'Thinking...', 'Remembering...', 'Checking In...', 'Resting'];

  return (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-300 shadow-sm glass-pill ${current.color}`}
      >
        <span className="text-xs leading-none">{current.icon}</span>
        <AnimatePresence mode="wait">
          <motion.span
            key={statusState}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.2 }}
            className="tracking-wide"
          >
            {current.text}
          </motion.span>
        </AnimatePresence>
      </motion.button>

      {/* Interactive Dropdown to test status transitions */}
      <AnimatePresence>
        {dropdownOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-44 rounded-xl bg-slate-900/95 border border-slate-800 shadow-2xl backdrop-blur-xl p-1.5 z-40"
          >
            <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Companion State
            </div>
            {allStatuses.map((st) => {
              const cfg = statusConfigs[st];
              return (
                <button
                  key={st}
                  onClick={() => {
                    setStatusState(st);
                    setDropdownOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                    statusState === st ? 'bg-violet-600/20 text-purple-200 font-medium' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  <span>{cfg.icon}</span>
                  <span>{cfg.text}</span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
