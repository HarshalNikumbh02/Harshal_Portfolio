from django.core import mail
from django.test import TestCase, override_settings

from .models import ContactMessage, Project


class PageTests(TestCase):
    def test_home_shows_resume_content(self):
        page = self.client.get("/")
        self.assertEqual(page.status_code, 200)
        for text in ("Harshal Nikumbh", "ChronoCampus", "CrimeSketch ID", "PropVista", "Fixora", "Sumago Infotech"):
            self.assertContains(page, text)

    def test_home_query_count_does_not_grow_with_content(self):
        with self.assertNumQueries(11):
            self.client.get("/")

    def test_every_character_line_has_a_spot_on_the_page(self):
        page = self.client.get("/")
        html = page.content.decode()
        script_spots = {"welcome", "tap", "back", "sent"} | {
            f"done-{m}" for m in ("timetable", "faces", "estate", "tower")
        }
        for spot in page.context["character_lines"]:
            self.assertTrue(spot in script_spots or f'data-say="{spot.removesuffix("-touch")}"' in html, spot)

    def test_resume_opens_and_downloads(self):
        self.assertEqual(self.client.get("/resume/")["Content-Type"], "application/pdf")
        self.assertIn("attachment", self.client.get("/resume/?download=1")["Content-Disposition"])


class ApiTests(TestCase):
    def test_lists(self):
        self.assertEqual(self.client.get("/api/profile/").json()["title"], "Software Developer")
        self.assertEqual(len(self.client.get("/api/projects/").json()), 4)
        self.assertEqual(len(self.client.get("/api/experience/").json()), 2)
        self.assertEqual(len(self.client.get("/api/skills/").json()), 6)

    def test_project_detail_and_404(self):
        slug = Project.objects.first().slug
        self.assertEqual(self.client.get(f"/api/projects/{slug}/").json()["slug"], slug)
        self.assertEqual(self.client.get("/api/projects/none/").status_code, 404)

    def test_api_is_read_only(self):
        self.assertEqual(self.client.post("/api/projects/", {}).status_code, 405)


class ContactTests(TestCase):
    data = {"name": "Asha", "email": "asha@example.com", "message": "Hello"}

    def post(self, **extra):
        return self.client.post("/contact/", {**self.data, **extra}, headers={"accept": "application/json"})

    def test_saves_and_emails(self):
        self.assertEqual(self.post().status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)
        self.assertEqual(mail.outbox[0].reply_to, ["asha@example.com"])

    def test_line_break_in_name_cannot_add_email_headers(self):
        self.post(name="Asha\nBcc: x@example.com")
        self.assertTrue(all("\n" not in m.subject for m in mail.outbox))

    def test_reports_errors(self):
        reply = self.post(email="nope")
        self.assertEqual(reply.status_code, 400)
        self.assertIn("email", reply.json()["errors"])

    def test_bot_message_is_dropped(self):
        self.post(website="spam")
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_works_without_javascript(self):
        self.assertRedirects(self.client.post("/contact/", self.data), "/#contact", fetch_redirect_response=False)
        self.assertEqual(self.client.post("/contact/", {}).status_code, 400)

    @override_settings(DATABASE_WRITABLE=False, CONTACT_FORM_WORKS=True)
    def test_read_only_site_emails_without_saving(self):
        self.assertEqual(self.post().status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 0)
        self.assertEqual(len(mail.outbox), 1)

    @override_settings(
        DATABASE_WRITABLE=False, CONTACT_FORM_WORKS=True, EMAIL_BACKEND="missing.Backend"
    )
    def test_read_only_site_reports_a_failed_email(self):
        self.assertEqual(self.post().status_code, 502)

    @override_settings(DATABASE_WRITABLE=False, CONTACT_FORM_WORKS=False)
    def test_form_never_claims_to_send_when_it_cannot(self):
        self.assertEqual(self.post().status_code, 503)
        self.assertContains(self.client.get("/"), "data-mailto")
