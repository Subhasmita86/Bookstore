# Frontend API contract

The current implementation uses async mock API functions over local JSON. Set `USE_MOCK_API` to `false` in `assets/js/config.js` when a compatible Django API is available. List endpoints use `{ results, count, next, previous }`; detail endpoints return one object. Error responses should include a useful HTTP status and JSON message.

| Method | Path | Query / body | Expected response |
|---|---|---|---|
| GET | `/api/books/` | `q`, `genre`, `theme`, `min_price`, `max_price`, `ordering`, `page`, `page_size` | Paginated `Book` list |
| GET | `/api/books/{slug}/` | — | One `Book` |
| GET | `/api/authors/` | `q`, `page` | Paginated author list |
| GET | `/api/authors/{slug}/` | — | One author and related book references |
| GET | `/api/genres/` | `kind`, `parent` | Paginated genre list |
| GET | `/api/themes/` | `kind` | Paginated theme/niche list |
| GET | `/api/collections/` | `page` | Paginated collections |
| GET | `/api/collections/{slug}/` | — | Collection with books |
| GET | `/api/reviews/` | `book`, `rating`, `ordering`, `page` | Paginated reviews |
| POST | `/api/reviews/` | `{ book_id, user_name, rating, title, body }` | Created review |
| POST | `/api/auth/register/` | `{ name, email, password }` | User summary and session |
| POST | `/api/auth/login/` | `{ email, password }` | User summary and session |
| POST | `/api/auth/logout/` | — | `{ success: true }` |
| GET | `/api/cart/` | — | `{ results, count, totals }` |
| POST | `/api/cart/items/` | `{ book_id, quantity }` | Updated cart |
| PATCH | `/api/cart/items/{book_id}/` | `{ quantity }` | Updated cart |
| DELETE | `/api/cart/items/{book_id}/` | — | Updated cart |
| POST | `/api/orders/` | `{ items, address, delivery_method, payment_method, coupon }` | Created order |
| GET | `/api/orders/` | `page` | Paginated orders for the authenticated visitor |
| GET | `/api/orders/{order_number}/` | — | One authorized order |
| GET | `/api/articles/` | `category`, `page` | Paginated articles |
| GET | `/api/faqs/` | `q`, `category` | Paginated FAQ entries |
| GET | `/api/coupons/{code}/` | order subtotal in request context | Valid coupon or validation error |

## Conventions

- Book and author detail routes use stable unique slugs; orders use server-generated identifiers.
- JSON fields use `snake_case`; prices are integer minor units or integer rupee amounts consistently across the API (the current mock uses whole rupees).
- The server must validate all input, permissions, inventory, coupon conditions, and prices. Client totals and local storage are demo-only and are never authoritative.
- Authenticated requests should use secure, HTTP-only server sessions or an equivalent server-managed mechanism. The browser's mock password hash is not suitable for production.
