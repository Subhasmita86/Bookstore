import { getBooks, getBook } from './api/books.api.js';
import { renderFooter } from './components/footer.js';
import { bindHeaderCounts, renderHeader } from './components/header.js';
import { bookCard } from './components/book-card.js';
import { addToCart, getCart, getCartTotals, removeFromCart, setCartQuantity } from './store/cart.store.js';
import { getWishlist, toggleWishlist } from './store/wishlist.store.js';
import { readStorage, writeStorage } from './utils/storage.js';
import { formatPrice } from './utils/format.js';
import { escapeHTML } from './utils/dom.js';
import { BASE_PATH } from './config.js';
import { login, register } from './api/auth.api.js';
import { mountCookieBanner } from './components/cookie-banner.js';
import { setStructuredData, updateSEO } from './utils/seo.js';

const pageTitles = {
  shop: 'Shop all books',
  search: 'Search books',
  genres: 'Browse by genre',
  genre: 'Explore a genre',
  themes: 'Explore by theme',
  theme: 'Books by theme',
  'real-world': 'Real-world reads',
  authors: 'Authors',
  author: 'Books by author',
  collections: 'Curated collections',
  collection: 'Collection',
  bestsellers: 'Bestsellers',
  'new-arrivals': 'New arrivals',
  blog: 'Reading guides',
  article: 'Reading guide',
  wishlist: 'Your wishlist',
  cart: 'Your cart',
  checkout: 'Checkout',
  'order-confirmation': 'Order received',
  login: 'Welcome back',
  register: 'Create your account',
  'forgot-password': 'Reset your password',
  account: 'Your account',
  orders: 'Your orders',
  'track-order': 'Track an order',
  about: 'Our story',
  contact: 'Contact Book Heaven',
  faq: 'Frequently asked questions',
  'shipping-returns': 'Shipping & returns',
  privacy: 'Privacy policy',
  terms: 'Terms of use',
  'not-found': 'We could not find that page',
};
let catalogCache = [];

function toast(message) {
  const host = document.querySelector('[data-toast-host]');
  if (!host) return;
  const item = document.createElement('div');
  item.className = 'toast';
  item.setAttribute('role', 'status');
  item.textContent = message;
  host.append(item);
  window.setTimeout(() => item.remove(), 3200);
}

function emptyState(title, message, href = `${BASE_PATH}pages/shop.html`, label = 'Explore books') {
  return `<section class="empty-state"><h2>${escapeHTML(title)}</h2><p>${escapeHTML(message)}</p><a class="button" href="${href}">${escapeHTML(label)}</a></section>`;
}

async function loadBooks(params = {}) {
  const response = await getBooks({ page_size: 100, ...params });
  return response.results;
}

function renderHome(books) {
  const featured = books.filter((book) => book.is_featured).slice(0, 6);
  const popular = books.filter((book) => book.is_bestseller).slice(0, 4);
  const latest = books.slice(-4).reverse();
  return `<div class="home-sections">
    <section class="hero" aria-labelledby="home-title">
      <div><p class="card__eyebrow">A thoughtful independent bookshop</p>
        <h1 id="home-title">Stories and ideas worth keeping.</h1>
        <p>Find your next page-turner, revisit a classic, or follow a question somewhere new.</p>
        <div class="hero__actions"><a class="button button--accent" href="${BASE_PATH}pages/shop.html">Explore all books</a><a class="button button--secondary" href="${BASE_PATH}pages/genres.html">Browse genres</a></div>
      </div>
    </section>
    <section class="trust-strip" aria-label="Shopping benefits">
      <div class="trust-strip__item"><strong>Free delivery</strong><br><span class="u-muted">On orders over ₹499</span></div>
      <div class="trust-strip__item"><strong>Easy returns</strong><br><span class="u-muted">A little more peace of mind</span></div>
      <div class="trust-strip__item"><strong>Secure checkout</strong><br><span class="u-muted">Demo storefront, no real payment</span></div>
      <div class="trust-strip__item"><strong>Reader-first</strong><br><span class="u-muted">Curated with care</span></div>
    </section>
    <section class="section" aria-labelledby="featured-title"><div class="section__heading"><div><p class="card__eyebrow">A good place to begin</p><h2 id="featured-title">Featured reads</h2></div><a href="${BASE_PATH}pages/shop.html">See everything</a></div><div class="book-grid">${featured.map(bookCard).join('')}</div></section>
    <section class="section" aria-labelledby="genres-title"><div class="section__heading"><div><p class="card__eyebrow">Follow your curiosity</p><h2 id="genres-title">Browse by genre</h2></div><a href="${BASE_PATH}pages/genres.html">All genres</a></div><div class="chip-list"><a class="chip" href="${BASE_PATH}pages/genre.html?slug=horror">Horror</a><a class="chip" href="${BASE_PATH}pages/genre.html?slug=romance">Romance</a><a class="chip" href="${BASE_PATH}pages/genre.html?slug=suspense">Mystery & suspense</a><a class="chip" href="${BASE_PATH}pages/genre.html?slug=fantasy">Fantasy</a><a class="chip" href="${BASE_PATH}pages/genre.html?slug=science-fiction">Science fiction</a><a class="chip" href="${BASE_PATH}pages/real-world.html">Real-world reads</a></div></section>
    <section class="section" aria-labelledby="bestsellers-title"><div class="section__heading"><div><p class="card__eyebrow">Reader favourites</p><h2 id="bestsellers-title">Bestsellers</h2></div><a href="${BASE_PATH}pages/bestsellers.html">View bestsellers</a></div><div class="book-grid">${popular.map(bookCard).join('')}</div></section>
    <section class="home-deal"><div><p class="card__eyebrow">A little something for your next read</p><h2>Take 10% off with BOOK10</h2><p>Use the demo coupon in your cart. No payment is collected.</p></div><a class="button" href="${BASE_PATH}pages/shop.html">Find a book</a></section>
    <section class="section" aria-labelledby="new-title"><div class="section__heading"><div><p class="card__eyebrow">Just added</p><h2 id="new-title">New arrivals</h2></div><a href="${BASE_PATH}pages/new-arrivals.html">See new arrivals</a></div><div class="book-grid">${latest.map(bookCard).join('')}</div></section>
    <section class="section"><div class="section__heading"><div><p class="card__eyebrow">Read a little deeper</p><h2>Explore our reading guides</h2></div><a href="${BASE_PATH}pages/blog.html">All guides</a></div><p class="u-muted">Practical starting points for choosing a genre, finding your next book, and getting more from what you read.</p><a class="button button--secondary" href="${BASE_PATH}pages/blog.html">Browse reading guides</a></section>
  </div>`;
}

