/* Naturale Home — site behaviour (no dependencies) */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.remove("no-js");

  /* Header shadow on scroll */
  var header = document.querySelector(".site-header");
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* Mobile navigation */
  var toggle = document.querySelector(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll(".nav a").forEach(function (a) {
      a.addEventListener("click", function () { document.body.classList.remove("nav-open"); toggle.setAttribute("aria-expanded", "false"); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("nav-open")) { document.body.classList.remove("nav-open"); toggle.setAttribute("aria-expanded", "false"); toggle.focus(); }
    });
  }

  /* Home hero: if the brand reference image is missing, show the live wordmark over a fallback photo */
  var heroImg = document.querySelector("[data-hero-img]");
  if (heroImg) {
    var fallback = heroImg.getAttribute("data-fallback");
    var useFallback = function () {
      if (heroImg.dataset.failed) return;
      heroImg.dataset.failed = "1";
      heroImg.closest(".hero-home").classList.add("hero-home--fallback");
      if (fallback) heroImg.src = fallback;
      heroImg.alt = "Bright, calm living room";
    };
    heroImg.addEventListener("error", useFallback);
    if (heroImg.complete && heroImg.naturalWidth === 0) useFallback();
  }

  /* Reveal on scroll */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add("is-visible"); }); }

  /* Scroll-spy for sub navigation and table of contents */
  var spyLinks = document.querySelectorAll("[data-spy] a[href^='#']");
  if (spyLinks.length && "IntersectionObserver" in window) {
    var map = {};
    spyLinks.forEach(function (a) { var t = document.querySelector(a.getAttribute("href")); if (t) map[t.id] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          spyLinks.forEach(function (l) { l.classList.remove("is-active"); });
          map[en.target.id].classList.add("is-active");
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(map).forEach(function (id) { spy.observe(document.getElementById(id)); });
  }

  /* Pre-select a service from ?service=... on enquiry forms */
  var params = new URLSearchParams(window.location.search);
  var svc = params.get("service");
  if (svc) {
    document.querySelectorAll("select[data-service-select]").forEach(function (sel) {
      Array.prototype.forEach.call(sel.options, function (o) { if (o.value === svc || o.dataset.slug === svc) sel.value = o.value; });
    });
  }

  /* Forms: absolute redirect URL, CV validation, submitting state */
  var MAX_CV = 5 * 1024 * 1024;
  document.querySelectorAll("form[data-form]").forEach(function (form) {
    var next = form.querySelector("input[name='_next']");
    if (next && window.location.protocol.indexOf("http") === 0) {
      next.value = new URL(next.getAttribute("data-path") || "thanks.html", window.location.href).href;
    }
    var file = form.querySelector("input[type='file']");
    if (file) {
      var drop = file.closest(".file-drop");
      var nameEl = drop && drop.querySelector(".file-name");
      var field = file.closest(".field");
      var check = function () {
        var f = file.files && file.files[0];
        var msg = "";
        if (f) {
          var ok = /\.(pdf|docx?|odt|rtf)$/i.test(f.name);
          if (!ok) msg = "Please upload a PDF, Word, ODT or RTF document.";
          else if (f.size > MAX_CV) msg = "Your CV must be smaller than 5 MB.";
          if (nameEl) nameEl.textContent = f.name;
        } else if (nameEl) { nameEl.textContent = ""; }
        file.setCustomValidity(msg);
        if (field) { field.classList.toggle("has-error", !!msg); var e = field.querySelector(".error"); if (e) e.textContent = msg; }
      };
      file.addEventListener("change", check);
      if (drop) {
        ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.add("is-dragover"); }); });
        ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove("is-dragover"); }); });
      }
    }
    form.addEventListener("submit", function (e) {
      if (!form.checkValidity()) { e.preventDefault(); form.reportValidity(); return; }
      var btn = form.querySelector("button[type='submit']");
      if (btn) { btn.disabled = true; btn.dataset.label = btn.innerHTML; btn.textContent = "Sending…"; }
      if (!form.hasAttribute("data-ajax") || !window.fetch) return; // normal post + redirect to thanks page
      e.preventDefault();
      var status = form.querySelector(".form-status");
      if (status) { status.textContent = ""; status.classList.remove("is-error"); }
      var data = {};
      new FormData(form).forEach(function (v, k) { if (k !== "_next") data[k] = v; });
      fetch(form.action.replace("formsubmit.co/", "formsubmit.co/ajax/"), {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (String(res.success) !== "true") throw new Error(res.message || "Failed");
        form.reset();
        form.dispatchEvent(new CustomEvent("sent", { bubbles: true }));
      }).catch(function () {
        if (status) { status.classList.add("is-error"); status.textContent = "Sorry, your enquiry couldn't be sent just now. Please try again, or call or WhatsApp us using the details below."; }
      }).then(function () {
        if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.label; }
      });
    });
  });
  /* Re-enable buttons if the user comes back with the browser's back button */
  window.addEventListener("pageshow", function () {
    document.querySelectorAll("form[data-form] button[type='submit'][disabled]").forEach(function (b) { b.disabled = false; if (b.dataset.label) b.innerHTML = b.dataset.label; });
  });

  /* Pop-up forms: any link to #quote or #apply opens the matching pop-up.
     data-quote="service-slug" pre-selects a service; data-role="Role name" pre-selects a role. */
  var modals = {};
  document.querySelectorAll(".quote-overlay[id]").forEach(function (m) { modals[m.id] = m; });
  var current = null, lastFocus = null;
  var preselect = function (select, test) {
    if (!select) return;
    Array.prototype.forEach.call(select.options, function (o) { if (test(o)) select.value = o.value; });
  };
  var openModal = function (id, opener) {
    var m = modals[id]; if (!m) return;
    if (current) closeModal(true);
    lastFocus = document.activeElement; current = m;
    var wrap = m.querySelector(".quote-form-wrap"), ok = m.querySelector(".quote-success");
    if (wrap) wrap.hidden = false; if (ok) ok.hidden = true;
    var slug = opener ? opener.getAttribute("data-quote") : params.get("service");
    if (slug) preselect(m.querySelector("[data-service-select]"), function (o) { return o.dataset.slug === slug; });
    var role = opener && opener.getAttribute("data-role");
    if (role) preselect(m.querySelector("[data-role-select]"), function (o) { return o.value === role; });
    m.classList.add("open"); m.setAttribute("aria-hidden", "false");
    document.body.classList.add("quote-open"); document.body.classList.remove("nav-open");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
    setTimeout(function () { var f = m.querySelector("input:not([type=hidden]):not(.hp)"); if (f) f.focus({ preventScroll: true }); }, 60);
  };
  var closeModal = function (silent) {
    if (!current) return;
    current.classList.remove("open"); current.setAttribute("aria-hidden", "true"); current = null;
    document.body.classList.remove("quote-open");
    if (modals[location.hash.slice(1)]) history.replaceState(null, "", location.pathname + location.search);
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href^='#']");
    var id = a && a.getAttribute("href").slice(1);
    if (id && modals[id] && !modals[id].contains(a)) { e.preventDefault(); openModal(id, a); return; }
    if (current && (e.target.closest("[data-quote-close]") || e.target === current)) { e.preventDefault(); closeModal(); }
  });
  document.addEventListener("keydown", function (e) {
    if (!current) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "Tab") { /* keep focus inside the pop-up */
      var els = Array.prototype.filter.call(current.querySelectorAll("a[href], button:not([disabled]), input:not([type=hidden]):not(.hp), select, textarea"), function (el) { return el.offsetParent !== null; });
      if (!els.length) return;
      var first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  Object.keys(modals).forEach(function (id) {
    var m = modals[id];
    m.addEventListener("sent", function () {
      var wrap = m.querySelector(".quote-form-wrap"), ok = m.querySelector(".quote-success");
      if (wrap && ok) { wrap.hidden = true; ok.hidden = false; m.querySelector(".quote-modal").scrollTop = 0; }
    });
  });
  /* Open automatically from links such as careers.html#apply or ?service=slug#quote */
  if (modals[location.hash.slice(1)]) openModal(location.hash.slice(1), null);

  /* Rotating line under the hero logo */
  document.querySelectorAll("[data-rotate]").forEach(function (box) {
    var items = box.querySelectorAll("span");
    if (items.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var i = 0;
    setInterval(function () {
      if (document.hidden) return;
      var cur = items[i];
      i = (i + 1) % items.length;
      cur.classList.remove("is-active"); cur.classList.add("is-leaving");
      setTimeout(function () { cur.classList.remove("is-leaving"); }, 900);
      items[i].classList.add("is-active");
    }, 3800);
  });

  /* Services dropdown: tap to expand in the mobile menu */
  document.querySelectorAll(".drop-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var li = btn.closest(".has-drop");
      var open = li.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  /* Myth / fact flip cards */
  document.querySelectorAll(".myth").forEach(function (card) {
    card.addEventListener("click", function () {
      var on = card.classList.toggle("is-flipped");
      card.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });

  /* Footer year */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
