import { raceSupabase } from "./supabase-client.js";

const host = document.querySelector("[data-community-goal]");
if (host) {
  const fill = host.querySelector("[data-goal-fill]");
  const value = host.querySelector("[data-goal-value]");
  const target = host.querySelector("[data-goal-target]");
  const percent = host.querySelector("[data-goal-percent]");
  const remaining = host.querySelector("[data-goal-remaining]");
  const headline = host.querySelector("[data-goal-headline]");
  const format = (n) => new Intl.NumberFormat(document.documentElement.lang || "bs", { maximumFractionDigits: 1 }).format(Number(n) || 0);

  async function refreshGoal() {
    const { data, error } = await raceSupabase.rpc("get_public_community_goal");
    if (error || !data) {
      host.dataset.state = "unavailable";
      if (remaining) remaining.textContent = "Zajednički cilj trenutno nije dostupan.";
      return;
    }
    const approved = Math.max(0, Number(data.approved_km) || 0);
    const goal = Math.max(1, Number(data.target_km) || 5000);
    const progress = Math.min(100, Math.max(0, approved / goal * 100));
    if (value) value.textContent = format(approved);
    if (target) target.textContent = format(goal);
    if (percent) percent.textContent = format(progress) + "%";
    if (fill) fill.style.width = progress + "%";
    const track = host.querySelector(".community-goal-track");
    if (track) track.setAttribute("aria-valuenow", String(Math.round(progress)));
    if (headline) headline.textContent = data.headline || "Zajedno do zajedničkog cilja";
    if (remaining) remaining.textContent = data.completed
      ? "Cilj je ostvaren! Svaki naredni kilometar je dodatni uspjeh zajednice."
      : "Još " + format(data.remaining_km) + " km do zajedničkog cilja.";
    host.dataset.state = data.completed ? "completed" : "available";
    host.setAttribute("aria-label", "Zajednički cilj: " + format(approved) + " od " + format(goal) + " kilometara, " + format(progress) + " posto.");
  }
  refreshGoal().catch(() => { host.dataset.state = "unavailable"; });
  window.addEventListener("race-language-change", refreshGoal);
  window.setInterval(() => {
    if (document.visibilityState === "visible") refreshGoal();
  }, 60000);
}
