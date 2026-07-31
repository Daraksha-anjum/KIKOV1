import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar as CalendarIcon, Check, BellRing, LogOut, User as UserIcon, PanelLeft } from 'lucide-react';
import { useKikoStore } from './store/useKikoStore';
import { SplashScreen } from './components/SplashScreen';
import { StatusIndicator } from './components/StatusIndicator';
import { TimelinePanel } from './components/TimelinePanel';
import { Sidebar } from './features/sidebar/Sidebar';
import { CompanionScreen } from './features/companion/CompanionScreen';
import { LifeScreen } from './features/life/LifeScreen';
import { ProfileScreen } from './features/profile/ProfileScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { bootstrapNotifications, requestNotificationPermissionAndToken } from './firebase/messaging';
import { useAuth } from './hooks/useAuth';

export function App() {
  const { isSplashVisible, activeTab, sidebarOpen, toggleSidebar, toggleTimeline } = useKikoStore();
  const { userProfile, logout } = useAuth();
  const [notiPermission, setNotiPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [enablingNoti, setEnablingNoti] = useState(false);
  const [notiSuccess, setNotiSuccess] = useState(false);

  const checkPermission = () => {
    if ('Notification' in window) {
      setNotiPermission(Notification.permission);
    } else {
      setNotiPermission('unsupported');
    }
  };

  useEffect(() => {
    checkPermission();
    bootstrapNotifications().then(() => checkPermission()).catch(() => checkPermission());
  }, []);

  const handleTopBarEnableNoti = async () => {
    setEnablingNoti(true);
    const res = await requestNotificationPermissionAndToken();
    checkPermission();
    if (res.permissionStatus === 'granted' && res.fcmToken) {
      setNotiSuccess(true);
      setTimeout(() => setNotiSuccess(false), 4000);
    }
    setEnablingNoti(false);
  };

  return (
    <div className="w-screen h-screen flex overflow-hidden bg-[#0B0D12] text-slate-100 font-sans selection:bg-purple-500/30 selection:text-purple-200">
      {/* Splash Screen overlay */}
      <AnimatePresence>
        {isSplashVisible && <SplashScreen key="splash" />}
      </AnimatePresence>

      {/* Timeline Slide-Over Panel */}
      <TimelinePanel />

      {/* Main Companion Layout */}
      {!isSplashVisible && (
        <div className="flex w-full h-full relative overflow-hidden">
          {/* Mobile Backdrop when Sidebar is open */}
          {sidebarOpen && (
            <div
              onClick={toggleSidebar}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs z-25 md:hidden"
            />
          )}

          {/* Sidebar */}
          <Sidebar />

          {/* Main Content Viewport */}
          <div className="flex-1 flex flex-col h-full min-w-0 relative overflow-hidden bg-[#0D0F16]">
            {/* Top Navigation Bar */}
            <header className="h-14 px-3 sm:px-4 md:px-6 border-b border-slate-800/50 flex items-center justify-between shrink-0 bg-slate-950/40 backdrop-blur-md z-20">
              <div className="flex items-center gap-2">
                {!sidebarOpen && (
                  <button
                    onClick={toggleSidebar}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
                    title="Open Navigation Menu"
                  >
                    <PanelLeft size={19} />
                  </button>
                )}
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest font-mono truncate">
                  {activeTab === 'chat' ? 'Companion Hub' : activeTab}
                </span>
              </div>

              {/* Status Indicator, User Profile, Notifications & Timeline */}
              <div className="flex items-center gap-2.5">
                <StatusIndicator />

                {/* User Profile Badge */}
                {userProfile && (
                  <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-800/80 text-xs text-slate-300">
                    <UserIcon size={13} className="text-purple-400" />
                    <span className="font-medium">{userProfile.displayName || userProfile.email?.split('@')[0]}</span>
                  </div>
                )}

                {/* ALWAYS-VISIBLE NOTIFICATION TRIGGER BUTTON */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleTopBarEnableNoti}
                  disabled={enablingNoti}
                  className={`relative p-2 rounded-full border text-xs font-medium flex items-center gap-1.5 transition-all duration-300 ${
                    notiSuccess || notiPermission === 'granted'
                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                      : 'bg-purple-900/40 border-purple-500/50 text-purple-200 hover:bg-purple-800/60'
                  }`}
                  title={notiPermission === 'granted' ? 'Notifications Active' : 'Enable KIKO Notifications'}
                >
                  {notiSuccess || notiPermission === 'granted' ? (
                    <Check size={16} className="text-emerald-400" />
                  ) : (
                    <BellRing size={16} className="text-purple-300 animate-bounce" />
                  )}

                  {notiPermission !== 'granted' && !notiSuccess && (
                    <span className="hidden sm:inline font-semibold pr-1">Enable 🔔</span>
                  )}
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={toggleTimeline}
                  className="relative p-2 rounded-full bg-slate-900/90 border border-slate-800/80 text-purple-300 hover:text-white hover:border-purple-500/50 shadow-sm transition-all duration-300"
                  title="Open KIKO Timeline"
                >
                  <CalendarIcon size={16} />
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
                </motion.button>

                {/* Logout Button */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={logout}
                  className="p-2 rounded-full bg-slate-900/90 border border-slate-800/80 text-slate-400 hover:text-red-400 hover:border-red-500/40 transition-all duration-300"
                  title="Sign Out"
                >
                  <LogOut size={16} />
                </motion.button>
              </div>
            </header>

            {/* Active View Container */}
            <main className="flex-1 overflow-hidden relative">
              <AnimatePresence mode="wait">
                {activeTab === 'chat' && (
                  <motion.div
                    key="tab-chat"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="w-full h-full"
                  >
                    <CompanionScreen />
                  </motion.div>
                )}

                {activeTab === 'life' && (
                  <motion.div
                    key="tab-life"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="w-full h-full overflow-y-auto"
                  >
                    <LifeScreen />
                  </motion.div>
                )}

                {activeTab === 'profile' && (
                  <motion.div
                    key="tab-profile"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="w-full h-full overflow-y-auto"
                  >
                    <ProfileScreen />
                  </motion.div>
                )}

                {activeTab === 'settings' && (
                  <motion.div
                    key="tab-settings"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="w-full h-full overflow-y-auto"
                  >
                    <SettingsScreen />
                  </motion.div>
                )}
              </AnimatePresence>
            </main>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
