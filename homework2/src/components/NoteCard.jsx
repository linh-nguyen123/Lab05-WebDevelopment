function formatDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function NoteCard({
  note,
  isConfirmingDelete,
  isDeleting,
  onEdit,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}) {
  const wasEdited = note.updatedAt && note.updatedAt !== note.createdAt;

  return (
    <article className="note-card">
      <div>
        <h3 className="note-card-title">{note.title}</h3>
        <p
          className={`note-card-content${
            note.content ? '' : ' note-card-content--empty'
          }`}
        >
          {note.content || 'No content'}
        </p>
      </div>

      <footer className="note-card-footer">
        <div className="note-meta">
          <time dateTime={note.updatedAt || note.createdAt}>
            {formatDate(wasEdited ? note.updatedAt : note.createdAt)}
          </time>
          {wasEdited && <span className="edited-badge">Edited</span>}
        </div>

        <div className="note-actions">
          {isConfirmingDelete ? (
            <>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={() => onConfirmDelete(note.id)}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Confirm'}
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={onCancelDelete}
                disabled={isDeleting}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => onEdit(note)}
                disabled={isDeleting}
              >
                Edit
              </button>
              <button
                type="button"
                className="btn btn--danger-ghost btn--sm"
                onClick={() => onRequestDelete(note.id)}
                disabled={isDeleting}
              >
                Delete
              </button>
            </>
          )}
        </div>
      </footer>
    </article>
  );
}
