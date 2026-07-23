import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Moon, Bell, Shield, Key, ToggleLeft, ToggleRight, Check, Copy, Terminal, Radio, RefreshCw, Zap } from 'lucide-react';
import { requestNotificationPermissionAndToken } from '../../firebase/messaging';
import type { NotificationDiagnosticsState } from '../../firebase/messaging';
import { showTestNotification } from '../../firebase/notifications';
import { API_BASE_URL } from '../../utils/config';

interface SchedulerStatusData {
  scheduler_running: boolean;
  firebase_admin_connected: boolean;
  registered_devices_count: number;
  pending_moments_count: number;
  last_check_time: string | null;
  last_delivery_info: any;
}

export const SettingsScreen: React.FC = () => {
  const [notifications, setNotifications] = useState(true);
  const [privacyMode, setPrivacyMode] = useState(true);

  // FCM & Scheduler Diagnostics State
  const [diagnostics, setDiagnostics] = useState<NotificationDiagnosticsState>({
    firebaseInitialized: false,
    permissionStatus: 'default',
    swRegistered: false,
    fcmToken: null,
    error: null,
  });

  const [schedulerData, setSchedulerData] = useState<SchedulerStatusData>({
    scheduler_running: false,
    firebase_admin_connected: false,
    registered_devices_count: 0,
    pending_moments_count: 0,
    last_check_time: null,
    last_delivery_info: null,
  });

  const [loadingDiagnostics, setLoadingDiagnostics] = useState(false);
  const [forcingScheduler, setForcingScheduler] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [testSent, setTestSent] = useState(false);

  const fetchSchedulerStatus = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/scheduler/status`);
      if (res.ok) {
        const data = await res.json();
        setSchedulerData(data);
      }
    } catch (e) {
      console.warn('[Settings] Could not fetch scheduler status:', e);
    }
  };

  const runDiagnostics = async () => {
    setLoadingDiagnostics(true);
    const result = await requestNotificationPermissionAndToken();
    setDiagnostics(result);
    await fetchSchedulerStatus();
    setLoadingDiagnostics(false);
  };

  useEffect(() => {
    runDiagnostics();
  }, []);

  const handleForceSchedulerCheck = async () => {
    setForcingScheduler(true);
    try {
      await fetch(`${API_BASE_URL}/scheduler/force-check`, { method: 'POST' });
      await fetchSchedulerStatus();
    } catch (e) {
      console.warn('[Settings] Error forcing scheduler:', e);
    }
    setForcingScheduler(false);
  };

  const handleCopyToken = () => {
    if (diagnostics.fcmToken) {
      navigator.clipboard.writeText(diagnostics.fcmToken);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2000);
    }
  };

  const handleSendTestNotification = async () => {
    const success = await showTestNotification();
    if (success) {
      setTestSent(true);
      setTimeout(() => setTestSent(false), 3000);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="w-full max-w-3xl mx-auto p-4 md:p-8 space-y-6 select-none pb-20"
    >
      {/* Header */}
      <div className="pb-4 border-b border-slate-800/60">
        <h1 className="text-2xl font-bold font-['Outfit'] text-slate-100">Settings</h1>
        <p className="text-xs text-slate-400 font-light">
          Manage system preferences, privacy controls, and companion parameters.
        </p>
      </div>

      {/* DEVELOPER CARD: Real Notification Delivery Engine & Scheduler Diagnostics */}
      <div className="bg-slate-900/90 border border-purple-500/40 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-600/20 text-purple-300 border border-purple-500/30">
              <Terminal size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                Notification Delivery Diagnostics
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-violet-950 text-purple-300 border border-purple-800/40 font-mono">
                  DEV TOOL
                </span>
              </h3>
              <p className="text-xs text-slate-400 font-light">
                Sprint 4D real FCM push scheduler & background loop status
              </p>
            </div>
          </div>

          <button
            onClick={runDiagnostics}
            disabled={loadingDiagnostics}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white flex items-center gap-1"
          >
            <RefreshCw size={13} className={loadingDiagnostics ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Diagnostics Status Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 font-mono text-xs">
          {/* 1. Scheduler Status */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-400 text-[11px]">Scheduler</span>
            <span className={`text-[11px] font-bold ${schedulerData.scheduler_running ? 'text-emerald-400' : 'text-amber-400'}`}>
              {schedulerData.scheduler_running ? '✓ Running' : 'Idle'}
            </span>
          </div>

          {/* 2. Firebase Admin Connection */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-400 text-[11px]">Firebase Admin</span>
            <span className={`text-[11px] font-bold ${schedulerData.firebase_admin_connected ? 'text-emerald-400' : 'text-purple-300'}`}>
              {schedulerData.firebase_admin_connected ? '✓ Connected' : 'Simulation'}
            </span>
          </div>

          {/* 3. FCM Permission */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-400 text-[11px]">Permission</span>
            <span className={`text-[11px] font-bold capitalize ${diagnostics.permissionStatus === 'granted' ? 'text-emerald-400' : 'text-amber-400'}`}>
              {diagnostics.permissionStatus}
            </span>
          </div>

          {/* 4. Registered Devices */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-400 text-[11px]">Devices</span>
            <span className="text-[11px] font-bold text-slate-200">
              {schedulerData.registered_devices_count} Registered
            </span>
          </div>

          {/* 5. Pending Moments */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-400 text-[11px]">Pending Moments</span>
            <span className="text-[11px] font-bold text-purple-300">
              {schedulerData.pending_moments_count} Active
            </span>
          </div>

          {/* 6. FCM Token */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-400 text-[11px]">FCM Token</span>
            <span className={`text-[11px] font-bold ${diagnostics.fcmToken ? 'text-emerald-400' : 'text-amber-400'}`}>
              {diagnostics.fcmToken ? '✓ Active' : 'Pending'}
            </span>
          </div>
        </div>

        {/* Last Notification History Info */}
        {schedulerData.last_delivery_info && (
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
              <span>LAST NOTIFICATION DELIVERY LOG</span>
              <span className="text-emerald-400 font-bold">{schedulerData.last_delivery_info.status}</span>
            </div>
            <p className="text-[11px] text-slate-300 font-mono">
              Moment ID: {schedulerData.last_delivery_info.moment_id} • Sent At: {schedulerData.last_delivery_info.sent_at}
            </p>
          </div>
        )}

        {/* Diagnostics Actions */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            onClick={handleForceSchedulerCheck}
            disabled={forcingScheduler}
            className="flex-1 min-w-[160px] px-3.5 py-2.5 rounded-xl bg-purple-900/40 hover:bg-purple-900/60 text-purple-200 border border-purple-700/50 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
          >
            <Zap size={14} className="text-amber-400" />
            <span>{forcingScheduler ? 'Checking...' : '⚡ Force Scheduler'}</span>
          </button>

          {diagnostics.fcmToken && (
            <button
              onClick={handleCopyToken}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-200 border border-slate-800 text-xs font-medium flex items-center gap-1.5 transition-all"
            >
              {copiedToken ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              <span>{copiedToken ? 'Copied!' : 'Copy Token'}</span>
            </button>
          )}

          <button
            onClick={handleSendTestNotification}
            className="flex-1 min-w-[170px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:brightness-110 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-md transition-all"
          >
            <Radio size={15} />
            <span>{testSent ? 'Sent! 🎉' : '🧪 Test Push'}</span>
          </button>
        </div>
      </div>

      {/* Theme Options */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-purple-400">
            <Moon size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-200">Appearance & Theme</h3>
            <p className="text-xs text-slate-400 font-light">Dark theme optimized for calm concentration</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="p-3 rounded-xl bg-violet-600/20 border border-violet-500/50 flex items-center justify-between text-xs font-semibold text-purple-200">
            <span>Midnight Dark (Default)</span>
            <span className="w-2 h-2 rounded-full bg-purple-400" />
          </div>
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 opacity-50 cursor-not-allowed flex items-center justify-between text-xs text-slate-500">
            <span>Light Theme (Unavailable)</span>
          </div>
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-blue-400">
              <Bell size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-200">Companion Check-ins</h3>
              <p className="text-xs text-slate-400 font-light">Receive soft daily reminders and context updates</p>
            </div>
          </div>

          <button
            onClick={() => setNotifications(!notifications)}
            className="text-purple-400 hover:text-purple-300 transition-colors"
          >
            {notifications ? <ToggleRight size={32} /> : <ToggleLeft size={32} className="text-slate-600" />}
          </button>
        </div>
      </div>

      {/* Privacy Controls */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400">
              <Shield size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-200">Local Memory Vault</h3>
              <p className="text-xs text-slate-400 font-light">Keep memory logs strictly stored on device</p>
            </div>
          </div>

          <button
            onClick={() => setPrivacyMode(!privacyMode)}
            className="text-purple-400 hover:text-purple-300 transition-colors"
          >
            {privacyMode ? <ToggleRight size={32} /> : <ToggleLeft size={32} className="text-slate-600" />}
          </button>
        </div>
      </div>

      {/* Account Placeholder */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-400">
            <Key size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-200">Account & Security</h3>
            <p className="text-xs text-slate-400 font-light">Manage session keys and local data backup</p>
          </div>
        </div>

        <button className="px-3.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white">
          Manage
        </button>
      </div>
    </motion.div>
  );
};
