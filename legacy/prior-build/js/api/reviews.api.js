import { apiRequest } from './client.js';
import { readStorage, writeStorage } from '../utils/storage.js';

const KEY = 'book-heaven-reviews';

/** Return sample and locally submitted reviews for one book. */
export async function getReviews(bookId) {
  return apiRequest(`reviews/?book=${encodeURIComponent(bookId)}`, {
    mock: async () => {
      const response = await fetch(new URL('../../../data/reviews.json', import.meta.url));
      if (!response.ok) throw new Error('Could not load review data.');
      const seeded = await response.json();
      const local = readStorage(KEY, []);
      const results = [...seeded, ...(Array.isArray(local) ? local : [])].filter((review) => review.book_id === Number(bookId));
      return { results, count: results.length, next: null, previous: null };
    },
  });
}

/** Validate and store a demo review in this browser. */
export async function createReview(review) {
  return apiRequest('reviews/', {
    method: 'POST',
    body: review,
    mock: async () => {
      const rating = Number(review.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !review.title?.trim() || !review.body?.trim()) {
        throw new Error('Enter a review title, a review, and a rating from 1 to 5.');
      }
      const current = readStorage(KEY, []);
      const item = { ...review, id: Date.now(), rating, created_at: new Date().toISOString() };
      writeStorage(KEY, [...(Array.isArray(current) ? current : []), item]);
      return item;
    },
  });
}
