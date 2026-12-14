(function () {
  "use strict";

  var api = window.BookHeavenAPI;
  var booksBySlug = {};
  var currentBook = null;
  var cartState = null;
  var wishlistIds = {};

  function notify(message) {
    if (window.BookHeavenToast) window.BookHeavenToast(message);
  }

  async function loadStoreSettings() {
    var settings = await api.get("site/");
    document.querySelectorAll(".footer-description").forEach(function (description) {
      if (settings.description) description.textContent = settings.description;
    });
    if (pageName() === "contact.html") {
      var main = document.querySelector("#main-content");
      var details = main && Array.from(main.querySelectorAll("p")).find(function (paragraph) {
        return paragraph.textContent.indexOf("Contact details and service hours") !== -1;
      });
      if (details) {
        var contacts = [];
        if (settings.contact_email) {
          contacts.push('<a href="mailto:' + encodeURIComponent(settings.contact_email) + '">' +
            escapeHtml(settings.contact_email) + "</a>");
        }
        if (settings.phone) {
          contacts.push('<a href="tel:' + encodeURIComponent(settings.phone) + '">' +
            escapeHtml(settings.phone) + "</a>");
        }
        if (settings.address) contacts.push(escapeHtml(settings.address));
        details.innerHTML = contacts.length
          ? contacts.join(" · ")
          : "Contact details and service hours are not available.";
      }
    }
    return settings;
  }

  function pageName() {
    return window.location.pathname.split("/").pop();
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[character];
    });
  }

  function slugFromImage(card) {
    var image = card.querySelector("img");
    if (!image) return "";
    var path = new URL(image.src, window.location.href).pathname;
    return path.split("/").pop().replace(/\.[^.]+$/, "");
  }

  function normalizedTitle(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function bookForCard(card) {
    var title = card.querySelector(".book-card__title, h2, h3");
    var titleValue = title ? title.textContent.trim() : "";
    var imageSlug = slugFromImage(card);
    var book = booksBySlug[imageSlug];
    if (book) return book;
    var normalized = normalizedTitle(titleValue);
    return Object.keys(booksBySlug).map(function (slug) {
      return booksBySlug[slug];
    }).find(function (candidate) {
      return normalizedTitle(candidate.title) === normalized;
    }) || null;
  }

  function detailHref(slug) {
    var rootPage = window.location.pathname.indexOf("/pages/") === -1;
    return (rootPage ? "pages/" : "") + "book-detail.html?slug=" + encodeURIComponent(slug);
  }

  function formatPrice(value) {
    return "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value);
  }

  function setBadges(cartCount, wishlistCount) {
    document.querySelectorAll("[data-cart-count]").forEach(function (badge) {
      badge.textContent = String(cartCount);
    });
    document.querySelectorAll("[data-wishlist-count]").forEach(function (badge) {
      badge.textContent = String(wishlistCount);
    });
  }

  function renderBookCard(book) {
    var link = detailHref(book.slug);
    var authors = (book.authors || []).join(", ") || "Book Heaven";
    var cover = book.cover_image || "";
    var saved = Boolean(wishlistIds[book.id]);
    return '<article class="book-card" data-book-id="' + book.id + '" data-book-slug="' + escapeHtml(book.slug) + '">' +
      '<div class="book-card__media"><a href="' + link + '">' +
      (cover ? '<img class="book-card__cover" src="' + escapeHtml(cover) + '" alt="' + escapeHtml(book.title) + ' cover" loading="lazy">' :
        '<div class="book-card__cover cover-placeholder" aria-label="Cover unavailable"></div>') +
      '</a></div><div class="book-card__body"><h3 class="book-card__title"><a href="' + link + '">' +
      escapeHtml(book.title) + '</a></h3><p class="book-card__author">' + escapeHtml(authors) +
      '</p><div class="price-line"><b class="price">' + formatPrice(book.price) +
      '</b></div><div class="book-card__buttons"><button type="button" data-wishlist data-book-id="' +
      book.id + '" aria-label="Save ' + escapeHtml(book.title) + '" aria-pressed="' + saved +
      '"' + (saved ? ' class="book-card__heart active"' : ' class="book-card__heart"') +
      '><i class="fa-regular fa-heart"></i></button>' +
      '<button class="button button-small" type="button" data-add-cart data-book-id="' + book.id +
      '">Add to bag</button></div></div></article>';
  }

  function bindBookCard(card, book) {
    if (!book) return;
    card.dataset.bookId = String(book.id);
    card.dataset.bookSlug = book.slug;
    card.querySelectorAll("a").forEach(function (link) {
      link.href = detailHref(book.slug);
    });
    var title = card.querySelector(".book-card__title, h2, h3");
    if (title && !title.querySelector("a")) {
      var link = document.createElement("a");
      link.href = detailHref(book.slug);
      link.textContent = title.textContent.trim();
      title.textContent = "";
      title.appendChild(link);
    }
    card.querySelectorAll(".price").forEach(function (price) {
      price.textContent = formatPrice(book.price);
    });
    var image = card.querySelector("img");
    if (image && book.cover_image) {
      image.src = book.cover_image;
      image.alt = book.title + " cover";
    }
    card.querySelectorAll("[data-add-cart], [data-wishlist]").forEach(function (button) {
      button.dataset.bookId = String(book.id);
    });
    var wishButton = card.querySelector("[data-wishlist]");
    if (wishButton && wishlistIds[book.id]) {
      wishButton.classList.add("active");
      wishButton.setAttribute("aria-pressed", "true");
    }
  }

  function renderBookList(container, books) {
    if (!container) return;
    if (!books.length) {
      container.innerHTML = '<div class="empty-state"><h2>No books found</h2><p>Try a different search or browse the full collection.</p></div>';
      return;
    }
    container.innerHTML = books.map(renderBookCard).join("");
  }

  function renderWishlistBooks(container, books) {
    renderBookList(container, books);
    if (!container || !books.length) return;
    container.querySelectorAll(".book-card").forEach(function (card) {
      var actions = card.querySelector(".book-card__buttons");
      if (!actions) return;
      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button button-outline button-small";
      remove.dataset.wishlistRemove = "true";
      remove.textContent = "Remove";
      actions.appendChild(remove);
    });
  }

  function renderAuthorList(container, authors) {
    if (!container) return;
    container.innerHTML = authors.length ? authors.map(function (author) {
      var link = "author.html?slug=" + encodeURIComponent(author.slug);
      return '<article class="author-card card"><h2><a href="' + link + '">' +
        escapeHtml(author.name) + '</a></h2><p>' + escapeHtml(author.bio || "") +
        '</p><a href="' + link + '">View author</a></article>';
    }).join("") : '<div class="empty-state"><h2>No authors found</h2><p>Try another search.</p></div>';
  }

  function renderAuthorDirectory(main, authors) {
    if (!main) return;
    var nav = main.querySelector('[aria-label="Jump to author initial"]');
    var groups = {};
    authors.forEach(function (author) {
        var initial = (author.name || "").trim().charAt(0).toUpperCase() || "#";
        if (!groups[initial]) groups[initial] = [];
        groups[initial].push(author);
    });
    var initials = Object.keys(groups).sort();
    if (nav) {
        nav.hidden = !initials.length;
        nav.innerHTML = initials.map(function (initial) {
          return '<a class="chip" href="#author-' + encodeURIComponent(initial) + '">' +
            escapeHtml(initial) + "</a>";
        }).join("");
    }
    main.querySelectorAll("section.section").forEach(function (section) { section.remove(); });
    initials.forEach(function (initial) {
        var section = document.createElement("section");
        section.className = "section";
        section.innerHTML = '<h2 id="author-' + escapeHtml(initial) + '">' +
          escapeHtml(initial) + '</h2><div class="grid-3" data-author-results></div>';
        main.appendChild(section);
        renderAuthorList(section.querySelector("[data-author-results]"), groups[initial]);
    });
    if (!initials.length) {
        var empty = document.createElement("p");
        empty.className = "empty-state";
        empty.textContent = "No authors found. Try another search.";
        main.appendChild(empty);
    }
  }

  function setResultCount(count) {
    var status = document.querySelector(".listing-toolbar > .muted");
    if (status) status.textContent = "Showing " + count + (count === 1 ? " book" : " books");
  }

  function shopQueryBase() {
    var current = new URLSearchParams(window.location.search);
    var query = new URLSearchParams();
    ["q", "theme", "collection"].forEach(function (key) {
      if (current.has(key)) query.set(key, current.get(key));
    });
    return query;
  }

  async function loadShopListing(syncFromUrl) {
    var main = document.querySelector("#main-content");
    var grid = main && main.querySelector("[data-book-grid]");
    if (!grid) return;
    var sidebar = main.querySelector(".filter-sidebar");
    var params = new URLSearchParams(window.location.search);
    var genres = [];
    var genreChecks = sidebar ? sidebar.querySelectorAll(".filter-group:first-of-type input[type=checkbox]") : [];

    if (genreChecks.length) {
      var genreData = await api.get("genres/?kind=genre&page_size=100");
      genres = genreData.results || [];
      if (syncFromUrl) {
        genreChecks.forEach(function (input) {
          var label = input.closest("label");
          var name = label ? label.textContent.trim() : "";
          input.checked = params.getAll("genre").some(function (slug) {
            var entry = genres.find(function (genre) { return genre.slug === slug; });
            return entry && normalizedTitle(entry.name) === normalizedTitle(name);
          });
        });
      }
    }

    var groups = sidebar ? sidebar.querySelectorAll(".filter-group") : [];
    var minInput = groups[1] && groups[1].querySelector('input[type="number"]');
    var maxInput = groups[1] && groups[1].querySelectorAll('input[type="number"]')[1];
    var priceRange = groups[1] && groups[1].querySelector('input[type="range"]');
    var sort = main.querySelector(".listing-toolbar select");
    if (syncFromUrl && minInput) minInput.value = params.get("min_price") || "";
    if (syncFromUrl && maxInput) maxInput.value = params.get("max_price") || "";
    if (syncFromUrl && priceRange && params.has("max_price")) priceRange.value = params.get("max_price");
    if (syncFromUrl && sort) {
      var ordering = params.get("ordering");
      sort.value = ordering === "price" ? "Price: low to high" :
        ordering === "-price" ? "Price: high to low" :
          ordering === "-created_at" ? "Newest" :
            ordering === "title" ? "Relevance" : "Relevance";
    }

    var base = shopQueryBase();
    if (minInput && minInput.value) base.set("min_price", minInput.value);
    if (maxInput && maxInput.value) base.set("max_price", maxInput.value);
    var orderingValue = sort && sort.value === "Price: low to high" ? "price" :
      sort && sort.value === "Price: high to low" ? "-price" :
        sort && sort.value === "Newest" ? "-created_at" : "";
    if (orderingValue) base.set("ordering", orderingValue);
    else base.delete("ordering");

    var selectedGenres = [];
    genreChecks.forEach(function (input) {
      if (!input.checked) return;
      var label = input.closest("label");
      var name = label ? normalizedTitle(label.textContent) : "";
      var match = genres.find(function (genre) {
        return normalizedTitle(genre.name) === name ||
          normalizedTitle(genre.name).indexOf(name) !== -1 ||
          name.indexOf(normalizedTitle(genre.name)) !== -1;
      });
      if (match) selectedGenres.push(match.slug);
    });
    var queries = selectedGenres.length ? selectedGenres.map(function (slug) {
      var query = new URLSearchParams(base);
      query.set("genre", slug);
      query.set("page_size", "100");
      return api.get("books/?" + query.toString());
    }) : [api.get("books/?" + new URLSearchParams(base).toString() +
      (base.toString() ? "&" : "") + "page_size=100")];
    var responses = await Promise.all(queries);
    var uniqueBooks = {};
    responses.forEach(function (response) {
      (response.results || []).forEach(function (book) { uniqueBooks[book.id] = book; });
    });
    var books = Object.keys(uniqueBooks).map(function (id) { return uniqueBooks[id]; });
    var localFilters = sidebar ? Array.from(sidebar.querySelectorAll(".filter-group")) : [];
    var availability = localFilters[4] && localFilters[4].querySelectorAll('input[type="checkbox"]');
    if (availability && availability[0] && availability[0].checked) {
      books = books.filter(function (book) { return book.in_stock; });
    }
    if (availability && availability[1] && availability[1].checked) {
      books = books.filter(function (book) {
        return book.compare_at_price != null && book.compare_at_price > book.price;
      });
    }
    renderBookList(grid, books);
    setResultCount(books.length);

    var url = new URL(window.location.href);
    ["genre", "min_price", "max_price", "ordering"].forEach(function (key) {
      url.searchParams.delete(key);
    });
    selectedGenres.forEach(function (slug) { url.searchParams.append("genre", slug); });
    if (minInput && minInput.value) url.searchParams.set("min_price", minInput.value);
    if (maxInput && maxInput.value) url.searchParams.set("max_price", maxInput.value);
    if (orderingValue) url.searchParams.set("ordering", orderingValue);
    window.history.replaceState(null, "", url.toString());
  }

  function bindShopControls() {
    var main = document.querySelector("#main-content");
    var sidebar = main && main.querySelector(".filter-sidebar");
    if (!main || !sidebar) return;
    var priceInputs = sidebar.querySelectorAll('.filter-group:nth-of-type(2) input[type="number"]');
    var priceRange = sidebar.querySelector('.filter-group:nth-of-type(2) input[type="range"]');
    var sort = main.querySelector(".listing-toolbar select");

    sidebar.addEventListener("change", function (event) {
      var group = event.target.closest(".filter-group");
      var heading = group && group.querySelector("h3");
      if (heading && (heading.textContent.indexOf("Format") !== -1 ||
          heading.textContent.indexOf("Reader rating") !== -1)) {
        if (event.target.checked) {
          notify(heading.textContent.indexOf("Format") !== -1
            ? "The catalog API does not provide book format data."
            : "The catalog API does not provide book rating filters.");
        }
        return;
      }
      if (event.target === priceRange && priceInputs[1]) priceInputs[1].value = priceRange.value;
      loadShopListing().catch(function (error) { notify(error.message); });
    });
    sidebar.querySelectorAll("[data-filter-open]").forEach(function (button) {
      button.addEventListener("click", function () { sidebar.classList.add("open"); });
    });
    sidebar.querySelectorAll("[data-filter-close]").forEach(function (button) {
      button.addEventListener("click", function () { sidebar.classList.remove("open"); });
    });
    var openButton = main.querySelector("[data-filter-open]");
    if (openButton) openButton.addEventListener("click", function () { sidebar.classList.add("open"); });
    var closeButton = sidebar.querySelector("[data-filter-close]");
    if (closeButton) closeButton.addEventListener("click", function () { sidebar.classList.remove("open"); });
    var clearButton = Array.from(sidebar.querySelectorAll("button")).find(function (button) {
      return button.textContent.toLowerCase().indexOf("clear all filters") !== -1;
    });
    if (clearButton) clearButton.addEventListener("click", function () {
      sidebar.querySelectorAll('input[type="checkbox"]').forEach(function (input) { input.checked = false; });
      if (priceInputs[0]) priceInputs[0].value = "";
      if (priceInputs[1]) priceInputs[1].value = "";
      if (priceRange) priceRange.value = priceRange.min;
      if (sort) sort.value = "Relevance";
      loadShopListing().catch(function (error) { notify(error.message); });
    });
    main.querySelectorAll("[data-view]").forEach(function (button) {
      button.addEventListener("click", function () {
        var grid = main.querySelector("[data-book-grid]");
        var listView = button.dataset.view === "list";
        if (grid) grid.classList.add("book-grid");
        main.querySelectorAll("[data-view]").forEach(function (viewButton) {
          var active = viewButton === button;
          viewButton.classList.toggle("active", active);
          viewButton.setAttribute("aria-pressed", String(active));
        });
        if (grid) grid.classList.toggle("list-view", listView);
      });
    });
    if (sort) sort.addEventListener("change", function () {
      if (sort.value === "Top rated") {
        notify("The catalog API does not provide rating-based sorting.");
        sort.value = "Relevance";
      }
      loadShopListing().catch(function (error) { notify(error.message); });
    });
    priceInputs.forEach(function (input) {
      input.addEventListener("change", function () {
        if (input === priceInputs[1] && priceRange) priceRange.value = input.value || priceRange.min;
        loadShopListing().catch(function (error) { notify(error.message); });
      });
    });
  }

  function syncWishlistButtons() {
    document.querySelectorAll("[data-wishlist]").forEach(function (button) {
      var saved = Boolean(wishlistIds[button.dataset.bookId]);
      button.classList.toggle("active", saved);
      button.setAttribute("aria-pressed", String(saved));
    });
  }

  async function loadCatalog() {
    var name = pageName();
    if (name === "shop.html") {
      await loadShopListing(true);
      bindShopControls();
      return;
    } else if (name === "bestsellers.html") {
      var featured = await api.get("books/?page_size=100&is_featured=true");
      var bestsellersGrid = document.querySelector("#main-content .book-card");
      if (bestsellersGrid) renderBookList(bestsellersGrid.parentElement, featured.results || []);
      return;
    } else if (name === "search-results.html") {
      var searchMain = document.querySelector("#main-content");
      var grids = searchMain && searchMain.querySelectorAll(".grid-3");
      var searchGrid = grids && grids[grids.length - 1];
      var searchQuery = new URLSearchParams(window.location.search);
      var queryText = searchQuery.get("q") || "";
      var category = (searchQuery.get("category") || "").toLowerCase();
      if (category === "authors") {
        var authorResults = await api.get("authors/?page_size=100&q=" + encodeURIComponent(queryText));
        renderAuthorList(searchGrid, authorResults.results || []);
      } else if (category === "books") {
        var bookResults = await api.get("books/?page_size=100&q=" + encodeURIComponent(queryText));
        renderBookList(searchGrid, bookResults.results || []);
      } else {
        var results = await Promise.all([
          api.get("books/?page_size=100&q=" + encodeURIComponent(queryText)),
          api.get("authors/?page_size=100&q=" + encodeURIComponent(queryText))
        ]);
        if (searchGrid) {
          var matchedBooks = results[0].results || [];
          var matchedAuthors = results[1].results || [];
          searchGrid.innerHTML = matchedBooks.map(renderBookCard).concat(matchedAuthors.map(function (author) {
            var link = "author.html?slug=" + encodeURIComponent(author.slug);
            return '<article class="author-card card"><h2><a href="' + link + '">' +
              escapeHtml(author.name) + '</a></h2><p>' + escapeHtml(author.bio || "") +
              '</p><a href="' + link + '">View author</a></article>';
          })).join("") || '<div class="empty-state"><h2>No results found</h2><p>Try a different search.</p></div>';
        }
      }
      return;
    } else if (name === "new-arrivals.html") {
      var arrivals = await api.get("books/?page_size=100&ordering=-created_at");
      var arrivalsCard = document.querySelector("#main-content .book-card");
      if (arrivalsCard) renderBookList(arrivalsCard.parentElement, arrivals.results || []);
      return;
    }
    if (["index.html", "cart.html", "book-detail.html"].indexOf(name) === -1) return;
    var data = await api.get("books/?page_size=100");
    (data.results || []).forEach(function (book) { booksBySlug[book.slug] = book; });
    document.querySelectorAll(".book-card").forEach(function (card) {
      bindBookCard(card, bookForCard(card));
    });
  }

  function renderTaxonomyCards(container, entries, destination) {
    if (!container) return;
    container.innerHTML = entries.length ? entries.map(function (entry) {
      var link = destination + "?slug=" + encodeURIComponent(entry.slug);
      return '<a class="genre-card" href="' + link + '"><strong>' + escapeHtml(entry.name) +
        '</strong><span class="muted">' + escapeHtml(entry.description || "") + '</span></a>';
    }).join("") : '<p class="empty-state">No categories are available right now.</p>';
  }

  function pageSlug() {
    var querySlug = new URLSearchParams(window.location.search).get("slug");
    if (querySlug) return querySlug;
    var heading = document.querySelector("#main-content h1");
    return heading ? normalizedTitle(heading.textContent).replace(/\s+/g, "-") : "";
  }

  function renderArticles(articles) {
    var container = document.querySelector("#main-content .article-card");
    if (!container) return;
    container = container.parentElement;
    container.innerHTML = articles.length ? articles.map(function (article) {
      var link = "article.html?slug=" + encodeURIComponent(article.slug);
      return '<article class="article-card card"><div class="article-card__body">' +
        '<p class="eyebrow">' + escapeHtml(article.category) + '</p><h2><a href="' + link + '">' +
        escapeHtml(article.title) + '</a></h2><p>' + escapeHtml(article.excerpt) +
        '</p><p class="muted">' + escapeHtml(article.author_name) + ' · ' +
        escapeHtml(article.read_time_min) + ' min read</p><a href="' + link + '">Read the guide</a>' +
        '</div></article>';
    }).join("") : '<p class="empty-state">No reading guides are available right now.</p>';
  }

  async function loadContentPage() {
    var name = pageName();
    var main = document.querySelector("#main-content");
    if (!main) return;

    if (name === "collections.html") {
      var collections = await api.get("collections/?page_size=100");
      var collectionCard = main.querySelector(".collection-card");
      if (collectionCard) {
        var collectionGrid = collectionCard.parentElement;
        collectionGrid.innerHTML = (collections.results || []).map(function (collection) {
          var link = "shop.html?collection=" + encodeURIComponent(collection.slug);
          return '<article class="collection-card"><h2><a href="' + link + '">' +
            escapeHtml(collection.title) + '</a></h2><p>' + escapeHtml(collection.description) +
            '</p><a href="' + link + '">Browse books</a></article>';
        }).join("") || '<p class="empty-state">No collections are available right now.</p>';
      }
    } else if (name === "blog.html") {
      var articles = await api.get("articles/?page_size=100");
      renderArticles(articles.results || []);
    } else if (name === "article.html") {
      var slug = pageSlug();
      if (!slug) return;
      var article = await api.get("articles/" + encodeURIComponent(slug) + "/");
      var title = main.querySelector("h1");
      if (title) title.textContent = article.title;
      var body = main.querySelector(".article-body");
      if (body && article.body_html) body.innerHTML = article.body_html;
      var bookGrid = main.querySelector(".grid-3");
      if (bookGrid && article.books) renderBookList(bookGrid, article.books);
    } else if (name === "faq.html") {
      var faqs = await api.get("faqs/?page_size=100");
      var firstSection = main.querySelector(".card-pad");
      if (firstSection) {
        main.querySelectorAll("details").forEach(function (item) { item.remove(); });
        (faqs.results || []).forEach(function (faq) {
          var details = document.createElement("details");
          var question = document.createElement("summary");
          var answer = document.createElement("p");
          question.textContent = faq.question;
          answer.textContent = faq.answer;
          details.appendChild(question);
          details.appendChild(answer);
          firstSection.appendChild(details);
        });
      }
    } else if (name === "authors.html") {
      var searchTerm = new URLSearchParams(window.location.search).get("q") || "";
      var authors = await api.get("authors/?page_size=100&q=" + encodeURIComponent(searchTerm));
      renderAuthorDirectory(main, authors.results || []);
    } else if (name === "author.html") {
      var authorSlug = pageSlug();
      if (!authorSlug) return;
      var authorDetail = await api.get("authors/" + encodeURIComponent(authorSlug) + "/");
      var authorTitle = main.querySelector("h1");
      if (authorTitle) authorTitle.textContent = authorDetail.name;
      var spotlight = main.querySelector(".author-spotlight");
      if (spotlight) {
        var bio = spotlight.querySelector("p");
        if (bio) bio.textContent = authorDetail.bio || "Author information is not available.";
      }
      var authorBooks = main.querySelector(".book-card");
      if (authorBooks) renderBookList(authorBooks.parentElement, authorDetail.books || []);
    } else if (name === "genres.html" || name === "real-world.html") {
      var genrePath = name === "real-world.html" ? "genres/?kind=real_world&page_size=100" :
        "genres/?kind=genre&page_size=100";
      var genres = await api.get(genrePath);
      var genreContainer = main.querySelector(".home-genre-grid, .grid-3");
      if (name === "real-world.html") {
        var realWorldCards = main.querySelector(".card.card-pad");
        if (realWorldCards) genreContainer = realWorldCards.parentElement;
      }
      renderTaxonomyCards(genreContainer, genres.results || [], "genre.html");
    } else if (name === "themes.html") {
      var themes = await api.get("themes/?page_size=100");
      var themeCard = main.querySelector(".grid-3 .card.card-pad");
      renderTaxonomyCards(themeCard && themeCard.parentElement, themes.results || [], "theme.html");
    } else if (name === "genre.html") {
      var genreSlug = pageSlug();
      if (!genreSlug) return;
      var genre = await api.get("genres/" + encodeURIComponent(genreSlug) + "/");
      var genreTitle = main.querySelector(".genre-banner h1");
      if (genreTitle) genreTitle.textContent = genre.name;
      var genreDescription = main.querySelector(".genre-banner p");
      if (genreDescription) genreDescription.textContent = genre.description;
      var genreBook = main.querySelector(".book-card");
      if (genreBook) {
        var genreBooks = await api.get("books/?page_size=100&genre=" + encodeURIComponent(genre.slug));
        renderBookList(genreBook.parentElement, genreBooks.results || []);
      }
    } else if (name === "theme.html") {
      var themeSlug = pageSlug();
      if (!themeSlug) return;
      var theme = await api.get("themes/" + encodeURIComponent(themeSlug) + "/");
      var themeTitle = main.querySelector(".genre-banner h1");
      if (themeTitle) themeTitle.textContent = theme.name;
      var themeDescription = main.querySelector(".genre-banner p");
      if (themeDescription) themeDescription.textContent = theme.description;
      var themeBook = main.querySelector(".book-card");
      if (themeBook) {
        var themeBooks = await api.get("books/?page_size=100&theme=" + encodeURIComponent(theme.slug));
        renderBookList(themeBook.parentElement, themeBooks.results || []);
      }
    }
  }

  function updateCartBadges(cart) {
    cartState = cart;
    var totals = cart && cart.totals ? cart.totals : {};
    setBadges(totals.item_count || 0, Object.keys(wishlistIds).length);
  }

  function renderCart(cart) {
    updateCartBadges(cart);
    if (pageName() !== "cart.html") return;
    var main = document.querySelector("#main-content");
    var list = main && main.querySelector(".cart-layout > section");
    var summary = main && main.querySelector(".summary-card");
    if (!list || !summary) return;
    list.querySelectorAll(".cart-item, .cart-empty-state").forEach(function (node) { node.remove(); });

    var items = cart.results || [];
    if (!items.length) {
      var empty = document.createElement("div");
      empty.className = "empty-state cart-empty-state";
      empty.innerHTML = '<h2>Your bag is waiting for a good read.</h2><p>Browse the shelves and add a book to get started.</p><a class="button button-accent" href="shop.html">Browse books</a>';
      list.insertBefore(empty, list.firstChild);
    } else {
      var couponBox = list.querySelector(".card-pad");
      items.forEach(function (item) {
        var book = item.book;
        var row = document.createElement("div");
        row.className = "cart-item";
        row.dataset.bookId = String(book.id);
        row.innerHTML =
          '<a class="cart-item__cover" href="' + detailHref(book.slug) + '">' +
          (book.cover_image ? '<img src="' + escapeHtml(book.cover_image) + '" alt="' + escapeHtml(book.title) + ' cover">' : "") +
          '</a><div><h2><a href="' + detailHref(book.slug) + '">' + escapeHtml(book.title) +
          '</a></h2><p class="muted">' + escapeHtml((book.authors || []).join(", ")) +
          '</p><div class="button-row"><span class="quantity">' +
          '<button type="button" data-cart-quantity="-1" aria-label="Decrease quantity">−</button>' +
          '<input type="number" min="1" max="20" value="' + item.quantity + '" aria-label="' + escapeHtml(book.title) + ' quantity" data-cart-quantity-input>' +
          '<button type="button" data-cart-quantity="1" aria-label="Increase quantity">+</button></span>' +
          '<button class="button button-ghost button-small" type="button" data-cart-remove>Remove</button>' +
          '<button class="button button-ghost button-small" type="button" data-wishlist data-book-id="' + book.id + '" aria-pressed="false">Save</button></div></div>' +
          '<div class="cart-item__price"><b class="price">' + formatPrice(item.line_total) + '</b></div>';
        if (couponBox) list.insertBefore(row, couponBox);
        else list.appendChild(row);
      });
    }

    var totals = cart.totals || {};
    summary.innerHTML =
      '<h2>Order summary</h2><div class="summary-row"><span>Subtotal (' + (totals.item_count || 0) +
      ' items)</span><span>' + formatPrice(totals.subtotal || 0) + '</span></div>' +
      '<div class="summary-row"><span>Discount</span><span>' + formatPrice(totals.discount || 0) +
      '</span></div><div class="summary-row"><span>Shipping</span><span>' +
      formatPrice(totals.shipping || 0) + '</span></div><div class="summary-row summary-total"><span>Total</span><strong>' +
      formatPrice(totals.total || 0) + '</strong></div>' +
      '<p class="form-help">Final totals are calculated by the store server. No payment is processed on this demo.</p>' +
      (items.length ? '<a class="button button-accent button-large" href="checkout.html">Proceed to checkout <i class="fa-solid fa-arrow-right"></i></a>' : "");
    var couponInput = list.querySelector("#coupon");
    var couponButton = couponInput && couponInput.parentElement.querySelector("button");
    if (couponButton) couponButton.dataset.applyCoupon = "true";
    var title = main.querySelector(".section-heading h1");
    if (title) title.innerHTML = 'Your shopping bag <span class="muted">(' + (totals.item_count || 0) + ' items)</span>';
  }

  async function refreshCart() {
    var cart = await api.get("cart/");
    renderCart(cart);
    return cart;
  }

  async function loadWishlist() {
    var data = await api.get("wishlist/");
    wishlistIds = {};
    (data.results || []).forEach(function (item) {
      if (item.book) wishlistIds[item.book.id] = true;
    });
    document.querySelectorAll("[data-wishlist]").forEach(function (button) {
      var bookId = button.dataset.bookId;
      if (bookId && wishlistIds[bookId]) {
        button.classList.add("active");
        button.setAttribute("aria-pressed", "true");
      }
    });
    document.querySelectorAll("[data-wishlist-count]").forEach(function (badge) {
      badge.textContent = String(data.count || 0);
    });
    if (pageName() === "wishlist.html") {
      var main = document.querySelector("#main-content");
      var grid = main && main.querySelector(".grid-3");
      var empty = main && main.querySelector(".empty-state");
      var suggestions = grid && grid.closest(".section");
      var books = (data.results || []).map(function (item) { return item.book; }).filter(Boolean);
      if (empty) empty.hidden = books.length > 0;
      if (suggestions) suggestions.hidden = books.length === 0;
      if (books.length) renderWishlistBooks(grid, books);
    }
    return data;
  }

  function currentBookSlug() {
    var querySlug = new URLSearchParams(window.location.search).get("slug");
    if (querySlug) return querySlug;
    var heading = document.querySelector(".book-detail__title");
    return heading ? normalizedTitle(heading.textContent).replace(/\s+/g, "-") : "";
  }

  function renderBookDetail(book) {
    currentBook = book;
    document.title = book.title + " | Book Heaven";
    var metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription && book.description) metaDescription.content = book.description;
    var main = document.querySelector("#main-content");
    if (!main) return;
    var title = main.querySelector(".book-detail__title");
    if (title) title.textContent = book.title;
    var authors = (book.authors || []).join(", ") || "Book Heaven";
    var authorLine = title && title.nextElementSibling;
    if (authorLine) {
      authorLine.innerHTML = 'By <a href="authors.html">' + escapeHtml(authors) + "</a>";
    }
    var image = main.querySelector(".book-detail__main-cover img");
    if (image) {
      if (book.cover_image) {
        image.src = book.cover_image;
        image.alt = book.title + " cover";
      } else {
        var placeholder = document.createElement("div");
        placeholder.className = "cover-placeholder";
        placeholder.textContent = "Cover unavailable";
        image.replaceWith(placeholder);
      }
    }
    var thumbnails = main.querySelector(".book-detail__thumbs");
    if (thumbnails) {
      if (!book.cover_image) thumbnails.remove();
      else {
        var thumbnailImage = thumbnails.querySelector("img");
        if (thumbnailImage) {
          thumbnailImage.src = book.cover_image;
          thumbnailImage.alt = book.title + " cover";
        }
        Array.from(thumbnails.children).slice(1).forEach(function (thumbnail) { thumbnail.remove(); });
      }
    }
    var breadcrumb = main.querySelector(".breadcrumb");
    if (breadcrumb && breadcrumb.lastChild && breadcrumb.lastChild.nodeType === Node.TEXT_NODE) {
      breadcrumb.lastChild.textContent = " / " + book.title;
    }
    var price = main.querySelector(".book-detail__price .price, .book-detail__price");
    if (price) price.textContent = formatPrice(book.price);
    var pricePanel = main.querySelector(".book-detail__price");
    if (pricePanel) {
      var compareAt = pricePanel.querySelector(".mrp");
      var discount = pricePanel.querySelector(".discount");
      if (book.compare_at_price && book.compare_at_price > book.price) {
        if (compareAt) compareAt.textContent = formatPrice(book.compare_at_price);
        if (discount) {
          var savings = book.compare_at_price - book.price;
          var percentage = Math.round(savings / book.compare_at_price * 100);
          discount.textContent = percentage + "% off · Save " + formatPrice(savings);
        }
      } else {
        if (compareAt) compareAt.remove();
        if (discount) discount.remove();
      }
    }
    var description = main.querySelector("#panel-description p");
    if (description) {
      description.textContent = book.description;
      var descriptionPanel = description.parentElement;
      Array.from(descriptionPanel.querySelectorAll("p")).slice(1).forEach(function (paragraph) {
        paragraph.remove();
      });
    }
    var rating = main.querySelector(".book-detail .rating");
    if (rating) {
      var ratingValue = book.average_rating == null ? "No ratings yet" : book.average_rating.toFixed(1);
      var reviewCount = Number(book.review_count || 0);
      var roundedRating = Math.round(Number(book.average_rating || 0));
      var stars = "★".repeat(roundedRating) + "☆".repeat(5 - roundedRating);
      var summaryDescription = rating.parentElement.nextElementSibling;
      if (summaryDescription) summaryDescription.textContent = book.description;
      rating.parentElement.innerHTML = (book.average_rating == null ? "" : '<span class="rating" aria-label="' +
        escapeHtml(ratingValue) + ' out of 5">' + stars + "</span> ") + escapeHtml(ratingValue) +
        ' <a href="#reviews">(' + reviewCount + (reviewCount === 1 ? " review" : " reviews") + ")</a>";
    }
    var detailPanel = main.querySelector("#panel-details .detail-bullets");
    if (detailPanel) {
      detailPanel.innerHTML = [
        ["Title", book.title],
        ["Author", authors],
        ["Genre", book.genre || "Not listed"],
        ["Edition details", "Not provided in the catalog"]
      ].map(function (item) {
        return "<div><strong>" + escapeHtml(item[0]) + "</strong><br>" + escapeHtml(item[1]) + "</div>";
      }).join("");
    }
    var authorPanel = main.querySelector("#panel-author");
    if (authorPanel) {
      var authorHeading = authorPanel.querySelector("h2");
      var authorDescription = authorPanel.querySelector("p");
      if (authorHeading) authorHeading.textContent = "About " + authors;
      if (authorDescription) authorDescription.textContent = "Visit the author directory for available author information.";
    }
    if (book.slug !== "atomic-habits") {
      var guideTab = main.querySelector("#tab-guide");
      var guidePanel = main.querySelector("#panel-guide");
      if (guideTab) guideTab.remove();
      if (guidePanel) guidePanel.remove();
      main.querySelectorAll(".section").forEach(function (section) {
        var heading = section.querySelector("h2");
        if (heading && heading.textContent.indexOf("Readers also explore") !== -1) section.remove();
      });
    }
    var stock = main.querySelector(".stock");
    if (stock) {
      stock.textContent = book.stock == null
        ? "Availability is confirmed when you add this book to your bag."
        : book.stock > 0
          ? "In stock"
          : "Currently out of stock";
      stock.classList.toggle("is-unavailable", book.stock !== null && book.stock <= 0);
    }
    var formatField = main.querySelector("#format");
    if (formatField) {
      var formatContainer = formatField.closest(".field");
      if (formatContainer) formatContainer.remove();
    }
    main.querySelectorAll("[data-add-cart], [data-wishlist]").forEach(function (button) {
      button.dataset.bookId = String(book.id);
    });
    loadReviews(book).catch(function (error) { notify(error.message); });
  }

  async function loadReviews(book) {
    var panel = document.querySelector("#panel-reviews");
    if (!panel) return;
    var data = await api.get("reviews/?book=" + encodeURIComponent(book.slug) + "&page_size=100");
    var reviewColumn = panel.querySelector(".grid-2 > div");
    var heading = reviewColumn && reviewColumn.querySelector("h2");
    if (!reviewColumn || !heading) return;
    Array.from(reviewColumn.children).forEach(function (node) {
      if (node !== heading) node.remove();
    });
    var average = book.average_rating == null ? null : Number(book.average_rating);
    var count = Number(book.review_count || 0);
    var summary = document.createElement("p");
    summary.className = "review-summary";
    summary.innerHTML = average == null
      ? "No ratings yet"
      : "<strong>" + escapeHtml(average.toFixed(1)) + " out of 5</strong> · " + count +
        (count === 1 ? " approved rating" : " approved ratings");
    heading.after(summary);
    (data.results || []).forEach(function (review) {
      var card = document.createElement("article");
      card.className = "review-card";
      card.innerHTML = "<strong>" + escapeHtml(review.user_name) + "</strong><span> · " +
        escapeHtml(review.rating) + "/5</span><h3>" + escapeHtml(review.title) +
        "</h3><p>" + escapeHtml(review.body) + "</p>";
      reviewColumn.appendChild(card);
    });
    if (!data.results || !data.results.length) {
      var empty = document.createElement("p");
      empty.className = "review-api-empty muted";
      empty.textContent = "No approved reviews yet. Your review will appear after moderation.";
      reviewColumn.appendChild(empty);
    }
  }

  async function loadUser() {
    var isAccountPage = pageName() === "account.html";
    var privateAccount = isAccountPage && document.querySelector("[data-account-private]");
    var accountLoading = isAccountPage && document.querySelector("[data-account-loading]");
    var accountLoginPrompt = isAccountPage && document.querySelector("[data-account-login-prompt]");
    var accountSession = isAccountPage && document.querySelector("[data-account-session]");
    try {
      var user = await api.get("auth/me/");
      setAccountNavigation(true);
      var form = document.querySelector("[data-profile-form]");
      if (form) {
        if (form.elements.name)         form.elements.name.value = user.name || "";
      }
      if (form && form.elements.phone) form.elements.phone.value = user.phone || "";
      if (form && form.elements.email) {
        form.elements.email.value = user.email || "";
        form.elements.email.readOnly = true;
      }
      updateProfileIdentity(user);
      if (isAccountPage) {
        if (accountLoading) accountLoading.hidden = true;
        if (privateAccount) privateAccount.hidden = false;
        if (accountLoginPrompt) accountLoginPrompt.hidden = true;
        if (accountSession) {
          var accountName = accountSession.querySelector("[data-account-name]");
          if (accountName) accountName.textContent = user.name || user.email;
          accountSession.hidden = false;
        }
      }
    } catch (error) {
      if (error.status === 401 || error.status === 403) setAccountNavigation(false);
      if (isAccountPage) {
        if (accountLoading) accountLoading.hidden = true;
        if (privateAccount) privateAccount.hidden = true;
        if (accountLoginPrompt) {
          accountLoginPrompt.hidden = error.status !== 401 && error.status !== 403;
        }
      }
      if (error.status !== 401 && error.status !== 403) notify(error.message);
    }
  }

  function setAccountNavigation(isAuthenticated) {
    var accountControl = document.querySelector(".account-control");
    var menu = accountControl && accountControl.querySelector(".account-menu");
    if (!accountControl || !menu) return;
    accountControl.classList.toggle("is-signed-out", !isAuthenticated);
    var selectors = isAuthenticated
      ? 'a[href$="login.html"], a[href$="register.html"], [data-logout]'
      : 'a[href$="account.html"], a[href$="orders.html"], [data-logout]';
    menu.querySelectorAll(selectors).forEach(function (link) { link.remove(); });
  }

  function updateProfileIdentity(user) {
    var displayName = user.name || user.email || "Book Heaven reader";
    document.querySelectorAll("[data-profile-display-name], [data-account-name]").forEach(function (node) {
      node.textContent = displayName;
    });
    var email = document.querySelector("[data-profile-display-email]");
    if (email) email.textContent = user.email || "";
    var avatar = document.querySelector("[data-profile-avatar]");
    if (avatar) {
      avatar.replaceChildren();
      if (user.avatar) {
        var image = document.createElement("img");
        image.src = user.avatar;
        image.alt = "Profile photo for " + displayName;
        avatar.appendChild(image);
      } else {
        avatar.textContent = displayName.trim().charAt(0).toUpperCase();
      }
    }
    var avatarReset = document.querySelector("[data-profile-avatar-reset]");
    if (avatarReset) avatarReset.hidden = !user.avatar;
  }

  function renderCheckout(cart) {
    if (pageName() !== "checkout.html") return;
    var main = document.querySelector("#main-content");
    var summary = main && main.querySelector(".summary-card");
    if (!summary) return;
    var totals = cart.totals || {};
    var placeOrder = main.querySelector("[data-demo-form] button[type=submit]");
    if (placeOrder) placeOrder.disabled = !(cart.results || []).length;
    summary.innerHTML =
      '<h2>Order summary</h2><div class="summary-row"><span>' + (totals.item_count || 0) +
      ' books</span><strong>' + formatPrice(totals.subtotal || 0) + '</strong></div>' +
      '<div class="summary-row"><span>Discount</span><span>' + formatPrice(totals.discount || 0) +
      '</span></div><div class="summary-row"><span>Shipping</span><span>' +
      formatPrice(totals.shipping || 0) + '</span></div><div class="summary-row summary-total"><span>Total</span><strong>' +
      formatPrice(totals.total || 0) + '</strong></div>' +
      '<p class="form-help">Prices and availability are confirmed by the server. No payment is processed.</p>' +
      '<a href="cart.html">Return to bag</a>';
    var panels = main.querySelectorAll("[data-checkout-panel]");
    var review = panels[2];
    if (!review) return;
    review.querySelectorAll(".checkout-api-line, .checkout-api-total").forEach(function (node) { node.remove(); });
    review.querySelectorAll("p:not(.summary-total)").forEach(function (node) { node.remove(); });
    (cart.results || []).forEach(function (item) {
      var line = document.createElement("p");
      line.className = "checkout-api-line";
      line.innerHTML = escapeHtml(item.book.title) + " × " + item.quantity +
        " <strong>" + formatPrice(item.line_total) + "</strong>";
      var total = review.querySelector(".summary-total");
      if (total) total.before(line);
    });
    var oldTotal = review.querySelector(".summary-total");
    if (oldTotal) oldTotal.innerHTML = "Total <strong>" + formatPrice(totals.total || 0) + "</strong>";
    if (!(cart.results || []).length) notify("Add a book to your cart before checking out.");
  }

  function showOrder(order) {
    var main = document.querySelector("#main-content");
    var h1 = main && main.querySelector("h1");
    if (!main || !h1) return;
    if (pageName() === "track-order.html") {
      var form = main.querySelector("form[data-demo-form]");
      if (!form) return;
      var result = main.querySelector(".order-track-result");
      if (!result) {
        result = document.createElement("section");
        result.className = "card card-pad order-track-result";
        form.after(result);
      }
      result.innerHTML = "";
      var heading = document.createElement("h2");
      heading.textContent = "Order " + order.order_number;
      var status = document.createElement("p");
      status.className = "order-status";
      status.textContent = order.status.charAt(0).toUpperCase() + order.status.slice(1);
      var placed = document.createElement("p");
      placed.textContent = "Placed " + String(order.created_at || "").slice(0, 10) +
        ". Carrier updates are not available.";
      result.appendChild(heading);
      result.appendChild(status);
      result.appendChild(placed);
      (order.items || []).forEach(function (item) {
        var line = document.createElement("p");
        line.textContent = item.title + " × " + item.quantity + " · " + formatPrice(item.line_total);
        result.appendChild(line);
      });

      var steps = Array.from(main.querySelectorAll(".timeline li"));
      var currentStep = order.status === "delivered" ? 2 :
        order.status === "shipped" ? 1 :
          order.status === "cancelled" ? -1 : 0;
      steps.forEach(function (step, index) {
        step.classList.toggle("done", index < currentStep);
        step.classList.toggle("active", index === currentStep);
        var detail = step.querySelector("p");
        if (detail) {
          detail.textContent = order.status === "cancelled"
            ? "This order was cancelled."
            : index === currentStep
              ? "Current status: " + status.textContent + "."
              : index < currentStep
                ? "Complete."
                : "No carrier update is available for this step.";
        }
      });
      return;
    }
    var section = main.querySelector(".order-success, .order-card");
    if (section) {
      var number = section.querySelector(".order-number");
      if (number) number.textContent = order.order_number;
      else section.insertAdjacentHTML("beforeend", '<p>Order number: <strong class="order-number">' +
        escapeHtml(order.order_number) + "</strong></p>");
      var message = section.querySelector(":scope > p:not(.eyebrow)");
      if (message) message.textContent = "Your order has been recorded. No payment was processed by this demo.";
      var ordersLink = section.querySelector('a[href="orders.html"]');
      if (ordersLink) ordersLink.textContent = "View your orders";
    } else {
      h1.insertAdjacentHTML("afterend", '<p class="card card-pad">Order <strong>' +
        escapeHtml(order.order_number) + '</strong> was recorded. Payment was not processed.</p>');
    }
    var summary = main.querySelector(".grid-2 article:first-child");
    if (summary && Array.isArray(order.items)) {
      summary.querySelectorAll("p").forEach(function (line) { line.remove(); });
      var heading = summary.querySelector("h2");
      var numberLine = document.createElement("p");
      numberLine.textContent = "Order number " + order.order_number;
      if (heading) heading.after(numberLine);
      order.items.forEach(function (item) {
        var line = document.createElement("p");
        line.textContent = item.title + " × " + item.quantity + " · " + formatPrice(item.line_total);
        numberLine.after(line);
        numberLine = line;
      });
      var total = document.createElement("p");
      total.className = "summary-total";
      total.textContent = "Total " + formatPrice(order.total);
      numberLine.after(total);
    }
    var delivery = main.querySelector(".grid-2 article:last-child");
    if (delivery) {
      var deliveryText = delivery.querySelector("p");
      if (deliveryText) {
        deliveryText.textContent = order.address && order.address.city
          ? "Delivery is addressed to " + order.address.recipient_name + " in " + order.address.city + "."
          : "Use your order number and checkout email on the tracking page for status updates.";
      }
    }
    var trackingLink = main.querySelector('a[href="track-order.html"]');
    if (trackingLink) {
      trackingLink.href = "track-order.html?order_number=" + encodeURIComponent(order.order_number);
    }
  }

  function renderOrderHistory(orders) {
    var main = document.querySelector("#main-content");
    if (!main) return;
    main.querySelectorAll(".order-card, .orders-api-empty").forEach(function (node) { node.remove(); });
    var heading = main.querySelector("h1");
    if (!orders.length) {
      var empty = document.createElement("p");
      empty.className = "empty-state orders-api-empty";
      empty.textContent = "You do not have any orders yet.";
      if (heading) heading.after(empty);
      return;
    }
    orders.forEach(function (order) {
      var card = document.createElement("article");
      card.className = "order-card card card-pad";
      card.innerHTML = '<div class="section-heading"><h2>Order ' + escapeHtml(order.order_number) +
        '</h2><span class="order-status">' + escapeHtml(order.status) + '</span></div><p>' +
        escapeHtml(order.created_at.slice(0, 10)) + ' · ' + escapeHtml(order.items.length) +
        ' books · ' + formatPrice(order.total) + '</p><a href="track-order.html?order_number=' +
        encodeURIComponent(order.order_number) + '">Track order</a>';
      if (heading) heading.after(card);
      heading = card;
    });
  }

  async function loadPageData() {
    if (!api) return;
    var requests = [loadCatalog(), loadWishlist(), refreshCart()];
    await Promise.all(requests);
    await loadContentPage();
    syncWishlistButtons();
    try {
      await loadStoreSettings();
    } catch (error) {
      notify(error.message);
    }

    if (pageName() === "book-detail.html") {
      var slug = currentBookSlug();
      if (slug) renderBookDetail(await api.get("books/" + encodeURIComponent(slug) + "/"));
    }
    if (pageName() === "checkout.html") renderCheckout(cartState);
    if (pageName() === "track-order.html") {
      var trackingNumber = new URLSearchParams(window.location.search).get("order_number");
      var trackingField = document.querySelector("#tracking-number");
      if (trackingNumber && trackingField) trackingField.value = trackingNumber;
    }
    if (pageName() === "orders.html") {
      try {
        var orders = await api.get("orders/?page_size=100");
        renderOrderHistory(orders.results || []);
      } catch (error) {
        if (error.status === 401) notify("Sign in to see your order history.");
        else notify(error.message);
      }
    }
    if (pageName() === "order-confirmation.html") {
      var orderNumber = new URLSearchParams(window.location.search).get("order");
      if (orderNumber) {
        try {
          var recentOrder = JSON.parse(sessionStorage.getItem("book-heaven-last-order") || "null");
          if (recentOrder && recentOrder.order_number === orderNumber) showOrder(recentOrder);
          sessionStorage.removeItem("book-heaven-last-order");
        } catch (error) {
          notify("Order confirmation details could not be loaded in this browser.");
        }
        try {
          showOrder(await api.get("orders/" + encodeURIComponent(orderNumber) + "/"));
        } catch (error) {
          if (error.status !== 401 && error.status !== 403 && error.status !== 404) notify(error.message);
        }
      }
    }
    loadUser();
  }

  function bookIdFromElement(element) {
    var directId = element.dataset.bookId;
    if (directId) return directId;
    var card = element.closest(".book-card, .cart-item");
    if (card && card.dataset.bookId) return card.dataset.bookId;
    if (card) {
      var match = bookForCard(card);
      if (match) return String(match.id);
    }
    return currentBook ? String(currentBook.id) : "";
  }

  async function handleAddToCart(button) {
    var bookId = bookIdFromElement(button);
    if (!bookId) throw new Error("This book could not be identified.");
    var quantity = 1;
    var detailQuantity = document.querySelector(".book-detail .quantity input");
    if (detailQuantity && button.closest(".book-detail")) quantity = Number(detailQuantity.value || 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw new Error("Choose a quantity between 1 and 20.");
    }
    await api.post("cart/items/", { book_id: Number(bookId), quantity: quantity });
    if (pageName() === "wishlist.html" && wishlistIds[bookId]) {
      await api.delete("wishlist/items/" + encodeURIComponent(bookId) + "/");
      delete wishlistIds[bookId];
    }
    await refreshCart();
    if (pageName() === "wishlist.html") await loadWishlist();
    notify("Added to your cart.");
  }

  async function handleWishlist(button) {
    var bookId = bookIdFromElement(button);
    if (!bookId) throw new Error("This book could not be identified.");
    var active = button.classList.contains("active") || wishlistIds[bookId];
    var cartRow = button.closest(".cart-item");
    if (active) {
      await api.delete("wishlist/items/" + encodeURIComponent(bookId) + "/");
      delete wishlistIds[bookId];
    } else {
      await api.post("wishlist/items/", { book_id: Number(bookId) });
      wishlistIds[bookId] = true;
      if (cartRow) {
        await api.delete("cart/items/" + encodeURIComponent(bookId) + "/");
        await refreshCart();
      }
    }
    button.classList.toggle("active", !active);
    button.setAttribute("aria-pressed", String(!active));
    await loadWishlist();
    notify(active ? "Removed from your wishlist." : "Added to your wishlist.");
  }

  async function updateCartQuantity(button, delta) {
    var row = button.closest(".cart-item");
    var bookId = row && row.dataset.bookId;
    var input = row && row.querySelector("[data-cart-quantity-input]");
    if (!bookId || !input) return;
    var quantity = Number(input.value || 1) + delta;
    if (quantity < 1) return;
    var cart = await api.patch("cart/items/" + encodeURIComponent(bookId) + "/", { quantity: quantity });
    renderCart(cart);
  }

  async function setCartQuantity(input) {
    var row = input.closest(".cart-item");
    var bookId = row && row.dataset.bookId;
    if (!bookId) return;
    var requested = Number(input.value);
    if (!Number.isInteger(requested) || requested < 1 || requested > 20) {
      input.value = input.defaultValue;
      throw new Error("Choose a quantity between 1 and 20.");
    }
    var quantity = requested;
    var cart = await api.patch("cart/items/" + encodeURIComponent(bookId) + "/", { quantity: quantity });
    renderCart(cart);
  }

  async function removeCartItem(button) {
    var row = button.closest(".cart-item");
    if (!row || !row.dataset.bookId) return;
    var cart = await api.delete("cart/items/" + encodeURIComponent(row.dataset.bookId) + "/");
    renderCart(cart);
  }

  async function applyCoupon(button) {
    var input = document.querySelector("#coupon");
    if (!input || !input.value.trim()) throw new Error("Enter a coupon code first.");
    var cart = await api.post("coupons/validate/", { code: input.value.trim() });
    renderCart(cart);
    notify("Coupon applied.");
  }

  async function addAllWishlistToCart(button) {
    var bookIds = Object.keys(wishlistIds);
    if (!bookIds.length) {
      notify("Your wishlist is empty.");
      return;
    }
    button.disabled = true;
    try {
      for (var index = 0; index < bookIds.length; index += 1) {
        await api.post("cart/items/", { book_id: Number(bookIds[index]), quantity: 1 });
      }
      for (var removeIndex = 0; removeIndex < bookIds.length; removeIndex += 1) {
        await api.delete("wishlist/items/" + encodeURIComponent(bookIds[removeIndex]) + "/");
      }
      await Promise.all([refreshCart(), loadWishlist()]);
      notify("All saved books were moved to your cart.");
    } finally {
      button.disabled = false;
    }
  }

  function setCheckoutStep(step) {
    var panels = document.querySelectorAll("[data-checkout-panel]");
    panels.forEach(function (panel, index) { panel.hidden = index !== step - 1; });
    document.querySelectorAll(".stepper__step").forEach(function (indicator, index) {
      indicator.classList.toggle("active", index === step - 1);
      indicator.classList.toggle("done", index < step - 1);
      if (index === step - 1) indicator.setAttribute("aria-current", "step");
      else indicator.removeAttribute("aria-current");
    });
  }

  function advanceCheckout(button) {
    var panel = button.closest("[data-checkout-panel]");
    var panels = Array.from(document.querySelectorAll("[data-checkout-panel]"));
    var index = panels.indexOf(panel);
    if (index < 0 || index >= panels.length - 1) return;
    if (index === 0) {
      var deliveryForm = panel.querySelector("form");
      if (deliveryForm && !deliveryForm.reportValidity()) return;
    }
    setCheckoutStep(index + 2);
  }

  function selectBookTab(button) {
    var tabs = button.closest("[data-tabs]");
    if (!tabs) return;
    var targetId = button.getAttribute("aria-controls");
    tabs.querySelectorAll("[data-tab]").forEach(function (tab) {
      var active = tab === button;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll("[data-tab-panel]").forEach(function (panel) {
      if (tabs.contains(panel) || panel.closest("section") === tabs.closest("section")) {
        panel.hidden = panel.id !== targetId;
      }
    });
  }

  async function shareCurrentBook(button) {
    var title = currentBook ? currentBook.title : document.title;
    var url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: title, url: url });
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url);
      notify("Book link copied.");
      return;
    }
    var field = document.createElement("textarea");
    field.value = url;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    var copied = document.execCommand("copy");
    field.remove();
    if (!copied) throw new Error("This browser could not copy the book link.");
    notify("Book link copied.");
  }

  function checkDeliveryPin() {
    var input = document.querySelector("#delivery-pin");
    var result = document.querySelector("[data-pin-result]");
    if (!input || !result) return;
    var pin = input.value.trim();
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      result.textContent = "Enter a valid six-digit PIN code.";
      input.setAttribute("aria-invalid", "true");
      return;
    }
    input.removeAttribute("aria-invalid");
    var availability = currentBook && currentBook.stock !== null && currentBook.stock <= 0
      ? "This book is currently out of stock."
      : "PIN format is valid. Delivery coverage is not checked by this store API.";
    result.textContent = availability;
  }

  function updateProfileAvatar(input) {
    var form = input.closest("[data-profile-form]");
    var avatar = document.querySelector("[data-profile-avatar]");
    var reset = document.querySelector("[data-profile-avatar-reset]");
    var file = input.files && input.files[0];
    if (!form || !avatar || !file) return;
    if (file.size > 2 * 1024 * 1024) {
      input.value = "";
      notify("Choose an image smaller than 2 MB.");
      return;
    }
    form.dataset.removeAvatar = "false";
    var image = avatar.querySelector("img") || document.createElement("img");
    image.alt = "Your profile photo";
    if (image.src.indexOf("blob:") === 0) URL.revokeObjectURL(image.src);
    image.src = URL.createObjectURL(file);
    if (!image.parentElement) avatar.appendChild(image);
    if (reset) reset.hidden = false;
  }

  function clearProfileAvatar(button) {
    var form = button.closest("[data-profile-form]");
    var avatar = document.querySelector("[data-profile-avatar]");
    var input = form && form.querySelector("[data-profile-avatar-input]");
    if (form) form.dataset.removeAvatar = "true";
    if (input) input.value = "";
    if (avatar) {
      var image = avatar.querySelector("img");
      if (image && image.src.indexOf("blob:") === 0) URL.revokeObjectURL(image.src);
      var name = form && form.elements.name ? form.elements.name.value.trim() : "";
      avatar.textContent = name.charAt(0).toUpperCase();
    }
    button.hidden = true;
  }

  function handleSubmit(event) {
    var form = event.target;
    var page = pageName();
    var action = null;
    var payload;

    if (page === "authors.html" && form.querySelector("#author-search")) {
      var authorTerm = form.querySelector("#author-search").value.trim();
      var authorUrl = new URL(window.location.href);
      if (authorTerm) authorUrl.searchParams.set("q", authorTerm);
      else authorUrl.searchParams.delete("q");
      window.history.replaceState(null, "", authorUrl.toString());
      action = api.get("authors/?page_size=100&q=" + encodeURIComponent(authorTerm)).then(function (result) {
        renderAuthorDirectory(document.querySelector("#main-content"), result.results || []);
      });
    } else if (form.querySelector("#login-email")) {
      action = api.post("auth/login/", {
        email: form.querySelector("#login-email").value,
        password: form.querySelector("#login-password").value
      }).then(function () {
        window.location.href = "account.html";
        return null;
      });
    } else if (form.querySelector("#register-email")) {
      var password = form.querySelector("#register-password").value;
      if (password !== form.querySelector("#register-confirm").value) {
        notify("The passwords do not match.");
        return;
      }
      action = api.post("auth/register/", {
        name: form.querySelector("#register-name").value,
        email: form.querySelector("#register-email").value,
        password: password
      }).then(function () {
        window.location.href = "account.html";
        return null;
      });
    } else if (form.querySelector("#reset-email")) {
      action = api.post("auth/password-reset/", {
        email: form.querySelector("#reset-email").value
      }).then(function (result) {
        notify(result.detail);
        return result;
      });
    } else if (form.matches("[data-password-reset-confirm]")) {
      action = api.post("auth/password-reset/confirm/", {
        uid: new URLSearchParams(window.location.search).get("uid"),
        token: new URLSearchParams(window.location.search).get("token"),
        password: form.querySelector("[name=password]").value
      }).then(function (result) {
        notify(result.detail);
        window.setTimeout(function () { window.location.href = "login.html"; }, 900);
        return result;
      });
    } else if (form.matches("[data-profile-form]")) {
      var profile = new FormData();
      profile.append("name", form.elements.name.value.trim());
      if (form.elements.phone) profile.append("phone", form.elements.phone.value.trim());
      var avatarInput = form.querySelector("[data-profile-avatar-input]");
      if (avatarInput && avatarInput.files && avatarInput.files[0]) {
        profile.append("avatar", avatarInput.files[0]);
      } else if (form.dataset.removeAvatar === "true") {
        profile.append("remove_avatar", "true");
      }
      action = api.request("auth/me/", { method: "PATCH", body: profile }).then(function (user) {
        form.dataset.removeAvatar = "false";
        if (form.elements.name) form.elements.name.value = user.name || "";
        updateProfileIdentity(user);
        notify("Profile saved.");
        return user;
      });
    } else if (form.matches("[data-contact-form]")) {
      action = api.post("contact/", {
        name: form.querySelector('[name="name"]').value,
        email: form.querySelector('[name="email"]').value,
        topic: form.querySelector("#contact-topic").value,
        message: form.querySelector('[name="message"]').value
      }).then(function () {
        form.reset();
        notify("Your message has been received.");
      });
    } else if (form.matches("[data-newsletter]")) {
      action = api.post("newsletter/", {
        email: form.querySelector('[name="email"]').value
      }).then(function (result) {
        form.reset();
        notify(result.detail);
      });
    } else if (form.matches("[data-review-form]")) {
      if (!currentBook) throw new Error("Open a book detail page before submitting a review.");
      action = api.post("reviews/", {
        book_id: currentBook.id,
        user_name: form.querySelector("#review-name").value,
        rating: Number(form.querySelector("#review-rating").value),
        title: form.querySelector("#review-title").value,
        body: form.querySelector("#review-body").value
      }).then(function () {
        form.reset();
        notify("Thank you. Your review will appear after moderation.");
      });
    } else if (page === "checkout.html" && form.matches("[data-demo-form]")) {
      payload = {
        email: document.querySelector("#checkout-email").value,
        phone: document.querySelector("#checkout-phone").value,
        address: {
          recipient_name: document.querySelector("#checkout-first").value + " " +
            document.querySelector("#checkout-last").value,
          line1: document.querySelector("#checkout-address").value,
          city: document.querySelector("#checkout-city").value,
          postal_code: document.querySelector("#checkout-pin").value
        },
        payment_method: paymentMethod(),
        coupon: cartState && cartState.coupon ? cartState.coupon : ""
      };
      action = api.post("orders/", payload).then(function (order) {
        try {
          sessionStorage.setItem("book-heaven-last-order", JSON.stringify({
            order_number: order.order_number,
            total: order.total,
            items: order.items
          }));
        } catch (error) {
          notify("Order created, but this browser could not save its temporary confirmation details.");
        }
        window.location.href = "order-confirmation.html?order=" + encodeURIComponent(order.order_number);
        return order;
      });
    } else if (page === "track-order.html" && form.matches("[data-demo-form]")) {
      var orderNumber = form.querySelector("#tracking-number").value.trim();
      var email = form.querySelector("#tracking-email").value.trim();
      action = api.get("orders/track/?order_number=" + encodeURIComponent(orderNumber) +
        "&email=" + encodeURIComponent(email)).then(function (order) {
          showOrder(order);
          notify("Order status loaded.");
        });
    }

    if (!action) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    Promise.resolve(action).catch(function (error) {
      notify(error.message);
    });
  }

  function paymentMethod() {
    var select = document.querySelector("#payment-method");
    var value = select ? select.value.toLowerCase() : "";
    if (value.indexOf("cash") !== -1) return "cod";
    if (value.indexOf("card") !== -1) return "card";
    return "upi";
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var addButton = target.closest("[data-add-cart]");
    var wishButton = target.closest("[data-wishlist]");
    var wishlistRemove = target.closest("[data-wishlist-remove]");
    var quantityButton = target.closest("[data-cart-quantity]");
    var detailQuantityButton = target.closest(".book-detail [data-quantity-delta]");
    var removeButton = target.closest("[data-cart-remove]");
    var couponButton = target.closest("[data-apply-coupon]");
    var checkoutNext = target.closest("[data-checkout-next]");
    var bookTab = target.closest("[data-tab]");
    var shareButton = target.closest("[data-share]");
    var pinButton = target.closest("[data-check-pin]");
    var buyNowLink = target.closest('.book-detail a[href="checkout.html"]');
    var avatarReset = target.closest("[data-profile-avatar-reset]");
    var logoutButton = target.closest("[data-logout]");
    var addAllButton = pageName() === "wishlist.html" &&
      target.closest("#main-content > .section-heading button");
    var task = null;

    if (avatarReset) {
      clearProfileAvatar(avatarReset);
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (target.closest("[data-profile-form] button")) {
      var profileForm = target.closest("[data-profile-form]");
      var choosePhoto = Array.from(profileForm.querySelectorAll("button")).find(function (button) {
        return button.textContent.trim().toLowerCase().indexOf("choose photo") !== -1;
      });
      if (choosePhoto && choosePhoto.contains(target)) {
        var avatarInput = profileForm.querySelector("[data-profile-avatar-input]");
        if (avatarInput) avatarInput.click();
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
    }
    if (checkoutNext) {
      advanceCheckout(checkoutNext);
    } else if (bookTab && pageName() === "bestsellers.html") {
      notify("The catalog API provides featured books, not time-based bestseller rankings.");
    } else if (bookTab) {
      selectBookTab(bookTab);
    } else if (shareButton) {
      task = shareCurrentBook(shareButton);
    } else if (pinButton) {
      checkDeliveryPin();
    } else if (detailQuantityButton) {
      var quantityInput = detailQuantityButton.parentElement.querySelector("input");
      if (quantityInput) {
        var nextQuantity = Number(quantityInput.value || 1) +
          Number(detailQuantityButton.dataset.quantityDelta);
        quantityInput.value = String(Math.max(1, Math.min(20, nextQuantity)));
      }
    } else if (wishlistRemove) {
      var wishlistId = bookIdFromElement(wishlistRemove);
      task = wishlistId
        ? api.delete("wishlist/items/" + encodeURIComponent(wishlistId) + "/").then(loadWishlist)
        : Promise.reject(new Error("This book could not be identified."));
    } else if (addAllButton && addAllButton.textContent.toLowerCase().indexOf("add all to cart") !== -1) {
      task = addAllWishlistToCart(addAllButton);
    } else if (buyNowLink) {
      var buyNowBookId = bookIdFromElement(buyNowLink);
      var buyNowQuantity = Number(document.querySelector(".book-detail .quantity input").value || 1);
      if (!buyNowBookId || !Number.isInteger(buyNowQuantity) || buyNowQuantity < 1 || buyNowQuantity > 20) {
        throw new Error("Choose a quantity between 1 and 20.");
      }
      task = api.post("cart/items/", { book_id: Number(buyNowBookId), quantity: buyNowQuantity })
        .then(refreshCart)
        .then(function () { window.location.href = buyNowLink.href; });
    } else if (logoutButton) {
      task = api.post("auth/logout/", {}).then(function () {
        window.location.href = "login.html";
      });
    } else if (addButton) task = handleAddToCart(addButton);
    else if (wishButton) task = handleWishlist(wishButton);
    else if (quantityButton) task = updateCartQuantity(quantityButton, Number(quantityButton.dataset.cartQuantity));
    else if (removeButton) task = removeCartItem(removeButton);
    else if (couponButton) task = applyCoupon(couponButton);
    else return;

    event.preventDefault();
    event.stopImmediatePropagation();
    Promise.resolve(task).catch(function (error) { notify(error.message); });
  }, true);

  document.addEventListener("change", function (event) {
    if (event.target.matches("[data-cart-quantity-input]")) {
      setCartQuantity(event.target).catch(function (error) { notify(error.message); });
    } else if (event.target.matches("[data-profile-avatar-input]")) {
      updateProfileAvatar(event.target);
    }
  }, true);

  document.addEventListener("submit", function (event) {
    try {
      handleSubmit(event);
    } catch (error) {
      event.preventDefault();
      event.stopImmediatePropagation();
      notify(error.message);
    }
  }, true);

  document.addEventListener("DOMContentLoaded", function () {
    loadPageData().catch(function (error) {
      console.error("Book Heaven backend data could not be loaded:", error);
    });
  });
}());
