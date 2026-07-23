import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Calendar as CalendarIcon, Clock, Check, Sparkles, MessageCircle, BellOff } from 'lucide-react';
import { useKikoStore } from '../store/useKikoStore';

export const TimelinePanel: React.FC = () => {
  const {
    isTimelineOpen,
    toggleTimeline,
    companionFeed,
    timelineEvents,
    fetchTimeline,
    addManualTimelineEvent,
    handleMomentAction,
  } = useKikoStore();

  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('09:00');
  const [category, setCategory] = useState('Event');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isTimelineOpen) {
      fetchTimeline();
    }
  }, [isTimelineOpen, fetchTimeline]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSaving(true);
    await addManualTimelineEvent({
      title: title.trim(),
      date,
      time,
      category,
      importance: 'HIGH',
    });
    setSaving(false);
    setTitle('');
    setShowAddModal(false);
  };

  const sections = [
    { key: 'Today', label: 'Today', icon: '📌' },
    { key: 'Tomorrow', label: 'Tomorrow', icon: '🗓️' },
    { key: 'This Week', label: 'This Week', icon: '📅' },
    { key: 'Upcoming', label: 'Upcoming', icon: '🔮' },
  ];

  return (
    <AnimatePresence>
      {isTimelineOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={toggleTimeline}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          {/* Slide-Over Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md h-full bg-[#0D0F17] border-l border-slate-800/80 shadow-2xl flex flex-col z-10 select-none"
          >
            {/* Panel Header */}
            <div className="p-5 border-b border-slate-800/60 flex items-center justify-between shrink-0 bg-slate-950/40">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-violet-600/20 text-purple-300 border border-violet-500/30">
                  <CalendarIcon size={20} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-100 font-['Outfit'] flex items-center gap-2">
                    KIKO Timeline
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-violet-950 text-purple-300 border border-purple-800/40 font-mono">
                      Feed & Events
                    </span>
                  </h2>
                  <p className="text-[11px] text-slate-400 font-light">
                    Proactive moments & time intelligence
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowAddModal(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium flex items-center gap-1 shadow-sm"
                >
                  <Plus size={14} /> New Event
                </motion.button>
                <button
                  onClick={toggleTimeline}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Content Container */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Manual Add Event Inline Form */}
              <AnimatePresence>
                {showAddModal && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    onSubmit={handleCreateEvent}
                    className="p-4 rounded-2xl bg-slate-900 border border-violet-500/40 space-y-3 shadow-lg"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                        Create Timeline Milestone
                      </span>
                      <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-500 hover:text-slate-300">
                        <X size={14} />
                      </button>
                    </div>

                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. System Design Interview with Google"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-purple-500/60"
                      required
                    />

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1 font-mono">Date</label>
                        <input
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1 font-mono">Time</label>
                        <input
                          type="time"
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1 font-mono">Category</label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 outline-none"
                        >
                          <option value="Event">Event</option>
                          <option value="Interview">Interview</option>
                          <option value="Exam">Exam</option>
                          <option value="Reminder">Reminder</option>
                          <option value="Birthday">Birthday</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium flex items-center gap-1 shadow-md"
                      >
                        {saving ? 'Saving...' : <><Check size={14} /> Add to Timeline</>}
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* 1. COMPANION FEED SECTION (Top) */}
              <div className="space-y-3 pb-4 border-b border-slate-800/60">
                <div className="flex items-center gap-2 px-1">
                  <Sparkles size={16} className="text-purple-400" />
                  <h3 className="text-xs font-bold text-purple-300 uppercase tracking-wider font-mono">
                    Companion Feed
                  </h3>
                  <span className="text-[10px] text-slate-500 font-mono">({companionFeed.length} moments)</span>
                </div>

                {companionFeed.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/40 text-[11px] text-slate-600 italic">
                    KIKO is keeping watch. Proactive moments will appear here as key moments arrive.
                  </div>
                ) : (
                  companionFeed.map((moment: any) => (
                    <motion.div
                      key={moment.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-purple-950/20 border border-purple-500/30 shadow-lg space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-purple-200 font-['Outfit']">
                          {moment.title}
                        </span>
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-violet-900/60 text-purple-300 border border-purple-700/40 font-mono capitalize">
                          {moment.type.replace('_', ' ')}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed font-light">
                        "{moment.message}"
                      </p>

                      {/* Moment Action Controls */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                        <button
                          onClick={() => handleMomentAction(moment.id, 'dismiss')}
                          className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-300 transition-colors"
                        >
                          <BellOff size={12} /> Dismiss
                        </button>

                        <button
                          onClick={() => handleMomentAction(moment.id, 'interact', moment.action_prompt)}
                          className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/40 text-xs font-medium transition-all"
                        >
                          <MessageCircle size={13} /> Chat with KIKO
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>

              {/* 2. TIMELINE EVENTS SECTION (Bottom) */}
              <div className="space-y-4">
                <div className="px-1 text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Scheduled Milestones
                </div>

                {sections.map((sec) => {
                  const events = timelineEvents[sec.key] || [];
                  return (
                    <div key={sec.key} className="space-y-2">
                      <div className="flex items-center gap-2 px-1">
                        <span className="text-sm">{sec.icon}</span>
                        <h4 className="text-[11px] font-semibold text-slate-400 font-mono">
                          {sec.label}
                        </h4>
                        <span className="text-[10px] text-slate-600 font-mono">({events.length})</span>
                      </div>

                      {events.length === 0 ? (
                        <div className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/40 text-[10px] text-slate-600 italic">
                          No items for {sec.label.toLowerCase()}
                        </div>
                      ) : (
                        events.map((item: any) => (
                          <motion.div
                            key={item.id}
                            whileHover={{ scale: 1.01 }}
                            className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 hover:border-violet-500/30 transition-all shadow-sm space-y-1"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h5 className="text-xs font-bold text-slate-200 leading-snug">
                                {item.title}
                              </h5>
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-violet-950/80 text-purple-300 border border-purple-800/40 font-mono shrink-0">
                                {item.category}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1">
                              <span className="flex items-center gap-1">
                                <Clock size={11} className="text-purple-400" />
                                {item.date} {item.time ? `• ${item.time}` : ''}
                              </span>
                              <span className="capitalize text-slate-600">
                                source: {item.source}
                              </span>
                            </div>
                          </motion.div>
                        ))
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
