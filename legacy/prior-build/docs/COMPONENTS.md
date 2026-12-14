# Component catalogue

The shared storefront shell is rendered by `assets/js/components/header.js` and `footer.js`. The catalog card is produced by `book-card.js`; the site-level controller in `assets/js/main.js` currently connects catalog views, cart, wishlist, checkout, and global notifications.

| Component | Current responsibility | Accessibility notes |
|---|---|---|
| Header and search | Shared relative navigation, query form, debounced title/author suggestions, cart and wishlist counts | Search has a visible label, listbox suggestions, Escape dismissal, and `aria-expanded` |
| Footer | Shared shop, discovery, and help links | Semantic footer and grouped navigation |
| Book card | Local cover or generated placeholder, title, author, price, add-to-cart and wishlist actions | Cover alt text and descriptive wishlist label |
| Buttons and forms | Shared visual states and labelled controls | Native buttons, form labels, required/pattern validation |
| Toast host | Announces cart, wishlist, and storage feedback | `aria-live="polite"` and status role |
| Empty state | Explains no-result and empty cart/wishlist cases with an action | Heading and clear navigation link |
| Listing toolbar | Shareable query parameters and price sort | Native GET form and select |
| Cart and checkout | Browser-local demo cart, shipping estimate, validated checkout, confirmation flow | No real card data requested or stored |

CSS is loaded from `assets/css/main.css` in token, reset, typography, utility, layout, component, and page order. Motion is reduced when `prefers-reduced-motion` is enabled. The temporary style guide is `pages/_style-guide.html` until the final QA phase.
