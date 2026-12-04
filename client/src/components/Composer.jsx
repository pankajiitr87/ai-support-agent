const MAX_LENGTH = 2000; // matches the server's limit

export default function Composer({ value, onChange, onSend, disabled }) {
  function submit(e) {
    e.preventDefault();
    onSend();
  }

  // Enter sends, Shift+Enter adds a new line.
  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
  }

  return (
    <form className="composer" onSubmit={submit}>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Type your message…"
        aria-label="Message"
        maxLength={MAX_LENGTH}
        rows={2}
        autoFocus
      />
      <button className="primary" disabled={disabled || !value.trim()}>Send</button>
    </form>
  );
}
