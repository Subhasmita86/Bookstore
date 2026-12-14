import { CURRENCY } from '../config.js';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: CURRENCY,
  maximumFractionDigits: 0,
});

/** Format a numeric amount as Indian rupees. */
export function formatPrice(amount) {
  return currencyFormatter.format(Number(amount) || 0);
}
