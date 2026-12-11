(function () {
  "use strict";

  // Expose les routes pour les crawlers
  if (typeof window !== 'undefined') {
    try {
      window._canonicalRoutes = [
        { path: '/', title: 'Accueil' },
        { path: '/a-propos', title: 'À propos' },
        { path: '/projets', title: 'Projets' },
        { path: '/contact', title: 'Contact' },
        { path: '/bons-de-sortie', title: 'Bons de sortie' },
        { path: '/signalement-routier', title: 'Signalement routier' },
        { path: '/glpi', title: 'Tickets GLPI' },
        { path: '/taxi-brousse', title: 'Taxi-brousse' },
        { path: '/rh-paie', title: 'RH & paie' }
      ];
    } catch (e) {}
  }

  var docEl = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var behavior = reduce ? "auto" : "smooth";
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var mod = function (e) { return e.ctrlKey || e.metaKey; };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var view = $("[data-view]");
  var tabsBox = $("[data-tabs]");
  var btnBack = $("[data-nav-back]");
  var btnFwd = $("[data-nav-fwd]");
  var btnReload = $("[data-reload]");
  var loadbar = $("[data-loadbar]");

  var yEl = $("#yr");
  if (yEl) yEl.textContent = new Date().getFullYear();

  /* ============================================================
     Registre des panneaux
     ============================================================ */
  var panels = {};
  $$(".panel[id]").forEach(function (p) {
    var id = p.id.replace(/^panel-/, "");
    panels[id] = {
      id: id, el: p,
      title: (p.getAttribute("data-title") || id).replace(/&amp;/g, "&"),
      url: p.getAttribute("data-url") || "hasiniaina.is-a.dev/" + id,
      docTitle: (p.getAttribute("data-doc-title") || "").replace(/&amp;/g, "&"),
      dyn: p.hasAttribute("data-dyn")
    };
  });

  var FIXED = ["a-propos", "projets", "contact"];
  var KEYWORDS = {
    "a-propos": "about profil accueil parcours competences skills formation",
    "projets": "projects work travaux realisations",
    "contact": "email mail joindre telephone github",
    "nouvel-onglet": "new tab accueil start raccourcis",
    "bons-de-sortie": "s2m stage entreprise materiel tracabilite qr python django mysql websocket",
    "signalement-routier": "route incident carte java spring firebase ionic mobile",
    "glpi": "tickets kanban inventaire vue express sqlite support",
    "taxi-brousse": "reservation trajet transport thymeleaf postgres",
    "rh-paie": "salaire paie dolibarr pinia express fériés"
  };

  /* ============================================================
     État
     ============================================================ */
  var open = [];
  var active = null;
  var scrollPos = {};
  var hist = [];
  var histAt = -1;
  var loadTimer = null;

  /* ============================================================
     Onglets
     ============================================================ */
  function tabEl(id) { return document.getElementById("tab-" + id); }

  function makeTab(id, animate) {
    var p = panels[id];
    var tab = document.createElement("div");
    tab.className = "tab" + (animate ? " tab--in" : "");
    tab.id = "tab-" + id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("tabindex", "0");
    tab.setAttribute("aria-selected", "false");
    tab.setAttribute("aria-controls", "panel-" + id);
    tab._dragged = false;

    var fav = document.createElement("span");
    fav.className = "tab__fav";
    fav.setAttribute("aria-hidden", "true");
    fav.textContent = p.title.charAt(0).toUpperCase();
    tab.appendChild(fav);

    var spin = document.createElement("span");
    spin.className = "tab__spin";
    spin.setAttribute("aria-hidden", "true");
    tab.appendChild(spin);

    var label = document.createElement("span");
    label.className = "tab__label";
    label.textContent = p.title;
    tab.appendChild(label);

    if (p.dyn) {
      var close = document.createElement("button");
      close.className = "tab__close";
      close.type = "button";
      close.setAttribute("aria-label", "Fermer l'onglet " + p.title);
      close.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-x"/></svg>';
      close.addEventListener("click", function (e) { e.stopPropagation(); closeTab(id); });
      tab.appendChild(close);
    }

    tab.addEventListener("click", function () {
      if (tab._dragged) { tab._dragged = false; return; }
      activate(id);
    });
    tab.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(id); }
    });
    tab.addEventListener("contextmenu", function (e) { e.preventDefault(); openCtx(e, id); });
    tab.addEventListener("pointerdown", function (e) {
      if (e.button === 1) { e.preventDefault(); closeTab(id); return; }
    });
    tab.addEventListener("auxclick", function (e) { if (e.button === 1) e.preventDefault(); });

    enableDrag(tab, id);
    return tab;
  }

  function openTab(id, animate) {
    if (!panels[id] || open.indexOf(id) !== -1) return;
    open.push(id);
    tabsBox.appendChild(makeTab(id, animate));
  }

  function closeTab(id) {
    var p = panels[id];
    if (!p || !p.dyn) return;
    var i = open.indexOf(id);
    if (i === -1) return;
    open.splice(i, 1);

    var tab = tabEl(id);
    if (tab) {
      tab.classList.add("tab--out");
      setTimeout(function () { if (tab.parentNode) tab.remove(); }, reduce ? 0 : 280);
    }

    if (active === id) {
      var fallback = null;
      for (var h = histAt; h >= 0; h--) {
        if (hist[h] !== id && open.indexOf(hist[h]) !== -1) { fallback = hist[h]; break; }
      }
      activate(fallback || open[Math.max(0, i - 1)] || "projets");
    } else {
      updateNav();
    }
    persist();
  }

  /* ---- Glisser pour réordonner (souris/pointeur fin) ---- */
  function domOrder() {
    open = $$(".tab", tabsBox).map(function (t) { return t.id.replace("tab-", ""); });
  }

  function enableDrag(tab, id) {
    if (!finePointer) return;
    tab.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      if (e.target.closest(".tab__close")) return;
      tab._dragged = false;
      var startX = e.clientX;
      var dragging = false;

      var move = function (ev) {
        var dx = ev.clientX - startX;
        if (!dragging) {
          if (Math.abs(dx) < 6) return;
          dragging = true;
          tab.classList.add("dragging");
          try { tab.setPointerCapture(ev.pointerId); } catch (x) {}
        }
        tab.style.transform = "translateX(" + dx + "px)";

        var sibs = $$(".tab", tabsBox).filter(function (t) { return t !== tab; });
        for (var k = 0; k < sibs.length; k++) {
          var sib = sibs[k];
          var r = sib.getBoundingClientRect();
          var mid = r.left + r.width / 2;
          var kids = $$(".tab", tabsBox);
          var ti = kids.indexOf(tab), si = kids.indexOf(sib);
          if (si < ti && ev.clientX < mid) {
            flipMove(sib, function () { tabsBox.insertBefore(tab, sib); });
            startX -= (r.width + 2);
            tab.style.transform = "translateX(" + (ev.clientX - startX) + "px)";
            domOrder(); break;
          } else if (si > ti && ev.clientX > mid) {
            flipMove(sib, function () { tabsBox.insertBefore(tab, sib.nextSibling); });
            startX += (r.width + 2);
            tab.style.transform = "translateX(" + (ev.clientX - startX) + "px)";
            domOrder(); break;
          }
        }
      };

      var up = function () {
        document.removeEventListener("pointermove", move);
        document.removeEventListener("pointerup", up);
        if (dragging) {
          tab._dragged = true;
          tab.classList.remove("dragging");
          tab.style.transform = "";
          domOrder(); persist();
        }
      };

      document.addEventListener("pointermove", move);
      document.addEventListener("pointerup", up);
    });
  }

  function flipMove(elm, mutate) {
    if (reduce) { mutate(); return; }
    var prev = elm.getBoundingClientRect().left;
    mutate();
    var now = elm.getBoundingClientRect().left;
    var d = prev - now;
    if (!d) return;
    elm.classList.add("flip");
    elm.style.transform = "translateX(" + d + "px)";
    requestAnimationFrame(function () { elm.style.transform = ""; });
    setTimeout(function () { elm.classList.remove("flip"); }, 260);
  }

  /* ============================================================
     Activation / navigation
     ============================================================ */
  function runLoad(id) {
    if (loadbar && !reduce) {
      loadbar.classList.remove("run");
      void loadbar.offsetWidth;
      loadbar.classList.add("run");
    }
    var tab = tabEl(id);
    if (tab) {
      tab.classList.add("loading");
      clearTimeout(loadTimer);
      loadTimer = setTimeout(function () { tab.classList.remove("loading"); }, 520);
    }
  }

  function paint(id, withEnter) {
    Object.keys(panels).forEach(function (k) {
      var on = k === id;
      panels[k].el.classList.toggle("on", on);
      panels[k].el.classList.remove("enter");
      var t = tabEl(k);
      if (t) { t.classList.toggle("on", on); t.setAttribute("aria-selected", String(on)); }
    });
    var el = panels[id].el;
    if (withEnter && !reduce) { void el.offsetWidth; el.classList.add("enter"); }
  }

  function setOmniURL(url) {
    var slash = url.indexOf("/");
    var host = slash === -1 ? url : url.slice(0, slash);
    var rest = slash === -1 ? "" : url.slice(slash);
    urlText.innerHTML = "<b></b>";
    urlText.firstChild.textContent = host;
    urlText.appendChild(document.createTextNode(rest));
  }

  function commit(id, opts) {
    if (active) scrollPos[active] = view.scrollTop;
    active = id;

    var useVT = !reduce && document.startViewTransition && !opts.noVT;
    if (useVT) {
      try { document.startViewTransition(function () { paint(id, false); }); }
      catch (e) { paint(id, true); }
    } else { paint(id, true); }

    runLoad(id);
    view.scrollTop = opts.force ? 0 : (scrollPos[id] || 0);
    setOmniURL(panels[id].url);
    document.title = panels[id].docTitle || (panels[id].title + " - Nely Hasiniaina Diary");

    var t = tabEl(id);
    if (t && t.scrollIntoView) t.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function activate(id, opts) {
    opts = opts || {};
    if (!panels[id]) id = "a-propos";
    openTab(id, true);
    if (active === id && !opts.force) return;

    commit(id, opts);

    if (!opts.silent) {
      hist = hist.slice(0, histAt + 1);
      hist.push(id);
      histAt = hist.length - 1;

      syncPath(id, opts.replace);
    }
    updateNav();
    persist();
  }

  /* L'adresse réelle suit toujours l'onglet affiché, pour qu'un rechargement y revienne. */
  function syncPath(id, replace) {
    var path = "/" + id;
    if (location.pathname === path || location.protocol === "file:") return;
    history[replace ? "replaceState" : "pushState"]({ path: path }, "", path);
  }

  function updateNav() {
    var back = false, fwd = false, i;
    for (i = histAt - 1; i >= 0; i--) if (open.indexOf(hist[i]) !== -1) { back = true; break; }
    for (i = histAt + 1; i < hist.length; i++) if (open.indexOf(hist[i]) !== -1) { fwd = true; break; }
    if (btnBack) btnBack.disabled = !back;
    if (btnFwd) btnFwd.disabled = !fwd;
  }

  function go(dir) {
    var i = histAt + dir;
    while (i >= 0 && i < hist.length) {
      if (open.indexOf(hist[i]) !== -1) { histAt = i; commit(hist[i], { silent: true }); syncPath(hist[i], true); updateNav(); persist(); return; }
      i += dir;
    }
  }

  if (btnBack) btnBack.addEventListener("click", function () { go(-1); });
  if (btnFwd) btnFwd.addEventListener("click", function () { go(1); });
  if (btnReload) btnReload.addEventListener("click", function () {
    btnReload.classList.remove("spin"); void btnReload.offsetWidth; btnReload.classList.add("spin");
    if (active) commit(active, { force: true, silent: true, noVT: true });
  });

  tabsBox.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    var i = open.indexOf(active);
    var n = e.key === "ArrowRight" ? i + 1 : i - 1;
    if (n < 0) n = open.length - 1;
    if (n >= open.length) n = 0;
    activate(open[n]);
    var t = tabEl(open[n]); if (t) t.focus();
  });

  /* Ouvertures déléguées (cartes, tuiles, boutons) */
  document.addEventListener("click", function (e) {
    var o = e.target.closest("[data-open]");
    if (o) {
      // Les éléments data-open peuvent être de vrais <a href> (crawlabilité) :
      // on laisse Ctrl/Cmd/Maj/clic-molette ouvrir un nouvel onglet normalement,
      // sinon on intercepte pour garder la transition SPA sans rechargement.
      if (o.tagName === "A" && (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
      e.preventDefault();
      activate(o.getAttribute("data-open"));
      return;
    }
    var c = e.target.closest("[data-cmd]");
    if (c) { e.preventDefault(); openPalette(); }
  });

  var newBtn = $("[data-new-tab]");
  if (newBtn) newBtn.addEventListener("click", function () { activate("nouvel-onglet"); });

  window.addEventListener("popstate", function (e) {
    var id = decodeURIComponent(location.pathname.replace(/^\//, ""));
    activate(id, { silent: true });
  });

  /* ============================================================
     Barre d'adresse éditable
     ============================================================ */
  var omnibox = $("[data-omnibox]");
  var urlText = $("[data-url]");
  var omniInput = $("[data-omni-input]");
  var suggest = $("[data-suggest]");
  var sugSel = -1, sugItems = [];

  function stripHost(s) { return s.replace(/^https?:\/\//, "").replace(/^nely\.dev\//, "").replace(/^nely\.dev$/, ""); }

  function navTargets() {
    return Object.keys(panels)
      .filter(function (id) { return id !== "introuvable"; })
      .map(function (id) {
        return { id: id, title: panels[id].title, url: panels[id].url, kw: KEYWORDS[id] || "" };
      });
  }

  function score(q, t) {
    q = q.toLowerCase().trim();
    if (!q) return 1;
    var hay = (t.title + " " + stripHost(t.url) + " " + (t.kw || "")).toLowerCase();
    var url = stripHost(t.url).toLowerCase();
    if (url === q) return 100;
    if (url.indexOf(q) === 0 || t.title.toLowerCase().indexOf(q) === 0) return 80;
    if (hay.indexOf(q) !== -1) return 50;
    var qi = 0;
    for (var i = 0; i < hay.length && qi < q.length; i++) if (hay[i] === q[qi]) qi++;
    return qi === q.length ? 20 : 0;
  }

  function openOmni() {
    omnibox.classList.add("editing");
    omniInput.value = panels[active] ? panels[active].url : "hasiniaina.is-a.dev/";
    omniInput.focus();
    omniInput.select();
    renderSuggest("");
  }
  function closeOmni() {
    omnibox.classList.remove("editing");
    suggest.classList.remove("on");
    sugSel = -1;
  }

  function renderSuggest(q) {
    var qs = stripHost(q);
    sugItems = navTargets()
      .map(function (t) { return { t: t, s: score(qs, t) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, 6)
      .map(function (x) { return x.t; });

    if (!sugItems.length) { suggest.classList.remove("on"); sugSel = -1; return; }
    sugSel = 0;
    suggest.innerHTML = "";
    sugItems.forEach(function (t, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "suggest__item" + (i === 0 ? " sel" : "");
      b.innerHTML =
        '<svg class="icon" aria-hidden="true"><use href="#i-lock"/></svg>' +
        '<span class="suggest__t"></span><span class="suggest__u mono"></span>';
      b.querySelector(".suggest__t").textContent = t.title;
      b.querySelector(".suggest__u").textContent = t.url;
      b.addEventListener("mousedown", function (e) { e.preventDefault(); activate(t.id); closeOmni(); omniInput.blur(); });
      b.addEventListener("mouseenter", function () { setSug(i); });
      suggest.appendChild(b);
    });
    suggest.classList.add("on");
  }

  function setSug(i) {
    sugSel = i;
    $$(".suggest__item", suggest).forEach(function (el, j) { el.classList.toggle("sel", j === i); });
  }

  function omniGo() {
    var val = omniInput.value.trim();
    if (sugItems.length && sugSel >= 0) { activate(sugItems[sugSel].id); }
    else {
      var qs = stripHost(val).toLowerCase();
      var best = navTargets().map(function (t) { return { t: t, s: score(qs, t) }; })
        .sort(function (a, b) { return b.s - a.s; })[0];
      if (best && best.s >= 50) activate(best.t.id);
      else showError(val || "hasiniaina.is-a.dev/");
    }
    closeOmni(); omniInput.blur();
  }

  if (omnibox) {
    omnibox.addEventListener("click", function () { if (!omnibox.classList.contains("editing")) openOmni(); });
    omniInput.addEventListener("input", function () { renderSuggest(omniInput.value); });
    omniInput.addEventListener("blur", function () { setTimeout(closeOmni, 120); });
    omniInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (sugItems.length) setSug((sugSel + 1) % sugItems.length); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (sugItems.length) setSug((sugSel - 1 + sugItems.length) % sugItems.length); }
      else if (e.key === "Enter") { e.preventDefault(); omniGo(); }
      else if (e.key === "Escape") { e.preventDefault(); closeOmni(); omniInput.blur(); }
    });
  }

  /* Page « site introuvable » */
  function showError(url) {
    var p = panels["introuvable"];
    if (!p) { activate("a-propos"); return; }
    var slot = $("[data-err-url]", p.el);
    if (slot) slot.textContent = url;
    activate("introuvable");
  }

  /* ============================================================
     Palette de commandes (Ctrl/Cmd + K)
     ============================================================ */
  var pal = $("[data-pal]");
  var palInput = $("[data-pal-input]");
  var palList = $("[data-pal-list]");
  var palSel = 0, palRows = [];

  function actions() {
    return [
      { label: "Basculer le thème clair / sombre", icon: "i-moon", run: toggleTheme, kw: "dark light sombre clair mode" },
      { label: "Télécharger mon CV", icon: "i-download-simple", run: function () { location.href = "assets/cv-nely-hasiniaina-diary.pdf"; }, kw: "cv resume pdf" },
      { label: "Ouvrir GitHub", icon: "i-github-logo", run: function () { window.open("https://github.com/DiaryNely", "_blank", "noopener"); }, kw: "code depot repos" },
      { label: "M'envoyer un email", icon: "i-envelope-simple", run: function () { location.href = "mailto:hasiniaina.nely@gmail.com"; }, kw: "contact mail" },
      { label: "Nouvel onglet", icon: "i-plus", run: function () { activate("nouvel-onglet"); }, kw: "new tab" },
      { label: "Fermer l'onglet actif", icon: "i-x", run: function () { closeTab(active); }, kw: "close" },
      { label: "Afficher les raccourcis clavier", icon: "i-keyboard", run: openKeys, kw: "help aide shortcuts touches" }
    ];
  }

  function buildPal(q) {
    palList.innerHTML = "";
    palRows = [];
    var navs = navTargets().map(function (t) { return { s: score(q, t), t: t }; })
      .filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; });
    var acts = actions().map(function (a) {
      return { s: score(q, { title: a.label, url: "", kw: a.kw }), a: a };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; });

    if (!navs.length && !acts.length) {
      palList.innerHTML = '<p class="pal__empty">Aucun résultat pour « ' + escapeHtml(q) + ' »</p>';
      palSel = -1; return;
    }

    if (navs.length) {
      addGroup("Aller à");
      navs.forEach(function (x) {
        addRow(x.t.title.charAt(0).toUpperCase(), x.t.title, x.t.url, function () { activate(x.t.id); });
      });
    }
    if (acts.length) {
      addGroup("Actions");
      acts.forEach(function (x) {
        addRow('<svg class="icon" aria-hidden="true"><use href="#' + x.a.icon + '"/></svg>', x.a.label, "", x.a.run);
      });
    }
    palSel = 0; markPal();
  }

  function addGroup(name) {
    var g = document.createElement("p"); g.className = "pal__group"; g.textContent = name;
    palList.appendChild(g);
  }
  function addRow(iconHtml, title, sub, run) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "pal__item";
    b.innerHTML =
      '<span class="pal__ic">' + iconHtml + '</span>' +
      '<span class="pal__tx"><span class="pal__tt"></span>' + (sub ? '<span class="pal__su mono"></span>' : '') + '</span>' +
      '<svg class="icon pal__go" aria-hidden="true"><use href="#i-arrow-right"/></svg>';
    b.querySelector(".pal__tt").textContent = title;
    if (sub) b.querySelector(".pal__su").textContent = sub;
    var idx = palRows.length;
    b.addEventListener("click", function () { closePalette(); run(); });
    b.addEventListener("mouseenter", function () { palSel = idx; markPal(); });
    palList.appendChild(b);
    palRows.push({ el: b, run: run });
  }
  function markPal() {
    palRows.forEach(function (r, i) { r.el.classList.toggle("sel", i === palSel); });
    if (palRows[palSel]) palRows[palSel].el.scrollIntoView({ block: "nearest" });
  }

  function openPalette() {
    closeOverlays();
    pal.classList.add("on");
    palInput.value = "";
    buildPal("");
    setTimeout(function () { palInput.focus(); }, 20);
  }
  function closePalette() { pal.classList.remove("on"); }

  if (pal) {
    palInput.addEventListener("input", function () { buildPal(palInput.value); });
    palInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (palRows.length) { palSel = (palSel + 1) % palRows.length; markPal(); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (palRows.length) { palSel = (palSel - 1 + palRows.length) % palRows.length; markPal(); } }
      else if (e.key === "Enter") { e.preventDefault(); if (palRows[palSel]) { closePalette(); palRows[palSel].run(); } }
      else if (e.key === "Escape") { e.preventDefault(); closePalette(); }
    });
    pal.addEventListener("click", function (e) { if (e.target === pal) closePalette(); });
  }

  /* ============================================================
     Menu contextuel des onglets
     ============================================================ */
  var ctx = $("[data-ctx]");
  var ctxId = null;

  function openCtx(e, id) {
    if (!ctx) return;
    closeOverlays();
    ctxId = id;
    var dyn = panels[id].dyn;
    $$("[data-ctx-need-dyn]", ctx).forEach(function (b) { b.disabled = !dyn; });
    ctx.classList.add("on");
    var w = ctx.offsetWidth, h = ctx.offsetHeight;
    var x = Math.min(e.clientX, window.innerWidth - w - 8);
    var yy = Math.min(e.clientY, window.innerHeight - h - 8);
    ctx.style.left = x + "px";
    ctx.style.top = yy + "px";
  }
  function closeCtx() { if (ctx) ctx.classList.remove("on"); ctxId = null; }

  if (ctx) {
    ctx.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ctx-act]"); if (!b) return;
      var act = b.getAttribute("data-ctx-act"), id = ctxId;
      closeCtx();
      if (!id) return;
      if (act === "reload") { activate(id); if (active === id) commit(id, { force: true, silent: true, noVT: true }); }
      else if (act === "close") { closeTab(id); }
      else if (act === "others") {
        open.slice().forEach(function (o) { if (o !== id && panels[o].dyn) closeTab(o); });
        activate(id);
      }
      else if (act === "duplicate") { activate(id); }
    });
  }

  /* ============================================================
     Panneau des raccourcis (touche ?)
     ============================================================ */
  var keys = $("[data-keys]");
  function openKeys() { closeOverlays(); if (keys) keys.classList.add("on"); }
  function closeKeys() { if (keys) keys.classList.remove("on"); }
  if (keys) {
    keys.addEventListener("click", function (e) {
      if (e.target === keys || e.target.closest("[data-keys-close]")) closeKeys();
    });
  }

  /* ============================================================
     Menu déroulant (overflow)
     ============================================================ */
  var dd = $("[data-dd]");
  var ddBtn = $("[data-dd-btn]");
  if (dd && ddBtn) {
    ddBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      dd.classList.toggle("on");
    });
    dd.addEventListener("click", function () { dd.classList.remove("on"); });
  }

  function closeOverlays() {
    closePalette(); closeCtx(); closeKeys();
    if (dd) dd.classList.remove("on");
  }

  document.addEventListener("click", function (e) {
    if (ctx && ctx.classList.contains("on") && !e.target.closest("[data-ctx]")) closeCtx();
    if (dd && dd.classList.contains("on") && !e.target.closest("[data-dd]") && !e.target.closest("[data-dd-btn]")) dd.classList.remove("on");
  });

  /* ============================================================
     Raccourcis clavier globaux
     ============================================================ */
  document.addEventListener("keydown", function (e) {
    var typing = /^(INPUT|TEXTAREA)$/.test(e.target.tagName);

    if (mod(e) && (e.key === "k" || e.key === "K")) { e.preventDefault(); pal.classList.contains("on") ? closePalette() : openPalette(); return; }
    if (mod(e) && (e.key === "l" || e.key === "L")) { e.preventDefault(); openOmni(); return; }
    if (mod(e) && (e.key === "t" || e.key === "T")) { e.preventDefault(); activate("nouvel-onglet"); return; }

    if (e.key === "Escape") { closeOverlays(); return; }

    if (typing) return;

    if (mod(e) && (e.key === "w" || e.key === "W")) { e.preventDefault(); if (active) closeTab(active); return; }
    if (e.altKey && e.key === "ArrowLeft") { e.preventDefault(); go(-1); return; }
    if (e.altKey && e.key === "ArrowRight") { e.preventDefault(); go(1); return; }
    if (mod(e) && e.key >= "1" && e.key <= "9") {
      var n = parseInt(e.key, 10) - 1;
      if (open[n]) { e.preventDefault(); activate(open[n]); }
      return;
    }
    if (e.key === "?" || (e.shiftKey && e.key === "/")) { e.preventDefault(); keys.classList.contains("on") ? closeKeys() : openKeys(); return; }
  });

  /* ============================================================
     Thème
     ============================================================ */
  var THEME_COLORS = { light: "#e8ecf4", dark: "#07080c" };
  function curTheme() {
    var f = docEl.getAttribute("data-theme");
    if (f === "dark" || f === "light") return f;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function toggleTheme() {
    var next = curTheme() === "dark" ? "light" : "dark";
    docEl.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    $$('meta[name="theme-color"]').forEach(function (m) { m.setAttribute("content", THEME_COLORS[next]); });
  }
  $$("[data-theme-toggle]").forEach(function (b) { b.addEventListener("click", toggleTheme); });

  /* ============================================================
     Session
     ============================================================ */
  function persist() {
    try {
      localStorage.setItem("session", JSON.stringify({
        tabs: open.filter(function (id) { return id !== "introuvable"; }),
        active: active
      }));
    } catch (e) {}
  }
  function restore() {
    try { return JSON.parse(localStorage.getItem("session")); } catch (e) { return null; }
  }

  /* ============================================================
     Horloge du nouvel onglet
     ============================================================ */
  var clock = $("[data-clock]");
  var greet = $("[data-greeting]");
  function tick() {
    var d = new Date();
    if (clock) clock.textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    if (greet) { var h = d.getHours(); greet.textContent = (h >= 18 || h < 5) ? "Bonsoir." : "Bonjour."; }
  }
  tick(); setInterval(tick, 20000);

  /* ============================================================
     Révélation au scroll
     ============================================================ */
  var revItems = $$(".rv");
  if (revItems.length) {
    if (reduce || !("IntersectionObserver" in window)) {
      revItems.forEach(function (el) { el.classList.add("in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.classList.add("in");
          io.unobserve(en.target);
        });
      }, { root: view, threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      revItems.forEach(function (el) { io.observe(el); });
    }
  }

  /* ============================================================
     Inclinaison 3D au pointeur
     ============================================================ */
  if (finePointer && !reduce) {
    $$("[data-tilt], [data-tilt3d]").forEach(function (el) {
      var card = el.hasAttribute("data-tilt3d");
      var max = card ? 4.5 : 7;
      var raf = 0, rx = 0, ry = 0, px = 50, py = 50;
      var render = function () {
        raf = 0;
        el.style.transform = "perspective(900px) rotateX(" + rx + "deg) rotateY(" + ry + "deg)" + (card ? " translateY(-4px)" : "");
        if (card) { el.style.setProperty("--mx", px + "%"); el.style.setProperty("--my", py + "%"); }
      };
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, yv = (e.clientY - r.top) / r.height;
        px = x * 100; py = yv * 100; ry = (x - 0.5) * max; rx = (0.5 - yv) * max;
        if (!raf) raf = requestAnimationFrame(render);
      });
      el.addEventListener("pointerleave", function () {
        if (raf) { cancelAnimationFrame(raf); raf = 0; } el.style.transform = "";
      });
    });
  }

  /* ============================================================
     Carrousels
     ============================================================ */
  $$("[data-carousel]").forEach(function (root) {
    var track = $(".carousel__track", root);
    var dotsBox = $(".carousel__dots", root);
    var count = $("[data-count]", root);
    if (!track) return;
    var slides = $$(".carousel__track > *", root);
    if (slides.length < 2) {
      $$(".carousel__btn", root).forEach(function (b) { b.hidden = true; });
      if (count) count.hidden = true; return;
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
        dotsBox.appendChild(b); return b;
      });
    }
    var setOn = function (i) {
      dots.forEach(function (d, j) { d.classList.toggle("on", j === i); });
      if (count) count.textContent = (i + 1) + " / " + slides.length;
    };
    setOn(0);
    if ("IntersectionObserver" in window) {
      var w = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) setOn(slides.indexOf(en.target)); });
      }, { root: track, threshold: 0.6 });
      slides.forEach(function (s) { w.observe(s); });
    }
    $$("[data-dir]", root).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cur = Math.round(track.scrollLeft / track.clientWidth);
        goTo(cur + Number(btn.getAttribute("data-dir")));
      });
    });
  });

  /* ============================================================
     Utilitaires
     ============================================================ */
  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ============================================================
     Démarrage
     ============================================================ */
  var saved = restore();
  var pathId = decodeURIComponent(location.pathname.replace(/^\//, ""));

  if (saved && saved.tabs && saved.tabs.length) {
    saved.tabs.forEach(function (id) { if (panels[id]) openTab(id, false); });
  }
  FIXED.forEach(function (id) { if (open.indexOf(id) === -1) { open.splice(FIXED.indexOf(id), 0, id); } });
  // Reconstruit la barre dans l'ordre voulu
  tabsBox.innerHTML = "";
  open.slice().forEach(function (id) { tabsBox.appendChild(makeTab(id, false)); });
  domOrder();

  var startId = panels[pathId] ? pathId : (saved && panels[saved.active] ? saved.active : "a-propos");
  activate(startId, { replace: true });
})();
