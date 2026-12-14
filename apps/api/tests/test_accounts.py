from django.contrib.auth import get_user_model
from django.core import mail
from django.test import Client, TestCase, override_settings
from django.urls import reverse


User = get_user_model()


class AccountApiTests(TestCase):
    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)

    def csrf_token(self):
        return self.client.get(reverse("csrf-bootstrap")).json()["csrf_token"]

    def post_json(self, path, body):
        return self.client.post(
            path,
            body,
            content_type="application/json",
            HTTP_X_CSRFTOKEN=self.csrf_token(),
        )

    def test_register_login_and_profile_require_session_and_csrf(self):
        unauthenticated = self.client.get(reverse("auth-current-user"))
        self.assertEqual(unauthenticated.status_code, 401)
        self.assertEqual(
            unauthenticated.json(),
            {"detail": "Authentication credentials were not provided."},
        )
        self.assertEqual(unauthenticated["WWW-Authenticate"], "Session")

        response = self.client.post(
            reverse("auth-register"),
            {"name": "Reader One", "email": "Reader@Example.test", "password": "Strong-Password-47!"},
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 403)

        response = self.post_json(
            reverse("auth-register"),
            {"name": "Reader One", "email": "Reader@Example.test", "password": "Strong-Password-47!"},
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["user"]["email"], "reader@example.test")
        self.assertTrue(User.objects.get().check_password("Strong-Password-47!"))
        self.assertNotIn("password", response.data["user"])
        self.assertEqual(self.client.session["_auth_user_id"], str(User.objects.get().pk))

        profile = self.client.get(reverse("auth-current-user"))
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.data["name"], "Reader One")

        patched = self.client.patch(
            reverse("auth-current-user"),
            {"name": "Updated Reader"},
            content_type="application/json",
            HTTP_X_CSRFTOKEN=self.csrf_token(),
        )
        self.assertEqual(patched.status_code, 200)
        self.assertEqual(patched.data["name"], "Updated Reader")

        self.client.post(reverse("auth-logout"), {}, content_type="application/json",
                         HTTP_X_CSRFTOKEN=self.csrf_token())
        self.assertNotIn("_auth_user_id", self.client.session)
        self.assertEqual(self.client.get(reverse("auth-current-user")).status_code, 401)

    def test_login_and_logout_create_and_destroy_a_csrf_protected_session(self):
        user = User.objects.create_user(
            email="session-reader@example.test",
            name="Session Reader",
            password="Strong-Password-47!",
        )
        login_path = reverse("auth-login")
        logout_path = reverse("auth-logout")

        missing_login_csrf = self.client.post(
            login_path,
            {"email": user.email, "password": "Strong-Password-47!"},
            content_type="application/json",
        )
        self.assertEqual(missing_login_csrf.status_code, 403)

        logged_in = self.post_json(
            login_path,
            {"email": user.email, "password": "Strong-Password-47!"},
        )
        self.assertEqual(logged_in.status_code, 200)
        self.assertEqual(self.client.session["_auth_user_id"], str(user.pk))
        self.assertEqual(self.client.get(reverse("auth-current-user")).status_code, 200)

        missing_logout_csrf = self.client.post(logout_path, {}, content_type="application/json")
        self.assertEqual(missing_logout_csrf.status_code, 403)
        self.assertEqual(self.client.get(reverse("auth-current-user")).status_code, 200)

        logged_out = self.post_json(logout_path, {})
        self.assertEqual(logged_out.status_code, 200)
        self.assertNotIn("_auth_user_id", self.client.session)
        self.assertEqual(self.client.get(reverse("auth-current-user")).status_code, 401)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_password_reset_request_is_generic_and_token_can_change_password(self):
        User.objects.create_user(
            email="reader@example.test",
            name="Reader",
            password="Original-Password-84!",
        )
        response = self.post_json(
            reverse("password-reset-request"),
            {"email": "reader@example.test"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("If an account exists", response.data["detail"])
        self.assertEqual(len(mail.outbox), 1)

        body = mail.outbox[0].body
        reset_url = next(line for line in body.splitlines() if "/pages/reset-password.html?" in line)
        query = reset_url.split("?", 1)[1]
        uid, token = [part.split("=", 1)[1] for part in query.split("&")]
        response = self.post_json(
            reverse("password-reset-confirm"),
            {"uid": uid, "token": token, "password": "New-Strong-Password-93!"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(User.objects.get().check_password("New-Strong-Password-93!"))

    def test_invalid_login_has_generic_error(self):
        response = self.post_json(
            reverse("auth-login"),
            {"email": "missing@example.test", "password": "not-the-password"},
        )
        self.assertEqual(response.status_code, 403)
