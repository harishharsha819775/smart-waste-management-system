"""Shared request validation and authorization helpers."""

import math
import re
from datetime import date

from flask import jsonify, session

from backend.database import get_db


EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
def error(message, status=400):
    return jsonify({"error": message}), status


def current_user():
    user_id = session.get("user_id")
    if user_id is None:
        return None
    return get_db().execute(
        "SELECT id, name, email, organization, role, created_at FROM users WHERE id = ?",
        (user_id,),
    ).fetchone()


def require_user():
    user = current_user()
    if user is None:
        return None, error("Please sign in to continue.", 401)
    return user, None


def require_admin():
    user, response = require_user()
    if response:
        return None, response
    if user["role"] != "admin":
        return None, error("Administrator access is required.", 403)
    return user, None


def validate_category(value):
    if not isinstance(value, str):
        return None, "Choose a valid waste category."
    category = get_db().execute(
        "SELECT name FROM category_settings WHERE name = ? AND enabled = 1",
        (value,),
    ).fetchone()
    if category is None:
        return None, "Choose an active waste category."
    return value, None


def validate_quantity(value):
    if isinstance(value, bool):
        return None, "Quantity must be a positive number of kilograms."
    try:
        quantity = float(value)
    except (TypeError, ValueError):
        return None, "Quantity must be a positive number of kilograms."
    if not math.isfinite(quantity) or quantity <= 0 or quantity > 1000000:
        return None, "Quantity must be greater than 0 and no more than 1,000,000 kg."
    return quantity, None


def validate_item(value):
    if not isinstance(value, str):
        return None, "Enter a waste item name."
    item = value.strip()
    if not item or len(item) > 120:
        return None, "Waste item name must be between 1 and 120 characters."
    return item, None


def validate_pickup_date(value):
    if not isinstance(value, str):
        return None, "Choose a valid pickup date."
    try:
        parsed = date.fromisoformat(value)
    except ValueError:
        return None, "Choose a valid pickup date."
    if parsed < date.today():
        return None, "Pickup date cannot be in the past."
    return parsed.isoformat(), None


def validate_email(value):
    if not isinstance(value, str):
        return None
    email = value.strip().lower()
    if len(email) > 254 or not EMAIL_PATTERN.fullmatch(email):
        return None
    return email
