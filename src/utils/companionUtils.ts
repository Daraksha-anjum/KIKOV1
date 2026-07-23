import type { Chat, LifeEvent } from '../types';

export const COMPANION_PLACEHOLDERS = [
  "What's on your mind today?",
  "Tell me what's happening.",
  "Need help planning something?",
  "Let's figure it out together.",
  "I'm listening...",
];

export const COMPANION_STATEMENTS = [
  "I'll remember what matters, so you don't have to.",
  "I'm here to help you think, remember and grow.",
  "I'll keep track of the little things while you focus on living.",
];

export const SUGGESTION_CHIPS = [
  { icon: '✨', label: 'Plan my day', prompt: 'Help me plan a productive day today.' },
  { icon: '📅', label: 'Add Reminder', prompt: 'Remind me to review my weekly goals.' },
  { icon: '🧠', label: 'Remember Something', prompt: 'I want you to remember that I prefer quiet mornings.' },
  { icon: '🎯', label: 'Set a Goal', prompt: 'Let\'s break down my goal into 3 simple steps.' },
  { icon: '💬', label: 'Just Chat', prompt: 'Hey KIKO, how is your day going?' },
];

/**
 * Generates a succinct, human-readable title based on the user's first prompt.
 */
export function generateChatTitle(firstMessage: string): string {
  const clean = firstMessage.trim();
  if (!clean) return "New Conversation";

  const lower = clean.toLowerCase();
  if (lower.includes('plan my day') || lower.includes('productive day')) return "Daily Plan & Priorities";
  if (lower.includes('reminder') || lower.includes('remind')) return "Personal Reminder";
  if (lower.includes('remember')) return "Memory Record";
  if (lower.includes('goal')) return "Goal Strategy";
  if (lower.includes('chat') || lower.includes('hey')) return "Casual Reflection";
  if (lower.includes('code') || lower.includes('react') || lower.includes('bug')) return "Engineering Discussion";

  const words = clean.split(' ').slice(0, 4).join(' ');
  return words.length > 25 ? words.slice(0, 25) + '...' : words;
}

/**
 * Returns a random placeholder for the message box.
 */
export function getRandomPlaceholder(): string {
  return COMPANION_PLACEHOLDERS[Math.floor(Math.random() * COMPANION_PLACEHOLDERS.length)];
}

/**
 * Initial mock recent chats so the user sees existing conversations right away.
 */
export const INITIAL_MOCK_CHATS: Chat[] = [
  {
    id: 'chat-1',
    title: 'Morning Focus & Ideas',
    preview: 'I have structured your top 3 tasks for today...',
    timestamp: 'Today, 9:30 AM',
    updatedAt: Date.now() - 3600000 * 2,
    messages: [
      { id: 'm1', sender: 'user', content: 'KIKO, help me focus on what matters most today.', timestamp: '9:30 AM' },
      { id: 'm2', sender: 'kiko', content: 'Good morning, Daraksha. I have summarized your key focus areas: complete the project layout, schedule quiet time, and take a brief walk.', timestamp: '9:30 AM' }
    ]
  },
  {
    id: 'chat-2',
    title: 'Weekly Learning Roadmap',
    preview: 'We saved notes on UI design patterns...',
    timestamp: 'Yesterday',
    updatedAt: Date.now() - 3600000 * 26,
    messages: [
      { id: 'm3', sender: 'user', content: 'Save these notes on minimal design aesthetics.', timestamp: 'Yesterday' },
      { id: 'm4', sender: 'kiko', content: 'Noted with care. I will keep this in mind whenever we explore new creative projects.', timestamp: 'Yesterday' }
    ]
  }
];

export const INITIAL_MOCK_EVENTS: LifeEvent[] = [
  { id: 'e1', title: 'Product Launch Review', date: '2026-07-25', category: 'Event' },
  { id: 'e2', title: 'Mom\'s Birthday', date: '2026-07-28', category: 'Birthday' },
  { id: 'e3', title: 'Renew Portfolio Domain', date: '2026-08-02', category: 'Reminder' },
  { id: 'e4', title: 'Sprint 1 Milestone', date: '2026-07-22', category: 'Important Date' },
];
