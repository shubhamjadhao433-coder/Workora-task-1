// Quick Notes: an Express server with a small JSON API for notes.
// Start it with "npm run dev" (it restarts when you save a file), then open http://localhost:3000

const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const { createStore } = require('./store');

const app = express();
const PORT = Number(process.env.PORT) || 3000;            // hosting services set PORT for you
const MAX_LENGTH = 500;                           // longest note we accept, in characters
const dataDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'quick-notes')
  : path.join(__dirname, 'data');
const notes = createStore(path.join(dataDir, 'notes.json'), []);

app.use(express.json({ limit: '10kb' }));         // turns a JSON request body into req.body
app.use(express.static(path.join(__dirname, 'public')));   // sends index.html, app.js and style.css
app.use(express.static(path.join(process.cwd(), 'public')));

// GET /api/notes: every note, newest first.
// This route is finished: use it as your example for the others.
app.get('/api/notes', (req, res) => {
  const list = notes.all().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(list);
});

// POST /api/notes: add a note. The browser sends { "text": "Call the plumber at 5" }.
app.post('/api/notes', (req, res) => {
  const rawText = req.body?.text;
  if (typeof rawText !== 'string') {
    return res.status(400).json({ error: 'Note text must be a string.' });
  }

  const trimmed = rawText.trim();
  if (trimmed.length === 0) {
    return res.status(400).json({ error: 'Note cannot be empty.' });
  }

  if (trimmed.length > MAX_LENGTH) {
    return res.status(400).json({ error: `Note cannot exceed ${MAX_LENGTH} characters.` });
  }

  const note = {
    id: crypto.randomUUID(),
    text: trimmed,
    createdAt: new Date().toISOString(),
  };

  const list = notes.all();
  list.unshift(note);
  notes.save(list);

  return res.status(201).json(note);
});

// DELETE /api/notes/:id: remove one note.
app.delete('/api/notes/:id', (req, res) => {
  const targetId = String(req.params.id);
  const list = notes.all();
  const nextList = list.filter((note) => String(note.id) !== targetId);

  if (nextList.length === list.length) {
    return res.status(404).json({ error: 'Note not found.' });
  }

  notes.save(nextList);
  return res.status(204).end();
});

// Any other /api address gets a JSON 404, so the page never receives HTML by mistake.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'There is no API route at this address.' });
});

// Errors, such as a request body that is not valid JSON, also come back as JSON.
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server.' : err.message });
});

if (require.main === module && !process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Quick Notes is running at http://0.0.0.0:${PORT}`);
  });
}

module.exports = app;
