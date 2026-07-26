import { create } from 'zustand';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agent?: string;
  timestamp: string;
}

interface ChatState {
  messages: Message[];
  isStreaming: boolean;
  currentAgent: string | null;
  
  addMessage: (msg: Message) => void;
  setStreaming: (v: boolean) => void;
  setCurrentAgent: (agent: string | null) => void;
  clearMessages: () => void;
  updateLastMessage: (content: string) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages: [],
  isStreaming: false,
  currentAgent: null,
  
  addMessage: (msg) => set((state) => ({
    messages: [...state.messages, msg]
  })),
  
  setStreaming: (v) => set({ isStreaming: v }),
  
  setCurrentAgent: (agent) => set({ currentAgent: agent }),
  
  clearMessages: () => set({ messages: [] }),
  
  updateLastMessage: (content) => set((state) => {
    const messages = [...state.messages];
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.role === 'assistant') {
      messages[messages.length - 1] = {
        ...lastMsg,
        content: lastMsg.content + content,
      };
    }
    return { messages };
  }),
}));
