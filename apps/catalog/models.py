from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Genre(models.Model):
    class Kind(models.TextChoices):
        GENRE = "genre", "Genre"
        REAL_WORLD = "real_world", "Real-world"

    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=120)
    kind = models.CharField(max_length=20, choices=Kind.choices, default=Kind.GENRE)
    parent = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.SET_NULL, related_name="children"
    )
    description = models.TextField(blank=True)
    icon = models.CharField(max_length=60, blank=True)
    color = models.CharField(max_length=20, blank=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(kind__in=("genre", "real_world")),
                name="genre_kind_valid",
            ),
        ]

    def __str__(self):
        return self.name


class Theme(models.Model):
    class Kind(models.TextChoices):
        THEME = "theme", "Theme"
        NICHE = "niche", "Niche"

    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=120)
    kind = models.CharField(max_length=20, choices=Kind.choices, default=Kind.THEME)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(kind__in=("theme", "niche")),
                name="theme_kind_valid",
            ),
        ]

    def __str__(self):
        return self.name


class Author(models.Model):
    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=150)
    bio = models.TextField(blank=True)
    nationality = models.CharField(max_length=100, blank=True)
    photo = models.URLField(blank=True)
    genres = models.ManyToManyField(Genre, blank=True, related_name="authors")

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Book(models.Model):
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    price = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    compare_at_price = models.PositiveIntegerField(null=True, blank=True)
    cover_image = models.CharField(max_length=500, blank=True)
    authors = models.ManyToManyField(Author, blank=True, related_name="books")
    genre = models.ForeignKey(
        Genre, null=True, blank=True, on_delete=models.SET_NULL, related_name="books"
    )
    themes = models.ManyToManyField(Theme, blank=True, related_name="books")
    tags = models.JSONField(default=list, blank=True)
    stock = models.PositiveIntegerField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["title"]
        indexes = [
            models.Index(
                fields=["is_active", "is_featured"],
                name="book_active_featured_idx",
            ),
            models.Index(
                fields=["is_active", "-created_at"],
                name="book_active_recent_idx",
            ),
        ]
        constraints = [
            models.CheckConstraint(condition=models.Q(price__gte=1), name="book_price_positive"),
        ]

    def __str__(self):
        return self.title


class Collection(models.Model):
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=180)
    description = models.TextField(blank=True)
    books = models.ManyToManyField(Book, through="CollectionBook", related_name="collections")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["title"]

    def __str__(self):
        return self.title


class CollectionBook(models.Model):
    collection = models.ForeignKey(Collection, on_delete=models.CASCADE)
    book = models.ForeignKey(Book, on_delete=models.CASCADE)
    position = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["position"]
        indexes = [
            models.Index(
                fields=["collection", "position"],
                name="collection_book_order_idx",
            ),
        ]
        constraints = [
            models.UniqueConstraint(fields=["collection", "book"], name="unique_collection_book"),
        ]


class Review(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    book = models.ForeignKey(Book, on_delete=models.CASCADE, related_name="reviews")
    user = models.ForeignKey(
        "accounts.User", null=True, blank=True, on_delete=models.SET_NULL, related_name="reviews"
    )
    user_name = models.CharField(max_length=100)
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    title = models.CharField(max_length=180, blank=True)
    body = models.TextField(max_length=3000)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["book", "status", "-created_at"],
                name="review_book_status_created_idx",
            ),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(rating__gte=1, rating__lte=5),
                name="review_rating_range",
            ),
            models.CheckConstraint(
                condition=models.Q(status__in=("pending", "approved", "rejected")),
                name="review_status_valid",
            ),
        ]

    def __str__(self):
        return f"{self.rating}/5 - {self.book.title}"
