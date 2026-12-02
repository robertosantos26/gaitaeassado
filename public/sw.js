self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "Uma nova reserva foi recebida." };
  }

  event.waitUntil(self.registration.showNotification(data.title || "Nova reserva", {
    body: data.body || "Uma nova reserva foi recebida.",
    icon: "/images/logo.jpg",
    badge: "/images/logo.jpg",
    tag: "gaita-nova-reserva",
    renotify: true,
    data: { url: data.url || "/gestao?aba=reservas" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destino = new URL(event.notification.data?.url || "/gestao?aba=reservas", self.location.origin).href;
  event.waitUntil((async () => {
    const janelas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const painel = janelas.find((janela) => new URL(janela.url).origin === self.location.origin && new URL(janela.url).pathname.startsWith("/gestao"));
    if (painel) {
      await painel.navigate(destino);
      return painel.focus();
    }
    return self.clients.openWindow(destino);
  })());
});

