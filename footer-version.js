(() => {
  "use strict";

  const updatedNode = document.getElementById("footer-updated-date");
  if (!updatedNode) return;

  const endpoint = "https://api.github.com/repos/MaidCorbic/virtualna-novogodisnja-trka/commits?per_page=1";
  const language = () => (document.documentElement.lang || "bs").toLowerCase().slice(0, 2);
  const updatedLabel = () => {
    const lang = language();
    return lang === "en" ? "Updated" : lang === "de" ? "Aktualisiert" : "Ažurirano";
  };
  const formatDate = value => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("bs-BA", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Europe/Sarajevo"
    }).format(date);
  };

  async function refresh() {
    try {
      const response = await fetch(endpoint, {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("GitHub update-date lookup failed");
      const commits = await response.json();
      const latest = Array.isArray(commits) ? commits[0] : null;
      const date = formatDate(latest?.commit?.committer?.date || latest?.commit?.author?.date);
      if (!date) throw new Error("Invalid GitHub commit date");
      updatedNode.textContent = updatedLabel() + " " + date;
    } catch (error) {
      // Keep the static HTML fallback when GitHub metadata is unavailable.
      console.info("Site update date is temporarily unavailable.");
    }
  }

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(refresh, { timeout: 4500 });
  } else {
    window.setTimeout(refresh, 1400);
  }

  window.addEventListener("race-language-change", () => {
    const date = updatedNode.textContent.match(/\\d{2}\\.\\d{2}\\.\\d{4}\\.?/);
    if (date) updatedNode.textContent = updatedLabel() + " " + date[0];
  });
})();