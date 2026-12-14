# Book Heaven API

Base path: `/api/`. JSON is UTF-8 and uses snake_case. List endpoints return `{ "count", "next", "previous", "results" }`; `page` selects the page and `page_size` is bounded to 100. Prices and totals are integer INR. Errors use useful HTTP statuses and a JSON `detail` or field-error object.

The active client sends cookies (`credentials: include`) and obtains a CSRF token from `GET /api/auth/csrf/` before each mutation. Keep the frontend and API on one origin in production where possible. If they use different origins, configure exact CORS and CSRF trusted origins; never use wildcard credentialed CORS.

## Catalog and content

| Method | Path | Query / response |
|---|---|---|
| GET | `/books/` | `q`, `genre` (slug), `theme` (slug), `collection` (slug), `is_featured`, `min_price`, `max_price`, `ordering`, `page`, `page_size` |
| GET | `/books/{slug}/` | Book detail, author names, related themes, approved-review summary |
| GET | `/authors/`, `/authors/{slug}/` | `q`, pagination; detail includes related book references |
| GET | `/genres/`, `/genres/{slug}/` | `kind`, `parent` (ID or slug), pagination |
| GET | `/themes/`, `/themes/{slug}/` | `kind`, pagination |
| GET | `/collections/`, `/collections/{slug}/` | Pagination; detail includes ordered books |
| GET, POST | `/reviews/` | Read: `book` (slug), `rating`, `ordering`, `page`; write body below |
| GET | `/articles/`, `/articles/{slug}/` | `category`, `q`, pagination; detail includes editorial body and related books |
| GET | `/faqs/` | `q`, `category`, pagination |
| GET | `/site/` | Store name, currency, shipping threshold, and contact settings |

The storefront maps catalog search to books and authors, and maps shop sorting and filters to the supported book query fields. Stock and sale filters use `in_stock` and `compare_at_price` from the book-card response. The current API does not provide period-specific bestseller rankings, book-format data, list-level rating filters/sorting, or postal-code delivery coverage; the corresponding storefront controls explain these limits rather than implying unavailable results.

Review creation body:

```json
{
  "book_id": 1,
  "user_name": "Reader",
  "rating": 5,
  "title": "A thoughtful read",
  "body": "The ideas were useful."
}
```

Publicly submitted reviews are pending moderation and do not appear in public reads until approved. Imported sample reviews are approved.

## Authentication and account

| Method | Path | Body / response |
|---|---|---|
| GET | `/auth/csrf/` | `{ "csrf_token": "..." }`; also sets the CSRF cookie |
| POST | `/auth/register/` | `{ "name", "email", "password" }`; creates user and session |
| POST | `/auth/login/` | `{ "email", "password" }`; creates session |
| POST | `/auth/logout/` | Empty JSON object; clears session |
| GET, PATCH | `/auth/me/` | Current account; patch `name`, `phone`, optional `avatar` upload or `remove_avatar: true` |
| POST | `/auth/password-reset/` | `{ "email" }`; generic response to avoid account enumeration |
| POST | `/auth/password-reset/confirm/` | `{ "uid", "token", "password" }` |

Authentication is Django session-based. Passwords are processed only by Django password hashers and validators. Session-authenticated mutations require CSRF. Password-reset delivery uses the configured Django email backend (console output by default); production email delivery must be configured.

## Cart, coupons, and orders

| Method | Path | Body / access |
|---|---|---|
| GET | `/cart/` | Current session/account cart, `{ results, count, totals, coupon }` |
| POST | `/cart/items/` | `{ "book_id", "quantity" }`; adds quantity to the cart |
| PATCH | `/cart/items/{book_id}/` | `{ "quantity" }`; sets quantity |
| DELETE | `/cart/items/{book_id}/` | Removes line |
| GET | `/wishlist/` | Current session/account wishlist |
| POST | `/wishlist/items/` | `{ "book_id" }` |
| DELETE | `/wishlist/items/{book_id}/` | Removes saved book |
| POST | `/coupons/validate/` | `{ "code" }`; validates against the current cart |
| POST | `/orders/` | Request below; creates pending order from server catalog/cart prices |
| GET | `/orders/` | Signed-in user's order history |
| GET | `/orders/{order_number}/` | Signed-in owner only |
| GET | `/orders/track/?order_number=...&email=...` | Guest or account order lookup using both order number and checkout email |

Order creation:

```json
{
  "email": "reader@example.test",
  "phone": "9876543210",
  "address": {
    "recipient_name": "Reader",
    "line1": "1 Sample Road",
    "line2": "",
    "city": "Pune",
    "state": "Maharashtra",
    "postal_code": "411001"
  },
  "payment_method": "cod",
  "coupon": "BOOK10",
  "items": [{ "book_id": 1, "quantity": 1 }]
}
```

`items` is optional; when omitted, the current cart is checked out. If provided, it selects book IDs and quantities only. Client-supplied prices, discounts, stock, and totals are never used. The order response includes server-calculated snapshots and `payment_notice`; UPI/card selections are records only and are not processed. Shipping fee defaults to zero until the store configures a real rate; tax defaults to zero because no tax configuration was supplied. Unknown catalog inventory remains untracked until an administrator sets stock.

## Contact and newsletter

| Method | Path | Body |
|---|---|---|
| POST | `/contact/` | `{ "name", "email", "topic", "message" }`; persisted for staff review |
| POST | `/newsletter/` | `{ "email" }`; case-insensitive and idempotent |

All public writes are validated and throttled. Storefront records and user/order data can be managed through Django admin with staff credentials.
