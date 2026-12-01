"use client";

import { useEffect, useRef, useState } from "react";

type Faixa = { src: string; poster: string; legenda: string };

// Toca os vídeos em sequência (um após o outro) e volta ao primeiro, em loop.
// Os dois ficam empilhados e trocam com uma transição suave, sem tela preta no meio.
export default function HeroVideo({ faixas }: { faixas: Faixa[] }) {
  const [ativo, setAtivo] = useState(0);
  const refs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    const video = refs.current[ativo];
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("webkit-playsinline", "");
    const tentarIniciar = () => {
      if (document.visibilityState === "visible") void video.play().catch(() => undefined);
    };
    video.addEventListener("canplay", tentarIniciar);
    document.addEventListener("visibilitychange", tentarIniciar);
    tentarIniciar();
    return () => {
      video.removeEventListener("canplay", tentarIniciar);
      document.removeEventListener("visibilitychange", tentarIniciar);
    };
  }, [ativo]);

  function proximo(i: number) {
    const n = (i + 1) % faixas.length;
    const v = refs.current[n];
    if (v) {
      v.currentTime = 0;
      v.play().catch(() => {});
    }
    setAtivo(n);
  }

  return (
    <>
      {faixas.map((f, i) => (
        <video
          key={f.src}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={`hero-video ${ativo === i ? "hero-video-ativo" : ""}`}
          autoPlay={i === 0}
          muted
          playsInline
          controls={false}
          preload={i === 0 ? "auto" : "metadata"}
          poster={f.poster}
          aria-label={f.legenda}
          aria-hidden={ativo !== i}
          onEnded={() => ativo === i && proximo(i)}
        >
          <source src={f.src} type="video/mp4" />
        </video>
      ))}
    </>
  );
}

