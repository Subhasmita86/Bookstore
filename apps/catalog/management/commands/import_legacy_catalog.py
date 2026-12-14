import json
from datetime import date, datetime, time
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.catalog.models import Author, Book, Collection, CollectionBook, Genre, Review, Theme
from apps.commerce.models import Coupon
from apps.content.models import Article, FAQ, StoreSettings


class Command(BaseCommand):
    help = "Idempotently import the preserved legacy storefront JSON data."

    def add_arguments(self, parser):
        parser.add_argument(
            "--source",
            default=str(settings.BASE_DIR / "legacy" / "prior-build" / "data"),
            help="Directory containing the legacy JSON data files.",
        )

    def handle(self, *args, **options):
        self.source = Path(options["source"])
        if not self.source.is_dir():
            raise CommandError(f"Data directory does not exist: {self.source}")
        with transaction.atomic():
            self.import_genres()
            self.import_themes()
            self.import_authors()
            self.import_books()
            self.import_collections()
            self.import_reviews()
            self.import_articles()
            self.import_faqs()
            self.import_coupons()
            self.import_settings()
        self.stdout.write(self.style.SUCCESS("Legacy catalog import completed."))

    def records(self, name):
        path = self.source / f"{name}.json"
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            raise CommandError(f"Could not read {path}: {exc}") from exc
        if not isinstance(data, list):
            raise CommandError(f"Expected a list in {path}.")
        return data

    def record(self, name):
        path = self.source / f"{name}.json"
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            raise CommandError(f"Could not read {path}: {exc}") from exc
        if not isinstance(data, dict):
            raise CommandError(f"Expected an object in {path}.")
        return data

    @staticmethod
    def relation_ids(model, ids, label):
        unique_ids = list(dict.fromkeys(ids))
        if len(unique_ids) != len(ids):
            raise CommandError(f"Duplicate {label} IDs: {ids}")
        rows = {row.pk: row for row in model.objects.filter(pk__in=unique_ids)}
        missing_ids = set(unique_ids) - rows.keys()
        if missing_ids:
            raise CommandError(
                f"Unknown {label} IDs: {sorted(missing_ids, key=str)}"
            )
        return [rows[pk] for pk in ids]

    def import_genres(self):
        records = self.records("genres")
        for item in records:
            Genre.objects.update_or_create(
                pk=item["id"],
                defaults={
                    "slug": item["slug"],
                    "name": item["name"],
                    "kind": item.get("kind", "genre"),
                    "parent": None,
                    "description": item.get("description", ""),
                    "icon": item.get("icon", ""),
                    "color": item.get("color", ""),
                },
            )
        for item in records:
            parent_id = item.get("parent_id")
            parent = Genre.objects.filter(pk=parent_id).first() if parent_id else None
            if parent_id and parent is None:
                raise CommandError(f"Genre {item['id']} references an unknown parent.")
            Genre.objects.filter(pk=item["id"]).update(parent=parent)
        self.stdout.write(f"Imported {len(records)} genres.")

    def import_themes(self):
        records = self.records("themes")
        for item in records:
            Theme.objects.update_or_create(
                pk=item["id"],
                defaults={
                    "slug": item["slug"],
                    "name": item["name"],
                    "kind": item.get("kind", "theme"),
                    "description": item.get("description", ""),
                },
            )
        self.stdout.write(f"Imported {len(records)} themes.")

    def import_authors(self):
        records = self.records("authors")
        for item in records:
            Author.objects.update_or_create(
                pk=item["id"],
                defaults={
                    "slug": item["slug"],
                    "name": item["name"],
                    "bio": item.get("bio", ""),
                    "nationality": item.get("nationality", ""),
                    "photo": item.get("photo") or "",
                },
            )
        for item in records:
            Author.objects.get(pk=item["id"]).genres.set(
                self.relation_ids(Genre, item.get("genre_ids", []), "genre")
            )
        self.stdout.write(f"Imported {len(records)} authors.")

    def cover_url(self, source_path):
        if not source_path:
            return ""
        filename = Path(source_path).name
        if not filename or filename in {".", ".."}:
            raise CommandError(f"Invalid cover image path in legacy data: {source_path!r}")
        current_cover = settings.BASE_DIR / "assets" / "images" / "books" / filename
        if not current_cover.is_file():
            raise CommandError(
                f"Book cover referenced by legacy data does not exist: {current_cover}"
            )
        return f"/assets/images/books/{filename}"

    def import_books(self):
        records = self.records("books")
        for item in records:
            genre = Genre.objects.filter(pk=item.get("genre_id")).first()
            if item.get("genre_id") and genre is None:
                raise CommandError(f"Book {item['id']} references an unknown genre.")
            book, _ = Book.objects.update_or_create(
                pk=item["id"],
                defaults={
                    "slug": item["slug"],
                    "title": item["title"],
                    "description": item.get("description", ""),
                    "price": item["price"],
                    "cover_image": self.cover_url(item.get("cover_image")),
                    "genre": genre,
                    "tags": item.get("tags", []),
                    "is_featured": item.get("is_featured", False),
                    "is_active": True,
                },
            )
            book.authors.set(self.relation_ids(Author, item.get("author_ids", []), "author"))
        self.stdout.write(f"Imported {len(records)} books.")

    def import_collections(self):
        records = self.records("collections")
        for item in records:
            collection, _ = Collection.objects.update_or_create(
                pk=item["id"],
                defaults={
                    "slug": item["slug"],
                    "title": item["title"],
                    "description": item.get("description", ""),
                    "is_active": True,
                },
            )
            books = self.relation_ids(Book, item.get("book_ids", []), "book")
            CollectionBook.objects.filter(collection=collection).delete()
            CollectionBook.objects.bulk_create(
                [
                    CollectionBook(collection=collection, book=book, position=position)
                    for position, book in enumerate(books)
                ]
            )
        self.stdout.write(f"Imported {len(records)} collections.")

    def import_reviews(self):
        records = self.records("reviews")
        for item in records:
            book = Book.objects.filter(pk=item["book_id"]).first()
            if book is None:
                raise CommandError(f"Review {item['id']} references an unknown book.")
            Review.objects.update_or_create(
                pk=item["id"],
                defaults={
                    "book": book,
                    "user_name": item["user_name"],
                    "rating": item["rating"],
                    "title": item.get("title", ""),
                    "body": item["body"],
                    "status": Review.Status.APPROVED,
                },
            )
            Review.objects.filter(pk=item["id"]).update(
                created_at=self.parse_datetime(item.get("created_at"))
            )
        self.stdout.write(f"Imported {len(records)} approved sample reviews.")

    def import_articles(self):
        records = self.records("articles")
        for item in records:
            article, _ = Article.objects.update_or_create(
                pk=item["id"],
                defaults={
                    "slug": item["slug"],
                    "title": item["title"],
                    "excerpt": item.get("excerpt", ""),
                    "category": item.get("category", ""),
                    "author_name": item.get("author_name", ""),
                    "read_time_min": item.get("read_time_min", 1),
                    "body_html": item.get("body_html", ""),
                    "published_at": self.parse_date(item.get("published_at")),
                    "is_published": True,
                },
            )
            article.books.set(self.relation_ids(Book, item.get("book_ids", []), "book"))
        self.stdout.write(f"Imported {len(records)} articles.")

    def import_faqs(self):
        records = self.records("faqs")
        for position, item in enumerate(records):
            FAQ.objects.update_or_create(
                pk=item["id"],
                defaults={
                    "category": item["category"],
                    "question": item["question"],
                    "answer": item["answer"],
                    "position": position,
                    "is_published": True,
                },
            )
        self.stdout.write(f"Imported {len(records)} FAQs.")

    def import_coupons(self):
        records = self.records("coupons")
        for item in records:
            source_type = item["type"].strip().lower()
            discount_type = {
                "flat": Coupon.DiscountType.FIXED,
                "fixed": Coupon.DiscountType.FIXED,
                "percent": Coupon.DiscountType.PERCENT,
            }.get(source_type)
            if discount_type is None:
                raise CommandError(
                    f"Coupon {item['code']} has an unsupported discount type: {item['type']!r}"
                )
            Coupon.objects.update_or_create(
                code=item["code"].strip().upper(),
                defaults={
                    "discount_type": discount_type,
                    "value": item["value"],
                    "minimum_order": item.get("min_order", 0),
                    "description": item.get("description", ""),
                    "is_active": True,
                },
            )
        self.stdout.write(f"Imported {len(records)} sample coupons.")

    def import_settings(self):
        item = self.record("site")
        StoreSettings.objects.update_or_create(
            pk=1,
            defaults={
                "name": item["name"],
                "description": item.get("description", ""),
                "currency": item.get("currency", "INR"),
                "free_shipping_threshold": item.get("free_shipping_threshold", 499),
                "contact_email": item.get("contact_email", ""),
                "phone": item.get("phone") or "",
                "address": item.get("address") or "",
                "social_links": item.get("social_links", []),
            },
        )
        self.stdout.write("Imported store settings.")

    @staticmethod
    def parse_date(value):
        return date.fromisoformat(value) if value else None

    @staticmethod
    def parse_datetime(value):
        if not value:
            return timezone.now()
        if "T" in value:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
            return timezone.make_aware(parsed) if timezone.is_naive(parsed) else parsed
        parsed_date = date.fromisoformat(value)
        parsed = datetime.combine(parsed_date, time.min)
        return timezone.make_aware(parsed)
