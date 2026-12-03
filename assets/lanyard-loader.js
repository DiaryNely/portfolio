/* Charge la carte 3D (React + Three.js, assets/lanyard.bundle.js) seulement quand
   la photo du hero est visible. En cas d'échec, la photo statique reste en place. */
(function () {
  var root = document.documentElement;
  var holder = document.querySelector("[data-lanyard]");
  if (!holder || !root.classList.contains("lanyard-on")) return;

  function fallback() { root.classList.remove("lanyard-on"); }

  function load() {
    var s = document.createElement("script");
    s.src = "assets/lanyard.bundle.js";
    s.onerror = fallback;
    document.body.appendChild(s);
  }

  if (!window.IntersectionObserver) return fallback();
  var io = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    load();
  });
  io.observe(holder.parentNode);
})();
