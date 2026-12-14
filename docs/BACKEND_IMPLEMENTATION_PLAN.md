# Book Heaven Backend Implementation Plan

## Phase 1 — Frontend audit and implementation plan

**Status:** Audit complete. This document is the Phase 1 deliverable. Phase 2 is not authorized and must not begin until the user approves.

**Scope of this audit:** The active storefront only: `index.html`, all 31 HTML files in `pages/`, and the five scripts in `assets/js/` (`api.js`, `backend.js`, `main.js`, `slider.js`, and `ui.js`). `legacy/prior-build/` was treated as reference data and historical implementation, not as the active UI.

**Change boundary:** No frontend or backend source, migrations, data, or configuration were changed for this Phase 1 request. Only this plan document was prepared.

## 1. Existing project and implementation state

The active storefront is a multi-page, responsive HTML/CSS site with vanilla JavaScript. The worktree already contains a Django/DRF project (`config/`, `apps/`, migrations, importer, API serializers/views, and tests), an API client, and storefront API integration. This is a material audit finding: any later implementation must inspect and extend the existing work, not create a second backend or overwrite the storefront.

The existing domain model files cover:

- Accounts: `User`, `Address`.
- Catalog: `Book`, `Author`, `Genre`, `Theme`, `Collection`, ordered `CollectionBook`, and moderated `Review`.
- Commerce: `Cart`, `CartItem`, `WishlistItem`, `Coupon`, `Order`, immutable `OrderItem` snapshots, and `OrderEvent`.
- Content: `Article`, `FAQ`, `StoreSettings`, `ContactMessage`, and `NewsletterSubscription`.

The API router already exposes auth/CSRF, catalog, reviews, cart, wishlist, coupons, orders/tracking, articles, FAQs, site settings, contact, and newsletter routes. The frontend client currently makes API calls on many surfaces. Some page sections remain static fallbacks, and some controls are intentionally presentation-only or still demo-oriented. Phase 2 must compare each requirement below with the actual implementation and close gaps rather than assume that a route being present means the user journey is complete.

The legacy seed data is reference material under `legacy/prior-build/data/`: 68 books, 53 authors, 21 genres, 21 themes, 8 collections, 20 reviews, 6 articles, 6 coupons, 6 FAQs, and store settings. Supplied prices, ratings, review text, metadata, and some image associations are not necessarily verified retail facts. Preserve source values and provenance; do not invent missing catalog details. The legacy cover paths differ from the active `assets/images/books/` layout, so imports must resolve only files that exist.

## 2. Page-by-page interaction inventory

