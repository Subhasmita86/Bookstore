import { apiRequest } from './client.js';
import { readStorage, writeStorage } from '../utils/storage.js';

const KEY = 'book-heaven-orders';

/** List orders stored in this browser's demo session. */
export async function getOrders() {
  return apiRequest('orders/', {
    mock: async () => {
      const value = readStorage(KEY, []);
      const results = Array.isArray(value) ? value : [];
      return { results, count: results.length, next: null, previous: null };
    },
  });
}

/** Create a local demo order and return its generated order number. */
export async function createOrder(order) {
  return apiRequest('orders/', {
    method: 'POST',
    body: order,
    mock: async () => {
      const current = readStorage(KEY, []);
      const saved = { ...order, order_number: order.order_number || `BH-${Date.now().toString().slice(-8)}`, status: 'Placed', created_at: new Date().toISOString() };
      writeStorage(KEY, [...(Array.isArray(current) ? current : []), saved]);
      return saved;
    },
  });
}

/** Find a locally stored demo order by order number. */
export async function getOrder(orderNumber) {
  return apiRequest(`orders/${encodeURIComponent(orderNumber)}/`, {
    mock: async () => {
      const { results } = await getOrders();
      const order = results.find((item) => item.order_number === orderNumber);
      if (!order) throw new Error('No matching order was found in this browser.');
      return order;
    },
  });
}
