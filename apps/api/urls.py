from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.api.account_views import (
    CSRFBootstrapView,
    CurrentUserView,
    LoginView,
    LogoutView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
)
from apps.api.catalog_views import (
    AuthorViewSet,
    BookViewSet,
    CollectionViewSet,
    GenreViewSet,
    ReviewListCreateView,
    ThemeViewSet,
)
from apps.api.commerce_views import (
    CartItemCreateView,
    CartItemDetailView,
    CartView,
    CouponValidateView,
    OrderDetailView,
    OrderListCreateView,
    OrderTrackView,
    WishlistItemCreateView,
    WishlistItemDetailView,
    WishlistView,
)
from apps.api.content_views import (
    ArticleDetailView,
    ArticleViewSet,
    ContactMessageCreateView,
    FAQListView,
    NewsletterCreateView,
    StoreSettingsView,
)

router = DefaultRouter()
router.register("books", BookViewSet, basename="book")
router.register("authors", AuthorViewSet, basename="author")
router.register("genres", GenreViewSet, basename="genre")
router.register("themes", ThemeViewSet, basename="theme")
router.register("collections", CollectionViewSet, basename="collection")

urlpatterns = [
    path("", include(router.urls)),
    path("auth/csrf/", CSRFBootstrapView.as_view(), name="csrf-bootstrap"),
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", CurrentUserView.as_view(), name="auth-current-user"),
    path("auth/password-reset/", PasswordResetRequestView.as_view(), name="password-reset-request"),
    path("auth/password-reset/confirm/", PasswordResetConfirmView.as_view(), name="password-reset-confirm"),
    path("reviews/", ReviewListCreateView.as_view(), name="review-list"),
    path("cart/", CartView.as_view(), name="cart"),
    path("cart/items/", CartItemCreateView.as_view(), name="cart-item-create"),
    path("cart/items/<int:book_id>/", CartItemDetailView.as_view(), name="cart-item-detail"),
    path("wishlist/", WishlistView.as_view(), name="wishlist"),
    path("wishlist/items/", WishlistItemCreateView.as_view(), name="wishlist-item-create"),
    path("wishlist/items/<int:book_id>/", WishlistItemDetailView.as_view(), name="wishlist-item-detail"),
    path("coupons/validate/", CouponValidateView.as_view(), name="coupon-validate"),
    path("orders/track/", OrderTrackView.as_view(), name="order-track"),
    path("orders/", OrderListCreateView.as_view(), name="order-list-create"),
    path("orders/<str:order_number>/", OrderDetailView.as_view(), name="order-detail"),
    path("articles/", ArticleViewSet.as_view(), name="article-list"),
    path("articles/<slug:slug>/", ArticleDetailView.as_view(), name="article-detail"),
    path("faqs/", FAQListView.as_view(), name="faq-list"),
    path("site/", StoreSettingsView.as_view(), name="store-settings"),
    path("contact/", ContactMessageCreateView.as_view(), name="contact-create"),
    path("newsletter/", NewsletterCreateView.as_view(), name="newsletter-create"),
]
