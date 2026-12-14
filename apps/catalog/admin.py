from django.contrib import admin

from apps.catalog.models import Author, Book, Collection, CollectionBook, Genre, Review, Theme


@admin.register(Book)
class BookAdmin(admin.ModelAdmin):
    list_display = ("title", "price", "genre", "stock", "is_active", "is_featured")
    list_filter = ("is_active", "is_featured", "genre", "themes")
    search_fields = ("title", "slug", "authors__name")
    prepopulated_fields = {"slug": ("title",)}


@admin.register(Author)
class AuthorAdmin(admin.ModelAdmin):
    list_display = ("name", "nationality")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Genre)
class GenreAdmin(admin.ModelAdmin):
    list_display = ("name", "kind", "parent")
    list_filter = ("kind",)
    search_fields = ("name", "slug")


@admin.register(Theme)
class ThemeAdmin(admin.ModelAdmin):
    list_display = ("name", "kind")
    list_filter = ("kind",)
    search_fields = ("name", "slug")


class CollectionBookInline(admin.TabularInline):
    model = CollectionBook
    extra = 1


@admin.register(Collection)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "is_active")
    search_fields = ("title", "slug")
    inlines = [CollectionBookInline]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("book", "user_name", "rating", "status", "created_at")
    list_filter = ("status", "rating")
    search_fields = ("book__title", "user_name", "body")
