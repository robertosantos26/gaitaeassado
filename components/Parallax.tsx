"use client";

import { useEffect, useRef } from "react";

// A imagem desliza um pouco mais devagar que a página, dando profundidade.
export default function Parallax({
  children,
  className = "",
  speed = 0.12,
}: {
  children: React.ReactNode;
  className?: string;
  speed?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const b = box.current;
      const i = inner.current;
      if (!b || !i) return;
      const r = b.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const off = (r.top + r.height / 2 - window.innerHeight / 2) * -speed;
      i.style.transform = `translate3d(0, ${off.toFixed(1)}px, 0)`;
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [speed]);

  return (
    <div ref={box} className={`px ${className}`}>
      <div ref={inner} className="px-in">{children}</div>
    </div>
  );
}
