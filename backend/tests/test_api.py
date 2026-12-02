"""Integration tests for authentication, waste records, and pickup management."""

import tempfile
import unittest
from datetime import date
from pathlib import Path

from backend.app import create_app
from backend.database import get_db


class EcoTrackApiTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.app = create_app({
            "TESTING": True,
            "SECRET_KEY": "test-key-not-used-outside-tests",
            "DATABASE": str(Path(self.temp_dir.name) / "test.db"),
        })
        self.client = self.app.test_client()

    def tearDown(self):
        self.temp_dir.cleanup()

    def register(self, email="member@example.com"):
        return self.client.post("/api/auth/register", json={
            "name": "Eco Member",
            "email": email,
            "password": "a-strong-password",
        })

    def make_admin(self, email="member@example.com"):
        with self.app.app_context():
            get_db().execute("UPDATE users SET role = 'admin' WHERE email = ?", (email,))
            get_db().commit()

    def test_registration_password_hash_and_duplicate_email(self):
        response = self.register()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json["user"]["role"], "user")
        with self.app.app_context():
            row = get_db().execute(
                "SELECT password_hash FROM users WHERE email = ?",
                ("member@example.com",),
            ).fetchone()
            self.assertNotEqual(row["password_hash"], "a-strong-password")
            self.assertTrue(row["password_hash"].startswith("scrypt:"))
        self.assertEqual(self.register().status_code, 409)

    def test_user_records_are_scoped_and_drive_dashboard(self):
        self.assertEqual(self.register().status_code, 201)
        created = self.client.post("/api/records", json={
            "item": "Glass bottles", "category": "Recyclable", "quantity": 2.5,
        })
        self.assertEqual(created.status_code, 201)
        self.client.post("/api/auth/logout")
        self.assertEqual(self.register("other@example.com").status_code, 201)
        self.assertEqual(self.client.get("/api/records").json["records"], [])
        self.assertEqual(self.client.get("/api/dashboard").json["stats"]["total_kg"], 0)
        self.client.post("/api/auth/logout")
        self.client.post("/api/auth/login", json={
            "email": "member@example.com", "password": "a-strong-password",
        })
        dashboard = self.client.get("/api/dashboard").json
        self.assertEqual(dashboard["stats"]["total_kg"], 2.5)
        self.assertEqual(dashboard["stats"]["recyclable_percent"], 100)

    def test_invalid_records_and_past_pickups_are_rejected(self):
        self.register()
        self.assertEqual(self.client.post("/api/records", json={
            "item": "Glass", "category": "Unknown", "quantity": 1,
        }).status_code, 400)
        self.assertEqual(self.client.post("/api/records", json={
            "item": "Glass", "category": "Recyclable", "quantity": float("inf"),
        }).status_code, 400)
        self.assertEqual(self.client.post("/api/requests", json={
            "item": "Batteries",
            "category": "Hazardous",
            "quantity": 1,
            "pickup_date": "2000-01-01",
        }).status_code, 400)

    def test_admin_can_update_pickup_status(self):
        self.register()
        created = self.client.post("/api/requests", json={
            "item": "Cardboard", "category": "Recyclable", "quantity": 3,
            "pickup_date": "2099-01-15",
        })
        request_id = created.json["request"]["id"]
        self.assertEqual(
            self.client.patch(f"/api/requests/{request_id}/status", json={
                "status": "Scheduled",
            }).status_code,
            403,
        )
        self.make_admin()
        self.assertEqual(
            self.client.patch(f"/api/requests/{request_id}/status", json={
                "status": "Scheduled",
            }).json["request"]["status"],
            "Scheduled",
        )

    def test_unauthenticated_api_requests_are_rejected(self):
        self.assertEqual(self.client.get("/api/dashboard").status_code, 401)

    def test_admin_can_manage_category_guidance_and_availability(self):
        self.register()
        self.assertEqual(self.client.get("/api/admin/categories").status_code, 403)
        self.make_admin()
        response = self.client.patch("/api/admin/categories/Hazardous", json={
            "description": "Handle household hazards carefully.",
            "enabled": False,
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["category"]["enabled"], 0)
        active = self.client.get("/api/categories").json["categories"]
        self.assertNotIn("Hazardous", [item["name"] for item in active])
        self.assertEqual(self.client.post("/api/records", json={
            "item": "Household battery",
            "category": "Hazardous",
            "quantity": 0.2,
        }).status_code, 400)

    def test_monthly_csv_export_contains_only_the_signed_in_users_records(self):
        self.register()
        self.client.post("/api/records", json={
            "item": "Glass bottles",
            "category": "Recyclable",
            "quantity": 1.5,
        })
        self.client.post("/api/auth/logout")
        self.register("another@example.com")
        self.client.post("/api/records", json={
            "item": "Paper packaging",
            "category": "Recyclable",
            "quantity": 2,
        })
        month = date.today().strftime("%Y-%m")
        response = self.client.get(f"/api/export/monthly.csv?month={month}")
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/csv", response.content_type)
        self.assertIn("Paper packaging", response.get_data(as_text=True))
        self.assertNotIn("Glass bottles", response.get_data(as_text=True))

    def test_monthly_csv_escapes_spreadsheet_formulas(self):
        self.register()
        self.client.post("/api/records", json={
            "item": "=1+1",
            "category": "Recyclable",
            "quantity": 1,
        })
        month = date.today().strftime("%Y-%m")
        response = self.client.get(f"/api/export/monthly.csv?month={month}")
        self.assertIn("'=1+1", response.get_data(as_text=True))

    def test_profile_updates_and_impact_estimates_use_saved_records(self):
        self.register()
        profile = self.client.patch("/api/auth/profile", json={
            "name": "Updated Member",
            "organization": "Green household",
        })
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.json["user"]["name"], "Updated Member")
        self.assertEqual(self.client.get("/api/auth/profile").json["user"]["organization"], "Green household")
        self.client.post("/api/records", json={
            "item": "Glass bottles",
            "category": "Recyclable",
            "quantity": 10,
        })
        impact = self.client.get("/api/impact").json
        self.assertEqual(impact["recyclable_kg"], 10)
        self.assertEqual(impact["estimated_co2_kg"], 9)
        self.assertIn("0.9 kg CO2e", impact["assumption"])

    def test_pickup_requests_are_private_to_their_owner(self):
        self.register()
        self.client.post("/api/requests", json={
            "item": "Cardboard",
            "category": "Recyclable",
            "quantity": 2,
            "pickup_date": "2099-01-15",
        })
        self.client.post("/api/auth/logout")
        self.register("another@example.com")
        self.assertEqual(self.client.get("/api/requests").json["requests"], [])


if __name__ == "__main__":
    unittest.main()