async function renderListing(page, books) {
  const params = new URLSearchParams(window.location.search);
  const query = params.get('q') || '';
  const selectedGenre = params.get('genre');
  const minPrice = Number(params.get('min_price') || 0);
  const maxPrice = Number(params.get('max_price') || Number.MAX_SAFE_INTEGER);
  const minimumRating = Number(params.get('rating') || 0);
  const genreResponse = await fetch(new URL('../../data/genres.json', import.meta.url));
  if (!genreResponse.ok) throw new Error('Could not load genres.');
  const genres = await genreResponse.json();
  let title = pageTitles[page] || 'Books';
  if (page === 'search') title = query ? `Search results for “${query}”` : 'Search books';
  let filtered = books;
  if (page === 'bestsellers') filtered = books.filter((book) => book.is_bestseller);
  if (page === 'new-arrivals') filtered = books.filter((book) => book.is_new);
  if (page === 'search' && query) {
    const term = query.toLocaleLowerCase();
    filtered = books.filter((book) =>
      [book.title, book.author_name, book.description, ...book.tags].join(' ').toLocaleLowerCase().includes(term),
    );
  }
  const genreSlug = params.get('slug') || selectedGenre;
  if (genreSlug) {
    const genre = genres.find((item) => item.slug === genreSlug);
    if (genre) {
      filtered = filtered.filter((book) => book.genre_id === genre.id);
      title = genre.name;
    }
  }
  filtered = filtered.filter((book) => book.price >= minPrice && book.price <= maxPrice && book.rating_avg >= minimumRating);
  const sort = params.get('ordering') || '';
  if (sort === 'price') filtered.sort((a, b) => a.price - b.price);
  if (sort === '-price') filtered.sort((a, b) => b.price - a.price);
  if (sort === '-rating') filtered.sort((a, b) => b.rating_avg - a.rating_avg);
  if (sort === 'newest') filtered.sort((a, b) => b.id - a.id);
  if (sort === 'bestselling') filtered.sort((a, b) => Number(b.is_bestseller) - Number(a.is_bestseller));
  const resultCount = filtered.length;
  const pageSize = 12;
  const requestedPage = Math.max(1, Number(params.get('page')) || 1);
  const pageCount = Math.max(1, Math.ceil(resultCount / pageSize));
  const currentPage = Math.min(requestedPage, pageCount);
  const visibleBooks = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pageLink = (targetPage) => {
    const next = new URLSearchParams(params);
    next.set('page', String(targetPage));
    return `?${next.toString()}`;
  };
  const selectedGenreId = genres.find((item) => item.slug === genreSlug)?.id ?? selectedGenre ?? '';
  const currentFilters = [
    query ? `Search: ${query}` : '',
    selectedGenreId ? genres.find((genre) => String(genre.id) === String(selectedGenreId))?.name || '' : '',
    params.has('min_price') ? `From ${formatPrice(minPrice)}` : '',
    params.has('max_price') ? `To ${formatPrice(maxPrice)}` : '',
    minimumRating ? `${minimumRating}+ stars` : '',
  ].filter(Boolean);
  return `<header class="section__heading"><div><p class="card__eyebrow">Find something to take home</p><h1 class="page-title">${escapeHTML(title)}</h1><p class="u-muted">${filtered.length} books</p></div></header>
    <form class="listing-toolbar" action="" method="get">
      ${page === 'search' ? `<label class="form-field">Search<input name="q" type="search" value="${escapeHTML(query)}" placeholder="Title, author, or topic"></label>` : ''}
      ${genreSlug ? `<input type="hidden" name="slug" value="${escapeHTML(genreSlug)}">` : `<label>Genre <select name="genre"><option value="">All genres</option>${genres.map((genre) => `<option value="${genre.id}" ${String(selectedGenreId) === String(genre.id) ? 'selected' : ''}>${escapeHTML(genre.name)}</option>`).join('')}</select></label>`}
      <label>From ₹ <input name="min_price" type="number" min="0" value="${params.get('min_price') || ''}" inputmode="numeric"></label>
      <label>To ₹ <input name="max_price" type="number" min="0" value="${params.get('max_price') || ''}" inputmode="numeric"></label>
      <label>Rating <select name="rating"><option value="">Any</option>${[3,4,5].map((rating) => `<option value="${rating}" ${minimumRating === rating ? 'selected' : ''}>${rating}+ stars</option>`).join('')}</select></label>
      <label>Sort by <select name="ordering" data-sort-books><option value="">Relevance</option><option value="price" ${sort === 'price' ? 'selected' : ''}>Price: low to high</option><option value="-price" ${sort === '-price' ? 'selected' : ''}>Price: high to low</option><option value="-rating" ${sort === '-rating' ? 'selected' : ''}>Rating</option><option value="newest" ${sort === 'newest' ? 'selected' : ''}>Newest</option><option value="bestselling" ${sort === 'bestselling' ? 'selected' : ''}>Bestselling</option></select></label>
      <button class="button button--secondary" type="submit">Apply filters</button>
    </form>
    ${currentFilters.length ? `<div class="chip-list" aria-label="Active filters">${currentFilters.map((filter) => `<span class="chip">${escapeHTML(filter)}</span>`).join('')}<a class="chip" href="${BASE_PATH}pages/${page === 'search' ? 'search' : 'shop'}.html">Clear all</a></div>` : ''}
    ${resultCount ? `<div class="book-grid">${visibleBooks.map(bookCard).join('')}</div><nav class="pagination" aria-label="Catalog pages">${currentPage > 1 ? `<a class="button button--secondary" href="${pageLink(currentPage - 1)}">Previous</a>` : ''}<span>Page ${currentPage} of ${pageCount}</span>${currentPage < pageCount ? `<a class="button button--secondary" href="${pageLink(currentPage + 1)}">Next</a>` : ''}</nav>` : emptyState('No books found', 'Try another search or browse our full catalog.')}`;
}

