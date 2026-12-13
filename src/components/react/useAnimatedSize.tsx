import { useEffect, useRef, type HTMLAttributes } from 'react';

export function shouldAnimate(from: number | null, to: number, reduced: boolean): from is number {
  return !reduced && from !== null && Math.abs(to - from) >= 1;
}

export function useAnimatedSize<O extends HTMLElement, I extends HTMLElement>() {
  const outer = useRef<O>(null);
  const inner = useRef<I>(null);

  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let last: number | null = null;

    const release = () => {
      o.style.height = '';
      o.style.overflow = '';
      o.style.transition = '';
    };
    const onEnd = (e: TransitionEvent) => {
      if (e.target === o && e.propertyName === 'height') release();
    };

    const observer = new ResizeObserver(() => {
      const chrome = o.offsetHeight - o.clientHeight;
      const to = i.getBoundingClientRect().height + chrome;
      const from = o.style.height ? o.getBoundingClientRect().height : last;
      last = to;
      if (!shouldAnimate(from, to, reduced.matches)) return release();
      o.style.transition = 'none';
      o.style.overflow = 'hidden';
      o.style.height = `${from}px`;
      void o.offsetHeight;
      o.style.transition = 'height var(--dur-base) var(--ease-out)';
      o.style.height = `${to}px`;
    });
    o.addEventListener('transitionend', onEnd);
    observer.observe(i);
    return () => {
      observer.disconnect();
      o.removeEventListener('transitionend', onEnd);
      release();
    };
  }, []);

  return { outer, inner };
}

export function AnimatedSize({
  outerClassName,
  ...props
}: HTMLAttributes<HTMLDivElement> & { outerClassName?: string }) {
  const { outer, inner } = useAnimatedSize<HTMLDivElement, HTMLDivElement>();
  return (
    <div ref={outer} className={outerClassName} data-animated-size>
      <div ref={inner} {...props} />
    </div>
  );
}
