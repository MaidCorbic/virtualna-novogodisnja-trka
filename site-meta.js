(() => {
  "use strict";

  const clock = document.getElementById("tuzla-clock");
  const clockTime = clock?.querySelector("time");
  const dateLabel = document.getElementById("tuzla-date");
  const eventStatus = document.getElementById("event-status");
  const weather = document.getElementById("tuzla-weather");
  const weatherCurrent = weather?.querySelector(".site-meta-weather-current");
  const airQuality = document.getElementById("tuzla-air-quality");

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
  let eventSettings = {
    event_start_date: "2026-12-15",
    event_end_date: "2027-01-15",
    registration_start_date: "2026-12-01",
    registration_end_date: "2027-01-15"
  };

  const localeFor = (language) => ({ bs: "bs-BA", en: "en-GB", de: "de-DE" }[language] || "bs-BA");
  const formatScheduleDate = (dateKey, language, compact = false) => {
    const options = compact
      ? { day: "2-digit", month: "2-digit", timeZone: "UTC" }
      : { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" };
    return new Intl.DateTimeFormat(localeFor(language), options).format(new Date(dateKey + "T12:00:00.000Z"));
  };
  let getMainPeriodEnd = (settings) => {
    const date = new Date(settings.event_start_date + "T00:00:00.000Z");
    date.setUTCDate(date.getUTCDate() + 19);
    const derived = date.toISOString().slice(0, 10);
    return derived < settings.event_end_date ? derived : settings.event_end_date;
  };
  const statusCopy = {
    bs: { upcoming: (date) => "Registracija počinje " + formatScheduleDate(date, "bs") + ".", open: "Prijave otvorene", finished: "Prijave zatvorene" },
    en: { upcoming: (date) => "Registration opens " + formatScheduleDate(date, "en") + ".", open: "Registration open", finished: "Registration closed" },
    de: { upcoming: (date) => "Anmeldung ab " + formatScheduleDate(date, "de") + ".", open: "Anmeldung geöffnet", finished: "Anmeldung geschlossen" }
  };
  const phaseCopy = {
    bs: {
      before: (days) => days === 1 ? "Početak sutra" : "Početak za " + days + " dana",
      main: "Glavni period u toku",
      extended: (date) => "Produženi period · do " + formatScheduleDate(date, "bs", true),
      finished: "Događaj završen"
    },
    en: {
      before: (days) => days === 1 ? "Starts tomorrow" : "Starts in " + days + " days",
      main: "Main period in progress",
      extended: (date) => "Extended period · until " + formatScheduleDate(date, "en", true),
      finished: "Event completed"
    },
    de: {
      before: (days) => days === 1 ? "Beginn morgen" : "Beginn in " + days + " Tagen",
      main: "Hauptzeitraum läuft",
      extended: (date) => "Verlängerung · bis " + formatScheduleDate(date, "de", true),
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
    const state = dateKey < eventSettings.registration_start_date
      ? "upcoming"
      : dateKey <= eventSettings.registration_end_date ? "open" : "finished";
    const label = state === "upcoming" ? copy.upcoming(eventSettings.registration_start_date) : copy[state];
    eventStatus.textContent = label;
    eventStatus.dataset.status = state;
    eventStatus.setAttribute("aria-label", "Status prijava: " + label);
  };

  const updateEventCountdown = (now) => {
    const countdown = document.getElementById("event-countdown");
    if (!countdown) return;
    const dateKey = getTuzlaDateKey(now);
    const language = document.documentElement.lang || "bs";
    const copy = phaseCopy[language] || phaseCopy.bs;
    const todayParts = dateKey.split("-").map(Number);
    const todayIndex = Date.UTC(todayParts[0], todayParts[1] - 1, todayParts[2]) / 86400000;
    const startParts = eventSettings.event_start_date.split("-").map(Number);
    const startIndex = Date.UTC(startParts[0], startParts[1] - 1, startParts[2]) / 86400000;
    const mainPeriodEnd = getMainPeriodEnd(eventSettings);
    let label = copy.finished;
    if (dateKey < eventSettings.event_start_date) {
      label = copy.before(Math.max(0, Math.ceil(startIndex - todayIndex)));
    } else if (dateKey <= mainPeriodEnd) {
      label = copy.main;
    } else if (dateKey <= eventSettings.event_end_date) {
      label = copy.extended(eventSettings.event_end_date);
    }
    const phase = dateKey < eventSettings.event_start_date
      ? "upcoming"
      : dateKey <= eventSettings.event_end_date ? "active" : "finished";
    countdown.dataset.phase = phase;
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
  if (eventStatus || document.getElementById("event-countdown")) {
    import("./event-config.js").then(async ({ loadEventSettings, getMainPeriodEndDate }) => {
      eventSettings = await loadEventSettings();
      getMainPeriodEnd = getMainPeriodEndDate;
      updateClock();
    }).catch((error) => {
      console.warn("Central event settings are unavailable; using the published fallback schedule.", error);
    });
  }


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
      if (weatherCurrent) weatherCurrent.textContent = "Tuzla · " + temperature + " °C";
      weather.setAttribute("aria-label", "Trenutna temperatura u Tuzli: " + temperature + " stepeni Celzijusa");
    } catch (error) {
      if (weatherCurrent) weatherCurrent.textContent = "Tuzla · vrijeme nedostupno";
    }
  };


  // European Air Quality Index for Tuzla, refreshed independently of the weather feed.
  const airEndpoint = "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=44.5384&longitude=18.6671&current=european_aqi&timezone=Europe%2FSarajevo";
  const airLabels = {
    bs: ["dobar", "prihvatljiv", "umjeren", "loš", "vrlo loš", "izuzetno loš"],
    en: ["good", "fair", "moderate", "poor", "very poor", "extremely poor"],
    de: ["gut", "mäßig", "mittel", "schlecht", "sehr schlecht", "extrem schlecht"]
  };
  const loadAirQuality = async () => {
    if (!airQuality) return;
    try {
      const response = await fetch(airEndpoint);
      if (!response.ok) throw new Error("Air-quality request failed");
      const data = await response.json();
      const value = data.current?.european_aqi;
      if (!Number.isFinite(value)) throw new Error("Air-quality data unavailable");
      const index = value <= 20 ? 0 : value <= 40 ? 1 : value <= 60 ? 2 : value <= 80 ? 3 : value <= 100 ? 4 : 5;
      const language = document.documentElement.lang || "bs";
      const labels = airLabels[language] || airLabels.bs;
      const label = labels[index];
      const rounded = Math.round(value);
      airQuality.textContent = "Zrak · " + rounded + " · " + label;
      if (language === "en") airQuality.textContent = "Air · " + rounded + " · " + label;
      if (language === "de") airQuality.textContent = "Luft · " + rounded + " · " + label;
      airQuality.dataset.level = ["good", "fair", "moderate", "poor", "very-poor", "extreme"][index];
      airQuality.title = "Evropski indeks kvaliteta zraka (EAQI): " + rounded + " — " + label;
      airQuality.setAttribute("aria-label", "Kvalitet zraka u Tuzli, evropski indeks: " + rounded + ", " + label);
    } catch (error) {
      airQuality.textContent = "Zrak · nedostupno";
      airQuality.dataset.level = "unavailable";
      airQuality.title = "Podatak o kvalitetu zraka trenutno nije dostupan";
    }
  };

  let weatherTimer = null;
  let liveConditionsStarted = false;
  const startWeatherRefresh = () => {
    if (!weatherTimer && !document.hidden) weatherTimer = window.setInterval(loadWeather, 15 * 60 * 1000);
  };
  const startLiveConditions = () => {
    if (liveConditionsStarted || document.hidden) return;
    liveConditionsStarted = true;
    loadWeather();
    loadAirQuality();
    startWeatherRefresh();
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (weatherTimer) window.clearInterval(weatherTimer);
      weatherTimer = null;
    } else if (liveConditionsStarted) {
      loadWeather();
      loadAirQuality();
      startWeatherRefresh();
    } else {
      startLiveConditions();
    }
  });

  // Clock and event phase render immediately; external weather feeds wait for
  // idle time so they do not compete with the first screen's critical assets.
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(startLiveConditions, { timeout: 1800 });
  } else {
    window.setTimeout(startLiveConditions, 450);
  }
  window.addEventListener("race-language-change", () => {
    if (liveConditionsStarted) loadAirQuality();
  });
})();