| Active page(s) | Interactive behavior found | Backend/data requirement |
|---|---|---|
| `index.html` | Header search and category selector; navigation/account/mobile menus; hero carousel arrows, dots, timed advance and touch swipe; tabbed book sections; book-card open/add-to-cart/wishlist actions; section anchors; newsletter forms; cookie choice if the notice is present; back-to-top. | Search uses catalog APIs. Home sections use featured/recent/catalog reads. Cart and wishlist actions use commerce APIs. Newsletter persists a subscription. Navigation, tabs, carousel, anchors, cookie preference, and back-to-top are UI behavior and need no backend. |
| `shop.html` | Search; genre/theme/category and stock filter controls; minimum/maximum price; sort; grid/list view; mobile filter drawer; product-card links, wishlist, and add-to-cart. | Catalog filtering, sorting, pagination, and availability come from `GET /api/books/`. Filter/view drawer state is UI-only; grid/list preference need not be persisted. |
| `search-results.html` | Header and page-level search forms; result cards and their product actions. | `GET /api/books/?q=...`; query and pagination should survive navigation. If the category selector is intended to search authors as well as books, use the corresponding author search endpoint. |
| `bestsellers.html`, `new-arrivals.html` | Product cards; bestseller category/time tabs; new-arrival sort selector. | Catalog reads. “New” can use creation/publication time. “Bestseller” must be based on order-line sales or clearly labeled curated/featured data; `is_featured` alone is not a sales ranking. |
| `genres.html`, `genre.html`, `real-world.html` | Taxonomy cards/chips, genre detail selector, related books, product actions. | `GET /api/genres/` and `GET /api/genres/{slug}/`; use `kind=genre` or `kind=real_world`. Filter books with `genre={slug}`. |
| `themes.html`, `theme.html` | Theme cards, theme detail and related book cards. | `GET /api/themes/`, `GET /api/themes/{slug}/`, and `GET /api/books/?theme={slug}`. |
| `collections.html` | Collection cards linking to curated groups of books. | `GET /api/collections/` and detail reads; collection filtering should resolve to `GET /api/books/?collection={slug}` or the collection detail's ordered books. |
| `authors.html`, `author.html` | Author directory search, author cards/profile, author book list. | `GET /api/authors/?q=...`, `GET /api/authors/{slug}/`; author detail should include or link to `GET /api/books/?author={slug}`. |
| `book-detail.html` | Book/author/cover/price/stock display; format selector; quantity stepper; add-to-cart, buy-now and wishlist; share; PIN-format checker; tabs and in-page review link; review form; related-book cards; sticky buy bar. | Book and rating summary via `GET /api/books/{slug}/`; reviews via `GET/POST /api/reviews/`; cart/wishlist via commerce APIs. A format choice is purchasable only if formats are modeled as variants. PIN syntax can remain client-side; actual delivery availability requires configured coverage data or a provider and must not be inferred from syntax. Sharing, tabs, anchor, and quantity input mechanics are client-side; the server validates quantity. |
| `cart.html` | Quantity increment/decrement and direct quantity input; remove item; coupon entry/application; product links; checkout link; live count/totals. | `GET /api/cart/`, `POST /api/cart/items/`, `PATCH/DELETE /api/cart/items/{book_id}/`, `POST /api/coupons/validate/`. Prices, discounts, shipping and totals must be calculated server-side. |
| `checkout.html` | Multi-step panels and required-field validation; email/name/address/city/PIN/phone; payment-method selection; final submit. | `POST /api/orders/` using cart book IDs/quantities and an address snapshot; server revalidates stock and recalculates totals. Payment choices are intents only until a payment provider exists. |
| `order-confirmation.html` | Display order number, line items, total and next action; links to tracking/shop. | Read the newly created order response or fetch the authorized order. Guest lookup must use order number plus matching checkout email; do not expose order details by order number alone. |
| `orders.html`, `track-order.html` | Authenticated order history; guest order number/email lookup and status display. | `GET /api/orders/` is owner-scoped. `GET /api/orders/track/?order_number=...&email=...` validates both values. Status changes can be audited in `OrderEvent`; carrier scans require a future carrier integration. |
| `wishlist.html` and wishlist buttons across product cards | Add/remove saved books and update count. | Session-scoped guest and account-scoped `WishlistItem`; `GET /api/wishlist/`, `POST /api/wishlist/items/`, `DELETE /api/wishlist/items/{book_id}/`. Merge guest state after login. |
| `login.html`, `register.html` | Email/password login; name/email/password/confirmation registration; show/hide password; strength indicator; password confirmation. | `POST /api/auth/login/` and `/api/auth/register/`; session and CSRF protection. Password toggle/strength/confirmation are client-side aids; server remains authoritative for validation. |
| `forgot-password.html`, `reset-password.html` | Request reset; submit new password using token/UID from URL. | `POST /api/auth/password-reset/` with a generic non-enumerating response; `POST /api/auth/password-reset/confirm/`. Email delivery must be configured; a console email backend is not production delivery. |
| `account.html` | Load/update name and profile image; choose/remove avatar; logout. | `GET/PATCH /api/auth/me/`, `POST /api/auth/logout/`; `User` owns profile data and avatar. Never persist credentials or profile data in browser storage. |
| `contact.html` | Name/email/topic/message validation and submission. | `POST /api/contact/`; persist a support message for staff handling, with throttling and abuse protection. |
| Shared footer forms on most pages | Email newsletter subscription. | `POST /api/newsletter/`; unique normalized email and idempotent resubscription. |
| `faq.html` | Expand/collapse questions. | Read FAQ content from `GET /api/faqs/`; the disclosure interaction itself is client-side. |
| `blog.html`, `article.html` | Article list/detail, reading links, related books and add-to-cart. | `GET /api/articles/`, `GET /api/articles/{slug}/`; editorial content and related catalog references. Render rich HTML only from trusted/admin-controlled content or sanitize it. |
| `about.html`, `privacy-terms.html`, `shipping-returns.html` | Static informational text and internal navigation. | No interactive backend requirement in the current UI. Use `StoreSettings` only for actual dynamic store contact/shipping values; do not turn static policy copy into a CMS without a requirement. |
| Shared header/footer and controls | Mobile drawer, account menu, mega menu, active nav state, search open/close, newsletter, cookie notice dismissal, tab/modal behavior, quantity UI and scrolling controls. | Mostly client-only. Persist only non-sensitive cookie preference locally if needed. Store-wide contact and policy settings can use `GET /api/site/`. |

