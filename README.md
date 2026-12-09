# Quick Notes

A full-stack Quick Notes web application built with Node.js, Express, HTML, CSS, and Vanilla JavaScript (`fetch()`), persisting notes to a JSON file on disk via Node's `fs` module.

## Features

- **Create notes** up to 500 characters (`Ctrl + Enter` / `Cmd + Enter` or **Save note**), automatically trimmed and displayed newest first without reloading the page.
- **Delete notes** asynchronously with instant UI updates.
- **Filter notes** live in the dashboard search bar.
- **Persistent JSON storage** via `store.js` using atomic file writes to `data/notes.json`.
- **Safe rendering & input validation**: All note text is rendered using `textContent` so HTML markup (e.g. `<b>hi</b>`) displays as plain text, and invalid/empty/oversized payloads return `400` JSON errors.
- **Responsive purple-and-white layout** designed for both desktop and mobile viewports, with loading and error states.

## Project Structure

```text
.
├── server.js          # Express server & JSON API routes
├── store.js           # File-backed JSON storage helper
├── check-api.mjs      # Automated API verification script
├── package.json       # Scripts and Express dependency
├── README.md          # Setup and API documentation
└── public/
    ├── index.html     # Dashboard HTML markup
    ├── style.css      # Purple & white responsive styles
    └── app.js         # Client-side fetch() logic and DOM rendering
```

## Getting Started

1. **Install Node.js 22+** (Node 20+ supported).
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Or start in production mode:
   ```bash
   npm start
   ```
4. Open `http://localhost:3000` in your browser.

## API Reference

All API error responses return JSON in the shape `{ "error": "Reason" }`.

| Method | Endpoint | Request Body | Responses | Description |
|---|---|---|---|---|
| `GET` | `/api/notes` | — | `200 OK` (JSON array) | Returns all saved notes sorted newest first. |
| `POST` | `/api/notes` | `{ "text": "Your note" }` | `201 Created` (note JSON)<br>`400 Bad Request` (`{ "error": "..." }`) | Validates non-empty string (`<= 500` chars), trims text, assigns `id` & `createdAt`, and saves to `data/notes.json`. |
| `DELETE` | `/api/notes/:id` | — | `204 No Content`<br>`404 Not Found` (`{ "error": "..." }`) | Deletes the note matching `:id` or returns `404` if not found. |

### Note Object Schema

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "text": "Call the plumber at 5",
  "createdAt": "2026-12-09T08:00:00.000Z"
}
```

## Verification

With the server running on port 3000, run the supplied API test suite in another terminal:

```bash
npm run check
```

To verify a deployed instance, pass its base URL:

```bash
node check-api.mjs https://your-app-url.example.com
```