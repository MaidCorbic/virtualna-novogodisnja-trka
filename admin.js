import { raceSupabase } from "./supabase-client.js";

const $ = (selector) => document.querySelector(selector);

const adminThemeButton = $("#admin-theme-toggle");
function setAdminTheme(theme) {
  const dark = theme === "dark";
  document.documentElement.dataset.adminTheme = dark ? "dark" : "light";
  if (adminThemeButton) {
    adminThemeButton.textContent = dark ? "Uključi svijetlu temu" : "Uključi tamnu temu";
    adminThemeButton.setAttribute("aria-pressed", String(dark));
    adminThemeButton.setAttribute("aria-label", dark ? "Uključi svijetlu temu" : "Uključi tamnu temu");
  }
  try { localStorage.setItem("race-admin-theme", dark ? "dark" : "light"); } catch {}
}
let savedAdminTheme = "light";
try { savedAdminTheme = localStorage.getItem("race-admin-theme") === "dark" ? "dark" : "light"; } catch {}
setAdminTheme(savedAdminTheme);
adminThemeButton?.addEventListener("click", () => {
  setAdminTheme(document.documentElement.dataset.adminTheme === "dark" ? "light" : "dark");
});


const loginPanel = $("#login-panel");
const dashboard = $("#dashboard");
const loginForm = $("#login-form");
const recoveryPanel = $("#password-recovery-panel");
const recoveryForm = $("#password-recovery-form");
const loginMessage = $("#login-message");
const dashboardMessage = $("#dashboard-message");
const participantsBody = $("#participants-body");
const activitiesBody = $("#activities-body");

let currentUser = null;
let participants = [];
let activities = [];
let contactMessages = [];

const labels = {
  pending: "Na čekanju",
  approved: "Odobreno",
  rejected: "Odbijeno"
};
const activityLabels = {
  running: "Trčanje",
  walking: "Hodanje",
  hiking: "Planinarenje",
  cycling: "Biciklizam",
  swimming: "Plivanje",
  ferata: "Ferata",
  other: "Druga aktivnost"
};

function setMessage(node, message = "", kind = "") {
  node.textContent = message;
  node.className = "status-message" + (kind ? " " + kind : "");
}

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined && value !== null) node.textContent = String(value);
  return node;
}

function cell(content, className = "") {
  const td = element("td", className);
  if (content instanceof Node) td.append(content);
  else td.textContent = content ?? "—";
  return td;
}

function statusPill(status) {
  return element("span", "status-pill status-" + status, labels[status] || status);
}

function setResponsiveCellLabels(row, labels) {
  [...row.cells].forEach((td, index) => {
    if (labels[index]) td.dataset.label = labels[index];
  });
}


const ADMIN_PAGE_SIZE = 25;
let participantPage = 0, activityPage = 0, contactPage = 0;
let auditLogs = [], auditAvailable = true, checklistItems = [], checklistAvailable = true;

async function fetchAllRows(queryFactory, pageSize = 500) {
  const rows = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await queryFactory().range(offset, offset + pageSize - 1);
    if (error) return { data: null, error };
    const page = data || [];
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return { data: rows, error: null };
}

function renderPagination(container, total, page, pageSize, onPageChange) {
  if (!container) return;
  container.replaceChildren();
  if (!total) return;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const info = element("span", "pagination-info", "Prikaz " + (page * pageSize + 1) + "–" + Math.min(total, (page + 1) * pageSize) + " od " + total);
  const controls = element("div", "pagination-controls");
  const previous = element("button", "button button-quiet pagination-button", "Prethodna");
  previous.type = "button"; previous.disabled = page <= 0;
  previous.addEventListener("click", () => onPageChange(Math.max(0, page - 1)));
  const next = element("button", "button button-quiet pagination-button", "Sljedeća");
  next.type = "button"; next.disabled = page >= pages - 1;
  next.addEventListener("click", () => onPageChange(Math.min(pages - 1, page + 1)));
  controls.append(previous, element("span", "pagination-page", "Stranica " + (page + 1) + " / " + pages), next);
  container.append(info, controls);
}

