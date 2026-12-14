/** Update the current page title and description metadata. */
export function updateSEO({ title, description, canonicalURL } = {}) {
  if (title) document.title = title;
  if (description) {
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.append(meta);
    }
    meta.content = description;
  }
  if (canonicalURL) {
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.append(link);
    }
    link.href = canonicalURL;
  }
}

/** Add schema.org JSON-LD to the current document head. */
export function setStructuredData(value) {
  document.querySelector('[data-json-ld]')?.remove();
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.dataset.jsonLd = '';
  script.textContent = JSON.stringify(value);
  document.head.append(script);
}
