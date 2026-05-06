import { useEffect, useRef, useState } from 'react';
import { api } from '../../api/api';

const CHAT_STORE_KEY = 'chat_assistant_history_v1';
const CHAT_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_HISTORY_MESSAGES = 32;

function cutoffTs() {
  return Date.now() - CHAT_TTL_MS;
}

function normalizeStoredItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  const minTs = cutoffTs();
  return rawItems
    .filter((x) => x && (x.role === 'user' || x.role === 'assistant') && typeof x.content === 'string' && x.content.trim())
    .map((x) => ({
      role: x.role,
      content: x.content.trim(),
      ts: Number.isFinite(Number(x.ts)) ? Number(x.ts) : Date.now(),
    }))
    .filter((x) => x.ts >= minTs)
    .slice(-MAX_HISTORY_MESSAGES);
}

function toPayloadMessages(stored) {
  return stored.slice(-MAX_HISTORY_MESSAGES).map(({ role, content }) => ({ role, content }));
}

function persistMessages(stored) {
  try {
    localStorage.setItem(CHAT_STORE_KEY, JSON.stringify({ items: stored }));
  } catch {
    // Ignore storage failures (private mode / quota).
  }
}

function RobotIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 64 72" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <defs>
        <linearGradient id="botMetal" x1="12" y1="8" x2="52" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#bbf7d0" />
          <stop offset="0.45" stopColor="#4ade80" />
          <stop offset="1" stopColor="#15803d" />
        </linearGradient>
        <linearGradient id="botShine" x1="30" y1="12" x2="48" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="10" y="18" width="44" height="40" rx="10" fill="url(#botMetal)" stroke="#14532d" strokeWidth="2" />
      <path d="M22 18V10a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v8M32 7v4M18 40h28" stroke="#14532d" strokeWidth="2" strokeLinecap="round" />
      <rect x="36" y="10" width="8" height="4" rx="1" fill="#86efac" stroke="#14532d" strokeWidth="1" />
      <circle cx="26" cy="36" r="5" fill="#ecfdf5" stroke="#14532d" strokeWidth="2" />
      <circle cx="38" cy="36" r="5" fill="#ecfdf5" stroke="#14532d" strokeWidth="2" />
      <circle cx="27" cy="35" r="2" fill="#14532d" />
      <circle cx="39" cy="35" r="2" fill="#14532d" />
      <path
        d="M24 46c2.5 2.5 13.5 2.5 16 0"
        stroke="#14532d"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="16" y="56" width="10" height="12" rx="3" fill="#22c55e" stroke="#14532d" strokeWidth="2" />
      <rect x="38" y="56" width="10" height="12" rx="3" fill="#22c55e" stroke="#14532d" strokeWidth="2" />
      <ellipse cx="44" cy="24" rx="8" ry="4" fill="url(#botShine)" />
    </svg>
  );
}

export default function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [storedMessages, setStoredMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  const name = import.meta.env.VITE_CHAT_ASSISTANT_NAME?.trim() || 'Grove';

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CHAT_STORE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const normalized = normalizeStoredItems(parsed?.items);
      setStoredMessages(normalized);
      setMessages(toPayloadMessages(normalized));
      persistMessages(normalized);
    } catch {
      // Ignore malformed payloads and start clean.
    }
  }, []);

  useEffect(() => {
    persistMessages(storedMessages);
  }, [storedMessages]);

  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, messages, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');

    const now = Date.now();
    const userMsg = { role: 'user', content: text, ts: now };
    const pendingStored = normalizeStoredItems([...storedMessages, userMsg]);
    const pending = toPayloadMessages(pendingStored);
    setStoredMessages(pendingStored);
    setMessages(pending);
    setLoading(true);
    try {
      const { reply } = await api.chat({ messages: pending });
      const assistantMsg = { role: 'assistant', content: reply, ts: Date.now() };
      const nextStored = normalizeStoredItems([...pendingStored, assistantMsg]);
      setStoredMessages(nextStored);
      setMessages(toPayloadMessages(nextStored));
    } catch (e) {
      setMessages([...pending, { role: 'assistant', content: `Something went wrong: ${e.message}`, isError: true }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className={`chat-bot-root ${open ? 'open' : ''}`}>
        {!open ? (
          <button
            type="button"
            className="chat-bot-fab"
            aria-label="Open shopping assistant"
            aria-expanded={false}
            onClick={() => setOpen(true)}
          >
            <span className="chat-bot-fab-glow" aria-hidden />
            <RobotIcon className="chat-bot-fab-robot" />
          </button>
        ) : null}

        {open ? (
          <div className="chat-bot-panel" role="dialog" aria-label={`${name} shopping assistant`}>
            <div className="chat-bot-head">
              <div className="chat-bot-head-main">
                <div className="chat-bot-head-icon" aria-hidden>
                  <RobotIcon className="chat-bot-head-robot" />
                </div>
                <div>
                  <div className="chat-bot-title">{name}</div>
                  <div className="chat-bot-sub">GreenBasket assistant</div>
                </div>
              </div>
              <button type="button" className="chat-bot-close" onClick={() => setOpen(false)} aria-label="Close">
                ×
              </button>
            </div>

            <div className="chat-bot-messages" ref={scrollRef}>
              {messages.length === 0 ? (
                <div className="chat-bot-empty">
                  <p className="chat-bot-empty-lead">Hi! I’m {name}, your store robot.</p>
                  <p className="chat-bot-empty-hint">
                    Ask about groceries, how to use cart &amp; checkout, wishlist, orders — I’ll help you shop smarter.
                  </p>
                </div>
              ) : null}
              {messages.map((m, i) => (
                <div
                  key={`${i}-${m.role}`}
                  className={`chat-bot-bubble ${m.role === 'user' ? 'user' : 'assistant'}${m.isError ? ' error' : ''}`}
                >
                  {m.content}
                </div>
              ))}
              {loading ? (
                <div className="chat-bot-bubble assistant typing">
                  <span />
                  <span />
                  <span />
                </div>
              ) : null}
            </div>

            <form
              className="chat-bot-form"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <input
                className="chat-bot-input"
                placeholder="Ask anything about shopping…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
                maxLength={2000}
                autoComplete="off"
              />
              <button type="submit" className="chat-bot-send" disabled={loading || !input.trim()} aria-label="Send">
                Send
              </button>
            </form>
          </div>
        ) : null}
      </div>
    </>
  );
}
