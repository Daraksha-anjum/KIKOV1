export type FocusMode = 'Student' | 'Professional' | 'Entrepreneur' | 'Wellness' | 'General';

export type CompanionStatusState = 'Here' | 'Thinking...' | 'Remembering...' | 'Checking In...' | 'Resting';

export interface Message {
  id: string;
  sender: 'user' | 'kiko';
  content: string;
  timestamp: string;
}

export interface Chat {
  id: string;
  title: string;
  preview: string;
  timestamp: string;
  messages: Message[];
  updatedAt: number;
}

export interface UserProfile {
  name: string;
  email: string;
  avatarUrl?: string;
  focusMode: FocusMode;
}

export interface LifeEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: 'Event' | 'Birthday' | 'Reminder' | 'Important Date';
  icon?: string;
}

export type ActiveTab = 'chat' | 'life' | 'profile' | 'settings';
