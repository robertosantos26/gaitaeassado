"use client";

import { useEffect, useState } from "react";

function chaveBytes(chave: string) {
  const base64 = chave.replace(/-/g, "+").replace(/_/g, "/");
  const preenchida = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return Uint8Array.from(atob(preenchida), (caractere) => caractere.charCodeAt(0));
}

function iphone() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export default function NotificacoesGestao() {
  const [ativa, setAtiva] = useState(false);
  const [ocupada, setOcupada] = useState(false);
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let cancelada = false;

    async function sincronizarInscricao() {
      try {
        const registro = await navigator.serviceWorker.getRegistration("/");
        const inscricao = await registro?.pushManager.getSubscription();
        if (!inscricao) {
          if (!cancelada) setAtiva(false);
          return;
        }

        const resposta = await fetch("/api/gestao/push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(inscricao),
        });
        const resultado = await resposta.json().catch(() => ({}));
        if (!resposta.ok) throw new Error(resultado.erro || "Não foi possível sincronizar este dispositivo.");
        if (!cancelada) {
          setAtiva(true);
          setMensagem("");
        }
      } catch (erro) {
        if (!cancelada) {
          setAtiva(false);
          setMensagem(erro instanceof Error ? erro.message : "Não foi possível sincronizar este dispositivo.");
        }
      }
    }

    void sincronizarInscricao();
    return () => { cancelada = true; };
  }, []);

  async function alternar() {
    setOcupada(true);
    setMensagem("");
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setMensagem("Este navegador não oferece notificações push.");
        return;
      }

      if (iphone() && !("standalone" in navigator && (navigator as Navigator & { standalone?: boolean }).standalone) && !window.matchMedia("(display-mode: standalone)").matches) {
        setMensagem("No iPhone, adicione o Gestão à Tela de Início e abra-o pelo ícone para ativar os avisos.");
        return;
      }

      if (ativa) {
        const registro = await navigator.serviceWorker.getRegistration("/");
        const inscricao = await registro?.pushManager.getSubscription();
        if (inscricao) {
          const resposta = await fetch("/api/gestao/push", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: inscricao.endpoint }),
          });
          if (!resposta.ok) throw new Error("Não foi possível desativar os avisos.");
          await inscricao.unsubscribe();
        }
        setAtiva(false);
        return;
      }

      if (Notification.permission === "denied") {
        setMensagem("As notificações estão bloqueadas nas configurações do navegador.");
        return;
      }
      const permissao = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (permissao !== "granted") {
        setMensagem("Permita as notificações para receber avisos de novas reservas.");
        return;
      }

      const config = await fetch("/api/gestao/push", { cache: "no-store" }).then((resposta) => resposta.json());
      if (!config.publicKey) {
        setMensagem("O envio push ainda precisa ser configurado no servidor.");
        return;
      }

      const registro = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      let inscricao = await registro.pushManager.getSubscription();
      if (!inscricao) {
        inscricao = await registro.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: chaveBytes(config.publicKey) as BufferSource,
        });
      }
      const resposta = await fetch("/api/gestao/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inscricao),
      });
      const resultado = await resposta.json();
      if (!resposta.ok) throw new Error(resultado.erro || "Não foi possível salvar este dispositivo.");
      setAtiva(true);
    } catch (erro) {
      setMensagem(erro instanceof Error ? erro.message : "Não foi possível configurar as notificações.");
    } finally {
      setOcupada(false);
    }
  }

  return (
    <div className="g-notificacoes">
      <button type="button" className="g-btn g-notif-btn" onClick={alternar} disabled={ocupada} aria-pressed={ativa}>
        <span aria-hidden="true">{ativa ? "✓" : "🔔"}</span>
        {ocupada ? "Aguarde…" : ativa ? "Avisos ativos" : "Ativar avisos"}
      </button>
      {mensagem && <span className="g-notif-mensagem" role="status">{mensagem}</span>}
    </div>
  );
}