async function renderBookDetail() {
  const slug = new URLSearchParams(window.location.search).get('slug');
  if (!slug) return `<h1>Book details</h1>${emptyState('Choose a book', 'Open a book from the catalog to view its details.')}`;
  const book = await getBook(slug);
  updateSEO({ title: `${book.title} — Book Heaven`, description: book.description });
  setStructuredData({
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: book.title,
    author: book.author_names.map((name) => ({ '@type': 'Person', name })),
    offers: { '@type': 'Offer', priceCurrency: 'INR', price: book.price, availability: 'https://schema.org/InStock' },
  });
  const image = book.cover_image
    ? `<img class="book-card__cover" src="${BASE_PATH}${escapeHTML(book.cover_image)}" alt="Cover of ${escapeHTML(book.title)}" width="360" height="540">`
    : `<div class="book-cover-placeholder"><strong>${escapeHTML(book.title)}</strong><span>${escapeHTML(book.author_name)}</span></div>`;
  return `<p><a href="${BASE_PATH}pages/shop.html">Shop</a> / ${escapeHTML(book.title)}</p>
    <section class="card book-detail">
      <div class="book-card__cover-link">${image}</div>
      <div><p class="card__eyebrow">Book Heaven pick</p><h1>${escapeHTML(book.title)}</h1>
        <p>By ${escapeHTML(book.author_name)}</p><p aria-label="Rating ${book.rating_avg.toFixed(1)} out of 5">★ ${book.rating_avg.toFixed(1)} / 5 <span class="u-muted">(${book.rating_count} sample reviews)</span></p>
        <p>${escapeHTML(book.description)}</p><p><strong>${formatPrice(book.price)}</strong> <span class="u-muted">Paperback · Demo price</span></p>
        <p class="u-muted">Publisher, publication year, page count, and ISBN are not yet verified.</p>
        <div class="hero__actions"><button class="button" type="button" data-add-cart="${book.id}">Add to cart</button><button class="button button--secondary" type="button" data-toggle-wishlist="${book.id}">Add to wishlist</button></div>
        <section class="section"><h2>Reading guide</h2><p><strong>Mood:</strong> ${escapeHTML(book.reading_guide.mood)} · <strong>Pace:</strong> ${escapeHTML(book.reading_guide.pace)}</p><p>${escapeHTML(book.reading_guide.who_should_read)}</p></section>
      </div>
    </section>`;
}

