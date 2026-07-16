(function () {
  "use strict";

  var docEl = document.documentElement;
  var reduce = window.matchMedia
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var behavior = reduce ? "auto" : "smooth";

  var y = document.getElementById("yr");
  if (y) y.textContent = new Date().getFullYear();

  /* Thème clair / sombre */
  var THEME_COLORS = { light: "#fafafa", dark: "#0b0b0d" };

  function currentTheme() {
    var forced = docEl.getAttribute("data-theme");
    if (forced === "dark" || forced === "light") return forced;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark" : "light";
  }

  function applyMetaColor(theme) {
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      m.setAttribute("content", THEME_COLORS[theme]);
    });
  }

  document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      docEl.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      applyMetaColor(next);
    });
  });

  /* Menu mobile */
  var burger = document.querySelector("[data-menu-toggle]");
  var menu = document.getElementById("menu");
  if (burger && menu) {
    var setMenu = function (open) {
      menu.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
      document.body.classList.toggle("lock", open);
    };
    burger.addEventListener("click", function () {
      setMenu(!menu.classList.contains("open"));
    });
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("open")) {
        setMenu(false);
        burger.focus();
      }
    });
  }

  /* Révélation au scroll */
  var items = document.querySelectorAll(".rv");
  if (items.length) {
    if (reduce || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add("in");
          io.unobserve(e.target);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
      items.forEach(function (el) { io.observe(el); });
    }
  }

  /* Inclinaison 3D au pointeur (portrait et cartes projets) */
  var fineHover = window.matchMedia
    && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (fineHover && !reduce) {
    document.querySelectorAll("[data-tilt], [data-tilt3d]").forEach(function (el) {
      var isCard = el.hasAttribute("data-tilt3d");
      var max = isCard ? 4.5 : 7;
      var raf = 0, rx = 0, ry = 0, px = 50, py = 50;
      var render = function () {
        raf = 0;
        el.style.transform =
          "perspective(900px) rotateX(" + rx + "deg) rotateY(" + ry + "deg)"
          + (isCard ? " translateY(-4px)" : "");
        if (isCard) {
          el.style.setProperty("--mx", px + "%");
          el.style.setProperty("--my", py + "%");
        }
      };
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var yv = (e.clientY - r.top) / r.height;
        px = x * 100; py = yv * 100;
        ry = (x - 0.5) * max;
        rx = (0.5 - yv) * max;
        if (!raf) raf = requestAnimationFrame(render);
      });
      el.addEventListener("pointerleave", function () {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        el.style.transform = "";
      });
    });
  }

  /* Page projets : un seul projet affiché, choisi par l'ancre */
  var projs = Array.prototype.slice.call(document.querySelectorAll(".proj[id]"));
  if (projs.length) {
    var jumps = Array.prototype.slice.call(document.querySelectorAll(".jump a"));

    var show = function (id, scroll) {
      var target = document.getElementById(id);
      if (!target || projs.indexOf(target) === -1) target = projs[0];
      projs.forEach(function (s) {
        s.hidden = (s !== target);
        s.classList.remove("enter");
      });
      void target.offsetWidth;
      target.classList.add("enter");
      target.querySelectorAll(".rv").forEach(function (el) { el.classList.add("in"); });
      jumps.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + target.id;
        a.classList.toggle("on", on);
        if (on) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
      if (scroll) window.scrollTo({ top: 0, behavior: behavior });
    };

    show(decodeURIComponent((location.hash || "").slice(1)), false);
    if (location.hash) window.scrollTo(0, 0);
    window.addEventListener("hashchange", function () {
      show(decodeURIComponent(location.hash.slice(1)), true);
    });
  }

  /* Carrousels */
  document.querySelectorAll("[data-carousel]").forEach(function (root) {
    var track = root.querySelector(".carousel__track");
    var dotsBox = root.querySelector(".carousel__dots");
    var count = root.querySelector("[data-count]");
    if (!track) return;
    var slides = Array.prototype.slice.call(track.children);
    if (slides.length < 2) {
      root.querySelectorAll(".carousel__btn").forEach(function (b) { b.hidden = true; });
      if (count) count.hidden = true;
      return;
    }

    var goTo = function (i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: track.clientWidth * i, behavior: behavior });
    };

    var dots = [];
    if (dotsBox) {
      dots = slides.map(function (_, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", "Capture " + (i + 1) + " sur " + slides.length);
        b.addEventListener("click", function () { goTo(i); });
        dotsBox.appendChild(b);
        return b;
      });
    }

    var setOn = function (i) {
      dots.forEach(function (d, j) { d.classList.toggle("on", j === i); });
      if (count) count.textContent = (i + 1) + " / " + slides.length;
    };
    setOn(0);

    if ("IntersectionObserver" in window) {
      var watch = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) setOn(slides.indexOf(e.target));
        });
      }, { root: track, threshold: 0.6 });
      slides.forEach(function (s) { watch.observe(s); });
    }

    root.querySelectorAll("[data-dir]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var current = Math.round(track.scrollLeft / track.clientWidth);
        goTo(current + Number(btn.getAttribute("data-dir")));
      });
    });
  });
})();
