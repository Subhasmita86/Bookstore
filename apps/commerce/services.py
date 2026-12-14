from django.db import transaction

from apps.catalog.models import Book
from apps.commerce.models import Cart, CartItem, WishlistItem
from apps.content.models import StoreSettings


def request_owner(request):
    if request.user.is_authenticated:
        return {"user": request.user, "session_key": None}
    if request.session.session_key is None:
        request.session.create()
    return {"user": None, "session_key": request.session.session_key}


def get_cart(request):
    owner = request_owner(request)
    if owner["user"] is not None:
        cart, _ = Cart.objects.get_or_create(user=owner["user"])
        return cart
    cart, _ = Cart.objects.get_or_create(session_key=owner["session_key"])
    return cart


def get_wishlist_items(request):
    owner = request_owner(request)
    return WishlistItem.objects.filter(**owner).select_related("book").prefetch_related(
        "book__authors", "book__genre"
    )


def cart_totals(cart):
    items = list(
        cart.items.select_related("book").prefetch_related("book__authors", "book__genre")
    )
    subtotal = sum(item.quantity * item.book.price for item in items)
    discount = cart.coupon.discount_for(subtotal) if cart.coupon_id else 0
    settings = StoreSettings.objects.first()
    threshold = settings.free_shipping_threshold if settings else 499
    shipping_fee = settings.shipping_fee if settings else 0
    shipping = 0 if subtotal - discount >= threshold else shipping_fee
    return {
        "subtotal": subtotal,
        "discount": discount,
        "shipping": shipping,
        "tax": 0,
        "total": subtotal - discount + shipping,
        "item_count": sum(item.quantity for item in items),
    }


@transaction.atomic
def merge_guest_data(user, session_key):
    if not session_key:
        return
    guest_cart = Cart.objects.filter(session_key=session_key).first()
    if guest_cart:
        user_cart, _ = Cart.objects.get_or_create(user=user)
        for item in guest_cart.items.select_related("book"):
            existing = CartItem.objects.filter(cart=user_cart, book=item.book).first()
            quantity = min(20, item.quantity + (existing.quantity if existing else 0))
            if item.book.stock is not None:
                quantity = min(quantity, item.book.stock)
            if quantity:
                CartItem.objects.update_or_create(
                    cart=user_cart,
                    book=item.book,
                    defaults={"quantity": quantity},
                )
        guest_cart.delete()

    guest_items = list(WishlistItem.objects.filter(session_key=session_key))
    for item in guest_items:
        WishlistItem.objects.get_or_create(user=user, book=item.book)
    WishlistItem.objects.filter(session_key=session_key).delete()