function renderCart() {
  const cart = getCart();
  if (!cart.length) return `<h1>Your cart</h1>${emptyState('Your cart is waiting for a story', 'Add a book and it will appear here.')}`;
  const { subtotal, shipping, free_shipping_threshold, discount, total } = getCartTotals();
  const coupon = readStorage('book-heaven-coupon', null);
  const lines = cart.map((item) => `<article class="card cart-line">
    <h2><a href="${BASE_PATH}pages/book.html?slug=${encodeURIComponent(item.slug)}">${escapeHTML(item.title)}</a></h2>
    <p>${escapeHTML(item.author_name)} · ${formatPrice(item.price)}</p>
    <div class="hero__actions"><button class="button button--secondary" data-quantity="${item.book_id}" data-delta="-1" aria-label="Decrease quantity">−</button><span>Qty ${item.quantity}</span><button class="button button--secondary" data-quantity="${item.book_id}" data-delta="1" aria-label="Increase quantity">+</button><button class="button button--secondary" data-remove-cart="${item.book_id}">Remove</button></div>
  </article>`).join('');
  const left = Math.max(0, free_shipping_threshold - subtotal);
  return `<h1>Your cart</h1><div class="home-sections">${lines}<section class="card"><h2>Order summary</h2><p>Subtotal: <strong>${formatPrice(subtotal)}</strong></p>${discount ? `<p>Discount (${escapeHTML(coupon.code)}): −${formatPrice(discount)} <button class="button button--secondary" type="button" data-clear-coupon>Remove</button></p>` : ''}<p>Shipping: ${shipping ? formatPrice(shipping) : 'Free'}</p><p>${left ? `Add ${formatPrice(left)} for free shipping.` : 'Your order qualifies for free shipping.'}</p><p>Total: <strong>${formatPrice(total)}</strong></p>
    <form class="hero__actions" action="" method="post" data-coupon-form><label class="form-field">Coupon code<input name="coupon" autocomplete="off" required></label><button class="button button--secondary" type="submit">Apply coupon</button></form>
    <a class="button" href="${BASE_PATH}pages/checkout.html">Continue to checkout</a></section></div>`;
}

async function renderWishlist(books) {
  const ids = getWishlist();
  const saved = books.filter((book) => ids.includes(book.id));
  if (!saved.length) return `<h1>Your wishlist</h1>${emptyState('Your wishlist is empty', 'Save books as you browse and collect your next reads here.')}`;
  return `<h1>Your wishlist</h1><div class="book-grid">${saved.map(bookCard).join('')}</div>`;
}

async function renderGenres() {
  const response = await fetch(new URL('../../data/genres.json', import.meta.url));
  if (!response.ok) throw new Error('Could not load genres.');
  const genres = await response.json();
  return `<p class="card__eyebrow">Browse by mood or subject</p><h1>Genres for every kind of reader</h1><div class="book-grid">${genres.map((genre) => `<article class="card"><p class="card__eyebrow">${escapeHTML(genre.kind.replace('_', ' '))}</p><h2>${escapeHTML(genre.name)}</h2><p>${escapeHTML(genre.description)}</p><a class="button button--secondary" href="${BASE_PATH}pages/genre.html?slug=${encodeURIComponent(genre.slug)}">Explore ${escapeHTML(genre.name)}</a></article>`).join('')}</div>`;
}

async function renderAuthors() {
  const response = await fetch(new URL('../../data/authors.json', import.meta.url));
  if (!response.ok) throw new Error('Could not load authors.');
  const authors = await response.json();
  const slug = new URLSearchParams(window.location.search).get('slug');
  const selected = authors.find((author) => author.slug === slug);
  if (selected) {
    const books = await loadBooks();
    const related = books.filter((book) => book.author_ids.includes(selected.id));
    return `<p><a href="${BASE_PATH}pages/authors.html">Authors</a> / ${escapeHTML(selected.name)}</p><h1>${escapeHTML(selected.name)}</h1><p>${escapeHTML(selected.bio)}</p><p class="u-muted">${escapeHTML(selected.nationality)}</p><div class="book-grid">${related.map(bookCard).join('')}</div>`;
  }
  return `<p class="card__eyebrow">The people behind the pages</p><h1>Authors</h1><div class="book-grid">${authors.map((author) => `<article class="card"><h2><a href="${BASE_PATH}pages/author.html?slug=${encodeURIComponent(author.slug)}">${escapeHTML(author.name)}</a></h2><p>${escapeHTML(author.bio)}</p><a href="${BASE_PATH}pages/author.html?slug=${encodeURIComponent(author.slug)}">Explore books</a></article>`).join('')}</div>`;
}

async function renderThemes(books) {
  const response = await fetch(new URL('../../data/themes.json', import.meta.url));
  if (!response.ok) throw new Error('Could not load theme data.');
  const themes = await response.json();
  const slug = new URLSearchParams(window.location.search).get('slug');
  const selected = themes.find((theme) => theme.slug === slug);
  if (!selected) {
    return `<p class="card__eyebrow">Ideas that connect books</p><h1>Themes & niches</h1><div class="book-grid">${themes.map((theme) => `<article class="card"><h2><a href="${BASE_PATH}pages/theme.html?slug=${encodeURIComponent(theme.slug)}">${escapeHTML(theme.name)}</a></h2><p>${escapeHTML(theme.description)}</p><a href="${BASE_PATH}pages/theme.html?slug=${encodeURIComponent(theme.slug)}">Explore this theme</a></article>`).join('')}</div>`;
  }
  const words = `${selected.name} ${selected.slug}`.toLocaleLowerCase().split(/[\s&-]+/).filter((word) => word.length > 3);
  const matching = books.filter((book) => words.some((word) => `${book.tags.join(' ')} ${book.description}`.toLocaleLowerCase().includes(word)));
  return `<p><a href="${BASE_PATH}pages/themes.html">Themes</a> / ${escapeHTML(selected.name)}</p><p class="card__eyebrow">A reading path</p><h1>${escapeHTML(selected.name)}</h1><p>${escapeHTML(selected.description)}</p>${matching.length ? `<div class="book-grid">${matching.map(bookCard).join('')}</div>` : emptyState('No matching titles yet', 'Browse the full catalog to find your next read.')}`;
}

