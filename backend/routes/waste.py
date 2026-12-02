"""Waste classification and recorded waste endpoints."""

from flask import Blueprint, jsonify, request

from backend.database import get_db
from backend.routes.common import (
    error,
    require_user,
    validate_category,
    validate_item,
    validate_quantity,
)


waste_bp = Blueprint("waste", __name__, url_prefix="/api")


@waste_bp.get("/categories")
def categories():
    rows = get_db().execute(
        """SELECT name, description, examples, recommendation, tone
           FROM category_settings WHERE enabled = 1 ORDER BY name"""
    ).fetchall()
    return jsonify({"categories": [dict(row) for row in rows]})


@waste_bp.get("/records")
def list_records():
    user, response = require_user()
    if response:
        return response
    records = get_db().execute(
        """SELECT id, item, category, quantity, created_at
           FROM waste_records WHERE user_id = ?
           ORDER BY created_at DESC, id DESC""",
        (user["id"],),
    ).fetchall()
    return jsonify({"records": [dict(row) for row in records]})


@waste_bp.post("/records")
def create_record():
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

    db = get_db()
    cursor = db.execute(
        """INSERT INTO waste_records (user_id, item, category, quantity)
           VALUES (?, ?, ?, ?)""",
        (user["id"], item, category, quantity),
    )
    record = db.execute(
        """SELECT id, item, category, quantity, created_at
           FROM waste_records WHERE id = ?""",
        (cursor.lastrowid,),
    ).fetchone()
    return jsonify({"record": dict(record)}), 201
