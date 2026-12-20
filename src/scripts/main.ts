import './motion';
import { initGL, paintCovers } from './gl';
import { initCursor } from './cursor';
import { initHandoff } from './handoff';

initGL();
paintCovers();
initCursor();
export const handoff = initHandoff(); // Task 6 drives setSplit() and reads userMoved()
