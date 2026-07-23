import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useKikoStore } from '../../store/useKikoStore';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';
import { MessageComposer } from './MessageComposer';
import { Sparkles, BellRing, CheckCircle2 } from 'lucide-react';
import { requestNotificationPermissionAndToken } from '../../firebase/messaging';

export const ActiveConversationState = () => {
  const { chats, activeChatId, isTyping, sendMessage } = useKikoStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [notiPermission, setNotiPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [enablingNoti, setEnablingNoti] = useState(false);
  const [notiSuccess, setNotiSuccess] = useState(false);

  const activeChat = chats.find((c) => c.id === activeChatId);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if ('Notification' in window) {
      setNotiPermission(Notification.permission);
    }
    scrollToBottom();
  }, [activeChat?.messages, isTyping]);

  const handleEnableNotifications = async () => {
    setEnablingNoti(true);
    const result = await requestNotificationPermissionAndToken();
    if ('Notification' in window) {
      setNotiPermission(Notification.permission);
    }
    if (result.permissionStatus === 'granted' && result.fcmToken) {
      setNotiSuccess(true);
      setTimeout(() => setNotiSuccess(false), 4000);
    }
    setEnablingNoti(false);
  };

  if (!activeChat) return null;

  return (
    <div className="w-full h-full flex flex-col justify-between max-w-4xl mx-auto px-4 pb-4 select-text">
      {/* Active Conversation Title Header */}
      <div className="py-3 px-2 border-b border-slate-800/60 flex items-center justify-between shrink-0 mb-2">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-purple-400" />
          <h2 className="text-sm font-semibold text-slate-200 truncate font-['Outfit']">
            {activeChat.title}
          </h2>
        </div>
        <span className="text-[11px] text-slate-500 font-mono">
          {activeChat.timestamp}
        </span>
      </div>

      {/* NOTIFICATION ENABLE BANNER IN CHAT THREAD */}
      {(notiPermission === 'default' || notiSuccess) && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-2 mb-2 p-3 rounded-2xl bg-purple-950/60 border border-purple-500/40 shadow-md flex items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-purple-600/30 text-purple-300">
              {notiSuccess ? <CheckCircle2 size={16} className="text-emerald-400" /> : <BellRing size={16} />}
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100">
                {notiSuccess ? 'Notifications Active! 🎉' : 'Allow Push Reminders'}
              </h4>
              <p className="text-[11px] text-slate-400 font-light">
                {notiSuccess ? 'KIKO can now reach out on your phone.' : 'Tap to receive proactive reminders.'}
              </p>
            </div>
          </div>

          {!notiSuccess && (
            <button
              onClick={handleEnableNotifications}
              disabled={enablingNoti}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:brightness-110 text-white text-xs font-semibold shrink-0 shadow-sm"
            >
              {enablingNoti ? 'Allowing...' : 'Enable 🔔'}
            </button>
          )}
        </motion.div>
      )}

      {/* Messages Thread Container */}
      <div className="flex-1 overflow-y-auto px-2 py-4 space-y-4">
        {/* Date Separator */}
        <div className="flex items-center justify-center my-4">
          <span className="px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-[11px] text-slate-400 font-mono">
            Conversation History
          </span>
        </div>

        {/* Message Log */}
        {activeChat.messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {/* Typing Indicator */}
        <AnimatePresence>
          {isTyping && <TypingIndicator />}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Persistent Message Composer at Bottom */}
      <div className="shrink-0 pt-2 border-t border-slate-800/40">
        <MessageComposer onSend={sendMessage} disabled={isTyping} compact />
      </div>
    </div>
  );
};
