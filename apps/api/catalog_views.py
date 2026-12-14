from django.db.models import Avg, Count, Prefetch, Q
from django_filters import rest_framework as filters
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework import generics, viewsets
from rest_framework.permissions import AllowAny

from apps.catalog.models import Author, Book, Collection, Genre, Review, Theme
from apps.api.pagination import StorefrontPagination
from apps.api.serializers import (
    AuthorCardSerializer,
    AuthorDetailSerializer,
    BookCardSerializer,
    BookDetailSerializer,
    CollectionCardSerializer,
    CollectionDetailSerializer,
    GenreSerializer,
    ReviewCreateSerializer,
    ReviewReadSerializer,
    ThemeSerializer,
)


class BookFilter(filters.FilterSet):
    genre = filters.CharFilter(field_name="genre__slug")
    theme = filters.CharFilter(field_name="themes__slug")
    collection = filters.CharFilter(field_name="collections__slug")
    min_price = filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = filters.NumberFilter(field_name="price", lookup_expr="lte")
    is_featured = filters.BooleanFilter(field_name="is_featured")

    class Meta:
        model = Book
        fields = ("genre", "theme", "collection", "min_price", "max_price", "is_featured")


class BookViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = "slug"
    pagination_class = StorefrontPagination
    filterset_class = BookFilter
    search_fields = ("title", "authors__name", "description")
    ordering_fields = ("price", "title", "created_at")
    ordering = ("title",)

    def get_queryset(self):
        return (
            Book.objects.filter(is_active=True)
            .select_related("genre")
            .prefetch_related("authors", "themes")
            .annotate(
                average_rating=Avg(
                    "reviews__rating", filter=Q(reviews__status=Review.Status.APPROVED)
                ),
                approved_review_count=Count(
                    "reviews",
                    filter=Q(reviews__status=Review.Status.APPROVED),
                    distinct=True,
                ),
            )
            .distinct()
        )

    def get_serializer_class(self):
        return BookDetailSerializer if self.action == "retrieve" else BookCardSerializer


class AuthorViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = "slug"
    pagination_class = StorefrontPagination
    search_fields = ("name", "bio")
    ordering_fields = ("name",)
    ordering = ("name",)

    def get_queryset(self):
        return Author.objects.prefetch_related("genres", "books__authors", "books__genre").all()

    def get_serializer_class(self):
        return AuthorDetailSerializer if self.action == "retrieve" else AuthorCardSerializer


class GenreViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = "slug"
    serializer_class = GenreSerializer
    pagination_class = StorefrontPagination
    filterset_fields = ("kind",)
    ordering_fields = ("name",)
    ordering = ("name",)

    def get_queryset(self):
        queryset = Genre.objects.select_related("parent").all()
        parent = self.request.query_params.get("parent")
        if parent:
            queryset = (
                queryset.filter(parent_id=int(parent))
                if parent.isdecimal()
                else queryset.filter(parent__slug=parent)
            )
        return queryset


class ThemeViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = "slug"
    serializer_class = ThemeSerializer
    pagination_class = StorefrontPagination
    filterset_fields = ("kind",)
    ordering_fields = ("name",)
    ordering = ("name",)
    queryset = Theme.objects.all()


class CollectionViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = "slug"
    pagination_class = StorefrontPagination
    ordering_fields = ("title",)
    ordering = ("title",)

    def get_queryset(self):
        return Collection.objects.filter(is_active=True).prefetch_related(
            Prefetch(
                "books",
                queryset=Book.objects.filter(is_active=True)
                .select_related("genre")
                .prefetch_related("authors", "themes"),
            )
        )

    def get_serializer_class(self):
        return CollectionDetailSerializer if self.action == "retrieve" else CollectionCardSerializer


@method_decorator(csrf_protect, name="dispatch")
class ReviewListCreateView(generics.ListCreateAPIView):
    pagination_class = StorefrontPagination
    permission_classes = [AllowAny]
    filterset_fields = ("rating",)
    ordering_fields = ("created_at", "rating")
    ordering = ("-created_at",)

    def get_queryset(self):
        queryset = Review.objects.filter(status=Review.Status.APPROVED).select_related("book")
        book_slug = self.request.query_params.get("book")
        if book_slug:
            queryset = queryset.filter(book__slug=book_slug)
        return queryset

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ReviewCreateSerializer
        return ReviewReadSerializer

    def perform_create(self, serializer):
        serializer.save()
