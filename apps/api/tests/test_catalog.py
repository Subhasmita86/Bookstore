import json
from pathlib import Path

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import IntegrityError, transaction
from django.test import TestCase
from django.urls import reverse

from apps.catalog.management.commands.import_legacy_catalog import Command
from apps.catalog.models import Author, Book, Collection, Genre, Review
from apps.commerce.models import Coupon
from apps.content.models import Article


class CatalogApiTests(TestCase):
    def setUp(self):
        self.genre = Genre.objects.create(
            slug="self-help",
            name="Self-help",
            kind=Genre.Kind.GENRE,
        )
        self.author = Author.objects.create(slug="james-clear", name="James Clear")
        self.author.genres.add(self.genre)
        self.book = Book.objects.create(
            slug="atomic-habits",
            title="Atomic Habits",
            price=399,
            genre=self.genre,
            description="A book about routines.",
            stock=None,
        )
        self.book.authors.add(self.author)
        Review.objects.create(
            book=self.book,
            user_name="Reader",
            rating=5,
            body="A useful book.",
            status=Review.Status.APPROVED,
        )

    def test_book_list_filters_and_uses_legacy_pagination_shape(self):
        response = self.client.get(
            reverse("book-list"),
            {"q": "James", "genre": "self-help", "min_price": 300, "page_size": 5},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["slug"], "atomic-habits")
        self.assertIn("next", response.data)
        self.assertTrue(response.data["results"][0]["in_stock"])

    def test_book_list_can_filter_by_collection_and_featured_status(self):
        collection = Collection.objects.create(slug="reading-list", title="Reading list")
        collection.books.add(self.book)
        self.book.is_featured = True
        self.book.save(update_fields=("is_featured",))

        response = self.client.get(
            reverse("book-list"),
            {"collection": collection.slug, "is_featured": "true"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["slug"], self.book.slug)

    def test_book_detail_includes_review_summary_and_authors(self):
        response = self.client.get(reverse("book-detail", kwargs={"slug": self.book.slug}))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["authors"], ["James Clear"])
        self.assertEqual(response.data["average_rating"], 5.0)
        self.assertEqual(response.data["review_count"], 1)

    def test_import_command_is_repeatable_and_resolves_current_cover_paths(self):
        call_command("import_legacy_catalog", verbosity=0)
        call_command("import_legacy_catalog", verbosity=0)

        source = settings.BASE_DIR / "legacy" / "prior-build" / "data"
        source_books = json.loads((source / "books.json").read_text(encoding="utf-8"))
        self.assertEqual(Book.objects.count(), len(source_books))
        self.assertEqual(Author.objects.count(), 53)
        self.assertEqual(Review.objects.filter(status=Review.Status.APPROVED).count(), 20)
        self.assertEqual(Coupon.objects.count(), 6)

        cover_root = settings.BASE_DIR / "assets" / "images" / "books"
        for item in source_books:
            with self.subTest(book=item["slug"]):
                book = Book.objects.get(pk=item["id"])
                self.assertEqual(book.title, item["title"])
                self.assertEqual(book.price, item["price"])
                self.assertEqual(book.genre_id, item.get("genre_id"))
                self.assertEqual(
                    list(book.authors.order_by("pk").values_list("pk", flat=True)),
                    sorted(item.get("author_ids", [])),
                )
                expected_cover = ""
                if item.get("cover_image"):
                    filename = Path(item["cover_image"]).name
                    self.assertTrue((cover_root / filename).is_file())
                    expected_cover = f"/assets/images/books/{filename}"
                self.assertEqual(book.cover_image, expected_cover)

        for item in json.loads((source / "coupons.json").read_text(encoding="utf-8")):
            coupon = Coupon.objects.get(pk=item["code"].upper())
            expected_type = (
                Coupon.DiscountType.FIXED if item["type"] == "flat" else item["type"]
            )
            self.assertEqual(coupon.discount_type, expected_type)

        for item in json.loads((source / "authors.json").read_text(encoding="utf-8")):
            with self.subTest(author=item["slug"]):
                author = Author.objects.get(pk=item["id"])
                self.assertEqual(
                    list(author.genres.order_by("pk").values_list("pk", flat=True)),
                    sorted(item.get("genre_ids", [])),
                )

        for item in json.loads((source / "collections.json").read_text(encoding="utf-8")):
            with self.subTest(collection=item["slug"]):
                collection = Collection.objects.get(pk=item["id"])
                self.assertEqual(
                    list(
                        collection.collectionbook_set.order_by("position")
                        .values_list("book_id", flat=True)
                    ),
                    item.get("book_ids", []),
                )

        for item in json.loads((source / "articles.json").read_text(encoding="utf-8")):
            with self.subTest(article=item["slug"]):
                article = Article.objects.get(pk=item["id"])
                self.assertEqual(
                    list(article.books.order_by("pk").values_list("pk", flat=True)),
                    sorted(item.get("book_ids", [])),
                )

    def test_importer_fails_instead_of_dropping_a_missing_referenced_cover(self):
        with self.assertRaises(CommandError):
            Command().cover_url("assets/images/books/missing-cover.jpg")

    def test_database_constraints_reject_invalid_review_rating_and_book_price(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Review.objects.create(
                    book=self.book,
                    user_name="Reader",
                    rating=6,
                    body="Outside the permitted rating range.",
                )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Book.objects.create(slug="free-book", title="Free Book", price=0)
