import { BASE_PATH } from '../config.js';

/** Render the shared site footer and its main navigation groups. */
export function renderFooter(host) {
  host.innerHTML = `<footer class="site-footer">
    <div class="container">
      <div class="site-footer__grid">
        <section><h2>Book Heaven</h2><p>A calm place to find stories, ideas, and books worth returning to.</p><p>Thoughtful reads, delivered across India.</p></section>
        <section><h3>Shop</h3><ul><li><a href="${BASE_PATH}pages/shop.html">All books</a></li><li><a href="${BASE_PATH}pages/bestsellers.html">Bestsellers</a></li><li><a href="${BASE_PATH}pages/new-arrivals.html">New arrivals</a></li></ul></section>
        <section><h3>Explore</h3><ul><li><a href="${BASE_PATH}pages/genres.html">Genres</a></li><li><a href="${BASE_PATH}pages/authors.html">Authors</a></li><li><a href="${BASE_PATH}pages/blog.html">Reading guides</a></li></ul></section>
        <section><h3>Help</h3><ul><li><a href="${BASE_PATH}pages/faq.html">FAQs</a></li><li><a href="${BASE_PATH}pages/shipping-returns.html">Shipping & returns</a></li><li><a href="${BASE_PATH}pages/contact.html">Contact</a></li></ul></section>
      </div>
      <div class="site-footer__bottom"><p>UPI · Cards · Cash on Delivery</p><p>© 2026 Book Heaven · Demo storefront</p></div>
    </div>
  </footer>`;
}
