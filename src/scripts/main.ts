import { reduce, SplitText, lenis } from './motion';
import { initGL } from './gl';
import { initCursor } from './cursor';
import { initHandoff } from './handoff';
import { runIntro } from './intro';
import { initScroll } from './scroll';
import { initIce } from './ice';
import { loadDen } from './den';
import { initShelf } from './shelf';
import { initCase } from './case';
import { initWrite } from './write';

initGL();
initCursor();
const handoff = initHandoff();

document.fonts.ready.then(() => {
  const lines = SplitText.create('.hero__title .line', { type: 'lines', mask: 'lines' }).lines;
  runIntro(lines);
  if (!reduce) initScroll(handoff); // everything below the hero is scroll choreography
});

// Lenis owns the scroll, so the hero's anchor goes through it; without Lenis the plain anchor jump stands.
document.querySelector('.hero__btn')?.addEventListener('click', (e) => {
  if (!lenis) return;
  e.preventDefault();
  lenis.start(); // clicked during the intro, which holds the scroll
  lenis.scrollTo('#work', { duration: 1.6 });
});

const shelf = initShelf();
initIce({ onOpen: loadDen, onFreeze: () => shelf.putBack(true) });
initCase();
initWrite();
