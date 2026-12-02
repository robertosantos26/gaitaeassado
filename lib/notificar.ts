import webpush from "web-push";
import { supabaseServidor } from "@/lib/supabase";

// Envia um push para os celulares que ativaram os avisos no Gestão.
export async function avisarDono(texto: string) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return;

  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    const db = supabaseServidor();
    const { data: dispositivos, error } = await db
      .from("gestao_push_subscriptions")
      .select("endpoint,subscription");
    if (error || !dispositivos?.length) return;

    const linhas = texto.split("\n");
    const payload = JSON.stringify({
      title: linhas[0] || "Nova reserva",
      body: linhas.slice(1, 3).join(" · "),
      url: "/gestao?aba=reservas",
    });

    await Promise.all(dispositivos.map(async (dispositivo) => {
      try {
        await webpush.sendNotification(dispositivo.subscription, payload, { TTL: 60 * 60 * 24 });
      } catch (erro: any) {
        if (erro?.statusCode === 404 || erro?.statusCode === 410) {
          await db.from("gestao_push_subscriptions").delete().eq("endpoint", dispositivo.endpoint);
        }
      }
    }));
  } catch {
    // Falha no aviso nunca deve derrubar a reserva.
  }
}