This table covers all active pages; UI-only interactions are explicitly called out so the backend does not acquire unnecessary endpoints or tables.

## 3. Feature-to-model and endpoint plan

| Feature | Required data/model ownership | Required endpoint(s) |
|---|---|---|
| Book cards, home sections, search, price/genre/theme filters, sort and pagination | `Book`, `Author`, `Genre`, `Theme`, `Review` summary | `GET /api/books/` with `q`, `genre`, `theme`, `min_price`, `max_price`, stock/featured options, ordering and pagination |
| Book detail and author/genre/theme references | `Book`, `Author`, `Genre`, `Theme` | `GET /api/books/{slug}/` |
| Author directory and profile | `Author`, `Book` | `GET /api/authors/`, `GET /api/authors/{slug}/` (search by `q`; detail includes linked books) |
| Genre and real-world lists/details | `Genre` with `kind` and optional parent | `GET /api/genres/`, `GET /api/genres/{slug}/` |
| Themes and theme detail | `Theme` | `GET /api/themes/`, `GET /api/themes/{slug}/` |
| Curated collections and ordering | `Collection`, through model `CollectionBook`, `Book` | `GET /api/collections/`, `GET /api/collections/{slug}/`; optionally filter book list by `collection={slug}` |
| Bestsellers | `OrderItem` sales quantities (derived from completed/eligible `Order` states); curated `Book.is_featured` only as an explicitly different fallback | `GET /api/books/?ordering=-units_sold` or a dedicated `GET /api/books/bestsellers/`; define time window, cancellation/refund exclusions, ties, and empty-data behavior before claiming a ranking |
| New arrivals | `Book.created_at` or explicit publication/listing date; imported dates must remain trustworthy | `GET /api/books/?ordering=-created_at` (prefer a dedicated, documented sort if the current data semantics require it) |
| Book formats/editions selected on detail page | **Not represented by the current `Book` schema.** If the displayed paperback/hardcover/ebook choices are real purchasable inventory, add `BookVariant` (book, format, SKU, price, compare-at price, stock, active). If not real, keep one book/price and do not accept a fabricated selection. | If variants are real: include variants in `GET /api/books/{slug}/` or add `GET /api/books/{slug}/variants/`; cart/order writes must identify the variant and snapshot its SKU/format/price. This is an approval decision before Phase 2. |
| Product reviews and rating aggregates | `Review` tied to `Book`, optional `User`, approval status | `GET /api/reviews/?book={slug}`, `POST /api/reviews/`; public list returns approved reviews only, creation is pending moderation |
| Guest/account cart and line updates | `Cart`, `CartItem`, `Book` or approved `BookVariant` | `GET /api/cart/`, `POST /api/cart/items/`, `PATCH /api/cart/items/{book_id}/`, `DELETE /api/cart/items/{book_id}/` |
| Wishlist | `WishlistItem`, `Book` | `GET /api/wishlist/`, `POST /api/wishlist/items/`, `DELETE /api/wishlist/items/{book_id}/` |
| Coupons | `Coupon`; use/limit accounting must be atomic at order placement | `POST /api/coupons/validate/`; revalidate coupon during order creation |
| Checkout and order confirmation | `Order`, `OrderItem` immutable snapshots, `OrderEvent`; checkout address is a snapshot | `POST /api/orders/`, `GET /api/orders/{order_number}/` for authorized customer, or tracking endpoint for guest |
| Order history and guest tracking | `Order`, `OrderItem`, `OrderEvent` | `GET /api/orders/` owner-scoped; `GET /api/orders/track/?order_number=...&email=...` |
| Profile and avatar | `User` | `GET/PATCH /api/auth/me/`; multipart avatar upload/removal |
| Signup/login/logout and CSRF | `User` and Django session/CSRF mechanisms; no custom password table | `GET /api/auth/csrf/`, `POST /api/auth/register/`, `POST /api/auth/login/`, `POST /api/auth/logout/` |
| Password reset | Django's reset-token mechanism; no plaintext reset-token storage | `POST /api/auth/password-reset/`, `POST /api/auth/password-reset/confirm/`; generic request response and configured mail transport |
| Contact form | `ContactMessage` | `POST /api/contact/` |
| Newsletter | `NewsletterSubscription` | `POST /api/newsletter/` |
| Editorial list/detail and related books | `Article`, `Book` relation | `GET /api/articles/`, `GET /api/articles/{slug}/` |
| FAQs | `FAQ` | `GET /api/faqs/` |
| Store name/contact/shipping configuration | `StoreSettings` | `GET /api/site/` |
| Delivery PIN check | Not presently backed by confirmed serviceability data. Format-only validation requires no database or API. To claim actual delivery coverage, create verified postal-code coverage data or integrate a provider; never equate six-digit syntax with service availability. | Optional only after coverage source is approved: `GET /api/serviceability/?postal_code=...`; do not implement a success-shaped placeholder |
| Saved addresses | `Address` already exists, but no current storefront control selects or saves addresses. It is not required for checkout's order address snapshot. | No endpoint in current scope. Add owner-scoped address CRUD only if a saved-address UX is approved. |
| UI controls (nav, carousel, tabs, share, cookie dismissal, grid/list mode, mobile drawers, quantity stepper) | No backend model; use browser/UI state | No API endpoint |

