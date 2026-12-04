(() => {
  "use strict";

  const button = document.getElementById("nav-share-event");
  const label = document.getElementById("nav-share-event-label");
  if (!button || !label) return;

  const messages = {
    bs: {
      label: "Podijeli izazov",
      copied: "Pozivnica kopirana",
      error: "Kopiranje nije uspjelo",
      title: "Virtualna novogodišnja trka Tuzla 2026/2027",
      text: "Pridruži mi se na Virtualnoj novogodišnjoj trci Tuzla 2026/2027! Ostvari najmanje 4 km, gdje god se nalaziš. Učešće je besplatno!"
    },
    en: {
      label: "Share the challenge",
      copied: "Invitation copied",
      error: "Could not copy invitation",
      title: "Virtual New Year Race Tuzla 2026/2027",
      text: "Join me for the Virtual New Year Race Tuzla 2026/2027! Complete at least 4 km wherever you are. Participation is free!"
    },
    de: {
      label: "Challenge teilen",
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

  function updateLabel(value) {
    label.textContent = value || currentCopy().label;
    button.setAttribute("aria-label", label.textContent);
    button.title = label.textContent;
  }

  function announce(value) {
    window.clearTimeout(resetTimer);
    updateLabel(value);
    resetTimer = window.setTimeout(() => updateLabel(), 2600);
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

  button.addEventListener("click", async () => {
    const copy = currentCopy();
    const url = getUrl();
    const fullText = copy.text + "\n" + url;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: copy.title,
          text: copy.text,
          url
        });
        return;
      } catch (error) {
        // A visitor cancelling the native share sheet should not trigger
        // an unexpected clipboard action.
        if (error?.name === "AbortError") return;
      }
    }

    await copyInvitation(fullText);
  });

  window.addEventListener("race-language-change", () => {
    window.clearTimeout(resetTimer);
    updateLabel();
  });
  updateLabel();
})();
