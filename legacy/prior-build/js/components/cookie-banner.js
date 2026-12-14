import { BASE_PATH } from '../config.js';
import { readStorage, writeStorage } from '../utils/storage.js';

/** Mount a dismissible local cookie notice when no choice is stored. */
export function mountCookieBanner(host = document.body) {
  const choice = readStorage('book-heaven-cookie-choice', null);
  if (choice) return;
  const banner = document.createElement('aside');
  banner.className = 'cookie-banner';
  banner.setAttribute('aria-label', 'Cookie notice');
  banner.innerHTML = `<p>This demo stores cart, wishlist, and preference data in your browser.</p><div class="cookie-banner__actions"><a href="${BASE_PATH}pages/privacy.html">Privacy details</a><button type="button" class="button button--accent" data-cookie-choice>Understood</button></div>`;
  banner.addEventListener('click', (event) => {
    if (!event.target.closest('[data-cookie-choice]')) return;
    writeStorage('book-heaven-cookie-choice', 'accepted');
    banner.remove();
  });
  host.append(banner);
}
