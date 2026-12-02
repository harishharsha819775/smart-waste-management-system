"""Administrator overview and user management endpoints."""

from flask import Blueprint, jsonify, request

from backend.database import get_db
from backend.routes.common import error, require_admin


admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/overview")
def overview():
    _user, response = require_admin()
    if response:
        return response
    db = get_db()
    users = db.execute(
        """SELECT id, name, email, organization, role, created_at
           FROM users ORDER BY created_at DESC"""
    ).fetchall()
    requests = db.execute(
        """SELECT r.id, r.user_id, u.name AS user_name, r.item, r.category,
           r.quantity, r.pickup_date, r.notes, r.status, r.created_at, r.updated_at
           FROM pickup_requests r JOIN users u ON u.id = r.user_id
           ORDER BY r.pickup_date, r.id DESC"""
    ).fetchall()
    stats = db.execute(
        """SELECT COUNT(DISTINCT user_id) AS active_users,
           COALESCE(SUM(quantity), 0) AS total_kg,
           COALESCE(SUM(CASE WHEN category = 'Recyclable' THEN quantity ELSE 0 END), 0)
             AS recyclable_kg
           FROM waste_records"""
    ).fetchone()
    counts = db.execute(
        """SELECT COUNT(*) AS total,
           SUM(CASE WHEN status IN ('Pending', 'Scheduled') THEN 1 ELSE 0 END)
             AS open_requests
           FROM pickup_requests"""
    ).fetchone()
    return jsonify({
        "users": [dict(row) for row in users],
        "requests": [dict(row) for row in requests],
        "stats": {
            "registered_users": len(users),
            "active_users": stats["active_users"],
            "total_kg": round(stats["total_kg"], 2),
            "recyclable_kg": round(stats["recyclable_kg"], 2),
            "total_requests": counts["total"],
            "open_requests": counts["open_requests"] or 0,
        },
    })


@admin_bp.get("/categories")
def categories():
    _user, response = require_admin()
    if response:
        return response
    rows = get_db().execute(
        """SELECT name, description, examples, recommendation, tone, enabled
           FROM category_settings ORDER BY name"""
    ).fetchall()
    return jsonify({"categories": [dict(row) for row in rows]})


@admin_bp.patch("/categories/<path:category_name>")
def update_category(category_name):
    _user, response = require_admin()
    if response:
        return response
    data = request.get_json(silent=True) or {}
    allowed_fields = {
        "description": 240,
        "examples": 300,
        "recommendation": 240,
    }
    updates = {}
    for field, max_length in allowed_fields.items():
        if field in data:
            value = data[field]
            if not isinstance(value, str) or not value.strip() or len(value.strip()) > max_length:
                return error(f"{field.capitalize()} must be between 1 and {max_length} characters.")
            updates[field] = value.strip()
    if "enabled" in data:
        if not isinstance(data["enabled"], bool):
            return error("Category enabled status must be true or false.")
        if not data["enabled"]:
            enabled_count = get_db().execute(
                "SELECT COUNT(*) AS count FROM category_settings WHERE enabled = 1"
            ).fetchone()["count"]
            if enabled_count <= 1:
                return error("At least one waste category must remain active.")
        updates["enabled"] = int(data["enabled"])
    if not updates:
        return error("Provide at least one category field to update.")

    db = get_db()
    existing = db.execute(
        "SELECT name FROM category_settings WHERE name = ?",
        (category_name,),
    ).fetchone()
    if existing is None:
        return error("Waste category not found.", 404)
    assignments = ", ".join(f"{field} = ?" for field in updates)
    db.execute(
        f"UPDATE category_settings SET {assignments} WHERE name = ?",
        (*updates.values(), category_name),
    )
    updated = db.execute(
        """SELECT name, description, examples, recommendation, tone, enabled
           FROM category_settings WHERE name = ?""",
        (category_name,),
    ).fetchone()
    return jsonify({"category": dict(updated)})
