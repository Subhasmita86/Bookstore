from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.validators import RegexValidator
from rest_framework import serializers

from apps.catalog.models import Author, Book, Collection, Genre, Review, Theme
from apps.commerce.models import CartItem, Order, OrderItem, WishlistItem
from apps.content.models import Article, ContactMessage, FAQ, StoreSettings

User = get_user_model()


class GenreSerializer(serializers.ModelSerializer):
    parent = serializers.SlugRelatedField(read_only=True, slug_field="slug")

    class Meta:
        model = Genre
        fields = ("id", "slug", "name", "kind", "parent", "description", "icon", "color")


class ThemeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Theme
        fields = ("id", "slug", "name", "kind", "description")


class BookCardSerializer(serializers.ModelSerializer):
    authors = serializers.StringRelatedField(many=True)
    genre = serializers.SlugRelatedField(read_only=True, slug_field="name")
    in_stock = serializers.SerializerMethodField()

    class Meta:
        model = Book
        fields = (
            "id",
            "slug",
            "title",
            "description",
            "price",
            "compare_at_price",
            "cover_image",
            "authors",
            "genre",
            "tags",
            "stock",
            "in_stock",
            "is_featured",
        )

    def get_in_stock(self, obj):
        return obj.stock is None or obj.stock > 0


class BookDetailSerializer(BookCardSerializer):
    themes = ThemeSerializer(many=True, read_only=True)
    average_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()

    class Meta(BookCardSerializer.Meta):
        fields = BookCardSerializer.Meta.fields + ("themes", "average_rating", "review_count")

    def get_average_rating(self, obj):
        value = getattr(obj, "average_rating", None)
        return round(value, 1) if value is not None else None

    def get_review_count(self, obj):
        return getattr(obj, "approved_review_count", 0)


class AuthorCardSerializer(serializers.ModelSerializer):
    genres = serializers.StringRelatedField(many=True)

    class Meta:
        model = Author
        fields = ("id", "slug", "name", "bio", "nationality", "photo", "genres")


class AuthorDetailSerializer(AuthorCardSerializer):
    books = BookCardSerializer(many=True, read_only=True)

    class Meta(AuthorCardSerializer.Meta):
        fields = AuthorCardSerializer.Meta.fields + ("books",)


class CollectionCardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Collection
        fields = ("id", "slug", "title", "description")


class CollectionDetailSerializer(CollectionCardSerializer):
    books = BookCardSerializer(many=True, read_only=True)

    class Meta(CollectionCardSerializer.Meta):
        fields = CollectionCardSerializer.Meta.fields + ("books",)


class ReviewReadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ("id", "book", "user_name", "rating", "title", "body", "created_at")


class ReviewCreateSerializer(serializers.ModelSerializer):
    book_id = serializers.PrimaryKeyRelatedField(
        queryset=Book.objects.filter(is_active=True), source="book"
    )

    class Meta:
        model = Review
        fields = ("book_id", "user_name", "rating", "title", "body")

    def create(self, validated_data):
        request = self.context["request"]
        if request.user.is_authenticated:
            validated_data["user"] = request.user
            validated_data["user_name"] = request.user.name
        return Review.objects.create(**validated_data)


class ArticleCardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Article
        fields = ("id", "slug", "title", "excerpt", "category", "author_name", "read_time_min", "published_at")


class ArticleDetailSerializer(ArticleCardSerializer):
    books = BookCardSerializer(many=True, read_only=True)

    class Meta(ArticleCardSerializer.Meta):
        fields = ArticleCardSerializer.Meta.fields + ("body_html", "books")


class FAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = ("id", "category", "question", "answer")


class StoreSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSettings
        fields = (
            "name",
            "description",
            "currency",
            "free_shipping_threshold",
            "shipping_fee",
            "contact_email",
            "phone",
            "address",
            "social_links",
        )


class UserSerializer(serializers.ModelSerializer):
    avatar = serializers.ImageField(required=False, allow_null=True)
    remove_avatar = serializers.BooleanField(write_only=True, required=False)

    class Meta:
        model = User
        fields = ("id", "email", "name", "phone", "avatar", "remove_avatar", "date_joined")
        read_only_fields = ("id", "email", "date_joined")

    def validate_avatar(self, image):
        if image and image.size > 2 * 1024 * 1024:
            raise serializers.ValidationError("Choose an image smaller than 2 MB.")
        return image

    def update(self, instance, validated_data):
        remove_avatar = validated_data.pop("remove_avatar", False)
        if remove_avatar and "avatar" not in validated_data and instance.avatar:
            instance.avatar.delete(save=False)
            instance.avatar = ""
        return super().update(instance, validated_data)


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_password(self, value):
        validate_password(value)
        return value


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_password(self, value):
        validate_password(value)
        return value


class CartItemWriteSerializer(serializers.Serializer):
    book_id = serializers.PrimaryKeyRelatedField(
        queryset=Book.objects.filter(is_active=True), source="book"
    )
    quantity = serializers.IntegerField(min_value=1, max_value=20)

    def validate(self, attrs):
        book = attrs["book"]
        if book.stock is not None and book.stock < attrs["quantity"]:
            raise serializers.ValidationError({"quantity": "The requested quantity is not available."})
        return attrs


class CartItemReadSerializer(serializers.ModelSerializer):
    book = BookCardSerializer(read_only=True)
    line_total = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ("book", "quantity", "line_total")

    def get_line_total(self, obj):
        return obj.quantity * obj.book.price


class WishlistItemSerializer(serializers.ModelSerializer):
    book = BookCardSerializer(read_only=True)

    class Meta:
        model = WishlistItem
        fields = ("book", "created_at")


class CouponValidateSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=40)


class AddressSnapshotSerializer(serializers.Serializer):
    recipient_name = serializers.CharField(max_length=150)
    line1 = serializers.CharField(max_length=255)
    line2 = serializers.CharField(max_length=255, required=False, allow_blank=True)
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100, required=False, allow_blank=True)
    postal_code = serializers.CharField(
        max_length=6,
        validators=[RegexValidator(r"^[1-9][0-9]{5}$", "Enter a valid six-digit PIN code.")],
    )


class OrderCreateSerializer(serializers.Serializer):
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=30)
    address = AddressSnapshotSerializer()
    payment_method = serializers.ChoiceField(choices=Order.PaymentMethod.choices)
    coupon = serializers.CharField(max_length=40, required=False, allow_blank=True)
    items = CartItemWriteSerializer(many=True, required=False)


class OrderItemSerializer(serializers.ModelSerializer):
    line_total = serializers.IntegerField(read_only=True)

    class Meta:
        model = OrderItem
        fields = ("book_slug", "title", "cover_image", "quantity", "unit_price", "line_total")


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = (
            "order_number",
            "email",
            "address",
            "status",
            "payment_method",
            "payment_status",
            "coupon_code",
            "subtotal",
            "discount",
            "shipping",
            "tax",
            "total",
            "items",
            "created_at",
        )


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ("name", "email", "topic", "message")


class NewsletterSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return value.strip().lower()
