(() => {
  "use strict";

  const buttons = [...document.querySelectorAll("#nav-share-event, [data-share-invite]")];
  if (!buttons.length) return;

  const messages = {
    bs: {
      label: "Podijeli izazov",
      invite: "Pozovi prijatelja",
      copied: "Pozivnica kopirana",
      error: "Kopiranje nije uspjelo",
      title: "Virtualna novogodišnja trka Tuzla 2026/2027",
      text: "Pridruži mi se na Virtualnoj novogodišnjoj trci Tuzla 2026/2027! Ostvari najmanje 4 km, gdje god se nalaziš. Učešće je besplatno!"
    },
    en: {
      label: "Share the challenge",
      invite: "Invite a friend",
      copied: "Invitation copied",
      error: "Could not copy invitation",
      title: "Virtual New Year Race Tuzla 2026/2027",
      text: "Join me for the Virtual New Year Race Tuzla 2026/2027! Complete at least 4 km wherever you are. Participation is free!"
    },
    de: {
      label: "Challenge teilen",
      invite: "Freund einladen",
      copied: "Einladung kopiert",
      error: "Einladung konnte nicht kopiert werden",
      title: "Virtueller Neujahrslauf Tuzla 2026/2027",
      text: "Mach mit beim virtuellen Neujahrslauf Tuzla 2026/2027! Laufe mindestens 4 km, wo immer du bist. Die Teilnahme ist kostenlos!"
    }
  };

  let resetTimer = null;

  function currentCopy() {
    const lang = document.documentElement.lang || "bs";
    return messages[lang] || messages.bs;
  }

  function getUrl() {
    const canonical = document.querySelector('link[rel="canonical"]');
    return canonical?.href || window.location.href.split("#")[0];
  }

  function updateLabels() {
    const copy = currentCopy();
    buttons.forEach(button => {
      const label = button.querySelector("#nav-share-event-label, [data-invite-label]");
      if (label) label.textContent = button.hasAttribute("data-share-invite") ? copy.invite : copy.label;
      button.setAttribute("aria-label", button.textContent.trim());
      button.title = button.textContent.trim();
    });
  }

  function announce(value) {
    window.clearTimeout(resetTimer);
    buttons.forEach(button => {
      const label = button.querySelector("#nav-share-event-label, [data-invite-label]");
      if (label) label.textContent = value;
    });
    resetTimer = window.setTimeout(updateLabels, 2600);
  }

  async function copyInvitation(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const field = document.createElement("textarea");
        field.value = text;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        field.style.pointerEvents = "none";
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("Clipboard command was rejected");
      }
      announce(currentCopy().copied);
    } catch (error) {
      announce(currentCopy().error);
    }
  }

  buttons.forEach(button => button.addEventListener("click", async () => {
    const copy = currentCopy();
    const url = getUrl();
    const fullText = copy.text + "\\n" + url;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: copy.title, text: copy.text, url });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    await copyInvitation(fullText);
  }));

  window.addEventListener("race-language-change", () => {
    window.clearTimeout(resetTimer);
    updateLabels();
  });
  updateLabels();
})();