async function renderCollections(books) {
  const response = await fetch(new URL('../../data/collections.json', import.meta.url));
  if (!response.ok) throw new Error('Could not load collection data.');
  const collections = await response.json();
  const slug = new URLSearchParams(window.location.search).get('slug');
  const selected = collections.find((collection) => collection.slug === slug);
  if (selected) {
    const items = books.filter((book) => selected.book_ids.includes(book.id));
    return `<p><a href="${BASE_PATH}pages/collections.html">Collections</a> / ${escapeHTML(selected.title)}</p><p class="card__eyebrow">Curated for readers</p><h1>${escapeHTML(selected.title)}</h1><p>${escapeHTML(selected.description)}</p>${items.length ? `<div class="book-grid">${items.map(bookCard).join('')}</div>` : emptyState('This collection is being curated', 'Check back as more books are verified.')}`;
  }
  return `<p class="card__eyebrow">A collection for every mood</p><h1>Curated collections</h1><div class="book-grid">${collections.map((collection) => `<article class="card"><h2><a href="${BASE_PATH}pages/collection.html?slug=${encodeURIComponent(collection.slug)}">${escapeHTML(collection.title)}</a></h2><p>${escapeHTML(collection.description)}</p><a href="${BASE_PATH}pages/collection.html?slug=${encodeURIComponent(collection.slug)}">Browse collection</a></article>`).join('')}</div>`;
}

async function renderArticles(books) {
  const response = await fetch(new URL('../../data/articles.json', import.meta.url));
  if (!response.ok) throw new Error('Could not load reading guides.');
  const articles = await response.json();
  const slug = new URLSearchParams(window.location.search).get('slug');
  const selected = articles.find((article) => article.slug === slug);
  if (selected) {
    const related = books.filter((book) => selected.book_ids.includes(book.id));
    document.title = `${selected.title} — Book Heaven`;
    return `<article class="container--narrow"><p><a href="${BASE_PATH}pages/blog.html">Reading guides</a> / ${escapeHTML(selected.category)}</p><p class="card__eyebrow">${escapeHTML(selected.category)} · ${selected.read_time_min} min read</p><h1>${escapeHTML(selected.title)}</h1><p class="u-muted">By ${escapeHTML(selected.author_name)}</p><div class="u-flow">${selected.body_html}</div><h2>Books mentioned</h2><div class="book-grid">${related.map(bookCard).join('')}</div></article>`;
  }
  return `<p class="card__eyebrow">Read with curiosity</p><h1>Reading guides</h1><div class="book-grid">${articles.map((article) => `<article class="card"><p class="card__eyebrow">${escapeHTML(article.category)} · ${article.read_time_min} min</p><h2><a href="${BASE_PATH}pages/article.html?slug=${encodeURIComponent(article.slug)}">${escapeHTML(article.title)}</a></h2><p>${escapeHTML(article.excerpt)}</p><a href="${BASE_PATH}pages/article.html?slug=${encodeURIComponent(article.slug)}">Read guide</a></article>`).join('')}</div>`;
}

async function renderFAQs() {
  const response = await fetch(new URL('../../data/faqs.json', import.meta.url));
  if (!response.ok) throw new Error('Could not load FAQs.');
  const faqs = await response.json();
  return `<p class="card__eyebrow">A few useful answers</p><h1>Frequently asked questions</h1><div class="home-sections">${faqs.map((faq) => `<details class="card"><summary><strong>${escapeHTML(faq.question)}</strong></summary><p>${escapeHTML(faq.answer)}</p></details>`).join('')}</div>`;
}

async function renderAccountPage(page) {
  const user = (await import('./store/auth.store.js')).getCurrentUser();
  if (!user) return `<section class="card container--narrow"><h1>Sign in to continue</h1><p>This area is stored locally for the demo.</p><a class="button" href="${BASE_PATH}pages/login.html?next=${encodeURIComponent(`${BASE_PATH}pages/${page}.html`)}">Sign in</a><p><a href="${BASE_PATH}pages/register.html">Create a demo account</a></p></section>`;
  if (page === 'orders') {
    const orders = readStorage('book-heaven-orders', []);
    const validOrders = Array.isArray(orders) ? orders : [];
    return `<h1>Your demo orders</h1>${validOrders.length ? `<div class="home-sections">${validOrders.map((order) => `<article class="card"><h2>${escapeHTML(order.order_number)}</h2><p>Status: ${escapeHTML(order.status)}</p><p>${order.items.length} book(s)</p><a href="${BASE_PATH}pages/track-order.html?order=${encodeURIComponent(order.order_number)}">Track order</a></article>`).join('')}</div>` : emptyState('No orders yet', 'Demo purchases will appear in this browser.')}`;
  }
  return `<h1>Your account</h1><section class="card"><p>Signed in as <strong>${escapeHTML(user.name)}</strong></p><p>${escapeHTML(user.email)}</p><p><a href="${BASE_PATH}pages/orders.html">View orders</a></p><button class="button button--secondary" type="button" data-logout>Sign out</button></section>`;
}

