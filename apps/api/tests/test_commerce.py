from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.catalog.models import Book
from apps.commerce.models import Cart, CartItem, Coupon, Order, WishlistItem
from apps.content.models import StoreSettings


class CommerceApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.book = Book.objects.create(
            slug="test-book",
            title="Test Book",
            price=250,
            stock=5,
        )
        StoreSettings.objects.create(
            pk=1,
            name="Book Heaven",
            currency="INR",
            free_shipping_threshold=499,
            shipping_fee=40,
        )
        Coupon.objects.create(
            code="SAVE10",
            discount_type=Coupon.DiscountType.PERCENT,
            value=10,
        )

    def add_book(self, quantity=2):
        return self.client.post(
            reverse("cart-item-create"),
            {"book_id": self.book.pk, "quantity": quantity},
            format="json",
        )

    def order_payload(self, **overrides):
        payload = {
            "email": "reader@example.test",
            "phone": "9876543210",
            "address": {
                "recipient_name": "Reader One",
                "line1": "1 Sample Road",
                "city": "Pune",
                "state": "Maharashtra",
                "postal_code": "411001",
            },
            "payment_method": "cod",
            "coupon": "SAVE10",
            "items": [{"book_id": self.book.pk, "quantity": 2, "unit_price": 1}],
        }
        payload.update(overrides)
        return payload

    def test_cart_coupon_and_order_totals_are_computed_from_catalog(self):
        response = self.add_book()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["totals"]["subtotal"], 500)

        response = self.client.post(
            reverse("coupon-validate"),
            {"code": "SAVE10"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["totals"]["discount"], 50)

        response = self.client.post(
            reverse("order-list-create"),
            self.order_payload(),
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["subtotal"], 500)
        self.assertEqual(response.data["discount"], 50)
        self.assertEqual(response.data["shipping"], 40)
        self.assertEqual(response.data["total"], 490)
        self.assertEqual(response.data["items"][0]["unit_price"], 250)
        self.assertEqual(response.data["payment_status"], "cod_due")
        self.assertIn("No payment was processed", response.data["payment_notice"])
        self.assertEqual(Book.objects.get(pk=self.book.pk).stock, 3)
        self.assertEqual(self.client.get(reverse("cart")).data["count"], 0)

    def test_guest_tracking_requires_both_order_number_and_checkout_email(self):
        response = self.client.post(
            reverse("order-list-create"),
            self.order_payload(coupon=""),
            format="json",
        )
        order_number = response.data["order_number"]

        tracked = self.client.get(
            reverse("order-track"),
            {"order_number": order_number, "email": "reader@example.test"},
        )
        self.assertEqual(tracked.status_code, 200)
        denied = self.client.get(
            reverse("order-track"),
            {"order_number": order_number, "email": "other@example.test"},
        )
        self.assertEqual(denied.status_code, 404)

    def test_stock_limits_and_empty_cart_are_enforced(self):
        response = self.client.post(
            reverse("cart-item-create"),
            {"book_id": self.book.pk, "quantity": 6},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        response = self.client.post(
            reverse("order-list-create"),
            self.order_payload(items=[]),
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_cart_wishlist_and_coupon_database_constraints(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Cart.objects.create()

        owner = get_user_model().objects.create_user(
            email="cart-owner@example.test",
            name="Cart Owner",
            password="Strong-Password-47!",
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Cart.objects.create(user=owner, session_key="also-session")

        cart = Cart.objects.create(session_key="valid-session")
        for quantity in (0, 21):
            with self.subTest(quantity=quantity):
                with self.assertRaises(IntegrityError):
                    with transaction.atomic():
                        CartItem.objects.create(
                            cart=cart,
                            book=self.book,
                            quantity=quantity,
                        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                WishlistItem.objects.create(book=self.book)
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                WishlistItem.objects.create(
                    user=owner,
                    session_key="also-session",
                    book=self.book,
                )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Coupon.objects.create(
                    code="INVALID",
                    discount_type=Coupon.DiscountType.PERCENT,
                    value=101,
                )

    def test_order_history_and_detail_are_scoped_to_owner(self):
        user_model = get_user_model()
        owner = user_model.objects.create_user(
            email="owner@example.test", name="Owner", password="Strong-Password-47!"
        )
        other = user_model.objects.create_user(
            email="other@example.test", name="Other", password="Strong-Password-48!"
        )
        self.client.force_authenticate(user=owner)
        response = self.client.post(
            reverse("order-list-create"),
            self.order_payload(coupon=""),
            format="json",
        )
        order_number = response.data["order_number"]
        self.assertEqual(self.client.get(reverse("order-list-create")).data["count"], 1)
        self.client.force_authenticate(user=other)
        self.assertEqual(
            self.client.get(reverse("order-detail", kwargs={"order_number": order_number})).status_code,
            404,
        )
