from django.http import JsonResponse


def csrf_failure(request, reason=""):
    return JsonResponse(
        {"detail": "CSRF verification failed. Refresh the page and try again."},
        status=403,
    )
