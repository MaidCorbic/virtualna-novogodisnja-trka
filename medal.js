import { raceSupabase } from "./supabase-client.js";
const form = document.querySelector("#medal-form");
const statusNode = document.querySelector("#medal-status");
const result = document.querySelector("#medal-result");
const button = document.querySelector("#verify-button");
let medalData = null;
const presetCode = new URLSearchParams(location.search).get("code");
if (presetCode && form?.elements.namedItem("code")) form.elements.namedItem("code").value = presetCode.toUpperCase();

function makeQrDataUrl(value) {
  if (typeof window.QRCode !== "function" || !window.QRCode.CorrectLevel) return null;
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-10000px";
  container.style.top = "0";
  document.body.append(container);
  try {
    new window.QRCode(container, {
      text: value,
      width: 320,
      height: 320,
      correctLevel: window.QRCode.CorrectLevel.M
    });
    const canvas = container.querySelector("canvas");
    if (canvas) {
      const padded = document.createElement("canvas");
      padded.width = 384;
      padded.height = 384;
      const context = padded.getContext("2d");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, 384, 384);
      context.drawImage(canvas, 32, 32, 320, 320);
      return padded.toDataURL("image/png");
    }
    const image = container.querySelector("img");
    return image && image.src.startsWith("data:image/") ? image.src : null;
  } finally {
    container.remove();
  }
}

const escapeXml = (value) => String(value).replace(/[<>&'"]/g, (char) => ({
  "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;"
}[char]));

