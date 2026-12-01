"use client";

import { useEffect, useRef } from "react";

// Vídeo mudo em loop que só toca enquanto está visível na tela (economiza dados e bateria).
export default function VideoLoop({
  src,
  poster,
  legenda,
  className = "",
}: {
  src: string;
  poster: string;
  legenda: string;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.25 }
    );
    obs.observe(v);
    return () => obs.disconnect();
  }, []);

  return (
    <video ref={ref} className={className} muted loop playsInline preload="metadata" poster={poster} aria-label={legenda}>
      <source src={src} type="video/mp4" />
    </video>
  );
}
