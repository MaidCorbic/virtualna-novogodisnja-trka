import { raceSupabase } from "./supabase-client.js";

const root = document.querySelector("#activity-feed");
if (root) {
  const list = root.querySelector("[data-feed-list]");
  const status = root.querySelector("[data-feed-status]");
  const refresh = root.querySelector("[data-feed-refresh]");
  const filters = [...root.querySelectorAll("[data-feed-filter]")];
  const copy = {
    bs: {loading:"Učitavamo potvrđene aktivnosti…",empty:"Još nema potvrđenih aktivnosti. Prvi rezultati pojavit će se ovdje nakon pregleda organizatora.",none:"Nema aktivnosti u ovoj kategoriji.",error:"Aktivnosti trenutno nisu dostupne. Pokušaj ponovo.",updated:"Upravo ažurirano",approved:"POTVRĐENO",km:"km",all:"Sve aktivnosti",running:"Trčanje",walking:"Hodanje",hiking:"Planinarenje",cycling:"Biciklizam",swimming:"Plivanje",other:"Ostalo",today:"Danas",yesterday:"Jučer",refresh:"Osvježi"},
    en: {loading:"Loading verified activities…",empty:"No verified activities yet. The first results will appear here after organizer review.",none:"No activities in this category.",error:"Activities are temporarily unavailable. Please try again.",updated:"Updated just now",approved:"VERIFIED",km:"km",all:"All activities",running:"Running",walking:"Walking",hiking:"Hiking",cycling:"Cycling",swimming:"Swimming",other:"Other",today:"Today",yesterday:"Yesterday",refresh:"Refresh"},
    de: {loading:"Bestätigte Aktivitäten werden geladen…",empty:"Noch keine bestätigten Aktivitäten. Die ersten Ergebnisse erscheinen nach der Prüfung.",none:"Keine Aktivitäten in dieser Kategorie.",error:"Aktivitäten sind momentan nicht verfügbar. Bitte später erneut versuchen.",updated:"Gerade aktualisiert",approved:"BESTÄTIGT",km:"km",all:"Alle Aktivitäten",running:"Laufen",walking:"Gehen",hiking:"Wandern",cycling:"Radfahren",swimming:"Schwimmen",other:"Andere",today:"Heute",yesterday:"Gestern",refresh:"Aktualisieren"}
  };
  const t = key => (copy[document.documentElement.lang] || copy.bs)[key] || copy.bs[key] || key;
  const glyph = {running:"↗",walking:"⌁",hiking:"△",cycling:"⌁",swimming:"≈",other:"＋"};
  let records = [];
  let selected = "all";
  let pending = false;

  const number = value => new Intl.NumberFormat(document.documentElement.lang || "bs", {maximumFractionDigits:2}).format(Number(value) || 0);
  function dateLabel(value) {
    const d = new Date(value + "T12:00:00");
    const now = new Date();
    const day = new Date(now.getFullYear(),now.getMonth(),now.getDate());
    const target = new Date(d.getFullYear(),d.getMonth(),d.getDate());
    const delta = Math.round((day-target)/86400000);
    if (delta === 0) return t("today");
    if (delta === 1) return t("yesterday");
    return new Intl.DateTimeFormat(document.documentElement.lang || "bs",{day:"numeric",month:"short"}).format(d);
  }
  function render() {
    list.replaceChildren();
    const visible = records.filter(r => selected === "all" || r.activity_type === selected);
    if (!visible.length) {
      const empty = document.createElement("p");
      empty.className = "activity-feed-empty";
      empty.textContent = records.length ? t("none") : t("empty");
      list.append(empty);
      return;
    }
    visible.forEach((r,index) => {
      const type = Object.hasOwn(glyph,r.activity_type) ? r.activity_type : "other";
      const card = document.createElement("article");
      card.className = "activity-feed-item";
      card.style.setProperty("--feed-index",index);
      const icon = document.createElement("span");
      icon.className = "activity-feed-icon activity-feed-icon-" + type;
      icon.setAttribute("aria-hidden","true");
      icon.textContent = glyph[type];
      const main = document.createElement("div");
      main.className = "activity-feed-main";
      const top = document.createElement("div");
      top.className = "activity-feed-topline";
      const name = document.createElement("strong");
      name.className = "activity-feed-name";
      name.textContent = r.display_name || "Učesnik";
      const badge = document.createElement("span");
      badge.className = "activity-feed-approved";
      badge.textContent = "✓ " + t("approved");
      top.append(name,badge);
      const detail = document.createElement("div");
      detail.className = "activity-feed-detail";
      const activity = document.createElement("span");
      activity.textContent = t(type);
      const dot = document.createElement("i");
      dot.setAttribute("aria-hidden","true");
      const date = document.createElement("time");
      date.dateTime = r.activity_date;
      date.textContent = dateLabel(r.activity_date);
      detail.append(activity,dot,date);
      main.append(top,detail);
      const distance = document.createElement("div");
      distance.className = "activity-feed-distance";
      const amount = document.createElement("strong");
      amount.textContent = number(r.distance_km);
      const unit = document.createElement("span");
      unit.textContent = t("km");
      distance.append(amount,unit);
      card.append(icon,main,distance);
      list.append(card);
    });
  }
  let lastSuccessfulLoadAt = 0;
  const FEED_REFRESH_MS = 5 * 60 * 1000;
  async function load(quiet=false, force=false) {
    if (pending) return;
    if (!force && Date.now() - lastSuccessfulLoadAt < FEED_REFRESH_MS) return;
    pending = true;
    if (!quiet) status.textContent = t("loading");
    refresh.disabled = true;
    try {
      const {data,error} = await raceSupabase.rpc("get_public_activity_feed");
      if (error) throw error;
      records = Array.isArray(data) ? data : [];
      render();
      status.textContent = t("updated");
      root.dataset.state = "ready";
      lastSuccessfulLoadAt = Date.now();
    } catch (error) {
      console.warn("Public activity feed unavailable.",error);
      if (!records.length) {
        const empty = document.createElement("p");
        empty.className = "activity-feed-empty is-error";
        empty.textContent = t("error");
        list.replaceChildren(empty);
      }
      status.textContent = t("error");
      root.dataset.state = "error";
    } finally {
      pending = false;
      refresh.disabled = false;
    }
  }
  filters.forEach(button => button.addEventListener("click",() => {
    selected = button.dataset.feedFilter || "all";
    filters.forEach(item => {
      const active = item === button;
      item.classList.toggle("is-active",active);
      item.setAttribute("aria-pressed",String(active));
    });
    render();
  }));
  refresh.addEventListener("click",() => load(false,true));
  window.addEventListener("race-language-change",() => {
    filters.forEach(button => { button.textContent = t(button.dataset.feedFilter || "all"); });
    refresh.setAttribute("aria-label",t("refresh"));
    refresh.querySelector("span").nextSibling.textContent = " " + t("refresh");
    render();
    status.textContent = t("updated");
  });
  load();
  window.setInterval(() => {
    if (document.visibilityState === "visible") load(true);
  },FEED_REFRESH_MS);
}
