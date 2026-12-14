import { BASE_PATH } from '../config.js';

/** Return a reference to a symbol in the shared local icon sprite. */
export function icon(name, className = '') {
  const classAttribute = className ? ` class="${className}"` : '';
  return `<svg${classAttribute} aria-hidden="true" focusable="false"><use href="${BASE_PATH}assets/images/icons/sprite.svg#icon-${name}"></use></svg>`;
}
