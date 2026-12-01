const panel = document.querySelector(".verification-panel");
const mark = document.querySelector("#verification-mark");
const title = document.querySelector("#verification-title");
const status = document.querySelector("#verification-status");
const details = document.querySelector("#verification-details");
const params = new URLSearchParams(location.search);
const id = params.get("id") || "";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SUPABASE_URL = "https://cuuroeapokapqdxclxku.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_5n8by1Vhfq3kPkHxKbTDng_A4uxHQ6O";

function addDetail(label, value) {
  const wrapper = document.createElement("div");
  const term = document.createElement("dt");
  term.textContent = label;
  const description = document.createElement("dd");
  description.textContent = value;
  wrapper.append(term, description);
  details.append(wrapper);
}

async function verify() {
  if (!uuidPattern.test(id)) {
    panel.classList.add("is-invalid");
    mark.textContent = "!";
    title.textContent = "Link nije ispravan";
    status.textContent = "QR link nema važeći identifikator priznanja.";
    return;
  }
  try {
    const response = await fetch(SUPABASE_URL + "/rest/v1/rpc/get_public_finisher_card", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_PUBLISHABLE_KEY,
        "Authorization": "Bearer " + SUPABASE_PUBLISHABLE_KEY
      },
      body: JSON.stringify({ p_verification_id: id }),
      cache: "no-store"
    });
    if (!response.ok) throw new Error("Public verification request failed.");
    const record = await response.json();
    if (!record || record.valid !== true) {
      panel.classList.add("is-invalid");
      mark.textContent = "!";
      title.textContent = "Priznanje nije važeće";
      status.textContent = "Kartica nije pronađena, cilj nije odobren ili je odobrenje povučeno.";
      return;
    }
    panel.classList.add("is-valid");
    mark.textContent = "✓";
    title.textContent = "Važeća finisher kartica";
    status.textContent = "Organizator je potvrdio završetak cilja u okviru događaja.";
    addDetail("UČESNIK", String(record.display_name || "Učesnik"));
    addDetail("UČESNIČKI KOD", String(record.participant_code || "—"));
    addDetail("ODOBRENA DISTANCA", new Intl.NumberFormat("bs-BA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(record.approved_kilometres) || 0) + " km");
    addDetail("DOGAĐAJ", String(record.event_name || "Virtualna trka"));
    addDetail("LOKACIJA", String(record.city || "Tuzla") + ", " + String(record.country || "Bosna i Hercegovina"));
    if (record.achievement_approved_at) {
      const date = new Intl.DateTimeFormat("bs-BA", { dateStyle: "medium", timeZone: "Europe/Sarajevo" }).format(new Date(record.achievement_approved_at));
      addDetail("DATUM POTVRDE", date);
    }
    details.hidden = false;
  } catch (error) {
    panel.classList.add("is-invalid");
    mark.textContent = "!";
    title.textContent = "Provjera trenutno nije dostupna";
    status.textContent = "Došlo je do greške pri provjeri. Pokušaj ponovo kasnije.";
    console.error("Public finisher verification failed:", error);
  }
}
verify();
