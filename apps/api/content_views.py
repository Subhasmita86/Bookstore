from django.utils.decorators import method_decorator
from django.shortcuts import get_object_or_404
from django.views.decorators.csrf import csrf_protect
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.api.pagination import StorefrontPagination
from apps.api.serializers import (
    ArticleCardSerializer,
    ArticleDetailSerializer,
    ContactMessageSerializer,
    FAQSerializer,
    NewsletterSerializer,
    StoreSettingsSerializer,
)
from apps.content.models import Article, FAQ, NewsletterSubscription, StoreSettings


class ArticleViewSet(generics.ListAPIView):
    serializer_class = ArticleCardSerializer
    pagination_class = StorefrontPagination
    permission_classes = [permissions.AllowAny]
    search_fields = ("title", "excerpt", "category")
    ordering_fields = ("published_at", "title")
    ordering = ("-published_at",)

    def get_queryset(self):
        queryset = Article.objects.filter(is_published=True).prefetch_related("books__authors")
        category = self.request.query_params.get("category")
        if category:
            queryset = queryset.filter(category__iexact=category)
        return queryset


class ArticleDetailView(generics.RetrieveAPIView):
    serializer_class = ArticleDetailSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"
    queryset = Article.objects.filter(is_published=True).prefetch_related(
        "books__authors", "books__genre"
    )


class FAQListView(generics.ListAPIView):
    serializer_class = FAQSerializer
    pagination_class = StorefrontPagination
    permission_classes = [permissions.AllowAny]
    search_fields = ("question", "answer")
    ordering = ("position",)
    queryset = FAQ.objects.filter(is_published=True)

    def get_queryset(self):
        queryset = super().get_queryset()
        category = self.request.query_params.get("category")
        if category:
            queryset = queryset.filter(category__iexact=category)
        return queryset


class StoreSettingsView(generics.RetrieveAPIView):
    serializer_class = StoreSettingsSerializer
    permission_classes = [permissions.AllowAny]
    queryset = StoreSettings.objects.all()

    def get_object(self):
        return get_object_or_404(self.get_queryset().order_by("pk"))


@method_decorator(csrf_protect, name="dispatch")
class ContactMessageCreateView(generics.CreateAPIView):
    serializer_class = ContactMessageSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []


@method_decorator(csrf_protect, name="dispatch")
class NewsletterCreateView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = NewsletterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].strip().lower()
        subscription, created = NewsletterSubscription.objects.get_or_create(
            email=email,
            defaults={"is_active": True},
        )
        if not created and not subscription.is_active:
            subscription.is_active = True
            subscription.save(update_fields=("is_active",))
        return Response(
            {"detail": "You are subscribed to Book Heaven updates."},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
