/* Fond 3D du hero : constellation de points + polyèdres filaires (Three.js via CDN).
   Se désactive si : reduced motion, écran étroit, WebGL absent, CDN injoignable. */

const holder = document.querySelector("[data-hero-3d] .hero__canvas");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wide = window.matchMedia("(min-width: 900px)").matches;

if (holder && !reduce && wide && window.WebGLRenderingContext) {
  try {
    const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
    init(THREE);
  } catch (e) { /* hors-ligne ou CDN bloqué : le hero reste tel quel */ }
}

function accentColor() {
  return getComputedStyle(document.documentElement)
    .getPropertyValue("--accent-txt").trim() || "#2563eb";
}

function init(THREE) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.z = 9;

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  holder.appendChild(renderer.domElement);

  const group = new THREE.Group();
  group.position.x = 2.6;
  scene.add(group);

  const pointsMat = new THREE.PointsMaterial({
    size: 0.05, transparent: true, opacity: 0.55,
    color: new THREE.Color(accentColor())
  });
  const COUNT = 380;
  const positions = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const r = 2.6 + Math.random() * 1.4;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const pointsGeo = new THREE.BufferGeometry();
  pointsGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(pointsGeo, pointsMat);
  group.add(points);

  const wireMat = new THREE.LineBasicMaterial({
    transparent: true, opacity: 0.16,
    color: new THREE.Color(accentColor())
  });
  const outer = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.1, 1)), wireMat
  );
  group.add(outer);

  const innerMat = new THREE.LineBasicMaterial({
    transparent: true, opacity: 0.3,
    color: new THREE.Color(accentColor())
  });
  const inner = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.OctahedronGeometry(1.05, 0)), innerMat
  );
  group.add(inner);

  new MutationObserver(() => {
    const c = new THREE.Color(accentColor());
    pointsMat.color.copy(c);
    wireMat.color.copy(c);
    innerMat.color.copy(c);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const size = () => {
    const w = holder.clientWidth || 1;
    const h = holder.clientHeight || 1;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  size();
  new ResizeObserver(size).observe(holder);

  let targetX = 0, targetY = 0;
  const hero = holder.closest("[data-hero-3d]");
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    targetY = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
    targetX = ((e.clientY - r.top) / r.height - 0.5) * 0.35;
  });

  let running = false;
  let queued = false;
  const kick = () => {
    if (!queued && running && !document.hidden) {
      queued = true;
      requestAnimationFrame(frame);
    }
  };
  new IntersectionObserver((entries) => {
    running = entries[0].isIntersecting;
    kick();
  }).observe(holder);
  document.addEventListener("visibilitychange", kick);

  const clock = new THREE.Clock();
  function frame() {
    queued = false;
    if (!running || document.hidden) return;
    const t = clock.getElapsedTime();
    group.rotation.y = t * 0.08 + targetY;
    group.rotation.x = Math.sin(t * 0.12) * 0.12 + targetX;
    inner.rotation.y = -t * 0.2;
    inner.rotation.z = t * 0.1;
    points.rotation.y = t * 0.03;
    renderer.render(scene, camera);
    kick();
  }
}
