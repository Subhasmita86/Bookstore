(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var bookDetailPath = window.location.pathname.indexOf("/pages/") !== -1 ? "book-detail.html" : "pages/book-detail.html";
    document.querySelectorAll(".book-card").forEach(function (card) {
      var title = card.querySelector(".book-card__title");
      if (!title) return;
      var titleLink = title.querySelector("a");
      if (!titleLink) {
        titleLink = document.createElement("a");
        titleLink.href = bookDetailPath;
        titleLink.textContent = title.textContent.trim();
        title.textContent = "";
        title.appendChild(titleLink);
      }
      card.addEventListener("click", function (event) {
        if (event.target.closest("a, button, input, select, textarea, label")) return;
        window.location.href = titleLink.href;
      });
    });

    function toast(message) {
      var host = document.querySelector(".toast-host");
      if (!host) {
        host = document.createElement("div");
        host.className = "toast-host";
        host.setAttribute("aria-live", "polite");
        document.body.appendChild(host);
      }
      var item = document.createElement("div");
      item.className = "toast";
      item.setAttribute("role", "status");
      item.textContent = message;
      host.appendChild(item);
      window.setTimeout(function () { item.remove(); }, 2800);
    }
    window.BookHeavenToast = toast;

    var profileForm = document.querySelector("[data-profile-form]");
    if (profileForm) {
      var profileAvatar = document.querySelector("[data-profile-avatar]");
      var avatarInput = document.querySelector("[data-profile-avatar-input]");
      var avatarChoose = document.querySelector("[data-profile-avatar-choose]");
      var avatarReset = document.querySelector("[data-profile-avatar-reset]");
      var avatarData = "";

      function showInitials(name) {
        if (!profileAvatar) return;
        var initials = (name || "Reader").trim().split(/\s+/).slice(0, 2).map(function (part) {
          return part.charAt(0).toUpperCase();
        }).join("");
        profileAvatar.textContent = initials || "R";
      }

      function setAvatar(source) {
        if (!profileAvatar) return;
        profileAvatar.textContent = "";
        if (source) {
          var image = document.createElement("img");
          image.src = source;
          image.alt = "Your profile photo";
          profileAvatar.appendChild(image);
          if (avatarReset) avatarReset.hidden = false;
        } else {
          showInitials(profileForm.elements.name.value);
          if (avatarReset) avatarReset.hidden = true;
        }
      }

      try {
        localStorage.removeItem("book-heaven-profile");
      } catch (error) {
        toast("This browser could not clear the old local profile copy.");
      }

      if (!avatarData) showInitials(profileForm.elements.name.value);
      profileForm.elements.name.addEventListener("input", function () {
        if (!avatarData && (!profileAvatar || !profileAvatar.querySelector("img"))) {
          showInitials(profileForm.elements.name.value);
        }
      });

      if (avatarChoose && avatarInput) avatarChoose.addEventListener("click", function () {
        avatarInput.click();
      });

      if (avatarInput) avatarInput.addEventListener("change", function () {
        var file = avatarInput.files && avatarInput.files[0];
        if (!file) return;
        if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
          avatarInput.value = "";
          toast("Choose a JPG, PNG, WebP or GIF image.");
          return;
        }
        if (file.size > 2 * 1024 * 1024) {
          avatarInput.value = "";
          toast("Choose an image smaller than 2 MB.");
          return;
        }
        var reader = new FileReader();
        reader.addEventListener("load", function () {
          if (typeof reader.result !== "string") {
            toast("The selected profile photo could not be read.");
            return;
          }
          avatarData = reader.result;
          setAvatar(avatarData);
        });
        reader.addEventListener("error", function () {
          toast("The selected profile photo could not be read.");
        });
        reader.readAsDataURL(file);
      });

      if (avatarReset) avatarReset.addEventListener("click", function () {
        avatarData = "";
        if (avatarInput) avatarInput.value = "";
        setAvatar("");
      });
    }

    document.querySelectorAll("[data-mobile-search]").forEach(function (button) {
      button.addEventListener("click", function () {
        var form = document.querySelector(".search-form");
        if (form) form.classList.toggle("search-open");
      });
    });
    document.querySelectorAll("[data-tab]").forEach(function (button) {
      button.addEventListener("click", function () {
        var group = button.closest("[data-tabs]");
        if (!group) return;
        group.querySelectorAll("[data-tab]").forEach(function (tab) {
          var active = tab === button;
          tab.classList.toggle("active", active);
          tab.setAttribute("aria-selected", String(active));
        });
        group.querySelectorAll("[data-tab-panel]").forEach(function (panel) {
          panel.hidden = panel.id !== button.getAttribute("aria-controls");
        });
      });
    });
    if (window.location.hash === "#reviews") {
      var reviewsTab = document.querySelector('[data-tab][aria-controls="panel-reviews"]');
      if (reviewsTab) reviewsTab.click();
    }
    document.querySelectorAll("[data-modal-open]").forEach(function (button) {
      button.addEventListener("click", function () {
        var modal = document.querySelector(button.getAttribute("data-modal-open"));
        if (modal) modal.classList.add("open");
      });
    });
    document.querySelectorAll("[data-modal-close]").forEach(function (button) {
      button.addEventListener("click", function () {
        var modal = button.closest(".modal");
        if (modal) modal.classList.remove("open");
      });
    });
    document.querySelectorAll(".modal").forEach(function (modal) {
      modal.addEventListener("click", function (event) {
        if (event.target === modal) modal.classList.remove("open");
      });
    });
    document.querySelectorAll(".quantity").forEach(function (quantity) {
      var input = quantity.querySelector("input");
      quantity.querySelectorAll("[data-quantity-delta]").forEach(function (button) {
        button.addEventListener("click", function () {
          var delta = Number(button.getAttribute("data-quantity-delta"));
          input.value = Math.max(1, Math.min(20, Number(input.value || 1) + delta));
        });
      });
    });
    document.querySelectorAll("[data-wishlist]").forEach(function (button) {
      button.addEventListener("click", function () {
        button.classList.toggle("active");
        button.setAttribute("aria-pressed", String(button.classList.contains("active")));
        toast(button.classList.contains("active") ? "Added to your wishlist." : "Removed from your wishlist.");
      });
    });
    document.querySelectorAll("[data-add-cart]").forEach(function (button) {
      button.addEventListener("click", function () {
        var count = document.querySelector("[data-cart-count]");
        if (count) count.textContent = String(Number(count.textContent || 0) + 1);
        toast("Added to your cart.");
      });
    });
    document.querySelectorAll("[data-view]").forEach(function (button) {
      button.addEventListener("click", function () {
        var grid = document.querySelector("[data-book-grid]");
        if (!grid) return;
        grid.classList.toggle("list-view", button.getAttribute("data-view") === "list");
        button.parentElement.querySelectorAll("[data-view]").forEach(function (control) {
          control.classList.toggle("active", control === button);
        });
      });
    });
    document.querySelectorAll("[data-filter-open]").forEach(function (button) {
      button.addEventListener("click", function () {
        var panel = document.querySelector(".filter-sidebar");
        var backdrop = document.querySelector(".mobile-drawer__backdrop");
        if (panel) panel.classList.add("open");
        if (backdrop) backdrop.classList.add("open");
      });
    });
    document.querySelectorAll("[data-filter-close]").forEach(function (button) {
      button.addEventListener("click", function () {
        var panel = document.querySelector(".filter-sidebar");
        var backdrop = document.querySelector(".mobile-drawer__backdrop");
        if (panel) panel.classList.remove("open");
        if (backdrop) backdrop.classList.remove("open");
      });
    });
    document.querySelectorAll("[data-password-toggle]").forEach(function (button) {
      button.addEventListener("click", function () {
        var input = document.getElementById(button.getAttribute("aria-controls"));
        if (!input) return;
        input.type = input.type === "password" ? "text" : "password";
        button.setAttribute("aria-label", input.type === "password" ? "Show password" : "Hide password");
      });
    });
    document.querySelectorAll("[data-password-strength]").forEach(function (input) {
      input.addEventListener("input", function () {
        var score = (input.value.length >= 8) + (/[A-Z]/.test(input.value)) + (/[0-9]/.test(input.value)) + (/[^A-Za-z0-9]/.test(input.value));
        var meter = document.querySelector(input.getAttribute("data-password-strength"));
        if (meter) meter.querySelectorAll("i").forEach(function (bar, index) {
          bar.classList.toggle("is-active", index < score);
          bar.classList.toggle("is-weak", index < score && score < 2);
          bar.classList.toggle("is-medium", index < score && score >= 2 && score < 4);
          bar.classList.toggle("is-strong", index < score && score >= 4);
        });
      });
    });
    document.querySelectorAll("[data-share]").forEach(function (button) {
      button.addEventListener("click", function () {
        if (navigator.share) navigator.share({ title: document.title, url: window.location.href }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).then(function () { toast("Link copied."); });
        else toast("Copy this page URL to share.");
      });
    });
    document.querySelectorAll("[data-check-pin]").forEach(function (button) {
      button.addEventListener("click", function () {
        var input = document.querySelector("#delivery-pin");
        var message = document.querySelector("[data-pin-result]");
        var valid = input && /^[1-9][0-9]{5}$/.test(input.value);
        if (message) message.textContent = valid
          ? "PIN code format looks valid. Delivery availability is confirmed at checkout."
          : "Enter a valid 6-digit PIN code.";
      });
    });
    document.querySelectorAll("[data-newsletter]").forEach(function (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!form.reportValidity()) return;
        toast("Thanks for subscribing to Book Heaven.");
        form.reset();
      });
    });
    document.querySelectorAll("[data-review-form],[data-contact-form]").forEach(function (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!form.reportValidity()) return;
        toast("Thank you. This demo form is ready for a backend connection.");
        form.reset();
      });
    });
    document.querySelectorAll("[data-demo-form]").forEach(function (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!form.reportValidity()) return;
        toast(form.getAttribute("data-demo-message") || "This demo form is not connected to a service yet.");
      });
    });
    document.querySelectorAll("[data-checkout-next]").forEach(function (button) {
      button.addEventListener("click", function () {
        var current = document.querySelector("[data-checkout-panel]:not([hidden])");
        var form = current && current.querySelector("form");
        if (form && !form.reportValidity()) return;
        var panels = Array.prototype.slice.call(document.querySelectorAll("[data-checkout-panel]"));
        var index = panels.indexOf(current);
        if (current) current.hidden = true;
        if (panels[index + 1]) panels[index + 1].hidden = false;
        document.querySelectorAll(".stepper__step").forEach(function (step, i) {
          step.classList.toggle("active", i === index + 1);
          step.classList.toggle("done", i <= index);
        });
      });
    });
  });
}());
