import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, MessageSquare, HeartHandshake, User, Settings, PanelLeftClose, PanelLeft } from 'lucide-react';
import { useKikoStore } from '../../store/useKikoStore';
import { KikoLogo } from '../../components/KikoLogo';

export const Sidebar: React.FC = () => {
  const {
    chats,
    activeChatId,
    activeTab,
    sidebarOpen,
    user,
    startNewChat,
    selectChat,
    setActiveTab,
    toggleSidebar,
  } = useKikoStore();

  return (
    <>
      {/* Mobile Toggle Button when sidebar is closed */}
      {!sidebarOpen && (
        <button
          onClick={toggleSidebar}
          className="fixed top-4 left-4 z-40 p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors backdrop-blur-md"
          title="Open Sidebar"
        >
          <PanelLeft size={20} />
        </button>
      )}

      <AnimatePresence mode="wait">
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -280, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -280, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="fixed md:static inset-y-0 left-0 z-30 w-72 bg-[#0E1017] border-r border-slate-800/60 flex flex-col justify-between p-4 select-none shrink-0"
          >
            {/* Top Brand & Header */}
            <div>
              <div className="flex items-center justify-between mb-6 px-2 pt-1">
                <div 
                  onClick={startNewChat}
                  className="flex items-center gap-3 cursor-pointer group"
                >
                  <KikoLogo size={32} />
                  <div>
                    <h2 className="text-base font-bold tracking-wider text-slate-100 font-['Outfit'] group-hover:text-purple-300 transition-colors">
                      KIKO
                    </h2>
                    <p className="text-[10px] text-slate-500 font-light tracking-widest uppercase">Companion</p>
                  </div>
                </div>

                <button
                  onClick={toggleSidebar}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800/50 transition-colors"
                  title="Close Sidebar"
                >
                  <PanelLeftClose size={18} />
                </button>
              </div>

              {/* + New Chat Button */}
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={startNewChat}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white font-medium text-sm shadow-md shadow-purple-950/40 hover:brightness-110 transition-all mb-6"
              >
                <Plus size={18} />
                <span>New Chat</span>
              </motion.button>

              {/* Navigation Items */}
              <div className="space-y-6">
                {/* Recent Chats Section */}
                <div>
                  <div className="px-2 mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Recent Chats
                    </span>
                  </div>

                  <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                    {chats.length === 0 ? (
                      <p className="px-2 text-xs text-slate-600 italic">No recent chats yet</p>
                    ) : (
                      chats.map((chat) => {
                        const isActive = activeTab === 'chat' && activeChatId === chat.id;
                        return (
                          <button
                            key={chat.id}
                            onClick={() => selectChat(chat.id)}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-left transition-all group ${
                              isActive
                                ? 'bg-violet-600/15 text-purple-200 border border-violet-500/30 font-medium'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                            }`}
                          >
                            <MessageSquare size={15} className={isActive ? 'text-purple-400' : 'text-slate-500 group-hover:text-slate-400'} />
                            <span className="truncate flex-1">{chat.title}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Core Life & System Navigation */}
                <div className="space-y-1 pt-2 border-t border-slate-800/50">
                  <div className="px-2 mb-2 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Spaces
                  </div>

                  {/* Life */}
                  <button
                    onClick={() => setActiveTab('life')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                      activeTab === 'life'
                        ? 'bg-violet-600/20 text-purple-200 border border-violet-500/30'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                    }`}
                  >
                    <HeartHandshake size={16} className={activeTab === 'life' ? 'text-purple-400' : 'text-slate-400'} />
                    <span>Life</span>
                    <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded bg-violet-950/80 text-violet-400 border border-violet-800/40 font-mono">
                      NEW
                    </span>
                  </button>

                  {/* Settings */}
                  <button
                    onClick={() => setActiveTab('settings')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                      activeTab === 'settings'
                        ? 'bg-violet-600/20 text-purple-200 border border-violet-500/30'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                    }`}
                  >
                    <Settings size={16} className={activeTab === 'settings' ? 'text-purple-400' : 'text-slate-400'} />
                    <span>Settings</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Profile Footer */}
            <div className="pt-3 border-t border-slate-800/60">
              <button
                onClick={() => setActiveTab('profile')}
                className={`w-full flex items-center gap-3 p-2 rounded-xl transition-all ${
                  activeTab === 'profile'
                    ? 'bg-violet-600/20 border border-violet-500/30'
                    : 'hover:bg-slate-800/40'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                  {user.name.charAt(0)}
                </div>
                <div className="flex-1 text-left min-w-0">
                  <p className="text-xs font-semibold text-slate-200 truncate">{user.name}</p>
                  <p className="text-[10px] text-purple-400 font-medium truncate">{user.focusMode} Mode</p>
                </div>
                <User size={15} className="text-slate-500 shrink-0" />
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};
