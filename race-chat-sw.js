self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text() || "Nova poruka u chatu." }; }
  const title = String(payload.title || "Virtualna novogodišnja trka");
  const options = {
    body: String(payload.body || "Stigla je nova poruka u zajednici."),
    icon: "./assets/favicon.svg",
    badge: "./assets/favicon.svg",
    tag: String(payload.tag || "race-chat"),
    data: { url: payload.url || "./" },
    renotify: false
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "./", self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    const existing = list.find(client => new URL(client.url).origin === self.location.origin);
    if (existing) return existing.focus().then(() => existing.navigate(target));
    return clients.openWindow(target);
  }));
});
