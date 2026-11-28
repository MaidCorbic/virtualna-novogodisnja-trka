import { raceSupabase } from "./supabase-client.js";

const form = document.querySelector("#reset-form");
const message = document.querySelector("#message");
const saveButton = document.querySelector("#save-button");
const adminLink = document.querySelector("#admin-link");

function showMessage(text, kind = "") {
  message.textContent = text;
  message.className = kind;
}

async function initializeRecovery() {
  const params = new URLSearchParams(window.location.search);
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const authError = params.get("error_description") || params.get("error");

  if (authError) {
    throw new Error("Link za promjenu lozinke nije važeći ili je istekao. Zatraži novi link za resetovanje.");
  }

  // Supports Supabase email templates that use {{ .TokenHash }} and {{ .SiteURL }}.
  if (tokenHash && type === "recovery") {
    const { error } = await raceSupabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: "recovery"
    });
    if (error) throw error;
  }

  // Also supports the standard Supabase recovery URL (PKCE code or access-token hash).
  const { data, error } = await raceSupabase.auth.getSession();
  if (error) throw error;
  if (!data.session) {
    throw new Error("Sesija za promjenu lozinke nije pronađena. Otvori najnoviji link iz e-maila ili zatraži novi.");
  }

  form.classList.remove("hidden");
  showMessage("Link je potvrđen. Sada možeš postaviti novu lozinku.");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = document.querySelector("#password").value;
  const confirmation = document.querySelector("#confirm-password").value;

  if (password.length < 8) {
    showMessage("Lozinka mora imati najmanje 8 znakova.", "error");
    return;
  }
  if (password !== confirmation) {
    showMessage("Unesene lozinke se ne podudaraju.", "error");
    return;
  }

  saveButton.disabled = true;
  saveButton.textContent = "Spremanje…";
  showMessage("Spremanje nove lozinke…");

  const { error } = await raceSupabase.auth.updateUser({ password });
  if (error) {
    showMessage("Lozinka nije promijenjena: " + error.message, "error");
    saveButton.disabled = false;
    saveButton.textContent = "Pokušaj ponovo";
    return;
  }

  form.classList.add("hidden");
  showMessage("Nova lozinka je uspješno sačuvana. Sada se možeš prijaviti u administraciju.", "success");
  adminLink.classList.remove("hidden");
});

initializeRecovery().catch((error) => {
  showMessage(error.message || "Link nije moguće potvrditi. Zatraži novi link za resetovanje.", "error");
});
