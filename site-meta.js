(() => {
  "use strict";

  const clock = document.getElementById("tuzla-clock");
  const clockTime = clock?.querySelector("time");
  const dateLabel = document.getElementById("tuzla-date");
  const eventStatus = document.getElementById("event-status");
  const weather = document.getElementById("tuzla-weather");

  // Always use Tuzla's local time, independent of the visitor's device timezone.
  const timeFormatter = new Intl.DateTimeFormat("bs-BA", {
    timeZone: "Europe/Sarajevo",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });

  const dateFormatters = {
    bs: new Intl.DateTimeFormat("bs-BA", { timeZone: "Europe/Sarajevo", day: "numeric", month: "long", year: "numeric" }),
    en: new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sarajevo", day: "numeric", month: "long", year: "numeric" }),
    de: new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Sarajevo", day: "numeric", month: "long", year: "numeric" })
  };
  const compactDateFormatters = {
    bs: new Intl.DateTimeFormat("bs-BA", { timeZone: "Europe/Sarajevo", day: "2-digit", month: "2-digit", year: "numeric" }),
    en: new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sarajevo", day: "2-digit", month: "2-digit", year: "numeric" }),
    de: new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Sarajevo", day: "2-digit", month: "2-digit", year: "numeric" })
  };
  const statusCopy = {
    bs: { upcoming: "Prijave počinju 1. decembra 2026.", open: "Prijave otvorene", finished: "Prijave zatvorene" },
    en: { upcoming: "Registration opens 1 December 2026", open: "Registration open", finished: "Registration closed" },
    de: { upcoming: "Anmeldung ab 1. Dezember 2026", open: "Anmeldung geöffnet", finished: "Anmeldung geschlossen" }
  };
  const phaseCopy = {
    bs: {
      before: (days) => days === 1 ? "Početak sutra" : "Početak za " + days + " dana",
      main: "Glavni period u toku",
      extended: "Produženi rok · do 15.01.",
      finished: "Događaj završen"
    },
    en: {
      before: (days) => days === 1 ? "Starts tomorrow" : "Starts in " + days + " days",
      main: "Main period in progress",
      extended: "Extended period · until 15 Jan",
      finished: "Event completed"
    },
    de: {
      before: (days) => days === 1 ? "Beginn morgen" : "Beginn in " + days + " Tagen",
      main: "Hauptzeitraum läuft",
      extended: "Verlängerung · bis 15.01.",
      finished: "Veranstaltung beendet"
    }
  };

  const getTuzlaDateKey = (date) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Sarajevo", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return values.year + "-" + values.month + "-" + values.day;
  };

  const updateEventStatus = (now) => {
    if (!eventStatus) return;
    const dateKey = getTuzlaDateKey(now);
    const language = document.documentElement.lang || "bs";
    const copy = statusCopy[language] || statusCopy.bs;
    const state = dateKey < "2026-12-01" ? "upcoming" : dateKey <= "2027-01-15" ? "open" : "finished";
    eventStatus.textContent = copy[state];
    eventStatus.dataset.status = state;
    eventStatus.setAttribute("aria-label", "Status prijava: " + copy[state]);
  };

  const updateEventCountdown = (now) => {
    const countdown = document.getElementById("event-countdown");
    if (!countdown) return;
    const dateKey = getTuzlaDateKey(now);
    const language = document.documentElement.lang || "bs";
    const copy = phaseCopy[language] || phaseCopy.bs;
    const todayParts = dateKey.split("-").map(Number);
    const todayIndex = Date.UTC(todayParts[0], todayParts[1] - 1, todayParts[2]) / 86400000;
    const startIndex = Date.UTC(2026, 11, 15) / 86400000;
    let label = copy.finished;
    if (dateKey < "2026-12-15") {
      label = copy.before(Math.max(0, Math.round(startIndex - todayIndex)));
    } else if (dateKey <= "2027-01-03") {
      label = copy.main;
    } else if (dateKey <= "2027-01-15") {
      label = copy.extended;
    }
    const strong = countdown.querySelector("strong");
    if (strong) strong.textContent = label;
    countdown.setAttribute("aria-label", "Faza događaja: " + label);
  };

  const updateClock = () => {
    const now = new Date();
    if (clockTime) {
      clockTime.textContent = timeFormatter.format(now);
      clockTime.dateTime = now.toISOString();
      clock.setAttribute("aria-label", "Lokalno vrijeme u Tuzli: " + clockTime.textContent);
    }
    if (dateLabel) {
      const language = document.documentElement.lang || "bs";
      const compact = window.matchMedia("(max-width: 600px)").matches;
      const formatterSet = compact ? compactDateFormatters : dateFormatters;
      const formattedDate = (formatterSet[language] || formatterSet.bs).format(now);
      dateLabel.textContent = compact ? formattedDate.replace(/\s+/g, "") : formattedDate;
      dateLabel.dateTime = getTuzlaDateKey(now);
    }
    updateEventStatus(now);
    updateEventCountdown(now);
  };

  if (clockTime) {
    updateClock();
    let clockTimer = window.setInterval(updateClock, 1000);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        window.clearInterval(clockTimer);
        clockTimer = null;
      } else {
        updateClock();
        if (!clockTimer) clockTimer = window.setInterval(updateClock, 1000);
      }
    });
    window.addEventListener("pageshow", updateClock);
  }

  window.addEventListener("race-language-change", () => updateClock());

  const endpoint = "https://api.open-meteo.com/v1/forecast?latitude=44.5384&longitude=18.6671&current=temperature_2m,weather_code&temperature_unit=celsius&timezone=Europe%2FSarajevo";
  const loadWeather = async () => {
    if (!weather) return;
    try {
      const response = await fetch(endpoint);
      if (!response.ok) throw new Error("Weather request failed");
      const data = await response.json();
      const current = data.current;
      if (!current || !Number.isFinite(current.temperature_2m)) throw new Error("Weather data unavailable");
      const temperature = Math.round(current.temperature_2m);
      weather.textContent = "Tuzla · " + temperature + " °C";
      weather.setAttribute("aria-label", "Trenutna temperatura u Tuzli: " + temperature + " stepeni Celzijusa");
    } catch (error) {
      weather.textContent = "Tuzla · vrijeme nedostupno";
    }
  };

  let weatherTimer = null;
  const startWeatherRefresh = () => {
    if (!weatherTimer && !document.hidden) weatherTimer = window.setInterval(loadWeather, 15 * 60 * 1000);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (weatherTimer) window.clearInterval(weatherTimer);
      weatherTimer = null;
    } else {
      loadWeather();
      startWeatherRefresh();
    }
  });
  loadWeather();
  startWeatherRefresh();
})();