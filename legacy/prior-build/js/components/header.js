import { BASE_PATH } from '../config.js';
import { getCart } from '../store/cart.store.js';
import { getWishlist } from '../store/wishlist.store.js';
import { searchBooks } from '../api/books.api.js';
import { debounce } from '../utils/debounce.js';
import { escapeHTML } from '../utils/dom.js';
import { siteURL } from '../utils/url.js';

function cartCount() {
  return getCart().reduce((count, item) => count + item.quantity, 0);
}

/** Render the shared announcement, navigation, search, and account links. */
export function renderHeader(host) {
  host.innerHTML = `<div class="announcement">Free shipping on orders above ₹499 · Cash on Delivery available</div>
    <header class="site-header">
      <div class="site-header__inner container">
        <a class="brand" href="${BASE_PATH}index.html"><span class="brand__mark" aria-hidden="true">✦</span>Book Heaven</a>
        <form class="search-box" role="search" action="${BASE_PATH}pages/search.html" method="get">
          <label class="u-visually-hidden" for="site-search">Search books, authors, or genres</label>
          <input id="site-search" name="q" type="search" placeholder="Search books, authors, genres…" autocomplete="off" aria-controls="search-suggestions" aria-expanded="false">
          <div class="search-box__suggestions" id="search-suggestions" role="listbox"></div>
        </form>
        <nav class="site-nav" aria-label="Main navigation">
          <a href="${BASE_PATH}pages/shop.html">Shop</a><a href="${BASE_PATH}pages/genres.html">Genres</a>
          <a href="${BASE_PATH}pages/themes.html">Themes</a><a href="${BASE_PATH}pages/collections.html">Collections</a>
          <a href="${BASE_PATH}pages/about.html">About</a>
        </nav>
        <div class="header-actions">
          <a class="header-actions__link" href="${BASE_PATH}pages/wishlist.html">Wishlist <span class="count-badge" data-wishlist-count>${getWishlist().length}</span></a>
          <a class="header-actions__link" href="${BASE_PATH}pages/account.html">Account</a>
          <a class="header-actions__link" href="${BASE_PATH}pages/cart.html">Cart <span class="count-badge" data-cart-count>${cartCount()}</span></a>
        </div>
      </div>
    </header>`;

  const input = host.querySelector('#site-search');
  const suggestions = host.querySelector('#search-suggestions');
  const updateSuggestions = debounce(async () => {
    const query = input.value.trim();
    if (query.length < 2) {
      suggestions.innerHTML = '';
      suggestions.classList.remove('is-open');
      input.setAttribute('aria-expanded', 'false');
      return;
    }
    try {
      const books = await searchBooks(query);
      suggestions.innerHTML = books.map((book) =>
        `<a role="option" href="${siteURL('pages/book.html', { slug: book.slug })}">${escapeHTML(book.title)} <span class="u-muted">· ${escapeHTML(book.author_name)}</span></a>`,
      ).join('') || '<p class="u-muted">No matching books yet.</p>';
      suggestions.classList.add('is-open');
      input.setAttribute('aria-expanded', 'true');
    } catch {
      suggestions.innerHTML = '<p class="u-muted">Suggestions are temporarily unavailable.</p>';
      suggestions.classList.add('is-open');
      input.setAttribute('aria-expanded', 'true');
    }
  }, 220);
  input.addEventListener('input', updateSuggestions);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      suggestions.classList.remove('is-open');
      input.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('click', (event) => {
    if (!host.contains(event.target)) {
      suggestions.classList.remove('is-open');
      input.setAttribute('aria-expanded', 'false');
    }
  });
}

/** Keep header counters aligned after local or cross-tab store changes. */
export function bindHeaderCounts() {
  const refresh = () => {
    document.querySelectorAll('[data-cart-count]').forEach((node) => (node.textContent = String(cartCount())));
    document.querySelectorAll('[data-wishlist-count]').forEach((node) => (node.textContent = String(getWishlist().length)));
  };
  window.addEventListener('cart:change', refresh);
  window.addEventListener('wishlist:change', refresh);
  window.addEventListener('storage', refresh);
}
