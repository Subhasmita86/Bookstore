You are a senior frontend engineer and UI designer. Build the COMPLETE, professional frontend of "Book Heaven", an online bookstore for Indian readers (prices in ₹), inside the currently open workspace (the "Bookstore" repo). There is no backend yet; a Django backend will be added later, so the frontend must be backend-ready. Work autonomously through all phases below, in order, without stopping to ask me questions. If something is ambiguous, choose a sensible default and record it in docs/DECISIONS.md.

================================================================
0. HOW TO WORK (read first)
================================================================
- First, save this entire prompt into docs/PROJECT_SPEC.md so it survives context limits.
- Create docs/PROGRESS.md with a checklist of every phase and page. Tick items as you finish them. If you run out of context or stop, I will say "continue": then re-read docs/PROJECT_SPEC.md and docs/PROGRESS.md and resume at the first unticked item.
- Never delete my files. Use `git mv` to move old files into legacy/. Do not run git commit or git push.
- After finishing each phase, briefly summarise what was done, then continue to the next phase.
- At the very end, give a final QA report (what passes, known limitations, what to do first when starting Django).

================================================================
1. STRICT TECH RULES
================================================================
- Plain HTML5, CSS3 and vanilla JavaScript (ES modules). NO React/Vue/jQuery/Bootstrap/Tailwind, NO npm packages, NO build step.
- Only external resource allowed: Google Fonts (Playfair Display for headings, Inter for body). Icons are an inline SVG sprite.
- Must work with VS Code Live Server AND on GitHub Pages (served from a sub-path): use relative paths only, never a leading "/". 404.html lives in the repo root.
- NO inline <style>, NO style="" attributes, NO inline onclick="". CSS only in assets/css, JS only in assets/js.
- Shared header/footer are rendered by JS components, not copy-pasted into every page.
- All catalog data comes from data/*.json through the API layer (assets/js/api). Never hardcode books in HTML.
- Every API function is async and returns the same shape a REST endpoint would, so Django can replace it later by flipping one config flag.
- Cart, wishlist and mock auth use localStorage via assets/js/store modules, always wrapped in try/catch.
- JSON fields are snake_case and mirror future Django models.
- Semantic HTML, one <h1> per page, landmarks, WCAG 2.1 AA, visible focus states, alt text, labelled inputs, skip-to-content link, prefers-reduced-motion respected.
- BEM class names, mobile-first CSS using design tokens (CSS variables). JSDoc on exported JS functions. No leftover console.log, no console errors.
- Prices are always formatted by one shared ₹ formatter.

CONTENT RULES
- Use only real, existing books with correct authors. If unsure about a year, page count or publisher, set it to null. NEVER invent ISBNs.
- Write original descriptions; do not copy publisher blurbs or book text. No lorem ipsum.
- No hotlinked cover images. If a cover is missing or fails to load, use a CSS/JS generated cover placeholder (genre-coloured gradient with title and author).
- Prices, ratings and reviews are sample data: list this in docs/DATA_TODO.md, together with every field you were unsure about.

================================================================
2. CURRENT STATE OF THE REPO (inspect before changing anything)
================================================================
- index.html (~37 KB): home page with inline CSS/JS. Nav (Home, Featured Books, Categories, Contact), Login button opening a modal, a book-detail modal with "Add to Cart", four category buttons (Horror, Romance, Suspense, Comedy) driven by showCategory(), footer.
- book.html and booook.html: earlier prototypes with inline CSS. book.css and book.js are empty.
- About 50 JPG covers in the repo root with unclear names (atomic.jpg, c1-c5, f2-f6, h1-h15, l1-l6, s1-s6). The prefix seems to mean category (f=featured, h=horror, l=love, s=suspense, c=comedy); verify by reading the HTML.
- Existing catalog: featured (Atomic Habits, Thank You for Leaving, Rich Dad Poor Dad, Think Like a Monk, Ikigai, Deep Work); horror (Dracula, The Shining, IT, The Exorcist, Bird Box, The Ring, House of Leaves, Hell House, Ghost Story, The Mist, Salem's Lot, The Haunting, Mexican Gothic, The Stand); plus romance, suspense and comedy lists. Prices in ₹.
- .github/workflows/static.yml deploys the repo root to GitHub Pages on push to main. Keep it working.
- PRESERVE every existing book, title, price and image. Fix only obvious typos/capitalisation and list every change in docs/MIGRATION.md.

================================================================
3. TARGET FOLDER STRUCTURE (create exactly this)
================================================================
Bookstore/
  index.html                      (home)
  404.html
  README.md  .editorconfig  .prettierrc  robots.txt  sitemap.xml
  .github/ copilot-instructions.md (summarise sections 1 and 0 of this spec) + workflows/static.yml
  pages/
    shop.html  search.html  book.html(?slug=)  genres.html  genre.html(?slug=)
    themes.html  theme.html(?slug=)  real-world.html  authors.html  author.html(?slug=)
    collections.html  collection.html(?slug=)  bestsellers.html  new-arrivals.html
    blog.html  article.html(?slug=)  wishlist.html  cart.html  checkout.html  order-confirmation.html
    login.html  register.html  forgot-password.html  account.html  orders.html  track-order.html
    about.html  contact.html  faq.html  shipping-returns.html  privacy.html  terms.html
    _style-guide.html (temporary component showcase)
  assets/
    css/
      main.css (@imports everything in order)
      base/        tokens.css reset.css typography.css utilities.css
      layout/      container.css grid.css header.css footer.css sections.css
      components/  button card book-card book-cover badge form modal drawer tabs accordion carousel rating
                   breadcrumb pagination toast skeleton filters mega-menu quantity-stepper progress timeline table
      pages/       home.css shop.css book-detail.css cart.css checkout.css account.css (and others as needed)
    js/
      main.js      (boot: header, footer, toast host, cookie banner, back-to-top)
      config.js    (USE_MOCK_API, API_BASE_URL, CURRENCY, FREE_SHIPPING_THRESHOLD=499, BASE_PATH helper)
      api/         client.js books.api.js authors.api.js taxonomy.api.js reviews.api.js auth.api.js
                   cart.api.js orders.api.js content.api.js
      store/       cart.store.js wishlist.store.js auth.store.js recently-viewed.store.js preferences.store.js
      components/  header.js footer.js mega-menu.js mini-cart.js book-card.js book-cover.js rating-stars.js
                   toast.js modal.js drawer.js carousel.js tabs.js accordion.js pagination.js filters.js
                   breadcrumb.js quantity-stepper.js search-box.js newsletter.js cookie-banner.js
      pages/       one module per page (home.js, shop.js, book-detail.js, cart.js, checkout.js ...)
      utils/       format.js dom.js url.js storage.js validators.js debounce.js seo.js icons.js
    images/        books/covers/<slug>.jpg  authors/  banners/  brand/ (logo svg, favicon)  icons/sprite.svg
    fonts/
  data/  books.json authors.json genres.json themes.json collections.json reviews.json articles.json
         coupons.json faqs.json site.json
  docs/  PROJECT_SPEC.md PROGRESS.md MIGRATION.md DECISIONS.md DATA_TODO.md API_CONTRACT.md
         DJANGO_MIGRATION.md COMPONENTS.md
  legacy/  (old index.html, book.html, booook.html, book.css, book.js moved here)

================================================================
4. DESIGN SYSTEM
================================================================
Look: calm, premium, editorial, like a well-funded modern bookshop. Not childish, not cluttered.
- Tokens: paper background #FAF7F2, surface #FFFFFF, ink #1B1B1F, muted #5E5E66, primary deep ink-blue #1F2A44, accent warm gold #C8963E, success #2E7D5B, danger #B3382C, border #E6E0D6. Spacing scale 4/8/12/16/24/32/48/64/96, radii 4/8/12/20, shadows sm/md/lg, z-index scale, transition durations, breakpoints 480/768/1024/1280.
- Playfair Display headings with fluid clamp() sizes; Inter for UI/body; body line-height 1.6.
- Generous white space, soft shadows, 12px rounded cards, subtle hover lift on book cards, gold for highlights/CTAs, blue for primary buttons/header. Book covers use 2:3 ratio, object-fit cover, slight shadow.
- Every interactive element has hover, focus-visible, active and disabled states. Include skeleton loaders, empty states (illustration + CTA) and error states.
- Subtle motion only (150-250ms). Mobile-first; verify at 360, 768, 1024, 1440px with no horizontal scroll.

================================================================
5. GLOBAL LAYOUT (rendered by JS on every page)
================================================================
- Announcement bar (dismissible): "Free shipping on orders above ₹499 · Cash on Delivery available".
- Sticky header: SVG wordmark logo; search box with debounced live suggestions (books, authors, genres) and keyboard navigation (arrows, Enter, Esc); nav with a MEGA MENU: Genres, Themes & Niches, Real-World Books, Bestsellers, New Arrivals, Collections, Blog; icons for Wishlist (count badge), Account (dropdown: Login/Register or My Account/Orders/Logout), Cart (count badge, opens mini-cart drawer). Mobile: hamburger opens an accessible slide-in drawer with accordion sub-menus; search becomes an expandable bar.
- Footer: brand blurb, validated newsletter signup, link columns (Shop, Explore, Help, Company), contact info, payment icons (UPI, cards, COD), social icons, copyright.
- Globals: toast notifications, back-to-top button, cookie consent banner (choice stored), breadcrumbs on inner pages.

================================================================
6. PAGES AND FEATURES (all required)
================================================================
HOME (index.html): hero carousel (3 slides, autoplay with pause, dots, arrows, swipe) → trust strip (free shipping, easy returns, secure checkout, genuine books) → featured books → browse by genre tiles (icon + book count) → bestsellers with tabs (This week / This month / All time) → explore by theme chips (e.g. Grief & healing, Survival, Redemption) → real-world reads (biography, true crime, history, business) → new arrivals carousel → author spotlight → deal banner (coupon BOOK10) → curated collections → latest 3 reading guides → customer reviews → newsletter.

LISTING PAGES (shop, genre, theme, bestsellers, new-arrivals, collection, author, search): ONE shared listing engine (filters.js, pagination.js, pages/shop.js).
- Filters: genre, sub-genre/niche, theme, format (Paperback/Hardcover/eBook), price range slider, rating, language, availability, on sale.
- Sort: Relevance, Price low-high, Price high-low, Rating, Newest, Bestselling.
- Grid/List toggle, result count, active filter chips with "Clear all", pagination (12 per page).
- ALL filter/sort/page state lives in the URL query string (shareable links, working back button).
- Mobile: filters in a bottom drawer. Skeleton loaders; empty state with suggestions.
- Search: full-text over title, author, genre, theme, tags; "no results" shows popular searches.

BOOK DETAIL (pages/book.html?slug=): the most important page.
- Breadcrumbs; cover gallery (front + back/preview placeholders + click zoom); title, subtitle, author link, rating + count, badges (Bestseller, New, Staff Pick).
- Price block: price, struck MRP, discount %, savings. Format selector that updates price. Stock status. Quantity stepper.
- Buttons: Add to Cart, Buy Now, Add to Wishlist, Share (copy link + native share if available).
- Delivery estimator: 6-digit PIN input with validation and mock delivery date.
- Tabs: Description, Details (publisher, language, pages, year, ISBN only if known), About the Author, Themes & Reading Guide, Reviews.
- READING GUIDE panel (how users "know more about books"): genre and niche, themes (linked chips), mood, pace, reading level, "Who should read this", "If you liked X you'll like this", content notes, real-world connection (for non-fiction: what you can apply in real life).
- Reviews: rating distribution bars, filter by stars, sort, "Write a review" form (validated, saved to localStorage, mock).
- Sections: Similar books, More by this author, Recently viewed. Mobile: sticky bottom bar with price + Add to Cart.
- SEO: dynamic <title>, meta description, Open Graph and JSON-LD Book/Product schema via utils/seo.js.

DISCOVERY / KNOWLEDGE PAGES
- Genres hub: every genre with description, sub-genres, book count, top 4 picks. Genre page: intro (what it is, what to expect, where to start), sub-genre/niche chips, "Start here" picks for beginners, "Essential classics", then the listing engine.
- Themes & Niches hub: grid of themes and niches. Themes: Redemption, Grief & healing, Found family, Survival, Power & corruption, Identity, Coming of age, Love & heartbreak, Fear & the supernatural, Justice, Productivity & mindset, Money & investing. Niches: Gothic horror, Psychological thriller, Cosy mystery, Slow-burn romance, Folk horror, Dystopian, Indian mythology retellings, Stoicism, Minimalism. Each links to a theme page with an explainer + matching books.
- Real-World Books hub: Biography & Memoir, True Crime, History, Business & Finance, Self-Help & Psychology, Science & Technology, Politics & Society, Health & Wellness, Philosophy & Spirituality, Travel & Adventure. Each with a short intro and a "What you'll learn" line. Add a Fiction / Real-World toggle in the mega menu.
- Authors: A-Z index with search, author cards, bio, nationality, genres, books. Author page lists their books.
- Collections: curated lists such as "Books to read in the rain", "Start your self-improvement journey", "Scariest reads for Halloween", "Under ₹300", "Books that became movies", "Indian voices".
- Blog/reading guides: article cards with category filter, reading time, author. Article page links to mentioned books with add-to-cart cards. Write original 150-250 word articles (e.g. "How to pick your first horror novel", "5 books on building habits", "What is gothic fiction?").

WISHLIST: grid of saved books, remove, "Move to cart", "Add all to cart", empty state; header badge syncs across tabs via the storage event.

CART + MINI-CART: line items (cover, title, author, format, price, quantity stepper, remove, save for later); free-shipping progress bar; coupon field (BOOK10 = 10% off; WELCOME50 = ₹50 off above ₹399; invalid codes show errors); summary (subtotal, discount, shipping, total); estimated delivery; "You may also like". Mini-cart drawer in the header with quick quantity changes and Checkout/View Cart buttons. Persist in localStorage and survive corrupted data.

CHECKOUT (UI only, no real payment): 3-step stepper Address → Delivery → Payment with sticky order summary. Guest checkout or login prompt. Address form with full validation (name, 10-digit Indian mobile, 6-digit PIN, city, state dropdown of all Indian states/UTs, address); saved addresses for logged-in users. Delivery: Standard (free above threshold), Express, with estimated dates. Payment UI: UPI, Card (format check, never store card data), Net Banking, Cash on Delivery, with a clear "Demo mode: no real payment" notice. Place order → save mock order to localStorage → order-confirmation page with order ID, summary, "Track order" and "Continue shopping".

ACCOUNT AREA (mock auth in localStorage)
- login, register, forgot-password: validated forms, show/hide password, password-strength meter, inline errors, remember me, social login buttons (visual only, labelled "coming soon").
- account: sidebar layout with Profile, Addresses (add/edit/delete), Preferences (favourite genres), Change password.
- orders: list with status badges, order detail, reorder button, invoice placeholder.
- track-order: enter order ID → timeline (Placed → Packed → Shipped → Out for delivery → Delivered).
- Protected pages redirect to login and return the user after sign-in.

COMPANY / HELP: about (story, mission, stats, team), contact (validated form, FAQ preview, store info, map placeholder), faq (searchable grouped accordion), shipping-returns, privacy, terms, 404 (friendly, with search box and popular links).

================================================================
7. DATA MODEL (JSON now, Django models later)
================================================================
snake_case, integer ids, unique slug, ISO-8601 dates. Seed enough data for every page to feel real: at least 60 books (all existing ones + new), at least 8 genres with at least 4 books each, 15+ authors with short original bios, 12+ themes/niches, 8+ collections, 20+ reviews, 6+ articles, FAQs, 6+ coupons. Genres beyond the existing ones: Fantasy, Science Fiction, Historical Fiction, Literary Fiction, Classics, Indian Authors & Mythology, Young Adult, plus the real-world categories above.

Book: id, slug, title, subtitle, author_ids[], genre_id, subgenre_ids[], theme_ids[], tags[], description, price, mrp, currency, formats[{type, price, in_stock}], cover_image, rating_avg, rating_count, language, pages, publisher, published_year, isbn (nullable), is_bestseller, is_new, is_featured, is_staff_pick, in_stock, stock_qty, reading_guide{mood, pace, reading_level, who_should_read, content_notes[], real_world_takeaway, similar_book_ids[]}, created_at
Author: id, slug, name, bio, nationality, photo, genre_ids[]
Genre/Theme: id, slug, name, kind(genre|subgenre|niche|theme|real_world), parent_id, description, icon, color
Collection: id, slug, title, description, book_ids[], banner_image
Review: id, book_id, user_name, rating, title, body, created_at
Article: id, slug, title, excerpt, body_html, category, author_name, read_time_min, book_ids[], published_at
Coupon: code, type(percent|flat), value, min_order, description
User (mock): id, name, email, phone, password_hash (mock), addresses[], preferences{genre_ids[]}
Order (mock): id, order_number, user_id|null, items[], address, delivery_method, payment_method, totals, status, created_at

================================================================
8. BACKEND-READINESS (Django later)
================================================================
- All data access goes through assets/js/api/*.api.js. List functions return { results, count, next, previous }. Mock functions simulate 150-400ms latency and implement filtering, sorting, search and pagination.
- config.js has USE_MOCK_API = true. When false, client.js calls API_BASE_URL using fetch (headers + error handling written, untested).
- docs/API_CONTRACT.md documents every endpoint the frontend expects (method, path, query params, request body, sample response), e.g. GET /api/books/?genre=&theme=&q=&min_price=&max_price=&ordering=&page=, GET /api/books/{slug}/, GET /api/genres/, POST /api/auth/login/, POST /api/cart/items/, POST /api/orders/, GET /api/orders/{id}/.
- docs/DJANGO_MIGRATION.md maps each JSON file → Django model, each page → URL name + template, each shared component → template include.
- Forms use real name attributes and <form action method> so Django CSRF/form handling can be added later.

================================================================
9. EXECUTION PHASES (do all, in this order)
================================================================
PHASE 1 - Audit & restructure: inspect index.html, book.html, booook.html, book.css, book.js and all root images. Write an inventory of every book (title, price, category, image, description) in docs/MIGRATION.md. Create the full folder structure. `git mv` each cover into assets/images/books/covers/ renamed to its slug (record old → new names; flag uncertain image-to-title matches). Move the old html/css/js files into legacy/. Create .editorconfig, .prettierrc, README skeleton, docs files, .github/copilot-instructions.md. Keep static.yml working.
PHASE 2 - Design system & global layout: all base/layout/component CSS wired through main.css; sprite.svg with 30+ icons (search, cart, heart, user, menu, close, star, chevrons, truck, shield, refresh, book, filter, grid, list, check, alert, info, share, trash, edit, lock, eye, eye-off, mail, phone, map-pin, facebook, instagram, x, youtube); all shared JS components from section 3; pages/_style-guide.html showing every component and state; 404.html.
PHASE 3 - Data & API layer: all data/*.json (existing books + new ones, original descriptions and reading_guide for every book), config.js, api modules (mock), store modules (cart with coupons/totals, wishlist, auth, recently viewed, preferences; cross-tab sync, error handling), utils, docs/API_CONTRACT.md. Wire header search suggestions and cart/wishlist badges to real data.
PHASE 4 - Discovery pages: home, shop, search, book detail, genres + genre, themes + theme, real-world, authors + author, collections + collection, bestsellers, new arrivals, blog + article, wishlist.
PHASE 5 - Commerce: cart, mini-cart, checkout, order-confirmation. Test edge cases: empty cart, invalid coupon, quantity limits, corrupted storage, refresh mid-checkout.
PHASE 6 - Account & company pages: login, register, forgot-password, account, orders, track-order, about, contact, faq, shipping-returns, privacy, terms.
PHASE 7 - QA & polish: audit every page against section 10; fix broken links, console errors, alt text, heading order, contrast and layout bugs at 360/768/1024/1440px; verify keyboard navigation and focus traps in modals/drawers; verify all paths are relative for GitHub Pages sub-path hosting; check performance basics (lazy loading, image width/height, deferred module scripts); move _style-guide.html into docs/; add robots.txt and sitemap.xml; finish README.md (overview, how to run with Live Server, folder structure, how to add a book, how to change theme colours, how to switch to Django), docs/COMPONENTS.md and docs/DJANGO_MIGRATION.md.

================================================================
10. DEFINITION OF DONE
================================================================
- Every page listed in section 3 exists, is linked from the navigation or footer, and runs without console errors.
- No inline CSS/JS, no dead links, no lorem ipsum, no hardcoded catalog data in HTML.
- Every existing book and image from the old site appears in the new catalog.
- The full flow works end to end: browse → filter → book detail → add to cart → checkout → confirmation → track order; and register → login → wishlist → account.
- Responsive at 360/768/1024/1440px, keyboard-only usable, accessible (WCAG 2.1 AA), performant, SEO-ready (unique title/meta per page, Open Graph, JSON-LD).
- Pagination, filters, sort and search all work and are reflected in the URL.

START NOW with step 0: save this prompt to docs/PROJECT_SPEC.md, create docs/PROGRESS.md, then begin Phase 1.