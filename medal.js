import { raceSupabase } from "./supabase-client.js";
const form = document.querySelector("#medal-form");
const statusNode = document.querySelector("#medal-status");
const result = document.querySelector("#medal-result");
const button = document.querySelector("#verify-button");
const tokenInput = form?.elements.namedItem("token");
const tokenVisibilityToggle = document.querySelector("#toggle-token-visibility");
const verificationShortcut = document.querySelector("#medal-verification-shortcut");
let medalData = null;

function setStatus(message, state = "info") {
  if (!statusNode) return;
  statusNode.textContent = message || "";
  statusNode.dataset.state = message ? state : "";
}

if (tokenVisibilityToggle && tokenInput) {
  tokenVisibilityToggle.addEventListener("click", () => {
    const reveal = tokenInput.type === "password";
    tokenInput.type = reveal ? "text" : "password";
    tokenVisibilityToggle.textContent = reveal ? "Sakrij" : "Prikaži";
    tokenVisibilityToggle.setAttribute("aria-pressed", String(reveal));
    tokenVisibilityToggle.setAttribute("aria-label", reveal ? "Sakrij pristupni token" : "Prikaži pristupni token");
  });
}
try {
  const savedSession = JSON.parse(sessionStorage.getItem("vnt27-participant-session") || "null");
  if (savedSession && typeof savedSession.code === "string" && typeof savedSession.token === "string") {
    const codeField = form?.elements.namedItem("code");
    const accessField = form?.elements.namedItem("token");
    if (codeField && !codeField.value) codeField.value = savedSession.code.toUpperCase();
    if (accessField && !accessField.value) accessField.value = savedSession.token;
  }
} catch {}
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
  } catch (error) {
    console.warn("QR code could not be generated; the public verification link remains available.", error);
    return null;
  } finally {
    container.remove();
  }
}

const escapeXml = (value) => String(value).replace(/[<>&'"]/g, (char) => ({
  "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;"
}[char]));

function normalizeCertificateName(value) {
  return String(value || "")
    .trim()
    .replace(/\\s+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((part) => part.length > 1
      ? part.charAt(0).toLocaleUpperCase("bs-BA") + part.slice(1)
      : part.toLocaleUpperCase("bs-BA"))
    .join(" ");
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
  medalData = null;
  if (verificationShortcut) verificationShortcut.hidden = true;
  setStatus("Provjera podataka…", "info");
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
    const profileResponse = await raceSupabase.rpc("get_participant_profile", {
      p_participant_code: code,
      p_access_token: token
    });
    if (profileResponse.error) throw profileResponse.error;
    const profile = profileResponse.data || {};
    const fullName = String(profile.full_name || record.display_name || ("Učesnik " + code)).trim();

    const verifyUrl = record.verification_id
      ? new URL("./verify.html?id=" + encodeURIComponent(record.verification_id), location.href).toString()
      : "";
    const qrDataUrl = verifyUrl ? makeQrDataUrl(verifyUrl) : null;

    medalData = {
      name: fullName,
      code,
      km,
      verifyUrl,
      qrDataUrl
    };
    document.querySelector("#medal-name").textContent = medalData.name;
    document.querySelector("#medal-distance").textContent = new Intl.NumberFormat("bs-BA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(km);
    document.querySelector("#medal-code").textContent = code;
    const qrBlock = document.querySelector("#medal-qr-block");
    const qrImage = document.querySelector("#medal-qr");
    const verificationLink = document.querySelector("#medal-verification-link");
    if (verificationLink && verifyUrl) verificationLink.href = verifyUrl;
    if (verificationShortcut) verificationShortcut.hidden = !verifyUrl;
    if (qrDataUrl) {
      qrImage.src = qrDataUrl;
      qrBlock.hidden = false;
    } else {
      qrBlock.hidden = true;
    }
    result.hidden = false;
    setStatus(qrDataUrl
      ? "Cilj je ostvaren. Personalizovana diploma i finisher kartica su spremni."
      : "Cilj je ostvaren. Diploma i finisher kartica su spremni.", "success");
  } catch (error) {
    setStatus(error?.message || "Provjera trenutno nije uspjela.", "error");
  } finally {
    button.disabled = false;
  }
});

