import { raceSupabase } from "./supabase-client.js?v=20261127-01";

const $ = (selector) => document.querySelector(selector);
const challengeHost = $("#daily-challenges-list");
const challengeLabels = { movement: "Kretanje", consistency: "Kontinuitet", community: "Zajednica", wellbeing: "Dobrobit", optional: "Dodatni izazov" };
const dateLabel = (value) => new Intl.DateTimeFormat("bs-BA", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value + "T12:00:00"));

async function loadDailyChallenges() {
  if (!challengeHost) return;
  const { data, error } = await raceSupabase.from("event_daily_challenges")
    .select("id,title,description,challenge_date,category")
    .eq("is_published", true).gte("challenge_date", new Date(Date.now() - 86400000).toISOString().slice(0,10))
    .lte("challenge_date", new Date(Date.now() + 7 * 86400000).toISOString().slice(0,10))
    .order("challenge_date", { ascending: true }).limit(20);
  challengeHost.replaceChildren();
  if (error || !data?.length) {
    const empty = document.createElement("p");
    empty.className = "community-empty";
    empty.textContent = error ? "Dnevni izazovi trenutno nisu dostupni." : "Trenutno nema objavljenih dnevnih izazova. Provjeri ponovo uskoro.";
    challengeHost.append(empty); return;
  }
  for (const item of data) {
    const card = document.createElement("article"); card.className = "community-challenge-card";
    const meta = document.createElement("div"); meta.className = "community-challenge-meta";
    const date = document.createElement("time"); date.textContent = dateLabel(item.challenge_date); date.dateTime = item.challenge_date;
    const category = document.createElement("span"); category.textContent = challengeLabels[item.category] || "Dodatni izazov";
    meta.append(date, category);
    const title = document.createElement("h3"); title.textContent = item.title;
    const description = document.createElement("p"); description.textContent = item.description;
    const note = document.createElement("small"); note.textContent = "Dobrovoljno · ne mijenja minimum od 4 km";
    card.append(meta, title, description, note); challengeHost.append(card);
  }
}
loadDailyChallenges().catch(() => { if (challengeHost) challengeHost.textContent = "Dnevni izazovi trenutno nisu dostupni."; });

const volunteerForm = $("#volunteer-application-form");
if (volunteerForm) {
  const status = $("#volunteer-application-status");
  volunteerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!volunteerForm.reportValidity()) return;
    const values = new FormData(volunteerForm);
    if (String(values.get("website") || "").trim()) return;
    const button = volunteerForm.querySelector('button[type="submit"]');
    button.disabled = true; status.textContent = "Prijava se šalje…";
    const payload = {
      full_name: String(values.get("full_name") || "").trim(),
      email: String(values.get("email") || "").trim().toLowerCase(),
      city: String(values.get("city") || "").trim(),
      role_interest: String(values.get("role_interest") || ""),
      experience: String(values.get("experience") || "").trim() || null,
      availability: String(values.get("availability") || "").trim() || null,
      consent: values.get("consent") === "on"
    };
    try {
      const { error } = await raceSupabase.from("event_volunteer_applications").insert(payload);
      if (error) throw error;
      volunteerForm.reset();
      status.textContent = "Prijava je zaprimljena. Organizator će kontaktirati kandidate prema potrebama programa.";
      status.classList.add("is-success");
    } catch (error) {
      status.textContent = error?.message?.includes("duplicate") ? "Ova prijava je već evidentirana." : "Prijavu trenutno nije moguće poslati. Pokušaj ponovo kasnije.";
      status.classList.remove("is-success");
    } finally { button.disabled = false; }
  });
}