async function renderAccountForm(page) {
  const isRegister = page === 'register';
  const isForgot = page === 'forgot-password';
  const title = pageTitles[page];
  if (isForgot) return `<section class="card container--narrow"><h1>${title}</h1><form class="form-stack" action="" method="post" data-contact-form><label class="form-field">Email address<input name="email" type="email" required autocomplete="email"></label><button class="button" type="submit">Request demo reset</button></form><p><a href="${BASE_PATH}pages/login.html">Return to login</a></p></section>`;
  return `<section class="card container--narrow"><h1>${title}</h1><form class="form-stack" action="" method="post" data-auth-form="${isRegister ? 'register' : 'login'}">${isRegister ? '<label class="form-field">Full name<input name="name" autocomplete="name" required></label>' : ''}<label class="form-field">Email address<input name="email" type="email" autocomplete="email" required></label><label class="form-field">Password<input name="password" type="password" minlength="8" autocomplete="${isRegister ? 'new-password' : 'current-password'}" required></label>${isRegister ? '<p class="u-muted">Demo only: do not reuse a real password.</p>' : '<p><a href="../pages/forgot-password.html">Forgot password?</a></p>'}<button class="button" type="submit">${isRegister ? 'Create demo account' : 'Sign in'}</button></form><p>${isRegister ? 'Already have an account?' : 'New to Book Heaven?'} <a href="${BASE_PATH}pages/${isRegister ? 'login' : 'register'}.html">${isRegister ? 'Sign in' : 'Create an account'}</a></p></section>`;
}

async function renderOrderConfirmation() {
  const orderNumber = new URLSearchParams(window.location.search).get('order');
  const orders = readStorage('book-heaven-orders', []);
  const order = Array.isArray(orders) ? orders.find((item) => item.order_number === orderNumber) : null;
  if (!order) return `<h1>Order confirmation</h1>${emptyState('No demo order found', 'This order may have been cleared from this browser.')}`;
  return `<section class="card container--narrow"><p class="card__eyebrow">Demo order · no payment collected</p><h1>Thank you, ${escapeHTML(order.customer_name || 'reader')}.</h1><p>Your demo order number is <strong>${escapeHTML(order.order_number)}</strong>.</p><p>Status: ${escapeHTML(order.status)}</p><h2>Order summary</h2><ul>${order.items.map((item) => `<li>${escapeHTML(item.title)} × ${item.quantity}</li>`).join('')}</ul><a class="button" href="${BASE_PATH}pages/track-order.html?order=${encodeURIComponent(order.order_number)}">Track this order</a></section>`;
}

async function renderOrdersTracking(page) {
  const orderNumber = new URLSearchParams(window.location.search).get('order');
  const orders = readStorage('book-heaven-orders', []);
  const order = Array.isArray(orders) ? orders.find((item) => item.order_number === orderNumber) : null;
  if (page === 'orders') return renderAccountPage(page);
  return `  <section class="card container--narrow"><h1>Track a demo order</h1><form class="hero__actions" action="" method="get"><label class="form-field">Order number<input name="order" value="${escapeHTML(orderNumber || '')}" required></label><button class="button" type="submit">Find order</button></form>${order ? `<h2>${escapeHTML(order.order_number)}</h2><p>Current status: ${escapeHTML(order.status)}</p><ol><li>Placed</li><li>Packed (demo)</li><li>Shipped (demo)</li><li>Out for delivery (demo)</li><li>Delivered (demo)</li></ol>` : orderNumber ? '<p>No matching order exists in this browser.</p>' : ''}</section>`;
}