function buildCertificateSvg() {
  const name = escapeXml(medalData.name);
  const code = escapeXml(medalData.code);
  const km = escapeXml(new Intl.NumberFormat("bs-BA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(medalData.km));
  const qr = medalData.qrDataUrl
    ? '<image href="' + escapeXml(medalData.qrDataUrl) + '" x="1160" y="710" width="150" height="150" preserveAspectRatio="xMidYMid meet"/>'
    : "";
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="990" viewBox="0 0 1400 990"><defs><linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffdf6"/><stop offset="1" stop-color="#f1ead8"/></linearGradient><linearGradient id="gold" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#8c6428"/><stop offset=".5" stop-color="#d8b76d"/><stop offset="1" stop-color="#8c6428"/></linearGradient></defs><rect width="1400" height="990" fill="url(#paper)"/><rect x="28" y="28" width="1344" height="934" rx="18" fill="none" stroke="url(#gold)" stroke-width="12"/><rect x="50" y="50" width="1300" height="890" rx="12" fill="none" stroke="#b68b43" stroke-width="2"/><text x="700" y="155" fill="#183451" font-family="Arial" font-size="30" font-weight="bold" letter-spacing="10" text-anchor="middle">TUZLA · BOSNA I HERCEGOVINA</text><text x="700" y="230" fill="#a77b34" font-family="Arial" font-size="22" letter-spacing="8" text-anchor="middle">VIRTUALNA NOVOGODIŠNJA TRKA · 2026 / 2027</text><path d="M250 275 H1150" stroke="#d6c08f" stroke-width="2"/><text x="700" y="390" fill="#17324e" font-family="Georgia,serif" font-size="84" font-weight="bold" letter-spacing="8" text-anchor="middle">DIPLOMA</text><text x="700" y="455" fill="#65748a" font-family="Arial" font-size="26" letter-spacing="5" text-anchor="middle">DODJELJUJE SE</text><text x="700" y="565" fill="#17324e" font-family="Georgia,serif" font-size="58" font-weight="bold" text-anchor="middle">' + name + '</text><path d="M320 590 H1080" stroke="#b68b43" stroke-width="2"/><text x="700" y="665" fill="#3d5268" font-family="Arial" font-size="28" text-anchor="middle">za uspješno ostvaren i od administratora potvrđen cilj</text><text x="700" y="735" fill="#17324e" font-family="Arial" font-size="44" font-weight="bold" text-anchor="middle">' + km + ' KM</text><text x="700" y="785" fill="#65748a" font-family="Arial" font-size="19" letter-spacing="4" text-anchor="middle">ODOBRENE AKTIVNOSTI</text><text x="700" y="885" fill="#a77b34" font-family="Arial" font-size="20" letter-spacing="5" text-anchor="middle">UČESNIČKI KOD · ' + code + '</text>' + qr + '<text x="1235" y="885" fill="#a77b34" font-family="Arial" font-size="12" text-anchor="middle">QR PROVJERA</text></svg>';
}

function buildMedalSvg() {
  const name = escapeXml(medalData.name);
  const code = escapeXml(medalData.code);
  const km = escapeXml(new Intl.NumberFormat("bs-BA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(medalData.km));
  const qr = medalData.qrDataUrl
    ? '<image href="' + escapeXml(medalData.qrDataUrl) + '" x="970" y="620" width="160" height="160"/>'
    : "";
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><defs><radialGradient id="bg"><stop stop-color="#244b72"/><stop offset="1" stop-color="#0b1930"/></radialGradient><linearGradient id="gold"><stop stop-color="#fff0bd"/><stop offset="1" stop-color="#b88d4e"/></linearGradient></defs><rect width="1200" height="900" rx="48" fill="url(#bg)"/><rect x="24" y="24" width="1152" height="852" rx="36" fill="none" stroke="url(#gold)" stroke-width="12"/><text x="600" y="130" fill="#e8c477" font-family="Arial" font-size="28" font-weight="bold" letter-spacing="8" text-anchor="middle">TUZLA · 2026 / 2027</text><text x="600" y="270" fill="#e8c477" font-size="100" text-anchor="middle">✦</text><text x="600" y="365" fill="#c9d6e5" font-family="Arial" font-size="24" letter-spacing="8" text-anchor="middle">VIRTUALNA NOVOGODIŠNJA TRKA</text><text x="600" y="490" fill="#f4dfad" font-family="Arial" font-size="100" font-weight="bold" letter-spacing="12" text-anchor="middle">FINISHER</text><text x="600" y="575" fill="#fff" font-family="Arial" font-size="42" font-weight="bold" text-anchor="middle">' + name + '</text><text x="600" y="690" fill="#fff" font-family="Arial" font-size="64" font-weight="bold" text-anchor="middle">' + km + ' KM</text><text x="600" y="740" fill="#c9d6e5" font-family="Arial" font-size="20" letter-spacing="5" text-anchor="middle">ODOBRENI KILOMETRI</text><text x="600" y="815" fill="#e8c477" font-family="Arial" font-size="22" letter-spacing="6" text-anchor="middle">IZ TUZLE · ZA CIJELI SVIJET · ' + code + '</text>' + qr + '<text x="1050" y="805" fill="#e8c477" font-family="Arial" font-size="13" text-anchor="middle">QR PROVJERA</text></svg>';
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  result.hidden = true;
  statusNode.textContent = "Provjera podataka…";
  button.disabled = true;
  const data = new FormData(form);
  const code = String(data.get("code") || "").trim().toUpperCase();
  const token = String(data.get("token") || "").trim();

  try {
    const { data: response, error } = await raceSupabase.rpc("get_participant_status", {
      p_participant_code: code,
      p_access_token: token
    });
    if (error) throw error;
    const record = Array.isArray(response) ? response[0] : response;
    if (!record || record.registration_status !== "approved") throw new Error("Prijava još nije odobrena ili podaci nisu ispravni.");
    const km = Number(record.approved_kilometres || 0);
    if (km < 4) throw new Error("Za finisher karticu potrebno je najmanje 4 km odobrenih aktivnosti. Trenutno je evidentirano " + km.toFixed(2) + " km.");
    if (record.achievement_approved !== true || !record.verification_id) throw new Error("Uslov od 4 km je ispunjen, ali administrator još nije potvrdio završetak cilja.");

    const verifyUrl = new URL("./verify.html", location.href);
    verifyUrl.searchParams.set("id", record.verification_id);
    const qrDataUrl = makeQrDataUrl(verifyUrl.toString());

    medalData = {
      name: String(record.display_name || ("Učesnik " + code)),
      code,
      km,
      verifyUrl: verifyUrl.toString(),
      qrDataUrl
    };
    document.querySelector("#medal-name").textContent = medalData.name;
    document.querySelector("#medal-distance").textContent = new Intl.NumberFormat("bs-BA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(km);
    document.querySelector("#medal-code").textContent = code;
    const qrBlock = document.querySelector("#medal-qr-block");
    const qrImage = document.querySelector("#medal-qr");
    const verificationLink = document.querySelector("#medal-verification-link");
    if (qrDataUrl) {
      qrImage.src = qrDataUrl;
      verificationLink.href = verifyUrl.toString();
      qrBlock.hidden = false;
    } else {
      qrBlock.hidden = true;
    }
    result.hidden = false;
    statusNode.textContent = qrDataUrl
      ? "Cilj je odobren. Finisher kartica, diploma i QR provjera su spremni."
      : "Cilj je odobren. Kartica je spremna; QR servis trenutno nije dostupan. Koristi javni link: " + verifyUrl.toString();
  } catch (error) {
    statusNode.textContent = error?.message || "Provjera trenutno nije uspjela.";
  } finally {
    button.disabled = false;
  }
});

document.querySelector("#download-medal").addEventListener("click", () => {
  if (!medalData) return;
  const blob = new Blob([buildCertificateSvg()], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "diploma-" + medalData.code + ".svg";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.querySelector("#download-finisher-card").addEventListener("click", () => {
  if (!medalData) return;
  const blob = new Blob([buildMedalSvg()], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "finisher-kartica-" + medalData.code + ".svg";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.querySelector("#share-medal").addEventListener("click", async () => {
  if (!medalData) return;
  const blob = new Blob([buildMedalSvg()], { type: "image/svg+xml" });
  const file = new File([blob], "finisher-kartica-" + medalData.code + ".svg", { type: "image/svg+xml" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Moja finisher kartica", text: "Završio/la sam virtualnu novogodišnju trku u Tuzli!" });
    } else if (navigator.share) {
      await navigator.share({ title: "Virtualna novogodišnja trka u Tuzli", text: "Javna provjera moje finisher kartice: " + medalData.verifyUrl, url: medalData.verifyUrl });
    } else {
      await navigator.clipboard.writeText(medalData.verifyUrl);
      statusNode.textContent = "Link za javnu provjeru je kopiran. SVG karticu preuzmi putem dijeljenja.";
    }
  } catch (error) {
    if (error?.name !== "AbortError") statusNode.textContent = "Dijeljenje nije uspjelo. Preuzmi diplomu i podijeli link za provjeru.";
  }
});
