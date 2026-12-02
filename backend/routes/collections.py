"""Pickup request endpoints."""

from flask import Blueprint, jsonify, request

from backend.database import get_db
from backend.routes.common import (
    error,
    require_admin,
    require_user,
    validate_category,
    validate_item,
    validate_pickup_date,
    validate_quantity,
)


collections_bp = Blueprint("collections", __name__, url_prefix="/api/requests")
REQUEST_COLUMNS = """r.id, r.user_id, u.name AS user_name, r.item, r.category,
    r.quantity, r.pickup_date, r.notes, r.status, r.created_at, r.updated_at"""


@collections_bp.get("")
def list_requests():
    user, response = require_user()
    if response:
        return response
    if user["role"] == "admin":
        rows = get_db().execute(
            f"""SELECT {REQUEST_COLUMNS} FROM pickup_requests r
                JOIN users u ON u.id = r.user_id
                ORDER BY r.pickup_date DESC, r.id DESC"""
        ).fetchall()
    else:
        rows = get_db().execute(
            f"""SELECT {REQUEST_COLUMNS} FROM pickup_requests r
                JOIN users u ON u.id = r.user_id
                WHERE r.user_id = ?
                ORDER BY r.pickup_date DESC, r.id DESC""",
            (user["id"],),
        ).fetchall()
    return jsonify({"requests": [dict(row) for row in rows]})


@collections_bp.post("")
def create_request():
    user, response = require_user()
    if response:
        return response
    data = request.get_json(silent=True) or {}
    item, problem = validate_item(data.get("item"))
    if problem:
        return error(problem)
    category, problem = validate_category(data.get("category"))
    if problem:
        return error(problem)
    quantity, problem = validate_quantity(data.get("quantity"))
    if problem:
        return error(problem)
    pickup_date, problem = validate_pickup_date(data.get("pickup_date"))
    if problem:
        return error(problem)
    notes = data.get("notes", "")
    if not isinstance(notes, str) or len(notes.strip()) > 500:
        return error("Notes must be 500 characters or fewer.")

    db = get_db()
    cursor = db.execute(
        """INSERT INTO pickup_requests
           (user_id, item, category, quantity, pickup_date, notes)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (user["id"], item, category, quantity, pickup_date, notes.strip()),
    )
    row = db.execute(
        f"""SELECT {REQUEST_COLUMNS} FROM pickup_requests r
            JOIN users u ON u.id = r.user_id WHERE r.id = ?""",
        (cursor.lastrowid,),
    ).fetchone()
    return jsonify({"request": dict(row)}), 201


@collections_bp.patch("/<int:request_id>/status")
def update_request_status(request_id):
    user, response = require_admin()
    if response:
        return response
    data = request.get_json(silent=True) or {}
    status = data.get("status")
    if status not in {"Pending", "Scheduled", "Collected", "Cancelled"}:
        return error("Choose a valid collection status.")

    db = get_db()
    existing = db.execute(
        "SELECT id FROM pickup_requests WHERE id = ?",
        (request_id,),
    ).fetchone()
    if existing is None:
        return error("Pickup request not found.", 404)
    db.execute(
        """UPDATE pickup_requests SET status = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?""",
        (status, request_id),
    )
    row = db.execute(
        f"""SELECT {REQUEST_COLUMNS} FROM pickup_requests r
            JOIN users u ON u.id = r.user_id WHERE r.id = ?""",
        (request_id,),
    ).fetchone()
    return jsonify({"request": dict(row)})
