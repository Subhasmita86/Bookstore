from django.db import models


class Article(models.Model):
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=255)
    excerpt = models.TextField(blank=True)
    category = models.CharField(max_length=100, blank=True)
    author_name = models.CharField(max_length=150, blank=True)
    read_time_min = models.PositiveSmallIntegerField(default=1)
    body_html = models.TextField(blank=True)
    books = models.ManyToManyField("catalog.Book", blank=True, related_name="articles")
    published_at = models.DateField(null=True, blank=True)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["-published_at", "title"]
        indexes = [
            models.Index(
                fields=["is_published", "-published_at"],
                name="article_published_date_idx",
            ),
        ]

    def __str__(self):
        return self.title


class FAQ(models.Model):
    category = models.CharField(max_length=100)
    question = models.CharField(max_length=255)
    answer = models.TextField()
    position = models.PositiveSmallIntegerField(default=0)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["position", "question"]
        verbose_name = "FAQ"
        verbose_name_plural = "FAQs"
        indexes = [
            models.Index(
                fields=["is_published", "position"],
                name="faq_published_position_idx",
            ),
        ]

    def __str__(self):
        return self.question


class StoreSettings(models.Model):
    name = models.CharField(max_length=120, default="Book Heaven")
    description = models.TextField(blank=True)
    currency = models.CharField(max_length=3, default="INR")
    free_shipping_threshold = models.PositiveIntegerField(default=499)
    shipping_fee = models.PositiveIntegerField(default=0)
    contact_email = models.EmailField(blank=True)
    phone = models.CharField(max_length=40, blank=True)
    address = models.TextField(blank=True)
    social_links = models.JSONField(default=list, blank=True)

    def __str__(self):
        return self.name


class ContactMessage(models.Model):
    name = models.CharField(max_length=150)
    email = models.EmailField()
    topic = models.CharField(max_length=100, blank=True)
    message = models.TextField(max_length=5000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["-created_at"], name="contact_message_recent_idx"),
        ]


class NewsletterSubscription(models.Model):
    email = models.EmailField(unique=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.email
