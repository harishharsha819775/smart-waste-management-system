"""Flask application factory and local administrator setup command."""

import os
import secrets
import sys
from pathlib import Path

from flask import Flask, jsonify, send_from_directory
from werkzeug.security import generate_password_hash

from backend.database import get_db, init_app, init_db
from backend.routes.admin import admin_bp
from backend.routes.analytics import analytics_bp
from backend.routes.auth import auth_bp
from backend.routes.collections import collections_bp
from backend.routes.waste import waste_bp


PROJECT_ROOT = Path(__file__).resolve().parents[1]
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"


def create_app(test_config=None):
    secret_key = os.environ.get("ECOTRACK_SECRET_KEY")
    if os.environ.get("ECOTRACK_ENV", "").lower() == "production" and not secret_key:
        raise RuntimeError("Set ECOTRACK_SECRET_KEY before running EcoTrack in production.")
    app = Flask(
        __name__,
        static_folder=str(FRONTEND_DIST / "assets"),
        static_url_path="/assets",
    )
    app.config.from_mapping(
        SECRET_KEY=secret_key or secrets.token_hex(32),
        DATABASE=os.environ.get(
            "ECOTRACK_DATABASE", str(PROJECT_ROOT / "backend" / "data" / "ecotrack.db")
        ),
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=os.environ.get("ECOTRACK_COOKIE_SECURE", "").lower()
            in {"1", "true", "yes"},
        MAX_CONTENT_LENGTH=1024 * 1024,
    )
    if test_config:
        app.config.update(test_config)

    init_app(app)
    init_db(app)
    app.register_blueprint(auth_bp)
    app.register_blueprint(waste_bp)
    app.register_blueprint(collections_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(admin_bp)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "EcoTrack API"})

    @app.get("/")
    def frontend_index():
        if not (FRONTEND_DIST / "index.html").is_file():
            return jsonify({
                "error": "Frontend build not found. Run npm run build in frontend/."
            }), 404
        return send_from_directory(FRONTEND_DIST, "index.html")

    @app.get("/<path:client_path>")
    def frontend_routes(client_path):
        if client_path == "api" or client_path.startswith("api/"):
            return jsonify({"error": "API endpoint not found."}), 404
        if not (FRONTEND_DIST / "index.html").is_file():
            return jsonify({"error": "Page not found."}), 404
        requested_file = FRONTEND_DIST / client_path
        if requested_file.is_file():
            return send_from_directory(FRONTEND_DIST, client_path)
        return send_from_directory(FRONTEND_DIST, "index.html")

    @app.errorhandler(413)
    def too_large(_error):
        return jsonify({"error": "Request payload is too large."}), 413

    @app.errorhandler(500)
    def internal_error(_error):
        app.logger.exception("Unhandled EcoTrack API error")
        return jsonify({"error": "An unexpected server error occurred."}), 500

    return app


def create_admin(email):
    """Promote an existing account to administrator using the local CLI."""
    normalized_email = email.strip().lower()
    with app.app_context():
        db = get_db()
        cursor = db.execute(
            "UPDATE users SET role = 'admin' WHERE email = ?",
            (normalized_email,),
        )
        if cursor.rowcount == 0:
            raise SystemExit(
                f"No account found for {normalized_email}. Register first, then retry."
            )
        db.commit()
    print(f"Administrator access granted to {normalized_email}.")


app = create_app()


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "create-admin":
        create_admin(sys.argv[2])
    else:
        app.run(
            host=os.environ.get("ECOTRACK_HOST", "127.0.0.1"),
            port=int(os.environ.get("ECOTRACK_PORT", "5000")),
            debug=os.environ.get("ECOTRACK_DEBUG", "").lower() in {"1", "true", "yes"},
        )
