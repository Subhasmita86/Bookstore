import secrets

from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework import generics, permissions, serializers, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.api.serializers import (
    CartItemReadSerializer,
    CartItemWriteSerializer,
    CouponValidateSerializer,
    OrderCreateSerializer,
    OrderSerializer,
    WishlistItemSerializer,
)
from apps.api.pagination import StorefrontPagination
from apps.catalog.models import Book
from apps.commerce.models import (
    CartItem,
    Coupon,
    Order,
    OrderEvent,
    OrderItem,
    WishlistItem,
)
from apps.commerce.services import cart_totals, get_cart, get_wishlist_items, request_owner
from apps.content.models import StoreSettings


class CartView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response(cart_payload(get_cart(request)))


@method_decorator(csrf_protect, name="dispatch")
class CartItemCreateView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = CartItemWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = get_cart(request)
        book = serializer.validated_data["book"]
        added_quantity = serializer.validated_data["quantity"]
        item, created = CartItem.objects.get_or_create(
            cart=cart,
            book=book,
            defaults={"quantity": added_quantity},
        )
        if not created:
            total_quantity = item.quantity + added_quantity
            if total_quantity > 20:
                raise ValidationError({"quantity": "A cart line cannot exceed 20 books."})
            if book.stock is not None and total_quantity > book.stock:
                raise ValidationError({"quantity": "The requested quantity is not available."})
            item.quantity = total_quantity
            item.save(update_fields=("quantity",))
        return Response(cart_payload(cart), status=status.HTTP_200_OK)


class CartQuantitySerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1, max_value=20)


@method_decorator(csrf_protect, name="dispatch")
class CartItemDetailView(APIView):
    permission_classes = [permissions.AllowAny]

    def patch(self, request, book_id):
        serializer = CartQuantitySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = get_cart(request)
        item = get_object_or_404(
            CartItem.objects.select_related("book"), cart=cart, book_id=book_id
        )
        quantity = serializer.validated_data["quantity"]
        if item.book.stock is not None and item.book.stock < quantity:
            raise ValidationError({"quantity": "The requested quantity is not available."})
        item.quantity = quantity
        item.save(update_fields=("quantity",))
        return Response(cart_payload(cart))

    def delete(self, request, book_id):
        cart = get_cart(request)
        deleted, _ = CartItem.objects.filter(cart=cart, book_id=book_id).delete()
        if not deleted:
            return Response({"detail": "This book is not in the cart."}, status=status.HTTP_404_NOT_FOUND)
        return Response(cart_payload(cart))


@method_decorator(csrf_protect, name="dispatch")
class CouponValidateView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = CouponValidateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code = serializer.validated_data["code"].strip().upper()
        coupon = get_object_or_404(Coupon, code=code)
        cart = get_cart(request)
        subtotal = cart_totals(cart)["subtotal"]
        discount = coupon.discount_for(subtotal)
        if discount <= 0:
            raise ValidationError({"code": "This coupon is not valid for the current cart."})
        cart.coupon = coupon
        cart.save(update_fields=("coupon", "updated_at"))
        return Response({"code": coupon.code, "discount": discount, **cart_payload(cart)})


class WishlistView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        items = get_wishlist_items(request)
        results = WishlistItemSerializer(items, many=True, context={"request": request}).data
        return Response({"results": results, "count": len(results)})


