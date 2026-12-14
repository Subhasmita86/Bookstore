(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var header = document.querySelector(".site-header");
    var backToTop = document.querySelector(".back-to-top");
    var drawer = document.querySelector(".mobile-drawer");
    var backdrop = document.querySelector(".mobile-drawer__backdrop");
    var menuButton = document.querySelector(".mobile-menu-button");
    var closeButton = document.querySelector("[data-menu-close]");

    function setDrawer(open) {
      if (!drawer || !backdrop) return;
      drawer.classList.toggle("open", open);
      backdrop.classList.toggle("open", open);
      drawer.setAttribute("aria-hidden", String(!open));
      if (menuButton) menuButton.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("drawer-open", open);
    }

    if (menuButton) menuButton.addEventListener("click", function () { setDrawer(true); });
    if (closeButton) closeButton.addEventListener("click", function () { setDrawer(false); });
    if (backdrop) backdrop.addEventListener("click", function () { setDrawer(false); });

    document.querySelectorAll("[data-account-toggle]").forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.stopPropagation();
        var menu = button.parentElement.querySelector(".account-menu");
        var open = menu.classList.toggle("open");
        button.setAttribute("aria-expanded", String(open));
      });
    });
    document.addEventListener("click", function (event) {
      if (!event.target.closest(".account-control")) {
        document.querySelectorAll(".account-menu.open").forEach(function (menu) {
          menu.classList.remove("open");
          var control = menu.parentElement.querySelector("[data-account-toggle]");
          if (control) control.setAttribute("aria-expanded", "false");
        });
      }
    });
    document.querySelectorAll("[data-mega-toggle]").forEach(function (button) {
      button.addEventListener("click", function () {
        var item = button.closest(".nav-item");
        var open = item.classList.toggle("open");
        button.setAttribute("aria-expanded", String(open));
      });
    });
    document.querySelectorAll("[data-search-toggle]").forEach(function (button) {
      button.addEventListener("click", function () {
        var form = document.querySelector(".search-form");
        if (form) form.classList.toggle("search-open");
      });
    });
    document.querySelectorAll(".main-nav a").forEach(function (link) {
      var linkUrl = new URL(link.href, window.location.href);
      if (linkUrl.pathname === window.location.pathname) link.classList.add("active");
    });
    window.addEventListener("scroll", function () {
      var scrolled = window.scrollY > 8;
      if (header) header.classList.toggle("scrolled", scrolled);
      if (backToTop) backToTop.classList.toggle("visible", window.scrollY > 450);
    }, { passive: true });
    if (backToTop) backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    document.querySelectorAll("[data-dismiss-cookie]").forEach(function (button) {
      button.addEventListener("click", function () {
        var notice = button.closest(".cookie-notice");
        if (notice) notice.remove();
        try { localStorage.setItem("book-heaven-cookie-choice", "dismissed"); } catch (error) { /* optional preference */ }
      });
    });
  });
}());
