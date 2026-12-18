from contextlib import asynccontextmanager
from datetime import date, timedelta
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .db import db, one, rows

TITLE = "FieldNotes API"


@asynccontextmanager
async def lifespan(app):
    init_db()
    yield


app = FastAPI(title=TITLE, version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok"}


def require(item):
    if item is None:
        raise HTTPException(404, "Record not found")
    return item


Category = Literal["Roads", "Water", "Waste", "Lighting", "Other"]
Status = Literal["Reported", "In progress", "Resolved"]
Priority = Literal["Low", "Medium", "High"]


def init_db():
    with db() as c:
        c.executescript("""CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY,title TEXT NOT NULL,area TEXT NOT NULL,category TEXT NOT NULL,priority TEXT NOT NULL,description TEXT NOT NULL,status TEXT NOT NULL,created TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS meta(seed INTEGER PRIMARY KEY);""")
        if not one(c, "SELECT seed FROM meta"):
            c.executemany(
                "INSERT INTO reports(title,area,category,priority,description,status,created) VALUES (?,?,?,?,?,?,?)",
                [
                    (
                        "Street light out",
                        "Market district",
                        "Lighting",
                        "Medium",
                        "The public light near the bus stop has stopped working.",
                        "Reported",
                        str(date.today() - timedelta(days=2)),
                    ),
                    (
                        "Damaged road surface",
                        "East neighborhood",
                        "Roads",
                        "High",
                        "Deep pothole affecting local traffic and pedestrians.",
                        "In progress",
                        str(date.today() - timedelta(days=3)),
                    ),
                    (
                        "Overflowing waste bin",
                        "Central square",
                        "Waste",
                        "Medium",
                        "Collection point needs emptying.",
                        "Reported",
                        str(date.today() - timedelta(days=1)),
                    ),
                    (
                        "Water leak at junction",
                        "North district",
                        "Water",
                        "High",
                        "Visible water leaking onto the road.",
                        "Reported",
                        str(date.today()),
                    ),
                    (
                        "Broken park bench",
                        "West neighborhood",
                        "Other",
                        "Low",
                        "Seat repaired by maintenance team.",
                        "Resolved",
                        str(date.today() - timedelta(days=5)),
                    ),
                ],
            )
            c.execute("INSERT INTO meta VALUES(1)")


class Report(BaseModel):
    title: str = Field(min_length=3, max_length=100)
    area: str = Field(min_length=2, max_length=80)
    category: Category
    priority: Priority
    description: str = Field(min_length=5, max_length=800)


class Update(BaseModel):
    status: Status


@app.get("/api/reports")
def reports():
    with db() as c:
        items = rows(
            c,
            "SELECT * FROM reports ORDER BY CASE priority WHEN 'High' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END, id DESC",
        )
    return {
        "reports": items,
        "total": len(items),
        "resolved": sum(i["status"] == "Resolved" for i in items),
        "high": sum(
            i["priority"] == "High" and i["status"] != "Resolved" for i in items
        ),
    }


@app.post("/api/reports", status_code=201)
def new_report(item: Report):
    with db() as c:
        cur = c.execute(
            "INSERT INTO reports(title,area,category,priority,description,status,created) VALUES (?,?,?,?,?,'Reported',?)",
            (
                item.title,
                item.area,
                item.category,
                item.priority,
                item.description,
                str(date.today()),
            ),
        )
        return {"id": cur.lastrowid}


@app.patch("/api/reports/{report_id}")
def status(report_id: int, item: Update):
    with db() as c:
        require(one(c, "SELECT id FROM reports WHERE id=?", (report_id,)))
        c.execute("UPDATE reports SET status=? WHERE id=?", (item.status, report_id))
    return {"ok": True}


@app.delete("/api/reports/{report_id}")
def delete(report_id: int):
    with db() as c:
        require(one(c, "SELECT id FROM reports WHERE id=?", (report_id,)))
        c.execute("DELETE FROM reports WHERE id=?", (report_id,))
    return {"ok": True}


# Serve the compiled SPA when available; API routes remain higher priority.
DIST = Path(__file__).resolve().parents[1] / "frontend" / "dist"
if DIST.is_dir():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="frontend")