## 4. Target API contract

Keep `/api/`, JSON snake_case, integer INR values and a consistent paginated list shape (`count`, `next`, `previous`, `results`). Use stable slugs for catalog/content details. All mutations must validate input and return useful HTTP errors; the server is the authority for price, inventory, coupons and totals.

### Public discovery and content

```text
GET    /api/books/?q=&genre=&theme=&collection=&min_price=&max_price=&ordering=&page=&page_size=
GET    /api/books/{slug}/
GET    /api/authors/?q=&page=&page_size=
GET    /api/authors/{slug}/
GET    /api/genres/?kind=&parent=&page=&page_size=
GET    /api/genres/{slug}/
GET    /api/themes/?kind=&page=&page_size=
GET    /api/themes/{slug}/
GET    /api/collections/?page=&page_size=
GET    /api/collections/{slug}/
GET    /api/reviews/?book={slug}&rating=&ordering=&page=
POST   /api/reviews/
GET    /api/articles/?category=&q=&page=&page_size=
GET    /api/articles/{slug}/
GET    /api/faqs/?category=&q=&page=&page_size=
GET    /api/site/
```

### Account, commerce and submissions

```text
GET    /api/auth/csrf/
POST   /api/auth/register/
POST   /api/auth/login/
POST   /api/auth/logout/
GET    /api/auth/me/
PATCH  /api/auth/me/
POST   /api/auth/password-reset/
POST   /api/auth/password-reset/confirm/
GET    /api/cart/
POST   /api/cart/items/
PATCH  /api/cart/items/{book_id}/
DELETE /api/cart/items/{book_id}/
GET    /api/wishlist/
POST   /api/wishlist/items/
DELETE /api/wishlist/items/{book_id}/
POST   /api/coupons/validate/
POST   /api/orders/
GET    /api/orders/
GET    /api/orders/{order_number}/
GET    /api/orders/track/?order_number=&email=
POST   /api/contact/
POST   /api/newsletter/
```

If variants are approved, use a stable variant ID in cart and order writes, and snapshot variant identity along with each order line. If a delivery coverage source is approved, add the serviceability endpoint described above. These two additions are not implied by the current single-price/no-carrier backend.

