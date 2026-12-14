import { FREE_SHIPPING_THRESHOLD } from '../config.js';
import { readStorage, writeStorage } from '../utils/storage.js';

const KEY = 'book-heaven-cart';

/** Read the current validated cart lines. */
export function getCart() {
  const value = readStorage(KEY, []);
  return Array.isArray(value)
    ? value.filter((item) => item && Number.isInteger(item.book_id) && Number.isInteger(item.quantity) && item.quantity > 0)
    : [];
}

/** Add a book or increase its existing cart quantity. */
export function addToCart(book, quantity = 1) {
  const cart = getCart();
  const existing = cart.find((item) => item.book_id === book.id);
  if (existing) existing.quantity = Math.min(20, existing.quantity + Math.max(1, quantity));
  else {
    cart.push({
      book_id: book.id,
      slug: book.slug,
      title: book.title,
      author_name: book.author_name,
      price: book.price,
      cover_image: book.cover_image,
      quantity: Math.min(20, Math.max(1, quantity)),
    });
  }
  writeStorage(KEY, cart);
  window.dispatchEvent(new CustomEvent('cart:change', { detail: cart }));
  return cart;
}

/** Set an item's quantity, removing it when the requested quantity is zero. */
export function setCartQuantity(bookId, quantity) {
  const cart = getCart()
    .map((item) => (item.book_id === bookId ? { ...item, quantity: Math.min(20, Math.max(0, quantity)) } : item))
    .filter((item) => item.quantity > 0);
  writeStorage(KEY, cart);
  window.dispatchEvent(new CustomEvent('cart:change', { detail: cart }));
  return cart;
}

/** Remove one book from the cart. */
export function removeFromCart(bookId) {
  const cart = getCart().filter((item) => item.book_id !== bookId);
  writeStorage(KEY, cart);
  window.dispatchEvent(new CustomEvent('cart:change', { detail: cart }));
  return cart;
}

/** Calculate subtotal, free-shipping progress, and estimated shipping. */
export function getCartTotals() {
  const subtotal = getCart().reduce((sum, item) => sum + item.price * item.quantity, 0);
  const coupon = readStorage('book-heaven-coupon', null);
  const discount = !coupon || subtotal < Number(coupon.min_order || 0)
    ? 0
    : coupon.type === 'percent'
      ? Math.min(subtotal, Math.round((subtotal * Number(coupon.value || 0)) / 100))
      : coupon.type === 'flat'
        ? Math.min(subtotal, Number(coupon.value || 0))
        : 0;
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 49;
  return {
    subtotal,
    discount,
    shipping,
    total: Math.max(0, subtotal - discount) + shipping,
    free_shipping_threshold: FREE_SHIPPING_THRESHOLD,
  };
}
