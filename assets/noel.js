/* ============================================================
   Décor de Noël — sapin et musique de fond
   ------------------------------------------------------------
   Pour désactiver après les fêtes, une seule ligne :

       var NOEL = true;   ->   var NOEL = false;

   (ou supprimer la balise <script src="assets/noel.js"> de index.html)

   Musique actuelle : « Silent Night » par Starlifter and Roots in Blue
   (United States Air Force Band of Mid-America, 2020), domaine public
   (œuvre du gouvernement américain), via Wikimedia Commons :
   https://commons.wikimedia.org/wiki/File:Silent_Night_(2020)_-_Starlifter_and_Roots_in_Blue_-_United_States_Air_Force_Band_of_Mid-America.mp3

   Si le fichier assets/noel.mp3 existe, il est lu en boucle
   (n'y mettre qu'une musique dont vous avez les droits : libre de droits,
   Creative Commons avec mention, ou achetée). Sinon, « Jingle Bells » et
   « Douce nuit » (domaine public) sont jouées en direct par Web Audio.
   Les navigateurs interdisent le son avant un geste de l'utilisateur :
   la musique est activée par défaut : elle démarre tout de suite si le navigateur l'autorise, sinon au premier clic, toucher ou appui sur une touche.
   Le bouton ♪ (en bas à droite) la coupe ; le choix est mémorisé
   (localStorage "noel-music").
   ============================================================ */
