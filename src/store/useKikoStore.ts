import { create } from 'zustand';
import type { ActiveTab, Chat, CompanionStatusState, FocusMode, LifeEvent, Message, UserProfile } from '../types';
import { generateChatTitle, INITIAL_MOCK_CHATS, INITIAL_MOCK_EVENTS } from '../utils/companionUtils';
import { API_BASE_URL } from '../utils/config';

interface KikoState {
  // Splash & Layout
  isSplashVisible: boolean;
  activeTab: ActiveTab;
  statusState: CompanionStatusState;
  sidebarOpen: boolean;

  // Unified KIKO Timeline & Companion Feed State
  isTimelineOpen: boolean;
  companionFeed: any[];
  timelineEvents: Record<string, any[]>;

  // Conversations
  chats: Chat[];
  activeChatId: string | null;
  isTyping: boolean;

  // User Profile & Focus Mode
  user: UserProfile;

  // Life Features
  lifeEvents: LifeEvent[];

  // Actions
  finishSplash: () => void;
  setActiveTab: (tab: ActiveTab) => void;
  toggleSidebar: () => void;
  toggleTimeline: () => void;
  fetchTimeline: () => Promise<void>;
  addManualTimelineEvent: (eventData: { title: string; date: string; time?: string; category?: string; importance?: string }) => Promise<void>;
  handleMomentAction: (momentId: string, action: 'dismiss' | 'snooze' | 'interact', actionPrompt?: string) => Promise<void>;
  startConversationFromMoment: (momentId: string) => Promise<void>;
  selectChat: (chatId: string) => void;
  startNewChat: () => void;
  sendMessage: (content: string) => Promise<void>;
  updateFocusMode: (mode: FocusMode) => void;
  setStatusState: (status: CompanionStatusState) => void;
  updateUserProfile: (updates: Partial<UserProfile>) => void;
  addLifeEvent: (event: Omit<LifeEvent, 'id'>) => void;
}

export const useKikoStore = create<KikoState>((set, get) => ({
  isSplashVisible: true,
  activeTab: 'chat',
  statusState: 'Here',
  sidebarOpen: true,

  isTimelineOpen: false,
  companionFeed: [],
  timelineEvents: { Today: [], Tomorrow: [], 'This Week': [], Upcoming: [] },

  chats: INITIAL_MOCK_CHATS,
  activeChatId: null, // null means Empty State of Companion Screen!
  isTyping: false,

  user: {
    name: 'Daraksha',
    email: 'daraksha@kiko.ai',
    focusMode: 'General',
  },

  lifeEvents: INITIAL_MOCK_EVENTS,

  finishSplash: () => set({ isSplashVisible: false }),

  setActiveTab: (tab) => set({ activeTab: tab }),

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  toggleTimeline: () => set((state) => ({ isTimelineOpen: !state.isTimelineOpen })),

  fetchTimeline: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/timeline`);
      if (response.ok) {
        const data = await response.json();
        set({
          companionFeed: data.companion_feed || [],
          timelineEvents: data.timeline || {},
        });
      }
    } catch (e) {
      console.warn('[PIE/CAL Frontend] Could not fetch timeline and feed:', e);
    }
  },

  addManualTimelineEvent: async (eventData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/timeline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData),
      });
      if (response.ok) {
        get().fetchTimeline();
      }
    } catch (e) {
      console.warn('[PIE Frontend] Error adding manual timeline event:', e);
    }
  },

  handleMomentAction: async (momentId, action, actionPrompt) => {
    try {
      await fetch(`${API_BASE_URL}/timeline/moment/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moment_id: momentId, action }),
      });

      get().fetchTimeline();

      if (action === 'interact' && actionPrompt) {
        set({ isTimelineOpen: false });
        get().sendMessage(actionPrompt);
      }
    } catch (e) {
      console.warn('[CAL Frontend] Error handling moment action:', e);
    }
  },

  startConversationFromMoment: async (momentId) => {
    const { companionFeed } = get();
    const moment = companionFeed.find((m) => m.id === momentId);
    const prompt = moment?.action_prompt || moment?.message || "Hey KIKO, let's talk about what's on my mind today.";

    // Mark moment interacted
    get().handleMomentAction(momentId, 'interact');
    set({ activeTab: 'chat', isTimelineOpen: false });
    get().sendMessage(prompt);
  },

  selectChat: (chatId) => set({ activeChatId: chatId, activeTab: 'chat' }),

  startNewChat: () => set({ activeChatId: null, activeTab: 'chat', statusState: 'Here' }),

  sendMessage: async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      content: trimmed,
      timestamp,
    };

    const { activeChatId, chats } = get();
    let currentChatId = activeChatId;

    if (!currentChatId) {
      currentChatId = `chat-${Date.now()}`;
      const title = generateChatTitle(trimmed);
      const newChat: Chat = {
        id: currentChatId,
        title,
        preview: trimmed,
        timestamp: 'Just now',
        updatedAt: Date.now(),
        messages: [userMessage],
      };

      set({
        chats: [newChat, ...chats],
        activeChatId: currentChatId,
        isTyping: true,
        statusState: 'Thinking...',
      });
    } else {
      set((state) => ({
        chats: state.chats.map((c) =>
          c.id === currentChatId
            ? {
                ...c,
                preview: trimmed,
                messages: [...c.messages, userMessage],
                updatedAt: Date.now(),
              }
            : c
        ),
        isTyping: true,
        statusState: 'Thinking...',
      }));
    }

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: trimmed }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const replyContent = data.reply || "I'm right here with you. Tell me more about what's on your mind.";

      const kikoReply: Message = {
        id: `msg-kiko-${Date.now()}`,
        sender: 'kiko',
        content: replyContent,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      set((state) => ({
        chats: state.chats.map((c) =>
          c.id === currentChatId
            ? {
                ...c,
                preview: replyContent,
                messages: [...c.messages, kikoReply],
                updatedAt: Date.now(),
              }
            : c
        ),
        isTyping: false,
        statusState: 'Here',
      }));

      get().fetchTimeline();

    } catch (error) {
      console.warn('[KIKO Frontend] Backend unreachable or error, entering Companion Safe Mode:', error);

      const fallbackReply: Message = {
        id: `msg-kiko-safe-${Date.now()}`,
        sender: 'kiko',
        content: `I'm right here with you, ${get().user.name}. I'm taking a quiet moment to reflect, but I'm listening. Tell me more about what's on your mind.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      set((state) => ({
        chats: state.chats.map((c) =>
          c.id === currentChatId
            ? {
                ...c,
                preview: fallbackReply.content,
                messages: [...c.messages, fallbackReply],
                updatedAt: Date.now(),
              }
            : c
        ),
        isTyping: false,
        statusState: 'Here',
      }));
    }
  },

  updateFocusMode: (mode) => set((state) => ({ user: { ...state.user, focusMode: mode } })),

  setStatusState: (status) => set({ statusState: status }),

  updateUserProfile: (updates) => set((state) => ({ user: { ...state.user, ...updates } })),

  addLifeEvent: (event) => set((state) => ({
    lifeEvents: [
      { ...event, id: `event-${Date.now()}` },
      ...state.lifeEvents
    ]
  }))
}));
