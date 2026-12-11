/* ============================================================
   Flocons de neige — décor d'hiver du portfolio
   ------------------------------------------------------------
   Pour désactiver l'effet après les fêtes, une seule ligne :

       var WINTER = true;   ->   var WINTER = false;

   (ou supprimer la balise <script src="assets/snow.js"> de index.html)

   Aucun bouton dans l'interface : tout le branchement se fait ici.
   ============================================================ */
(function () {
  "use strict";

  /* --- Interrupteur général ------------------------------------------- */
  var WINTER = true;

  /* --- Réglages -------------------------------------------------------- */
  var FLAKES_PER_PIXEL = 1 / 6000; // plus grand = moins de flocons
  var MIN_FLAKES = 70;
  var MAX_FLAKES = 260;
  var WIND = 14;                   // dérive horizontale, en px/s

  if (!WINTER) return;
  if (
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return; // on respecte le réglage système
  }

  var canvas = document.createElement("canvas");
  canvas.className = "snow";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;" +
    "pointer-events:none;z-index:200;";
  if (!canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var root = document.documentElement;
  var flakes = [];
  var w = 0;
  var h = 0;
  var dpr = 1;
  var time = 0;
  var last = 0;
  var tiltWind = 0;
  var raf = 0;
  var color = "255,255,255";
  var sprites = {};

  function isDark() {
    var explicit = root.getAttribute("data-theme");
    if (explicit === "dark") return true;
    if (explicit === "light") return false;
    return !!(
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    );
  }

  // Un flocon blanc serait invisible sur le fond clair : on le teinte alors
  // d'un gris-bleu doux, et on garde le blanc pur sur fond sombre.
  function pickColor() {
    var next = isDark() ? "255,255,255" : "70,92,130";
    if (next !== color) {
      color = next;
      sprites = {}; // les cristaux doivent être redessinés
    }
  }

  /* Cristal à six branches, pré-rendu une fois par taille et par couleur :
     bien plus rapide que de tracer les branches à chaque image. */
  function sprite(size) {
    var key = size + "|" + color;
    var cached = sprites[key];
    if (cached) return cached;

    var px = Math.max(8, Math.round(size * dpr));
    var c = document.createElement("canvas");
    c.width = px;
    c.height = px;
    var g = c.getContext("2d");
    var R = px * 0.43;

    g.translate(px / 2, px / 2);
    g.strokeStyle = "rgba(" + color + ",0.95)";
    g.fillStyle = "rgba(" + color + ",0.95)";
    g.lineWidth = Math.max(0.8, px * 0.05);
    g.lineCap = "round";
    g.lineJoin = "round";

    for (var i = 0; i < 6; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);

      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -R);

      // Deux paires de ramilles le long de chaque branche
      var stops = [0.48, 0.78];
      for (var j = 0; j < stops.length; j++) {
        var at = R * stops[j];
        var len = R * (j === 0 ? 0.36 : 0.24);
        var dy = len * 0.5;          // cos(60°)
        var dx = len * 0.866;        // sin(60°)
        g.moveTo(0, -at);
        g.lineTo(-dx, -at - dy);
        g.moveTo(0, -at);
        g.lineTo(dx, -at - dy);
      }
      g.stroke();
      g.restore();
    }

    // Cœur hexagonal du cristal
    g.beginPath();
    g.arc(0, 0, Math.max(0.7, R * 0.09), 0, Math.PI * 2);
    g.fill();

    sprites[key] = c;
    return c;
  }

  function makeFlake(anywhereVertically) {
    var depth = Math.random(); // 0 = loin, 1 = proche
    return {
      x: Math.random() * w,
      y: anywhereVertically ? Math.random() * h : -14 - Math.random() * h * 0.2,
      size: Math.round(5 + depth * 9), // 5 à 14 px, taille entière = sprite réutilisé
      vy: 14 + depth * 46,             // vitesse de chute, px/s
      sway: 6 + depth * 20,            // amplitude du balancement
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.9, // rotation lente, rad/s
      phase: Math.random() * Math.PI * 2,
      freq: 0.3 + Math.random() * 0.7,
      alpha: 0.3 + depth * 0.5
    };
  }

  function resize() {
    var nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (nextDpr !== dpr) {
      dpr = nextDpr;
      sprites = {};
    }
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var target = Math.round(w * h * FLAKES_PER_PIXEL);
    target = Math.max(MIN_FLAKES, Math.min(MAX_FLAKES, target));

    if (flakes.length > target) flakes.length = target;
    while (flakes.length < target) flakes.push(makeFlake(true));
  }

  function draw(ts) {
    var dt = last ? Math.min((ts - last) / 1000, 0.05) : 1 / 60;
    last = ts;
    time += dt;

    ctx.clearRect(0, 0, w, h);

    // Inclinaison du téléphone (assets/motion.js) : le vent suit le geste.
    var goal = window.__tilt ? window.__tilt.x * 70 : 0;
    tiltWind += (goal - tiltWind) * Math.min(1, dt * 3);

    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];

      f.y += f.vy * dt;
      f.x += (WIND + tiltWind) * dt * (0.5 + f.size / 18);
      f.rot += f.spin * dt;

      if (f.y > h + 16) {
        f.y = -16;
        f.x = Math.random() * w;
      }
      if (f.x > w + 24) f.x = -24;

      var x = f.x + Math.sin(time * f.freq + f.phase) * f.sway;

      ctx.save();
      ctx.globalAlpha = f.alpha;
      ctx.translate(x, f.y);
      ctx.rotate(f.rot);
      ctx.drawImage(sprite(f.size), -f.size / 2, -f.size / 2, f.size, f.size);
      ctx.restore();
    }

    raf = window.requestAnimationFrame(draw);
  }

  function start() {
    if (raf) return;
    last = 0;
    raf = window.requestAnimationFrame(draw);
  }

  function stop() {
    if (!raf) return;
    window.cancelAnimationFrame(raf);
    raf = 0;
  }

  pickColor();
  resize();
  document.body.appendChild(canvas);
  start();

  window.addEventListener("resize", function () {
    pickColor();
    resize();
  });

  // L'onglet en arrière-plan ne consomme rien.
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });

  // Le thème clair/sombre peut changer sans rechargement.
  if (window.MutationObserver) {
    new MutationObserver(function () {
      pickColor();
    }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  }
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) {
      mq.addEventListener("change", pickColor);
    } else if (mq.addListener) {
      mq.addListener(pickColor);
    }
  }
})();
