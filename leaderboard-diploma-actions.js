import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

const table = document.querySelector("#poredak .leaderboard-table");
const body = table?.querySelector("tbody");
const templateUrl = new URL("./assets/diploma.png?v=20261215-01", location.href).href;
const cache = new Map();

function kmValue(text) {
  const match = String(text || "").replace(",", ".").match(/[0-9]+(?:\.[0-9]+)?/);
  return match ? Number(match[0]) : 0;
}
function participantName(row) {
  const cell = row.cells?.[1];
  if (!cell) return "";
  const nameNode = cell.querySelector("[data-participant-name],.participant-name,strong,a") || cell;
  return (nameNode.textContent || "").replace(/\s+/g, " ").trim();
}
function certificateButton() {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "leaderboard-row-diploma";
  button.title = "Preuzmi diplomu";
  button.setAttribute("aria-label", "Preuzmi personalizovanu diplomu");
  button.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M8 3.5h11l6 6V28H8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M19 3.8v6h6M12 15h9M12 19h9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="21.5" cy="23" r="4.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m19.7 26.5-.8 3 2.6-1.2 2.6 1.2-.8-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  return button;
}
async function downloadDiploma(name, button) {
  button.disabled = true;
  try {
    let image = cache.get("template");
    if (!image) {
      image = new Image();
      image.src = templateUrl;
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error("Predložak diplome nije dostupan."));
      });
      cache.set("template", image);
    }
    const canvas = document.createElement("canvas");
    canvas.width = 1536;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const cleanName = String(name || "").replace(/\s+/g, " ").trim();
    if (!cleanName) throw new Error("Ime učesnika nije dostupno.");
    const maxWidth = 860;
    const words = cleanName.split(" ");
    let lines = [cleanName];
    let size = 62;
    const setFont = () => { ctx.font = '700 ' + size + 'px Georgia, "Times New Roman", serif'; };
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    setFont();
    if (ctx.measureText(cleanName).width > maxWidth && words.length > 1) {
      lines = [];
      let line = "";
      for (const word of words) {
        const next = line ? line + " " + word : word;
        if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = word; }
        else line = next;
      }
      if (line) lines.push(line);
    }
    while (size > 24) {
      setFont();
      if (Math.max(...lines.map(line => ctx.measureText(line).width)) <= maxWidth) break;
      size--;
    }
    if (lines.length > 2) lines = [lines.slice(0, -1).join(" "), lines.at(-1)];
    setFont();
    ctx.fillStyle = "rgba(255,255,255,.94)";
    ctx.fillRect(338, 650, 860, 116);
    ctx.fillStyle = "#102b55";
    const lineHeight = Math.min(68, size * 1.12);
    const firstY = 708 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, index) => ctx.fillText(line, 768, firstY + index * lineHeight, maxWidth));
    const blob = await new Promise((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Diplomu nije moguće izvesti.")), "image/png"));
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "diploma-" + cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".png";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  } catch (error) {
    console.error("Preuzimanje diplome nije uspjelo.", error);
    button.title = error.message || "Preuzimanje nije uspjelo";
  } finally {
    button.disabled = false;
  }
}
function enhanceRows() {
  if (!body) return;
  body.querySelectorAll("tr").forEach(row => {
    if (row.cells.length < 4 || row.querySelector(".leaderboard-row-diploma")) return;
    const km = kmValue(row.cells[3]?.textContent);
    if (km < 4) return;
    const button = certificateButton();
    button.addEventListener("click", () => downloadDiploma(participantName(row), button));
    const ticket = [...row.querySelectorAll("a,button")].find(el => /ulaznic|ticket/i.test((el.textContent || "") + " " + (el.getAttribute("aria-label") || "")));
    if (ticket?.parentElement) ticket.insertAdjacentElement("afterend", button);
    else {
      const actionCell = row.cells[row.cells.length - 1];
      actionCell.append(button);
    }
  });
}
if (body) {
  enhanceRows();
  new MutationObserver(enhanceRows).observe(body, { childList: true, subtree: true });
}
