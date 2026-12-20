import { reduce, SplitText } from './motion';
import { initGL, paintCovers } from './gl';
import { initCursor } from './cursor';
import { initHandoff } from './handoff';
import { runIntro } from './intro';
import { initScroll } from './scroll';

initGL();
paintCovers();
initCursor();
const handoff = initHandoff();

document.fonts.ready.then(() => {
  const lines = SplitText.create('.hero__title .line', { type: 'lines', mask: 'lines' }).lines;
  runIntro(lines);
  if (!reduce) initScroll(handoff); // everything below the hero is scroll choreography
});
