/* ============================================================
   Capteurs de mouvement — consentement et inclinaison
   ------------------------------------------------------------
   Un bandeau, façon cookies, est affiché à l'ouverture sur les
   appareils tactiles. Le choix est mémorisé (localStorage
   "motion-consent") : il n'est jamais redemandé.

   L'inclinaison est publiée dans window.__tilt = { x, y }
   (valeurs lissées entre -1 et 1) et lue par les flocons
   (assets/snow.js) ainsi que par le badge 3D.

   Une secousse du téléphone (événement devicemotion) déclenche
   l'événement "badge:shake" { detail: { power, dir } } que le badge 3D
   écoute pour recevoir une impulsion.

   Pour tout désactiver : var MOTION = false; ci-dessous.
   ============================================================ */
(function () {
  "use strict";

  /* --- Interrupteur général ------------------------------------------- */
  var MOTION = true;

  if (!MOTION) return;
  if (
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return; // on respecte le réglage système
  }

  var KEY = "motion-consent";
  var banner = document.querySelector("[data-motion]");
  var tilt = (window.__tilt = { x: 0, y: 0 });

  var listening = false;
  var rawX = 0;
  var rawY = 0;
  var smoothX = 0;
  var smoothY = 0;
  var raf = 0;

  function store(value) {
    try {
      localStorage.setItem(KEY, value);
    } catch (e) {}
  }

  function saved() {
    try {
      return localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
  }

  function coarsePointer() {
    return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  }

  function hide() {
    if (banner) banner.hidden = true;
  }

  function onOrient(event) {
    if (event.gamma == null && event.beta == null) return; // pas de capteur
    var gamma = event.gamma || 0; // gauche / droite, -90..90
    var beta = event.beta || 0;   // avant / arrière, -180..180
    rawX = Math.max(-1, Math.min(1, gamma / 45));
    rawY = Math.max(-1, Math.min(1, (beta - 45) / 45));
  }

  var SHAKE_MIN = 14;     // m/s² : en dessous, simple geste ou marche
  var SHAKE_PAUSE = 350;  // ms entre deux secousses
  var lastShake = 0;

  function onMotion(event) {
    var a = event.acceleration;
    var g = event.accelerationIncludingGravity;
    var x, y, z, mag;
    if (a && a.x != null) {
      x = a.x; y = a.y || 0; z = a.z || 0;
      mag = Math.sqrt(x * x + y * y + z * z);
    } else if (g && g.x != null) {
      x = g.x; y = g.y || 0; z = g.z || 0;
      mag = Math.abs(Math.sqrt(x * x + y * y + z * z) - 9.81);
    } else {
      return; // pas d'accéléromètre
    }
    if (mag < SHAKE_MIN) return;
    var now = Date.now();
    if (now - lastShake < SHAKE_PAUSE) return;
    lastShake = now;
    var power = Math.max(0.4, Math.min(1, 0.4 + (mag - SHAKE_MIN) / 20));
    window.dispatchEvent(new CustomEvent("badge:shake", {
      detail: { power: power, dir: x === 0 ? 0 : (x > 0 ? -1 : 1) }
    }));
  }

  function pump() {
    // Lissage : le capteur est bruité, sans filtre les flocons tremblent.
    smoothX += (rawX - smoothX) * 0.12;
    smoothY += (rawY - smoothY) * 0.12;
    tilt.x = Math.round(smoothX * 1000) / 1000;
    tilt.y = Math.round(smoothY * 1000) / 1000;
    raf = window.requestAnimationFrame(pump);
  }

  function enable() {
    if (listening) return;
    listening = true;
    window.addEventListener("deviceorientation", onOrient);
    window.addEventListener("devicemotion", onMotion);
    raf = window.requestAnimationFrame(pump);
  }

  function pause() {
    if (!raf) return;
    window.cancelAnimationFrame(raf);
    raf = 0;
  }

  function awake() {
    if (listening && !raf && !document.hidden) raf = window.requestAnimationFrame(pump);
  }

  function decide(granted) {
    hide();
    store(granted ? "granted" : "denied");
    if (granted) enable();
  }

  // iOS 13+ demande une autorisation explicite, appelée depuis un clic.
  // Ailleurs (Android/Chrome) l'événement arrive directement.
  function ask(api) {
    if (!api) return Promise.resolve(false);
    if (typeof api.requestPermission !== "function") return Promise.resolve(true);
    try {
      return Promise.resolve(api.requestPermission())
        .then(function (state) { return state === "granted"; })
        .catch(function () { return false; });
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  function request() {
    if (!window.DeviceOrientationEvent && !window.DeviceMotionEvent) return Promise.resolve(false);
    // Les deux demandes partent dans le même clic (exigé par iOS).
    return Promise.all([ask(window.DeviceOrientationEvent), ask(window.DeviceMotionEvent)])
      .then(function (r) { return r[0] || r[1]; });
  }

  if (banner) {
    banner.addEventListener("click", function (event) {
      var target = event.target;
      var accept = target.closest ? target.closest("[data-motion-accept]") : null;
      var deny = target.closest ? target.closest("[data-motion-deny]") : null;

      if (accept) {
        accept.disabled = true;
        request().then(function (granted) {
          decide(granted);
        });
      } else if (deny) {
        decide(false);
      }
    });
  }

  var choice = saved();
  if (choice === "granted") {
    hide();
    enable();
  } else if (choice === "denied") {
    hide();
  } else if (coarsePointer()) {
    if (banner) banner.hidden = false; // la demande apparaît à l'ouverture
  } else {
    hide(); // pas de capteur sur un ordinateur de bureau
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) pause();
    else awake();
  });
})();
