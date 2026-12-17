import type { PointerEvent } from 'react';

// Convert the viewport position through the SVG transform, including any
// letterboxing on wide screens. CSS leaves vertical scrolling to the browser.
export function chartPointer(inspect: (x:number)=>void) {
  const move = (event: PointerEvent<SVGSVGElement>) => {
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix || !matrix.a) return;
    inspect((event.clientX - matrix.e) / matrix.a);
  };
  return {
    onPointerDown(event: PointerEvent<SVGSVGElement>) {
      if (!event.isPrimary || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      move(event);
    },
    onPointerMove(event: PointerEvent<SVGSVGElement>) {
      if (event.isPrimary && event.currentTarget.hasPointerCapture(event.pointerId)) move(event);
    },
  };
}
