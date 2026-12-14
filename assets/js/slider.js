(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-slider]").forEach(function (slider) {
      var slides = Array.prototype.slice.call(slider.querySelectorAll(".hero-slide"));
      var dots = Array.prototype.slice.call(slider.querySelectorAll("[data-slide-to]"));
      var current = 0;
      var timer = null;
      if (slides.length < 2) return;

      function show(index) {
        current = (index + slides.length) % slides.length;
        slides.forEach(function (slide, i) {
          slide.classList.toggle("active", i === current);
          slide.setAttribute("aria-hidden", String(i !== current));
        });
        dots.forEach(function (dot, i) {
          dot.classList.toggle("active", i === current);
          dot.setAttribute("aria-current", i === current ? "true" : "false");
        });
      }
      function start() {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        window.clearInterval(timer);
        timer = window.setInterval(function () { show(current + 1); }, 6500);
      }
      slider.querySelectorAll("[data-slide-prev]").forEach(function (button) {
        button.addEventListener("click", function () { show(current - 1); start(); });
      });
      slider.querySelectorAll("[data-slide-next]").forEach(function (button) {
        button.addEventListener("click", function () { show(current + 1); start(); });
      });
      dots.forEach(function (dot, index) {
        dot.addEventListener("click", function () { show(index); start(); });
      });
      slider.addEventListener("mouseenter", function () { window.clearInterval(timer); });
      slider.addEventListener("mouseleave", start);
      var touchStart = 0;
      slider.addEventListener("touchstart", function (event) { touchStart = event.changedTouches[0].clientX; }, { passive: true });
      slider.addEventListener("touchend", function (event) {
        var distance = event.changedTouches[0].clientX - touchStart;
        if (Math.abs(distance) > 45) show(current + (distance < 0 ? 1 : -1));
        start();
      }, { passive: true });
      show(0);
      start();
    });
  });
}());
