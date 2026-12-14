# Book Heaven

Book Heaven is a static HTML/CSS/vanilla JavaScript bookstore frontend with a Django REST Framework backend. The storefront remains in `index.html`, `pages/`, and `assets/`; the Django project, domain apps, migrations, API, and tests are at the repository root.

## Local setup

Requirements: Python 3.10 or newer.

```powershell
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py import_legacy_catalog
python manage.py runserver 8000
```

Django serves the storefront at `http://127.0.0.1:8000/`; the API client uses the same
origin automatically. In production, serve the frontend with a production web server and
route `/api/` through the same origin when possible.

To test the frontend on its own origin instead, serve the static files in another PowerShell window:

```powershell
python -m http.server 8080
```

Open `http://localhost:8080/`. On this local port the API client targets `http://localhost:8000/api/`; the default CORS and CSRF trusted origins permit the local frontend origin. For a different frontend host/port, set `DJANGO_CORS_ALLOWED_ORIGINS`, `DJANGO_CSRF_TRUSTED_ORIGINS`, and `window.BOOK_HEAVEN_API_BASE` accordingly.

Create an admin user with `python manage.py createsuperuser`, then visit `http://localhost:8000/admin/`. Set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=false`, `DJANGO_ALLOWED_HOSTS`, database credentials, allowed origins, and secure cookies for deployment. Django uses SQLite locally; PostgreSQL can be selected with `DJANGO_DB_ENGINE=postgresql` and the `DJANGO_DB_*` variables in `.env`.

## Data and tests

The idempotent `import_legacy_catalog` management command reads the preserved JSON under `legacy/prior-build/data/`. It does not modify the source data and only links cover files that exist under `assets/images/books/`. Catalog prices, ratings, stock, and some bibliographic associations are sample/unverified; unprovided inventory remains untracked instead of being fabricated.

Run checks and tests:

```powershell
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test apps.api.tests
```

See [the API contract](./docs/API_CONTRACT.md) and [the implementation plan](./docs/BACKEND_IMPLEMENTATION_PLAN.md) for request schemas, session/CSRF behavior, domain rules, and known limitations.

## Commerce limitations

The backend persists carts, guest or signed-in orders, coupon calculations, and order status. It never trusts client prices or totals. No UPI/card payment is processed, and no shipping carrier, email delivery provider, or physical inventory feed is configured. Do not treat this sample catalog or checkout as a production retail operation until real business data and providers are configured.
