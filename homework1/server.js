const express = require('express');
const cors = require('cors');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MAX_CONTENT_LENGTH = 1000;

app.use(cors());
app.use(express.json());

// Return clean JSON error if request body contains malformed JSON
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON in request body' });
  }
  next(err);
});

// In-memory data store (resets whenever the server restarts)
let notes = [
  {
    id: 1,
    title: 'Welcome to Notes App',
    content:
      'This full-stack app connects a React frontend to your own Express REST API. Try creating, editing, searching, sorting, or deleting notes.',
    createdAt: '2026-12-20T08:00:00.000Z',
    updatedAt: '2026-12-20T08:00:00.000Z',
  },
  {
    id: 2,
    title: 'HTTP Status Codes Cheat Sheet',
    content:
      '200 OK | 201 Created | 204 No Content | 400 Bad Request | 404 Not Found | 409 Conflict | 500 Internal Server Error.',
    createdAt: '2026-12-21T09:30:00.000Z',
    updatedAt: '2026-12-21T09:30:00.000Z',
  },
  {
    id: 3,
    title: 'REST API Design Checklist',
    content:
      'Use nouns for URLs (/api/notes), HTTP methods for actions (GET, POST, PUT, DELETE), validate input types before mutating state, and return JSON errors.',
    createdAt: '2026-12-22T14:15:00.000Z',
    updatedAt: '2026-12-22T14:15:00.000Z',
  },
  {
    id: 4,
    title: 'React Debounce Reminder',
    content:
      'Start a 300 ms setTimeout inside useEffect to delay search API calls, and return a cleanup function that calls clearTimeout when the input changes.',
    createdAt: '2026-12-23T07:45:00.000Z',
    updatedAt: '2026-12-23T07:45:00.000Z',
  },
];

let nextId = 5;

function parseNoteId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

app.get('/', (req, res) => {
  res.json({
    message: 'Notes API is running',
    endpoints: [
      'GET /api/health',
      'GET /api/notes?sort=newest|oldest&q=keyword',
      'GET /api/notes/:id',
      'POST /api/notes',
      'PUT /api/notes/:id',
      'DELETE /api/notes/:id',
    ],
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// GET /api/notes  (supports ?sort=newest|oldest and ?q=keyword)
app.get('/api/notes', (req, res) => {
  const { sort = 'newest', q } = req.query;

  if (sort !== 'newest' && sort !== 'oldest') {
    return res.status(400).json({ error: 'sort must be "newest" or "oldest"' });
  }

  let result = [...notes];

  if (typeof q === 'string' && q.trim()) {
    const keyword = q.trim().toLowerCase();
    result = result.filter(
      (note) =>
        note.title.toLowerCase().includes(keyword) ||
        note.content.toLowerCase().includes(keyword)
    );
  }

  result.sort((a, b) => {
    const diff = new Date(a.createdAt) - new Date(b.createdAt);
    const idDiff = a.id - b.id;
    const order = diff !== 0 ? diff : idDiff;
    return sort === 'oldest' ? order : -order;
  });

  res.json(result);
});

// GET /api/notes/:id
app.get('/api/notes/:id', (req, res) => {
  const id = parseNoteId(req.params.id);
  const note = id !== null ? notes.find((n) => n.id === id) : undefined;
  if (!note) {
    return res.status(404).json({ error: 'Note not found' });
  }
  res.json(note);
});

// POST /api/notes
app.post('/api/notes', (req, res) => {
  const { title, content = '' } = req.body ?? {};

  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'title is required and must be a non-empty string' });
  }
  if (typeof content !== 'string') {
    return res.status(400).json({ error: 'content must be a string' });
  }
  if (content.length > MAX_CONTENT_LENGTH) {
    return res.status(400).json({ error: `content must be at most ${MAX_CONTENT_LENGTH} characters` });
  }

  const now = new Date().toISOString();
  const note = {
    id: nextId++,
    title: title.trim(),
    content,
    createdAt: now,
    updatedAt: now,
  };

  notes.push(note);
  res.status(201).json(note);
});

// PUT /api/notes/:id
app.put('/api/notes/:id', (req, res) => {
  const id = parseNoteId(req.params.id);
  const note = id !== null ? notes.find((n) => n.id === id) : undefined;
  if (!note) {
    return res.status(404).json({ error: 'Note not found' });
  }

  const { title, content } = req.body ?? {};

  if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
    return res.status(400).json({ error: 'title must be a non-empty string' });
  }
  if (content !== undefined && typeof content !== 'string') {
    return res.status(400).json({ error: 'content must be a string' });
  }
  if (content !== undefined && content.length > MAX_CONTENT_LENGTH) {
    return res.status(400).json({ error: `content must be at most ${MAX_CONTENT_LENGTH} characters` });
  }

  if (title !== undefined) note.title = title.trim();
  if (content !== undefined) note.content = content;
  note.updatedAt = new Date().toISOString();

  res.json(note);
});

// DELETE /api/notes/:id
app.delete('/api/notes/:id', (req, res) => {
  const id = parseNoteId(req.params.id);
  const index = id !== null ? notes.findIndex((n) => n.id === id) : -1;
  if (index === -1) {
    return res.status(404).json({ error: 'Note not found' });
  }

  notes.splice(index, 1);
  res.sendStatus(204);
});

// JSON 404 fallback for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, (err) => {
  if (err) throw err;
  console.log(`Notes API running at http://localhost:${PORT}`);
});
