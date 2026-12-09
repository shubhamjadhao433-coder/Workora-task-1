// store.js: a JSON file store with an in-memory fallback for read-only serverless environments.

const fs = require('node:fs');
const path = require('node:path');

function createStore(file, seed = []) {
  let memoryItems = Array.isArray(seed) ? [...seed] : [];
  let fileReady = false;

  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, JSON.stringify(memoryItems, null, 2));
    }
    fileReady = true;
  } catch (err) {
    console.warn(`Store falling back to in-memory storage (${err.code || err.message})`);
  }

  return {
    all() {
      if (!fileReady) {
        return [...memoryItems];
      }
      try {
        const raw = fs.readFileSync(file, 'utf8');
        const parsed = raw.trim() ? JSON.parse(raw) : [];
        memoryItems = Array.isArray(parsed) ? parsed : [];
        return [...memoryItems];
      } catch {
        return [...memoryItems];
      }
    },
    save(items) {
      memoryItems = Array.isArray(items) ? [...items] : [];
      if (!fileReady) return;

      try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const tmp = `${file}.tmp`;
        fs.writeFileSync(tmp, JSON.stringify(memoryItems, null, 2));
        fs.renameSync(tmp, file);
      } catch (err) {
        console.warn(`Could not persist notes to disk (${err.code || err.message})`);
      }
    },
  };
}

module.exports = { createStore };
