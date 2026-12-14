import { apiRequest } from './client.js';

let booksPromise;
let authorsPromise;

async function loadJSON(file) {
  const response = await fetch(new URL(`../../../data/${file}.json`, import.meta.url));
  if (!response.ok) throw new Error(`Could not load catalog data: ${file}.json`);
  return response.json();
}

async function catalog() {
  booksPromise ??= loadJSON('books');
  authorsPromise ??= loadJSON('authors');
  const [books, authors] = await Promise.all([booksPromise, authorsPromise]);
  const authorById = new Map(authors.map((author) => [author.id, author]));
  return books.map((book) => ({
    ...book,
    subtitle: null,
    subgenre_ids: [],
    theme_ids: [],
    author_names: book.author_ids.map((id) => authorById.get(id)?.name).filter(Boolean),
    author_name: book.author_ids.map((id) => authorById.get(id)?.name).filter(Boolean).join(', ') || 'Author details to be confirmed',
    mrp: Math.round(book.price * 1.15),
    currency: 'INR',
    formats: [{ type: 'Paperback', price: book.price, in_stock: true }],
    rating_avg: 4.2 + ((book.id % 7) / 10),
    rating_count: 18 + book.id * 3,
    language: 'English',
    pages: null,
    publisher: null,
    published_year: null,
    isbn: null,
    is_bestseller: book.id % 4 === 0,
    is_new: book.id > 55,
    is_staff_pick: book.is_featured === true,
    in_stock: true,
    stock_qty: 8 + (book.id % 20),
    reading_guide: {
      mood: 'Thought-provoking',
      pace: 'Steady',
      reading_level: 'General readers',
      who_should_read: 'Readers curious about this subject and its ideas.',
      content_notes: [],
      real_world_takeaway: '',
      similar_book_ids: [],
    },
  }));
}

/** Return a paginated, searchable catalog matching REST list response shape. */
export async function getBooks(filters = {}) {
  return apiRequest('books/', {
    mock: async () => {
      const { q = '', genre, min_price, max_price, ordering = 'relevance', page = 1, page_size = 12 } = filters;
      const search = String(q).trim().toLocaleLowerCase();
      let results = await catalog();
      if (search) {
        results = results.filter((book) =>
          [book.title, book.author_name, book.description, ...book.tags]
            .join(' ')
            .toLocaleLowerCase()
            .includes(search),
        );
      }
      if (genre) results = results.filter((book) => String(book.genre_id) === String(genre));
      if (min_price !== undefined) results = results.filter((book) => book.price >= Number(min_price));
      if (max_price !== undefined) results = results.filter((book) => book.price <= Number(max_price));
      if (ordering === 'price') results.sort((a, b) => a.price - b.price);
      if (ordering === '-price') results.sort((a, b) => b.price - a.price);
      if (ordering === '-rating') results.sort((a, b) => b.rating_avg - a.rating_avg);
      if (ordering === 'title') results.sort((a, b) => a.title.localeCompare(b.title));
      const count = results.length;
      const currentPage = Math.max(1, Number(page) || 1);
      const pageSize = Math.max(1, Number(page_size) || 12);
      results = results.slice((currentPage - 1) * pageSize, currentPage * pageSize);
      return {
        results,
        count,
        next: currentPage * pageSize < count ? currentPage + 1 : null,
        previous: currentPage > 1 ? currentPage - 1 : null,
      };
    },
  });
}

/** Retrieve one catalog item by its unique slug. */
export async function getBook(slug) {
  return apiRequest(`books/${encodeURIComponent(slug)}/`, {
    mock: async () => {
      const book = (await catalog()).find((item) => item.slug === slug);
      if (!book) throw new Error(`Book not found: ${slug}`);
      return book;
    },
  });
}

/** Return a small set of title and author suggestions for live search. */
export async function searchBooks(query) {
  const { results } = await getBooks({ q: query, page_size: 6 });
  return results;
}
