(() => {
  "use strict";
  const target = document.getElementById("tuzla-weather");
  if (!target) return;
  const endpoint = "https://api.open-meteo.com/v1/forecast?latitude=44.5384&longitude=18.6671&current=temperature_2m,weather_code&temperature_unit=celsius&timezone=Europe%2FSarajevo";
  const weatherSymbol = (code) => {
    if (code === 0) return "☀";
    if ([1, 2].includes(code)) return "◐";
    if (code === 3) return "☁";
    if ([45, 48].includes(code)) return "≋";
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "☂";
    if ([71, 73, 75, 77, 85, 86].includes(code)) return "❄";
    if ([95, 96, 99].includes(code)) return "ϟ";
    return "◌";
  };
  const loadWeather = async () => {
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      if (!response.ok) throw new Error("Weather request failed");
      const data = await response.json();
      const current = data.current;
      if (!current || !Number.isFinite(current.temperature_2m)) throw new Error("Weather data unavailable");
      const temperature = Math.round(current.temperature_2m);
      target.innerHTML = '<span class="site-meta-weather-icon" aria-hidden="true">' + weatherSymbol(current.weather_code) + '</span><span>Tuzla · ' + temperature + ' °C</span>';
      target.setAttribute("aria-label", "Trenutna temperatura u Tuzli: " + temperature + " stepeni Celzijusa");
    } catch (error) {
      target.innerHTML = '<span class="site-meta-weather-icon" aria-hidden="true">◌</span><span>Tuzla · vrijeme nedostupno</span>';
    }
  };
  loadWeather();
  window.setInterval(loadWeather, 15 * 60 * 1000);
})();