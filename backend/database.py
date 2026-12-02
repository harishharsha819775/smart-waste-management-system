"""SQLite connection and schema management."""

import sqlite3
from pathlib import Path

from flask import current_app, g


SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 100),
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    organization TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS waste_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item TEXT NOT NULL CHECK(length(item) BETWEEN 1 AND 120),
    category TEXT NOT NULL CHECK(category IN (
        'Biodegradable', 'Recyclable', 'Non-recyclable', 'Hazardous'
    )),
    quantity REAL NOT NULL CHECK(quantity > 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS pickup_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item TEXT NOT NULL CHECK(length(item) BETWEEN 1 AND 120),
    category TEXT NOT NULL CHECK(category IN (
        'Biodegradable', 'Recyclable', 'Non-recyclable', 'Hazardous'
    )),
    quantity REAL NOT NULL CHECK(quantity > 0),
    pickup_date TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN (
        'Pending', 'Scheduled', 'Collected', 'Cancelled'
    )),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS category_settings (
    name TEXT PRIMARY KEY,
    description TEXT NOT NULL,
    examples TEXT NOT NULL,
    recommendation TEXT NOT NULL,
    tone TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_records_user_created
    ON waste_records(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_requests_user_status
    ON pickup_requests(user_id, status);
CREATE INDEX IF NOT EXISTS idx_requests_pickup_date
    ON pickup_requests(pickup_date);
"""


def get_db():
    """Return the request-scoped SQLite connection."""
    if "db" not in g:
        database_path = Path(current_app.config["DATABASE"])
        database_path.parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(database_path)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        g.db = connection
    return g.db


def close_db(_error=None):
    """Close the request-scoped connection, committing successful requests."""
    connection = g.pop("db", None)
    if connection is not None:
        if _error is None:
            connection.commit()
        else:
            connection.rollback()
        connection.close()


def init_db(app):
    """Create the database schema if it does not exist."""
    from backend.models import CATEGORIES

    database_path = Path(app.config["DATABASE"])
    database_path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(database_path)
    try:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("PRAGMA journal_mode = WAL")
        connection.executescript(SCHEMA)
        connection.executemany(
            """INSERT OR IGNORE INTO category_settings
               (name, description, examples, recommendation, tone)
               VALUES (?, ?, ?, ?, ?)""",
            [
                (
                    name,
                    details["description"],
                    details["examples"],
                    details["recommendation"],
                    details["tone"],
                )
                for name, details in CATEGORIES.items()
            ],
        )
        connection.commit()
    finally:
        connection.close()


def init_app(app):
    """Register database lifecycle hooks."""
    app.teardown_appcontext(close_db)
