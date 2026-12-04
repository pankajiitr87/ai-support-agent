import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Sidebar from '../components/Sidebar.jsx';
import MessageList from '../components/MessageList.jsx';
import Composer from '../components/Composer.jsx';

export default function ChatPage() {
  const { user, logout } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [activeId, setActiveId] = useState(null); // null = a new, unsaved chat
  const [draftNumber, setDraftNumber] = useState(0);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(null); // { key, text } while waiting for the AI
  const [error, setError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Identifies the chat on screen. Replies can arrive after the user has switched
  // chats, so async handlers compare against this before touching the view.
  const viewKey = activeId ?? `new-${draftNumber}`;
  const viewRef = useRef(viewKey);
  const draftRef = useRef(0);

  useEffect(() => {
    api
      .get('/chat/history')
      .then(({ data }) => setConversations(data.conversations))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setHistoryLoading(false));
  }, []);

  function startNewChat() {
    draftRef.current += 1;
    viewRef.current = `new-${draftRef.current}`;
    setDraftNumber(draftRef.current);
    setActiveId(null);
    setMessages([]);
    setMessagesLoading(false);
    setError('');
    setSidebarOpen(false);
  }

  async function openConversation(id) {
    viewRef.current = id;
    setActiveId(id);
    setMessages([]);
    setMessagesLoading(true);
    setError('');
    setSidebarOpen(false);
    try {
      const { data } = await api.get(`/chat/history/${id}`);
      if (viewRef.current === id) setMessages(data.messages);
    } catch (err) {
      if (viewRef.current === id) setError(errorMessage(err));
    } finally {
      if (viewRef.current === id) setMessagesLoading(false);
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || pending || messagesLoading) return;

    const sentFrom = viewRef.current;
    setPending({ key: sentFrom, text });
    setInput('');
    setError('');

    try {
      const { data } = await api.post('/chat/send', { message: text, conversationId: activeId });
      const { conversation, userMessage, reply } = data;
      setConversations((list) => [conversation, ...list.filter((c) => c.id !== conversation.id)]);

      if (viewRef.current === sentFrom) {
        viewRef.current = conversation.id;
        setActiveId(conversation.id);
        setMessages((current) => {
          const known = new Set(current.map((m) => m.id));
          return [...current, ...[userMessage, reply].filter((m) => !known.has(m.id))];
        });
      }
    } catch (err) {
      if (viewRef.current === sentFrom) {
        setError(errorMessage(err));
        setInput((current) => current || text); // give the message back so it can be resent
      } else {
        setError(`A message in another chat was not sent: ${errorMessage(err)}`);
      }
    } finally {
      setPending(null);
    }
  }

  async function deleteConversation(conversation) {
    if (!window.confirm(`Delete "${conversation.title}"?`)) return;
    try {
      await api.delete(`/chat/history/${conversation.id}`);
      setConversations((list) => list.filter((c) => c.id !== conversation.id));
      if (viewRef.current === conversation.id) startNewChat();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const title = conversations.find((c) => c.id === activeId)?.title || 'New chat';

  return (
    <div className="chat">
      <Sidebar
        open={sidebarOpen}
        user={user}
        conversations={conversations}
        loading={historyLoading}
        activeId={activeId}
        busyId={pending?.key}
        onNew={startNewChat}
        onSelect={openConversation}
        onDelete={deleteConversation}
        onLogout={handleLogout}
      />
      {sidebarOpen && <div className="backdrop" onClick={() => setSidebarOpen(false)} />}

      <section className="conversation">
        <header>
          <button className="ghost menu" onClick={() => setSidebarOpen(true)} aria-label="Show conversations">☰</button>
          <h1>{title}</h1>
        </header>

        <MessageList
          messages={messages}
          pendingText={pending?.key === viewKey ? pending.text : null}
          loading={messagesLoading}
          onSuggestion={setInput}
        />

        {error && <div className="error banner" role="alert">{error}</div>}

        <Composer value={input} onChange={setInput} onSend={send} disabled={Boolean(pending) || messagesLoading} />
      </section>
    </div>
  );
}
