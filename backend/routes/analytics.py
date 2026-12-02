"""Dashboard summaries, analytics, impact estimates, and CSV export."""

import csv
import io
from datetime import date

from flask import Blueprint, Response, jsonify, request

from backend.database import get_db
from backend.routes.common import error, require_user


analytics_bp = Blueprint("analytics", __name__, url_prefix="/api")


def _spreadsheet_safe(value):
    text = str(value)
    if text.startswith(("=", "+", "-", "@", "\t", "\r")):
        return f"'{text}"
    return text


def _scope(user, alias="r.user_id"):
    if user["role"] == "admin":
        return "", ()
    return f"WHERE {alias} = ?", (user["id"],)


@analytics_bp.get("/dashboard")
def dashboard():
    user, response = require_user()
    if response:
        return response
    db = get_db()
    totals = db.execute(
        """SELECT COALESCE(SUM(quantity), 0) AS total,
           COALESCE(SUM(CASE WHEN category = 'Recyclable' THEN quantity ELSE 0 END), 0)
             AS recyclable,
           COALESCE(SUM(CASE WHEN category = 'Biodegradable' THEN quantity ELSE 0 END), 0)
             AS biodegradable
           FROM waste_records WHERE user_id = ?""",
        (user["id"],),
    ).fetchone()
    pending = db.execute(
        """SELECT COUNT(*) AS count FROM pickup_requests
           WHERE user_id = ? AND status IN ('Pending', 'Scheduled')""",
        (user["id"],),
    ).fetchone()["count"]
    monthly = db.execute(
        """SELECT strftime('%Y-%m', created_at) AS month,
           COALESCE(SUM(quantity), 0) AS total,
           COALESCE(SUM(CASE WHEN category = 'Recyclable' THEN quantity ELSE 0 END), 0)
             AS recyclable
           FROM waste_records WHERE user_id = ?
             AND created_at >= strftime('%Y-%m-01', 'now', '-5 months')
           GROUP BY month ORDER BY month""",
        (user["id"],),
    ).fetchall()
    activity = db.execute(
        """SELECT 'record' AS kind, item AS title, category AS detail,
           quantity AS amount, created_at AS happened_at
           FROM waste_records WHERE user_id = ?
           UNION ALL
           SELECT 'pickup' AS kind, item AS title, status AS detail,
           quantity AS amount, created_at AS happened_at
           FROM pickup_requests WHERE user_id = ?
           ORDER BY happened_at DESC LIMIT 8""",
        (user["id"], user["id"]),
    ).fetchall()
    total = totals["total"]
    return jsonify({
        "stats": {
            "total_kg": round(total, 2),
            "recyclable_kg": round(totals["recyclable"], 2),
            "recyclable_percent": round(totals["recyclable"] / total * 100, 1)
                if total else 0,
            "biodegradable_kg": round(totals["biodegradable"], 2),
            "pending_pickups": pending,
        },
        "monthly": [dict(row) for row in monthly],
        "recent_activity": [dict(row) for row in activity],
    })


@analytics_bp.get("/analytics")
def analytics():
    user, response = require_user()
    if response:
        return response
    monthly = get_db().execute(
        """SELECT strftime('%Y-%m', created_at) AS month,
           category, ROUND(SUM(quantity), 2) AS quantity
           FROM waste_records WHERE user_id = ?
             AND created_at >= strftime('%Y-%m-01', 'now', '-11 months')
           GROUP BY month, category ORDER BY month""",
        (user["id"],),
    ).fetchall()
    rows = [dict(row) for row in monthly]
    total = sum(row["quantity"] for row in rows)
    recyclable = sum(
        row["quantity"] for row in rows if row["category"] == "Recyclable"
    )
    return jsonify({
        "monthly": rows,
        "category_totals": [
            {"category": category, "quantity": round(sum(
                row["quantity"] for row in rows if row["category"] == category
            ), 2)}
            for category in (
                "Biodegradable", "Recyclable", "Non-recyclable", "Hazardous"
            )
        ],
        "recycling_percent": round(recyclable / total * 100, 1) if total else 0,
        "total_kg": round(total, 2),
        "recyclable_kg": round(recyclable, 2),
    })


@analytics_bp.get("/impact")
def impact():
    user, response = require_user()
    if response:
        return response
    recyclable = get_db().execute(
        """SELECT COALESCE(SUM(quantity), 0) AS quantity
           FROM waste_records WHERE user_id = ? AND category = 'Recyclable'""",
        (user["id"],),
    ).fetchone()["quantity"]
    return jsonify({
        "recyclable_kg": round(recyclable, 2),
        "estimated_co2_kg": round(recyclable * 0.9, 2),
        "goal_kg": 100,
        "goal_percent": min(round(recyclable, 1), 100),
        "assumption": (
            "Illustrative estimate only: 0.9 kg CO2e avoided per kg recorded "
            "as recyclable. Actual impacts vary by material, local recycling "
            "infrastructure, and what the material replaces."
        ),
    })


@analytics_bp.get("/export/monthly.csv")
def export_monthly_csv():
    user, response = require_user()
    if response:
        return response
    month = request.args.get("month", date.today().strftime("%Y-%m"))
    try:
        parsed_month = date.fromisoformat(f"{month}-01")
    except ValueError:
        return error("Month must use the YYYY-MM format.")
    normalized_month = parsed_month.strftime("%Y-%m")
    where, params = _scope(user)
    joiner = "AND" if where else "WHERE"
    rows = get_db().execute(
        f"""SELECT r.item, r.category, r.quantity, r.created_at,
                   u.name AS owner_name
            FROM waste_records r JOIN users u ON u.id = r.user_id
            {where} {joiner} strftime('%Y-%m', r.created_at) = ?
            ORDER BY r.created_at""",
        (*params, normalized_month),
    ).fetchall()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Waste item", "Category", "Quantity (kg)", "Recorded at", "User"])
    writer.writerows(
        [_spreadsheet_safe(row["item"]), row["category"], row["quantity"],
         row["created_at"], _spreadsheet_safe(row["owner_name"])]
        for row in rows
    )
    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="ecotrack-{normalized_month}.csv"'
        },
    )
