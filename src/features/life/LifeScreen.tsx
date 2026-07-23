import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar as CalendarIcon, Plus, Gift, Bell, Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { useKikoStore } from '../../store/useKikoStore';
import type { LifeEvent } from '../../types';

export const LifeScreen: React.FC = () => {
  const { lifeEvents, addLifeEvent } = useKikoStore();
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventCategory, setNewEventCategory] = useState<LifeEvent['category']>('Reminder');

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  const totalDays = 31; // July
  const startDayOffset = 3; // Wednesday

  const categoryIcons: Record<LifeEvent['category'], React.ReactNode> = {
    'Event': <CalendarIcon size={14} className="text-violet-400" />,
    'Birthday': <Gift size={14} className="text-pink-400" />,
    'Reminder': <Bell size={14} className="text-amber-400" />,
    'Important Date': <Star size={14} className="text-indigo-400" />,
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) return;

    addLifeEvent({
      title: newEventTitle.trim(),
      date: '2026-07-28',
      category: newEventCategory,
    });

    setNewEventTitle('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="w-full max-w-5xl mx-auto p-4 md:p-8 space-y-6 select-none"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/60">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-2 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
              <CalendarIcon size={20} />
            </span>
            <h1 className="text-2xl font-bold font-['Outfit'] text-slate-100">Life & Calendar</h1>
          </div>
          <p className="text-xs text-slate-400 font-light">
            KIKO remembers key dates, birthdays, and reminders so you never miss a moment.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200">
            <ChevronLeft size={18} />
          </button>
          <span className="text-sm font-bold font-mono px-3 text-slate-200">July 2026</span>
          <button className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Monthly Grid */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl">
          {/* Days of week header */}
          <div className="grid grid-cols-7 text-center mb-3">
            {daysOfWeek.map((day) => (
              <span key={day} className="text-xs font-semibold text-slate-500 uppercase tracking-wider py-1">
                {day}
              </span>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {/* Blank leading slots */}
            {Array.from({ length: startDayOffset }).map((_, i) => (
              <div key={`blank-${i}`} className="h-16 rounded-xl bg-slate-950/40 border border-transparent" />
            ))}

            {/* Days */}
            {Array.from({ length: totalDays }).map((_, idx) => {
              const dayNum = idx + 1;
              const isToday = dayNum === 22;
              const hasEvents = dayNum === 22 || dayNum === 25 || dayNum === 28;

              return (
                <div
                  key={`day-${dayNum}`}
                  className={`h-16 p-2 rounded-xl border flex flex-col justify-between transition-all ${
                    isToday
                      ? 'bg-violet-600/20 border-violet-500/50 shadow-md shadow-violet-950/30'
                      : 'bg-slate-950/60 border-slate-800/60 hover:border-slate-700'
                  }`}
                >
                  <span className={`text-xs font-bold font-mono ${isToday ? 'text-purple-300' : 'text-slate-300'}`}>
                    {dayNum}
                  </span>

                  {hasEvents && (
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping" />
                      <span className="text-[9px] text-purple-300 truncate font-sans">1 Event</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar Event Cards */}
        <div className="space-y-5">
          {/* Add Quick Event Form */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-xl">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Add Life Milestone</h3>
            <form onSubmit={handleAddEvent} className="space-y-3">
              <input
                type="text"
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                placeholder="e.g. Anniversary Dinner"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-purple-500/60"
              />

              <div className="flex gap-2">
                <select
                  value={newEventCategory}
                  onChange={(e) => setNewEventCategory(e.target.value as any)}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 outline-none"
                >
                  <option value="Reminder">Reminder</option>
                  <option value="Event">Event</option>
                  <option value="Birthday">Birthday</option>
                  <option value="Important Date">Important Date</option>
                </select>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium flex items-center gap-1"
                >
                  <Plus size={15} /> Add
                </button>
              </div>
            </form>
          </div>

          {/* Upcoming Events List */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-xl">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Upcoming Key Dates</h3>
            <div className="space-y-2.5">
              {lifeEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80"
                >
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    {categoryIcons[evt.category]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-200 truncate">{evt.title}</p>
                    <span className="text-[10px] text-slate-500 font-mono">{evt.date} • {evt.category}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
