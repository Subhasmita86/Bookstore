# Django migration map

| Frontend resource | Suggested Django model / responsibility |
|---|---|
| `data/books.json` | `Book`, `BookFormat`, inventory, and related tags |
| `data/authors.json` | `Author` plus a many-to-many relation from books |
| `data/genres.json` | `TaxonomyTerm` rows where `kind=genre` or `real_world` |
| `data/themes.json` | `TaxonomyTerm` rows where `kind=theme` or `niche` |
| `data/collections.json` | `Collection` with ordered many-to-many book membership |
| `data/reviews.json` | `Review` with moderation and ownership rules |
| `data/articles.json` | `Article` and related book references |
| `data/coupons.json` | `Coupon` with server-side validation and redemption limits |
| `data/faqs.json`, `data/site.json` | CMS-managed help and store settings |
| local cart store | Server-backed cart and cart-line models for signed-in users; session cart for guests |
| local auth store | Django user/session APIs; never persist passwords or password hashes in browser storage |
| local orders store | `Order`, `OrderItem`, address snapshot, payment state, and shipment events |

## URL name suggestions

| Static page | Django URL name |
|---|---|
| `index.html` | `home` |
| `pages/shop.html`, `pages/search.html` | `book-list`, `book-search` |
| `pages/book.html?slug=...` | `book-detail` (`/books/<slug>/`) |
| `pages/genres.html`, `pages/genre.html` | `genre-list`, `genre-detail` |
| `pages/themes.html`, `pages/theme.html` | `theme-list`, `theme-detail` |
| `pages/authors.html`, `pages/author.html` | `author-list`, `author-detail` |
| `pages/collections.html`, `pages/collection.html` | `collection-list`, `collection-detail` |
| `pages/cart.html`, `pages/checkout.html` | `cart-detail`, `checkout` |
| `pages/order-confirmation.html`, `pages/track-order.html` | `order-confirmation`, `order-track` |
| `pages/login.html`, `pages/register.html`, `pages/account.html` | Django auth views and account dashboard |
| `pages/blog.html`, `pages/article.html` | `article-list`, `article-detail` |
| Other company/help pages | Static templates or CMS-backed views |

## Templates and rollout

Use shared Django template includes for the announcement/header, navigation, footer, breadcrumbs, book cards, forms, and alerts. Replace each mock API function with an endpoint matching `API_CONTRACT.md`. Keep filters and sort state in query parameters. Recalculate prices, coupons, shipping, availability, and order totals on the server. Replace checkout's demo state with validated server-side order creation and a real payment-provider integration only after security and compliance review.
