(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const distanceInput = $("pace-distance");
  const minutesInput = $("pace-time-minutes");
  const secondsInput = $("pace-time-seconds");
  const paceOutput = $("pace-value");
  const speedOutput = $("speed-value");
  const rank = $("pace-rank");
  const rankTag = $("pace-rank-tag");
  const rankTitle = $("pace-rank-title");
  const rankNote = $("pace-rank-note");
  const meter = $("pace-meter");
  const meterFill = $("pace-meter-fill");
  const projectionOutputs = [
    $("pace-predict-5k"), $("pace-predict-10k"), $("pace-predict-half")
  ];

  if (!distanceInput || !minutesInput || !secondsInput || !paceOutput || !speedOutput ||
      !rank || !rankTag || !rankTitle || !rankNote || !meter || !meterFill) return;

  const numberFormat = new Intl.NumberFormat("bs-BA", {
    minimumFractionDigits: 1, maximumFractionDigits: 1
  });
  const parseNumber = (value) => {
    const normalized = String(value ?? "").trim().replace(/\s+/g, "").replace(",", ".");
    if (!normalized || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) return NaN;
    return Number(normalized);
  };
  const formatPace = (totalSeconds) => {
    const seconds = Math.max(0, Math.round(totalSeconds));
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  };
  const formatDuration = (totalSeconds) => {
    if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "—";
    const rounded = Math.round(totalSeconds);
    const hours = Math.floor(rounded / 3600);
    const minutes = Math.floor((rounded % 3600) / 60);
    const seconds = rounded % 60;
    return hours > 0
      ? hours + ":" + String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0")
      : minutes + ":" + String(seconds).padStart(2, "0");
  };

  const getProfile = (paceSeconds) => {
    if (paceSeconds < 225) return {
      level: "race", tag: "01 · TAKMIČARSKI", title: "Takmičarski tempo",
      note: "Veoma brz ritam. Rezultat zavisi i od dužine staze, profila terena i uslova trčanja.", score: 100
    };
    if (paceSeconds < 270) return {
      level: "fast", tag: "02 · VRLO BRZ", title: "Vrlo brz rekreativac",
      note: "Brz rekreativni ritam koji ukazuje na razvijenu aerobnu izdržljivost.", score: 82
    };
    if (paceSeconds < 330) return {
      level: "advanced", tag: "03 · NAPREDNI", title: "Napredni rekreativac",
      note: "Snažan i održiv rekreativni tempo uz dobru osnovu za dalji napredak.", score: 66
    };
    if (paceSeconds < 390) return {
      level: "steady", tag: "04 · STABILAN", title: "Stabilan rekreativac",
      note: "Ujednačen rekreativni ritam. Dobar temelj za razvoj izdržljivosti.", score: 52
    };
    if (paceSeconds < 450) return {
      level: "active", tag: "05 · AKTIVNI", title: "Aktivni rekreativac",
      note: "Kontrolisan, umjeren ritam. Kontinuitet treninga važniji je od same brzine.", score: 34
    };
    return {
      level: "easy", tag: "06 · LAGANI", title: "Lagani / početnički tempo",
      note: "Lagani ritam pogodan za postepeno građenje navike i izdržljivosti.", score: 18
    };
  };

  const setProjections = (paceSeconds) => {
    const distances = [5, 10, 21.0975];
    distances.forEach((distance, index) => {
      if (projectionOutputs[index]) {
        projectionOutputs[index].textContent = formatDuration(paceSeconds * distance);
      }
    });
  };

  const showInvalid = (message) => {
    paceOutput.innerHTML = "— <small>min/km</small>";
    speedOutput.innerHTML = "— <small>km/h</small>";
    rank.dataset.level = "pending";
    rankTag.textContent = "ČEKA SE VALIDAN UNOS";
    rankTitle.textContent = "Provjeri unesene vrijednosti";
    rankNote.textContent = message;
    meter.setAttribute("aria-valuenow", "0");
    meterFill.style.width = "0%";
    projectionOutputs.forEach((output) => { if (output) output.textContent = "—"; });
    [distanceInput, minutesInput, secondsInput].forEach((input) => input.setAttribute("aria-invalid", "true"));
  };

  const update = () => {
    const distance = parseNumber(distanceInput.value);
    const minutes = String(minutesInput.value).trim() === "" ? 0 : parseNumber(minutesInput.value);
    const seconds = String(secondsInput.value).trim() === "" ? 0 : parseNumber(secondsInput.value);

    if (!Number.isFinite(distance) || distance < 0.1 || distance > 500) {
      showInvalid("Unesi distancu od 0,1 do 500 km. Možeš koristiti tačku ili zarez, npr. 5,5.");
      return;
    }
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 999) {
      showInvalid("Minute moraju biti cijeli broj između 0 i 999.");
      return;
    }
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > 59) {
      showInvalid("Sekunde moraju biti cijeli broj između 0 i 59.");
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
    setProjections(paceSeconds);
    distanceInput.setAttribute("aria-invalid", "false");
    minutesInput.setAttribute("aria-invalid", "false");
    secondsInput.setAttribute("aria-invalid", "false");
  };

  [distanceInput, minutesInput, secondsInput].forEach((input) => {
    input.addEventListener("input", update);
    input.addEventListener("change", update);
  });
  update();
})();