import { useEffect, useState } from 'react';

const MAX_CONTENT_LENGTH = 1000;

export default function NoteModal({ note, onClose, onSave }) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !saving) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSave(note.id, { title, content });
    } catch (err) {
      setError(err.message || 'Could not save changes.');
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-note-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <h2 id="edit-note-title" className="modal-title">
            Edit Note
          </h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div className="alert alert--error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <div className="field-group">
            <label htmlFor="edit-title" className="field-label">
              Title
            </label>
            <input
              id="edit-title"
              type="text"
              className="text-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title"
              disabled={saving}
              autoFocus
            />
          </div>

          <div className="field-group">
            <label htmlFor="edit-content" className="field-label">
              Content
            </label>
            <textarea
              id="edit-content"
              className="text-area"
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note..."
              disabled={saving}
            />
          </div>

          <div className="modal-footer">
            <span
              className={`char-counter${
                content.length > MAX_CONTENT_LENGTH ? ' char-counter--limit' : ''
              }`}
            >
              {content.length} / {MAX_CONTENT_LENGTH}
            </span>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={onClose}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn--primary"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
