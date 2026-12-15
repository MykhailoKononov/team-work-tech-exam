# Student API · frontend quickstart

Run these commands from the repository root in PowerShell with Python 3.12.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements-dev.txt
cd backend
..\.venv\Scripts\python.exe -m app.seed
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

The optional seed command skips nonempty databases. Start the server from
`backend/` so that it uses the same `students.db`. Try the requests in
[Swagger UI](http://127.0.0.1:8000/docs).

Use HTTP on localhost or 127.0.0.1 with port 3000, 5173, 5500 or 8080.
For another port, set `$env:CORS_ORIGINS="http://localhost:4200"` before startup.
This demo has no authentication. Use fictional data only.

```js
const url = "http://127.0.0.1:8000/api/students";

async function request(path = "", method = "GET", data) {
  const res = await fetch(url + path, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(data),
  });
  if (res.status === 204) return;
  const result = await res.json();
  if (!res.ok) {
    const { detail } = result;
    throw new Error(Array.isArray(detail)
      ? detail.map(e => e.loc.at(-1) + " " + e.msg).join(", ")
      : detail);
  }
  return result;
}

const page = await request("?search=anna&limit=10&offset=0&sort=last_name");
console.table(page.items);
console.log(page.total);

const student = await request("", "POST", {
  first_name: "Maja", last_name: "Lis", email: "maja@example.com",
  group: "CS-21", year: 2
});
await request("/" + student.id, "PATCH", { average_grade: 4.5 });
console.log(await request("/" + student.id));
console.log(await request("/stats"));
await request("/" + student.id, "DELETE");
```

Filter by `group` or `year`. Add `desc=true` to reverse sorting.
Years range from 1 to 5. Grades range from 2 to 5. Send `null` to clear a grade.
Handle 404 for missing records, 409 for duplicate emails and 422 for invalid fields.

Run tests from the repository root with ` .\.venv\Scripts\python.exe -m pytest backend -q`.
