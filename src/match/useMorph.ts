import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * One control turning into the next: a slider's bar splitting into chips, a
 * row of boxes closing into a single checkbox.
 *
 * Anything inside the stage marked `data-shape` is a shape. `capture()` notes
 * where they all are; once the next step has rendered, stand-ins travel from
 * the old shapes to the new ones while the real controls, already in place
 * and usable, keep their own backgrounds hidden (`data-morphing` in
 * index.css). Then the stand-ins go, and nothing appears to change.
 *
 * With reduced motion the next step is simply there.
 */
const MS = 560;
/* A touch past the mark and back, like the thumb of a switch. */
const EASE = 'cubic-bezier(0.3, 1.2, 0.4, 1)';

interface Shape {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: string;
  color: string;
  /** The gradient, if it is filled in; gradients can't blend with a colour. */
  image: string;
}

function measure(stage: HTMLElement): Shape[] {
  const origin = stage.getBoundingClientRect();
  return [...stage.querySelectorAll<HTMLElement>('[data-shape]')].map((element) => {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      x: box.left - origin.left,
      y: box.top - origin.top,
      w: box.width,
      h: box.height,
      radius: style.borderTopLeftRadius,
      color: style.backgroundColor,
      image: style.backgroundImage === 'none' ? '' : style.backgroundImage,
    };
  });
}

/** The nth of `count` equal slices across a shape. */
const slice = (shape: Shape, n: number, count: number): Shape => ({
  ...shape,
  x: shape.x + (shape.w * n) / count,
  w: shape.w / count,
});

/** Which old shape becomes which new one, whichever side has more. */
function pairs(from: Shape[], to: Shape[]): { a: Shape; b: Shape; spare: boolean }[] {
  if (to.length >= from.length) {
    const source = to.map((_, i) => Math.floor((i * from.length) / to.length));
    return to.map((b, i) => ({
      a: slice(
        from[source[i]],
        i - source.indexOf(source[i]),
        source.filter((one) => one === source[i]).length,
      ),
      b,
      spare: false,
    }));
  }
  /* The first to arrive becomes the shape; the rest fade as they join it. */
  const taken = new Set<number>();
  return from.map((a, i) => {
    const target = Math.floor((i * to.length) / from.length);
    const spare = taken.has(target);
    taken.add(target);
    return { a, b: to[target], spare };
  });
}

const frame = (shape: Shape) => ({
  transform: `translate(${shape.x}px, ${shape.y}px)`,
  width: `${shape.w}px`,
  height: `${shape.h}px`,
  borderRadius: shape.radius,
  backgroundColor: shape.color,
});

export function useMorph(
  step: string,
  reduced: boolean,
): { stage: RefObject<HTMLDivElement | null>; capture: () => void } {
  const stage = useRef<HTMLDivElement>(null);
  const before = useRef<Shape[] | null>(null);

  const capture = useCallback(() => {
    before.current = stage.current ? measure(stage.current) : null;
  }, []);

  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    const root = stage.current;
    if (!root || reduced || !from?.length) return;
    const to = measure(root);
    if (!to.length) return;

    const layer = document.createElement('div');
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:-1';
    const timing = { duration: MS, easing: EASE, fill: 'both' } as const;
    for (const { a, b, spare } of pairs(from, to)) {
      const blob = document.createElement('div');
      blob.style.cssText = 'position:absolute;left:0;top:0;overflow:hidden';
      layer.append(blob);
      blob.animate([frame(a), frame(b)], timing);
      if (spare) blob.animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, easing: 'ease-out' });
      if (a.image || b.image) {
        const fill = document.createElement('div');
        fill.style.cssText = 'position:absolute;inset:0';
        fill.style.backgroundImage = b.image || a.image;
        blob.append(fill);
        fill.animate([{ opacity: a.image ? 1 : 0 }, { opacity: b.image ? 1 : 0 }], {
          ...timing,
          easing: 'ease-out',
        });
      }
    }
    root.dataset.morphing = '';
    root.append(layer);
    const done = () => {
      window.clearTimeout(timer);
      layer.remove();
      delete root.dataset.morphing;
    };
    const timer = window.setTimeout(done, MS);
    return done;
  }, [step, reduced]);

  return { stage, capture };
}