@method_decorator(csrf_protect, name="dispatch")
class WishlistItemCreateView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        book_id = request.data.get("book_id")
        try:
            book = Book.objects.get(pk=book_id, is_active=True)
        except (Book.DoesNotExist, TypeError, ValueError):
            raise ValidationError({"book_id": "Choose an available book."})
        owner = request_owner(request)
        item, _ = WishlistItem.objects.get_or_create(book=book, **owner)
        return Response(
            WishlistItemSerializer(item, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


@method_decorator(csrf_protect, name="dispatch")
class WishlistItemDetailView(APIView):
    permission_classes = [permissions.AllowAny]

    def delete(self, request, book_id):
        owner = request_owner(request)
        deleted, _ = WishlistItem.objects.filter(book_id=book_id, **owner).delete()
        if not deleted:
            return Response({"detail": "This book is not in the wishlist."},
                            status=status.HTTP_404_NOT_FOUND)
        return Response({"success": True})


@method_decorator(csrf_protect, name="dispatch")
class OrderListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get(self, request):
        queryset = Order.objects.filter(user=request.user).prefetch_related("items")
        paginator = StorefrontPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        return paginator.get_paginated_response(OrderSerializer(page, many=True).data)

    @transaction.atomic
    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        cart = get_cart(request)

        if "items" in data:
            cart.items.all().delete()
            for entry in data["items"]:
                CartItem.objects.create(
                    cart=cart,
                    book=entry["book"],
                    quantity=entry["quantity"],
                )

        lines = list(
            cart.items.select_related("book").order_by("book_id")
        )
        if not lines:
            raise ValidationError({"items": "Your cart is empty."})

        locked_books = {
            book.pk: book
            for book in Book.objects.select_for_update().filter(
                pk__in=[line.book_id for line in lines], is_active=True
            )
        }
        subtotal = 0
        for line in lines:
            book = locked_books.get(line.book_id)
            if book is None:
                raise ValidationError({"items": "One or more books are no longer available."})
            if book.stock is not None and book.stock < line.quantity:
                raise ValidationError(
                    {"items": f"Not enough stock is available for {book.title}."}
                )
            subtotal += book.price * line.quantity

        coupon_code = data.get("coupon", "").strip().upper()
        if not coupon_code and cart.coupon_id:
            coupon_code = cart.coupon_id
        coupon = None
        discount = 0
        if coupon_code:
            coupon = get_object_or_404(Coupon.objects.select_for_update(), code=coupon_code)
            discount = coupon.discount_for(subtotal)
            if discount <= 0:
                raise ValidationError({"coupon": "This coupon is not valid for this order."})

        settings_row = StoreSettings.objects.first()
        threshold = settings_row.free_shipping_threshold if settings_row else 499
        shipping_fee = settings_row.shipping_fee if settings_row else 0
        shipping = 0 if subtotal - discount >= threshold else shipping_fee
        owner = request.user if request.user.is_authenticated else None
        order = Order.objects.create(
            order_number=f"BH-{secrets.token_hex(6).upper()}",
            user=owner,
            email=data["email"].strip().lower(),
            phone=data["phone"].strip(),
            address=data["address"],
            payment_method=data["payment_method"],
            payment_status=(
                Order.PaymentStatus.COD_DUE
                if data["payment_method"] == Order.PaymentMethod.COD
                else Order.PaymentStatus.PENDING
            ),
            coupon_code=coupon.code if coupon else "",
            subtotal=subtotal,
            discount=discount,
            shipping=shipping,
            tax=0,
            total=subtotal - discount + shipping,
        )
        for line in lines:
            book = locked_books[line.book_id]
            OrderItem.objects.create(
                order=order,
                book=book,
                book_slug=book.slug,
                title=book.title,
                cover_image=book.cover_image,
                quantity=line.quantity,
                unit_price=book.price,
            )
            if book.stock is not None:
                book.stock = F("stock") - line.quantity
                book.save(update_fields=("stock",))
        OrderEvent.objects.create(order=order, status="pending", note="Order placed.")
        if coupon:
            Coupon.objects.filter(pk=coupon.pk).update(uses=F("uses") + 1)
        cart.items.all().delete()
        cart.coupon = None
        cart.save(update_fields=("coupon", "updated_at"))
        return Response(
            {
                **OrderSerializer(order).data,
                "payment_notice": "No payment was processed by this demo backend.",
            },
            status=status.HTTP_201_CREATED,
        )


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = "order_number"

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("items")


class OrderTrackView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        order_number = request.query_params.get("order_number", "").strip()
        email = request.query_params.get("email", "").strip().lower()
        if not order_number or not email:
            raise ValidationError(
                {"detail": "Provide both order_number and checkout email."}
            )
        order = get_object_or_404(
            Order.objects.prefetch_related("items"),
            order_number=order_number,
            email__iexact=email,
        )
        return Response(OrderSerializer(order).data)


def cart_payload(cart):
    items = cart.items.select_related("book").prefetch_related("book__authors", "book__genre")
    serialized = CartItemReadSerializer(items, many=True).data
    totals = cart_totals(cart)
    return {
        "results": serialized,
        "count": totals["item_count"],
        "totals": totals,
        "coupon": cart.coupon.code if cart.coupon_id else None,
    }
