import { useEffect, useRef } from 'react';
import AssistantText from './AssistantText.jsx';

const SUGGESTIONS = ['Where is my order?', 'I want to return an item', 'I cannot log in to my account'];

function Bubble({ role, children }) {
  return (
    <div className={`row ${role}`}>
      <div className="bubble">{children}</div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <Bubble role="assistant">
      <span className="typing" role="status" aria-label="Assistant is typing">
        <i /><i /><i />
      </span>
    </Bubble>
  );
}

export default function MessageList({ messages, pendingText, loading, onSuggestion }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, pendingText]);

  const empty = !loading && messages.length === 0 && !pendingText;

  return (
    <div className="messages">
      <div className="messages-inner">
        {loading && <p className="muted center">Loading conversation…</p>}

        {empty && (
          <div className="empty">
            <h2>How can we help you today?</h2>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="ghost" onClick={() => onSuggestion(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <Bubble key={m.id} role={m.role}>
            {m.role === 'assistant' ? <AssistantText text={m.content} /> : m.content}
          </Bubble>
        ))}

        {pendingText && (
          <>
            <Bubble role="user">{pendingText}</Bubble>
            <TypingIndicator />
          </>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
