import { BASE_PATH } from '../config.js';
import { formatPrice } from '../utils/format.js';
import { escapeHTML } from '../utils/dom.js';

/** Build a catalog card without embedding book data in page markup. */
export function bookCard(book) {
  const cover = book.cover_image
    ? `<img class="book-card__cover" src="${BASE_PATH}${escapeHTML(book.cover_image)}" alt="Cover of ${escapeHTML(book.title)}" loading="lazy" width="360" height="540">`
    : `<span class="book-cover-placeholder"><strong>${escapeHTML(book.title)}</strong><span>${escapeHTML(book.author_name)}</span></span>`;
  return `<article class="book-card">
    <a class="book-card__cover-link" href="${BASE_PATH}pages/book.html?slug=${encodeURIComponent(book.slug)}" aria-label="View ${escapeHTML(book.title)}">${cover}</a>
    <div class="book-card__body">
      <h3 class="book-card__title"><a href="${BASE_PATH}pages/book.html?slug=${encodeURIComponent(book.slug)}">${escapeHTML(book.title)}</a></h3>
      <p class="book-card__author">${escapeHTML(book.author_name)}</p>
      <p class="book-card__price">${formatPrice(book.price)}</p>
      <div class="book-card__actions">
        <button class="button button--secondary" type="button" data-add-cart="${book.id}">Add to cart</button>
        <button class="button button--secondary" type="button" data-toggle-wishlist="${book.id}" aria-label="Save ${escapeHTML(book.title)} to wishlist">♡</button>
      </div>
    </div>
  </article>`;
}
