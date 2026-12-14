from django.contrib import admin

from apps.commerce.models import Cart, CartItem, Coupon, Order, OrderEvent, OrderItem, WishlistItem


class CartItemInline(admin.TabularInline):
    model = CartItem
    extra = 0


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("book", "book_slug", "title", "cover_image", "quantity", "unit_price")


class OrderEventInline(admin.TabularInline):
    model = OrderEvent
    extra = 0


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ("code", "discount_type", "value", "uses", "max_uses", "is_active")
    list_filter = ("discount_type", "is_active")
    search_fields = ("code",)


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "email", "status", "payment_method", "total", "created_at")
    list_filter = ("status", "payment_method", "payment_status")
    search_fields = ("order_number", "email", "phone")
    readonly_fields = ("order_number", "subtotal", "discount", "shipping", "tax", "total", "created_at")
    inlines = [OrderItemInline, OrderEventInline]


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "session_key", "updated_at")
    inlines = [CartItemInline]


@admin.register(WishlistItem)
class WishlistItemAdmin(admin.ModelAdmin):
    list_display = ("book", "user", "session_key", "created_at")
