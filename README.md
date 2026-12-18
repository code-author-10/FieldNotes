# FieldNotes

A local issue board for reporting and tracking maintenance problems, such as water leaks, road damage and broken streetlights.

![FieldNotes interface](docs/preview.png)

## Using the board

Each report has a title, area, category, description and priority. New reports start in the Reported lane. Change the status on a card to move it between Reported, In progress and Resolved.

Search matches the title, area and description. The high-priority count excludes resolved reports. Reports stay in the local SQLite database; no municipal reporting service is connected.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/reports | List issues and summary counts |
| POST | /api/reports | Create issue |
| PATCH | /api/reports/{id} | Change status |
| DELETE | /api/reports/{id} | Remove issue |

## Local development

Python 3.11+ and Node.js 20+ are required. Run the following commands from the project directory.

Start the API:

```sh
python -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

On Windows PowerShell, activate with `.venv\Scripts\Activate.ps1`.

Start Vite in a second terminal:

```sh
cd frontend
npm ci
npm run dev
```

- Web interface: http://localhost:5173
- API documentation: http://localhost:8000/docs

To run both on port 8000, stop the Vite server, run `npm run build` inside `frontend/` and restart Uvicorn.

The default database is `backend/app.sqlite3`. It is created on first startup with sample records. Set the `APP_DB_PATH` environment variable to change the database location. To reset, stop the API and remove the database file.

## Tests

```sh
python -m unittest discover -s tests -v
```

## Scope

React, Vite, FastAPI and SQLite. The app is intended for local, single-user use. There is no login or user isolation; add appropriate access controls before deploying to a public server.
