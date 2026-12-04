const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export default function Sidebar({
  open,
  user,
  conversations,
  loading,
  activeId,
  busyId,
  onNew,
  onSelect,
  onDelete,
  onLogout,
}) {
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <button className="primary" onClick={onNew}>+ New chat</button>

      <nav className="history" aria-label="Past conversations">
        {loading && <p className="muted">Loading history…</p>}
        {!loading && conversations.length === 0 && <p className="muted">No past conversations yet.</p>}
        {conversations.map((c) => (
          <div key={c.id} className={`history-item ${c.id === activeId ? 'active' : ''}`}>
            <button className="history-open" onClick={() => onSelect(c.id)}>
              <span className="history-title">{c.title}</span>
              <span className="history-date">{formatDate(c.updatedAt)}</span>
            </button>
            <button
              className="history-delete"
              onClick={() => onDelete(c)}
              disabled={c.id === busyId}
              aria-label={`Delete conversation: ${c.title}`}
              title="Delete"
            >
              ×
            </button>
          </div>
        ))}
      </nav>

      <div className="account">
        <span className="account-name" title={user.email}>{user.name || user.email}</span>
        <button className="ghost" onClick={onLogout}>Log out</button>
      </div>
    </aside>
  );
}
