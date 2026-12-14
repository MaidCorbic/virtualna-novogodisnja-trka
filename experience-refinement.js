/* Small, accessible welcome note. It appears once per browser tab/session. */
(() => {
  "use strict";
  const welcome = document.getElementById("site-welcome");
  const close = document.getElementById("site-welcome-close");
  if (!welcome || !close) return;
  let seen = false;
  try { seen = sessionStorage.getItem("virtualna-trka-welcome-seen") === "1"; } catch (_) {}
  if (seen) return;
  const dismiss = () => {
    welcome.classList.remove("is-visible");
    try { sessionStorage.setItem("virtualna-trka-welcome-seen", "1"); } catch (_) {}
  };
  close.addEventListener("click", dismiss);
  window.setTimeout(() => {
    welcome.classList.add("is-visible");
    try { sessionStorage.setItem("virtualna-trka-welcome-seen", "1"); } catch (_) {}
  }, 550);
  window.setTimeout(() => welcome.classList.remove("is-visible"), 8500);
})();