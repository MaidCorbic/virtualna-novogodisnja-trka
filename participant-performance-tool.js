(() => {
  "use strict";

  const distanceInput = document.getElementById("pace-distance");
  const minutesInput = document.getElementById("pace-time-minutes");
  const secondsInput = document.getElementById("pace-time-seconds");
  const paceOutput = document.getElementById("pace-value");
  const speedOutput = document.getElementById("speed-value");
  const rank = document.getElementById("pace-rank");
  const rankTag = document.getElementById("pace-rank-tag");
  const rankTitle = document.getElementById("pace-rank-title");
  const rankNote = document.getElementById("pace-rank-note");
  const meter = document.getElementById("pace-meter");
  const meterFill = document.getElementById("pace-meter-fill");

  if (!distanceInput || !minutesInput || !secondsInput || !paceOutput || !speedOutput ||
      !rank || !rankTag || !rankTitle || !rankNote || !meter || !meterFill) return;

  const numberFormat = new Intl.NumberFormat("bs-BA", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
  const formatPace = totalSeconds => {
    const seconds = Math.max(0, Math.round(totalSeconds));
    const minutes = Math.floor(seconds / 60);
    return minutes + ":" + String(seconds % 60).padStart(2, "0");
  };

  const getProfile = paceSeconds => {
    if (paceSeconds < 225) {
      return {
        level: "race", tag: "01 · TAKMIČARSKI", title: "Takmičarski tempo",
        note: "Veoma brz ritam. Rezultat je posebno osjetljiv na dužinu staze, profil terena i uslove trčanja.",
        score: 100
      };
    }
    if (paceSeconds < 270) {
      return {
        level: "fast", tag: "02 · VRLO BRZ", title: "Vrlo brz rekreativac",
        note: "Brz rekreativni ritam koji ukazuje na razvijenu aerobnu izdržljivost.",
        score: 82
      };
    }
    if (paceSeconds < 330) {
      return {
        level: "advanced", tag: "03 · NAPREDNI", title: "Napredni rekreativac",
        note: "Snažan i održiv rekreativni tempo uz dobru osnovu za dalji napredak.",
        score: 66
      };
    }
    if (paceSeconds < 390) {
      return {
        level: "steady", tag: "04 · STABILAN", title: "Stabilan rekreativac",
        note: "Ujednačen rekreativni ritam. Dobar temelj za razvoj izdržljivosti.",
        score: 52
      };
    }
    if (paceSeconds < 450) {
      return {
        level: "active", tag: "05 · AKTIVNI", title: "Aktivni rekreativac",
        note: "Kontrolisan, umjeren ritam. Kontinuitet treninga važniji je od same brzine.",
        score: 34
      };
    }
    return {
      level: "easy", tag: "06 · LAGANI", title: "Lagani / početnički tempo",
      note: "Lagani ritam pogodan za postepeno građenje navike, izdržljivosti i sigurnosti u kretanju.",
      score: 18
    };
  };

  const showInvalid = message => {
    paceOutput.innerHTML = "— <small>min/km</small>";
    speedOutput.innerHTML = "— <small>km/h</small>";
    rank.dataset.level = "pending";
    rankTag.textContent = "ČEKA SE UNOS";
    rankTitle.textContent = "Unesi validan rezultat";
    rankNote.textContent = message;
    meter.setAttribute("aria-valuenow", "0");
    meterFill.style.width = "0%";
  };

  const update = () => {
    const distance = Number(distanceInput.value);
    const minutes = Number(minutesInput.value);
    const seconds = Number(secondsInput.value);

    if (!Number.isFinite(distance) || distance < 0.1 || distance > 500) {
      showInvalid("Dužina dionice mora biti između 0,1 i 500 km.");
      return;
    }
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 999 ||
        !Number.isInteger(seconds) || seconds < 0 || seconds > 59) {
      showInvalid("Unesi minute kao cijeli broj, a sekunde od 0 do 59.");
      return;
    }

    const totalTime = minutes * 60 + seconds;
    if (totalTime <= 0) {
      showInvalid("Ukupno vrijeme mora biti veće od nule.");
      return;
    }

    const paceSeconds = totalTime / distance;
    const speedKmh = distance / (totalTime / 3600);
    const profile = getProfile(paceSeconds);

    paceOutput.innerHTML = formatPace(paceSeconds) + " <small>min/km</small>";
    speedOutput.innerHTML = numberFormat.format(speedKmh) + " <small>km/h</small>";
    rank.dataset.level = profile.level;
    rankTag.textContent = profile.tag;
    rankTitle.textContent = profile.title;
    rankNote.textContent = profile.note;
    meter.setAttribute("aria-valuenow", String(profile.score));
    meterFill.style.width = profile.score + "%";
  };

  [distanceInput, minutesInput, secondsInput].forEach(input => {
    input.addEventListener("input", update);
    input.addEventListener("change", update);
  });
  update();
})();