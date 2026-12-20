/** Design-file / pull-request slider. userMoved() lets the scroll hint stop once the visitor has touched it. */
export function initHandoff(): { setSplit(v: number): void; userMoved(): boolean } {
  const handoff = document.querySelector<HTMLElement>('.handoff')!;
  const range = handoff.querySelector<HTMLInputElement>('input')!;
  let moved = false;
  const setSplit = (v: number): void => { handoff.style.setProperty('--split', v + '%'); };
  range.addEventListener('input', () => { moved = true; setSplit(+range.value); });
  return { setSplit, userMoved: () => moved };
}
