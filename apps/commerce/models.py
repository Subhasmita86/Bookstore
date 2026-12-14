from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone


class Cart(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="carts",
    )
    session_key = models.CharField(max_length=40, null=True, blank=True, unique=True)
    coupon = models.ForeignKey(
        "commerce.Coupon", null=True, blank=True, on_delete=models.SET_NULL, related_name="carts"
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user"],
                condition=Q(user__isnull=False),
                name="unique_user_cart",
            ),
            models.CheckConstraint(
                condition=(
                    Q(user__isnull=False, session_key__isnull=True)
                    | Q(user__isnull=True, session_key__isnull=False)
                    & ~Q(session_key="")
                ),
                name="cart_exactly_one_owner",
            ),
        ]

    def __str__(self):
        return f"Cart {self.pk}"


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    book = models.ForeignKey("catalog.Book", on_delete=models.CASCADE)
    quantity = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(20)]
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["cart", "book"], name="unique_cart_book"),
            models.CheckConstraint(
                condition=Q(quantity__gte=1, quantity__lte=20),
                name="cart_item_quantity_range",
            ),
        ]


class WishlistItem(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="wishlist_items",
    )
    session_key = models.CharField(max_length=40, null=True, blank=True)
    book = models.ForeignKey("catalog.Book", on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "book"],
                condition=Q(user__isnull=False),
                name="unique_user_wishlist_book",
            ),
            models.UniqueConstraint(
                fields=["session_key", "book"],
                condition=Q(user__isnull=True),
                name="unique_session_wishlist_book",
            ),
            models.CheckConstraint(
                condition=(
                    Q(user__isnull=False, session_key__isnull=True)
                    | Q(user__isnull=True, session_key__isnull=False)
                    & ~Q(session_key="")
                ),
                name="wishlist_exactly_one_owner",
            ),
        ]


class Coupon(models.Model):
    class DiscountType(models.TextChoices):
        PERCENT = "percent", "Percent"
        FIXED = "fixed", "Fixed amount"

    code = models.CharField(max_length=40, primary_key=True)
    discount_type = models.CharField(max_length=10, choices=DiscountType.choices)
    value = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    minimum_order = models.PositiveIntegerField(default=0)
    maximum_discount = models.PositiveIntegerField(null=True, blank=True)
    max_uses = models.PositiveIntegerField(null=True, blank=True)
    uses = models.PositiveIntegerField(default=0)
    description = models.CharField(max_length=255, blank=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["code"]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(discount_type="percent", value__gte=1, value__lte=100)
                    | Q(discount_type="fixed", value__gte=1)
                ),
                name="coupon_discount_type_value_valid",
            ),
            models.CheckConstraint(
                condition=Q(starts_at__isnull=True)
                | Q(ends_at__isnull=True)
                | Q(starts_at__lte=models.F("ends_at")),
                name="coupon_date_window_valid",
            ),
        ]

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def discount_for(self, subtotal):
        if not self.is_active:
            return 0
        now = timezone.now()
        if self.starts_at and now < self.starts_at:
            return 0
        if self.ends_at and now > self.ends_at:
            return 0
        if self.max_uses is not None and self.uses >= self.max_uses:
            return 0
        if subtotal < self.minimum_order:
            return 0
        discount = (
            subtotal * self.value // 100
            if self.discount_type == self.DiscountType.PERCENT
            else self.value
        )
        if self.maximum_discount is not None:
            discount = min(discount, self.maximum_discount)
        return min(subtotal, discount)

    def __str__(self):
        return self.code


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        SHIPPED = "shipped", "Shipped"
        DELIVERED = "delivered", "Delivered"
        CANCELLED = "cancelled", "Cancelled"

    class PaymentMethod(models.TextChoices):
        COD = "cod", "Cash on delivery"
        UPI = "upi", "UPI (not processed)"
        CARD = "card", "Card (not processed)"

    class PaymentStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        COD_DUE = "cod_due", "Cash due on delivery"

    order_number = models.CharField(max_length=24, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="orders",
    )
    email = models.EmailField()
    phone = models.CharField(max_length=30)
    address = models.JSONField()
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING)
    payment_method = models.CharField(max_length=8, choices=PaymentMethod.choices)
    payment_status = models.CharField(
        max_length=12, choices=PaymentStatus.choices, default=PaymentStatus.PENDING
    )
    coupon_code = models.CharField(max_length=40, blank=True)
    subtotal = models.PositiveIntegerField()
    discount = models.PositiveIntegerField(default=0)
    shipping = models.PositiveIntegerField(default=0)
    tax = models.PositiveIntegerField(default=0)
    total = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "-created_at"], name="order_user_recent_idx"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(status__in=("pending", "confirmed", "shipped", "delivered", "cancelled")),
                name="order_status_valid",
            ),
            models.CheckConstraint(
                condition=models.Q(payment_method__in=("cod", "upi", "card")),
                name="order_payment_method_valid",
            ),
            models.CheckConstraint(
                condition=models.Q(payment_status__in=("pending", "cod_due")),
                name="order_payment_status_valid",
            ),
            models.CheckConstraint(
                condition=models.Q(discount__lte=models.F("subtotal")),
                name="order_discount_lte_subtotal",
            ),
            models.CheckConstraint(
                condition=models.Q(
                    total=models.F("subtotal") - models.F("discount")
                    + models.F("shipping") + models.F("tax")
                ),
                name="order_total_matches_components",
            ),
        ]

    def __str__(self):
        return self.order_number


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    book = models.ForeignKey(
        "catalog.Book", null=True, blank=True, on_delete=models.SET_NULL, related_name="order_items"
    )
    book_slug = models.SlugField(max_length=255)
    title = models.CharField(max_length=255)
    cover_image = models.CharField(max_length=500, blank=True)
    quantity = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(20)]
    )
    unit_price = models.PositiveIntegerField()

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(quantity__gte=1, quantity__lte=20),
                name="order_item_quantity_range",
            ),
            models.CheckConstraint(
                condition=models.Q(unit_price__gte=1),
                name="order_item_unit_price_positive",
            ),
        ]

    @property
    def line_total(self):
        return self.quantity * self.unit_price


class OrderEvent(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="events")
    status = models.CharField(max_length=120)
    note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        indexes = [
            models.Index(fields=["order", "created_at"], name="order_event_timeline_idx"),
        ]