(function () {
  "use strict";

  /* --- Interrupteur général ------------------------------------------- */
  var NOEL = true;

  /* --- Réglages -------------------------------------------------------- */
  var VOLUME = 0.16;      // 0 à 1, pour la musique synthétisée
  var FILE = "assets/noel.mp3";
  var FILE_VOLUME = 0.35; // 0 à 1, pour le fichier

  if (!NOEL) return;

  var KEY = "noel-music";
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function store(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
  }

  /* ------------------------------------------------------------
     Sapin
     ------------------------------------------------------------ */
  var css =
    ".noel-tree{position:fixed;left:14px;bottom:0;width:92px;height:auto;z-index:150;pointer-events:none;" +
    "filter:drop-shadow(0 4px 10px rgba(0,0,0,.35))}" +
    ".noel-tree .l{animation:noel-twinkle 2.4s ease-in-out infinite}" +
    ".noel-tree .l:nth-child(3n+1){animation-delay:-.8s}" +
    ".noel-tree .l:nth-child(3n+2){animation-delay:-1.6s}" +
    ".noel-tree .star{animation:noel-twinkle 3s ease-in-out infinite}" +
    "@keyframes noel-twinkle{0%,100%{opacity:1}50%{opacity:.25}}" +
    "@media (prefers-reduced-motion:reduce){.noel-tree .l,.noel-tree .star{animation:none}}" +
    "@media (max-width:720px){.noel-tree{width:64px;left:8px}}" +
    ".noel-music{position:fixed;right:14px;bottom:14px;z-index:210;width:44px;height:44px;border-radius:50%;" +
    "border:1px solid rgba(255,255,255,.25);background:rgba(15,23,42,.82);color:#fff;font:600 20px/1 system-ui,sans-serif;" +
    "cursor:pointer;display:grid;place-items:center;backdrop-filter:blur(6px);box-shadow:0 4px 14px rgba(0,0,0,.3)}" +
    ".noel-music:hover{background:rgba(37,99,235,.9)}" +
    ".noel-music:focus-visible{outline:2px solid #60a5fa;outline-offset:3px}" +
    ".noel-music[aria-pressed=false]::after{content:'';position:absolute;width:28px;height:2px;background:#fff;" +
    "transform:rotate(-45deg);border-radius:2px;box-shadow:0 0 0 1.5px rgba(15,23,42,.9)}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var NS = "http://www.w3.org/2000/svg";
  var tree = document.createElementNS(NS, "svg");
  tree.setAttribute("class", "noel-tree");
  tree.setAttribute("viewBox", "0 0 100 130");
  tree.setAttribute("aria-hidden", "true");
  var lights = [
    [50, 38, "#fde047"], [38, 55, "#f87171"], [62, 57, "#60a5fa"], [50, 70, "#fde047"],
    [28, 80, "#60a5fa"], [72, 82, "#fde047"], [44, 90, "#f87171"], [58, 94, "#fde047"],
    [20, 102, "#f87171"], [80, 104, "#60a5fa"], [36, 108, "#fde047"], [66, 108, "#f87171"]
  ];
  var svg =
    '<rect x="44" y="112" width="12" height="16" rx="2" fill="#7c4a21"/>' +
    '<polygon points="50,14 80,60 20,60" fill="#15803d"/>' +
    '<polygon points="50,34 88,86 12,86" fill="#16a34a"/>' +
    '<polygon points="50,56 96,114 4,114" fill="#22c55e"/>' +
    '<polygon points="50,2 54,11 63,11 56,17 59,26 50,21 41,26 44,17 37,11 46,11" class="star" fill="#facc15"/>';
  lights.forEach(function (p) {
    svg += '<circle class="l" cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="' + p[2] + '"/>';
  });
  tree.innerHTML = svg;
  document.body.appendChild(tree);

  /* ------------------------------------------------------------
     Musique (Web Audio)
     ------------------------------------------------------------ */
  var AC = window.AudioContext || window.webkitAudioContext;
  var F = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392, A: 440, B: 493.88,
            c: 523.25, d: 587.33, e: 659.25, f: 698.46 };

  // [note, durée en temps]
  var JINGLE = { bpm: 150, notes: [
    ["E",1],["E",1],["E",2],["E",1],["E",1],["E",2],["E",1],["G",1],["C",1.5],["D",.5],["E",4],
    ["F",1],["F",1],["F",1.5],["F",.5],["F",1],["E",1],["E",1],["E",.5],["E",.5],
    ["G",1],["G",1],["F",1],["D",1],["C",4]
  ]};
  var SILENT = { bpm: 84, notes: [
    ["G",1.5],["A",.5],["G",1],["E",3],["G",1.5],["A",.5],["G",1],["E",3],
    ["d",2],["d",1],["B",3],["c",2],["c",1],["G",3],
    ["A",2],["A",1],["c",1.5],["B",.5],["A",1],["G",1.5],["A",.5],["G",1],["E",3],
    ["A",2],["A",1],["c",1.5],["B",.5],["A",1],["G",1.5],["A",.5],["G",1],["E",3],
    ["d",2],["d",1],["f",1.5],["d",.5],["B",1],["c",3],["e",3],
    ["c",1],["G",1],["E",1],["G",1.5],["F",.5],["D",1],["C",3]
  ]};
  var SONGS = [JINGLE, SILENT];

  var ctx = null, master = null, on = false, timer = 0, song = 0, idx = 0, nextAt = 0;

  function tone(freq, when, dur) {
    var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.value = freq;
    o2.type = "sine"; o2.frequency.value = freq * 2; // harmonique, timbre de clochette
    var g2 = ctx.createGain(); g2.gain.value = 0.25;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.9, when + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.18, dur * 0.95));
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(master);
    o.start(when); o2.start(when);
    o.stop(when + dur + 0.1); o2.stop(when + dur + 0.1);
  }

  function schedule() {
    timer = 0;
    if (!on || !ctx) return;
    var s = SONGS[song];
    var beat = 60 / s.bpm;
    while (nextAt < ctx.currentTime + 0.6) {
      var n = s.notes[idx];
      tone(F[n[0]], nextAt, n[1] * beat);
      nextAt += n[1] * beat;
      idx++;
      if (idx >= s.notes.length) {
        idx = 0;
        song = (song + 1) % SONGS.length;
        nextAt += 2.5; // silence entre deux chants
        break;
      }
    }
    timer = window.setTimeout(schedule, 200);
  }

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "noel-music";
  btn.setAttribute("aria-label", "Musique de Noël");
  btn.setAttribute("title", "Musique de Noël");
  btn.textContent = "♪";
  btn.setAttribute("aria-pressed", "false");
  document.body.appendChild(btn);

  function setUI() { btn.setAttribute("aria-pressed", on ? "true" : "false"); }

  var audio = null, fileFailed = false;

  function playFile() {
    if (fileFailed) return false;
    if (!audio) {
      audio = new Audio(FILE);
      audio.loop = true;
      audio.volume = FILE_VOLUME;
      audio.addEventListener("error", function () {
        fileFailed = true; audio = null;
        if (on) play(); // repli sur la musique synthétisée
      });
    }
    var p = audio.play();
    if (p && p.then) p.then(function () { cleanup(); }, function () {
      if (audio && audio.error) return; // l'événement "error" prend le relais
      on = false; setUI();              // lecture refusée : on attend un geste
    });
    return true;
  }

  function play() {
    on = true;
    setUI();
    if (playFile()) return;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = VOLUME;
      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = 3200;
      master.connect(lp); lp.connect(ctx.destination);
    }
    var go = function () {
      if (ctx.state !== "running") { on = false; setUI(); return; } // pas encore de geste
      cleanup();
      nextAt = Math.max(nextAt, ctx.currentTime + 0.1);
      if (!timer) schedule();
    };
    if (ctx.state === "suspended") ctx.resume().then(go, go); else go();
  }

  function stop() {
    on = false;
    setUI();
    if (audio) audio.pause();
    if (timer) { window.clearTimeout(timer); timer = 0; }
    if (ctx && ctx.state === "running") ctx.suspend();
  }

  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    if (on) { store("off"); stop(); } else { store("on"); play(); }
  });

  // Activée par défaut : on tente de démarrer tout de suite. Si le navigateur
  // refuse (lecture automatique bloquée), elle démarre au premier geste.
  function firstGesture(e) {
    if (btn.contains(e.target)) return;
    if (!on && saved() !== "off") play();
  }
  function cleanup() {
    ["pointerdown", "keydown", "touchend"].forEach(function (t) {
      window.removeEventListener(t, firstGesture, true);
    });
  }
  if (saved() !== "off") {
    ["pointerdown", "keydown", "touchend"].forEach(function (t) {
      window.addEventListener(t, firstGesture, true);
    });
    play();
  }

  // Onglet en arrière-plan : on se tait.
  document.addEventListener("visibilitychange", function () {
    if (!on) return;
    if (audio) { if (document.hidden) audio.pause(); else audio.play().catch(function () {}); return; }
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
})();
