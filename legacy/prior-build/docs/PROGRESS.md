# Project progress

Resume by reading `PROJECT_SPEC.md` and this file, then continue at the first unchecked item.

## Phase 0 - Project setup

- [x] Save the complete user specification as `docs/PROJECT_SPEC.md`.
- [x] Create and maintain this phase/page checklist.

## Phase 1 - Audit and restructure

- [x] Audit `index.html`, `book.html`, `booook.html`, `book.css`, and `book.js`.
- [x] Inventory every existing book, price, category, image, and description in `docs/MIGRATION.md`.
- [x] Map every existing cover to its book and record old-to-new filenames and uncertain matches.
- [x] Create the target folder structure without deleting files.
- [x] Move old HTML/CSS/JS prototypes into `legacy/`.
- [x] Move and rename cover images into `assets/images/books/covers/`.
- [x] Create `.editorconfig`, `.prettierrc`, README skeleton, and `.github/copilot-instructions.md`.
- [x] Create `docs/DECISIONS.md` and `docs/DATA_TODO.md`.
- [x] Keep `.github/workflows/static.yml` working.

## Phase 2 - Design system and global layout

- [ ] Add design tokens, reset, typography, utilities, layout, component, and page CSS wired by `assets/css/main.css`.
- [ ] Add the SVG icon sprite with the required icons.
- [ ] Add shared JS components and global boot behavior.
- [ ] Add `pages/_style-guide.html` with component states.
- [ ] Add root `404.html`.

## Phase 3 - Data and API layer

- [ ] Add seed data: books, authors, genres, themes, collections, reviews, articles, coupons, FAQs, and site settings.
- [ ] Add config, API client/modules, mock REST-shaped async functions, and stores.
- [ ] Add shared utilities and wire search suggestions and cart/wishlist badges.
- [ ] Document the API in `docs/API_CONTRACT.md`.

## Phase 4 - Discovery pages

- [ ] Home (`index.html`)
- [ ] Shop (`pages/shop.html`)
- [ ] Search (`pages/search.html`)
- [ ] Book detail (`pages/book.html`)
- [ ] Genres hub (`pages/genres.html`)
- [ ] Genre detail (`pages/genre.html`)
- [ ] Themes hub (`pages/themes.html`)
- [ ] Theme detail (`pages/theme.html`)
- [ ] Real-world books (`pages/real-world.html`)
- [ ] Authors index (`pages/authors.html`)
- [ ] Author detail (`pages/author.html`)
- [ ] Collections index (`pages/collections.html`)
- [ ] Collection detail (`pages/collection.html`)
- [ ] Bestsellers (`pages/bestsellers.html`)
- [ ] New arrivals (`pages/new-arrivals.html`)
- [ ] Blog (`pages/blog.html`)
- [ ] Article (`pages/article.html`)
- [ ] Wishlist (`pages/wishlist.html`)

## Phase 5 - Commerce

- [ ] Cart and mini-cart (`pages/cart.html`)
- [ ] Checkout (`pages/checkout.html`)
- [ ] Order confirmation (`pages/order-confirmation.html`)
- [ ] Validate empty cart, invalid coupons, quantity limits, corrupted storage, and checkout refresh.

## Phase 6 - Account and company pages

- [ ] Login (`pages/login.html`)
- [ ] Register (`pages/register.html`)
- [ ] Forgot password (`pages/forgot-password.html`)
- [ ] Account (`pages/account.html`)
- [ ] Orders (`pages/orders.html`)
- [ ] Track order (`pages/track-order.html`)
- [ ] About (`pages/about.html`)
- [ ] Contact (`pages/contact.html`)
- [ ] FAQ (`pages/faq.html`)
- [ ] Shipping and returns (`pages/shipping-returns.html`)
- [ ] Privacy (`pages/privacy.html`)
- [ ] Terms (`pages/terms.html`)

## Phase 7 - QA and polish

- [ ] Audit all pages against the definition of done and fix broken links, errors, semantics, and accessibility issues.
- [ ] Verify layouts at 360, 768, 1024, and 1440 px; verify keyboard interaction and reduced motion.
- [ ] Verify relative paths and GitHub Pages sub-path compatibility; check image sizing and script loading.
- [ ] Move the style guide to `docs/`, add `robots.txt` and `sitemap.xml`.
- [ ] Complete README, `docs/COMPONENTS.md`, and `docs/DJANGO_MIGRATION.md`.
- [ ] Run available validation and record final QA status and known limitations.
