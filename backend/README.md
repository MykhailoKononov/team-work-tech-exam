# Student Management API

A small FastAPI + SQLAlchemy backend for the Student Management Website. It stores data in SQLite (`students.db`), which is created automatically.

## Quick start

```bash
# from the repo root
python -m venv .venv
.venv\Scripts\activate          # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r backend/requirements-dev.txt   # runtime deps + pytest

cd backend
python -m app.seed              # optional: 8 demo students
uvicorn app.main:app --reload   # http://127.0.0.1:8000
```

- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc
- Run the tests: `pytest` (from the repo root)
- Frontend quickstart: [`FRONTEND.md`](FRONTEND.md)

## Endpoints

Base URL: `http://127.0.0.1:8000`

| Method   | Path                    | What it does                          | Success |
|----------|-------------------------|---------------------------------------|---------|
| `GET`    | `/api/health`           | Health check                          | 200     |
| `GET`    | `/api/students`         | List students (filter, search, sort, paginate) | 200 |
| `GET`    | `/api/students/stats`   | Totals and averages for a dashboard   | 200     |
| `GET`    | `/api/students/{id}`    | Get one student                       | 200     |
| `POST`   | `/api/students`         | Create a student                      | 201     |
| `PATCH`  | `/api/students/{id}`    | Update the fields you send            | 200     |
| `DELETE` | `/api/students/{id}`    | Delete a student                      | 204     |

### Student object

```json
{
  "id": 1,
  "first_name": "Anna",
  "last_name": "Kowalska",
  "email": "anna.kowalska@stu.vistula.edu.pl",
  "group": "CS-21",
  "year": 2,
  "average_grade": 4.6,
  "created_at": "2026-12-15T11:32:39.583086",
  "updated_at": "2026-12-15T11:32:39.583086"
}
```

| Field           | Rules                                                    |
|-----------------|----------------------------------------------------------|
| `first_name`    | required, 1–50 chars, whitespace trimmed                 |
| `last_name`     | required, 1–50 chars, whitespace trimmed                 |
| `email`         | required, valid email, unique (case-insensitive), stored lowercase |
| `group`         | required, 1–20 chars                                     |
| `year`          | required, integer 1–5                                    |
| `average_grade` | optional, 2.0–5.0 (Polish scale), can be `null`          |

Unknown fields are rejected. A `PATCH` must contain at least one field, and only `average_grade` can be set to `null`.

### List query parameters: `GET /api/students`

| Param    | Default | Example                    |
|----------|---------|----------------------------|
| `search` | none    | `kow` (matches first name, last name or email) |
| `group`  | none    | `CS-21`                    |
| `year`   | none    | `2`                        |
| `sort`   | `id`    | `id`, `last_name`, `group`, `year`, `average_grade`, `created_at` |
| `desc`   | `false` | `true`                     |
| `limit`  | `20`    | 1–100                      |
| `offset` | `0`     | `40`                       |

Response:

```json
{ "items": [ /* students */ ], "total": 8, "limit": 20, "offset": 0 }
```

### Stats: `GET /api/students/stats`

```json
{
  "total_students": 8,
  "average_grade": 4.07,
  "by_year": { "1": 2, "2": 2, "3": 2, "4": 2 },
  "by_group": [ { "group": "BA-11", "count": 2, "average_grade": 4.1 } ]
}
```

### Errors

| Status | When                                   | Body                                   |
|--------|----------------------------------------|----------------------------------------|
| 404    | Student not found                      | `{"detail": "Student 5 not found"}`    |
| 409    | Email already taken                    | `{"detail": "Email ... is already in use"}` |
| 422    | Validation failed                      | `{"detail": [{"loc": [...], "msg": "..."}]}` |

## Frontend example

```js
const API = "http://127.0.0.1:8000/api";

const { items, total } = await fetch(`${API}/students?search=anna&limit=10`).then(r => r.json());

const res = await fetch(`${API}/students`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ first_name: "Jan", last_name: "Nowak",
                         email: "jan@example.com", group: "CS-21", year: 1 }),
});
if (!res.ok) console.error((await res.json()).detail);
```

By default, CORS allows `localhost` and `127.0.0.1` on ports 3000, 5173, 5500 and 8080. For other origins, set `CORS_ORIGINS` to a comma-separated list, for example `CORS_ORIGINS=http://localhost:4200`. To use a different database, set `DATABASE_URL`.

## Project layout

```
backend/
├── app/
│   ├── main.py          # app, CORS, startup
│   ├── config.py        # env-based settings
│   ├── database.py      # engine, session, Base
│   ├── models.py        # SQLAlchemy models
│   ├── schemas.py       # Pydantic request/response models
│   ├── crud.py          # DB queries
│   ├── seed.py          # demo data
│   └── routers/
│       └── students.py  # /api/students endpoints
├── tests/               # pytest + in-memory SQLite
├── requirements.txt     # runtime deps
├── requirements-dev.txt # + test deps
└── FRONTEND.md          # quickstart for the frontend dev
```