function renderSimplePage(page) {
  const title = pageTitles[page] || 'Book Heaven';
  const copy = {
    themes: 'Explore books through ideas such as grief and healing, survival, identity, redemption, and belonging.',
    'real-world': 'Browse biography, history, business, psychology, and other books rooted in real people and ideas.',
    collections: 'Browse thoughtful lists for rainy days, new habits, under ₹300, and readers looking for Indian voices.',
    blog: 'Original reading guides to help you choose a genre, find a starting point, and make room for a new favourite.',
    about: 'Book Heaven is a reader-first bookstore built around discovery, clear recommendations, and a welcoming reading community.',
    contact: 'Send our team a note about an order, a book suggestion, or a question about the shop.',
    faq: 'Orders are currently part of a demo storefront. No real payment is collected and no physical order is placed.',
    'shipping-returns': 'This is a demo shopping experience. Delivery dates and return information are illustrative only.',
    privacy: 'This frontend stores demo cart and wishlist choices in your browser. Do not enter sensitive personal or payment information.',
    terms: 'Book Heaven is currently a frontend demonstration. Checkout does not create a real purchase.',
    'not-found': 'The link may have changed, or the page may not exist. You can search the catalog or return to the shop.',
    theme: 'Explore the books connected with this idea and follow related topics into the catalog.',
    collection: 'A reader-focused list of books selected around a shared mood or question.',
    article: 'A practical guide to finding a book that fits your curiosity and your reading mood.',
    author: 'Explore books by this author in the Book Heaven catalog.',
    'forgot-password': 'Password recovery is a visual demo and is not connected to a real account service.',
    account: 'Account features are a local demo and should not be used for real personal information.',
    orders: 'Orders placed during this demo appear only in local browser storage.',
  }[page] || 'Discover books, stories, and ideas with Book Heaven.';
  const action = page === 'not-found' ? `${BASE_PATH}index.html` : `${BASE_PATH}pages/shop.html`;
  const label = page === 'not-found' ? 'Return home' : 'Browse books';
  return `<section class="card container--narrow"><p class="card__eyebrow">Book Heaven</p><h1>${escapeHTML(title)}</h1><p>${escapeHTML(copy)}</p><a class="button" href="${action}">${label}</a></section>`;
}

async function renderCheckout() {
  const cart = getCart();
  if (!cart.length) return `<h1>Checkout</h1>${emptyState('Your cart is empty', 'Add a book before starting checkout.')}`;
  return `<h1>Checkout</h1><p class="card">Demo mode: no real payment will be collected. Do not use real card details.</p>
    <form class="card form-stack" action="" method="post" data-checkout-form>
      <h2>Delivery details</h2>
      <label class="form-field">Full name<input name="name" autocomplete="name" required></label>
      <label class="form-field">Email<input name="email" type="email" autocomplete="email" required></label>
      <label class="form-field">Mobile number<input name="phone" inputmode="numeric" pattern="[0-9]{10}" maxlength="10" required></label>
      <label class="form-field">Address<textarea name="address" autocomplete="street-address" required></textarea></label>
      <label class="form-field">City<input name="city" autocomplete="address-level2" required></label>
      <label class="form-field">State or union territory<select name="state" required><option value="">Select a state</option>${['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry'].map((state) => `<option>${state}</option>`).join('')}</select></label>
      <label class="form-field">PIN code<input name="postal_code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required></label>
      <label class="form-field">Payment method<select name="payment_method" required><option value="cod">Cash on Delivery</option><option value="upi">UPI (demo)</option><option value="card">Card (demo only)</option></select></label>
      <p>Order total: <strong>${formatPrice(getCartTotals().total)}</strong></p>
      <button class="button" type="submit">Place demo order</button>
    </form>`;
}

async function renderPage() {
  const host = document.querySelector('[data-page-content]');
  const page = document.body.dataset.page || 'home';
  try {
    const books = await loadBooks();
    catalogCache = books;
    let markup;
    if (page === 'home') markup = renderHome(books);
    else if (['shop', 'search', 'bestsellers', 'new-arrivals'].includes(page)) markup = await renderListing(page, books);
    else if (page === 'genre') markup = await renderListing('shop', books);
    else if (page === 'book') markup = await renderBookDetail();
    else if (page === 'cart') markup = renderCart();
    else if (page === 'wishlist') markup = await renderWishlist(books);
    else if (page === 'genres') markup = await renderGenres();
    else if (page === 'authors') markup = await renderAuthors();
    else if (page === 'author') markup = await renderAuthors();
    else if (page === 'themes' || page === 'theme') markup = await renderThemes(books);
    else if (page === 'collections' || page === 'collection') markup = await renderCollections(books);
    else if (page === 'blog' || page === 'article') markup = await renderArticles(books);
    else if (page === 'faq') markup = await renderFAQs();
    else if (page === 'checkout') markup = await renderCheckout();
    else if (page === 'order-confirmation') markup = await renderOrderConfirmation();
    else if (page === 'orders' || page === 'account') markup = await renderAccountPage(page);
    else if (page === 'track-order') markup = await renderOrdersTracking(page);
    else if (page === 'login' || page === 'register' || page === 'forgot-password') markup = await renderAccountForm(page);
    else markup = renderSimplePage(page);
    host.innerHTML = markup;
    if (pageTitles[page] && page !== 'book') document.title = `${pageTitles[page]} — Book Heaven`;
    bindInteractions(host);
  } catch (error) {
    host.innerHTML = `<section class="empty-state"><h1>We could not load this page</h1><p>${escapeHTML(error.message)}</p><a class="button" href="${BASE_PATH}index.html">Return home</a></section>`;
  }
}

