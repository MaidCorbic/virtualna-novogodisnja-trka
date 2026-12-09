(() => {
  "use strict";

  const versionNode = document.getElementById("footer-version-value");
  const updatedNode = document.getElementById("footer-updated-date");
  if (!versionNode || !updatedNode) return;

  const endpoint = "https://api.github.com/repos/MaidCorbic/virtualna-novogodisnja-trka/commits?per_page=1";
  const language = () => (document.documentElement.lang || "bs").toLowerCase().slice(0, 2);
  const updatedLabel = () => {
    const lang = language();
    return lang === "en" ? "Updated" : lang === "de" ? "Aktualisiert" : "Ažurirano";
  };
  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("bs-BA", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Europe/Sarajevo"
    }).format(date);
  };

  const refresh = async () => {
    try {
      const response = await fetch(endpoint, {
        headers: { Accept: "application/vnd.github+json" },
        cache: "force-cache"
      });
      if (!response.ok) throw new Error("GitHub version lookup failed");
      const commits = await response.json();
      const latest = Array.isArray(commits) ? commits[0] : null;
      const sha = String(latest?.sha || "");
      const date = formatDate(latest?.commit?.committer?.date || latest?.commit?.author?.date);
      if (!/^[a-f0-9]{7,40}$/i.test(sha) || !date) throw new Error("Invalid GitHub commit metadata");
      versionNode.textContent = "v" + sha.slice(0, 7);
      updatedNode.textContent = updatedLabel() + " " + date;
    } catch (error) {
      // The HTML contains a local fallback, so the footer remains useful offline.
      console.info("Site version metadata is temporarily unavailable.");
    }
  };

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(refresh, { timeout: 4500 });
  } else {
    window.setTimeout(refresh, 1400);
  }
  window.addEventListener("race-language-change", () => {
    const current = updatedNode.textContent;
    const date = current.match(/\d{2}\.\d{2}\.\d{4}\.?/);
    if (date) updatedNode.textContent = updatedLabel() + " " + date[0];
  });
})();