## 5. Data, security, and business rules

- **Auth and privacy:** normalize account email; hash passwords with Django; use session auth and CSRF for unsafe requests. Restrict profile and order history to the signed-in owner. Guest tracking requires both order number and checkout email. Reset requests must not reveal whether an account exists.
- **Cart/wishlist:** support anonymous sessions and authenticated owners, merge guest state at login, enforce positive bounded quantities, and reject inactive or unavailable catalog entries. Never trust a client-side cart count or price.
- **Orders:** create in a transaction; snapshot title, slug, cover, selected SKU/format (if approved), quantity and unit price. Recheck stock/coupon at creation, update inventory atomically where stock is tracked, and record a status event. Address snapshots must not be mutable through later profile changes.
- **Payment:** no real card/UPI capture is present. Persist only the selected method and a truthful pending/COD due state. Do not collect card data, claim payment success, or imply a payment integration.
- **Delivery:** the current PIN control checks Indian PIN syntax only. No delivery estimate/serviceability result should be asserted without a verified service-area source or carrier.
- **Reviews:** public reads return approved reviews only; submissions are pending moderation. Rating aggregates count approved reviews only.
- **Content:** articles/FAQs/settings are public reads. Article HTML must be trusted staff content or sanitized before rendering. Contact/newsletter submissions need validation, throttling and abuse protection.
- **Seed values:** distinguish imported sample data from verified store facts, preserve seed IDs and relations where applicable, resolve only existing active cover files, and make imports idempotent.
- **Deployment:** configure strong secret, production `DEBUG=False`, explicit hosts, HTTPS and secure cookies, exact CORS/CSRF origins for split development origins, database and real email transport. Prefer same-origin `/api/` in production.

## 6. Gaps and decisions to resolve before implementation

1. **Book format choices:** current detail markup lists paperback, hardcover and ebook prices, while the current catalog model stores a single price and has no variant inventory. Confirm whether those are actual products. If yes, add variants and carry the selected variant through cart/orders; if no, treat existing choices as sample markup and do not charge or create inventory for them.
2. **Bestseller semantics:** current featured-book flag is not sales evidence. Decide whether the page is a curated featured list or a real sales ranking. A real ranking must use eligible `OrderItem` quantities and exclude cancelled/otherwise ineligible orders.
3. **Delivery promise:** no carrier/provider or confirmed PIN-code coverage dataset is present. Keep the PIN control format-only until an authoritative source is selected.
4. **Address book:** an `Address` model exists but no current UI selects saved addresses. Do not build address CRUD unless the user approves that UX.
5. **Current backend status:** this worktree already contains backend and API-connected frontend code. Phase 2 must first reconcile it with this audit, report what's already satisfied and what's incomplete, then make only approved, targeted backend changes. Do not re-scaffold, redo, or silently change the frontend.

## 7. Phases and acceptance criteria

### Phase 1 — Audit and plan (complete)

- Inventory all 32 active HTML documents (root plus 31 pages) and five JavaScript modules.
- Identify every persistent interaction, UI-only control, model, and API route in Sections 2–5.
- Record existing implementation state and unresolved business decisions.
- Make no application/frontend changes.

### Phase 2 — Backend implementation and gap closure (not started; approval required)

After explicit approval only:

1. Reconcile this plan against existing Django models, endpoints, tests, current UI wiring and seed data; report the scoped work before editing.
2. Resolve/implement approved model and API gaps. Preserve existing behavior and unrelated worktree changes.
3. Complete catalog discovery semantics (especially author search, bestseller ranking, filters and page sizes) and optional variant/serviceability behavior only if approved.
4. Verify auth/CSRF, catalog, cart/wishlist merge, coupon/order transaction rules, profile/avatar, reviews, content submissions and ownership/security boundaries.
5. Test endpoint contracts, empty/error/loading/success states, mobile/desktop journeys and no-JavaScript fallback behavior. Do not claim real payment, email or carrier integration unless configured.
6. Update API/setup documentation, run Django checks, migration drift checks and focused/full tests, and report any deferred limitations.

**Approval gate:** Do not start Phase 2, change application code, or add migrations until the user explicitly approves proceeding.
