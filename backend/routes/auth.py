"""Registration, login, logout, and profile endpoints."""

import sqlite3

from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from backend.database import get_db
from backend.routes.common import (
    current_user,
    error,
    require_user,
    validate_email,
)


auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = data.get("name")
    email = validate_email(data.get("email"))
    password = data.get("password")
    organization = data.get("organization", "")

    if not isinstance(name, str) or not name.strip() or len(name.strip()) > 100:
        return error("Name must be between 1 and 100 characters.")
    if email is None:
        return error("Enter a valid email address.")
    if not isinstance(password, str) or len(password) < 10 or len(password) > 256:
        return error("Password must be between 10 and 256 characters.")
    if not isinstance(organization, str) or len(organization.strip()) > 120:
        return error("Organization name must be 120 characters or fewer.")

    db = get_db()
    try:
        cursor = db.execute(
            """INSERT INTO users (name, email, password_hash, organization)
               VALUES (?, ?, ?, ?)""",
            (
                name.strip(),
                email,
                generate_password_hash(password, method="scrypt"),
                organization.strip(),
            ),
        )
    except sqlite3.IntegrityError as exc:
        if "UNIQUE constraint failed" in str(exc):
            return error("An account with this email already exists.", 409)
        raise

    session.clear()
    session["user_id"] = cursor.lastrowid
    user = current_user()
    return jsonify({"user": dict(user)}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = validate_email(data.get("email"))
    password = data.get("password")
    if email is None or not isinstance(password, str):
        return error("Enter a valid email address and password.")

    user = get_db().execute(
        "SELECT id, password_hash FROM users WHERE email = ?",
        (email,),
    ).fetchone()
    if user is None or not check_password_hash(user["password_hash"], password):
        return error("Email or password is incorrect.", 401)

    session.clear()
    session["user_id"] = user["id"]
    return jsonify({"user": dict(current_user())})


@auth_bp.post("/logout")
def logout():
    session.clear()
    return jsonify({"message": "You have been signed out."})


@auth_bp.get("/me")
def me():
    user = current_user()
    return jsonify({"user": dict(user) if user is not None else None})


@auth_bp.get("/profile")
def get_profile():
    user, response = require_user()
    if response:
        return response
    return jsonify({"user": dict(user)})


@auth_bp.patch("/profile")
def update_profile():
    user, response = require_user()
    if response:
        return response
    data = request.get_json(silent=True) or {}
    name = data.get("name")
    organization = data.get("organization", "")
    if not isinstance(name, str) or not name.strip() or len(name.strip()) > 100:
        return error("Name must be between 1 and 100 characters.")
    if not isinstance(organization, str) or len(organization.strip()) > 120:
        return error("Organization name must be 120 characters or fewer.")

    get_db().execute(
        "UPDATE users SET name = ?, organization = ? WHERE id = ?",
        (name.strip(), organization.strip(), user["id"]),
    )
    return jsonify({"user": dict(current_user())})