document.querySelector("#download-medal").addEventListener("click", async () => {
  if (!medalData) return;
  const button = document.querySelector("#download-medal");
  button.disabled = true;
  try {
    const image = new Image();
    image.src = new URL("./assets/diploma.png?v=20261215-01", location.href).href;
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("Predložak diplome trenutno nije dostupan."));
    });
    const canvas = document.createElement("canvas");
    canvas.width = 1536;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Nije moguće pripremiti diplomu za preuzimanje.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    // Clear only the name placeholder area with pixels sampled from the
    // surrounding certificate background, rather than painting a white box.
    const patch = ctx.getImageData(338, 650, 860, 116);
    const pixels = patch.data;
    const sample = (x, y) => {
      const offset = (y * 860 + x) * 4;
      return [pixels[offset], pixels[offset + 1], pixels[offset + 2]];
    };
    // Interpolate the top and bottom edges so the certificate texture and
    // background remain visually continuous through the name field.
    for (let y = 0; y < 116; y++) {
      const t = y / 115;
      for (let x = 0; x < 860; x++) {
        const left = sample(x, 0);
        const right = sample(x, 115);
        const offset = (y * 860 + x) * 4;
        pixels[offset] = Math.round(left[0] * (1 - t) + right[0] * t);
        pixels[offset + 1] = Math.round(left[1] * (1 - t) + right[1] * t);
        pixels[offset + 2] = Math.round(left[2] * (1 - t) + right[2] * t);
        pixels[offset + 3] = 255;
      }
    }
    ctx.putImageData(patch, 338, 650);
    const name = normalizeCertificateName(medalData.name);
    const maxWidth = 800;
    const words = name.split(/\s+/);
    let lines = [name];
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let fontSize = 62;
    const setFont = (size) => { ctx.font = "700 " + size + 'px Georgia, "Times New Roman", serif'; };
    setFont(fontSize);
    if (ctx.measureText(name).width > maxWidth && words.length > 1) {
      lines = [];
      let line = "";
      for (const word of words) {
        const candidate = line ? line + " " + word : word;
        if (line && ctx.measureText(candidate).width > maxWidth) {
          lines.push(line);
          line = word;
        } else line = candidate;
      }
      if (line) lines.push(line);
    }
    while (fontSize > 25 && Math.max(...lines.map(line => (setFont(fontSize), ctx.measureText(line).width))) > maxWidth) {
      fontSize -= 1;
    }
    if (lines.length > 2) {
      lines = [lines.slice(0, lines.length - 1).join(" "), lines[lines.length - 1]];
      while (fontSize > 22 && Math.max(...lines.map(line => (setFont(fontSize), ctx.measureText(line).width))) > maxWidth) fontSize -= 1;
    }
    ctx.fillStyle = "rgba(255,255,255,.94)";
    ctx.fillRect(338, 650, 860, 116);
    setFont(fontSize);
    ctx.fillStyle = "#102b55";
    const lineHeight = Math.min(62, fontSize * 1.15);
    const startY = 708 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, index) => ctx.fillText(line, 768, startY + index * lineHeight, maxWidth));
    const blob = await new Promise((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Diplomu nije moguće izvesti.")), "image/png"));
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "diploma-" + medalData.code + ".png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    setStatus("Personalizovana diploma je preuzeta u PNG formatu.", "success");
  } catch (error) {
    setStatus(error?.message || "Preuzimanje diplome nije uspjelo.", "error");
  } finally {
    button.disabled = false;
  }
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
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(medalData.verifyUrl);
        setStatus("Link za javnu provjeru je kopiran.", "success");
      } else {
        setStatus("Dijeljenje nije podržano u ovom pregledniku. Kopiraj link za javnu provjeru ispod diplome.", "info");
      }
    }
  } catch (error) {
    if (error?.name !== "AbortError") setStatus("Dijeljenje nije uspjelo. Preuzmi karticu i podijeli link za javnu provjeru.", "error");
  }
});
