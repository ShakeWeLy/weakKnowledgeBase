import { create } from 'zustand';

import { askKnowledge, createKnowledgeSession } from '../api/knowledge';
import type { KnowledgeAnswer } from '../types/knowledge';

interface Turn {
  question: string;
  answer?: KnowledgeAnswer;
  error?: string;
}

interface KnowledgeChat {
  sessionId: string | null;
  turns: Turn[];
  pending: 'starting' | 'answering' | null;
  startError: string;
  start: () => Promise<void>;
  send: (question: string) => Promise<void>;
}

export const useKnowledgeChat = create<KnowledgeChat>((set, get) => ({
  sessionId: null,
  turns: [],
  pending: null,
  startError: '',
  async start() {
    if (get().pending) return;
    set({ pending: 'starting', startError: '' });
    try {
      const session = await createKnowledgeSession();
      set({ sessionId: session.session_id, turns: [] });
    } catch (cause) {
      set({ startError: cause instanceof Error ? cause.message : '创建对话失败，请重试。' });
    } finally {
      set({ pending: null });
    }
  },
  async send(question) {
    const { pending, turns } = get();
    if (pending || !question) return;
    set({ pending: 'answering', startError: '', turns: [...turns, { question }] });
    try {
      let { sessionId } = get();
      if (!sessionId) {
        const session = await createKnowledgeSession();
        sessionId = session.session_id;
        set({ sessionId });
      }
      const answer = await askKnowledge(question, sessionId);
      set({ turns: [...turns, { question, answer }] });
    } catch (cause) {
      const error = cause instanceof Error ? cause.message : '问答请求失败，请稍后重试。';
      set({ turns: [...turns, { question, error }] });
    } finally {
      set({ pending: null });
    }
  },
}));
