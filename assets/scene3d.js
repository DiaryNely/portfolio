/* Scène 3D de l'onglet À propos.
   Réseau de points connectés (constellation) + noyau filaire, rendu additif,
   parallaxe souris amortie par ressort, couleurs suivant le thème.
   Se désactive proprement si : reduced motion, écran étroit, WebGL absent,
   CDN Three.js injoignable. */

const holder = document.querySelector("[data-scene] .scene__canvas");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wide = window.matchMedia("(min-width: 880px)").matches;

if (holder && !reduce && wide && window.WebGLRenderingContext) {
  try {
    const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
    boot(THREE);
  } catch (e) { /* hors-ligne ou CDN bloqué : la section reste telle quelle */ }
}

function accent() {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--accent-txt").trim();
  return v || "#2563eb";
}

function boot(THREE) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x000000, 0.06);

  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
  camera.position.z = 10;

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  holder.appendChild(renderer.domElement);

  const root = new THREE.Group();
  root.position.x = 2.4;
  scene.add(root);

  // --- Points répartis sur une coquille sphérique ---
  const COUNT = 260;
  const R = 3.1;
  const pts = [];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const rr = R * (0.82 + Math.random() * 0.28);
    pts.push(new THREE.Vector3(
      rr * Math.sin(phi) * Math.cos(theta),
      rr * Math.sin(phi) * Math.sin(theta),
      rr * Math.cos(phi)
    ));
  }

  const col = new THREE.Color(accent());

  const pGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const pMat = new THREE.PointsMaterial({
    size: 0.055, color: col.clone(),
    transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false,
    sizeAttenuation: true
  });
  const cloud = new THREE.Points(pGeo, pMat);
  root.add(cloud);

  // --- Liens entre points proches (calculés une seule fois) ---
  const linePos = [];
  const D = 1.15, MAX_EDGES = 620;
  let edges = 0;
  for (let i = 0; i < COUNT && edges < MAX_EDGES; i++) {
    for (let j = i + 1; j < COUNT && edges < MAX_EDGES; j++) {
      if (pts[i].distanceTo(pts[j]) < D) {
        linePos.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
        edges++;
      }
    }
  }
  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePos, 3));
  const lMat = new THREE.LineBasicMaterial({
    color: col.clone(), transparent: true, opacity: 0.14,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const web = new THREE.LineSegments(lGeo, lMat);
  root.add(web);

  // --- Noyau filaire ---
  const coreMat = new THREE.LineBasicMaterial({
    color: col.clone(), transparent: true, opacity: 0.32,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const core = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.15, 0)), coreMat
  );
  root.add(core);

  // --- Réaction au thème ---
  new MutationObserver(() => {
    const c = new THREE.Color(accent());
    pMat.color.copy(c); lMat.color.copy(c); coreMat.color.copy(c);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // --- Dimensionnement ---
  const resize = () => {
    const w = holder.clientWidth || 1, h = holder.clientHeight || 1;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(holder);

  // --- Parallaxe souris amortie ---
  const host = holder.closest("[data-scene]");
  let aimX = 0, aimY = 0, curX = 0, curY = 0;
  host.addEventListener("pointermove", (e) => {
    const r = host.getBoundingClientRect();
    aimY = ((e.clientX - r.left) / r.width - 0.5) * 0.6;
    aimX = ((e.clientY - r.top) / r.height - 0.5) * 0.4;
  });
  host.addEventListener("pointerleave", () => { aimX = 0; aimY = 0; });

  // --- Boucle (à la demande, en pause hors-écran/onglet caché) ---
  let running = false, queued = false;
  const kick = () => {
    if (!queued && running && !document.hidden) { queued = true; requestAnimationFrame(frame); }
  };
  new IntersectionObserver((en) => { running = en[0].isIntersecting; kick(); }).observe(holder);
  document.addEventListener("visibilitychange", kick);

  const clock = new THREE.Clock();
  function frame() {
    queued = false;
    if (!running || document.hidden) return;
    const t = clock.getElapsedTime();

    curX += (aimX - curX) * 0.05;
    curY += (aimY - curY) * 0.05;

    root.rotation.y = t * 0.06 + curY;
    root.rotation.x = Math.sin(t * 0.1) * 0.1 + curX;
    core.rotation.y = -t * 0.22;
    core.rotation.z = t * 0.12;
    cloud.rotation.y = t * 0.02;

    renderer.render(scene, camera);
    kick();
  }
}
