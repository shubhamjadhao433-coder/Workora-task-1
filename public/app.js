// Quick Notes in the browser: talks to the Express API via fetch() without reloading.

const MAX = 500;
const form = document.querySelector('#note-form');
const input = document.querySelector('#note-text');
const saveButton = document.querySelector('#save');
const list = document.querySelector('#notes');
const empty = document.querySelector('#empty');
const emptyTitle = document.querySelector('#empty-title');
const emptyCopy = document.querySelector('#empty-copy');
const clearSearchButton = document.querySelector('#clear-search');
const count = document.querySelector('#count');
const chars = document.querySelector('#chars');
const formError = document.querySelector('#form-error');
const loading = document.querySelector('#loading');
const loadError = document.querySelector('#load-error');
const loadErrorText = document.querySelector('#load-error-text');
const retryLoadButton = document.querySelector('#retry-load');
const searchInput = document.querySelector('#search');

let allNotes = [];

function showError(message) {
  formError.textContent = message;
  formError.hidden = !message;
}

function updateCharCounter() {
  const length = input.value.length;
  chars.textContent = `${length} / ${MAX}`;
  chars.classList.toggle('is-near', length >= 450 && length < MAX);
  chars.classList.toggle('is-limit', length >= MAX);
}

function noteItem(note) {
  const item = document.createElement('li');
  item.className = 'note';
  item.dataset.id = note.id;

  const text = document.createElement('p');
  text.className = 'note-text';
  // textContent renders HTML literally as plain text so script/tags never execute.
  text.textContent = note.text;

  const meta = document.createElement('div');
  meta.className = 'note-meta';

  const time = document.createElement('time');
  time.className = 'note-time';
  time.dateTime = note.createdAt;
  time.textContent = new Date(note.createdAt).toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'delete';
  del.textContent = 'Delete';
  del.setAttribute('aria-label', 'Delete this note');

  meta.append(time, del);
  item.append(text, meta);
  return item;
}

function render(notes) {
  const query = searchInput.value.trim().toLowerCase();
  const visible = query
    ? notes.filter((note) => note.text.toLowerCase().includes(query))
    : notes;

  list.replaceChildren(...visible.map(noteItem));

  const totalLabel = notes.length === 1 ? '1 note' : `${notes.length} notes`;
  count.textContent = query && notes.length > 0
    ? `${visible.length} of ${totalLabel}`
    : totalLabel;

  if (visible.length > 0) {
    empty.hidden = true;
    return;
  }

  empty.hidden = false;
  if (query && notes.length > 0) {
    emptyTitle.textContent = 'No matching notes';
    emptyCopy.textContent = `No saved notes contain "${searchInput.value.trim()}".`;
    clearSearchButton.hidden = false;
  } else {
    emptyTitle.textContent = 'No notes yet';
    emptyCopy.textContent = 'Write your first note on the left and save it to see it appear here.';
    clearSearchButton.hidden = true;
  }
}

async function loadNotes() {
  loading.hidden = false;
  loadError.hidden = true;
  empty.hidden = true;

  try {
    const res = await fetch('/api/notes');
    if (!res.ok) {
      throw new Error(`The server answered ${res.status}`);
    }
    allNotes = await res.json();
    render(allNotes);
  } catch (err) {
    allNotes = [];
    list.replaceChildren();
    count.textContent = 'Unable to load notes';
    loadErrorText.textContent = 'Could not load your notes. Please check that the server is running.';
    loadError.hidden = false;
  } finally {
    loading.hidden = true;
  }
}

input.addEventListener('input', () => {
  updateCharCounter();
  if (!formError.hidden) showError('');
});

input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    form.requestSubmit();
  }
});

searchInput.addEventListener('input', () => {
  render(allNotes);
});

clearSearchButton.addEventListener('click', () => {
  searchInput.value = '';
  render(allNotes);
  searchInput.focus();
});

retryLoadButton.addEventListener('click', () => {
  loadNotes();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (saveButton.disabled) return;

  saveButton.disabled = true;
  saveButton.textContent = 'Saving...';
  showError('');

  try {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: input.value }),
    });

    if (!res.ok) {
      let message = `Could not save note (HTTP ${res.status}).`;
      try {
        const data = await res.json();
        if (data && typeof data.error === 'string') {
          message = data.error;
        }
      } catch {
        // Ignore JSON parse failures on non-JSON error responses.
      }
      showError(message);
      return;
    }

    input.value = '';
    updateCharCounter();
    showError('');
    await loadNotes();
  } catch {
    showError('Could not reach the server. Please check your connection and try again.');
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = 'Save note';
  }
});

list.addEventListener('click', async (event) => {
  const button = event.target.closest('button.delete');
  if (!button || button.disabled) return;

  const item = button.closest('.note');
  if (!item || !item.dataset.id) return;

  button.disabled = true;
  button.textContent = 'Deleting...';
  showError('');

  try {
    const res = await fetch(`/api/notes/${encodeURIComponent(item.dataset.id)}`, {
      method: 'DELETE',
    });

    if (res.ok || res.status === 404) {
      await loadNotes();
      return;
    }

    let message = `Could not delete note (HTTP ${res.status}).`;
    try {
      const data = await res.json();
      if (data && typeof data.error === 'string') {
        message = data.error;
      }
    } catch {
      // Ignore JSON parse failures on non-JSON error responses.
    }
    showError(message);
    button.disabled = false;
    button.textContent = 'Delete';
  } catch {
    showError('Could not reach the server to delete that note. Please try again.');
    button.disabled = false;
    button.textContent = 'Delete';
  }
});

updateCharCounter();
loadNotes();
