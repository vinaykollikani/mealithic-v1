"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { 
  Send, Sparkles, User
} from "lucide-react";
import Sidebar from "@/components/Sidebar";
import { sendChatMessage } from "@/services/api";
import AuthGuard from "@/components/AuthGuard";

type Message = {
  role: 'user' | 'assistant';
  content: string;
};

const INITIAL_MSG: Message = { 
  role: 'assistant', 
  content: "Hello! I'm your Mealithic nutrition assistant. I know your health profile including your conditions and dietary preferences. How can I help you today?" 
};

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MSG]);
  const [inputVal, setInputVal] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (messageText: string) => {
    if (!messageText.trim() || loading) return;
    const question = messageText.trim();
    
    // Quick reset of input if called from input box
    if (messageText === inputVal) setInputVal("");
    
    // Optimistic UI update
    const updatedMessages: Message[] = [...messages, { role: 'user', content: question }];
    setMessages(updatedMessages);
    setLoading(true);
    
    try {
      // Send full conversation history (last 10 messages) to backend
      const { data } = await sendChatMessage(question, updatedMessages.slice(-10));
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: data.answer || "I received your message, but the server didn't format an answer." 
      }]);
    } catch (err: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(inputVal);
    }
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-primary flex font-sans text-foreground selection:bg-muted selection:text-primary">
      
        <Sidebar activePage="chatbot" />

      {/* Main Content (Chat Area) */}
      <main className="flex-1 md:ml-[220px] flex flex-col h-screen overflow-hidden bg-card/50 relative">
        
        {/* Header */}
        <header className="bg-card px-6 py-4 border-b border-border flex flex-col items-center justify-center relative z-10 shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-muted/80 p-2 rounded-full border border-border">
              <Sparkles className="w-6 h-6 text-secondary" />
            </div>
            <h1 className="text-2xl font-bold font-poppins text-foreground tracking-tight">Mealithic's Nutrition Assistant</h1>
          </div>
        </header>

        {/* Chat Scroll Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 custom-scrollbar bg-clinical-primary">
          <div className="w-full max-w-3xl mx-auto space-y-6">
            
            {messages.map((msg, i) => {
              const isBot = msg.role === 'assistant';
              const baseClass = "px-5 py-3.5 rounded-2xl text-[15px] leading-relaxed shadow-sm";
              const botClass = "bg-card rounded-bl-sm border border-border text-foreground-muted shadow-slate-200/50";
              const userClass = "bg-secondary rounded-br-sm text-white shadow-green-500/20";
              
              return (
                <div key={i} className={`flex ${isBot ? 'justify-start' : 'justify-end'} animate-in fade-in slide-in-from-bottom-2`}>
                  <div className={`flex items-end gap-2 max-w-[85%] sm:max-w-[75%]`}>
                    
                    {isBot && (
                      <div className="w-8 h-8 rounded-full bg-muted/50 border border-border flex items-center justify-center shrink-0 mb-1">
                        <Sparkles className="w-4 h-4 text-primary" />
                      </div>
                    )}
                    
                    <div className={`${baseClass} ${isBot ? botClass : userClass}`}>
                      <ReactMarkdown
                        components={{
                          p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                          ul: ({ node, ...props }) => <ul className="list-disc ml-4 mb-2 space-y-1" {...props} />,
                          ol: ({ node, ...props }) => <ol className="list-decimal ml-4 mb-2 space-y-1" {...props} />,
                          li: ({ node, ...props }) => <li className="pl-1" {...props} />,
                          strong: ({ node, ...props }) => <strong className={`font-bold ${isBot ? 'text-foreground' : 'text-white underline decoration-white/30 underline-offset-2'}`} {...props} />,
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>

                    {!isBot && (
                      <div className="w-8 h-8 rounded-full bg-muted border border-border flex items-center justify-center shrink-0 mb-1">
                        <User className="w-4 h-4 text-foreground-muted" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Quick Actions (only show after initial message if no other messages exist) */}
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2 ml-10 animate-in fade-in zoom-in duration-500 delay-300 fill-mode-both">
                <button 
                  onClick={() => handleSend("Can I eat rice with diabetes?")}
                  className="px-4 py-2 bg-transparent hover:bg-card border border-border hover:border-border rounded-full text-sm font-medium text-popover hover:text-secondary transition-colors"
                >
                  "Can I eat rice with diabetes?"
                </button>
                <button 
                  onClick={() => handleSend("What foods are high in iron?")}
                  className="px-4 py-2 bg-transparent hover:bg-card border border-border hover:border-border rounded-full text-sm font-medium text-popover hover:text-secondary transition-colors"
                >
                  "What foods are high in iron?"
                </button>
                <button 
                  onClick={() => handleSend("Best high-protein breakfast?")}
                  className="px-4 py-2 bg-transparent hover:bg-card border border-border hover:border-border rounded-full text-sm font-medium text-popover hover:text-secondary transition-colors"
                >
                  "Best high-protein breakfast?"
                </button>
              </div>
            )}

            {/* Typing Indicator */}
            {loading && (
              <div className="flex justify-start">
                <div className="flex items-end gap-2 max-w-[85%] sm:max-w-[75%]">
                  <div className="w-8 h-8 rounded-full bg-muted/50 border border-border flex items-center justify-center shrink-0 mb-1">
                    <Sparkles className="w-4 h-4 text-primary" />
                  </div>
                  <div className="px-5 py-4 rounded-2xl rounded-bl-sm bg-card border border-border shadow-sm shadow-slate-200/50 flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-muted rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                    <div className="w-2 h-2 bg-muted rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                    <div className="w-2 h-2 bg-muted rounded-full animate-bounce"></div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} className="h-4" />
          </div>
        </div>

        {/* Input Area */}
        <div className="bg-clinical-primary p-4 shrink-0">
          <div className="max-w-3xl mx-auto relative flex items-center">
            <textarea
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about nutrition..."
              className="w-full bg-white border border-border rounded-2xl py-3.5 pl-4 pr-14 outline-none focus:ring-2 focus:ring-green-500/50 focus:border-primary transition-all resize-none h-[52px] min-h-[52px] max-h-[120px]"
              rows={1}
            />
            <button 
              onClick={() => handleSend(inputVal)}
              disabled={!inputVal.trim() || loading}
              className="absolute right-1 bottom-1.5 w-[36px] h-[36px] bg-clinical-secondary hover:bg-clinical-primary disabled:bg-muted disabled:cursor-not-allowed rounded-full flex items-center justify-center text-white transition-colors mx-2"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <div className="max-w-3xl mx-auto text-center mt-2">
            <span className="text-[10px] text-foreground-muted font-medium">Mealithic AI can make mistakes. Consider verifying important clinical information.</span>
          </div>
        </div>

      </main>
    </div>
    </AuthGuard>
  );
}
