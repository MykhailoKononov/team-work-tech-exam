# Campus · Student Management frontend

React 19 + Vite single-page app for the Student Management Website. It talks to the FastAPI backend in [`../backend`](../backend/README.md) and has no data of its own.

## What it does

- **Dashboard:** total students, average grade, largest group and best group average, students per group (click a group to filter), students by year, top students and recently added. Built on `GET /api/students/stats` and the list endpoint.
- **Students:** server-side search by name or email, filters by group and year, sorting by name, ID, group, year, grade or date added, pagination (10/20/50 rows) and CSV export of the current filter. Filters live in the URL, so a filtered view can be shared or bookmarked. Press `/` to jump to search.
- **Student profile:** average grade on the Polish 2.0–5.0 scale, comparison with the group and overall averages, details and classmates from the same group.
- **Add / edit / delete:** one form for both, with the backend's validation rules checked in the browser first. Server errors are shown next to the field: 409 on the email, 422 on the field FastAPI names. Edits send a `PATCH` with only the changed fields; delete asks for confirmation.
- Light and dark theme, a mobile layout, keyboard navigation with ARIA labels, and an API status indicator in the sidebar.

## Run it

You need Node.js 22.22 or newer (React Router 8 requires it) and the backend running on port 8000.

1. Start the backend (see [`backend/FRONTEND.md`](../backend/FRONTEND.md)):

   ```powershell
   cd backend
   ..\.venv\Scripts\python.exe -m app.seed               # optional demo data
   ..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
   ```

2. In a second terminal, start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. Open http://localhost:5173.

In development Vite forwards every `/api` request to `http://127.0.0.1:8000`, so the browser sees one origin and CORS doesn't matter.

| Variable | Default | When to change it |
|---|---|---|
| `API_PROXY_TARGET` | `http://127.0.0.1:8000` | The backend runs on another host or port (dev and `npm run preview`). |
| `VITE_API_URL` | `/api` | The built app should call the API directly, e.g. `https://api.example.com/api`. That origin must be allowed in the backend's `CORS_ORIGINS`. |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm test` | Unit tests (Vitest): validation, API error mapping, CSV, dates |
| `npm run lint` | Oxlint |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |

## Project layout

```
frontend/
├── index.html
├── vite.config.js          # /api proxy to the backend
└── src/
    ├── main.jsx            # entry, HashRouter
    ├── App.jsx             # routes
    ├── api/client.js       # fetch wrapper for /api/students, error mapping
    ├── context/            # data refresh, toasts, add/edit/delete dialogs
    ├── components/         # layout, modal, form, UI pieces, charts
    ├── pages/              # Dashboard, Students, StudentProfile, NotFound
    ├── lib/                # validation, formatting, grade bands, CSV, theme
    └── styles/             # design tokens (light/dark), base, components, pages
```

Field names match the API (`first_name`, `average_grade`, …), so data goes to and from the backend without a mapping layer.
