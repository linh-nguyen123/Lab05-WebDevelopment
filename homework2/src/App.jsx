import { useCallback, useEffect, useState } from 'react';
import NoteCard from './components/NoteCard.jsx';
import NoteModal from './components/NoteModal.jsx';

const API = import.meta.env.VITE_API_URL;
const MAX_CONTENT_LENGTH = 1000;

function matchesKeyword(note, query) {
  if (!query) return true;
  const keyword = query.toLowerCase();
  return (
    note.title.toLowerCase().includes(keyword) ||
    note.content.toLowerCase().includes(keyword)
  );
}

export default function App() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [sort, setSort] = useState('newest');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState(null);
  const [formNotice, setFormNotice] = useState(null);
  const [creating, setCreating] = useState(false);

  const [editingNote, setEditingNote] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState(null);

  // Debounce search input by 300 ms before triggering an API request
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadNotes = useCallback(
    async ({ signal, initial = false } = {}) => {
      if (!API) {
        setError('VITE_API_URL is not configured. Add it to homework2/.env and restart Vite.');
        setLoading(false);
        return;
      }

      if (initial) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      try {
        const params = new URLSearchParams({ sort });
        if (debouncedQuery) params.set('q', debouncedQuery);

        const res = await fetch(`${API}/notes?${params.toString()}`, { signal });
        if (!res.ok) {
          let message = `HTTP ${res.status}`;
          try {
            const data = await res.json();
            if (data?.error) message = data.error;
          } catch {
            // Keep HTTP status fallback
          }
          throw new Error(message);
        }

        const data = await res.json();
        setNotes(data);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load notes.');
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [sort, debouncedQuery]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadNotes({ signal: controller.signal, initial: notes.length === 0 && !debouncedQuery && loading });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, debouncedQuery]);

  async function handleCreateNote(e) {
    e.preventDefault();
    setFormError(null);
    setFormNotice(null);
    setActionError(null);
    setCreating(true);

    try {
      const res = await fetch(`${API}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Could not create note.');
        return;
      }

      if (matchesKeyword(data, debouncedQuery)) {
        setNotes((prev) =>
          sort === 'newest' ? [data, ...prev] : [...prev, data]
        );
      } else {
        setFormNotice('Note created, but hidden by your current search filter.');
      }

      setTitle('');
      setContent('');
    } catch (err) {
      setFormError(err.message || 'Network error while creating note.');
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdateNote(id, payload) {
    setActionError(null);

    const res = await fetch(`${API}/notes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not update note.');
    }

    setNotes((prev) => {
      const updated = prev.map((n) => (n.id === data.id ? data : n));
      return debouncedQuery
        ? updated.filter((n) => matchesKeyword(n, debouncedQuery))
        : updated;
    });
    setEditingNote(null);
  }

  async function handleDeleteNote(id) {
    setActionError(null);
    setDeletingId(id);

    try {
      const res = await fetch(`${API}/notes/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        let message = 'Could not delete note.';
        try {
          const data = await res.json();
          if (data?.error) message = data.error;
        } catch {
          // Keep fallback error message
        }
        setActionError(message);
        return;
      }

      // 204 No Content has no body — never call res.json() here
      setNotes((prev) => prev.filter((n) => n.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(err.message || 'Network error while deleting note.');
    } finally {
      setDeletingId(null);
    }
  }

  function clearSearch() {
    setSearchInput('');
    setFormNotice(null);
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <h1 className="app-title">Notes</h1>
          <p className="app-subtitle">
            Powered by your Express REST API &amp; React
          </p>
        </div>
        {!loading && !error && (
          <span className="note-count">
            {notes.length} {notes.length === 1 ? 'note' : 'notes'}
          </span>
        )}
      </header>

      <section className="composer-card" aria-label="Create a new note">
        <h2 className="composer-heading">New Note</h2>

        {formError && (
          <div className="alert alert--error" role="alert">
            <span>{formError}</span>
          </div>
        )}

        {formNotice && (
          <div className="alert alert--info" role="status">
            <span>{formNotice}</span>
            <button type="button" className="btn--link" onClick={clearSearch}>
              Show all
            </button>
          </div>
        )}

        <form onSubmit={handleCreateNote}>
          <div className="field-group">
            <label htmlFor="note-title" className="field-label">
              Title
            </label>
            <input
              id="note-title"
              type="text"
              className="text-input"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Give your note a title..."
              disabled={creating}
            />
          </div>

          <div className="field-group">
            <label htmlFor="note-content" className="field-label">
              Content
            </label>
            <textarea
              id="note-content"
              className="text-area"
              rows={3}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Write your thoughts (max 1000 characters)..."
              disabled={creating}
            />
          </div>

          <div className="composer-footer">
            <span
              className={`char-counter${
                content.length > MAX_CONTENT_LENGTH ? ' char-counter--limit' : ''
              }`}
            >
              {content.length} / {MAX_CONTENT_LENGTH}
            </span>

            <button
              type="submit"
              className="btn btn--primary"
              disabled={creating}
            >
              {creating ? 'Adding...' : 'Add Note'}
            </button>
          </div>
        </form>
      </section>

      <section className="toolbar" aria-label="Search and sort notes">
        <div className="search-wrap">
          <input
            type="search"
            className="text-input search-input"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              if (formNotice) setFormNotice(null);
            }}
            placeholder="Search notes by title or content..."
            aria-label="Search notes"
          />
          {searchInput && (
            <button
              type="button"
              className="search-clear"
              onClick={clearSearch}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        <div className="sort-group">
          <span className="sort-label">Sort:</span>
          <div className="sort-toggle" role="group" aria-label="Sort order">
            <button
              type="button"
              className={`sort-btn${sort === 'newest' ? ' sort-btn--active' : ''}`}
              onClick={() => setSort('newest')}
            >
              Newest
            </button>
            <button
              type="button"
              className={`sort-btn${sort === 'oldest' ? ' sort-btn--active' : ''}`}
              onClick={() => setSort('oldest')}
            >
              Oldest
            </button>
          </div>
        </div>
      </section>

      {actionError && (
        <div className="alert alert--error" role="alert">
          <span>{actionError}</span>
          <button
            type="button"
            className="btn--link"
            onClick={() => setActionError(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {refreshing && !loading && (
        <p className="refresh-indicator" role="status">
          Updating notes...
        </p>
      )}

      {loading ? (
        <div className="state-box" role="status">
          <div className="spinner" aria-hidden="true" />
          <p className="state-title">Loading notes...</p>
        </div>
      ) : error ? (
        <div className="state-box state-box--error" role="alert">
          <p className="state-title">Could not load notes</p>
          <p className="state-desc">
            {error} — make sure the API server is running at{' '}
            <code>{API || 'http://localhost:3000/api'}</code>.
          </p>
          <button
            type="button"
            className="btn btn--danger"
            onClick={() => loadNotes({ initial: true })}
          >
            Retry
          </button>
        </div>
      ) : notes.length === 0 ? (
        <div className="state-box">
          <p className="state-title">No notes yet</p>
          <p className="state-desc">
            {debouncedQuery
              ? `No matches found for "${debouncedQuery}".`
              : 'Create your first note using the form above.'}
          </p>
          {debouncedQuery && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={clearSearch}
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <section
          className={`notes-grid${refreshing ? ' notes-grid--refreshing' : ''}`}
          aria-label="Notes list"
        >
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              isConfirmingDelete={confirmDeleteId === note.id}
              isDeleting={deletingId === note.id}
              onEdit={(n) => {
                setActionError(null);
                setConfirmDeleteId(null);
                setEditingNote(n);
              }}
              onRequestDelete={(id) => setConfirmDeleteId(id)}
              onCancelDelete={() => setConfirmDeleteId(null)}
              onConfirmDelete={handleDeleteNote}
            />
          ))}
        </section>
      )}

      {editingNote && (
        <NoteModal
          note={editingNote}
          onClose={() => setEditingNote(null)}
          onSave={handleUpdateNote}
        />
      )}
    </main>
  );
}
