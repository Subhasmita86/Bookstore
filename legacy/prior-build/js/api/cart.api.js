import { apiRequest } from './client.js';
import { addToCart, getCart, getCartTotals, removeFromCart, setCartQuantity } from '../store/cart.store.js';

/** Return the current local demo cart as an API response. */
export async function fetchCart() {
  return apiRequest('cart/', { mock: async () => ({ results: getCart(), count: getCart().length, totals: getCartTotals() }) });
}

/** Add a catalog item to the mock cart. */
export async function addCartItem(book, quantity = 1) {
  return apiRequest('cart/items/', { method: 'POST', body: { book_id: book.id, quantity }, mock: async () => addToCart(book, quantity) });
}

/** Update or remove a local cart line. */
export async function updateCartItem(bookId, quantity) {
  return apiRequest(`cart/items/${bookId}/`, {
    method: quantity ? 'PATCH' : 'DELETE',
    body: { quantity },
    mock: async () => quantity ? setCartQuantity(bookId, quantity) : removeFromCart(bookId),
  });
}
