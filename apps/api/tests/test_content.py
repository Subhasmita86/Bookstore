from django.test import TestCase
from django.urls import reverse

from apps.content.models import ContactMessage, FAQ, NewsletterSubscription, StoreSettings


class ContentApiTests(TestCase):
    def test_debug_server_serves_the_storefront_pages_and_assets(self):
        for path in ("/", "/pages/shop.html", "/assets/js/api.js"):
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assertEqual(response.status_code, 200)

    def test_faqs_and_store_settings_are_publicly_readable(self):
        FAQ.objects.create(category="Orders", question="When?", answer="Soon.")
        StoreSettings.objects.create(
            pk=1,
            name="Book Heaven",
            currency="INR",
            free_shipping_threshold=499,
        )

        faqs = self.client.get(reverse("faq-list"), {"category": "orders"})
        settings_response = self.client.get(reverse("store-settings"))
        self.assertEqual(faqs.status_code, 200)
        self.assertEqual(faqs.data["count"], 1)
        self.assertEqual(settings_response.data["free_shipping_threshold"], 499)

    def test_contact_and_newsletter_submissions_are_validated_and_idempotent(self):
        contact = self.client.post(
            reverse("contact-create"),
            {
                "name": "Reader",
                "email": "reader@example.test",
                "topic": "Orders",
                "message": "I have a question.",
            },
            format="json",
        )
        self.assertEqual(contact.status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)

        first = self.client.post(
            reverse("newsletter-create"), {"email": "Reader@Example.test"}, format="json"
        )
        second = self.client.post(
            reverse("newsletter-create"), {"email": "reader@example.test"}, format="json"
        )
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(NewsletterSubscription.objects.count(), 1)
