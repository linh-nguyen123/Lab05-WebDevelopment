# Lab 5 Homework — Full-Stack Notes App

This repository contains both the **Notes API** backend (Homework 1) and the **Notes App** React frontend (Homework 2) organized as a monorepo:

```text
Lab05/
├── homework1/    # Express REST API (Node.js)
├── homework2/    # React frontend (Vite)
├── .gitignore
└── README.md
```

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or newer recommended)
- npm

## 1. Run the Backend (`/homework1`)

Open a terminal and run:

```bash
cd homework1
npm install
npm run dev
```

Or without nodemon:

```bash
npm start
```

The API will run at `http://localhost:3000`.

> **Note:** Notes are stored in memory, so restarting the server (or saving `server.js` while running `nodemon`) resets the data back to the initial sample notes.

### API Endpoints

| Method | Endpoint | Description | Status Codes |
| ------ | -------- | ----------- | ------------ |
| `GET` | `/api/health` | Server health check | `200` |
| `GET` | `/api/notes` | List notes (supports `?sort=newest\|oldest` and `?q=keyword`) | `200`, `400` |
| `GET` | `/api/notes/:id` | Get a single note by ID | `200`, `404` |
| `POST` | `/api/notes` | Create a note (`title` required, `content` max 1000 chars) | `201`, `400` |
| `PUT` | `/api/notes/:id` | Update a note's `title` and/or `content` | `200`, `400`, `404` |
| `DELETE` | `/api/notes/:id` | Delete a note | `204`, `404` |

### Note Shape

```json
{
  "id": 1,
  "title": "Welcome to Notes App",
  "content": "This is a note body.",
  "createdAt": "2026-12-20T08:00:00.000Z",
  "updatedAt": "2026-12-20T08:00:00.000Z"
}
```

### Example `curl` Commands

```bash
# List newest notes matching "react"
curl "http://localhost:3000/api/notes?sort=newest&q=react"

# Create a note
curl -X POST http://localhost:3000/api/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"My Note","content":"Hello Express!"}'

# Update a note
curl -X PUT http://localhost:3000/api/notes/1 \
  -H "Content-Type: application/json" \
  -d '{"title":"Updated Title"}'

# Delete a note
curl -X DELETE http://localhost:3000/api/notes/1 -i
```

On Windows PowerShell, use `curl.exe` instead of `curl` and escape inner double quotes.

## 2. Run the Frontend (`/homework2`)

Open a **second terminal** (keep the API running in the first one):

```bash
cd homework2
npm install
```

Create a `.env` file in `homework2/` (you can copy `homework2/.env.example`):

```env
VITE_API_URL=http://localhost:3000/api
```

Then start the Vite dev server:

```bash
npm run dev
```

Open the URL printed in the terminal (typically `http://localhost:5173`).

> Restart `npm run dev` whenever you edit `homework2/.env`.

### Features

- List notes sorted by **Newest** or **Oldest** via the API (`?sort=newest|oldest`)
- Debounced search box (300 ms delay with `useEffect` cleanup) querying `?q=keyword`
- Create new notes with live character counter (`0 / 1000`) and inline server error handling
- Edit notes in a modal dialog with validation and live character counter
- Delete notes with inline confirmation (handles `204 No Content` without calling `res.json()`)
- Loading, error (with retry), and empty (`"No notes yet"`) states
- Disabled buttons while requests are in flight to prevent duplicate submissions
