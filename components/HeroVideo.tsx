"use client";

import { useEffect, useRef, useState } from "react";

type Faixa = { src: string; poster: string; legenda: string };

// Em telas largas, usa o novo vídeo em loop; no celular mantém a sequência atual.
export default function HeroVideo({ faixas, desktopSrc }: { faixas: Faixa[]; desktopSrc: string }) {
  const [ativo, setAtivo] = useState(0);
  const [desktop, setDesktop] = useState(false);
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  const desktopRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const consulta = window.matchMedia("(min-width: 901px)");
    const atualizar = () => setDesktop(consulta.matches);
    atualizar();
    consulta.addEventListener("change", atualizar);
    return () => consulta.removeEventListener("change", atualizar);
  }, []);

  useEffect(() => {
    const video = desktop ? desktopRef.current : refs.current[ativo];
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
  }, [desktop, ativo]);

  function proximo(i: number) {
    const n = (i + 1) % faixas.length;
    const video = refs.current[n];
    if (video) {
      video.currentTime = 0;
      void video.play().catch(() => undefined);
    }
    setAtivo(n);
  }

  if (desktop) {
    return (
      <video
        ref={desktopRef}
        className="hero-video hero-video-ativo hero-video-desktop"
        autoPlay
        loop
        muted
        playsInline
        controls={false}
        preload="auto"
        poster={faixas[0]?.poster}
        aria-label="Gaita e Assado, experiência gaúcha no fogo de chão"
      >
        <source src={desktopSrc} type="video/mp4" />
      </video>
    );
  }

  return (
    <>
      {faixas.map((faixa, i) => (
        <video
          key={faixa.src}
          ref={(el) => { refs.current[i] = el; }}
          className={`hero-video ${ativo === i ? "hero-video-ativo" : ""}`}
          autoPlay={i === 0}
          muted
          playsInline
          controls={false}
          preload={i === 0 ? "auto" : "metadata"}
          poster={faixa.poster}
          aria-label={faixa.legenda}
          aria-hidden={ativo !== i}
          onEnded={() => ativo === i && proximo(i)}
        >
          <source src={faixa.src} type="video/mp4" />
        </video>
      ))}
    </>
  );
}