function bindInteractions(host) {
  host.addEventListener('click', async (event) => {
    const addButton = event.target.closest('[data-add-cart]');
    const wishButton = event.target.closest('[data-toggle-wishlist]');
    const quantityButton = event.target.closest('[data-quantity]');
    const removeButton = event.target.closest('[data-remove-cart]');
    const clearCouponButton = event.target.closest('[data-clear-coupon]');
    const logoutButton = event.target.closest('[data-logout]');
    try {
      if (addButton) {
        const book = catalogCache.find((item) => item.id === Number(addButton.dataset.addCart));
        if (book) {
          addToCart(book);
          toast(`${book.title} added to your cart.`);
        }
      } else if (wishButton) {
        const ids = toggleWishlist(Number(wishButton.dataset.toggleWishlist));
        toast(ids.includes(Number(wishButton.dataset.toggleWishlist)) ? 'Saved to your wishlist.' : 'Removed from your wishlist.');
        if (document.body.dataset.page === 'wishlist') await renderPage();
      } else if (quantityButton) {
        const item = getCart().find((line) => line.book_id === Number(quantityButton.dataset.quantity));
        if (item) setCartQuantity(item.book_id, item.quantity + Number(quantityButton.dataset.delta));
        await renderPage();
      } else if (removeButton) {
        removeFromCart(Number(removeButton.dataset.removeCart));
        await renderPage();
      } else if (clearCouponButton) {
        writeStorage('book-heaven-coupon', null);
        await renderPage();
      } else if (logoutButton) {
        const { clearCurrentUser } = await import('./store/auth.store.js');
        clearCurrentUser();
        window.location.href = `${BASE_PATH}index.html`;
      }
    } catch (error) {
      toast(error.message);
    }
  });
  host.addEventListener('change', (event) => {
    if (event.target.matches('[data-sort-books]')) {
      const params = new URLSearchParams(window.location.search);
      params.set('ordering', event.target.value);
      window.location.search = params.toString();
    }
  });
  host.addEventListener('submit', async (event) => {
    if (event.target.matches('[data-coupon-form]')) {
      event.preventDefault();
      const code = new FormData(event.target).get('coupon').toString().trim().toUpperCase();
      const response = await fetch(new URL('../../data/coupons.json', import.meta.url));
      if (!response.ok) throw new Error('Coupon data is unavailable.');
      const coupons = await response.json();
      const coupon = coupons.find((item) => item.code === code);
      if (!coupon || getCartTotals().subtotal < coupon.min_order) return toast('That coupon is not valid for this cart.');
      writeStorage('book-heaven-coupon', { code: coupon.code, type: coupon.type, value: coupon.value, min_order: coupon.min_order });
      toast(`${code} applied to this demo order.`);
      await renderPage();
    }
    if (event.target.matches('[data-checkout-form]')) {
      event.preventDefault();
      const formData = new FormData(event.target);
      const orderNumber = `BH-${Date.now().toString().slice(-8)}`;
      const order = {
        order_number: orderNumber,
        items: getCart(),
        customer_name: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        address: {
          line: formData.get('address'),
          city: formData.get('city'),
          state: formData.get('state'),
          postal_code: formData.get('postal_code'),
        },
        payment_method: formData.get('payment_method'),
        totals: getCartTotals(),
        coupon: readStorage('book-heaven-coupon', null),
        status: 'Placed',
        created_at: new Date().toISOString(),
      };
      const orders = readStorage('book-heaven-orders', []);
      writeStorage('book-heaven-orders', [...(Array.isArray(orders) ? orders : []), order]);
      writeStorage('book-heaven-cart', []);
      writeStorage('book-heaven-coupon', null);
      window.location.href = `${BASE_PATH}pages/order-confirmation.html?order=${encodeURIComponent(orderNumber)}`;
    }
    if (event.target.matches('[data-auth-form]')) {
      event.preventDefault();
      const formData = new FormData(event.target);
      const credentials = Object.fromEntries(formData.entries());
      try {
        if (event.target.dataset.authForm === 'register') await register(credentials);
        else await login(credentials);
        const next = new URLSearchParams(window.location.search).get('next');
        window.location.href = next || `${BASE_PATH}pages/account.html`;
      } catch (error) {
        toast(error.message);
      }
    }
    if (event.target.matches('[data-contact-form]')) {
      event.preventDefault();
      toast('This demo form is ready for a backend connection; no message was sent.');
    }
  });
  host.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.classList.contains('book-card__cover')) return;
    const placeholder = document.createElement('span');
    placeholder.className = 'book-cover-placeholder';
    placeholder.textContent = image.alt.replace(/^Cover of /, '');
    image.replaceWith(placeholder);
  }, true);
}

const headerHost = document.querySelector('[data-site-header]');
const footerHost = document.querySelector('[data-site-footer]');
if (headerHost) renderHeader(headerHost);
if (footerHost) renderFooter(footerHost);
bindHeaderCounts();
window.addEventListener('store:error', (event) => toast(event.detail.message));
mountCookieBanner();
const backToTop = document.createElement('button');
backToTop.type = 'button';
backToTop.className = 'back-to-top';
backToTop.textContent = 'Back to top';
backToTop.setAttribute('aria-label', 'Back to top');
backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
document.body.append(backToTop);
window.addEventListener('scroll', () => backToTop.classList.toggle('is-visible', window.scrollY > 500), { passive: true });
renderPage();
window.addEventListener('storage', () => renderPage());
