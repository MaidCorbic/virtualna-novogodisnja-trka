(() => {
  "use strict";

  const clock = document.getElementById("tuzla-clock");
  const clockTime = clock?.querySelector("time");
  const weather = document.getElementById("tuzla-weather");

  // Always use Tuzla's local time, independent of the visitor's device timezone.
  const timeFormatter = new Intl.DateTimeFormat("bs-BA", {
    timeZone: "Europe/Sarajevo",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });

  const updateClock = () => {
    if (!clockTime) return;
    const now = new Date();
    clockTime.textContent = timeFormatter.format(now);
    clockTime.dateTime = now.toISOString();
    clock.setAttribute("aria-label", "Lokalno vrijeme u Tuzli: " + clockTime.textContent);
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

  const endpoint = "https://api.open-meteo.com/v1/forecast?latitude=44.5384&longitude=18.6671&current=temperature_2m,weather_code&temperature_unit=celsius&timezone=Europe%2FSarajevo";
  const loadWeather = async () => {
    if (!weather) return;
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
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

  loadWeather();
  window.setInterval(loadWeather, 15 * 60 * 1000);
})();