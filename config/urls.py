from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path, re_path
from django.http import JsonResponse
from django.views.static import serve

urlpatterns = [
    path('admin/', admin.site.urls),
    path("api/", include("apps.api.urls")),
    path("health/", lambda request: JsonResponse({"status": "ok"}), name="health"),
]

urlpatterns += [
    path(
        "",
        serve,
        {"path": "index.html", "document_root": settings.BASE_DIR},
        name="storefront",
    ),
    re_path(
        r"^(?P<path>(?:pages/[^/]+\.html|assets/(?:css|js|images|fonts)/.+))$",
        serve,
        {"document_root": settings.BASE_DIR},
        name="storefront-file",
    ),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
