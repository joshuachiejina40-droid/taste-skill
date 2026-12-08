/* Personal Branding for the Invisible Expert - interactions.
   No window scroll listeners. Reveals use IntersectionObserver.
   Motion respects prefers-reduced-motion. */

(function () {
  "use strict";

  /* Owner: paste your store links here.
     Gumroad example: "https://yourname.gumroad.com/l/invisible-expert"
     Nestuge example: "https://nestuge.com/your-product-link"
     Leave as "#" to show the setup note until links are added. */
  var CHECKOUT_LINKS = {
    gumroad: "#",
    nestuge: "#"
  };

  /* Newsletter endpoint. Paste your provider form URL here when ready.
     Leave empty until a compatible provider endpoint is configured. */
  var NEWSLETTER_ENDPOINT = "";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Footer year */
  var yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* Navigation toggle and overlay */
  var navToggle = document.getElementById("navToggle");
  var navOverlay = document.getElementById("navOverlay");

  function setMenu(open) {
    if (!navToggle || !navOverlay) return;
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) {
      navOverlay.hidden = false;
      requestAnimationFrame(function () {
        navOverlay.classList.add("open");
      });
      document.body.style.overflow = "hidden";
    } else {
      navOverlay.classList.remove("open");
      navOverlay.hidden = true;
      document.body.style.overflow = "";
    }
  }

  if (navToggle && navOverlay) {
    navToggle.addEventListener("click", function () {
      var open = navToggle.getAttribute("aria-expanded") !== "true";
      setMenu(open);
    });
    navOverlay.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false);
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        navToggle.focus();
      }
    });
  }

  /* Scroll reveals: fade up with blur, exponential ease-out in CSS */
  var revealEls = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  } else {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* Book cover tilt: subtle 3D follow, disabled for reduced motion and touch */
  var bookFrame = document.getElementById("bookFrame");
  if (bookFrame && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    var tiltRaf = null;
    bookFrame.addEventListener("pointermove", function (event) {
      if (tiltRaf) return;
      tiltRaf = requestAnimationFrame(function () {
        var rect = bookFrame.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width - 0.5;
        var y = (event.clientY - rect.top) / rect.height - 0.5;
        bookFrame.style.transform = "perspective(900px) rotateY(" + (x * 8).toFixed(2) + "deg) rotateX(" + (-y * 8).toFixed(2) + "deg)";
        tiltRaf = null;
      });
    });
    bookFrame.addEventListener("pointerleave", function () {
      bookFrame.style.transform = "";
    });
  }

  /* Newsletter form: visible label, error near field, loading and success states */
  var form = document.getElementById("newsletterForm");
  var emailInput = document.getElementById("newsletterEmail");
  var errorEl = document.getElementById("newsletterError");
  var statusEl = document.getElementById("newsletterStatus");
  var submitBtn = document.getElementById("newsletterSubmit");
  var successEl = document.getElementById("newsletterSuccess");

  function showError(message) {
    if (!errorEl || !emailInput) return;
    errorEl.textContent = message;
    errorEl.hidden = false;
    emailInput.setAttribute("aria-invalid", "true");
    emailInput.focus();
  }

  function clearError() {
    if (!errorEl || !emailInput) return;
    errorEl.textContent = "";
    errorEl.hidden = true;
    emailInput.removeAttribute("aria-invalid");
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  if (form && emailInput) {
    emailInput.addEventListener("input", clearError);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var value = emailInput.value.trim();
      if (!value) {
        showError("Enter your email address to join the free newsletter.");
        return;
      }
      if (!isValidEmail(value)) {
        showError("That email address does not look complete. Check it and try again.");
        return;
      }
      clearError();
      if (!NEWSLETTER_ENDPOINT) {
        if (statusEl) statusEl.textContent = "Newsletter signup is not connected yet. Please check back soon.";
        return;
      }
      if (submitBtn) {
        submitBtn.disabled = true;
        var label = submitBtn.querySelector("span");
        if (label) label.textContent = "Joining...";
      }
      if (statusEl) statusEl.textContent = "Joining the free newsletter...";

      function finish() {
        form.hidden = true;
        if (successEl) {
          successEl.hidden = false;
          successEl.focus();
        }
        if (statusEl) statusEl.textContent = "Subscribed. Check your inbox to confirm.";
      }

      if (NEWSLETTER_ENDPOINT) {
        fetch(NEWSLETTER_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: value })
        })
          .then(function (res) {
            if (!res.ok) throw new Error("Request failed");
            finish();
          })
          .catch(function () {
            if (submitBtn) {
              submitBtn.disabled = false;
              var label = submitBtn.querySelector("span");
              if (label) label.textContent = "Join free";
            }
            if (statusEl) statusEl.textContent = "";
            showError("Something went wrong. Check your connection and try again.");
          });
      }
    });
  }

  /* 90 day tracker: real component, persists in localStorage */
  var trackerGrid = document.getElementById("trackerGrid");
  var trackerCount = document.getElementById("trackerCount");
  var trackerPercent = document.getElementById("trackerPercent");
  var trackerFill = document.getElementById("trackerFill");
  var trackerBar = document.getElementById("trackerBar");
  var STORAGE_KEY = "ie-90day";

  function loadDays() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function saveDays(days) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(days));
    } catch (err) {
      /* Storage unavailable. The tracker still works for this visit. */
    }
  }

  if (trackerGrid) {
    var done = loadDays();
    var buttons = [];
    for (var day = 1; day <= 90; day++) {
      (function (n) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tracker-day";
        btn.textContent = String(n);
        btn.setAttribute("aria-pressed", done.indexOf(n) !== -1 ? "true" : "false");
        btn.setAttribute("aria-label", "Day " + n);
        btn.addEventListener("click", function () {
          var idx = done.indexOf(n);
          if (idx === -1) {
            done.push(n);
          } else {
            done.splice(idx, 1);
          }
          btn.setAttribute("aria-pressed", done.indexOf(n) !== -1 ? "true" : "false");
          saveDays(done);
          renderTracker();
        });
        trackerGrid.appendChild(btn);
        buttons.push(btn);
      })(day);
    }

    function renderTracker() {
      var count = done.length;
      var pct = Math.round((count / 90) * 100);
      if (trackerCount) trackerCount.textContent = String(count);
      if (trackerPercent) trackerPercent.textContent = pct + "%";
      if (trackerFill) trackerFill.style.width = pct + "%";
      if (trackerBar) trackerBar.setAttribute("aria-valuenow", String(count));
    }
    renderTracker();
  }

  /* FAQ accordion: one open at a time, keyboard accessible */
  var faqButtons = document.querySelectorAll(".faq-btn");
  faqButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var isOpen = btn.getAttribute("aria-expanded") === "true";
      faqButtons.forEach(function (other) {
        other.setAttribute("aria-expanded", "false");
        var panel = other.parentElement.nextElementSibling;
        if (panel) panel.hidden = true;
      });
      if (!isOpen) {
        btn.setAttribute("aria-expanded", "true");
        var panel = btn.parentElement.nextElementSibling;
        if (panel) panel.hidden = false;
      }
    });
  });

  /* Checkout modal for unconnected store links */
  var modal = document.getElementById("checkoutModal");
  var modalText = document.getElementById("modalText");
  var lastFocus = null;

  function openModal(store) {
    if (!modal) return;
    lastFocus = document.activeElement;
    if (modalText) {
      var name = store === "nestuge" ? "Nestuge" : "Gumroad";
      modalText.textContent =
        "Checkout for " + name + " is not connected yet. Add your " + name + " product link in app.js under CHECKOUT_LINKS, then this button will open your store.";
    }
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    var closeBtn = modal.querySelector("button[data-close]");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.querySelectorAll("[data-checkout]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      var store = link.getAttribute("data-checkout");
      var url = CHECKOUT_LINKS[store];
      if (url && url !== "#") {
        link.setAttribute("href", url);
        link.setAttribute("target", "_blank");
        link.setAttribute("rel", "noopener noreferrer");
        return;
      }
      event.preventDefault();
      openModal(store);
    });
  });

  if (modal) {
    modal.querySelectorAll("[data-close]").forEach(function (el) {
      el.addEventListener("click", closeModal);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !modal.hidden) closeModal();
    });
  }
})();
