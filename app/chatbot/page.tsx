'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/lib/auth-context';
import { getChatbotResponse } from '@/lib/chatbot-knowledge-base';
import { isProductQuery, searchPostsForQuery, formatProductResults } from '@/lib/chatbot-product-search';
import { FAQS } from '@/lib/faq-data';
import Link from 'next/link';

interface Message {
  id: number;
  role: 'user' | 'bot';
  text: string;
  time: string;
}

const QUICK_QUESTIONS = [
  "What's new on SpinTradeHub in December 2026?",
  "How do I compare products?",
  "How does the guided product finder work?",
  "What can I use without signing in?",
  "Find the Best Bearing Supplier near me.",
  "Find best grease supplier near me",
  "How can I save or share a product?",
];

export default function ChatbotPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: 'bot',
      text: `🤖 **Welcome to SpinBot — Current Website Assistant**

**Knowledge reviewed: December 30, 2026**

I can help with the live website:
🔍 Public marketplace search and guided product finding
⇄ Product comparison and guest recently-viewed history
📦 Listings, image galleries, inquiries and sharing
🤝 Supplier/buyer network, messaging and profiles
🌙 Dark mode, RTL layout and display preferences
📱 PWA installation and mobile product actions

**Please note:** I base answers on current platform information and supplied listing data. I do not guarantee seller verification, pricing, stock, payments or business terms.

What would you like to find or learn today?`,

      time: 'Just now'
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessage = (text: string) => {
    if (!text.trim()) return;

    const userMsg: Message = {
      id: Date.now(),
      role: 'user',
      text: text.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // Exact FAQ question (e.g. tapped from the FAQ chips) → instant canned answer
    const faq = FAQS.find(f => f.q.trim().toLowerCase() === text.trim().toLowerCase().replace(/\?*$/, '?'))
      || FAQS.find(f => f.q.trim().toLowerCase().replace(/\?+$/, '') === text.trim().toLowerCase().replace(/\?+$/, ''));
    if (faq) {
      setTimeout(() => {
        const botMsg: Message = {
          id: Date.now() + 1,
          role: 'bot',
          text: `**${faq.q}**\n\n${faq.a}`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages(prev => [...prev, botMsg]);
        setIsTyping(false);
      }, 400);
      return;
    }

    // Check if user is asking about products/suppliers/prices → search live Firestore
    const history = messages.slice(-8).map(m => ({ role: m.role, text: m.text }));
    const pushBot = (responseText: string) => {
      const botMsg: Message = {
        id: Date.now() + 1,
        role: 'bot',
        text: responseText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, botMsg]);
      setIsTyping(false);
    };
    if (/(what.?s new|latest update|new features|current features|what changed|december 2026)/i.test(text)) {
      pushBot(getChatbotResponse({ userMessage: text, userId: user?.uid, previousMessages: messages.map(message => message.text) }).text);
      return;
    }
    const askAi = async (payload: { message: string; history: { role: string; text: string }[]; products?: unknown[] }): Promise<string> => {
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) return '';
        const data = await res.json();
        return typeof data.text === 'string' ? data.text.trim() : '';
      } catch {
        return '';
      }
    };

    if (isProductQuery(text)) {
      searchPostsForQuery(text).then(async posts => {
        const aiText = await askAi({ message: text, history, products: posts });
        pushBot(aiText || formatProductResults(posts, text));
      });
      return;
    }

    // Real AI first; local knowledge base as fallback when the AI is unavailable
    void (async () => {
      const aiText = await askAi({ message: text, history });
      if (aiText) {
        pushBot(aiText);
        return;
      }
      const response = getChatbotResponse({
        userMessage: text,
        userId: user?.uid,
        previousMessages: messages.map(m => m.text)
      });
      pushBot(response.text);
    })();
  };

  return (
    <div style={{ backgroundColor: '#F5F5F5', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{ background: 'linear-gradient(135deg, #075fc9 0%, #032f78 100%)', boxShadow: '0 4px 12px rgba(0,0,0,0.2)', flexShrink: 0, zIndex: 10 }}>
        <div style={{ padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link href="/feed" aria-label="Back to marketplace" style={{ width: '44px', height: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'white', textDecoration: 'none', fontSize: '20px', cursor: 'pointer', borderRadius: '12px', background: 'rgba(255,255,255,.12)' }}>←</Link>
            <div style={{ width: '44px', height: '44px', backgroundColor: '#FF8C00', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', boxShadow: '0 2px 8px rgba(255,140,0,0.3)' }}>🤖</div>
            <div>
              <h1 style={{ fontSize: '16px', fontWeight: 'bold', color: 'white', margin: 0 }}>SpinBot AI Assistant</h1>
              <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.9)', margin: 0 }}>Updated 30 Dec 2026 • Website-aware • Product search</p>
            </div>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', width: '100%', boxSizing: 'border-box' }}>

        {/* Quick Questions */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px', justifyContent: 'center' }}>
          {QUICK_QUESTIONS.map((q, idx) => (
            <button key={idx} onClick={() => sendMessage(q)}
              style={{ 
                padding: '8px 14px', 
                backgroundColor: 'white', 
                border: '2px solid #0056D2', 
                color: '#0056D2', 
                borderRadius: '20px', 
                fontSize: '12px', 
                cursor: 'pointer', 
                fontWeight: '600',
                transition: 'all 200ms',
                boxShadow: '0 2px 4px rgba(0,86,210,0.1)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#0056D2';
                e.currentTarget.style.color = 'white';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'white';
                e.currentTarget.style.color = '#0056D2';
              }}
            >
              {q}
            </button>
          ))}
        </div>

        {/* FAQ quick answers */}
        <div style={{ marginBottom: '16px' }}>
          <p style={{ textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 8px' }}>
            ❓ Frequently Asked Questions — tap for an instant answer
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' }}>
            {FAQS.map((faq) => (
              <button key={faq.q} onClick={() => sendMessage(faq.q)}
                style={{
                  padding: '7px 12px',
                  backgroundColor: 'white',
                  border: '1px solid #cbd5e1',
                  color: '#334155',
                  borderRadius: '20px',
                  fontSize: '12px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  transition: 'all 200ms',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#FF8C00';
                  e.currentTarget.style.borderColor = '#FF8C00';
                  e.currentTarget.style.color = 'white';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'white';
                  e.currentTarget.style.borderColor = '#cbd5e1';
                  e.currentTarget.style.color = '#334155';
                }}
              >
                {faq.q}
              </button>
            ))}
          </div>
        </div>

        {messages.map((msg) => (
          <div key={msg.id} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: '14px' }}>
            {msg.role === 'bot' && (
              <div style={{ width: '36px', height: '36px', backgroundColor: '#FF8C00', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0, marginRight: '8px', alignSelf: 'flex-start', boxShadow: '0 2px 6px rgba(255,140,0,0.2)' }}>🤖</div>
            )}
            <div style={{ maxWidth: '70%' }}>
              <div style={{
                padding: '12px 14px', 
                borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                backgroundColor: msg.role === 'user' ? '#0056D2' : 'white',
                color: msg.role === 'user' ? 'white' : '#333',
                fontSize: '13px', 
                lineHeight: '1.6',
                boxShadow: msg.role === 'user' ? '0 2px 6px rgba(0,86,210,0.2)' : '0 2px 8px rgba(0,0,0,0.1)',
                whiteSpace: 'pre-line',
                wordWrap: 'break-word'
              }}>
                {/* Format bold text and markdown links */}
                {msg.text.split('\n').map((line, i) => (
                  <div key={i}>
                    {line.split(/(\*\*.*?\*\*|\[.*?\]\(.*?\))/g).map((part, j) => {
                      if (part.startsWith('**') && part.endsWith('**')) {
                        return <strong key={j}>{part.slice(2, -2)}</strong>;
                      }
                      const linkMatch = part.match(/^\[(.*?)\]\((.*?)\)$/);
                      if (linkMatch) {
                        return (
                          <a key={j} href={linkMatch[2]}
                            style={{ color: '#0056D2', textDecoration: 'underline', fontWeight: '600' }}>
                            {linkMatch[1]}
                          </a>
                        );
                      }
                      return <span key={j}>{part}</span>;
                    })}
                  </div>
                ))}
              </div>
              <p style={{ fontSize: '10px', color: '#999', margin: '4px 4px 0', textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                {msg.time}
              </p>
            </div>
            {msg.role === 'user' && (
              <div style={{ width: '36px', height: '36px', backgroundColor: '#0056D2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 'bold', color: 'white', flexShrink: 0, marginLeft: '8px', alignSelf: 'flex-end', boxShadow: '0 2px 6px rgba(0,86,210,0.2)' }}>
                {user?.displayName?.charAt(0).toUpperCase() || 'U'}
              </div>
            )}
          </div>
        ))}

        {isTyping && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <div style={{ width: '36px', height: '36px', backgroundColor: '#FF8C00', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', boxShadow: '0 2px 6px rgba(255,140,0,0.2)' }}>🤖</div>
            <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '12px 14px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', color: '#999', marginRight: '4px' }}>Thinking...</span>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{ width: '6px', height: '6px', backgroundColor: '#FF8C00', borderRadius: '50%', animation: `bounce 1.2s infinite ${i * 0.25}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div style={{ backgroundColor: 'white', borderTop: '1px solid #E0E0E0', padding: '14px 16px', flexShrink: 0, boxShadow: '0 -2px 8px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
            placeholder="Ask about products, filters, comparison or the latest website features…"
            style={{ 
              flex: 1, 
              padding: '11px 16px', 
              border: '2px solid #E0E0E0', 
              borderRadius: '28px', 
              fontSize: '13px', 
              outline: 'none',
              transition: 'border-color 200ms',
              fontFamily: 'Inter, sans-serif'
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = '#0056D2')}
            onBlur={(e) => (e.currentTarget.style.borderColor = '#E0E0E0')}
          />
          <button onClick={() => sendMessage(input)} disabled={!input.trim() || isTyping}
            style={{ 
              width: '44px', 
              height: '44px', 
              backgroundColor: input.trim() && !isTyping ? '#FF8C00' : '#E0E0E0', 
              color: 'white', 
              border: 'none', 
              borderRadius: '50%', 
              cursor: input.trim() && !isTyping ? 'pointer' : 'default', 
              fontSize: '18px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              flexShrink: 0, 
              transition: 'background 200ms',
              boxShadow: input.trim() && !isTyping ? '0 2px 8px rgba(255,140,0,0.2)' : 'none'
            }}>
            {isTyping ? '⏳' : '➤'}
          </button>
        </div>
        <p style={{ fontSize: '10px', color: '#999', margin: '8px 0 0', textAlign: 'center' }}>
          Current platform guidance updated 30 Dec 2026 | Support: <strong>info@spintradehub.com</strong>
        </p>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 1; }
          30% { transform: translateY(-8px); }
        }
      `}</style>
    </div>
  );
}
