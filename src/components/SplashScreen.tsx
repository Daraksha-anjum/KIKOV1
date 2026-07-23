import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useKikoStore } from '../store/useKikoStore';
import { KikoLogo } from './KikoLogo';

export const SplashScreen: React.FC = () => {
  const { finishSplash } = useKikoStore();
  const [letters, setLetters] = useState('');

  useEffect(() => {
    // Letter reveal sequence: K -> KI -> KIK -> KIKO
    const target = 'KIKO';
    let step = 0;

    const interval = setInterval(() => {
      step++;
      setLetters(target.slice(0, step));
      if (step >= target.length) {
        clearInterval(interval);
      }
    }, 280);

    // Auto finish splash after ~2.8 seconds
    const timer = setTimeout(() => {
      finishSplash();
    }, 2800);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [finishSplash]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0D12] text-slate-100 bg-ambient-splash overflow-hidden select-none"
    >
      {/* Background ambient glow pulse */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.15, 0.25, 0.15],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="absolute w-[450px] h-[450px] rounded-full bg-purple-600/20 blur-[100px] pointer-events-none"
      />

      <div className="relative z-10 flex flex-col items-center text-center px-6">
        {/* Animated Logo */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0, y: 10 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mb-6"
        >
          <KikoLogo size={72} />
        </motion.div>

        {/* Animated Brand Text (K -> KI -> KIK -> KIKO) */}
        <div className="h-16 flex items-center justify-center mb-3">
          <motion.h1
            className="text-4xl md:text-5xl font-extrabold tracking-[0.2em] bg-clip-text text-transparent bg-gradient-to-r from-slate-100 via-purple-200 to-violet-400 font-['Outfit']"
          >
            {letters}
            {letters.length < 4 && (
              <span className="inline-block w-[3px] h-8 ml-1 bg-purple-400 animate-pulse align-middle" />
            )}
          </motion.h1>
        </div>

        {/* Subtitle */}
        <AnimatePresence>
          {letters.length >= 3 && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-sm md:text-base text-slate-400 font-light tracking-widest uppercase"
            >
              Your Personal AI Companion
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Footer subtle brand mark */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        transition={{ delay: 1, duration: 1 }}
        className="absolute bottom-8 text-xs text-slate-500 tracking-wider"
      >
        KIKO OS • Pure Experience
      </motion.div>
    </motion.div>
  );
};
