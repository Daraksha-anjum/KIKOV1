import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useKikoStore } from '../../store/useKikoStore';
import { EmptyCompanionState } from './EmptyCompanionState';
import { ActiveConversationState } from './ActiveConversationState';

export const CompanionScreen: React.FC = () => {
  const { activeChatId } = useKikoStore();

  return (
    <div className="w-full h-full flex flex-col relative overflow-hidden bg-ambient-glow">
      <AnimatePresence mode="wait">
        {activeChatId === null ? (
          <motion.div
            key="empty-state"
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.99 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full h-full flex items-center justify-center overflow-y-auto"
          >
            <EmptyCompanionState />
          </motion.div>
        ) : (
          <motion.div
            key="active-state"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full h-full flex-1 overflow-hidden"
          >
            <ActiveConversationState />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
