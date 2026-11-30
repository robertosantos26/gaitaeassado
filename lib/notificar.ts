// Avisa o dono por Telegram (gratuito). Se não estiver configurado, ignora.
export async function avisarDono(texto: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: texto }),
    });
  } catch {
    // Falha no aviso nunca deve derrubar a reserva.
  }
}
