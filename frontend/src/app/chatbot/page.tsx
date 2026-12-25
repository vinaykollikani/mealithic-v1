'use client';

import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Loader2 } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import { askChatbot } from '@/services/api';
import AuthGuard from '@/components/AuthGuard';

type Message = {
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
};

const INITIAL_MSG: Message = {
  role: 'assistant',
  content:
    "Ask me about your meal plan, nutrition targets, or food choices. I use your profile and verified conditions (Type 2 Diabetes, Hypertension) as context.",
};

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MSG]);
  const [inputVal, setInputVal] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (raw: string) => {
    const question = raw.trim();
    if (!question || loading) return;
    setInputVal('');

    const history = messages
      .filter(m => !m.isError)
      .slice(-10)
      .map(({ role, content }) => ({ role, content }));

    setMessages(prev => [...prev, { role: 'user', content: question }]);
    setLoading(true);

    try {
      const data = await askChatbot(question, history);
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: data.answer || 'No answer was returned.' },
      ]);
    } catch (err: unknown) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Unable to reach the assistant right now.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend(inputVal);
    }
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-background flex font-sans text-foreground">
        <Sidebar activePage="chatbot" />

        <main className="flex-1 md:ml-55 pt-14 md:pt-0 flex flex-col h-screen">
          <header className="px-6 py-4 border-b border-border bg-card shrink-0">
            <h1 className="text-xl font-bold">Nutrition Assistant</h1>
            <p className="text-xs text-foreground/60">Not medical advice. Consult a clinician for diagnosis or medication changes.</p>
          </header>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="max-w-3xl mx-auto space-y-4">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'assistant' ? 'justify-start' : 'justify-end'}`}>
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed border ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground border-primary'
                        : msg.isError
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-card text-foreground border-border'
                    }`}
                  >
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-card border border-border rounded-xl px-4 py-3 text-sm flex items-center gap-2 text-foreground/60">
                    <Loader2 className="w-4 h-4 animate-spin" /> Thinking…
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <div className="p-4 border-t border-border bg-card shrink-0">
            <div className="max-w-3xl mx-auto flex gap-2">
              <textarea
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a nutrition question…"
                rows={1}
                maxLength={500}
                className="flex-1 px-3 py-2.5 border border-border rounded-lg text-sm bg-background resize-none focus-visible:outline-2 focus-visible:outline-ring"
              />
              <button
                type="button"
                onClick={() => handleSend(inputVal)}
                disabled={!inputVal.trim() || loading}
                aria-label="Send message"
                className="px-4 py-2.5 rounded-lg bg-primary text-primary-foreground disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </main>
      </div>
    </AuthGuard>
  );
}
