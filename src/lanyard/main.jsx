import { createRoot } from 'react-dom/client';
import Lanyard from './Lanyard';

const FRONT = 'assets/lanyard/card-front.jpg';
const BACK = 'assets/lanyard/card-back.png';
const STRAP = 'assets/lanyard/band.png';

// Réglages par format : sur mobile, sangle plus courte et carte plus grande dans son cadre.
const DESKTOP = { size: 0.6, strapLength: 0.5, strapWidth: 0.65, breeze: 0.5 };
const MOBILE = { size: 0.64, strapLength: 0.34, strapWidth: 0.6, breeze: 0.35 };

const home = document.querySelector('[data-lanyard]');
const view = document.querySelector('[data-view]');
const narrow = window.matchMedia('(max-width: 899px)');

// Calque transparent posé sur toute la zone de page : le badge peut s'y balader.
const stage = document.createElement('div');
stage.className = 'lanyard-stage';
view.parentNode.appendChild(stage);
const place = () => {
  stage.style.left = `${view.offsetLeft}px`;
  stage.style.top = `${view.offsetTop}px`;
  stage.style.width = `${view.offsetWidth}px`;
  stage.style.height = `${view.offsetHeight}px`;
};
place();
new ResizeObserver(place).observe(view);
const root = createRoot(stage);

const render = () =>
  root.render(
    <Lanyard
      home={home}
      scope={view}
      frontImage={FRONT}
      backImage={BACK}
      strapImage={STRAP}
      {...(narrow.matches ? MOBILE : DESKTOP)}
    />
  );

const preload = src =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = resolve;
    image.onerror = reject;
    image.src = src;
  });

const fallback = () => {
  stage.remove();
  document.documentElement.classList.remove('lanyard-on');
};

// La photo statique reste affichée tant que la carte 3D n'est pas prête.
Promise.all([FRONT, BACK, STRAP].map(preload))
  .then(() => {
    render();
    narrow.addEventListener('change', render);
    let tries = 0;
    const reveal = () => {
      if (stage.querySelector('canvas')) {
        requestAnimationFrame(() => {
          stage.classList.add('is-ready');
          home.closest('.hero__fig').classList.add('is-ready');
        });
      } else if (++tries < 60) requestAnimationFrame(reveal);
      else fallback();
    };
    requestAnimationFrame(reveal);
  })
  .catch(fallback);
