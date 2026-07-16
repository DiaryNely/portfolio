(function () {
  "use strict";

  var reduce = window.matchMedia
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var y = document.getElementById("yr");
  if (y) y.textContent = new Date().getFullYear();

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
      }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
      items.forEach(function (el) { io.observe(el); });
    }
  }

  var behavior = reduce ? "auto" : "smooth";

  var projs = Array.prototype.slice.call(document.querySelectorAll(".proj[id]"));
  if (projs.length) {
    var jumps = Array.prototype.slice.call(document.querySelectorAll(".jump a"));

    var show = function (id, scroll) {
      var target = document.getElementById(id);
      if (!target || projs.indexOf(target) === -1) target = projs[0];
      projs.forEach(function (s) { s.hidden = (s !== target); });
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

  document.querySelectorAll("[data-carousel]").forEach(function (root) {
    var track = root.querySelector(".carousel__track");
    var dotsBox = root.querySelector(".carousel__dots");
    if (!track) return;
    var slides = Array.prototype.slice.call(track.children);
    if (slides.length < 2) {
      root.querySelectorAll(".carousel__btn").forEach(function (b) { b.hidden = true; });
      return;
    }

    var goTo = function (i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: track.clientWidth * i, behavior: behavior });
    };

    var dots = slides.map(function (_, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Capture " + (i + 1) + " sur " + slides.length);
      b.addEventListener("click", function () { goTo(i); });
      dotsBox.appendChild(b);
      return b;
    });

    var setOn = function (i) {
      dots.forEach(function (d, j) { d.classList.toggle("on", j === i); });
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
