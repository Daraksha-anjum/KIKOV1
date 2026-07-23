import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Sparkles, Check, BookOpen, Briefcase, Rocket, HeartPulse, Compass } from 'lucide-react';
import { useKikoStore } from '../../store/useKikoStore';
import type { FocusMode } from '../../types';

export const ProfileScreen: React.FC = () => {
  const { user, updateUserProfile, updateFocusMode } = useKikoStore();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [saved, setSaved] = useState(false);

  const focusModes: { mode: FocusMode; label: string; desc: string; icon: React.ReactNode }[] = [
    { mode: 'Student', label: 'Student', desc: 'Studies, exams, assignments & research', icon: <BookOpen size={18} className="text-blue-400" /> },
    { mode: 'Professional', label: 'Professional', desc: 'Projects, career growth, meetings & productivity', icon: <Briefcase size={18} className="text-purple-400" /> },
    { mode: 'Entrepreneur', label: 'Entrepreneur', desc: 'Startups, strategy, product development & scaling', icon: <Rocket size={18} className="text-amber-400" /> },
    { mode: 'Wellness', label: 'Wellness', desc: 'Mindfulness, fitness, routine & personal balance', icon: <HeartPulse size={18} className="text-emerald-400" /> },
    { mode: 'General', label: 'General', desc: 'Daily life balance, curiosity & open exploration', icon: <Compass size={18} className="text-indigo-400" /> },
  ];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({ name, email });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="w-full max-w-3xl mx-auto p-4 md:p-8 space-y-6 select-none"
    >
      {/* Header */}
      <div className="pb-4 border-b border-slate-800/60 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-['Outfit'] text-slate-100">User Profile</h1>
          <p className="text-xs text-slate-400 font-light">
            Manage your personal context so KIKO understands your daily priorities.
          </p>
        </div>

        <div className="px-3 py-1.5 rounded-full bg-violet-600/15 border border-violet-500/30 text-purple-300 text-xs font-medium flex items-center gap-1.5">
          <Sparkles size={14} />
          <span>{user.focusMode} Context</span>
        </div>
      </div>

      {/* User Info Card */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 via-violet-600 to-indigo-600 flex items-center justify-center text-white text-2xl font-extrabold shadow-lg shadow-purple-950/40">
            {user.name.charAt(0)}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100 font-['Outfit']">{user.name}</h2>
            <p className="text-xs text-slate-400">{user.email}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-4 border-t border-slate-800/60">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Display Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 outline-none focus:border-purple-500/60"
                />
                <User size={15} className="absolute left-3 top-3 text-slate-500" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 outline-none focus:border-purple-500/60"
                />
                <Mail size={15} className="absolute left-3 top-3 text-slate-500" />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition-all shadow-md flex items-center gap-1.5"
            >
              {saved ? <Check size={15} className="text-emerald-300" /> : null}
              <span>{saved ? 'Saved Profile' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Focus Mode Selector */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-200 font-['Outfit']">Focus Mode Context</h3>
          <p className="text-xs text-slate-400 font-light mt-0.5">
            Select your current life context. KIKO's companion warmth remains constant while aligning advice to your active domain.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {focusModes.map((item) => {
            const isSelected = user.focusMode === item.mode;
            return (
              <motion.button
                key={item.mode}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => updateFocusMode(item.mode)}
                className={`flex items-start gap-3.5 p-4 rounded-xl text-left border transition-all ${
                  isSelected
                    ? 'bg-violet-600/20 border-violet-500/50 shadow-md shadow-violet-950/20'
                    : 'bg-slate-950/60 border-slate-800/60 hover:border-slate-700'
                }`}
              >
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 shrink-0">
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-100">{item.label}</span>
                    {isSelected && <Check size={14} className="text-purple-400" />}
                  </div>
                  <p className="text-[11px] text-slate-400 font-light mt-1 leading-snug">
                    {item.desc}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
