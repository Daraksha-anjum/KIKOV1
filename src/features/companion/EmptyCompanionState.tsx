import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useKikoStore } from '../../store/useKikoStore';
import { MessageComposer } from './MessageComposer';
import { COMPANION_STATEMENTS, SUGGESTION_CHIPS } from '../../utils/companionUtils';
import { MessageSquare, Clock, Heart, Sparkles, BellRing, CheckCircle2 } from 'lucide-react';
import { requestNotificationPermissionAndToken } from '../../firebase/messaging';

export const EmptyCompanionState: React.FC = () => {
  const { user, sendMessage, chats, selectChat, companionFeed, startConversationFromMoment } = useKikoStore();
  const [showQuestion, setShowQuestion] = useState(false);
  const [statement, setStatement] = useState('');
  const [notiPermission, setNotiPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [enablingNoti, setEnablingNoti] = useState(false);
  const [notiEnabledSuccess, setNotiEnabledSuccess] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowQuestion(true);
    }, 700);

    const randStmt = COMPANION_STATEMENTS[Math.floor(Math.random() * COMPANION_STATEMENTS.length)];
    setStatement(randStmt);

    if ('Notification' in window) {
      setNotiPermission(Notification.permission);
    } else {
      setNotiPermission('unsupported');
    }

    return () => clearTimeout(timer);
  }, []);

  const handleEnableNotifications = async () => {
    setEnablingNoti(true);
    const result = await requestNotificationPermissionAndToken();
    if ('Notification' in window) {
      setNotiPermission(Notification.permission);
    }
    if (result.permissionStatus === 'granted' && result.fcmToken) {
      setNotiEnabledSuccess(true);
      setTimeout(() => setNotiEnabledSuccess(false), 4000);
    }
    setEnablingNoti(false);
  };

  // Compute the single highest priority active moment (HIGH > MEDIUM > LOW)
  const getTopPriorityMoment = () => {
    if (!companionFeed || companionFeed.length === 0) return null;

    const high = companionFeed.find((m) => m.priority === 'high' && m.status !== 'DISMISSED');
    if (high) return high;

    const medium = companionFeed.find((m) => m.priority === 'medium' && m.status !== 'DISMISSED');
    if (medium) return medium;

    const low = companionFeed.find((m) => m.priority === 'low' && m.status !== 'DISMISSED');
    return low || null;
  };

  const topMoment = getTopPriorityMoment();

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col items-center justify-center min-h-[80vh] px-4 py-8 select-none">
      {/* Greeting Header */}
      <div className="text-center mb-6 space-y-2">
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-3xl md:text-5xl font-extrabold tracking-tight font-['Outfit'] text-slate-100"
        >
          Hello, <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-300 via-violet-400 to-indigo-300">{user.name}</span>.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-lg md:text-xl text-slate-400 font-light tracking-wide"
        >
          I'm <span className="font-semibold text-slate-200">KIKO</span>, your AI Companion.
        </motion.p>

        <AnimatePresence>
          {showQuestion && (
            <motion.div
              initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="pt-2 text-base md:text-lg font-medium text-purple-300/90 tracking-wide"
            >
              How are you feeling today?
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* NOTIFICATION ENABLE BANNER (Shown when permission is default or enabling) */}
      {(notiPermission === 'default' || notiEnabledSuccess) && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-xl mb-5 p-3.5 rounded-2xl bg-purple-950/50 border border-purple-500/40 shadow-lg flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-600/30 text-purple-300">
              {notiEnabledSuccess ? <CheckCircle2 size={18} className="text-emerald-400" /> : <BellRing size={18} />}
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100">
                {notiEnabledSuccess ? 'Notifications Active! 🎉' : 'Enable Proactive Reminders'}
              </h4>
              <p className="text-[11px] text-slate-400 font-light">
                {notiEnabledSuccess
                  ? 'KIKO can now reach out with soft reminders on your phone.'
                  : 'Tap below to allow KIKO to send scheduled reminders.'}
              </p>
            </div>
          </div>

          {!notiEnabledSuccess && (
            <button
              onClick={handleEnableNotifications}
              disabled={enablingNoti}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:brightness-110 text-white text-xs font-semibold shrink-0 shadow-md transition-all"
            >
              {enablingNoti ? 'Allowing...' : 'Enable 🔔'}
            </button>
          )}
        </motion.div>
      )}

      {/* SINGLE HIGHEST PRIORITY MOMENT CARD: "💜 For You Today" */}
      {topMoment && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="w-full max-w-xl mb-6 p-4 rounded-2xl bg-gradient-to-r from-violet-950/40 via-slate-900 to-purple-950/40 border border-purple-500/40 shadow-xl space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5 font-['Outfit']">
              <Heart size={14} className="text-purple-400 fill-purple-400/20" />
              For You Today
            </span>
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-violet-900/60 text-purple-200 font-mono capitalize">
              {topMoment.title || topMoment.type}
            </span>
          </div>

          <p className="text-xs md:text-sm text-slate-200 leading-relaxed font-light">
            "{topMoment.message}"
          </p>

          <div className="flex justify-end pt-1">
            <button
              onClick={() => startConversationFromMoment(topMoment.id)}
              className="px-4 py-1.5 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/40 text-xs font-medium flex items-center gap-1.5 transition-all"
            >
              <Sparkles size={13} /> Talk with KIKO
            </button>
          </div>
        </motion.div>
      )}

      {/* Large Premium Input Composer */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="w-full mb-3"
      >
        <MessageComposer onSend={sendMessage} />
      </motion.div>

      {/* Subtle Companion Statement */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.7 }}
        transition={{ duration: 0.8, delay: 0.6 }}
        className="text-xs md:text-sm text-slate-400 font-light text-center mb-6 max-w-lg italic"
      >
        "{statement}"
      </motion.p>

      {/* Suggestion Chips */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.7 }}
        className="w-full mb-8"
      >
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {SUGGESTION_CHIPS.map((chip, idx) => (
            <motion.button
              key={idx}
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => sendMessage(chip.prompt)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-purple-500/40 text-xs md:text-sm text-slate-300 hover:text-white shadow-sm hover:shadow-purple-950/30 transition-all duration-200"
            >
              <span>{chip.icon}</span>
              <span>{chip.label}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Recent Chats Section Only */}
      {chats.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="w-full border-t border-slate-800/60 pt-6"
        >
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Clock size={13} />
              Recent Conversations
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {chats.slice(0, 4).map((chat) => (
              <motion.button
                key={chat.id}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => selectChat(chat.id)}
                className="flex flex-col text-left p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-violet-500/30 hover:bg-slate-800/40 transition-all duration-200 group"
              >
                <div className="flex items-center gap-2 mb-1">
                  <MessageSquare size={14} className="text-purple-400 group-hover:text-purple-300 shrink-0" />
                  <span className="text-xs font-semibold text-slate-200 truncate group-hover:text-purple-200">
                    {chat.title}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate pl-5">
                  {chat.preview}
                </p>
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};