function downloadCsv(filename, rows) {
  const quote = value => {
    let safe = String(value ?? "");
    if (/^[\\s\\u0000-\\u001f]*[=+@-]/.test(safe)) safe = "'" + safe;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const csv = "\\uFEFF" + rows.map(row => row.map(quote).join(";")).join("\\r\\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = filename;
  document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function writeAuditLog(action, entityType, entityId, summary, metadata = {}) {
  if (!auditAvailable || !currentUser) return;
  const { error } = await raceSupabase.rpc("admin_write_audit_log", {
    p_action: action, p_entity_type: entityType,
    p_entity_id: entityId ? String(entityId) : null,
    p_summary: summary, p_metadata: metadata
  });
  if (error) {
    auditAvailable = false;
    const status = $("#audit-status");
    if (status) status.textContent = "Evidencija nije dostupna. Provjeri migraciju admin_control_centre.";
    return;
  }
  await loadAuditLog();
}

async function loadAuditLog() {
  const status = $("#audit-status");
  if (!auditAvailable) { if (status) status.textContent = "Evidencija nije aktivna. Potrebna je migracija admin_control_centre."; return; }
  const { data, error } = await raceSupabase.from("admin_audit_logs")
    .select("id,actor_email,action,entity_type,entity_id,summary,metadata,created_at")
    .order("created_at", { ascending: false }).limit(100);
  if (error) {
    auditAvailable = false;
    if (status) status.textContent = "Historija nije dostupna. Provjeri migraciju admin_control_centre.";
    renderAuditLogs(); return;
  }
  auditLogs = data || [];
  if (status) status.textContent = "Prikaz posljednjih " + auditLogs.length + " radnji. Evidencija se čuva u bazi.";
  renderAuditLogs();
}

function renderAuditLogs() {
  const body = $("#admin-audit-body");
  if (!body) return;
  const query = ($("#audit-search")?.value || "").trim().toLocaleLowerCase("bs");
  const filter = $("#audit-action-filter")?.value || "all";
  const rows = auditLogs.filter(item => {
    const haystack = [item.actor_email,item.action,item.entity_type,item.summary].filter(Boolean).join(" ").toLocaleLowerCase("bs");
    return (filter === "all" || item.entity_type === filter) && haystack.includes(query);
  });
  body.replaceChildren();
  if (!rows.length) {
    const tr = document.createElement("tr"), td = cell(auditAvailable ? "Još nema evidentiranih radnji ili nema rezultata pretrage." : "Historija će biti dostupna nakon aktiviranja migracije.", "empty-cell");
    td.colSpan = 4; tr.append(td); body.append(tr); return;
  }
  for (const item of rows) {
    const tr = document.createElement("tr");
    const area = ({participant:"Učesnik",activity:"Aktivnost",message:"Poruka",checklist:"Kontrolna lista"})[item.entity_type] || item.entity_type;
    tr.append(cell(formatDate(item.created_at,true)),cell(item.actor_email || "Administrator"),cell(area),cell(item.summary));
    setResponsiveCellLabels(tr,["Datum i vrijeme","Administrator","Oblast","Opis radnje"]); body.append(tr);
  }
}

async function loadChecklist() {
  const list = $("#admin-checklist-list");
  if (!list || !checklistAvailable) return;
  const { data, error } = await raceSupabase.from("admin_event_checklist")
    .select("task_key,label,completed,updated_at,updated_by").order("task_key");
  if (error) {
    checklistAvailable = false;
    $("#checklist-progress").textContent = "Migracija potrebna";
    list.replaceChildren(element("p","empty-state","Kontrolna lista nije dostupna. Primijeni migraciju admin_control_centre u Supabase bazi."));
    return;
  }
  checklistItems = data || [];
  renderChecklist();
}

function renderChecklist() {
  const list = $("#admin-checklist-list");
  if (!list) return;
  list.replaceChildren();
  const completed = checklistItems.filter(item => item.completed).length;
  $("#checklist-progress").textContent = completed + " / " + checklistItems.length + " završeno";
  if (!checklistItems.length) { list.append(element("p","empty-state","Kontrolna lista još nema stavki.")); return; }
  for (const item of checklistItems) {
    const label = element("label","checklist-item" + (item.completed ? " is-complete" : ""));
    const checkbox = element("input","checklist-checkbox");
    checkbox.type = "checkbox"; checkbox.checked = Boolean(item.completed);
    const copy = document.createElement("span");
    copy.append(element("strong","",item.label),element("small","",item.updated_at ? "Ažurirano: " + formatDate(item.updated_at,true) : "Nije označeno"));
    label.append(checkbox,copy);
    checkbox.addEventListener("change",async () => {
      checkbox.disabled = true;
      const { error } = await raceSupabase.from("admin_event_checklist").update({
        completed: checkbox.checked, updated_by: currentUser.id, updated_at: new Date().toISOString()
      }).eq("task_key",item.task_key);
      if (error) {
        checkbox.checked = Boolean(item.completed); checkbox.disabled = false;
        setMessage($("#checklist-message"),"Promjena nije sačuvana: " + error.message,"error"); return;
      }
      item.completed = checkbox.checked; item.updated_at = new Date().toISOString(); item.updated_by = currentUser.id;
      renderChecklist();
      setMessage($("#checklist-message"),"Kontrolna lista je ažurirana.","success");
      await writeAuditLog("checklist_update","checklist",item.task_key,(item.completed ? "Završeno: " : "Ponovo otvoreno: ") + item.label,{task_key:item.task_key,completed:item.completed});
    });
    list.append(label);
  }
}

function renderAnalytics() {
  const registrationHost = $("#analytics-registration-chart"), activityHost = $("#analytics-activity-chart");
  if (!registrationHost || !activityHost) return;
  registrationHost.replaceChildren(); activityHost.replaceChildren();
  const today = new Date(), days = [];
  for (let offset=13; offset>=0; offset--) {
    const day = new Date(today); day.setDate(day.getDate()-offset);
    days.push({key:dateKeyInTuzla(day.toISOString()),label:new Intl.DateTimeFormat("bs-BA",{day:"2-digit",month:"2-digit",timeZone:"Europe/Sarajevo"}).format(day),count:0});
  }
  const dayMap = new Map(days.map(day=>[day.key,day]));
  for (const person of participants) { const day=dayMap.get(dateKeyInTuzla(person.created_at)); if(day)day.count++; }
  const maxCount = Math.max(1,...days.map(day=>day.count));
  for (const day of days) {
    const bar=element("div","chart-bar"); bar.title=day.label+": "+day.count+" prijava";
    bar.append(element("span","chart-value",String(day.count)));
    const track=element("div","chart-track"), fill=element("i","chart-fill");
    fill.style.height=Math.max(day.count?5:2,day.count/maxCount*100)+"%"; track.append(fill);
    bar.append(track,element("small","",day.label)); registrationHost.append(bar);
  }
  const approved=participants.filter(item=>item.registration_status==="approved"), ids=new Set(approved.map(item=>item.id));
  const byType=new Map();
  for(const activity of activities.filter(item=>item.review_status==="approved"&&ids.has(item.participant_id))) byType.set(activity.activity_type,(byType.get(activity.activity_type)||0)+Number(activity.distance_km||0));
  const typeRows=[...byType.entries()].sort((a,b)=>b[1]-a[1]), maxKm=Math.max(1,...typeRows.map(row=>row[1]));
  if(!typeRows.length)activityHost.append(element("p","empty-state","Još nema odobrenih aktivnosti."));
  for(const [type,km] of typeRows){
    const row=element("div","chart-horizontal-row"); row.append(element("span","chart-horizontal-label",activityLabels[type]||type));
    const track=element("div","chart-horizontal-track"),fill=element("i","chart-horizontal-fill");
    fill.style.width=Math.max(2,km/maxKm*100)+"%";track.append(fill);
    row.append(track,element("strong","chart-horizontal-value",new Intl.NumberFormat("bs-BA",{maximumFractionDigits:1}).format(km)+" km"));activityHost.append(row);
  }
  const km=activities.filter(item=>item.review_status==="approved"&&ids.has(item.participant_id)).reduce((sum,item)=>sum+Number(item.distance_km||0),0);
  const totals=new Map(); for(const item of activities)if(item.review_status==="approved"&&ids.has(item.participant_id))totals.set(item.participant_id,(totals.get(item.participant_id)||0)+Number(item.distance_km||0));
  const finishers=[...totals.values()].filter(value=>value>=4).length;
  $("#analytics-summary").textContent=participants.length+" prijava · "+approved.length+" odobrenih učesnika · "+
    new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(km)+" odobrenih km · "+finishers+" učesnika s ostvarenim minimumom.";
}

function openParticipantDetails(participant) {
  const dialog=$("#participant-detail-dialog"),content=$("#participant-detail-content");
  if(!dialog||!content)return;
  content.replaceChildren();$("#participant-detail-title").textContent=participant.full_name||"Detalji učesnika";
  const items=activities.filter(item=>item.participant_id===participant.id).sort((a,b)=>String(b.activity_date).localeCompare(String(a.activity_date)));
  const km=items.filter(item=>item.review_status==="approved").reduce((sum,item)=>sum+Number(item.distance_km||0),0);
  const profile=element("div","participant-profile-grid");
  const fields=[["Učesnički kod",participant.participant_code],["E-mail",participant.email],["Status prijave",labels[participant.registration_status]||participant.registration_status],
    ["Lokacija",[participant.city,participant.country].filter(Boolean).join(", ")||"Nije navedena"],["Dob",participant.age?participant.age+" godina":"Nije navedena"],
    ["Spol",genderLabels[participant.gender]||"Nije navedeno"],["Sportski klub",participant.club_name||"Nije naveden"],
    ["Prijavljen",formatDate(participant.created_at,true)],["Odobrena distanca",new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(km)+" / 4 km"],
    ["Diploma",participant.achievement_approved?"Odobrena":km>=4?"Čeka odobrenje":"Nije ostvarena"]];
  for(const [name,value] of fields){const card=element("div","participant-profile-field");card.append(element("small","",name),element("strong","",value));profile.append(card);}
  content.append(profile,element("h3","participant-history-title","Historija aktivnosti ("+items.length+")"));
  const history=element("div","participant-history");
  if(!items.length)history.append(element("p","empty-state","Učesnik još nije prijavio aktivnosti."));
  for(const activity of items){
    const card=element("article","participant-history-item"),details=element("div","");
    details.append(element("strong","",(activityLabels[activity.activity_type]||activity.activity_type)+" · "+activity.distance_km+" km"),
      element("small","",formatDate(activity.activity_date)+" · "+(labels[activity.review_status]||activity.review_status)));
    if(activity.review_note)details.append(element("p","","Napomena organizatora: "+activity.review_note));
    card.append(details);
    if(activity.proof_object_path){const slot=element("div","proof-slot");const btn=actionButton("Otvori dokaz","secondary",()=>createStorageLink(activity.proof_object_path,slot,btn,"Otvori dokaz (5 min)"));slot.append(btn);card.append(slot);}
    history.append(card);
  }
  content.append(history);
  if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
}

function formatDate(value, withTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("bs-BA", withTime
    ? { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Sarajevo" }
    : { dateStyle: "medium", timeZone: "Europe/Sarajevo" }
  ).format(date);
}


let notificationRows=[],emailOutboxRows=[],adminSecurityRows=[],inactivityTimer=null;
const ADMIN_IDLE_LIMIT_MS=30*60*1000;
async function recordSecurityEvent(eventType,details={}){if(!currentUser)return;try{await raceSupabase.from("admin_security_events").insert({actor_id:currentUser.id,actor_email:currentUser.email||null,event_type:eventType,details});}catch{}}
async function loadAdminNotifications(){
 const host=$("#admin-notification-list");if(!host)return;
 const {data,error}=await raceSupabase.from("admin_notifications").select("id,event_type,title,message,entity_type,entity_id,read_at,created_at").order("created_at",{ascending:false}).limit(60);
 if(error){host.replaceChildren(element("p","empty-state","Centar obavijesti nije dostupan. Provjeri migraciju."));$("#notification-count").textContent="Nedostupno";return;}
 notificationRows=data||[];const unread=notificationRows.filter(x=>!x.read_at).length;$("#notification-count").textContent=unread+" nepročitanih · "+notificationRows.length+" ukupno";host.replaceChildren();
 if(!notificationRows.length){host.append(element("p","empty-state","Trenutno nema novih obavijesti."));return;}
 for(const item of notificationRows){const row=element("article","notification-item"+(item.read_at?" is-read":"")),copy=element("div","notification-copy"),controls=element("div","notification-actions");
 copy.append(element("strong","",item.title),element("p","",item.message),element("small","",formatDate(item.created_at,true)));
 if(!item.read_at){const mark=actionButton("Označi pročitano","secondary",async()=>{mark.disabled=true;const {error:e}=await raceSupabase.from("admin_notifications").update({read_at:new Date().toISOString()}).eq("id",item.id);if(e){setMessage(dashboardMessage,"Obavijest nije ažurirana: "+e.message,"error");mark.disabled=false;return;}await loadAdminNotifications();});controls.append(mark);}else controls.append(element("span","notification-read-label","Pročitano"));
 const jump=actionButton("Otvori","",()=>{const target=item.entity_type==="participant"?"#admin-participants":item.entity_type==="activity"?"#admin-activities":"#admin-messages";document.querySelector(target)?.scrollIntoView({behavior:"smooth",block:"start"});});controls.append(jump);row.append(copy,controls);host.append(row);}
}
async function loadEmailOutbox(){
 const body=$("#email-outbox-body"),summary=$("#email-outbox-summary");if(!body||!summary)return;
 const {data,error}=await raceSupabase.from("email_outbox").select("id,template_key,recipient_email,recipient_name,status,attempts,last_error,created_at,sent_at").order("created_at",{ascending:false}).limit(60);
 if(error){summary.textContent="Red e-mailova nije dostupan. Provjeri migraciju.";body.replaceChildren();return;}
 emailOutboxRows=data||[];const count=s=>emailOutboxRows.filter(x=>x.status===s).length;summary.textContent=count("queued")+" na čekanju · "+count("sent")+" poslano · "+count("failed")+" neuspješno";body.replaceChildren();
 const names={registration_received:"Potvrda prijave",activity_received:"Potvrda aktivnosti",registration_approved:"Prijava odobrena",registration_rejected:"Prijava odbijena",activity_approved:"Aktivnost odobrena",activity_rejected:"Aktivnost odbijena"};
 if(!emailOutboxRows.length){const tr=document.createElement("tr"),td=cell("Red je prazan.","empty-cell");td.colSpan=4;tr.append(td);body.append(tr);return;}
 for(const x of emailOutboxRows){const tr=document.createElement("tr"),person=element("div","");person.append(element("strong","",x.recipient_name||"Učesnik"),element("small","secondary-cell",x.recipient_email));const status=element("div","");status.append(element("span","status-pill status-"+(x.status==="sent"?"approved":x.status==="failed"?"rejected":"pending"),x.status));if(x.last_error)status.append(element("small","secondary-cell",x.last_error));const action=element("div","row-actions");if(x.status==="failed"){action.append(actionButton("Pokušaj ponovo","secondary",async()=>{const {error:retryError}=await raceSupabase.from("email_outbox").update({status:"queued",last_error:null,updated_at:new Date().toISOString()}).eq("id",x.id).eq("status","failed");if(retryError){setMessage(dashboardMessage,"E-mail nije vraćen u red: "+retryError.message,"error");return;}await loadEmailOutbox();}));}
 tr.append(cell(person),cell(names[x.template_key]||x.template_key),cell(status),cell(x.attempts+" pokušaja · "+formatDate(x.sent_at||x.created_at,true)),cell(action));setResponsiveCellLabels(tr,["Primalac","Predložak","Status dostave","Pokušaji / vrijeme","Radnja"]);body.append(tr);}
}
async function loadSystemHealth(){
 const host=$("#admin-health-grid");if(!host)return;host.replaceChildren(element("p","empty-state","Provjera dostupnosti…"));
 const checks=[["Učesnici","participants"],["Aktivnosti","activity_submissions"],["Kontakt inbox","contact_messages"],["Obavijesti","admin_notifications"],["E-mail red","email_outbox"],["Sigurnosni dnevnik","admin_security_events"]];
 const results=await Promise.all(checks.map(async([label,table])=>{const {count,error}=await raceSupabase.from(table).select("id",{count:"exact",head:true});return{label,ok:!error,count,error:error?.message};}));
 let mfaText="MFA status nije dostupan";try{const m=await raceSupabase.auth.mfa.getAuthenticatorAssuranceLevel(),current=m.data?.currentLevel||"aal1",next=m.data?.nextLevel||current;mfaText=current==="aal2"?"MFA aktivan (AAL2)":next==="aal2"?"MFA je upisan; sesija još nije AAL2":"MFA nije aktiviran";$("#admin-mfa-status").textContent=mfaText;await recordSecurityEvent("mfa_status",{current_level:current,next_level:next});}catch{$("#admin-mfa-status").textContent=mfaText;}
 for(const x of results){const card=element("article","health-item");card.append(element("span","health-indicator "+(x.ok?"is-ok":"is-error"),x.ok?"DOSTUPNO":"GREŠKA"),element("strong","",x.label),element("small","",x.ok?"Veza uspješna · "+(x.count??"—")+" zapisa":x.error||"Provjera nije uspjela"));host.append(card);}
 const card=element("article","health-item");card.append(element("span","health-indicator "+(mfaText.includes("aktivan")?"is-ok":"is-warning"),"SIGURNOST"),element("strong","","MFA / sesija"),element("small","",mfaText));host.append(card);
 $("#system-health-note").textContent="Provjereno: "+formatDate(new Date().toISOString(),true)+". Provjere ne zamjenjuju Supabase Security Advisor niti potvrdu tajni i rasporeda u Dashboardu.";
}
let pendingMfaFactorId=null;
async function beginMfaEnrollment(){
 const button=$("#mfa-enroll-button"),panel=$("#mfa-enroll-panel");button.disabled=true;setMessage($("#mfa-message"),"Priprema MFA QR koda…");
 try{const {data,error}=await raceSupabase.auth.mfa.enroll({factorType:"totp"});if(error)throw error;pendingMfaFactorId=data.id;$("#mfa-qr-code").src=data.totp.qr_code;$("#mfa-secret").textContent="Rezervni TOTP ključ: "+data.totp.secret+" · Sačuvaj ga na sigurnom mjestu.";panel.hidden=false;setMessage($("#mfa-message"),"Skeniraj QR kod aplikacijom za autentifikaciju, zatim unesi šestocifreni kod.");}
 catch(error){setMessage($("#mfa-message"),"MFA nije moguće postaviti: "+(error.message||"greška"),"error");}finally{button.disabled=false;}
}
async function verifyMfaEnrollment(){
 const code=$("#mfa-verify-code").value.trim();if(!pendingMfaFactorId||!/^\\d{6}$/.test(code)){setMessage($("#mfa-message"),"Unesi važeći šestocifreni kod.","error");return;}
 const button=$("#mfa-verify-button");button.disabled=true;try{const {error}=await raceSupabase.auth.mfa.challengeAndVerify({factorId:pendingMfaFactorId,code});if(error)throw error;pendingMfaFactorId=null;$("#mfa-enroll-panel").hidden=true;setMessage($("#mfa-message"),"MFA je uspješno aktiviran za ovaj administratorski račun.","success");await loadSystemHealth();await loadAdminSecurityEvents();await recordSecurityEvent("reauthentication",{method:"totp_mfa_enrollment"});}
 catch(error){setMessage($("#mfa-message"),"Kod nije potvrđen: "+(error.message||"pokušaj ponovo"),"error");}finally{button.disabled=false;}
}
$("#mfa-enroll-button")?.addEventListener("click",beginMfaEnrollment);$("#mfa-verify-button")?.addEventListener("click",verifyMfaEnrollment);

async function loadAdminSecurityEvents(){
 const body=$("#admin-security-events");if(!body)return;const {data,error}=await raceSupabase.from("admin_security_events").select("actor_email,event_type,details,created_at").order("created_at",{ascending:false}).limit(30);body.replaceChildren();
 if(error){const tr=document.createElement("tr"),td=cell("Sigurnosni dnevnik nije dostupan.","empty-cell");td.colSpan=4;tr.append(td);body.append(tr);return;}
 adminSecurityRows=data||[];const names={login:"Prijava",logout:"Odjava",session_timeout:"Automatska odjava",mfa_status:"Provjera MFA",reauthentication:"Ponovna potvrda identiteta"};
 if(!adminSecurityRows.length){const tr=document.createElement("tr"),td=cell("Još nema evidentiranih sigurnosnih događaja.","empty-cell");td.colSpan=4;tr.append(td);body.append(tr);return;}
 for(const x of adminSecurityRows){const tr=document.createElement("tr");tr.append(cell(formatDate(x.created_at,true)),cell(x.actor_email||"Administrator"),cell(names[x.event_type]||x.event_type),cell(JSON.stringify(x.details||{})));setResponsiveCellLabels(tr,["Vrijeme","Administrator","Događaj","Detalji"]);body.append(tr);}
}
async function loadAdminOperations(){await Promise.all([loadAdminNotifications(),loadEmailOutbox(),loadSystemHealth(),loadAdminSecurityEvents()]);}
function resetAdminInactivityTimer(){if(!currentUser)return;if(inactivityTimer)clearTimeout(inactivityTimer);inactivityTimer=setTimeout(async()=>{await recordSecurityEvent("session_timeout",{idle_minutes:30});await raceSupabase.auth.signOut();setMessage(loginMessage,"Sesija je automatski zatvorena nakon 30 minuta neaktivnosti.","success");},ADMIN_IDLE_LIMIT_MS);}
["pointerdown","keydown","touchstart","scroll"].forEach(name=>document.addEventListener(name,resetAdminInactivityTimer,{passive:true}));


let pendingAdminMfaUser=null,pendingAdminMfaChallenge=null;
async function ensureAdminMfa(user){
 const {data,error}=await raceSupabase.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw error;
 if(data?.nextLevel==="aal2"&&data?.currentLevel!=="aal2"){
  const {data:factors,error:factorError}=await raceSupabase.auth.mfa.listFactors();if(factorError)throw factorError;
  const factor=(factors?.totp||[]).find(item=>item.status==="verified");if(!factor)throw new Error("MFA je aktiviran, ali nema potvrđenog TOTP faktora. Kontaktiraj administratora projekta.");
  const {data:challenge,error:challengeError}=await raceSupabase.auth.mfa.challenge({factorId:factor.id});if(challengeError)throw challengeError;
  pendingAdminMfaUser=user;pendingAdminMfaChallenge={factorId:factor.id,challengeId:challenge.id};
  loginForm.hidden=true;recoveryPanel.hidden=true;$("#login-mfa-panel").hidden=false;
  setMessage(loginMessage,"Za nastavak je obavezna potvrda drugim faktorom.");return false;
 }
 return true;
}
$("#login-mfa-verify")?.addEventListener("click",async()=>{
 const code=$("#login-mfa-code").value.trim();if(!/^\\d{6}$/.test(code)||!pendingAdminMfaChallenge){setMessage(loginMessage,"Unesi važeći šestocifreni kod.","error");return;}
 const button=$("#login-mfa-verify");button.disabled=true;
 try{
  const {error}=await raceSupabase.auth.mfa.verify({...pendingAdminMfaChallenge,code});if(error)throw error;
  const user=pendingAdminMfaUser;pendingAdminMfaUser=null;pendingAdminMfaChallenge=null;$("#login-mfa-panel").hidden=true;
  const authorized=await verifyAdministrator(user);if(authorized)setMessage(loginMessage,"");
 }catch(error){setMessage(loginMessage,"MFA kod nije potvrđen: "+(error.message||"pokušaj ponovo"),"error");}
 finally{button.disabled=false;}
});

function setDashboardVisible(visible) {
  loginPanel.hidden = visible;
  dashboard.hidden = !visible;
}

async function verifyAdministrator(user) {
  if (!(await ensureAdminMfa(user))) return false;
  const { data, error } = await raceSupabase.rpc("is_event_admin");
  if (error) throw error;
  if (data !== true) throw new Error("Ovaj korisnički račun nema administratorske ovlasti za događaj.");
  currentUser = user;
  $("#admin-identity").textContent = user.email || "Prijavljeni administrator";
  await loadDashboard();
  setDashboardVisible(true);
  await recordSecurityEvent('login',{user_agent:navigator.userAgent.slice(0,180)});
  resetAdminInactivityTimer();
  return true;
}

async function loadDashboard() {
  setMessage(dashboardMessage, "Učitavanje podataka…");
  const [participantsResult, photoActivitiesResult, contactResult] = await Promise.all([
    fetchAllRows(() => raceSupabase.from("participants")
      .select("id,participant_code,full_name,email,city,country,club_name,age,gender,is_minor,guardian_name,guardian_email,registration_status,achievement_approved,created_at")
      .order("created_at", { ascending: false })),
    fetchAllRows(() => raceSupabase.from("activity_submissions")
      .select("id,participant_id,activity_type,distance_km,activity_date,proof_object_path,photo_object_path,participant_note,review_status,review_note,reviewed_at,created_at")
      .order("created_at", { ascending: false })),
    fetchAllRows(() => raceSupabase.from("contact_messages")
      .select("id,name,email,subject,message,category,problem_type,attachment_object_path,status,created_at")
      .order("created_at", { ascending: false }))
  ]);
  if (participantsResult.error) throw participantsResult.error;
  let activitiesResult=photoActivitiesResult;
  if(activitiesResult.error&&/photo_object_path|schema cache|column .* does not exist/i.test(activitiesResult.error.message||"")){
    activitiesResult=await fetchAllRows(()=>raceSupabase.from("activity_submissions")
      .select("id,participant_id,activity_type,distance_km,activity_date,proof_object_path,participant_note,review_status,review_note,reviewed_at,created_at")
      .order("created_at",{ascending:false}));
  }
  if(activitiesResult.error)throw activitiesResult.error;
  if(contactResult.error)throw contactResult.error;
  participants=participantsResult.data||[];activities=activitiesResult.data||[];contactMessages=contactResult.data||[];
  participantPage=0;activityPage=0;contactPage=0;
  renderStats();renderParticipants();renderActivities();renderContactMessages();
  await Promise.all([loadAuditLog(),loadChecklist(),loadAdminOperations()]);
  const refreshedAt=$("#admin-last-updated");
  if(refreshedAt)refreshedAt.textContent="Podaci osvježeni: "+formatDate(new Date().toISOString(),true);
  setMessage(dashboardMessage,"Podaci su uspješno učitani.","success");
}

function renderStats() {
  const pendingParticipants = participants.filter((item) => item.registration_status === "pending").length;
  const pendingActivities = activities.filter((item) => item.review_status === "pending").length;
  const approvedParticipantIds = new Set(
    participants.filter((item) => item.registration_status === "approved").map((item) => item.id)
  );
  const approvedKm = activities
    .filter((item) => item.review_status === "approved" && approvedParticipantIds.has(item.participant_id))
    .reduce((sum, item) => sum + Number(item.distance_km || 0), 0);

  const approvedActivities = activities.filter((item) => item.review_status === "approved").length;
  const problemReports = contactMessages.filter((item) => item.category === "problem").length;
  $("#stat-total-activities").textContent = String(activities.length);
  $("#stat-approved-activities").textContent = String(approvedActivities);
  $("#stat-problem-reports").textContent = String(problemReports);
  $("#stat-participants").textContent = String(participants.length);
  $("#stat-pending-participants").textContent = String(pendingParticipants);
  $("#stat-pending-activities").textContent = String(pendingActivities);
  $("#stat-kilometres").textContent = new Intl.NumberFormat("bs-BA", { maximumFractionDigits: 2 }).format(approvedKm);
  const approvedKmByParticipant = new Map();
  for (const activity of activities) {
    if (activity.review_status !== "approved" || !approvedParticipantIds.has(activity.participant_id)) continue;
    approvedKmByParticipant.set(activity.participant_id, (approvedKmByParticipant.get(activity.participant_id) || 0) + Number(activity.distance_km || 0));
  }
  const finishedCount = [...approvedKmByParticipant.values()].filter((distance) => distance >= 4).length;
  const newMessages = contactMessages.filter((item) => (item.status || "new") === "new").length;
  $("#stat-new-messages").textContent = String(newMessages);
  $("#stat-finished-participants").textContent = String(finishedCount);
  const approvedParticipants = participants.filter((item) => item.registration_status === "approved");
  const clubMembers = approvedParticipants.filter((item) => String(item.club_name || "").trim());
  const clubCount = new Set(clubMembers.map((item) => item.club_name.trim().toLocaleLowerCase("bs"))).size;
  $("#stat-clubs").textContent = String(clubCount);
  $("#stat-club-members").textContent = String(clubMembers.length);
  $("#quick-pending-participants").textContent = String(pendingParticipants);
  $("#quick-pending-activities").textContent = String(pendingActivities);
  $("#quick-new-messages").textContent = String(newMessages);
  $("#activity-count").textContent = activities.length + (activities.length === 1 ? " aktivnost" : " aktivnosti");
  renderAnalytics();
}

const genderLabels = { female: "Žensko", male: "Muško", other: "Drugo", prefer_not_to_say: "Ne želi navesti" };
const countryCodes = {
  "bosna i hercegovina":"BA","bosnia and herzegovina":"BA","bih":"BA",
  "srbija":"RS","serbia":"RS","hrvatska":"HR","croatia":"HR","crna gora":"ME","montenegro":"ME",
  "slovenija":"SI","slovenia":"SI","sjeverna makedonija":"MK","north macedonia":"MK",
  "albanija":"AL","albania":"AL","kosovo":"XK","njemačka":"DE","nemacka":"DE","germany":"DE","deutschland":"DE",
  "austrija":"AT","austria":"AT","švicarska":"CH","svicarska":"CH","switzerland":"CH",
  "italija":"IT","italy":"IT","francuska":"FR","france":"FR","španija":"ES","spanija":"ES","spain":"ES",
  "nizozemska":"NL","netherlands":"NL","holandija":"NL","belgija":"BE","belgium":"BE",
  "švedska":"SE","sweden":"SE","norveška":"NO","norway":"NO","danska":"DK","denmark":"DK",
  "finska":"FI","finland":"FI","irska":"IE","ireland":"IE","ujedinjeno kraljevstvo":"GB","united kingdom":"GB",
  "velika britanija":"GB","engleska":"GB","england":"GB","turska":"TR","turkey":"TR",
  "sjedinjene američke države":"US","united states":"US","usa":"US","kanada":"CA","canada":"CA",
  "australija":"AU","australia":"AU","ukrajina":"UA","ukraine":"UA","poljska":"PL","poland":"PL",
  "češka":"CZ","czechia":"CZ","slovačka":"SK","slovakia":"SK","mađarska":"HU","hungary":"HU",
  "rumunija":"RO","romania":"RO","bugarska":"BG","bulgaria":"BG","grčka":"GR","greece":"GR",
  "japan":"JP","kina":"CN","china":"CN","indija":"IN","india":"IN","brasil":"BR","brazil":"BR"
};
function countryFlag(country) {
  const value = String(country || "").trim();
  if (!value) return "—";
  const code = countryCodes[value.toLocaleLowerCase("bs")] || (/^[a-z]{2}$/i.test(value) ? value.toUpperCase() : "");
  if (!code || code.length !== 2) return value;
  return String.fromCodePoint(...[...code].map((letter) => 127397 + letter.charCodeAt(0))) + " " + value;
}
function ageGroup(age) {
  const n = Number(age);
  if (!Number.isFinite(n) || n < 18) return "Nije navedeno";
  if (n <= 24) return "18–24 godine";
  if (n <= 34) return "25–34 godine";
  if (n <= 44) return "35–44 godine";
  if (n <= 54) return "45–54 godine";
  if (n <= 64) return "55–64 godine";
  return "65+ godina";
}

function dateKeyInTuzla(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Sarajevo", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date);
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return fields.year + "-" + fields.month + "-" + fields.day;
}

function getFilteredParticipants() {
  const query = $("#participant-search").value.trim().toLocaleLowerCase("bs");
  const filter = $("#participant-filter").value;
  const ageFilter = $("#participant-age-filter")?.value || "all";
  const fromDate = $("#participant-date-from")?.value || "";
  const toDate = $("#participant-date-to")?.value || "";
  return participants.filter((item) => {
    const matchesStatus = filter === "all" || item.registration_status === filter;
    const haystack = [item.full_name, item.email, item.participant_code, item.city, item.country, item.club_name]
      .filter(Boolean).join(" ").toLocaleLowerCase("bs");
    const matchesAge = ageFilter === "all" || ageGroup(item.age) === ageFilter;
    const registrationDate = dateKeyInTuzla(item.created_at);
    const matchesFrom = !fromDate || (registrationDate && registrationDate >= fromDate);
    const matchesTo = !toDate || (registrationDate && registrationDate <= toDate);
    return matchesStatus && matchesAge && matchesFrom && matchesTo && haystack.includes(query);
  });
}

function renderParticipants() {
  const filteredRows=getFilteredParticipants(),totalRows=filteredRows.length;
  participantPage=Math.min(participantPage,Math.max(0,Math.ceil(totalRows/ADMIN_PAGE_SIZE)-1));
  const rows=filteredRows.slice(participantPage*ADMIN_PAGE_SIZE,(participantPage+1)*ADMIN_PAGE_SIZE);
  renderPagination($("#participants-pagination"),totalRows,participantPage,ADMIN_PAGE_SIZE,next=>{participantPage=next;renderParticipants();});
  const countNode = $("#participant-count");
  if (countNode) countNode.textContent = totalRows === participants.length
    ? participants.length + (participants.length === 1 ? " učesnik" : " učesnika")
    : totalRows + " / " + participants.length + " učesnika";
  const approvedDistanceByParticipant = new Map();
  const approvedParticipantIds = new Set(
    participants.filter((item) => item.registration_status === "approved").map((item) => item.id)
  );
  const activityCountByParticipant = new Map();
  for (const activity of activities) {
    activityCountByParticipant.set(
      activity.participant_id,
      (activityCountByParticipant.get(activity.participant_id) || 0) + 1
    );
    if (activity.review_status !== "approved" || !approvedParticipantIds.has(activity.participant_id)) continue;
    approvedDistanceByParticipant.set(
      activity.participant_id,
      (approvedDistanceByParticipant.get(activity.participant_id) || 0) + Number(activity.distance_km || 0)
    );
  }
  participantsBody.replaceChildren();
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = cell("Nema učesnika koji odgovaraju odabranim kriterijima.", "empty-cell");
    td.colSpan = 10;
    tr.append(td);
    participantsBody.append(tr);
    return;
  }

  for (const participant of rows) {
    const tr = document.createElement("tr");
    const name = element("span", "primary-cell", participant.full_name);
    const code = element("span", "secondary-cell", participant.participant_code);
    name.append(code);
    tr.append(cell(name));

    const contact = document.createElement("div");
    contact.append(
      element("span", "primary-cell", participant.email),
      element("span", "secondary-cell", participant.is_minor ? "Maloljetni učesnik" : "Punoljetni učesnik")
    );
    if (participant.is_minor && participant.guardian_name) {
      contact.append(element("span", "secondary-cell", "Staratelj: " + participant.guardian_name));
    }
    contact.append(element("span", "secondary-cell", "Dob: " + (participant.age ?? "—") + " godina"));
    tr.append(cell(contact));

    tr.append(cell(genderLabels[participant.gender] || "Nije navedeno"));
    const location = document.createElement("div");
    location.append(
      element("span", "primary-cell", countryFlag(participant.country)),
      element("span", "secondary-cell", participant.city || "Mjesto nije navedeno")
    );
    tr.append(cell(location));
    const ageCell = document.createElement("div");
    ageCell.append(
      element("span", "primary-cell", ageGroup(participant.age)),
      element("span", "secondary-cell", participant.age ? participant.age + " navršenih godina" : "Dob nije navedena")
    );
    tr.append(cell(ageCell));
    const clubCell = document.createElement("div");
    const clubInput = element("input", "admin-club-input");
    clubInput.type = "text";
    clubInput.maxLength = 120;
    clubInput.value = participant.club_name || "";
    clubInput.placeholder = "Nije naveden";
    clubInput.setAttribute("aria-label", "Sportski klub učesnika");
    const clubSave = actionButton("Sačuvaj", "", () => saveParticipantClub(participant, clubInput, clubSave));
    clubCell.append(clubInput, clubSave);
    tr.append(cell(clubCell));
    tr.append(cell(formatDate(participant.created_at, true)));
    const approvedKm = approvedDistanceByParticipant.get(participant.id) || 0;
    const participantActivityCount = activityCountByParticipant.get(participant.id) || 0;
    const distanceCell = document.createElement("div");
    distanceCell.append(
      element("span", "primary-cell", new Intl.NumberFormat("bs-BA", { maximumFractionDigits: 2 }).format(approvedKm) + " / 4 km"),
      element("span", "secondary-cell", approvedKm >= 4 ? (participant.achievement_approved ? "Cilj odobren · diploma dostupna" : "Minimum ostvaren · čeka odobrenje") : "Preostalo: " + new Intl.NumberFormat("bs-BA", { maximumFractionDigits: 2 }).format(Math.max(0, 4 - approvedKm)) + " km"),
      element("span", "secondary-cell", participantActivityCount + (participantActivityCount === 1 ? " prijavljena aktivnost" : " prijavljenih aktivnosti"))
    );
    tr.append(cell(distanceCell));
    tr.append(cell(statusPill(participant.registration_status)));

    const actions = element("div", "row-actions");
    if (participant.registration_status !== "approved") {
      actions.append(actionButton("Odobri", "approve", () => updateParticipant(participant, "approved")));
    }
    if (participant.registration_status !== "rejected") {
      actions.append(actionButton("Odbij", "reject", () => updateParticipant(participant, "rejected")));
    }
    if (participant.registration_status !== "pending") {
      actions.append(actionButton("Vrati na čekanje", "", () => updateParticipant(participant, "pending")));
    }
    if (participant.registration_status === "approved" && approvedKm >= 4 && !participant.achievement_approved) {
      actions.append(actionButton("Odobri cilj / diplomu", "approve", () => updateAchievement(participant, true)));
    } else if (participant.achievement_approved) {
      actions.append(actionButton("Poništi diplomu", "reject", () => updateAchievement(participant, false)));
    }
    actions.append(actionButton("Detalji", "secondary", () => openParticipantDetails(participant)));
    actions.append(actionButton("Izbriši prijavu", "reject delete-participant", () => deleteParticipant(participant, participantActivityCount)));
    tr.append(cell(actions));
    setResponsiveCellLabels(tr, ["Učesnik", "Kontakt i dob", "Spol", "Lokacija", "Dobna grupa", "Sportski klub", "Datum prijave", "Kilometraža i diploma", "Status prijave", "Odluka i upravljanje"]);
    participantsBody.append(tr);
  }
}

async function deleteParticipant(participant, linkedActivityCount) {
  const activityText = linkedActivityCount === 1 ? " i 1 povezanu aktivnost" : " i " + linkedActivityCount + " povezanih aktivnosti";
  if (!window.confirm(
    "Trajno izbrisati prijavu " + participant.participant_code + " (" + participant.full_name + ")?"
    + activityText + " bit će uklonjeno iz evidencije."
  )) return;

  const confirmation = window.prompt("Za konačnu potvrdu upiši tačno: OBRISI " + participant.participant_code);
  if (confirmation !== "OBRISI " + participant.participant_code) {
    setMessage(dashboardMessage, "Brisanje prijave je otkazano.", "error");
    return;
  }

  const { data, error } = await raceSupabase.rpc("admin_delete_participant", {
    p_participant_id: participant.id
  });
  if (error) {
    setMessage(dashboardMessage, "Prijava nije izbrisana: " + error.message, "error");
    return;
  }

  await writeAuditLog("participant_delete","participant",participant.id,"Izbrisana prijava učesnika "+participant.participant_code,{participant_code:participant.participant_code,linked_activities:Number(data?.activities_deleted||0)});
  const storagePaths = [...new Set([
    ...(Array.isArray(data?.proof_paths) ? data.proof_paths : []),
    ...(Array.isArray(data?.photo_paths) ? data.photo_paths : [])
  ].filter(Boolean))];
  let storageWarning = "";
  if (storagePaths.length) {
    const { error: storageError } = await raceSupabase.storage.from("activity-proofs").remove(storagePaths);
    if (storageError) storageWarning = " Prijava je izbrisana, ali dio privatnih dokaza nije uklonjen iz spremišta: " + storageError.message;
  }

  await loadDashboard();
  setMessage(
    dashboardMessage,
    storageWarning || ("Prijava " + participant.participant_code + " i " + (data?.activities_deleted || 0) + " povezanih aktivnosti trajno su izbrisani."),
    storageWarning ? "error" : "success"
  );
}

function actionButton(label, kind, handler) {
  const button = element("button", "action-button" + (kind ? " " + kind : ""), label);
  button.type = "button";
  button.addEventListener("click", async () => {
    if (button.disabled) return;
    button.disabled = true;
    try {
      await handler();
    } catch (error) {
      participantsBody.querySelectorAll("button").forEach((item) => { item.disabled = false; });
      activitiesBody.querySelectorAll("button").forEach((item) => { item.disabled = false; });
      setMessage(dashboardMessage, "Radnja nije završena: " + (error?.message || "greška u vezi"), "error");
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  });
  return button;
}

async function saveParticipantClub(participant, input, button) {
  const clubName = input.value.trim();
  if (clubName.length > 120) {
    setMessage(dashboardMessage, "Naziv kluba može imati najviše 120 znakova.", "error");
    return;
  }
  button.disabled = true;
  const { error } = await raceSupabase.from("participants")
    .update({ club_name: clubName || null })
    .eq("id", participant.id);
  button.disabled = false;
  if (error) {
    setMessage(dashboardMessage, "Klub nije sačuvan: " + error.message, "error");
    return;
  }
  participant.club_name = clubName || null;
  await writeAuditLog("participant_club_update","participant",participant.id,"Ažuriran sportski klub učesnika "+participant.participant_code,{participant_code:participant.participant_code});
  setMessage(dashboardMessage, "Podatak o klubu je ažuriran.", "success");
  renderStats();
}

async function updateAchievement(participant, approved) {
  const action = approved ? "potvrditi završetak cilja i omogućiti izdavanje diplome" : "poništiti odobrenje diplome";
  if (!window.confirm("Želiš li " + action + " za " + participant.full_name + "?")) return;
  const { error } = await raceSupabase.from("participants").update({
    achievement_approved: approved,
    achievement_approved_at: approved ? new Date().toISOString() : null,
    achievement_approved_by: approved ? currentUser.id : null
  }).eq("id", participant.id);
  if (error) {
    setMessage(dashboardMessage, "Odobrenje cilja nije sačuvano: " + error.message, "error");
    return;
  }
  await writeAuditLog("achievement_update","participant",participant.id,(approved?"Odobrena diploma za ":"Poništena diploma za ")+participant.participant_code,{participant_code:participant.participant_code,approved});
  await loadDashboard();
}

async function updateParticipant(participant, nextStatus) {
  const verb = nextStatus === "approved" ? "odobriti" : nextStatus === "rejected" ? "odbiti" : "vratiti na čekanje";
  if (!window.confirm("Želiš li " + verb + " prijavu učesnika " + participant.full_name + "?")) return;

  const buttons = [...participantsBody.querySelectorAll("button")];
  buttons.forEach((button) => { button.disabled = true; });
  setMessage(dashboardMessage, "Čuvanje odluke…");
  const { error } = await raceSupabase.from("participants")
    .update({ registration_status: nextStatus })
    .eq("id", participant.id);
  if (error) {
    setMessage(dashboardMessage, "Promjena nije sačuvana: " + error.message, "error");
    buttons.forEach((button) => { button.disabled = false; });
    return;
  }
  await writeAuditLog("participant_status","participant",participant.id,"Status prijave "+participant.participant_code+" promijenjen na "+nextStatus,{participant_code:participant.participant_code,status:nextStatus});
  await loadDashboard();
}

function getFilteredActivities() {
  const query = $("#activity-search").value.trim().toLocaleLowerCase("bs");
  const filter = $("#activity-filter").value;
  const typeFilter = $("#activity-type-filter")?.value || "all";
  const fromDate = $("#activity-date-from")?.value || "";
  const toDate = $("#activity-date-to")?.value || "";
  const participantById = new Map(participants.map((item) => [item.id, item]));
  return activities.filter((activity) => {
    const participant = participantById.get(activity.participant_id);
    const haystack = [participant?.full_name, participant?.participant_code, activityLabels[activity.activity_type], activity.participant_note].filter(Boolean).join(" ").toLocaleLowerCase("bs");
    const date = String(activity.activity_date || "").slice(0, 10);
    return (filter === "all" || activity.review_status === filter)
      && (typeFilter === "all" || activity.activity_type === typeFilter)
      && (!fromDate || date >= fromDate) && (!toDate || date <= toDate)
      && haystack.includes(query);
  });
}

function renderActivities() {
  const filteredRows=getFilteredActivities(),totalRows=filteredRows.length;
  activityPage=Math.min(activityPage,Math.max(0,Math.ceil(totalRows/ADMIN_PAGE_SIZE)-1));
  const rows=filteredRows.slice(activityPage*ADMIN_PAGE_SIZE,(activityPage+1)*ADMIN_PAGE_SIZE);
  renderPagination($("#activities-pagination"),totalRows,activityPage,ADMIN_PAGE_SIZE,next=>{activityPage=next;renderActivities();});
  const totalKm = filteredRows.reduce((sum, item) => sum + (Number(item.distance_km) || 0), 0);
  const pending = filteredRows.filter((item) => item.review_status === "pending").length;
  const approved = filteredRows.filter((item) => item.review_status === "approved").length;
  const summary = $("#activity-filter-summary");
  if (summary) summary.textContent = `Prikaz: ${totalRows} aktivnosti · ${totalKm.toLocaleString("bs-BA", { maximumFractionDigits: 2 })} km ukupno · ${pending} na čekanju · ${approved} odobreno. Zbir uključuje sve statuse u filteru.`;
  const participantById = new Map(participants.map((item) => [item.id, item]));
  activitiesBody.replaceChildren();
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = cell("Nema aktivnosti koje odgovaraju odabranim kriterijima.", "empty-cell");
    td.colSpan = 6; tr.append(td); activitiesBody.append(tr); return;
  }
  for (const activity of rows) {
    const participant = participantById.get(activity.participant_id);
    const tr = document.createElement("tr");
    const person = document.createElement("div");
    person.append(element("span", "primary-cell", participant?.full_name || "Nepoznat učesnik"), element("span", "secondary-cell", participant?.participant_code || ""));
    tr.append(cell(person));
    const type = document.createElement("div");
    type.append(element("span", "primary-cell", activityLabels[activity.activity_type] || activity.activity_type), element("span", "secondary-cell", activity.participant_note || ""));
    const duplicate = activities.some(other => other.id !== activity.id && other.participant_id === activity.participant_id && other.activity_date === activity.activity_date && other.activity_type === activity.activity_type && Number(other.distance_km) === Number(activity.distance_km));
    const outsidePeriod = activity.activity_date < "2026-12-15" || activity.activity_date > "2027-01-15";
    if (duplicate) type.append(element("span","review-warning","Mogući duplikat — provjeri dokaz"));
    if (outsidePeriod) type.append(element("span","review-warning","Datum izvan perioda događaja"));
    tr.append(cell(type), cell(formatDate(activity.activity_date)), cell(new Intl.NumberFormat("bs-BA", { maximumFractionDigits: 2 }).format(Number(activity.distance_km)) + " km"));
    const proofCell = document.createElement("td");
    const proofSlot = element("div", "proof-slot");
    const proofButton = actionButton("Pripremi link dokaza", "", () => createStorageLink(activity.proof_object_path, proofSlot, proofButton, "Otvori dokaz (5 min)"));
    proofSlot.append(proofButton); proofCell.append(proofSlot);
    if (activity.photo_object_path) {
      const photoSlot = element("div", "proof-slot");
      const photoButton = actionButton("Pripremi link fotografije", "secondary", () => createStorageLink(activity.photo_object_path, photoSlot, photoButton, "Otvori fotografiju (5 min)"));
      photoSlot.append(photoButton); proofCell.append(photoSlot);
    }
    tr.append(proofCell);
    const review = document.createElement("div");
    review.append(statusPill(activity.review_status));
    if (activity.review_note) review.append(element("span", "secondary-cell", "Napomena: " + activity.review_note));
    if (activity.reviewed_at) review.append(element("span", "secondary-cell", "Pregledano: " + formatDate(activity.reviewed_at, true)));
    const actions = element("div", "row-actions");
    if (activity.review_status !== "approved") actions.append(actionButton("Odobri", "approve", () => reviewActivity(activity, "approved")));
    if (activity.review_status !== "rejected") actions.append(actionButton("Odbij", "reject", () => reviewActivity(activity, "rejected")));
    review.append(actions); tr.append(cell(review));
    setResponsiveCellLabels(tr, ["Učesnik", "Aktivnost", "Datum", "Udaljenost", "Dokaz i fotografija", "Status i odluka"]);
    activitiesBody.append(tr);
  }
}

async function createStorageLink(objectPath, targetCell, button, label) {
  button.disabled = true;
  button.textContent = "Priprema…";
  try {
    const { data, error } = await raceSupabase.storage
      .from("activity-proofs")
      .createSignedUrl(objectPath, 300);
    if (error || !data?.signedUrl) throw error || new Error("Privremeni link nije vraćen.");
    const link = element("a", "proof-link", label);
    link.href = data.signedUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    targetCell.replaceChildren(link);
    setMessage(dashboardMessage, "Privremeni link je spreman i vrijedi pet minuta.", "success");
  } catch (error) {
    setMessage(dashboardMessage, "Fajl nije moguće otvoriti: " + (error?.message || "greška u vezi"), "error");
    button.textContent = "Pokušaj ponovo";
  } finally {
    button.disabled = false;
  }
}

async function reviewActivity(activity, nextStatus) {
  const verb = nextStatus === "approved" ? "odobriti" : "odbiti";
  if (!window.confirm("Želiš li " + verb + " ovu aktivnost (" + activity.distance_km + " km)?")) return;
  const reviewNote = window.prompt("Napomena organizatora (opcionalno):", activity.review_note || "");
  if (reviewNote === null) return;
  if (nextStatus === "rejected" && !reviewNote.trim()) { setMessage(dashboardMessage,"Za odbijanje aktivnosti obavezno unesi konkretan razlog.","error"); return; }
  if (reviewNote.length > 500) {
    setMessage(dashboardMessage, "Napomena može imati najviše 500 znakova.", "error");
    return;
  }

  setMessage(dashboardMessage, "Čuvanje odluke o aktivnosti…");
  const { error } = await raceSupabase.from("activity_submissions")
    .update({
      review_status: nextStatus,
      reviewed_by: currentUser.id,
      reviewed_at: new Date().toISOString(),
      review_note: reviewNote.trim() || null
    })
    .eq("id", activity.id);
  if (error) {
    setMessage(dashboardMessage, "Promjena nije sačuvana: " + error.message, "error");
    return;
  }
  await writeAuditLog("activity_review","activity",activity.id,"Aktivnost "+activity.distance_km+" km označena kao "+nextStatus,{status:nextStatus,distance_km:Number(activity.distance_km)});
  await loadDashboard();
}



async function deleteContactMessage(item) {
  if (!window.confirm("Trajno izbrisati poruku od " + item.name + " (" + item.subject + ")?")) return;
  const { error } = await raceSupabase.from("contact_messages").delete().eq("id", item.id);
  if (error) {
    setMessage(dashboardMessage, "Poruka nije izbrisana: " + error.message, "error");
    return;
  }

  await writeAuditLog("message_delete","message",item.id,"Izbrisana kontakt-poruka",{category:item.category||"general"});
  let attachmentWarning = "";
  if (item.attachment_object_path) {
    try {
      const { error: fileError } = await raceSupabase.storage.from("activity-proofs").remove([item.attachment_object_path]);
      if (fileError) attachmentWarning = "Poruka je izbrisana, ali prilog nije uklonjen: " + fileError.message;
    } catch (error) {
      attachmentWarning = "Poruka je izbrisana, ali uklanjanje priloga nije potvrđeno: " + (error?.message || "greška u vezi");
    }
  }
  contactMessages = contactMessages.filter((message) => message.id !== item.id);
  renderContactMessages();
  renderStats();
  setMessage(dashboardMessage, attachmentWarning || "Poruka je trajno izbrisana.", attachmentWarning ? "error" : "success");
}

async function clearAllContactMessages() {
  if (!contactMessages.length && !window.confirm("Obrisati sve kontakt-poruke iz baze, uključujući i one koje nisu u trenutnom prikazu?")) return;
  if (contactMessages.length && !window.confirm("Ovo će trajno obrisati SVE kontakt-poruke iz baze, ne samo trenutno prikazane. Nastaviti?")) return;
  const confirmation = window.prompt("Za potvrdu upiši: OBRISI SVE PORUKE");
  if (confirmation !== "OBRISI SVE PORUKE") {
    setMessage(dashboardMessage, "Brisanje je otkazano.", "error");
    return;
  }

  const button = $("#clear-contact-messages");
  if (button) button.disabled = true;
  let deleted = false;
  try {
    const { data: storedMessages, error: listError } = await raceSupabase.from("contact_messages").select("attachment_object_path");
    if (listError) throw listError;
    const { error } = await raceSupabase.from("contact_messages").delete().not("id", "is", null);
    if (error) throw error;
    deleted = true;
    await writeAuditLog("message_bulk_delete","message",null,"Obrisane sve kontakt-poruke iz evidencije",{deleted_count:(storedMessages||[]).length});
    contactMessages = [];
    renderContactMessages();
    renderStats();

    const attachmentPaths = (storedMessages || []).map((item) => item.attachment_object_path).filter(Boolean);
    let attachmentCleanupFailed = false;
    for (let offset = 0; offset < attachmentPaths.length; offset += 100) {
      try {
        const { error: fileError } = await raceSupabase.storage.from("activity-proofs").remove(attachmentPaths.slice(offset, offset + 100));
        if (fileError) attachmentCleanupFailed = true;
      } catch {
        attachmentCleanupFailed = true;
      }
    }
    setMessage(
      dashboardMessage,
      attachmentCleanupFailed ? "Poruke su izbrisane, ali neki privatni prilozi nisu uklonjeni." : "Sve kontakt-poruke i njihovi prilozi su trajno izbrisani.",
      attachmentCleanupFailed ? "error" : "success"
    );
  } catch (error) {
    if (deleted) {
      contactMessages = [];
      renderContactMessages();
      renderStats();
      setMessage(dashboardMessage, "Poruke su izbrisane, ali dio priloga nije mogao biti očišćen: " + (error?.message || "greška u vezi"), "error");
    } else {
      setMessage(dashboardMessage, "Poruke nisu izbrisane: " + (error?.message || "greška u vezi"), "error");
    }
  } finally {
    if (button) button.disabled = false;
  }
}

function renderContactMessages() {
  const body = $("#contact-messages-body");
  if (!body) return;
  const query = ($("#contact-message-search")?.value || "").trim().toLocaleLowerCase("bs");
  const statusFilter = $("#contact-status-filter")?.value || "all";
  const filteredRows = contactMessages.filter((item) => {
    const haystack = [item.name, item.email, item.subject, item.message, item.problem_type]
      .filter(Boolean).join(" ").toLocaleLowerCase("bs");
    return (statusFilter === "all" || (item.status || "new") === statusFilter) && haystack.includes(query);
  });
  const totalRows=filteredRows.length;
  contactPage=Math.min(contactPage,Math.max(0,Math.ceil(totalRows/ADMIN_PAGE_SIZE)-1));
  const rows=filteredRows.slice(contactPage*ADMIN_PAGE_SIZE,(contactPage+1)*ADMIN_PAGE_SIZE);
  renderPagination($("#messages-pagination"),totalRows,contactPage,ADMIN_PAGE_SIZE,next=>{contactPage=next;renderContactMessages();});
  body.replaceChildren();
  $("#contact-message-count").textContent = totalRows === contactMessages.length
    ? contactMessages.length + " poruka"
    : totalRows + " / " + contactMessages.length + " poruka";
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = cell(contactMessages.length ? "Nema poruka koje odgovaraju odabranim filterima." : "Još nema zaprimljenih poruka.", "empty-cell");
    td.colSpan = 9;
    tr.append(td);
    body.append(tr);
    return;
  }
  for (const item of rows) {
    const tr = document.createElement("tr");
    const sender = document.createElement("div");
    sender.append(element("span", "primary-cell", item.name), element("span", "secondary-cell", item.email));
    tr.append(cell(sender));
    const categoryCell = document.createElement("div");
    categoryCell.append(element("span", "primary-cell", item.category === "problem" ? "Prijava problema" : "Opća poruka"));
    if (item.problem_type) categoryCell.append(element("span", "secondary-cell", item.problem_type));
    tr.append(cell(categoryCell));
    tr.append(cell(item.subject));
    tr.append(cell(formatDate(item.created_at, true)));
    tr.append(cell(item.message, "contact-message-preview"));
    const attachmentCell = document.createElement("td");
    if (item.attachment_object_path) {
      const attachmentButton = actionButton("Pripremi link", "", () => createStorageLink(item.attachment_object_path, attachmentCell, attachmentButton, "Otvori prilog (5 min)"));
      attachmentCell.append(attachmentButton);
    } else {
      attachmentCell.append(element("span", "secondary-cell", "—"));
    }
    tr.append(attachmentCell);
    const status = document.createElement("select");
    status.className = "contact-status-select";
    status.setAttribute("aria-label", "Status kontakt-poruke");
    [["new","Nova"],["read","Pročitana"],["in_progress","U obradi"],["replied","Odgovoreno"],["resolved","Riješeno"],["rejected","Odbijeno"],["archived","Arhivirana"]].forEach(([value,label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      status.append(option);
    });
    status.value = item.status || "new";
    status.addEventListener("change", async () => {
      const previousStatus = item.status || "new";
      const nextStatus = status.value;
      status.disabled = true;
      try {
        const { error } = await raceSupabase.from("contact_messages")
          .update({ status: nextStatus }).eq("id", item.id);
        if (error) throw error;
        item.status = nextStatus;
        await writeAuditLog("message_status","message",item.id,"Promijenjen status kontakt-poruke",{status:nextStatus,category:item.category||"general"});
        renderStats();
        setMessage(dashboardMessage, "Status kontakt-poruke je ažuriran.", "success");
      } catch (error) {
        status.value = previousStatus;
        setMessage(dashboardMessage, "Status poruke nije sačuvan: " + (error?.message || "greška u vezi"), "error");
      } finally {
        status.disabled = false;
      }
    });
    tr.append(cell(status));
    const replyTemplate = element("select", "reply-template-select");
    replyTemplate.setAttribute("aria-label", "Predložak odgovora");
    const replyOptions = [["standard","Standardni odgovor"],["received","Potvrda prijema"],["details","Tražimo dodatne informacije"],["evidence","Dopuna dokaza aktivnosti"],["resolved","Problem je riješen"],["thanks","Zahvala za učešće"]];
    for (const [value,label] of replyOptions) { const option=document.createElement("option"); option.value=value; option.textContent=label; replyTemplate.append(option); }
    const mail = element("a", "proof-link", "Odgovori e-mailom");
    const nl=String.fromCharCode(10), greeting="Poštovani/a "+item.name+",", signoff="Organizator Virtualne novogodišnje trke";
    const replyBodies = {
      standard:[greeting,"","Hvala na javljanju u vezi s događajem Virtualna novogodišnja trka.","","[Upiši odgovor ovdje]","","Srdačan pozdrav,",signoff].join(nl),
      received:[greeting,"","Potvrđujemo da smo zaprimili Vašu poruku. Organizator će je pregledati i javiti Vam se čim bude moguće.","","Hvala na strpljenju.","",signoff].join(nl),
      details:[greeting,"","Molimo Vas da nam pošaljete dodatne informacije kako bismo mogli provjeriti Vaš upit. Ako je potrebno, priložite screenshot ili drugi relevantan dokaz.","","Hvala na saradnji.","",signoff].join(nl),
      evidence:[greeting,"","Molimo Vas da dostavite jasniji dokaz aktivnosti na kojem se mogu provjeriti datum i ostvarena udaljenost. Aktivnost će ostati na čekanju dok se provjera ne završi.","","Hvala na razumijevanju.","",signoff].join(nl),
      resolved:[greeting,"","Prijavljeni problem je pregledan i riješen. Ako se poteškoća ponovi, slobodno nam se ponovo javite.","","Srdačan pozdrav,",signoff].join(nl),
      thanks:[greeting,"","Hvala Vam na učešću u Prvoj virtualnoj novogodišnjoj trci u Tuzli. Vaš trud i doprinos zajedničkom izazovu su nam važni.","","Srdačan pozdrav,",signoff].join(nl)
    };
    const updateReplyLink=()=>{mail.href="mailto:"+encodeURIComponent(item.email)+"?subject="+encodeURIComponent("Re: "+item.subject)+"&body="+encodeURIComponent(replyBodies[replyTemplate.value]||replyBodies.standard);};
    replyTemplate.addEventListener("change",updateReplyLink); updateReplyLink();
    const replyCell=element("div","reply-cell"); replyCell.append(replyTemplate,mail); tr.append(cell(replyCell));
    tr.append(cell(actionButton("Izbriši", "reject", () => deleteContactMessage(item))));
    setResponsiveCellLabels(tr, ["Pošiljalac", "Vrsta", "Tema", "Datum", "Poruka", "Prilog", "Status", "Odgovor", "Upravljanje"]);
    body.append(tr);
  }
}
function exportParticipantsCsv() {
  const filteredParticipants = getFilteredParticipants();
  if (!filteredParticipants.length) {
    setMessage(dashboardMessage, "Nema prijava koje odgovaraju odabranim filterima za izvoz.", "error");
    return;
  }
  const headers = ["Kod učesnika","Ime i prezime","E-mail","Spol","Grad","Država","Dobna grupa","Godine","Sportski klub","Status prijave","Datum prijave"];
  const rows = filteredParticipants.map((item) => [
    item.participant_code, item.full_name, item.email, genderLabels[item.gender] || "Nije navedeno", item.city, item.country, ageGroup(item.age), item.age, item.club_name,
    labels[item.registration_status] || item.registration_status, formatDate(item.created_at, true)
  ]);
  // Prevent spreadsheet formula injection from participant-controlled fields.
  const quote = (value) => {
    let safe = String(value ?? "");
    if (/^[\s\u0000-\u001f]*[=+@-]/.test(safe)) safe = "'" + safe;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(quote).join(";")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "virtualna-novogodisnja-trka-prijave-filtrirane.csv";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setMessage(dashboardMessage, "CSV filtriranog prikaza prijava je pripremljen za preuzimanje.", "success");
}


function exportActivitiesCsv() {
  const filteredActivities = getFilteredActivities();
  if (!filteredActivities.length) {
    setMessage(dashboardMessage, "Nema aktivnosti koje odgovaraju odabranim filterima za izvoz.", "error");
    return;
  }
  const participantById = new Map(participants.map((item) => [item.id, item]));
  const headers = ["Kod učesnika","Ime i prezime","Vrsta aktivnosti","Datum aktivnosti","Udaljenost (km)","Status provjere","Napomena učesnika","Napomena organizatora","Datum pregleda"];
  const rows = filteredActivities.map((activity) => {
    const participant = participantById.get(activity.participant_id);
    return [
      participant?.participant_code, participant?.full_name,
      activityLabels[activity.activity_type] || activity.activity_type,
      formatDate(activity.activity_date), activity.distance_km,
      labels[activity.review_status] || activity.review_status,
      activity.participant_note, activity.review_note,
      formatDate(activity.reviewed_at, true)
    ];
  });
  const csvCell = (value) => {
    let safe = String(value ?? "");
    if (/^[\s\u0000-\u001f]*[=+@-]/.test(safe)) safe = "'" + safe;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const csv = String.fromCharCode(0xfeff) + [headers, ...rows].map((row) => row.map(csvCell).join(";")).join(String.fromCharCode(13, 10));
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "virtualna-novogodisnja-trka-aktivnosti-filtrirane.csv";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setMessage(dashboardMessage, "CSV evidencija aktivnosti je pripremljena za preuzimanje.", "success");
}

$("#export-activities-button")?.addEventListener("click", exportActivitiesCsv);

$("#export-csv-button").addEventListener("click", exportParticipantsCsv);

async function copyAdminLink(value, label) {
  try {
    await navigator.clipboard.writeText(value);
    setMessage(dashboardMessage, label + " je kopiran u međuspremnik.", "success");
  } catch {
    setMessage(dashboardMessage, "Kopiranje nije dostupno u ovom pregledniku. Otvori javnu stranicu i kopiraj adresu ručno.", "error");
  }
}
$("#copy-public-link")?.addEventListener("click", () => copyAdminLink("https://maidcorbic.github.io/virtualna-novogodisnja-trka/", "Javni link"));
$("#copy-registration-link")?.addEventListener("click", () => copyAdminLink("https://maidcorbic.github.io/virtualna-novogodisnja-trka/#registracijski-obrazac", "Link prijave"));

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("#login-button");
  if (button.disabled) return;
  button.disabled = true;
  setMessage(loginMessage, "Provjera pristupa…");
  try {
    const formData = new FormData(loginForm);
    const { data, error } = await raceSupabase.auth.signInWithPassword({
      email: String(formData.get("email") || "").trim(),
      password: String(formData.get("password") || "")
    });
    if (error) throw error;
    const authorized = await verifyAdministrator(data.user);
    if (authorized) setMessage(loginMessage, "");
  } catch (adminError) {
    currentUser = null;
    await raceSupabase.auth.signOut().catch(() => {});
    setDashboardVisible(false);
    setMessage(loginMessage, adminError.message || "Prijava nije uspjela. Provjeri e-mail i lozinku.", "error");
  } finally {
    button.disabled = false;
  }
});

$("#logout-button").addEventListener("click", async () => {
  await recordSecurityEvent("logout",{});if(inactivityTimer)clearTimeout(inactivityTimer);
  await raceSupabase.auth.signOut();
  $("#login-button").disabled = false;
  currentUser = null;
  participants = [];
  activities = [];
  contactMessages = [];
  setDashboardVisible(false);
  loginForm.reset();
  setMessage(loginMessage, "Uspješno si odjavljen.", "success");
});

$("#refresh-button").addEventListener("click", async () => {
  const button = $("#refresh-button");
  if (button.disabled) return;
  button.disabled = true;
  const originalLabel = button.textContent;
  button.textContent = "Osvježavanje…";
  try {
    await loadDashboard();
  } catch (error) {
    setMessage(dashboardMessage, "Podaci nisu učitani: " + (error?.message || "greška u vezi"), "error");
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
  }
});

$("#participant-search").addEventListener("input", () => { participantPage=0;renderParticipants(); });
$("#participant-filter").addEventListener("change", () => { participantPage=0;renderParticipants(); });
$("#participant-age-filter")?.addEventListener("change", () => { participantPage=0;renderParticipants(); });
$("#participant-date-from")?.addEventListener("change", () => { participantPage=0;renderParticipants(); });
$("#participant-date-to")?.addEventListener("change", () => { participantPage=0;renderParticipants(); });
$("#activity-search").addEventListener("input", () => { activityPage=0;renderActivities(); });
$("#activity-filter").addEventListener("change", () => { activityPage=0;renderActivities(); });
$("#activity-type-filter")?.addEventListener("change", () => { activityPage=0;renderActivities(); });
$("#activity-date-from")?.addEventListener("change", () => { activityPage=0;renderActivities(); });
$("#activity-date-to")?.addEventListener("change", () => { activityPage=0;renderActivities(); });
$("#clear-contact-messages")?.addEventListener("click", clearAllContactMessages);
$("#contact-message-search")?.addEventListener("input", () => { contactPage=0;renderContactMessages(); });
$("#contact-status-filter")?.addEventListener("change", () => { contactPage=0;renderContactMessages(); });
$("#contact-message-refresh")?.addEventListener("click", async () => {
  try { await loadDashboard(); }
  catch (error) { setMessage(dashboardMessage, "Poruke nisu učitane: " + error.message, "error"); }
});


$("#audit-search")?.addEventListener("input",renderAuditLogs);
$("#audit-action-filter")?.addEventListener("change",renderAuditLogs);
$("#audit-refresh")?.addEventListener("click",loadAuditLog);
$("#notifications-refresh")?.addEventListener("click",loadAdminNotifications);
$("#email-outbox-refresh")?.addEventListener("click",loadEmailOutbox);
$("#system-health-refresh")?.addEventListener("click",loadSystemHealth);
$("#participant-detail-close")?.addEventListener("click",()=>$("#participant-detail-dialog")?.close());
$("#participant-detail-dialog")?.addEventListener("click",event=>{if(event.target===$("#participant-detail-dialog"))$("#participant-detail-dialog").close();});
$("#print-pdf-report")?.addEventListener("click",()=>{const old=document.title;document.title="Izvjestaj-virtualna-novogodisnja-trka-2026-2027";window.print();window.setTimeout(()=>document.title=old,1000);});
$("#export-full-report")?.addEventListener("click",()=>{
 const rows=[
 ["VRSTA ZAPISA","KOD UČESNIKA","IME I PREZIME","E-MAIL","DRŽAVA","GRAD","KLUB","STATUS","VRSTA AKTIVNOSTI","DATUM","KM","NAPOMENA"],
 ["SAŽETAK","","","","","","","","","","",""],
 ["Ukupno prijava",participants.length],["Odobrene prijave",participants.filter(x=>x.registration_status==="approved").length],
 ["Prijave na čekanju",participants.filter(x=>x.registration_status==="pending").length],["Ukupno aktivnosti",activities.length],
 ["Odobrene aktivnosti",activities.filter(x=>x.review_status==="approved").length],
 ["Odobreni kilometri",activities.filter(x=>x.review_status==="approved").reduce((sum,x)=>sum+Number(x.distance_km||0),0)],
 ["","","","","","","","","","","",""],["UČESNICI","","","","","","","","","","",""],
 ...participants.map(x=>["Učesnik",x.participant_code,x.full_name,x.email,x.country,x.city,x.club_name,labels[x.registration_status]||x.registration_status,"",formatDate(x.created_at,true),"",""]),
 ["","","","","","","","","","","",""],["AKTIVNOSTI","","","","","","","","","","",""],
 ...activities.map(x=>{const p=participants.find(y=>y.id===x.participant_id);return ["Aktivnost",p?.participant_code,p?.full_name,"",p?.country,p?.city,p?.club_name,labels[x.review_status]||x.review_status,activityLabels[x.activity_type]||x.activity_type,formatDate(x.activity_date),x.distance_km,x.review_note||x.participant_note||""];})
 ];
 downloadCsv("virtualna-novogodisnja-trka-zavrsni-izvjestaj.csv",rows);
 setMessage(dashboardMessage,"Završni izvještaj je pripremljen. Ne sadrži pristupne tokene.","success");
});

const passwordInput = $("#admin-password");
$("#toggle-password")?.addEventListener("click", () => {
  const reveal = passwordInput.type === "password";
  passwordInput.type = reveal ? "text" : "password";
  $("#toggle-password").textContent = reveal ? "Sakrij" : "Prikaži";
  $("#toggle-password").setAttribute("aria-pressed", String(reveal));
});

raceSupabase.auth.getSession().then(async ({ data, error }) => {
  if (error || !data.session?.user || window.location.hash.includes("type=recovery")) return;
  try {
    await verifyAdministrator(data.session.user);
  } catch (adminError) {
    await raceSupabase.auth.signOut();
    setDashboardVisible(false);
    setMessage(loginMessage, adminError.message || "Ovaj račun nema administratorski pristup.", "error");
  }
});


$("#forgot-password-button")?.addEventListener("click", async () => {
  const emailInput = $("#admin-email");
  const email = emailInput.value.trim();
  if (!emailInput.reportValidity() || !email) {
    emailInput.focus();
    setMessage(loginMessage, "Prvo unesi e-mail adresu svog administratorskog računa.", "error");
    return;
  }
  const button = $("#forgot-password-button");
  button.disabled = true;
  setMessage(loginMessage, "Slanje linka za promjenu lozinke…");
  const { error } = await raceSupabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname
  });
  button.disabled = false;
  if (error) {
    setMessage(loginMessage, "Link nije poslan. Provjeri postavke e-maila ili pokušaj ponovo.", "error");
    return;
  }
  setMessage(loginMessage, "Ako račun postoji, poslan je link za postavljanje nove lozinke.", "success");
});

recoveryForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = String(new FormData(recoveryForm).get("password") || "");
  if (password.length < 10) {
    setMessage(loginMessage, "Nova lozinka mora imati najmanje 10 znakova.", "error");
    return;
  }
  const button = recoveryForm.querySelector('button[type="submit"]');
  button.disabled = true;
  const { error } = await raceSupabase.auth.updateUser({ password });
  button.disabled = false;
  if (error) {
    setMessage(loginMessage, "Lozinku nije moguće promijeniti: " + error.message, "error");
    return;
  }
  await raceSupabase.auth.signOut();
  recoveryPanel.hidden = true;
  loginForm.hidden = false;
  recoveryForm.reset();
  setMessage(loginMessage, "Lozinka je promijenjena. Sada se prijavi novom lozinkom.", "success");
});

raceSupabase.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") {
    setDashboardVisible(false);
    loginForm.hidden = true;
    recoveryPanel.hidden = false;
    setMessage(loginMessage, "Unesi novu lozinku za administratorski račun.", "success");
  }
  if (event === "SIGNED_OUT") { if(inactivityTimer)clearTimeout(inactivityTimer);
    $("#login-button").disabled = false;
    currentUser = null;
    setDashboardVisible(false);
    if (loginForm) loginForm.hidden = false;
    if (recoveryPanel) recoveryPanel.hidden = true;\n    if ($("#login-mfa-panel")) $("#login-mfa-panel").hidden = true;\n    pendingAdminMfaUser=null; pendingAdminMfaChallenge=null;
  }
});
