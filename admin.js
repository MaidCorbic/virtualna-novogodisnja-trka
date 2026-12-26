import { raceSupabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-client.js";

const $ = (selector) => document.querySelector(selector);

// Capture the recovery callback before Supabase Auth processes and cleans the URL fragment.
const recoveryCallbackInUrl = /type=recovery|[?&]code=/i.test(window.location.hash + window.location.search);

const adminThemeButton = $("#admin-theme-toggle");
function setAdminTheme(theme) {
  const dark = theme === "dark";
  document.documentElement.dataset.adminTheme = dark ? "dark" : "light";
  if (adminThemeButton) {
    adminThemeButton.textContent = dark ? "Uključi svijetlu temu" : "Uključi tamnu temu";
    adminThemeButton.setAttribute("aria-pressed", String(dark));
    adminThemeButton.setAttribute("aria-label", dark ? "Uključi svijetlu temu" : "Uključi tamnu temu");
    if (dark) {
      adminThemeButton.style.setProperty("background", "#2e3d4d", "important");
      adminThemeButton.style.setProperty("background-color", "#2e3d4d", "important");
      adminThemeButton.style.setProperty("background-image", "none", "important");
      adminThemeButton.style.setProperty("transition", "none", "important");
      adminThemeButton.style.setProperty("border-color", "#455a70", "important");
      adminThemeButton.style.setProperty("color", "#eaf2f8", "important");
    } else {
      adminThemeButton.style.setProperty("background", "#f8fafc", "important");
      adminThemeButton.style.setProperty("background-color", "#f8fafc", "important");
      adminThemeButton.style.setProperty("background-image", "none", "important");
      adminThemeButton.style.setProperty("transition", "none", "important");
      adminThemeButton.style.setProperty("border-color", "#cbd5e1", "important");
      adminThemeButton.style.setProperty("color", "#34495e", "important");
    }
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
let adminPermissions = {};
let assignableAdmins = [];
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

const ADMIN_HIDDEN_SECTIONS_KEY="race-admin-hidden-sections-v1";
function readHiddenAdminSections(){
 try{const value=JSON.parse(localStorage.getItem(ADMIN_HIDDEN_SECTIONS_KEY)||"[]");return new Set(Array.isArray(value)?value.filter(x=>typeof x==="string"):[]);}
 catch{return new Set();}
}
function saveHiddenAdminSections(hidden){
 try{localStorage.setItem(ADMIN_HIDDEN_SECTIONS_KEY,JSON.stringify([...hidden]));}
 catch{setMessage(dashboardMessage,"Preglednik ne dozvoljava pamćenje skrivenih sekcija.","error");}
}
function initAdminSectionVisibility(){
 const root=$("#dashboard");if(!root)return;
 const hidden=readHiddenAdminSections();
 const sections=[...root.querySelectorAll("section[id]")].filter(section=>section.id!=="dashboard"&&section.querySelector(":scope > .section-heading"));
 for(const section of sections){
  const heading=section.querySelector(":scope > .section-heading");
  let actions=heading.querySelector(":scope > .admin-section-heading-actions");
  if(!actions){actions=element("div","admin-section-heading-actions");heading.append(actions);}
  let button=actions.querySelector(".admin-section-hide-button");
  if(!button){
   button=element("button","admin-section-hide-button","Sakrij");
   button.type="button";actions.append(button);
   button.addEventListener("click",()=>{
    const current=readHiddenAdminSections();
    if(current.has(section.id)){
     current.delete(section.id);saveHiddenAdminSections(current);
     section.hidden=false;delete section.dataset.adminUserHidden;
    }else{
     current.add(section.id);saveHiddenAdminSections(current);
     section.dataset.adminUserHidden="true";section.hidden=true;
    }
    updateHiddenAdminSectionsBar();
   });
  }
  const isHidden=hidden.has(section.id);
  if(isHidden){section.dataset.adminUserHidden="true";section.hidden=true;}
  else if(section.dataset.adminUserHidden==="true"){delete section.dataset.adminUserHidden;section.hidden=false;}
  button.textContent=isHidden?"Prikaži":"Sakrij";
  button.setAttribute("aria-label",(isHidden?"Prikaži":"Sakrij")+" sekciju "+(heading.querySelector("h2")?.textContent||section.id));
 }
 let bar=$("#admin-hidden-sections-bar");
 if(!bar){
  bar=element("div","admin-hidden-sections-bar");bar.id="admin-hidden-sections-bar";
  const copy=element("p","","Skrivene sekcije možeš vratiti pojedinačno ili sve odjednom.");
  const list=element("div","admin-hidden-sections-list");list.id="admin-hidden-sections-list";
  const show=element("button","button button-quiet","Prikaži sve");show.type="button";show.id="admin-show-hidden-sections";
  show.addEventListener("click",()=>{
   const current=readHiddenAdminSections();
   for(const id of current){const section=document.getElementById(id);if(section?.dataset.adminUserHidden==="true"){section.hidden=false;delete section.dataset.adminUserHidden;const toggle=section.querySelector(".admin-section-hide-button");if(toggle){toggle.textContent="Sakrij";toggle.setAttribute("aria-label","Sakrij sekciju "+(section.querySelector("h2")?.textContent||id));}}}
   saveHiddenAdminSections(new Set());updateHiddenAdminSectionsBar();
  });
  bar.append(copy,list,show);
  const dashboardHeading=root.querySelector(":scope > .dashboard-heading");
  if(dashboardHeading)dashboardHeading.insertAdjacentElement("afterend",bar);
 }
 updateHiddenAdminSectionsBar();
}
function updateHiddenAdminSectionsBar(){
 const bar=$("#admin-hidden-sections-bar"),list=$("#admin-hidden-sections-list");if(!bar||!list)return;
 const hidden=readHiddenAdminSections();
 const valid=[...hidden].filter(id=>document.getElementById(id)?.dataset.adminUserHidden==="true");
 bar.hidden=valid.length===0;list.replaceChildren();
 for(const id of valid){
  const section=document.getElementById(id),name=section?.querySelector("h2")?.textContent?.trim()||id;
  const button=element("button","admin-section-restore-button","Prikaži "+name);button.type="button";
  button.addEventListener("click",()=>{
   const current=readHiddenAdminSections();current.delete(id);saveHiddenAdminSections(current);
   if(section){section.hidden=false;delete section.dataset.adminUserHidden;const toggle=section.querySelector(".admin-section-hide-button");if(toggle){toggle.textContent="Sakrij";toggle.setAttribute("aria-label","Sakrij sekciju "+name);}}
   updateHiddenAdminSectionsBar();
  });
  list.append(button);
 }
 const all=$("#admin-show-hidden-sections");if(all)all.hidden=valid.length<2;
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


const ADMIN_PAGE_SIZE = window.matchMedia("(max-width: 700px)").matches ? 12 : 25;
let participantPage = 0, activityPage = 0, contactPage = 0;
let participantTotal=0,activityTotal=0,contactTotal=0,dashboardSummary={},activitySummary={},activitySummaryUnavailable=false;
let auditLogs = [], auditAvailable = true, checklistItems = [], checklistAvailable = true;

function withOffsetLimit(query, offset, limit) {
  if (!query || typeof query.range !== "function" || !Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1) {
    throw new Error("Upit nije moguće pripremiti za paginaciju.");
  }
  // Use the public Supabase/PostgREST API instead of reaching into query.url internals.
  return query.range(offset, offset + limit - 1);
}

async function fetchAllRows(queryFactory, pageSize = 500) {
  const rows = [];
  for (let offset = 0; ; offset += pageSize) {
    const query = withOffsetLimit(queryFactory(), offset, pageSize);
    const { data, error } = await query;
    if (error) return { data: null, error };
    const page = Array.isArray(data) ? data : [];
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
    if (/^[\s\\u0000-\\u001f]*[=+@-]/.test(safe)) safe = "'" + safe;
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
    const status = $("#audit-status");
    if (status) status.textContent = "Zapis radnje nije sačuvan: " + (error.message || "provjeri vezu i ovlasti").slice(0,240) + ". Evidencija će ostati dostupna za novi pokušaj.";
    return;
  }
  await loadAuditLog();
}

async function loadAuditLog() {
  const section=$("#admin-audit");if(!adminCan("audit.read")){if(section)section.hidden=true;return;}if(section)section.hidden=false;
  const status = $("#audit-status");
  if (!auditAvailable) { if (status) status.textContent = "Evidencija nije aktivna. Potrebna je migracija admin_control_centre."; return; }
  const { data, error } = await raceSupabase.from("admin_audit_logs")
    .select("id,actor_email,action,entity_type,entity_id,summary,metadata,created_at")
    .order("created_at", { ascending: false }).limit(100);
  if (error) {
    if (status) status.textContent = "Historija trenutno nije dostupna: " + (error.message || "provjeri vezu i ovlasti").slice(0,240) + ". Pokušaj ponovo.";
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
  const from = $("#audit-date-from")?.value || "", to = $("#audit-date-to")?.value || "";
  const rows = auditLogs.filter(item => {
    const haystack = [item.actor_email,item.action,item.entity_type,item.entity_id,item.summary,JSON.stringify(item.metadata||{})].filter(Boolean).join(" ").toLocaleLowerCase("bs");
    const day = String(item.created_at||"").slice(0,10);
    return (filter === "all" || item.entity_type === filter) && haystack.includes(query) && (!from || day >= from) && (!to || day <= to);
  });
  const status=$("#audit-status");if(status)status.textContent="Prikaz "+rows.length+" od "+auditLogs.length+" učitanih radnji · posljednjih 100 zapisa iz baze.";
  body.replaceChildren();
  if (!rows.length) {
    const tr = document.createElement("tr"), td = cell(auditAvailable ? "Još nema evidentiranih radnji ili nema rezultata pretrage." : "Historija će biti dostupna nakon aktiviranja migracije.", "empty-cell");
    td.colSpan = 4; tr.append(td); body.append(tr); return;
  }
  for (const item of rows) {
    const tr = document.createElement("tr");
    const area = ({participant:"Učesnik",activity:"Aktivnost",message:"Poruka",checklist:"Kontrolna lista"})[item.entity_type] || item.entity_type;
    const description=element("div","audit-description");description.append(element("strong","",item.summary||item.action));description.append(element("small","secondary-cell","Radnja: "+item.action+" · ID zapisa: "+(item.entity_id||"—")));const meta=item.metadata||{};if(Object.keys(meta).length){const detail=element("details","audit-metadata");detail.append(element("summary","","Detalji promjene"),element("pre","",JSON.stringify(meta,null,2)));description.append(detail);}tr.append(cell(formatDate(item.created_at,true)),cell(item.actor_email || "Administrator"),cell(area),cell(description));
    setResponsiveCellLabels(tr,["Datum i vrijeme","Administrator","Oblast","Opis radnje"]); body.append(tr);
  }
}

async function loadChecklist() {
  const section=$("#admin-checklist");if(!adminCan("is_super_admin")){if(section)section.hidden=true;return;}if(section)section.hidden=false;
  const list = $("#admin-checklist-list");
  if (!list) return;
  const { data, error } = await raceSupabase.from("admin_event_checklist")
    .select("task_key,label,completed,updated_at,updated_by").order("task_key");
  if (error) {
    $("#checklist-progress").textContent = "Privremeno nedostupna";
    list.replaceChildren(element("p","empty-state","Kontrolna lista trenutno nije dostupna: " + (error.message || "provjeri vezu i ovlasti") + ". Pokušaj osvježiti sekciju."));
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

function renderAnalytics(){
 const rh=$("#analytics-registration-chart"),ah=$("#analytics-activity-chart");if(!rh||!ah)return;rh.replaceChildren();ah.replaceChildren();
 const daily=Array.isArray(dashboardSummary.registration_daily)?dashboardSummary.registration_daily:[];
 const dm=new Map(daily.map(x=>[String(x.day).slice(0,10),Number(x.count)||0])),days=[];
 for(let n=13;n>=0;n--){const d=new Date();d.setDate(d.getDate()-n);const key=dateKeyInTuzla(d.toISOString());days.push({key,label:new Intl.DateTimeFormat("bs-BA",{day:"2-digit",month:"2-digit",timeZone:"Europe/Sarajevo"}).format(d),count:dm.get(key)||0});}
 const max=Math.max(1,...days.map(x=>x.count));for(const d of days){const bar=element("div","chart-bar");bar.title=d.label+": "+d.count+" prijava";bar.append(element("span","chart-value",String(d.count)));const track=element("div","chart-track"),fill=element("i","chart-fill");fill.style.height=Math.max(d.count?5:2,d.count/max*100)+"%";track.append(fill);bar.append(track,element("small","",d.label));rh.append(bar);}
 const types=Array.isArray(dashboardSummary.activity_by_type)?dashboardSummary.activity_by_type:[],maxKm=Math.max(1,...types.map(x=>Number(x.km)||0));
 if(!types.length)ah.append(element("p","empty-state","Još nema odobrenih aktivnosti."));
 for(const x of types){const row=element("div","chart-horizontal-row");row.append(element("span","chart-horizontal-label",activityLabels[x.type]||x.type));const track=element("div","chart-horizontal-track"),fill=element("i","chart-horizontal-fill");fill.style.width=Math.max(2,Number(x.km)/maxKm*100)+"%";track.append(fill);row.append(track,element("strong","chart-horizontal-value",new Intl.NumberFormat("bs-BA",{maximumFractionDigits:1}).format(Number(x.km))+" km"));ah.append(row);}
 $("#analytics-summary").textContent=Number(dashboardSummary.participants_total||0)+" prijava · "+Number(dashboardSummary.participants_approved||0)+" odobrenih učesnika · "+new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(Number(dashboardSummary.approved_km||0))+" odobrenih km · "+Number(dashboardSummary.finishers||0)+" učesnika s ostvarenim minimumom.";
}

async function openParticipantDetails(participant) {
  const dialog=$("#participant-detail-dialog"),content=$("#participant-detail-content");
  if(!dialog||!content)return;
  content.replaceChildren();$("#participant-detail-title").textContent=participant.full_name||"Detalji učesnika";
  const {data:itemsData,error:itemsError}=await fetchAllRows(()=>raceSupabase.from("activity_submissions").select("id,participant_id,activity_type,distance_km,activity_date,proof_object_path,photo_object_path,participant_note,review_status,review_note,reviewed_at,created_at,submission_method,source_provider,source_activity_id,source_athlete_id,duration_seconds").eq("participant_id",participant.id).order("activity_date",{ascending:false}));
  if(itemsError){setMessage(dashboardMessage,"Historija aktivnosti nije učitana: "+itemsError.message,"error");return;}
  const items=itemsData||[];
  const participantDeadline=participantActivityDeadline(participant);
  const km=items.filter(item=>item.review_status==="approved"&&String(item.activity_date)>=EVENT_START_DATE&&String(item.activity_date)<=participantDeadline).reduce((sum,item)=>sum+Number(item.distance_km||0),0);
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
    if(activity.source_provider==="strava")details.append(element("small","secondary-cell","Izvor: Strava · ID aktivnosti: "+(activity.source_activity_id||"—")+" · Sportista ID: "+(activity.source_athlete_id||"—")));
    else details.append(element("small","secondary-cell","Način prijave: "+(activity.submission_method==="manual"?"Ručni unos":"Dokaz aktivnosti")));
    if(activity.review_note)details.append(element("p","","Napomena organizatora: "+activity.review_note));
    card.append(details);
    for(const [path,label] of [[activity.proof_object_path,"Otvori dokaz"],[activity.photo_object_path,"Otvori fotografiju"]])if(path){const slot=element("div","proof-slot");const btn=actionButton(label,"secondary",()=>createStorageLink(path,slot,btn,label+" (5 min)"));slot.append(btn);card.append(slot);}
    history.append(card);
  }
  content.append(history);
  const auditTitle=element("h3","participant-history-title","Historija administratorskih odluka");
  const auditHost=element("div","participant-history");
  const {data:auditRows,error:auditError}=await raceSupabase.from("admin_audit_logs").select("actor_email,action,summary,metadata,created_at").eq("entity_type","participant").eq("entity_id",String(participant.id)).order("created_at",{ascending:false}).limit(30);
  if(auditError||!(auditRows||[]).length)auditHost.append(element("p","empty-state","Nema dodatnih evidentiranih odluka."));
  else for(const item of auditRows){const row=element("article","participant-history-item");row.append(element("strong","",item.summary),element("small","",formatDate(item.created_at,true)+" · "+(item.actor_email||"Administrator")));const meta=item.metadata||{};if(meta.before||meta.after)row.append(element("small","", "Prije: "+JSON.stringify(meta.before||{})+" · Nakon: "+JSON.stringify(meta.after||{})));auditHost.append(row);}
  content.append(auditTitle,auditHost);

  if (adminCan("activities.submit_manual")) {
    const section=element("section","admin-manual-activity");
    section.append(element("h3","participant-history-title","Ručni unos aktivnosti"));
    section.append(element("p","table-footnote","Unos se evidentira direktno za ovog trkača i automatski čeka pregled organizatora."));
    const form=element("form","admin-manual-activity-form");
    const typeLabel=element("label","","Vrsta aktivnosti");
    const type=element("select","");type.name="activity_type";type.required=true;
    for(const [value,label] of Object.entries(activityLabels))type.add(new Option(label,value));
    typeLabel.append(type);
    const distanceLabel=element("label","","Udaljenost (km)");
    const distance=element("input","");distance.name="distance_km";distance.type="number";distance.min="0.01";distance.max="1000";distance.step="0.01";distance.inputMode="decimal";distance.required=true;distanceLabel.append(distance);
    const durationLabel=element("label","","Trajanje aktivnosti (obavezno za trčanje i hodanje)");
    const duration=element("input","");duration.name="duration";duration.type="text";duration.inputMode="text";duration.placeholder="MM:SS ili HH:MM:SS";duration.autocomplete="off";duration.pattern="([0-9]{1,3}:)?[0-5]?[0-9]:[0-5][0-9]";durationLabel.append(duration);
    const syncDurationRequirement=()=>{const required=["running","walking"].includes(type.value);duration.required=required;durationLabel.hidden=!required;};
    type.addEventListener("change",syncDurationRequirement);syncDurationRequirement();
    const dateLabel=element("label","","Datum aktivnosti");
    const date=element("input","");date.name="activity_date";date.type="date";date.required=true;date.value=dateKeyInTuzla(new Date().toISOString());dateLabel.append(date);
    const noteLabel=element("label","admin-manual-activity-note","Napomena (opcionalno)");
    const note=element("textarea","");note.name="participant_note";note.rows=2;note.maxLength=500;note.placeholder="Napomena organizatora…";noteLabel.append(note);
    const submit=element("button","button button-primary","Sačuvaj ručni unos");submit.type="submit";
    const status=element("p","status-message");status.setAttribute("role","status");status.setAttribute("aria-live","polite");
    form.append(typeLabel,distanceLabel,durationLabel,dateLabel,noteLabel,submit,status);
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      if(submit.disabled||!form.reportValidity())return;
      if(!adminCan("activities.submit_manual")){setMessage(status,"Nemaš dozvolu za ručni unos aktivnosti.","error");return;}
      submit.disabled=true;setMessage(status,"Čuvanje aktivnosti…");
      try{
        const requestId=crypto.randomUUID();
        const {data,error}=await raceSupabase.functions.invoke("admin-submit-activity",{body:{
          participant_id:participant.id,activity_type:type.value,distance_km:Number(distance.value),duration:duration.value.trim(),
          activity_date:date.value,participant_note:note.value.trim(),submission_request_id:requestId
        }});
        if(error)throw error;
        if(!data?.success||!data?.submission_id)throw new Error(data?.error||"Serverska potvrda unosa nije vraćena.");
        await writeAuditLog("admin_manual_activity_created","activity",data.submission_id,"Administrator je ručno evidentirao aktivnost za trkača",{
          participant_id:participant.id,participant_code:participant.participant_code,distance_km:Number(distance.value),
          activity_type:type.value,activity_date:date.value,duration:duration.value.trim()||null
        });
        setMessage(status,"Aktivnost je zaprimljena i čeka pregled organizatora.","success");
        form.reset();date.value=dateKeyInTuzla(new Date().toISOString());
        await openParticipantDetails(participant);
        await loadParticipantsPage();await loadActivitiesPage();await loadDashboardSummary();renderStats();
      }catch(error){setMessage(status,"Unos nije sačuvan: "+(error?.message||"greška u vezi"),"error");}
      finally{submit.disabled=false;}
    });
    section.append(form);content.append(section);
  }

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
const ADMIN_IDLE_LIMIT_MS=12*60*60*1000;
async function recordSecurityEvent(eventType,details={}){if(!currentUser)return;try{await raceSupabase.from("admin_security_events").insert({actor_id:currentUser.id,actor_email:currentUser.email||null,event_type:eventType,details});}catch{}}
async function markAdminNotificationRead(id){
 const {error}=await raceSupabase.from("admin_notifications").update({read_at:new Date().toISOString()}).eq("id",id).is("read_at",null);
 if(error){setMessage(dashboardMessage,"Obavijest nije označena kao pročitana: "+error.message,"error");return false;}
 return true;
}
async function markAllAdminNotificationsRead(){
 const button=$("#notifications-mark-all-read");
 if(button){button.disabled=true;button.textContent="Ažuriranje…";}
 const {error}=await raceSupabase.from("admin_notifications").update({read_at:new Date().toISOString()}).is("read_at",null);
 if(error){setMessage(dashboardMessage,"Nije moguće označiti sve obavijesti: "+error.message,"error");}
 else{setMessage(dashboardMessage,"Sve obavijesti su označene kao pročitane.","success");await loadAdminNotifications();}
 if(button){button.disabled=false;button.textContent="Pročitaj sve";}
}
async function loadAdminNotifications(){
 const host=$("#admin-notification-list");if(!host)return;
 const {data,error}=await raceSupabase.from("admin_notifications").select("id,event_type,title,message,entity_type,entity_id,read_at,created_at").order("created_at",{ascending:false}).limit(60);
 if(error){host.replaceChildren(element("p","empty-state","Centar obavijesti nije dostupan. Provjeri migraciju."));$("#notification-count").textContent="Nedostupno";return;}
 notificationRows=data||[];
 const unread=notificationRows.filter(x=>!x.read_at).length;
 $("#notification-count").textContent=unread+" nepročitanih · "+notificationRows.length+" ukupno";
 const bulk=$("#notifications-mark-all-read");if(bulk)bulk.disabled=unread===0;
 host.replaceChildren();
 if(!notificationRows.length){host.append(element("p","empty-state","Trenutno nema novih obavijesti."));return;}
 for(const item of notificationRows){
  const row=element("article","notification-item notification-kind-"+String(item.event_type||"general").toLowerCase().replace(/[^a-z0-9_-]/g,"-")+(item.read_at?" is-read":""));
  const copy=element("div","notification-copy"),controls=element("div","notification-actions");
  copy.append(element("span","notification-type",String(item.event_type||"OBAVIJEST").replace(/_/g," ")),element("strong","",item.title),element("p","",item.message),element("small","",formatDate(item.created_at,true)));
  if(!item.read_at){
   const mark=actionButton("Pročitano","secondary",async()=>{mark.disabled=true;if(await markAdminNotificationRead(item.id))await loadAdminNotifications();else mark.disabled=false;});
   mark.setAttribute("aria-label","Označi obavijest kao pročitanu");controls.append(mark);
  }else controls.append(element("span","notification-read-label","Pročitano"));
  const jump=actionButton("Otvori","",()=>{const target=item.entity_type==="participant"?"#admin-participants":item.entity_type==="activity"?"#admin-activities":"#admin-messages";document.querySelector(target)?.scrollIntoView({behavior:"smooth",block:"start"});});
  controls.append(jump);row.append(copy,controls);host.append(row);
 }
}

async function loadEmailOutbox(){
 const section=$("#admin-email-center"),body=$("#email-outbox-body"),summary=$("#email-outbox-summary");if(!body||!summary)return;if(!adminCan("is_super_admin")){if(section)section.hidden=true;return;}if(section)section.hidden=false;
 const {data,error}=await raceSupabase.from("email_outbox").select("id,template_key,recipient_email,recipient_name,status,attempts,last_error,created_at,sent_at").order("created_at",{ascending:false}).limit(60);
 if(error){summary.textContent="Red e-mailova nije dostupan. Provjeri migraciju.";body.replaceChildren();return;}
 emailOutboxRows=data||[];const count=s=>emailOutboxRows.filter(x=>x.status===s).length;summary.textContent=count("queued")+" na čekanju · "+count("sent")+" poslano · "+count("failed")+" neuspješno";body.replaceChildren();
 const names={registration_received:"Potvrda prijave",activity_received:"Potvrda aktivnosti",registration_approved:"Prijava odobrena",registration_rejected:"Prijava odbijena",activity_approved:"Aktivnost odobrena",activity_rejected:"Aktivnost odbijena"};
 if(!emailOutboxRows.length){const tr=document.createElement("tr"),td=cell("Red je prazan.","empty-cell");td.colSpan=4;tr.append(td);body.append(tr);return;}
 for(const x of emailOutboxRows){const tr=document.createElement("tr"),person=element("div","");person.append(element("strong","",x.recipient_name||"Učesnik"),element("small","secondary-cell",x.recipient_email));const status=element("div","");status.append(element("span","status-pill status-"+(x.status==="sent"?"approved":x.status==="failed"?"rejected":"pending"),({queued:"Na čekanju",sent:"Poslano",failed:"Neuspješno"})[x.status]||x.status));if(x.last_error)status.append(element("small","secondary-cell",x.last_error));const action=element("div","row-actions");if(x.status==="failed"){action.append(actionButton("Pokušaj ponovo","secondary",async()=>{const {error:retryError}=await raceSupabase.from("email_outbox").update({status:"queued",last_error:null,updated_at:new Date().toISOString()}).eq("id",x.id).eq("status","failed");if(retryError){setMessage(dashboardMessage,"E-mail nije vraćen u red: "+retryError.message,"error");return;}await loadEmailOutbox();}));}
 tr.append(cell(person),cell(names[x.template_key]||x.template_key),cell(status),cell(x.attempts+" pokušaja · "+formatDate(x.sent_at||x.created_at,true)),cell(action));setResponsiveCellLabels(tr,["Primalac","Predložak","Status dostave","Pokušaji / vrijeme","Radnja"]);body.append(tr);}
}
let systemHealthRunId=0;
function healthValue(value){return value===null||value===undefined||value===""?"—":String(value);}
function healthMetric(label,value){
 const item=element("div","health-metric");
 item.append(element("span","health-metric-label",label),element("strong","health-metric-value",healthValue(value)));
 return item;
}
async function loadSystemHealth(){
 const section=$("#admin-system-health"),host=$("#admin-health-grid"),button=$("#system-health-refresh"),note=$("#system-health-note"),metricsHost=$("#admin-health-metrics");
 if(!host)return;
 if(!adminCan("system.read")){if(section)section.hidden=true;return;}
 if(section)section.hidden=false;
 const runId=++systemHealthRunId;
 if(button){button.disabled=true;button.dataset.originalLabel=button.textContent;button.textContent="Provjera u toku…";}
 host.replaceChildren(element("p","empty-state","Provjeravam dostupnost servisa…"));
 if(metricsHost)metricsHost.replaceChildren(element("p","health-metrics-loading","Učitavam operativne metrike…"));
 const checks=[
  ["Učesnici",()=>raceSupabase.from("participants").select("id",{count:"exact",head:true})],
  ["Aktivnosti",()=>raceSupabase.from("activity_submissions").select("id",{count:"exact",head:true})],
  ["Kontakt inbox",()=>raceSupabase.from("contact_messages").select("id",{count:"exact",head:true})],
  ["Obavijesti",()=>raceSupabase.from("admin_notifications").select("id",{count:"exact",head:true})],
  ["E-mail red",()=>raceSupabase.from("email_outbox").select("id",{count:"exact",head:true})],
  ["Sigurnosni dnevnik",()=>raceSupabase.from("admin_security_events").select("id",{count:"exact",head:true})]
 ];
 const tableResults=await Promise.all(checks.map(async([label,run])=>{
  try{const result=await run();return{label,ok:!result.error,count:result.count??null,detail:result.error?.message||"Tabela je dostupna"};}
  catch(error){return{label,ok:false,count:null,detail:error?.message||"Provjera nije uspjela"};}
 }));
 let mfaText="MFA status nije dostupan",mfaCurrentLevel="aal1";
 try{
  const {data,error}=await raceSupabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if(error)throw error;
  const current=data?.currentLevel||"aal1",next=data?.nextLevel||current;
  mfaCurrentLevel=current;
  mfaText=current==="aal2"?"Aktivna MFA sesija (AAL2)":next==="aal2"?"MFA je konfigurisan; sesija čeka AAL2":"MFA nije aktiviran";
 }catch(error){mfaText="MFA provjera nije uspjela: "+(error?.message||"nepoznata greška");}
 const mfaStatus=$("#admin-mfa-status");if(mfaStatus)mfaStatus.textContent=mfaText;
 const posture=$("#security-posture-grid");
 if(posture){
  posture.replaceChildren();
  const items=[
   {label:"MFA zaštita",value:mfaText,good:mfaCurrentLevel==="aal2",detail:"TOTP faktor i nivo potvrde trenutne sesije."},
   {label:"Automatska odjava",value:"Aktivna",good:true,detail:"Sesija se zatvara nakon 12 sati neaktivnosti."},
   {label:"Prijavljeni račun",value:currentUser?.email||"Administrator",good:!!currentUser,detail:"Identitet potvrđen kroz administratorsku autorizaciju."}
  ];
  for(const item of items){const card=element("article","security-posture-card");card.append(element("span","security-posture-kicker",item.good?"ZAŠTITA AKTIVNA":"POTREBNA PAŽNJA"),element("strong","",item.label),element("p","",item.value),element("small","",item.detail));card.classList.toggle("is-warning",!item.good);posture.append(card);}
  const enroll=$("#mfa-enroll-button");if(enroll){enroll.textContent=mfaCurrentLevel==="aal2"?"MFA je aktivan":"Postavi MFA";enroll.disabled=mfaCurrentLevel==="aal2";}
 }
 const rpcChecks=await Promise.all([
  ["Javna statistika",()=>raceSupabase.rpc("get_public_event_stats")],
  ["Javni imenik učesnika",()=>raceSupabase.rpc("get_public_approved_participants")]
 ].map(async([label,run])=>{try{const {error}=await run();return{label,ok:!error,detail:error?.message||"RPC odgovara"};}catch(error){return{label,ok:false,detail:error?.message||"Provjera nije uspjela"};}}));
 let storageResult;
 try{const {error}=await raceSupabase.storage.from("activity-proofs").list("",{limit:1});storageResult={label:"Privatno spremište dokaza",ok:!error,detail:error?.message||"Privatni bucket je dostupan"};}
 catch(error){storageResult={label:"Privatno spremište dokaza",ok:false,detail:error?.message||"Provjera nije uspjela"};}
 let metrics=null,metricsError=null;
 try{const result=await raceSupabase.rpc("admin_control_centre_metrics");metrics=result.data;metricsError=result.error;}
 catch(error){metricsError=error;}
 if(runId!==systemHealthRunId)return;
 const allResults=[...tableResults,...rpcChecks,storageResult];
 host.replaceChildren();
 for(const item of allResults){
  const card=element("article","health-item");
  card.append(element("span","health-indicator "+(item.ok?"is-ok":"is-error"),item.ok?"DOSTUPNO":"GREŠKA"),element("strong","",item.label),element("small","",item.ok?(item.count===null||item.count===undefined?item.detail:"Veza uspješna · "+item.count+" zapisa"):item.detail));
  host.append(card);
 }
 const mfaCard=element("article","health-item");
 const mfaGood=mfaCurrentLevel==="aal2";
 mfaCard.append(element("span","health-indicator "+(mfaGood?"is-ok":"is-warning"),mfaGood?"ZAŠTIĆENO":"PAŽNJA"),element("strong","","MFA / sesija"),element("small","",mfaText));
 host.append(mfaCard);
 if(metricsHost){
  metricsHost.replaceChildren();
  if(metricsError){metricsHost.append(element("p","health-metrics-loading","Operativne metrike nisu dostupne: "+(metricsError.message||"provjeri administratorske dozvole.")));}
  else{
   const m=metrics||{};
   const list=element("div","health-metric-list");
   [
    ["Učesnici",m.participants],["Aktivnosti",m.activities],["Poruke",m.contacts],
    ["Aktivnosti na čekanju",m.pending_activities],["Neuspjeli e-mailovi",m.failed_emails],
    ["E-mailovi na čekanju",m.queued_emails],["Kandidati za diplome",m.unissued_certificates]
   ].forEach(([label,value])=>list.append(healthMetric(label,value)));
   const cron=m.cron_available===true?"Dostupan":m.cron_available===false?"Nije instaliran":"Nije potvrđen";
   list.append(healthMetric("CRON status",cron));
   metricsHost.append(list);
   const dates=element("p","health-metrics-dates","Najstariji e-mail na čekanju: "+(m.oldest_queued_email_at?formatDate(m.oldest_queued_email_at,true):"—")+" · Posljednja aktivnost: "+(m.latest_activity_at?formatDate(m.latest_activity_at,true):"—"));
   metricsHost.append(dates);
  }
 }
 if(note)note.textContent="Posljednja provjera: "+formatDate(new Date().toISOString(),true)+". Provjere ne zamjenjuju Supabase Security Advisor niti potvrdu tajni i rasporeda u Dashboardu.";
 if(button){button.disabled=false;button.textContent=button.dataset.originalLabel||"Pokreni provjeru";}
}

let pendingMfaFactorId=null;
async function beginMfaEnrollment(){
 const button=$("#mfa-enroll-button"),panel=$("#mfa-enroll-panel");button.disabled=true;setMessage($("#mfa-message"),"Priprema MFA QR koda…");
 try{const {data,error}=await raceSupabase.auth.mfa.enroll({factorType:"totp"});if(error)throw error;pendingMfaFactorId=data.id;$("#mfa-qr-code").src=data.totp.qr_code;$("#mfa-secret").textContent="Rezervni TOTP ključ: "+data.totp.secret+" · Sačuvaj ga na sigurnom mjestu.";panel.hidden=false;setMessage($("#mfa-message"),"Skeniraj QR kod aplikacijom za autentifikaciju, zatim unesi šestocifreni kod.");}
 catch(error){setMessage($("#mfa-message"),"MFA nije moguće postaviti: "+(error.message||"greška"),"error");}finally{button.disabled=false;}
}
async function verifyMfaEnrollment(){
 const code=$("#mfa-verify-code").value.trim();if(!pendingMfaFactorId||!/^\d{6}$/.test(code)){setMessage($("#mfa-message"),"Unesi važeći šestocifreni kod.","error");return;}
 const button=$("#mfa-verify-button");button.disabled=true;try{const {error}=await raceSupabase.auth.mfa.challengeAndVerify({factorId:pendingMfaFactorId,code});if(error)throw error;pendingMfaFactorId=null;$("#mfa-enroll-panel").hidden=true;setMessage($("#mfa-message"),"MFA je uspješno aktiviran za ovaj administratorski račun.","success");await loadSystemHealth();await loadAdminSecurityEvents();await recordSecurityEvent("reauthentication",{method:"totp_mfa_enrollment"});}
 catch(error){setMessage($("#mfa-message"),"Kod nije potvrđen: "+(error.message||"pokušaj ponovo"),"error");}finally{button.disabled=false;}
}
$("#mfa-enroll-button")?.addEventListener("click",beginMfaEnrollment);$("#mfa-verify-button")?.addEventListener("click",verifyMfaEnrollment);

async function loadAdminSecurityEvents(){
 const section=$("#admin-security"),body=$("#admin-security-events");if(!body)return;if(!adminCan("system.read")){if(section)section.hidden=true;return;}if(section)section.hidden=false;const {data,error}=await raceSupabase.from("admin_security_events").select("actor_email,event_type,details,created_at").order("created_at",{ascending:false}).limit(30);body.replaceChildren();
 if(error){const tr=document.createElement("tr"),td=cell("Sigurnosni dnevnik nije dostupan.","empty-cell");td.colSpan=4;tr.append(td);body.append(tr);return;}
 adminSecurityRows=data||[];const names={login:"Prijava",logout:"Odjava",session_timeout:"Automatska odjava",mfa_status:"Provjera MFA",reauthentication:"Ponovna potvrda identiteta",password_recovery:"Oporavak lozinke",mfa_challenge:"MFA provjera",authorization_denied:"Odbijen pristup"};
 if(!adminSecurityRows.length){const tr=document.createElement("tr"),td=cell("Još nema evidentiranih sigurnosnih događaja.","empty-cell");td.colSpan=4;tr.append(td);body.append(tr);return;}
 for(const x of adminSecurityRows){const tr=document.createElement("tr");tr.append(cell(formatDate(x.created_at,true)),cell(x.actor_email||"Administrator"),cell(names[x.event_type]||x.event_type),cell(Object.entries(x.details||{}).map(([key,value])=>key.replace(/_/g," ")+": "+(typeof value==="string"?value:JSON.stringify(value))).join(" · ")||"Bez dodatnih detalja"));setResponsiveCellLabels(tr,["Vrijeme","Administrator","Događaj","Detalji"]);body.append(tr);}
}
async function loadAdminOperations(){
 const results=await Promise.allSettled([loadAdminNotifications(),loadEmailOutbox(),loadSystemHealth(),loadAdminSecurityEvents()]);
 const failed=results.filter(x=>x.status==="rejected");
 if(failed.length)console.warn("Some operations sections did not load.",failed.map(x=>x.reason?.message||x.reason));
}
function resetAdminInactivityTimer(){if(!currentUser)return;if(inactivityTimer)clearTimeout(inactivityTimer);inactivityTimer=setTimeout(async()=>{await recordSecurityEvent("session_timeout",{idle_minutes:720});await raceSupabase.auth.signOut();setMessage(loginMessage,"Sesija je automatski zatvorena nakon 12 sati neaktivnosti.","success");},ADMIN_IDLE_LIMIT_MS);}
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
 const code=$("#login-mfa-code").value.trim();if(!/^\d{6}$/.test(code)||!pendingAdminMfaChallenge){setMessage(loginMessage,"Unesi važeći šestocifreni kod.","error");return;}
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
  await loadAdminPermissions();
  $("#admin-identity").textContent = user.email || "Prijavljeni administrator";
  // Authentication and admin authorization are already verified. Show the panel before loading data
  // so a transient dashboard/query failure cannot sign the administrator back out.
  setDashboardVisible(true);
  startAdminAutoRefresh();
  try {
    await loadDashboard();
  } catch (dashboardError) {
    console.error("Admin dashboard data loading failed after successful authentication.", dashboardError);
    showDashboardLoadError(dashboardError);
  }
  await recordSecurityEvent('login',{user_agent:navigator.userAgent.slice(0,180)});
  resetAdminInactivityTimer();
  return true;
}


let adminAutoRefreshTimer=null,adminRefreshBusy=false;
function isAdminSectionNearViewport(selector,margin=450){
 const section=$(selector);if(!section||section.hidden)return false;
 const rect=section.getBoundingClientRect();return rect.bottom>=-margin&&rect.top<=window.innerHeight+margin;
}
async function refreshAdminQuietly(){
 if(!currentUser||document.hidden||dashboard.hidden||adminRefreshBusy)return;
 const active=document.activeElement;
 if(active&&(/^(INPUT|SELECT|TEXTAREA)$/.test(active.tagName)))return;
 adminRefreshBusy=true;
 try{
  await loadAdminPermissions();
  if(!adminPermissions.is_super_admin&&!Object.entries(adminPermissions).some(([key,value])=>key!=="is_super_admin"&&value===true)){await raceSupabase.auth.signOut();currentUser=null;setDashboardVisible(false);setMessage(loginMessage,"Administratorske ovlasti više nisu aktivne. Prijavi se ponovo nakon provjere pristupa.","error");return;}
  await loadDashboardSummary();await loadAverageRunnerPace();renderStats();await loadWorkQueue();
  const tasks=[];
  if(isAdminSectionNearViewport("#admin-participants"))tasks.push(loadParticipantsPage());
  if(isAdminSectionNearViewport("#admin-activities"))tasks.push(loadActivitiesPage());
  if(isAdminSectionNearViewport("#admin-messages"))tasks.push(loadContactPage());
  if(isAdminSectionNearViewport("#admin-notifications"))tasks.push(loadAdminNotifications());
  if(isAdminSectionNearViewport("#admin-email-center"))tasks.push(loadEmailOutbox());
  if(isAdminSectionNearViewport("#admin-system-health"))tasks.push(loadSystemHealth());
  if(isAdminSectionNearViewport("#admin-security"))tasks.push(loadAdminSecurityEvents());
  if(isAdminSectionNearViewport("#admin-audit"))tasks.push(loadAuditLog());
  if(isAdminSectionNearViewport("#admin-checklist"))tasks.push(loadChecklist());
  if(isAdminSectionNearViewport("#admin-roles"))tasks.push(loadAdminRoleCenter());
  if(isAdminSectionNearViewport("#admin-advanced-analytics"))tasks.push(loadAdvancedAnalytics());
  if(isAdminSectionNearViewport("#admin-quality"))tasks.push(loadQualityCenter());
  if(isAdminSectionNearViewport("#admin-diplomas"))tasks.push(loadDiplomaCenter());
  if(isAdminSectionNearViewport("#admin-clubs"))tasks.push(loadClubCenter());
  if(isAdminSectionNearViewport("#admin-public-notices"))tasks.push(loadPublicNoticeCenter());
  if(isAdminSectionNearViewport("#admin-activities")){tasks.push(loadActivityAppeals());tasks.push(loadActivityTrends());}
  const refreshResults=await Promise.allSettled(tasks);
  const refreshFailures=refreshResults.filter(result=>result.status==="rejected");
  if(refreshFailures.length)console.warn("Some visible admin sections could not be refreshed.",refreshFailures.map(result=>result.reason?.message||result.reason));
  const stamp=$("#admin-last-updated");if(stamp)stamp.textContent="Sažetak osvježen: "+formatDate(new Date().toISOString(),true);
 }catch(error){console.warn("Automatsko osvježavanje nije uspjelo.",error);}
 finally{adminRefreshBusy=false;}
}
function startAdminAutoRefresh(){
 if(adminAutoRefreshTimer)clearInterval(adminAutoRefreshTimer);
 const interval=window.matchMedia("(max-width: 700px)").matches?300000:180000;
 adminAutoRefreshTimer=setInterval(refreshAdminQuietly,interval);
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&currentUser)refreshAdminQuietly();});

function debounce(fn,wait=250){let timer;return(...args)=>{clearTimeout(timer);timer=setTimeout(()=>fn(...args),wait);};}
function showDashboardLoadError(error){setMessage(dashboardMessage,"Podaci nisu učitani: "+(error?.message||"greška u vezi"),"error");}
function safeFilterText(value){return String(value||"").trim().replace(/[^a-zA-Z0-9À-ž\s@._-]/g," ").replace(/\s+/g," ").slice(0,80);}
function buildParticipantsQuery({withCount=false}={}){
 let q=raceSupabase.from("participants").select("id,participant_code,full_name,email,city,country,club_name,age,gender,is_minor,guardian_name,guardian_email,registration_status,achievement_approved,public_name_consent,created_at",{count:withCount?"exact":undefined});
 const status=$("#participant-filter")?.value||"all",age=$("#participant-age-filter")?.value||"all",from=$("#participant-date-from")?.value||"",to=$("#participant-date-to")?.value||"",term=safeFilterText($("#participant-search")?.value);
 if(status!=="all")q=q.eq("registration_status",status);
 const ages={"18–24 godine":[18,24],"25–34 godine":[25,34],"35–44 godine":[35,44],"45–54 godine":[45,54],"55–64 godine":[55,64],"65+ godina":[65,130]};
 if(ages[age])q=q.gte("age",ages[age][0]).lte("age",ages[age][1]);
 if(from)q=q.gte("created_at",from+"T00:00:00+01:00");
 if(to){const next=new Date(to+"T12:00:00Z");next.setUTCDate(next.getUTCDate()+1);q=q.lt("created_at",next.toISOString().slice(0,10)+"T00:00:00+01:00");}
 if(term)q=q.or(["full_name","email","participant_code","city","country","club_name"].map(k=>k+".ilike.%"+term+"%").join(","));
 return q.order("created_at",{ascending:false}).order("id",{ascending:false});
}
async function loadParticipantsPage(){
 const start=participantPage*ADMIN_PAGE_SIZE;
 const {data,error,count}=await withOffsetLimit(buildParticipantsQuery({withCount:true}),start,ADMIN_PAGE_SIZE);
 if(error)throw error;participants=data||[];participantTotal=count||0;
 if(participants.length){
  const ids=participants.map(x=>x.id);
  const {data:stats,error:statsError}=await raceSupabase.rpc("admin_participant_activity_stats",{p_participant_ids:ids});
  if(!statsError){
   const byId=new Map((stats||[]).map(x=>[x.participant_id,x]));
   participants.forEach(x=>{const stat=byId.get(x.id)||{};x._activity_count=Number(stat.activity_count||0);x._approved_km=Number(stat.approved_km||0);});
  }else{
   // Keep the participant table usable if the optional aggregate RPC is temporarily unavailable.
   console.warn("Participant activity aggregate unavailable; using a scoped fallback query.",statsError);
   const fallback=await raceSupabase.from("activity_submissions")
    .select("participant_id,distance_km,review_status,activity_date")
    .in("participant_id",ids).gte("activity_date","2026-12-15").lte("activity_date","2027-01-15");
   if(fallback.error){
    console.warn("Participant activity fallback query failed.",fallback.error);
    participants.forEach(x=>{x._activity_count=null;x._approved_km=null;x._activity_stats_unavailable=true;});
   }else{
    const byId=new Map(participants.map(x=>[x.id,{count:0,km:0}]));
    for(const row of fallback.data||[]){const item=byId.get(row.participant_id);if(!item)continue;item.count++;if(row.review_status==="approved")item.km+=Number(row.distance_km||0);}
    participants.forEach(x=>{const item=byId.get(x.id)||{count:0,km:0};x._activity_count=item.count;x._approved_km=item.km;x._activity_stats_unavailable=false;});
   }
  }
 }
 renderParticipants();
}
async function buildActivitiesQuery({withCount=false}={}){
 const status=$("#activity-filter")?.value||"all",type=$("#activity-type-filter")?.value||"all",assigned=$("#activity-assignment-filter")?.value||"all",from=$("#activity-date-from")?.value||"",to=$("#activity-date-to")?.value||"",term=safeFilterText($("#activity-search")?.value);
 let q=raceSupabase.from("activity_submissions").select("id,participant_id,activity_type,distance_km,activity_date,proof_object_path,photo_object_path,participant_note,review_status,review_note,reviewed_at,created_at,assigned_to,moderation_checklist,moderation_checklist_by,moderation_checklist_at,assigned_at,evidence_review_status,evidence_review_note,evidence_reviewed_at,evidence_fingerprint,submission_method,source_provider,source_activity_id,source_athlete_id,duration_seconds,participants!activity_submissions_participant_id_fkey(full_name,participant_code,country,city,club_name,created_at)",{count:withCount?"exact":undefined});
 if(status!=="all")q=q.eq("review_status",status);if(type!=="all")q=q.eq("activity_type",type);if(assigned==="mine")q=q.eq("assigned_to",currentUser.id);else if(assigned==="unassigned")q=q.is("assigned_to",null);else if(assigned==="assigned")q=q.not("assigned_to","is",null);if(from)q=q.gte("activity_date",from);if(to)q=q.lte("activity_date",to);
 if(term){const {data:matched,error}=await raceSupabase.from("participants").select("id").or(["full_name","participant_code"].map(k=>k+".ilike.%"+term+"%").join(",")).limit(1000);if(error)throw error;const ids=(matched||[]).map(x=>x.id);const ors=["participant_note.ilike.%"+term+"%","activity_type.ilike.%"+term+"%"];const matchingTypes=Object.entries(activityLabels).filter(([,label])=>label.toLocaleLowerCase("bs").includes(term.toLocaleLowerCase("bs"))).map(([key])=>key);if(matchingTypes.length)ors.push("activity_type.in.("+matchingTypes.join(",")+")");if(ids.length)ors.push("participant_id.in.("+ids.join(",")+")");q=q.or(ors.join(","));}
 // Wrap the PostgREST builder: async functions otherwise assimilate its thenable and return query data instead of the builder.
 return { query: q.order("created_at",{ascending:false}).order("id",{ascending:false}) };
}
async function fetchQueryRows(query,pageSize=500){
 const rows=[];for(let offset=0;;offset+=pageSize){const pagedQuery=withOffsetLimit(query,offset,pageSize);const {data,error}=await pagedQuery;if(error)throw error;const page=Array.isArray(data)?data:[];rows.push(...page);if(page.length<pageSize)break;}return rows;
}
async function loadActivitiesPage(){
 if(!adminCan("activities.read")){$("#admin-activities").hidden=true;activities=[];activityTotal=0;return;}$("#admin-activities").hidden=false;
 const status=$("#activity-filter")?.value||"all",type=$("#activity-type-filter")?.value||"all",assigned=$("#activity-assignment-filter")?.value||"all",from=$("#activity-date-from")?.value||"",to=$("#activity-date-to")?.value||"",term=safeFilterText($("#activity-search")?.value);
 const summaryResult=await raceSupabase.rpc("admin_activity_summary",{p_status:status,p_type:type,p_from:from||null,p_to:to||null,p_search:term||null,p_assigned:assigned});
 activitySummaryUnavailable=Boolean(summaryResult.error);
 if(summaryResult.error){console.warn("Activity aggregate unavailable; the filtered table will still load.",summaryResult.error);activitySummary={km:0,pending:0,approved:0};}
 else activitySummary=summaryResult.data||{};
 const {query:q}=await buildActivitiesQuery({withCount:true});
 const {data,error,count}=await withOffsetLimit(q,activityPage*ADMIN_PAGE_SIZE,ADMIN_PAGE_SIZE);
 if(error)throw error;activities=data||[];activityTotal=count||0;
 if(activities.length){
  const {data:flags,error:flagsError}=await raceSupabase.rpc("admin_activity_duplicate_flags",{p_activity_ids:activities.map(x=>x.id)});
  if(flagsError){console.warn("Duplicate flags unavailable; rendering activity rows without duplicate markers.",flagsError);activities.forEach(x=>x.is_duplicate=false);}
  else{const flagMap=new Map((flags||[]).map(x=>[x.activity_id,x.is_duplicate]));activities.forEach(x=>x.is_duplicate=Boolean(flagMap.get(x.id)));}
 }
 renderActivities();
}
async function loadContactPage(){
 if(!adminCan("support.read")){$("#admin-messages").hidden=true;contactMessages=[];contactTotal=0;return;}$("#admin-messages").hidden=false;
 const status=$("#contact-status-filter")?.value||"all",term=safeFilterText($("#contact-message-search")?.value);
 let q=raceSupabase.from("contact_messages").select("id,name,email,subject,message,category,problem_type,attachment_object_path,status,priority,assigned_to,internal_note,created_at",{count:"exact"});
 if(status==="new")q=q.or("status.eq.new,status.is.null");else if(status!=="all")q=q.eq("status",status);
 if(term)q=q.or(["name","email","subject","message","problem_type"].map(k=>k+".ilike.%"+term+"%").join(","));
 const {data,error,count}=await withOffsetLimit(q.order("created_at",{ascending:false}).order("id",{ascending:false}),contactPage*ADMIN_PAGE_SIZE,ADMIN_PAGE_SIZE);
 if(error)throw error;contactMessages=data||[];contactTotal=count||0;renderContactMessages();
}

async function loadAverageRunnerPace(){
 const value=$("#stat-average-pace"),detail=$("#stat-average-pace-detail");
 if(!value)return;
 const {data,error}=await fetchAllRows(()=>raceSupabase.from("activity_submissions")
  .select("distance_km,duration_seconds")
  .eq("review_status","approved")
  .eq("activity_type","running")
  .gte("activity_date",EVENT_START_DATE)
  .lte("activity_date","2027-01-15")
  .gt("distance_km",0)
  .gt("duration_seconds",0));
 if(error)throw error;
 const runs=(data||[]).filter(row=>Number(row.distance_km)>0&&Number(row.duration_seconds)>0);
 const kilometres=runs.reduce((sum,row)=>sum+Number(row.distance_km),0);
 const seconds=runs.reduce((sum,row)=>sum+Number(row.duration_seconds),0);
 if(!runs.length||!kilometres||!seconds){
  value.textContent="—";
  if(detail)detail.textContent="Nema dovoljno odobrenih podataka o trčanju";
  return;
 }
 const pace=Math.round(seconds/kilometres),minutes=Math.floor(pace/60),remaining=pace%60;
 value.textContent=minutes+":"+String(remaining).padStart(2,"0")+" min/km";
 if(detail)detail.textContent=runs.length+" odobrenih trkačkih aktivnosti · ponderisani prosjek";
}

async function loadDashboardSummary(){
 const {data,error}=await raceSupabase.rpc("admin_dashboard_summary");if(error)throw error;dashboardSummary=data||{};
 try{await loadAverageRunnerPace();}catch(paceError){console.warn("Average running pace could not be refreshed.",paceError);}
}


const EVENT_START_DATE="2026-12-15", EVENT_END_DATE="2027-01-03";
function participantActivityDeadline(participant) {
 const registeredOn=String(participant?.created_at||"").slice(0,10);
 return registeredOn>="2027-01-04"?"2027-01-15":EVENT_END_DATE;
}
let clubCenterRows=[], diplomaCenterRows=[], qualityCenterRows=[];
let qualityPage=0,qualityTotal=0;
const QUALITY_PAGE_SIZE=100;
async function loadWorkQueue(){
 const host=$("#admin-work-grid");if(!host)return;
 let failedEmailsCount=null;
 if(adminCan("is_super_admin")){
  const {count,error}=await raceSupabase.from("email_outbox").select("id",{count:"exact",head:true}).eq("status","failed");
  if(error)throw error;
  failedEmailsCount=count||0;
 }
 const items=[
  {label:"Registracije na čekanju",count:Number(dashboardSummary.participants_pending||0),target:"#admin-participants",hint:"Pregledaj nove prijave"},
  {label:"Aktivnosti na čekanju",count:Number(dashboardSummary.activities_pending||0),target:"#admin-activities",hint:"Provjeri dokaze i kilometražu"},
  {label:"Nove poruke",count:Number(dashboardSummary.contact_new||0),target:"#admin-messages",hint:"Odgovori na upite učesnika"}
 ];
 if(failedEmailsCount!==null)items.push({label:"Neuspješni e-mailovi",count:failedEmailsCount,target:"#admin-email-center",hint:"Provjeri dostavu i ponovi slanje"});
 if(adminCan("diplomas.manage"))items.push({label:"Diplome za odobrenje",count:diplomaCenterRows.filter(x=>!x.achievement_approved).length,target:"#admin-diplomas",hint:"Učesnici koji ispunjavaju uslov za diplomu"});
 host.replaceChildren();
 for(const item of items){const card=element("button","work-queue-card");card.type="button";card.append(element("strong","work-queue-count",String(item.count)),element("span","work-queue-label",item.label),element("small","",item.hint));card.addEventListener("click",()=>document.querySelector(item.target)?.scrollIntoView({behavior:"smooth",block:"start"}));host.append(card);}
 const updated=$("#work-queue-updated");if(updated)updated.textContent="Ažurirano: "+formatDate(new Date().toISOString(),true);
}
async function loadClubCenter(){
 const body=$("#club-center-body");if(!body)return;
 const {data,error}=await raceSupabase.rpc("admin_club_stats");if(error)throw error;
 clubCenterRows=(data||[]).map(g=>({name:g.name,members:Number(g.members||0),km:Number(g.km||0),countries:g.countries||""})).sort((a,b)=>b.members-a.members||b.km-a.km||a.name.localeCompare(b.name,"bs"));
 body.replaceChildren();$("#club-center-count").textContent=clubCenterRows.length+" klubova";
 if(!clubCenterRows.length){const tr=document.createElement("tr"),td=cell("Još nema odobrenih učesnika koji su naveli sportski klub.","empty-cell");td.colSpan=5;tr.append(td);body.append(tr);return;}
 for(const g of clubCenterRows){const tr=document.createElement("tr");const values=[g.name,g.members,new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(g.km)+" km",g.countries||"—",new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(g.members?g.km/g.members:0)+" km"];values.forEach((value,index)=>{const td=cell(value);td.dataset.label=["Sportski klub","Članovi","Odobreni kilometri","Države","Prosjek km / član"][index];if(index===0)td.classList.add("club-name-cell");if(index===1)td.classList.add("club-members-cell");if(index===2)td.classList.add("club-km-cell");tr.append(td);});body.append(tr);}
}
async function loadDiplomaCenter(){
 const section=$("#admin-diplomas"),host=$("#diploma-center-grid");if(!host)return;
 if(!adminCan("diplomas.manage")){if(section)section.hidden=true;diplomaCenterRows=[];return;}if(section)section.hidden=false;
 host.replaceChildren(element("p","empty-state","Učitavam kandidate za diplome…"));
 const {data,error}=await raceSupabase.rpc("admin_diploma_candidates");
 if(error){console.error("Diploma candidate list could not be loaded.",error);host.replaceChildren(element("p","empty-state","Centar diploma nije učitan: "+error.message));$("#diploma-center-count").textContent="Podaci nisu dostupni";return;}
 diplomaCenterRows=(data||[]).map(p=>({...p,approved_km:Number(p.approved_km||0),certificate:p.certificate_number?{certificate_number:p.certificate_number,revoked_at:p.certificate_revoked_at}:null}));
 const approved=diplomaCenterRows.filter(p=>p.achievement_approved).length;
 const issued=diplomaCenterRows.filter(p=>p.certificate&&!p.certificate.revoked_at).length;
 const count=$("#diploma-center-count");if(count)count.textContent=diplomaCenterRows.length+" kandidata";
 const overview=$("#diploma-overview");if(overview){
  overview.replaceChildren();
  for(const [label,value] of [["Kandidati",diplomaCenterRows.length],["Odobrene diplome",approved],["Izdati brojevi",issued]]){
   const metric=element("article","diploma-overview-metric");metric.append(element("span","",label),element("strong","",String(value)));overview.append(metric);
  }
 }
 host.replaceChildren();
 if(!diplomaCenterRows.length){host.append(element("p","empty-state","Još nema učesnika koji ispunjavaju uslov za diplomu (4 odobrena km u periodu događaja)."));return;}
 const fmt=new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2});
 for(const p of diplomaCenterRows){
  const card=element("article","diploma-candidate-card");
  const top=element("div","diploma-candidate-top");
  const identity=element("div","diploma-candidate-identity");
  identity.append(element("span","diploma-candidate-kicker","KANDIDAT ZA PRIZNANJE"),element("h3","",p.full_name||"Učesnik"),element("small","",p.participant_code||"Bez koda"));
  const status=element("span","diploma-status "+(p.achievement_approved?"is-approved":"is-pending"),p.achievement_approved?"Odobrena":"Čeka odluku");
  top.append(identity,status);
  const distance=element("div","diploma-distance");distance.append(element("strong","",fmt.format(p.approved_km)+" km"),element("span","","odobrena distanca"));
  const cert=p.certificate&&!p.certificate.revoked_at?p.certificate.certificate_number:(p.certificate?.revoked_at?"Povučena":"Još nije izdata");
  const certificate=element("div","diploma-certificate");certificate.append(element("span","","BROJ DIPLOME"),element("strong","",cert));
  const action=actionButton(p.achievement_approved?"Poništi odobrenje":"Izdaj diplomu",p.achievement_approved?"reject":"approve",async()=>{await updateAchievement(p,!p.achievement_approved);});
  action.disabled=!adminCan("diplomas.manage");action.classList.add("diploma-action");
  card.append(top,distance,certificate,action);host.append(card);
 }
}

async function loadQualityCenter(){
 const section=$("#admin-quality"),body=$("#quality-center-body");if(!body)return;
 if(!adminCan("activities.read")){if(section)section.hidden=true;return;}if(section)section.hidden=false;
 const term=safeFilterText($("#quality-search")?.value||"");
 const status=$("#quality-status-filter")?.value||"all";
 const issueFilter=$("#quality-issue-filter")?.value||"all";
 let q=raceSupabase.from("activity_submissions")
  .select("id,participant_id,activity_type,distance_km,activity_date,proof_object_path,photo_object_path,submission_method,source_provider,source_activity_id,source_athlete_id,review_status,created_at,review_note,participant_note,moderation_checklist,evidence_review_status,participants!activity_submissions_participant_id_fkey(full_name,participant_code,created_at)",{count:"exact"});
 if(status!=="all")q=q.eq("review_status",status);
 if(term){
  const {data:matched,error:matchError}=await raceSupabase.from("participants").select("id").or(["full_name","participant_code"].map(k=>k+".ilike.%"+term+"%").join(",")).limit(1000);
  if(matchError)throw matchError;
  const ids=(matched||[]).map(x=>x.id);
  const ors=["participant_note.ilike.%"+term+"%","activity_type.ilike.%"+term+"%"];
  if(ids.length)ors.push("participant_id.in.("+ids.join(",")+")");
  q=q.or(ors.join(","));
 }
 const {data,error,count}=await withOffsetLimit(q.order("activity_date",{ascending:false}).order("id",{ascending:false}),qualityPage*QUALITY_PAGE_SIZE,QUALITY_PAGE_SIZE);
 if(error)throw error;
 const rows=data||[];qualityTotal=count||0;
 const duplicateResult=rows.length?await raceSupabase.rpc("admin_activity_duplicate_flags",{p_activity_ids:rows.map(x=>x.id)}):{data:[],error:null};
 if(duplicateResult.error)throw duplicateResult.error;
 const duplicateIds=new Set((duplicateResult.data||[]).filter(x=>x.is_duplicate).map(x=>x.activity_id));
 const flags=[];
 for(const activity of rows){
  const p=Array.isArray(activity.participants)?activity.participants[0]:activity.participants||{};
  const warnings=[];
  if(!(activity.proof_object_path||activity.photo_object_path)&&activity.submission_method!=="manual")warnings.push({key:"missing_evidence",label:"Nedostaje dokaz"});
  if(activity.submission_method==="manual"&&!(activity.proof_object_path||activity.photo_object_path))warnings.push({key:"manual_entry",label:"Ručni unos bez dokaza"});
  const deadline=participantActivityDeadline(p);
  if(String(activity.activity_date)<EVENT_START_DATE||String(activity.activity_date)>deadline)warnings.push({key:"outside_period",label:"Datum izvan roka učesnika"});
  if(Number(activity.distance_km)>50)warnings.push({key:"high_distance",label:"Neuobičajeno velika distanca (>50 km)"});
  if(duplicateIds.has(activity.id))warnings.push({key:"duplicate",label:"Mogući duplikat — provjeri isti datum/dokaz"});
  const waitingHours=Math.max(0,(Date.now()-new Date(activity.created_at).getTime())/3600000);
  if(activity.review_status==="pending"&&waitingHours>=24)warnings.push({key:"overdue",label:waitingHours>=48?"Čeka preko 48 sati":"Čeka preko 24 sata"});
  if(activity.source_provider==="strava"&&(!activity.source_activity_id||!activity.source_athlete_id))warnings.push({key:"strava_metadata",label:"Nedostaju Strava identifikatori"});
  if(warnings.length)flags.push({id:activity.id,person:p.full_name||"Nepoznat učesnik",code:p.participant_code||"",type:activityLabels[activity.activity_type]||activity.activity_type,date:activity.activity_date,km:Number(activity.distance_km),status:activity.review_status,warnings,activity});
 }
 qualityCenterRows=flags;
 const visibleFlags=issueFilter==="all"?flags:flags.filter(x=>x.warnings.some(w=>w.key===issueFilter));
 const summary=$("#quality-center-summary");summary.replaceChildren();
 const counts=[
  ["Provjereno na stranici",rows.length,"neutral"],
  ["Upozorenja",flags.length,"warning"],
  ["Nedostaje dokaz",flags.filter(x=>x.warnings.some(w=>["missing_evidence","manual_entry"].includes(w.key))).length,"danger"],
  ["Mogući duplikati",flags.filter(x=>x.warnings.some(w=>w.key==="duplicate")).length,"warning"],
  ["Rok obrade prekoračen",flags.filter(x=>x.warnings.some(w=>w.key==="overdue")).length,"danger"]
 ];
 for(const [label,value,tone] of counts){const card=element("div","quality-summary-card quality-summary-"+tone);card.append(element("strong","",String(value)),element("small","",label));summary.append(card);}
 const countLabel=$("#quality-center-count");
 if(countLabel)countLabel.textContent=flags.length+" upozorenja · "+qualityTotal+" aktivnosti";
 const updated=$("#quality-center-updated");if(updated)updated.textContent="Provjereno: "+formatDate(new Date().toISOString(),true);
 body.replaceChildren();
 if(!visibleFlags.length){
  const tr=document.createElement("tr"),td=cell(rows.length?(flags.length?"Nema upozorenja za odabrani filter na ovoj stranici.":"Nema upozorenja na ovoj stranici."):"Nema aktivnosti koje odgovaraju filterima.","empty-cell");
  td.colSpan=6;tr.append(td);body.append(tr);
 }
 for(const x of visibleFlags){
  const tr=document.createElement("tr"),person=element("div","quality-person");
  person.append(element("strong","",x.person),element("small","secondary-cell",x.code||"Bez koda"));
  const issueList=element("div","quality-warning-list");
  for(const warning of x.warnings)issueList.append(element("span","quality-warning-chip quality-warning-"+warning.key,warning.label));
  const status=statusPill(x.status);
  const action=actionButton("Detaljno provjeri","secondary",()=>openActivityDetails(x.activity));
  tr.append(cell(person),cell(x.type),cell(formatDate(x.date)),cell(new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(x.km)+" km"),cell(issueList),cell(element("div","quality-row-actions",null)));
  tr.lastElementChild.replaceChildren(status,action);
  setResponsiveCellLabels(tr,["Učesnik","Aktivnost","Datum","Udaljenost","Nalazi provjere","Status / radnja"]);
  body.append(tr);
 }
 const filterNote=$("#quality-filter-note");
 if(filterNote)filterNote.textContent=issueFilter==="all"?"Provjera obuhvata sve zapise na ovoj stranici.":"Prikazani su samo zapisi s odabranim upozorenjem na ovoj stranici.";
 renderPagination($("#quality-center-pagination"),qualityTotal,qualityPage,QUALITY_PAGE_SIZE,next=>{qualityPage=next;loadQualityCenter().catch(showDashboardLoadError);});
}

let qualitySearchTimer=null;
$("#quality-search")?.addEventListener("input",()=>{
 clearTimeout(qualitySearchTimer);
 qualitySearchTimer=setTimeout(()=>{qualityPage=0;loadQualityCenter().catch(showDashboardLoadError);},350);
});
$("#quality-search")?.addEventListener("keydown",event=>{
 if(event.key==="Enter"){event.preventDefault();clearTimeout(qualitySearchTimer);qualityPage=0;loadQualityCenter().catch(showDashboardLoadError);}
});
$("#quality-status-filter")?.addEventListener("change",()=>{qualityPage=0;loadQualityCenter().catch(showDashboardLoadError);});
$("#quality-issue-filter")?.addEventListener("change",()=>{qualityPage=0;loadQualityCenter().catch(showDashboardLoadError);});
$("#quality-refresh")?.addEventListener("click",()=>{
 const button=$("#quality-refresh");if(button)button.disabled=true;
 loadQualityCenter().catch(showDashboardLoadError).finally(()=>{if(button)button.disabled=false;});
});

async function loadAdminPermissions(){const {data,error}=await raceSupabase.rpc("admin_get_my_permissions");if(error)throw error;adminPermissions=data||{};}
function adminCan(permission){return adminPermissions[permission]===true;}
async function loadAssignableAdmins(){const {data,error}=await raceSupabase.rpc("admin_list_assignable_users");assignableAdmins=error?[]:(data||[]);if(contactMessages.length)renderContactMessages();}
const roleLabels={registration_admin:"Registracije i diplome",activity_moderator:"Moderator aktivnosti",support:"Podrška učesnicima",auditor:"Revizor",read_only:"Samo čitanje"};
async function loadAdminRoleCenter(){const host=$("#admin-roles");if(!host)return;const {data:isSuper,error:superError}=await raceSupabase.rpc("is_event_super_admin");if(superError||isSuper!==true){host.hidden=true;return;}host.hidden=false;const {data,error}=await raceSupabase.rpc("admin_list_user_roles");if(error){setMessage($("#admin-role-message"),"Uloge nisu učitane: "+error.message,"error");return;}const body=$("#admin-role-body");body.replaceChildren();if(!(data||[]).length){const tr=document.createElement("tr"),td=cell("Nema dodatnih administratorskih uloga.","empty-cell");td.colSpan=4;tr.append(td);body.append(tr);return;}for(const item of data){const tr=document.createElement("tr"),remove=actionButton("Ukloni","reject",async()=>{if(!confirm("Ukloniti administratorsku ulogu za "+item.email+"?"))return;remove.disabled=true;const {error:e}=await raceSupabase.rpc("admin_remove_user_role",{p_email:item.email});if(e){setMessage($("#admin-role-message"),e.message,"error");remove.disabled=false;return;}await writeAuditLog("admin_role_removed","admin",item.user_id,"Uklonjena uloga za "+item.email,{role:item.role_key});await loadAdminRoleCenter();await loadAssignableAdmins();});tr.append(cell(item.email),cell(roleLabels[item.role_key]||item.role_key),cell(formatDate(item.assigned_at,true)),cell(remove));body.append(tr);}}
$("#admin-role-form")?.addEventListener("submit",async event=>{event.preventDefault();const email=$("#admin-role-email").value.trim(),role=$("#admin-role-select").value,button=$("#admin-role-form button[type=submit]");button.disabled=true;try{const {error}=await raceSupabase.rpc("admin_set_user_role",{p_email:email,p_role_key:role});if(error)throw error;await writeAuditLog("admin_role_assigned","admin",email,"Dodijeljena administratorska uloga",{role});$("#admin-role-email").value="";setMessage($("#admin-role-message"),"Uloga je dodijeljena / ažurirana.","success");await loadAdminRoleCenter();await loadAssignableAdmins();}catch(e){setMessage($("#admin-role-message"),"Uloga nije sačuvana: "+e.message,"error");}finally{button.disabled=false;}});
async function loadAdvancedAnalytics(){
 const top=$("#analytics-top-finishers"),countries=$("#analytics-countries");if(!top||!countries)return;
 const {data,error}=await raceSupabase.rpc("admin_advanced_analytics");
 if(error){
  top.replaceChildren();countries.replaceChildren();
  const a=document.createElement("tr"),ac=cell("Analitika nije dostupna za ovu ulogu.","empty-cell");ac.colSpan=4;a.append(ac);top.append(a);
  const b=document.createElement("tr"),bc=cell("Analitika nije dostupna za ovu ulogu.","empty-cell");bc.colSpan=3;b.append(bc);countries.append(b);return;
 }
 const rows=data||{};top.replaceChildren();
 (rows.top_finishers||[]).forEach((p,index)=>{
  const tr=document.createElement("tr");
  const rank=element("span","analytics-rank",String(index+1).padStart(2,"0"));
  const name=element("div","analytics-person-cell");name.append(element("strong","",p.full_name||"—"),element("small","",p.participant_code||""));
  const km=element("strong","analytics-metric",Number(p.approved_km||0).toFixed(2)+" km");
  tr.append(cell(rank,"analytics-rank-cell"),cell(name,"analytics-name-cell"),cell(km,"analytics-km-cell"),cell(p.activity_count,"analytics-count-cell"));
  setResponsiveCellLabels(tr,["Rang","Učesnik / kod","Odobreni kilometri","Aktivnosti"]);top.append(tr);
 });
 if(!top.children.length){const tr=document.createElement("tr"),td=cell("Još nema završenih aktivnosti.","empty-cell");td.colSpan=4;tr.append(td);top.append(tr);}
 countries.replaceChildren();
 (rows.countries||[]).forEach((p,index)=>{
  const tr=document.createElement("tr");
  const rank=element("span","analytics-rank analytics-country-rank",String(index+1).padStart(2,"0"));
  const name=element("div","analytics-person-cell");name.append(element("strong","",p.country||"—"));
  const participants=element("strong","analytics-metric",String(p.participants||0));
  const km=element("strong","analytics-metric analytics-country-km",Number(p.approved_km||0).toFixed(2)+" km");
  tr.append(cell(rank,"analytics-rank-cell"),cell(name,"analytics-name-cell"),cell(participants,"analytics-count-cell"),cell(km,"analytics-km-cell"));
  setResponsiveCellLabels(tr,["Rang","Država","Učesnici","Odobreni kilometri"]);countries.append(tr);
 });
 if(!countries.children.length){const tr=document.createElement("tr"),td=cell("Još nema podataka po državama.","empty-cell");td.colSpan=4;tr.append(td);countries.append(tr);}
}
$("#advanced-analytics-refresh")?.addEventListener("click",()=>loadAdvancedAnalytics().catch(showDashboardLoadError));
let publicNoticeRows=[];
const noticeTypeLabels={info:"Informacija",success:"Pozitivna",warning:"Upozorenje",urgent:"Hitna"};
async function loadPublicNoticeCenter(){
 const section=$("#admin-public-notices"),body=$("#public-notices-body");if(!section||!body)return;
 const {data:isSuper,error:superError}=await raceSupabase.rpc("is_event_super_admin");
 if(superError||isSuper!==true){section.hidden=true;return;}
 section.hidden=false;
 const {data,error}=await raceSupabase.from("event_public_notices").select("id,title,message,notice_type,is_active,starts_at,ends_at,created_at").order("created_at",{ascending:false}).limit(30);
 if(error){body.replaceChildren();const tr=document.createElement("tr"),td=cell("Javne objave nisu dostupne: "+error.message,"empty-cell");td.colSpan=6;tr.append(td);body.append(tr);return;}
 publicNoticeRows=data||[];body.replaceChildren();
 if(!publicNoticeRows.length){const tr=document.createElement("tr"),td=cell("Još nema objava organizatora.","empty-cell");td.colSpan=6;tr.append(td);body.append(tr);return;}
 for(const item of publicNoticeRows){
  const tr=document.createElement("tr"),copy=element("div","");
  copy.append(element("strong","",item.title),element("small","secondary-cell",item.message));
  const status=element("span",item.is_active?"status-pill status-approved":"status-pill status-rejected",item.is_active?"Aktivna":"Isključena");
  const toggle=actionButton(item.is_active?"Isključi":"Aktiviraj",item.is_active?"reject":"approve",async()=>{
   toggle.disabled=true;
   const {error:updateError}=await raceSupabase.from("event_public_notices").update({is_active:!item.is_active,updated_at:new Date().toISOString()}).eq("id",item.id);
   if(updateError){setMessage($("#public-notice-status"),"Status objave nije promijenjen: "+updateError.message,"error");toggle.disabled=false;return;}
   await writeAuditLog("public_notice_status","event_notice",item.id,(item.is_active?"Isključena":"Aktivirana")+" javna objava",{title:item.title});
   await loadPublicNoticeCenter();setMessage($("#public-notice-status"),"Status javne objave je ažuriran.","success");
  });
  const remove=actionButton("Obriši","reject",async()=>{
   if(!window.confirm("Trajno obrisati javnu objavu „"+item.title+"“?"))return;
   remove.disabled=true;
   const {error:deleteError}=await raceSupabase.from("event_public_notices").delete().eq("id",item.id);
   if(deleteError){setMessage($("#public-notice-status"),"Objava nije obrisana: "+deleteError.message,"error");remove.disabled=false;return;}
   await writeAuditLog("public_notice_deleted","event_notice",item.id,"Obrisana javna objava",{title:item.title});
   await loadPublicNoticeCenter();setMessage($("#public-notice-status"),"Javna objava je obrisana.","success");
  });
  const actions=element("div","row-actions");
  const consentStatus=element("span",p.public_name_consent===true?"status-pill status-approved":"status-pill status-rejected",p.public_name_consent===true?"Javno ime: saglasnost evidentirana":"Javno ime: bez saglasnosti");
  const consentButton=actionButton(p.public_name_consent===true?"Ukloni saglasnost":"Evidentiraj saglasnost",p.public_name_consent===true?"reject":"secondary",()=>updatePublicNameConsent(p,p.public_name_consent!==true,consentButton));
  consentButton.disabled=!adminCan("registrations.manage");
  actions.append(consentStatus,consentButton);actions.append(toggle,remove);
  tr.append(cell(copy),cell(noticeTypeLabels[item.notice_type]||item.notice_type),cell(formatDate(item.starts_at,true)),cell(item.ends_at?formatDate(item.ends_at,true):"Bez roka"),cell(status),cell(actions));body.append(tr);
 }
}
$("#public-notice-form")?.addEventListener("submit",async event=>{
 event.preventDefault();const form=$("#public-notice-form"),button=$("#public-notice-submit");if(button.disabled)return;
 const title=$("#public-notice-title").value.trim(),message=$("#public-notice-status").value.trim();
 const startValue=$("#public-notice-start").value,endValue=$("#public-notice-end").value;
 const startsAt=startValue?new Date(startValue).toISOString():new Date().toISOString(),endsAt=endValue?new Date(endValue).toISOString():null;
 if(endsAt&&new Date(endsAt)<=new Date(startsAt)){setMessage($("#public-notice-status"),"Kraj prikazivanja mora biti nakon početka.","error");return;}
 button.disabled=true;button.textContent="Objavljivanje…";
 try{
  const {data:isSuper,error:superError}=await raceSupabase.rpc("is_event_super_admin");if(superError||isSuper!==true)throw new Error("Samo glavni administrator može objavljivati javne obavijesti.");
  const payload={title,message,notice_type:$("#public-notice-type").value,is_active:$("#public-notice-active").checked,starts_at:startsAt,ends_at:endsAt};
  const {data,error}=await raceSupabase.from("event_public_notices").insert(payload).select("id").single();if(error)throw error;
  await writeAuditLog("public_notice_created","event_notice",data?.id,"Objavljena javna obavijest",{title,notice_type:payload.notice_type,is_active:payload.is_active,starts_at:startsAt,ends_at:endsAt});
  form.reset();$("#public-notice-active").checked=true;setMessage($("#public-notice-status"),"Objava je sačuvana. Prikazat će se na početnoj stranici u odabranom periodu.","success");await loadPublicNoticeCenter();
 }catch(error){setMessage($("#public-notice-status"),"Objava nije sačuvana: "+(error?.message||"greška u vezi"),"error");}
 finally{button.disabled=false;button.textContent="Objavi na početnoj stranici";}
});
$("#public-notices-refresh")?.addEventListener("click",()=>loadPublicNoticeCenter().catch(showDashboardLoadError));

async function loadAdminEnhancements(){
 const results=await Promise.allSettled([loadDiplomaCenter(),loadClubCenter(),loadQualityCenter(),loadPublicNoticeCenter()]);
 const failed=results.filter(x=>x.status==="rejected");
 if(failed.length)console.warn("Some admin enhancement sections did not load.",failed.map(x=>x.reason?.message||x.reason));
 await loadWorkQueue();
}
function exportClubCenter(){if(!clubCenterRows.length){setMessage(dashboardMessage,"Nema podataka o klubovima za izvoz.","error");return;}downloadCsv("virtualna-trka-sportski-klubovi.csv",[["Klub","Članovi","Odobreni km","Države"],...clubCenterRows.map(x=>[x.name,x.members,x.km,x.countries])]);}
function exportDiplomaCenter(){downloadCsv("virtualna-trka-evidencija-diploma.csv",[["Kod","Ime i prezime","Odobreni km","Status diplome"],...diplomaCenterRows.map(x=>[x.participant_code,x.full_name,x.approved_km,x.achievement_approved?"Odobrena":"Nije odobrena"])]);}
$("#club-center-export")?.addEventListener("click",exportClubCenter);
$("#diploma-center-export")?.addEventListener("click",exportDiplomaCenter);


// Activity moderation extensions: detail dossier, assignment, appeals, evidence integrity and trends.
let activityAppealRows=[];
const selectedActivityIds=new Set();
function renderActivitySelectionCount(){const count=$("#activity-selection-count");if(count)count.textContent=selectedActivityIds.size+" odabranih";const page=$("#activity-select-page");if(page){const ids=activities.map(x=>x.id);page.checked=ids.length>0&&ids.every(id=>selectedActivityIds.has(id));page.indeterminate=ids.some(id=>selectedActivityIds.has(id))&&!page.checked;}}
async function runBulkActivityAction(action){
 if(!adminCan("activities.review")){setMessage(dashboardMessage,"Nemaš dozvolu za grupnu moderaciju.","error");return;}
 const ids=[...selectedActivityIds];if(!ids.length){setMessage(dashboardMessage,"Prvo označi aktivnosti.","error");return;}if(ids.length>100){setMessage(dashboardMessage,"Grupna obrada je ograničena na 100 aktivnosti po radnji. Smanji odabir.","error");return;}
 let note=null,assignee=null;if(action==="reject"){note=prompt("Obavezno obrazloženje odbijanja (najmanje 3 znaka):");if(note===null)return;if(note.trim().length<3){setMessage(dashboardMessage,"Obrazloženje je obavezno.","error");return;}}
 if(action==="assign"){assignee=$("#activity-bulk-assignee")?.value||null;if(!assignee){setMessage(dashboardMessage,"Odaberi moderatora.","error");return;}}
 if(!confirm("Potvrdi grupnu radnju za "+ids.length+" aktivnosti?"))return;
 const buttons=["#activity-bulk-approve","#activity-bulk-reject","#activity-bulk-assign"].map(s=>$(s)).filter(Boolean);buttons.forEach(b=>b.disabled=true);
 try{const {data,error}=await raceSupabase.rpc("admin_bulk_update_activities",{p_activity_ids:ids,p_action:action,p_note:note,p_assignee:assignee});if(error)throw error;await writeAuditLog("activity_bulk_"+action,"activity",ids.join(","),"Grupna obrada aktivnosti",{ids,updated:data?.updated||0,note,assignee});selectedActivityIds.clear();setMessage(dashboardMessage,"Grupno obrađeno: "+(data?.updated||0)+" aktivnosti.","success");await loadActivitiesPage();await loadDashboardSummary();renderStats();}
 catch(error){setMessage(dashboardMessage,"Grupna radnja nije uspjela: "+error.message,"error");}finally{buttons.forEach(b=>b.disabled=false);renderActivitySelectionCount();}
}
async function loadActivitySlaMetrics(){
 const summary=$("#activity-sla-summary"),body=$("#activity-sla-body");if(!summary||!body||!adminCan("activities.read"))return;
 const {data,error}=await raceSupabase.rpc("admin_activity_sla_metrics");
 if(error){summary.textContent="Podaci o rokovima nisu dostupni: "+error.message;return;}
 const m=data||{};summary.textContent=Number(m.pending_over_24h||0)+" aktivnosti čekaju duže od 24 sata · "+Number(m.pending_over_48h||0)+" duže od 48 sati · prosječno vrijeme obrade: "+(m.average_review_hours==null?"—":Number(m.average_review_hours).toLocaleString("bs-BA")+" sati");
 body.replaceChildren();const admins=new Map(assignableAdmins.map(x=>[x.user_id,x.email]));
 for(const item of m.moderators||[]){const tr=document.createElement("tr");tr.append(cell(admins.get(item.moderator_id)||("Administrator · "+String(item.moderator_id||"").slice(0,8))),cell(item.reviewed_count),cell(item.average_hours==null?"—":Number(item.average_hours).toLocaleString("bs-BA")+" sati"));body.append(tr);}
 if(!body.children.length){const tr=document.createElement("tr"),td=cell("Još nema završenih moderacija za obračun prosjeka.","empty-cell");td.colSpan=3;tr.append(td);body.append(tr);}
}
async function loadActivityRiskOverview(){
 const body=$("#activity-risk-body");if(!body||!adminCan("activities.read"))return;const {data,error}=await raceSupabase.rpc("admin_activity_risk_overview");
 if(error){body.replaceChildren();const tr=document.createElement("tr"),td=cell("Pregled upozorenja nije dostupan: "+error.message,"empty-cell");td.colSpan=7;tr.append(td);body.append(tr);return;}
 body.replaceChildren();if(!(data||[]).length){const tr=document.createElement("tr"),td=cell("Nema učesnika s evidentiranim kombinovanim upozorenjima.","empty-cell");td.colSpan=7;tr.append(td);body.append(tr);return;}
 for(const p of data){const person=element("div","");person.append(element("strong","",p.full_name||"Učesnik"),element("small","secondary-cell",p.participant_code||""));const action=actionButton("Otvori","secondary",()=>{const search=$("#activity-search");if(search){search.value=p.participant_code||p.full_name;activityPage=0;loadActivitiesPage().catch(showDashboardLoadError);}$("#admin-activities")?.scrollIntoView({behavior:"smooth"});});const tr=document.createElement("tr");tr.append(cell(person),cell(p.total_activities),cell(p.rejected_count),cell(p.duplicate_count),cell(p.suspicious_count),cell(p.open_appeals),cell(action));body.append(tr);}
}
const activityAppealStatusLabels={pending:"Na čekanju",in_review:"U razmatranju",accepted:"Prihvaćena",rejected:"Odbijena"};
function activityDetailField(label,value){const item=element("div","activity-detail-field");item.append(element("small","",label),element("strong","",value??"—"));return item;}
async function openActivityDetails(activity){
 const dialog=$("#activity-detail-dialog"),host=$("#activity-detail-content");if(!dialog||!host)return;
 host.replaceChildren();$("#activity-detail-title").textContent="Aktivnost · "+Number(activity.distance_km).toLocaleString("bs-BA")+" km";
 const participant=Array.isArray(activity.participants)?activity.participants[0]:activity.participants||{};
 const fields=element("div","activity-detail-grid");
 for(const [label,value] of [["Učesnik",participant.full_name],["Učesnički kod",participant.participant_code],["Grad / država",[participant.city,participant.country].filter(Boolean).join(", ")],["Vrsta",activityLabels[activity.activity_type]||activity.activity_type],["Datum aktivnosti",formatDate(activity.activity_date)],["Prijavljena distanca",activity.distance_km+" km"],["Način prijave",activity.proof_object_path?"Uz dokaz aktivnosti":"RUČNI UNOS — BEZ DOKAZA"],["Prijavljeno",formatDate(activity.created_at,true)],["Status odluke",labels[activity.review_status]||activity.review_status],["Napomena učesnika",activity.participant_note||"Nije navedena"],["Odluka organizatora",activity.review_note||"Nije unesena"]])fields.append(activityDetailField(label,value));
 host.append(fields);
 if(["running","walking"].includes(String(activity.activity_type||""))){
  const pacePanel=element("section","activity-detail-subpanel");
  pacePanel.append(element("h3","","Trajanje za tempo po kilometru"),element("p","table-footnote","Pregledaj originalnu fotografiju/dokaz i unesi ukupno trajanje aktivnosti. Nakon čuvanja javni poredak automatski preračunava tempo."));
  const durationInput=element("input","");durationInput.type="text";durationInput.inputMode="text";durationInput.placeholder="MM:SS ili HH:MM:SS";durationInput.value=activity.duration_seconds?(()=>{const s=Number(activity.duration_seconds);return Math.floor(s/3600)>0?String(Math.floor(s/3600))+":"+String(Math.floor(s%3600/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"):String(Math.floor(s/60))+":"+String(s%60).padStart(2,"0");})():"";
  durationInput.pattern="([0-9]{1,3}:)?[0-5]?[0-9]:[0-5][0-9]";
  const saveDuration=actionButton("Sačuvaj trajanje","approve",async()=>{
   if(!adminCan("activities.review"))return;
   const raw=durationInput.value.trim(),m=raw.match(/^(?:(\d{1,3}):)?([0-5]?\d):([0-5]\d)$/);
   if(!m){setMessage(dashboardMessage,"Unesi trajanje u formatu MM:SS ili HH:MM:SS.","error");return;}
   const seconds=Number(m[1]||0)*3600+Number(m[2])*60+Number(m[3]);
   if(seconds<1||seconds>864000){setMessage(dashboardMessage,"Trajanje mora biti između 1 sekunde i 240 sati.","error");return;}
   if(["running","walking"].includes(String(activity.activity_type||""))){
    const paceSecondsPerKm=seconds/Number(activity.distance_km);
    if(!Number.isFinite(paceSecondsPerKm)||paceSecondsPerKm<120||paceSecondsPerKm>1800){setMessage(dashboardMessage,"Trajanje nije realno za unesenu udaljenost. Tempo mora biti između 2:00 i 30:00 min/km.","error");return;}
   }
   saveDuration.disabled=true;
   try{
    const {error}=await raceSupabase.from("activity_submissions").update({duration_seconds:seconds,updated_at:new Date().toISOString()}).eq("id",activity.id);
    if(error)throw error;
    await writeAuditLog("activity_duration_updated","activity",activity.id,"Sačuvano trajanje aktivnosti za izračun tempa",{duration_seconds:seconds,previous_duration_seconds:activity.duration_seconds??null,activity_type:activity.activity_type,distance_km:Number(activity.distance_km)});
    activity.duration_seconds=seconds;
    setMessage(dashboardMessage,"Trajanje je sačuvano. Javni tempo će biti preračunat.","success");
    await loadActivitiesPage();await openActivityDetails(activity);
   }catch(error){setMessage(dashboardMessage,"Trajanje nije sačuvano: "+error.message,"error");saveDuration.disabled=false;}
  });
  durationInput.disabled=!adminCan("activities.review");saveDuration.disabled=!adminCan("activities.review");
  pacePanel.append(durationInput,saveDuration,element("small","table-footnote",activity.duration_seconds?"Trenutno sačuvano: "+activity.duration_seconds+" sekundi":"Trajanje nije evidentirano."));
  host.append(pacePanel);
 }
 const ageHours=Math.max(0,(Date.now()-new Date(activity.created_at).getTime())/3600000);
 const sla=element("section","activity-detail-subpanel");sla.append(element("h3","","Rok moderacije"),element("p",ageHours>=48?"review-warning":"table-footnote",ageHours>=48?"Čeka duže od 48 sati — prioritetna obrada.":ageHours>=24?"Čeka duže od 24 sata — preporučena obrada.":"Unutar redovnog roka · "+ageHours.toFixed(1)+" sati od prijave"));host.append(sla);
 if(["approved","rejected"].includes(activity.review_status)){
  const reopen=element("section","activity-detail-subpanel");
  reopen.append(element("h3","","Ponovni pregled odluke"),element("p","table-footnote","Ako je odluka donesena greškom ili je potreban dodatni pregled, aktivnost se vraća na čekanje. Prethodna odluka ostaje zabilježena u historiji."));
  const reopenButton=actionButton("Vrati na ponovni pregled","secondary",async()=>{
   if(!adminCan("activities.review"))return;
   const reason=prompt("Obavezno obrazloženje vraćanja na ponovni pregled (najmanje 5 znakova):");
   if(reason===null)return;
   if(reason.trim().length<5){setMessage(dashboardMessage,"Obrazloženje mora imati najmanje 5 znakova.","error");return;}
   if(!confirm("Vrati ovu aktivnost na čekanje i ponovni pregled?"))return;
   reopenButton.disabled=true;
   try{
    const {data,error}=await raceSupabase.rpc("admin_reopen_activity_for_review",{p_activity_id:activity.id,p_reason:reason.trim()});
    if(error)throw error;
    await writeAuditLog("activity_reopened_for_review","activity",activity.id,"Aktivnost vraćena na ponovni pregled",{previous_status:data?.previous_status||activity.review_status,reason:reason.trim()});
    const updated={...activity,review_status:"pending",review_note:"Vraćeno na ponovni pregled: "+reason.trim(),reviewed_at:new Date().toISOString()};
    setMessage(dashboardMessage,"Aktivnost je vraćena na ponovni pregled.","success");
    await loadActivitiesPage();await loadDashboardSummary();await openActivityDetails(updated);
   }catch(error){setMessage(dashboardMessage,"Vraćanje nije uspjelo: "+(error.message||"greška"),"error");reopenButton.disabled=false;}
  });
  reopenButton.disabled=!adminCan("activities.review");
  reopen.append(reopenButton);host.append(reopen);
 }
 const checklist=element("section","activity-detail-subpanel");checklist.append(element("h3","","Kontrolna lista moderatora"));
 const checklistItems=[["proof_reviewed","Dokaz / način prijave je pregledan"],["date_valid","Datum aktivnosti je ispravan"],["distance_checked","Distanca je provjerena"],["duplicate_checked","Provjereni su mogući duplikati"],["rules_confirmed","Aktivnost ispunjava pravila izazova"]];
 const checklistHost=element("div","activity-checklist");
 for(const [key,label] of checklistItems){const wrap=element("label","activity-check-item"),input=element("input","");input.type="checkbox";input.checked=(activity.moderation_checklist||{})[key]===true;wrap.append(input,element("span","",label));checklistHost.append(wrap);input.addEventListener("change",async()=>{const next={...(activity.moderation_checklist||{}),[key]:input.checked};try{const {error}=await raceSupabase.from("activity_submissions").update({moderation_checklist:next,moderation_checklist_by:currentUser.id,moderation_checklist_at:new Date().toISOString()}).eq("id",activity.id);if(error)throw error;activity.moderation_checklist=next;setMessage(dashboardMessage,"Kontrolna lista je sačuvana.","success");}catch(e){input.checked=!input.checked;setMessage(dashboardMessage,"Kontrolna lista nije sačuvana: "+e.message,"error");}});}
 checklist.append(checklistHost,element("small","table-footnote","Svaka izmjena se evidentira u historiji aktivnosti."));host.append(checklist);
 const communication=element("section","activity-detail-subpanel");communication.append(element("h3","","Poruka učesniku"),element("p","table-footnote","Poruka se stavlja u red za slanje e-maila. Dostava zavisi od konfiguracije e-mail servisa."));
 const messageKind=element("select","");messageKind.add(new Option("Zatraži dodatni dokaz","request_proof"));messageKind.add(new Option("Poruka organizatora","organizer_note"));
 const messageText=element("textarea","");messageText.rows=3;messageText.maxLength=1200;messageText.placeholder="Napiši poruku učesniku…";
 const messageSend=actionButton("Stavi poruku u red za slanje","approve",async()=>{if(messageText.value.trim().length<5){setMessage(dashboardMessage,"Poruka mora imati najmanje 5 znakova.","error");return;}messageSend.disabled=true;try{const {data,error}=await raceSupabase.rpc("admin_queue_activity_message",{p_activity_id:activity.id,p_message_kind:messageKind.value,p_message:messageText.value.trim()});if(error)throw error;await writeAuditLog("activity_participant_message","activity",activity.id,"Poruka učesniku stavljena u red za slanje",{kind:messageKind.value,outbox_id:data?.outbox_id});messageText.value="";setMessage(dashboardMessage,"Poruka je dodana u red za slanje.","success");await loadEmailOutbox();}catch(e){setMessage(dashboardMessage,"Poruka nije dodana: "+e.message,"error");}finally{messageSend.disabled=false;}});
 const messageForm=element("div","activity-message-form");messageForm.append(messageKind,messageText,messageSend);communication.append(messageForm);messageSend.disabled=!adminCan("activities.review");host.append(communication);
 const proofs=element("div","activity-detail-actions");for(const [path,label] of [[activity.proof_object_path,"Otvori originalni dokaz"],[activity.photo_object_path,"Otvori fotografiju"]])if(path){const slot=element("div","proof-slot"),button=actionButton(label,"secondary",()=>createStorageLink(path,slot,button,label+" (5 min)"));slot.append(button);proofs.append(slot);}host.append(proofs);
 const assignment=element("section","activity-detail-subpanel");assignment.append(element("h3","","Zaduženi moderator"));
 const assignRow=element("div","activity-assignment-row"),select=element("select","");select.setAttribute("aria-label","Dodijeli moderatora");
 const empty=new Option("Bez dodijeljenog moderatora","");select.add(empty);
 for(const user of assignableAdmins){const option=new Option(user.email,user.user_id);select.add(option);}
 select.value=activity.assigned_to||"";
 const assignButton=actionButton("Sačuvaj dodjelu","approve",async()=>{if(!adminCan("is_super_admin"))return;assignButton.disabled=true;try{const {error}=await raceSupabase.from("activity_submissions").update({assigned_to:select.value||null,assigned_at:select.value?new Date().toISOString():null,assigned_by:select.value?currentUser.id:null}).eq("id",activity.id);if(error)throw error;await writeAuditLog("activity_assignment","activity",activity.id,select.value?"Dodijeljen moderator aktivnosti":"Uklonjena dodjela moderatora",{assigned_to:select.value||null,previous_assigned_to:activity.assigned_to||null});activity.assigned_to=select.value||null;setMessage(dashboardMessage,"Dodjela moderatora sačuvana.","success");}catch(error){setMessage(dashboardMessage,"Dodjela nije sačuvana: "+error.message,"error");}finally{assignButton.disabled=false;}});
 assignButton.disabled=!adminCan("is_super_admin");select.disabled=!adminCan("is_super_admin");assignRow.append(select,assignButton);assignment.append(assignRow,element("p","table-footnote",activity.assigned_at?"Posljednja dodjela: "+formatDate(activity.assigned_at,true):"Aktivnost trenutno nije dodijeljena moderatoru."));host.append(assignment);
 const evidence=element("section","activity-detail-subpanel");evidence.append(element("h3","","Provjera validnosti dokaza"),element("p","table-footnote","Označi ručnu provjeru ili izračunaj SHA-256 otisak originalnog fajla. Otisak pomaže otkriti identičan fajl, ali sam po sebi ne dokazuje autentičnost aktivnosti."));
 const evidenceForm=element("div","activity-evidence-form"),evidenceStatus=element("select","");for(const [value,label] of [["unreviewed","Nije pregledan"],["verified","Dokaz pregledan"],["needs_review","Potrebna dodatna provjera"],["suspicious","Sumnjiv dokaz"]])evidenceStatus.add(new Option(label,value));evidenceStatus.value=activity.evidence_review_status||"unreviewed";
 const evidenceNote=element("textarea","");evidenceNote.rows=2;evidenceNote.maxLength=500;evidenceNote.placeholder="Napomena o provjeri dokaza…";evidenceNote.value=activity.evidence_review_note||"";
 const evidenceSave=actionButton("Sačuvaj provjeru","approve",async()=>{if(!adminCan("activities.review"))return;if(["needs_review","suspicious"].includes(evidenceStatus.value)&&!evidenceNote.value.trim()){setMessage(dashboardMessage,"Za upozorenje ili sumnjiv dokaz unesi razlog.","error");return;}evidenceSave.disabled=true;try{const {error}=await raceSupabase.from("activity_submissions").update({evidence_review_status:evidenceStatus.value,evidence_review_note:evidenceNote.value.trim()||null,evidence_reviewed_at:new Date().toISOString(),evidence_reviewed_by:currentUser.id}).eq("id",activity.id);if(error)throw error;await writeAuditLog("activity_evidence_review","activity",activity.id,"Ažurirana provjera dokaza",{status:evidenceStatus.value,note:evidenceNote.value.trim()||null});activity.evidence_review_status=evidenceStatus.value;activity.evidence_review_note=evidenceNote.value.trim();setMessage(dashboardMessage,"Provjera dokaza je sačuvana.","success");}catch(error){setMessage(dashboardMessage,"Provjera nije sačuvana: "+error.message,"error");}finally{evidenceSave.disabled=false;}});
 const fingerprint=actionButton("Izračunaj SHA-256","secondary",async()=>{const path=activity.proof_object_path;if(!path){setMessage(dashboardMessage,"Aktivnost nema originalni dokaz.","error");return;}if(!crypto?.subtle){setMessage(dashboardMessage,"Preglednik ne podržava sigurni SHA-256 izračun.","error");return;}fingerprint.disabled=true;fingerprint.textContent="Preuzimanje dokaza…";try{const {data,error}=await raceSupabase.storage.from("activity-proofs").createSignedUrl(path,300);if(error||!data?.signedUrl)throw error||new Error("Privremeni link nije dostupan.");const response=await fetch(data.signedUrl);if(!response.ok)throw new Error("Originalni fajl nije moguće preuzeti.");const buffer=await response.arrayBuffer();const digest=await crypto.subtle.digest("SHA-256",buffer);const hex=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");const {error:updateError}=await raceSupabase.from("activity_submissions").update({evidence_fingerprint:hex}).eq("id",activity.id);if(updateError)throw updateError;activity.evidence_fingerprint=hex;const {count,error:countError}=await raceSupabase.from("activity_submissions").select("id",{count:"exact",head:true}).eq("evidence_fingerprint",hex);if(countError)throw countError;const duplicate=count>1;const fingerprintText=element("small",duplicate?"review-warning":"secondary-cell","SHA-256: "+hex+" · "+(duplicate?"Identičan otisak postoji na "+count+" aktivnosti.":"Nije pronađen drugi identičan fajl."));evidence.append(fingerprintText);await writeAuditLog("activity_evidence_fingerprint","activity",activity.id,"Izračunat SHA-256 otisak dokaza",{sha256:hex,matching_activities:count||1});setMessage(dashboardMessage,duplicate?"Pronađen je identičan fajl na više aktivnosti.":"SHA-256 otisak je sačuvan u bazi.","success");}catch(error){setMessage(dashboardMessage,"Otisak nije izračunat: "+(error.message||"greška"),"error");}finally{fingerprint.disabled=false;fingerprint.textContent="Izračunaj SHA-256";}});
 evidenceForm.append(evidenceStatus,evidenceNote,evidenceSave,fingerprint);evidence.append(evidenceForm);if(activity.evidence_fingerprint)evidence.append(element("small","secondary-cell","Sačuvani SHA-256: "+activity.evidence_fingerprint));if(activity.evidence_reviewed_at)evidence.append(element("small","secondary-cell","Posljednja provjera: "+formatDate(activity.evidence_reviewed_at,true)));host.append(evidence);
 const historySection=element("section","activity-detail-subpanel");historySection.append(element("h3","","Historija aktivnosti učesnika"));
 const {data:history,error:historyError}=await raceSupabase.from("activity_submissions").select("id,activity_type,distance_km,activity_date,review_status,review_note,evidence_review_status,created_at").eq("participant_id",activity.participant_id).order("activity_date",{ascending:false}).limit(50);
 if(historyError)historySection.append(element("p","empty-state","Historija nije dostupna: "+historyError.message));else{const list=element("div","activity-detail-history");for(const item of history||[]){const row=element("div","activity-detail-history-row");row.append(element("strong","",(activityLabels[item.activity_type]||item.activity_type)+" · "+item.distance_km+" km"),element("small","",formatDate(item.activity_date)+" · "+(labels[item.review_status]||item.review_status)+" · dokaz: "+(item.evidence_review_status||"unreviewed")));if(item.review_note)row.append(element("small","",item.review_note));list.append(row);}historySection.append(list);}host.append(historySection);
 const auditSection=element("section","activity-detail-subpanel");auditSection.append(element("h3","","Historija svih promjena"));
 const {data:audit,error:auditError}=await raceSupabase.from("activity_moderation_history").select("action_key,note,old_values,new_values,created_at,actor_id,actor_email").eq("activity_id",activity.id).order("created_at",{ascending:false}).limit(40);
 if(auditError)auditSection.append(element("p","empty-state","Historija promjena nije dostupna: "+auditError.message));else if(!(audit||[]).length)auditSection.append(element("p","empty-state","Još nema evidentiranih promjena."));
 else{const list=element("div","activity-detail-history");for(const entry of audit){const row=element("div","activity-detail-history-row");row.append(element("strong","",String(entry.action_key||"Promjena").replaceAll("_"," ")),element("small","",formatDate(entry.created_at,true)+" · "+(entry.actor_email||entry.actor_id||"Sistemska radnja")),element("small","",JSON.stringify({prije:entry.old_values,poslije:entry.new_values})));if(entry.note)row.append(element("small","",entry.note));list.append(row);}auditSection.append(list);}host.append(auditSection);
 const appealSection=element("section","activity-detail-subpanel");appealSection.append(element("h3","","Evidentiraj žalbu učesnika"),element("p","table-footnote","Ovaj unos služi za žalbu koju je organizator već zaprimio putem e-maila ili kontakt-kanala."));
 const appealMessage=element("textarea","");appealMessage.rows=3;appealMessage.maxLength=1500;appealMessage.minLength=10;appealMessage.placeholder="Prepiši obrazloženje žalbe učesnika (10–1.500 znakova)…";
 const appealProof=element("input","");appealProof.type="file";appealProof.accept="image/jpeg,image/png,image/webp,application/pdf";appealProof.setAttribute("aria-label","Novi dokaz za žalbu (opcionalno)");
 const appealButton=actionButton("Evidentiraj žalbu","approve",async()=>{if(!adminCan("activities.review"))return;if(appealMessage.value.trim().length<10){setMessage(dashboardMessage,"Obrazloženje žalbe mora imati najmanje 10 znakova.","error");return;}const file=appealProof.files?.[0]||null;if(file&&(file.size>10*1024*1024||!["image/jpeg","image/png","image/webp","application/pdf"].includes(file.type))){setMessage(dashboardMessage,"Novi dokaz mora biti JPG, PNG, WEBP ili PDF i ne smije biti veći od 10 MB.","error");return;}appealButton.disabled=true;let uploadedPath=null;try{if(file){const safeName=file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g,"-").slice(-100)||"dokaz";uploadedPath="appeals/"+activity.id+"/"+crypto.randomUUID()+"-"+safeName;const {error:uploadError}=await raceSupabase.storage.from("activity-proofs").upload(uploadedPath,file,{contentType:file.type,upsert:false});if(uploadError)throw uploadError;}const {data,error}=await raceSupabase.from("activity_appeals").insert({activity_id:activity.id,participant_id:activity.participant_id,appeal_message:appealMessage.value.trim(),new_proof_object_path:uploadedPath,created_by:currentUser.id}).select("id").single();if(error)throw error;await writeAuditLog("activity_appeal_recorded","activity_appeal",data.id,"Evidentirana žalba učesnika",{activity_id:activity.id,participant_id:activity.participant_id,has_new_proof:Boolean(uploadedPath)});appealMessage.value="";appealProof.value="";setMessage(dashboardMessage,"Žalba je evidentirana u bazi.","success");await loadActivityAppeals();}catch(error){if(uploadedPath)await raceSupabase.storage.from("activity-proofs").remove([uploadedPath]);setMessage(dashboardMessage,"Žalba nije sačuvana: "+error.message,"error");}finally{appealButton.disabled=false;}});
 const appealBox=element("div","activity-appeal-form");appealBox.append(appealMessage,appealProof,appealButton);appealSection.append(appealBox);appealButton.disabled=!adminCan("activities.review");host.append(appealSection);
 if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
}
async function loadActivityAppeals(){
 const body=$("#activity-appeals-body");if(!body)return;if(!adminCan("activities.read"))return;
 const status=$("#activity-appeals-filter")?.value||"all";let query=raceSupabase.from("activity_appeals").select("id,activity_id,participant_id,appeal_message,new_proof_object_path,status,resolution_note,submission_source,created_at,participants!activity_appeals_participant_id_fkey(full_name,participant_code),activity_submissions!activity_appeals_activity_id_fkey(activity_type,distance_km,activity_date)",{count:"exact"}).order("created_at",{ascending:false}).limit(100);
 if(status!=="all")query=query.eq("status",status);
 const {data,error,count}=await query;if(error){body.replaceChildren();const tr=document.createElement("tr"),td=cell("Žalbe nisu učitane: "+error.message,"empty-cell");td.colSpan=5;tr.append(td);body.append(tr);return;}
 activityAppealRows=data||[];$("#activity-appeals-count").textContent=(count||0)+" žalbi";body.replaceChildren();
 if(!activityAppealRows.length){const tr=document.createElement("tr"),td=cell("Nema evidentiranih žalbi za odabrani status.","empty-cell");td.colSpan=5;tr.append(td);body.append(tr);return;}
 for(const appeal of activityAppealRows){const p=Array.isArray(appeal.participants)?appeal.participants[0]:appeal.participants||{},a=Array.isArray(appeal.activity_submissions)?appeal.activity_submissions[0]:appeal.activity_submissions||{},tr=document.createElement("tr");const who=element("div","");who.append(element("strong","",p.full_name||"Učesnik"),element("small","secondary-cell",p.participant_code||""));const activity=element("div","");activity.append(element("strong","",(activityLabels[a.activity_type]||a.activity_type||"Aktivnost")+" · "+(a.distance_km??"—")+" km"),element("small","secondary-cell",formatDate(a.activity_date)));const details=element("div","");details.append(element("span","",appeal.appeal_message),element("small","secondary-cell",appeal.submission_source==="participant"?"Žalba poslata kroz Moj napredak":"Žalbu evidentirao administrator"));if(appeal.new_proof_object_path){const slot=element("div","proof-slot"),button=actionButton("Otvori novi dokaz","secondary",()=>createStorageLink(appeal.new_proof_object_path,slot,button,"Otvori novi dokaz (5 min)"));slot.append(button);details.append(slot);}const decision=element("div","appeal-decision");const select=element("select","");for(const [value,label] of Object.entries(activityAppealStatusLabels))select.add(new Option(label,value));select.value=appeal.status;const note=element("textarea","");note.rows=2;note.maxLength=500;note.placeholder="Obrazloženje odluke…";note.value=appeal.resolution_note||"";const save=actionButton("Sačuvaj odluku","approve",async()=>{if(!adminCan("activities.review"))return;if(["accepted","rejected"].includes(select.value)&&!note.value.trim()){setMessage(dashboardMessage,"Za konačnu odluku unesi obrazloženje.","error");return;}save.disabled=true;try{const {error:updateError}=await raceSupabase.from("activity_appeals").update({status:select.value,resolution_note:note.value.trim()||null,reviewed_by:currentUser.id,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",appeal.id);if(updateError)throw updateError;await writeAuditLog("activity_appeal_decision","activity_appeal",appeal.id,"Ažuriran status žalbe",{status:select.value,resolution_note:note.value.trim()||null});await loadActivityAppeals();setMessage(dashboardMessage,"Odluka o žalbi je sačuvana.","success");}catch(error){setMessage(dashboardMessage,"Odluka nije sačuvana: "+error.message,"error");save.disabled=false;}});select.disabled=!adminCan("activities.review");note.disabled=!adminCan("activities.review");save.disabled=!adminCan("activities.review");decision.append(select,note,save);tr.append(cell(who),cell(activity),cell(details),cell(formatDate(appeal.created_at,true)),cell(decision));setResponsiveCellLabels(tr,["Učesnik","Aktivnost","Žalba","Zaprimljena","Status i odluka"]);body.append(tr);}
}
async function loadActivityTrends(){
 const host=$("#activity-trend-chart");if(!host)return;if(!adminCan("activities.read"))return;
 const from=$("#activity-trends-from").value||"2026-12-15",to=$("#activity-trends-to").value||"2027-01-03";
 if(to<from){setMessage(dashboardMessage,"Kraj perioda analize mora biti nakon početka.","error");return;}
 host.replaceChildren();host.append(element("p","empty-state","Učitavanje dnevne statistike…"));
 const {data,error}=await raceSupabase.rpc("admin_activity_trends",{p_from:from,p_to:to});if(error){host.replaceChildren(element("p","empty-state","Analitika nije dostupna: "+error.message));return;}
 const days=data||[],max=Math.max(1,...days.map(x=>Number(x.total||0))),total=days.reduce((n,x)=>n+Number(x.total||0),0),km=days.reduce((n,x)=>n+Number(x.km||0),0);
 $("#activity-trend-summary").textContent=total+" aktivnosti · "+km.toLocaleString("bs-BA",{maximumFractionDigits:2})+" km · "+days.reduce((n,x)=>n+Number(x.approved||0),0)+" odobrenih";
 host.replaceChildren();for(const day of days){const col=element("div","activity-trend-day"),bar=element("div","activity-trend-bar");bar.style.height=Math.max(3,Number(day.total||0)/max*100)+"%";bar.title=formatDate(day.activity_date)+": "+day.total+" aktivnosti · "+Number(day.km||0).toFixed(2)+" km";const count=element("strong","",String(day.total));const label=element("small","",new Intl.DateTimeFormat("bs-BA",{day:"2-digit",month:"2-digit",timeZone:"Europe/Sarajevo"}).format(new Date(String(day.activity_date).slice(0,10)+"T12:00:00")));col.append(count,bar,label);host.append(col);}
}
$("#activity-detail-close")?.addEventListener("click",()=>$("#activity-detail-dialog")?.close());
$("#activity-appeals-filter")?.addEventListener("change",()=>loadActivityAppeals().catch(showDashboardLoadError));
$("#activity-appeals-refresh")?.addEventListener("click",()=>loadActivityAppeals().catch(showDashboardLoadError));
$("#activity-trends-refresh")?.addEventListener("click",()=>loadActivityTrends().catch(showDashboardLoadError));
$("#activity-risk-refresh")?.addEventListener("click",()=>loadActivityRiskOverview().catch(showDashboardLoadError));$("#activity-sla-refresh")?.addEventListener("click",()=>loadActivitySlaMetrics().catch(showDashboardLoadError));
$("#activity-select-page")?.addEventListener("change",event=>{for(const activity of activities){if(event.target.checked)selectedActivityIds.add(activity.id);else selectedActivityIds.delete(activity.id);}renderActivities();});
$("#activity-bulk-approve")?.addEventListener("click",()=>runBulkActivityAction("approve"));$("#activity-bulk-reject")?.addEventListener("click",()=>runBulkActivityAction("reject"));$("#activity-bulk-assign")?.addEventListener("click",()=>runBulkActivityAction("assign"));$("#activity-bulk-clear")?.addEventListener("click",()=>{selectedActivityIds.clear();renderActivities();});

let pilotFeedbackRows = [];
let pilotFeedbackPage = 0;
const PILOT_FEEDBACK_PAGE_SIZE = 50;
async function loadPilotFeedback(){
 const summaryHost=$("#pilot-feedback-summary"),body=$("#pilot-feedback-body");
 if(!body)return;
 if(!adminCan("analytics.read")){
  body.replaceChildren();
  const tr=document.createElement("tr"),td=cell("Tvoj administratorski nalog nema dozvolu za pregled analitike.","empty-cell");td.colSpan=7;tr.append(td);body.append(tr);
  $("#pilot-feedback-count").textContent="Pristup nije odobren";
  return;
 }
 body.replaceChildren();
 const loading=document.createElement("tr"),loadingCell=cell("Učitavanje odgovora…","empty-cell");loadingCell.colSpan=7;loading.append(loadingCell);body.append(loading);
 const {data,error}=await raceSupabase.rpc("admin_pilot_feedback_report",{
  p_limit:PILOT_FEEDBACK_PAGE_SIZE,
  p_offset:pilotFeedbackPage*PILOT_FEEDBACK_PAGE_SIZE
 });
 if(error)throw error;
 const report=data||{};
 pilotFeedbackRows=Array.isArray(report.submissions)?report.submissions:[];
 const total=Number(report.total||0),pages=Math.max(1,Math.ceil(total/PILOT_FEEDBACK_PAGE_SIZE));
 pilotFeedbackPage=Math.min(pilotFeedbackPage,pages-1);
 const averages=report.averages||{};
 const metrics=[
  ["Zaprimljeno",String(total),"ukupno odgovora"],
  ["Prijava",averages.registration_ease==null?"—":Number(averages.registration_ease).toFixed(2)+"/5","jednostavnost prijave"],
  ["Pravila",averages.instructions_clarity==null?"—":Number(averages.instructions_clarity).toFixed(2)+"/5","jasnoća uputstava"],
  ["Slanje aktivnosti",averages.activity_submission_ease==null?"—":Number(averages.activity_submission_ease).toFixed(2)+"/5","jednostavnost slanja"],
  ["Ukupno iskustvo",averages.overall_experience==null?"—":Number(averages.overall_experience).toFixed(2)+"/5","opća ocjena"]
 ];
 if(summaryHost){summaryHost.replaceChildren();for(const [label,value,detail] of metrics){const card=element("div","pilot-feedback-admin-stat");card.append(element("span","",label),element("strong","",value),element("small","",detail));summaryHost.append(card);}}
 const first=total?pilotFeedbackPage*PILOT_FEEDBACK_PAGE_SIZE+1:0;
 const last=Math.min(total,(pilotFeedbackPage+1)*PILOT_FEEDBACK_PAGE_SIZE);
 $("#pilot-feedback-count").textContent=total+" odgovora · "+first+"–"+last;
 $("#pilot-feedback-page").textContent="Stranica "+(pilotFeedbackPage+1)+" od "+pages;
 $("#pilot-feedback-prev").disabled=pilotFeedbackPage===0;
 $("#pilot-feedback-next").disabled=pilotFeedbackPage>=pages-1;
 body.replaceChildren();
 if(!pilotFeedbackRows.length){const tr=document.createElement("tr"),td=cell("Još nema zaprimljenih ocjena.","empty-cell");td.colSpan=7;tr.append(td);body.append(tr);}
 else for(const item of pilotFeedbackRows){
  const tr=document.createElement("tr");
  const note=element("div","",item.improvement_note||"—");
  const values=[formatDate(item.created_at,true),item.registration_ease+"/5",item.instructions_clarity+"/5",item.activity_submission_ease+"/5",item.overall_experience+"/5",item.language||"—",note];
  values.forEach(value=>tr.append(cell(value)));
  setResponsiveCellLabels(tr,["Zaprimljeno","Prijava","Jasnoća pravila","Slanje aktivnosti","Ukupno iskustvo","Jezik","Prijedlog"]);
  body.append(tr);
 }
}
$("#pilot-feedback-prev")?.addEventListener("click",()=>{pilotFeedbackPage=Math.max(0,pilotFeedbackPage-1);loadPilotFeedback().catch(error=>setMessage(dashboardMessage,"Ocjene nisu učitane: "+error.message,"error"));});
$("#pilot-feedback-next")?.addEventListener("click",()=>{pilotFeedbackPage++;loadPilotFeedback().catch(error=>setMessage(dashboardMessage,"Ocjene nisu učitane: "+error.message,"error"));});
$("#pilot-feedback-refresh")?.addEventListener("click",()=>{pilotFeedbackPage=0;loadPilotFeedback().catch(error=>setMessage(dashboardMessage,"Ocjene nisu učitane: "+error.message,"error"));});
$("#pilot-feedback-export")?.addEventListener("click",async()=>{
 try{
  if(!adminCan("analytics.read"))throw new Error("Nemaš dozvolu za izvoz.");
  const rows=[["Zaprimljeno","Prijava","Jasnoća pravila","Slanje aktivnosti","Ukupno iskustvo","Jezik","Prijedlog"]];
  const total=Number((await raceSupabase.rpc("admin_pilot_feedback_report",{p_limit:1,p_offset:0})).data?.total||0);
  for(let offset=0;offset<total;offset+=100){
   const {data,error}=await raceSupabase.rpc("admin_pilot_feedback_report",{p_limit:100,p_offset:offset});
   if(error)throw error;
   for(const item of data?.submissions||[])rows.push([item.created_at,item.registration_ease,item.instructions_clarity,item.activity_submission_ease,item.overall_experience,item.language||"",item.improvement_note||""]);
  }
  downloadCsv("ocjene-pilot-projekta-"+new Date().toISOString().slice(0,10)+".csv",rows);
 }catch(error){setMessage(dashboardMessage,"Izvoz ocjena nije uspio: "+error.message,"error");}
});

async function loadDashboard(){
 setMessage(dashboardMessage,"Učitavanje podataka…");
 const {data:summary,error:summaryError}=await raceSupabase.rpc("admin_dashboard_summary");
 if(summaryError)throw summaryError;
 dashboardSummary=summary||{};
 participantPage=0;activityPage=0;contactPage=0;

 const tableLoads=[
  {label:"Registracije",run:loadParticipantsPage,body:participantsBody},
  {label:"Aktivnosti",run:loadActivitiesPage,body:activitiesBody},
  {label:"Poruke i prijave problema",run:loadContactPage,body:$("#contact-messages-body")||$("#contact-messages-table-body")},
  {label:"Prosječni pejs trkača",run:loadAverageRunnerPace,body:null}
 ];
 const tableResults=await Promise.allSettled(tableLoads.map(item=>item.run()));
 const tableFailures=[];
 tableResults.forEach((result,index)=>{
  if(result.status==="rejected"){
   const item=tableLoads[index],message=result.reason?.message||"Nepoznata greška";
   tableFailures.push(item.label+": "+message);
   if(item.body){
    item.body.replaceChildren();
    const tr=document.createElement("tr"),td=cell("Podaci nisu učitani: "+message,"empty-cell");
    td.colSpan=item.body.closest("table")?.querySelectorAll("thead th").length||8;
    tr.append(td);item.body.append(tr);
   }
  }
 });

 renderStats();
 const optionalLoads=[
  ["Žalbe na aktivnosti",loadActivityAppeals],
  ["Trend aktivnosti",loadActivityTrends],
  ["Historija radnji",loadAuditLog],
  ["Kontrolna lista",loadChecklist],
  ["Operativni centar",loadAdminOperations],
  ["Lista administratora",loadAssignableAdmins],
  ["Upravljanje ulogama",loadAdminRoleCenter],
  ["Napredna analitika",loadAdvancedAnalytics],
  ["Dodatni pregledi",loadAdminEnhancements],
  ["Kontrola rizika",loadActivityRiskOverview],
  ["SLA aktivnosti",loadActivitySlaMetrics],
  ["Ocjene pilot-projekta",loadPilotFeedback]
 ];
 const optionalResults=await Promise.allSettled(optionalLoads.map(([,run])=>run()));
 const optionalFailures=optionalResults.flatMap((result,index)=>result.status==="rejected"?[optionalLoads[index][0]+": "+(result.reason?.message||"greška")]:[]);
 await loadWorkQueue();
 const bulkAssignee=$("#activity-bulk-assignee");
 if(bulkAssignee){bulkAssignee.replaceChildren(new Option("Odaberi moderatora…",""));for(const admin of assignableAdmins)bulkAssignee.add(new Option(admin.email,admin.user_id));bulkAssignee.disabled=!adminCan("is_super_admin");}
 const canReviewActivities=adminCan("activities.review");
 $("#activity-bulk-approve").disabled=!canReviewActivities;
 $("#activity-bulk-reject").disabled=!canReviewActivities;
 $("#activity-bulk-assign").disabled=!adminCan("is_super_admin");
 const refreshedAt=$("#admin-last-updated");
 if(refreshedAt)refreshedAt.textContent="Podaci osvježeni: "+formatDate(new Date().toISOString(),true);
 const failures=[...tableFailures,...optionalFailures];
 if(failures.length){
  console.warn("Some admin sections could not be refreshed:",failures);
  setMessage(dashboardMessage,"Osnovni podaci su učitani. Sekcije s poteškoćama: "+failures.join(" · "),"error");
 }else setMessage(dashboardMessage,"Sve dostupne tabele i sekcije su uspješno učitane.","success");
}

function renderStats(){
 const x=dashboardSummary,pp=Number(x.participants_pending||0),ap=Number(x.activities_pending||0);
 $("#stat-total-activities").textContent=String(x.activities_total||0);$("#stat-approved-activities").textContent=String(x.activities_approved||0);
 $("#stat-problem-reports").textContent=String(x.problem_reports||0);$("#stat-participants").textContent=String(x.participants_total||0);
 $("#stat-pending-participants").textContent=String(pp);$("#stat-pending-activities").textContent=String(ap);
 $("#stat-kilometres").textContent=new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(Number(x.approved_km||0));
 $("#stat-new-messages").textContent=String(x.contact_new||0);$("#stat-finished-participants").textContent=String(x.finishers||0);
 $("#stat-clubs").textContent=String(x.clubs_total||0);$("#stat-club-members").textContent=String(x.club_members||0);
 $("#quick-pending-participants").textContent=String(pp);$("#quick-pending-activities").textContent=String(ap);$("#quick-new-messages").textContent=String(x.contact_new||0);
 $("#activity-count").textContent=Number(x.activities_total||0)+" aktivnosti";renderAnalytics();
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

async function updatePublicNameConsent(participant, checkbox, nextValue){
 const previous=participant.public_name_consent===true;
 if(!adminCan("registrations.manage")){checkbox.checked=previous;setMessage(dashboardMessage,"Nemaš dozvolu za upravljanje saglasnostima.","error");return;}
 if(nextValue&&!window.confirm("Potvrdi da je učesnik "+participant.full_name+" izričito dao saglasnost za javni prikaz punog imena. Nemoj označiti saglasnost bez njegove potvrde.")){checkbox.checked=previous;return;}
 checkbox.disabled=true;
 try{
  const {error}=await raceSupabase.from("participants").update({public_name_consent:nextValue}).eq("id",participant.id);
  if(error)throw error;
  participant.public_name_consent=nextValue;
  await writeAuditLog("participant_public_name_consent","participant",participant.id,nextValue?"Evidentirana izričita saglasnost za javni prikaz punog imena":"Povučena saglasnost za javni prikaz punog imena",{before:{public_name_consent:previous},after:{public_name_consent:nextValue},participant_code:participant.participant_code});
  setMessage(dashboardMessage,nextValue?"Saglasnost je sačuvana. Javni spisak prikazuje puno ime nakon osvježavanja stranice.":"Saglasnost je isključena. Javni spisak prikazuje inicijale nakon osvježavanja stranice.","success");
 }catch(error){checkbox.checked=previous;setMessage(dashboardMessage,"Saglasnost nije promijenjena: "+(error?.message||"greška u vezi"),"error");}
 finally{checkbox.disabled=false;}
}
function renderParticipants(){
 const rows=participants,totalRows=participantTotal;
 participantPage=Math.min(participantPage,Math.max(0,Math.ceil(totalRows/ADMIN_PAGE_SIZE)-1));
 renderPagination($("#participants-pagination"),totalRows,participantPage,ADMIN_PAGE_SIZE,next=>{participantPage=next;loadParticipantsPage().catch(showDashboardLoadError);});
 const countNode=$("#participant-count");if(countNode)countNode.textContent=totalRows+(totalRows===1?" učesnik":" učesnika");
 participantsBody.replaceChildren();
 if(!rows.length){const tr=document.createElement("tr"),td=cell("Nema učesnika koji odgovaraju odabranim kriterijima.","empty-cell");td.colSpan=10;tr.append(td);participantsBody.append(tr);return;}
 for(const p of rows){
  const tr=document.createElement("tr"),nameEditor=element("div","admin-participant-name-editor");
  const nameParts=String(p.full_name||"").trim().split(/\s+/).filter(Boolean);
  const firstName=element("input","admin-participant-name-input"),lastName=element("input","admin-participant-name-input");
  firstName.type="text";firstName.maxLength=80;firstName.autocomplete="given-name";firstName.placeholder="Ime";firstName.value=nameParts.shift()||"";firstName.setAttribute("aria-label","Ime učesnika");
  lastName.type="text";lastName.maxLength=100;lastName.autocomplete="family-name";lastName.placeholder="Prezime";lastName.value=nameParts.join(" ");lastName.setAttribute("aria-label","Prezime učesnika");
  const nameSave=actionButton("Sačuvaj ime","secondary",()=>saveParticipantName(p,firstName,lastName,nameSave));
  nameEditor.append(firstName,lastName,nameSave,element("span","secondary-cell",p.participant_code));tr.append(cell(nameEditor));
  const contact=document.createElement("div");contact.append(element("span","primary-cell",p.email),element("span","secondary-cell",p.is_minor?"Maloljetni učesnik":"Punoljetni učesnik"));
  if(p.is_minor&&p.guardian_name)contact.append(element("span","secondary-cell","Staratelj: "+p.guardian_name));contact.append(element("span","secondary-cell","Dob: "+(p.age??"—")+" godina"));tr.append(cell(contact));
  tr.append(cell(genderLabels[p.gender]||"Nije navedeno"));
  const location=document.createElement("div");location.append(element("span","primary-cell",countryFlag(p.country)),element("span","secondary-cell",p.city||"Mjesto nije navedeno"));tr.append(cell(location));
  const ageCell=document.createElement("div");ageCell.append(element("span","primary-cell",ageGroup(p.age)),element("span","secondary-cell",p.age?p.age+" navršenih godina":"Dob nije navedena"));tr.append(cell(ageCell));
  const clubCell=document.createElement("div"),clubInput=element("input","admin-club-input");clubInput.type="text";clubInput.maxLength=120;clubInput.value=p.club_name||"";clubInput.placeholder="Nije naveden";clubInput.setAttribute("aria-label","Sportski klub učesnika");
  const clubSave=actionButton("Sačuvaj","",()=>saveParticipantClub(p,clubInput,clubSave));clubCell.append(clubInput,clubSave);tr.append(cell(clubCell),cell(formatDate(p.created_at,true)));
  const km=Number(p._approved_km||0),activityCount=Number(p._activity_count||0),distance=document.createElement("div");
  distance.append(element("span","primary-cell",new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(km)+" / 4 km"),
   element("span","secondary-cell",km>=4?(p.achievement_approved?"Cilj odobren · diploma dostupna":"Minimum ostvaren · čeka odobrenje"):"Preostalo: "+new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(Math.max(0,4-km))+" km"),
   element("span","secondary-cell",activityCount+(activityCount===1?" prijavljena aktivnost":" prijavljenih aktivnosti")));
  tr.append(cell(distance),cell(statusPill(p.registration_status)));
  const actions=element("div","row-actions");
  const consentLabel=element("label","participant-consent-control");
  const consentCheckbox=element("input","participant-consent-checkbox");
  consentCheckbox.type="checkbox";consentCheckbox.checked=p.public_name_consent===true;consentCheckbox.disabled=!adminCan("registrations.manage");
  consentCheckbox.setAttribute("aria-label","Saglasnost za javni prikaz punog imena za "+p.full_name);
  consentCheckbox.addEventListener("change",()=>updatePublicNameConsent(p,consentCheckbox,consentCheckbox.checked));
  consentLabel.append(consentCheckbox,element("span","","Saglasnost za javno ime"));
  consentLabel.append(element("small","participant-consent-state",p.public_name_consent===true?"Evidentirana":"Nije data"));
  actions.append(consentLabel);
  if(p.registration_status!=="approved")actions.append(actionButton("Odobri","approve",()=>updateParticipant(p,"approved")));
  if(p.registration_status!=="rejected")actions.append(actionButton("Odbij","reject",()=>updateParticipant(p,"rejected")));
  if(p.registration_status!=="pending")actions.append(actionButton("Vrati na čekanje","",()=>updateParticipant(p,"pending")));
  if(p.registration_status==="approved"&&km>=4&&!p.achievement_approved)actions.append(actionButton("Odobri cilj / diplomu","approve",()=>updateAchievement(p,true)));
  else if(p.achievement_approved)actions.append(actionButton("Poništi diplomu","reject",()=>updateAchievement(p,false)));
  actions.append(actionButton("Detalji","secondary",()=>openParticipantDetails(p)),actionButton("Izbriši prijavu","reject delete-participant",()=>deleteParticipant(p,activityCount)));
  tr.append(cell(actions));setResponsiveCellLabels(tr,["Učesnik","Kontakt i dob","Spol","Lokacija","Dobna grupa","Sportski klub","Datum prijave","Kilometraža i diploma","Status prijave","Odluka i upravljanje"]);participantsBody.append(tr);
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

async function saveParticipantName(participant, firstInput, lastInput, button) {
  if(!adminCan("registrations.manage")){setMessage(dashboardMessage,"Tvoj administratorski nalog nema ovlaštenje za uređivanje podataka učesnika.","error");return;}
  const firstName=firstInput.value.trim().replace(/\s+/g," ");
  const lastName=lastInput.value.trim().replace(/\s+/g," ");
  if(!firstName||!lastName){setMessage(dashboardMessage,"Unesi i ime i prezime učesnika.","error");return;}
  if(firstName.length>80||lastName.length>100){setMessage(dashboardMessage,"Ime može imati najviše 80, a prezime 100 znakova.","error");return;}
  const fullName=firstName+" "+lastName;
  const previousName=participant.full_name||"";
  if(fullName===previousName){setMessage(dashboardMessage,"Ime i prezime nisu promijenjeni.");return;}
  button.disabled=true;
  const {error}=await raceSupabase.from("participants").update({full_name:fullName}).eq("id",participant.id);
  button.disabled=false;
  if(error){setMessage(dashboardMessage,"Ime i prezime nisu sačuvani: "+error.message,"error");return;}
  participant.full_name=fullName;
  await writeAuditLog("participant_name_update","participant",participant.id,"Ažurirano ime i prezime učesnika "+participant.participant_code,{participant_code:participant.participant_code,before:{full_name:previousName},after:{full_name:fullName}});
  await loadParticipantsPage();
  setMessage(dashboardMessage,"Ime i prezime su sačuvani. Javni poredak će prikazati novo ime pri sljedećem osvježavanju.","success");
}

async function saveParticipantClub(participant, input, button) {
  if(!adminCan("clubs.manage")){setMessage(dashboardMessage,"Tvoj administratorski nalog nema ovlaštenje za uređivanje klubova.","error");return;}
  const clubName = input.value.trim();
  const previousClubName = participant.club_name || null;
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
  await writeAuditLog("participant_club_update","participant",participant.id,"Ažuriran sportski klub učesnika "+participant.participant_code,{participant_code:participant.participant_code,before:{club_name:previousClubName},after:{club_name:clubName||null}});
  await loadDashboardSummary();await loadParticipantsPage();renderStats();
  setMessage(dashboardMessage, "Podatak o klubu je ažuriran.", "success");
}

function printIssuedCertificate(cert) {
  const safe=value=>String(value??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
  const popup=window.open("","_blank","width=1000,height=760");
  if(!popup){setMessage(dashboardMessage,"Preglednik je blokirao prozor za štampu. Dozvoli iskačuće prozore za ovaj sajt.","error");return;}
  const name=safe(cert.participant_name),number=safe(cert.certificate_number),km=Number(cert.approved_km).toFixed(2),date=new Date(cert.issued_at).toLocaleDateString("bs-BA");
  popup.document.write('<!doctype html><html lang="bs"><meta charset="utf-8"><title>Diploma '+number+'</title><style>@page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}body{margin:0;background:#f2f4f7;font-family:Georgia,serif;color:#182d43}.sheet{height:180mm;border:8px double #b58a48;padding:18mm 20mm;text-align:center;background:#fff}.eyebrow{font:700 12px Arial;letter-spacing:.28em;color:#98713b}.title{font-size:42px;letter-spacing:.08em;margin:12mm 0 7mm;color:#183550}.name{font-size:36px;font-weight:bold;margin:8mm 0;color:#a47b3d}.copy{font-size:18px;line-height:1.7}.foot{display:flex;justify-content:space-between;margin-top:18mm;font:12px Arial}.number{font:700 13px Arial;letter-spacing:.1em;color:#7a8794}.rule{width:55%;margin:0 auto;border-top:1px solid #c8a66b}</style><div class="sheet"><div class="eyebrow">PRVA VIRTUALNA NOVOGODIŠNJA TRKA U TUZLI</div><div class="title">DIPLOMA</div><div class="copy">Dodjeljuje se učesniku</div><div class="name">'+name+'</div><div class="rule"></div><p class="copy">za uspješno ostvaren sportski izazov i najmanje 4 km<br>u periodu od 15.12.2026. do 03.01.2027.</p><p class="number">'+number+' · '+km+' km</p><div class="foot"><span>Tuzla, '+date+'</span><span>Organizator Virtualne novogodišnje trke</span></div></div><script>window.onload=()=>setTimeout(()=>window.print(),350)<\/script></html>');
  popup.document.close();
}
async function updateAchievement(participant, approved) {
  if(!adminCan("diplomas.manage")){setMessage(dashboardMessage,"Tvoj administratorski nalog nema ovlaštenje za izdavanje ili povlačenje diploma.","error");return;}
  const action=approved?"izdati zvaničnu diplomu":"povući postojeću diplomu";
  if(!window.confirm("Želiš li "+action+" za "+participant.full_name+"?"))return;
  const rpc=approved?"admin_issue_certificate":"admin_revoke_certificate";
  const {data,error}=await raceSupabase.rpc(rpc,{p_participant_id:participant.id});
  if(error){setMessage(dashboardMessage,"Promjena statusa diplome nije sačuvana: "+error.message,"error");return;}
  if(approved&&data)printIssuedCertificate(data);
  await writeAuditLog("certificate_"+(approved?"issued":"revoked"),"participant",participant.id,(approved?"Izdana diploma ":"Povučena diploma ")+participant.participant_code,{participant_code:participant.participant_code,certificate_number:data?.certificate_number||null,approved_km:data?.approved_km||participant.approved_km});
  await loadDashboard();
}

async function updateParticipant(participant, nextStatus) {
  if(!adminCan("registrations.manage")){setMessage(dashboardMessage,"Tvoj administratorski nalog nema ovlaštenje za upravljanje registracijama.","error");return;}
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
  await writeAuditLog("participant_status","participant",participant.id,"Status prijave "+participant.participant_code+" promijenjen na "+nextStatus,{participant_code:participant.participant_code,before:{registration_status:participant.registration_status},after:{registration_status:nextStatus}});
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

function renderActivities(){
 const rows=activities,totalRows=activityTotal;
 renderPagination($("#activities-pagination"),totalRows,activityPage,ADMIN_PAGE_SIZE,next=>{activityPage=next;loadActivitiesPage().catch(showDashboardLoadError);});
 const summary=$("#activity-filter-summary");if(summary)summary.textContent=activitySummaryUnavailable
  ? "Ukupno: "+totalRows+" aktivnosti. Tabela je učitana; zbirna analitika je privremeno nedostupna."
  : "Ukupno: "+totalRows+" aktivnosti · "+new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(Number(activitySummary.km||0))+" km · "+Number(activitySummary.pending||0)+" na čekanju · "+Number(activitySummary.approved||0)+" odobreno. Zbir obuhvata sve rezultate filtera.";
 activitiesBody.replaceChildren();if(!rows.length){const tr=document.createElement("tr"),td=cell("Nema aktivnosti koje odgovaraju odabranim kriterijima.","empty-cell");td.colSpan=6;tr.append(td);activitiesBody.append(tr);renderActivitySelectionCount();return;}
 for(const activity of rows){
  const participant=Array.isArray(activity.participants)?activity.participants[0]:activity.participants;
  const tr=document.createElement("tr"),person=document.createElement("div"),pick=element("input","");pick.type="checkbox";pick.checked=selectedActivityIds.has(activity.id);pick.setAttribute("aria-label","Označi aktivnost "+(participant?.participant_code||""));pick.addEventListener("change",()=>{if(pick.checked)selectedActivityIds.add(activity.id);else selectedActivityIds.delete(activity.id);renderActivitySelectionCount();});person.append(pick,element("span","primary-cell",participant?.full_name||"Nepoznat učesnik"),element("span","secondary-cell",participant?.participant_code||""));tr.append(cell(person));
  const type=document.createElement("div");type.append(element("span","primary-cell",activityLabels[activity.activity_type]||activity.activity_type),element("span","secondary-cell",activity.participant_note||""));
  const duplicate=Boolean(activity.is_duplicate);
  const activityDeadline=participantActivityDeadline(participant);
  const outsidePeriod=activity.activity_date<EVENT_START_DATE||activity.activity_date>activityDeadline;
  if(duplicate)type.append(element("span","review-warning","Mogući duplikat — provjeri dokaz"));if(outsidePeriod)type.append(element("span","review-warning","Datum izvan perioda događaja"));const waitingHours=Math.max(0,(Date.now()-new Date(activity.created_at).getTime())/3600000);if(activity.review_status==="pending"&&waitingHours>=24)type.append(element("span","review-warning",waitingHours>=48?"Čeka preko 48 sati":"Čeka preko 24 sata"));
  tr.append(cell(type),cell(formatDate(activity.activity_date)),cell(new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(Number(activity.distance_km))+" km"));
  const proofCell=document.createElement("td");if(activity.proof_object_path){const proofSlot=element("div","proof-slot"),proofButton=actionButton("Pripremi link dokaza","",()=>createStorageLink(activity.proof_object_path,proofSlot,proofButton,"Otvori dokaz (5 min)"));proofSlot.append(proofButton);proofCell.append(proofSlot);}else proofCell.append(element("span","review-warning",activity.source_provider==="strava"?"STRAVA · POVEZANA AKTIVNOST":activity.submission_method==="quick"?"BRZI UNOS · IME I KILOMETRI":"RUČNI UNOS · BEZ DOKAZA"));
  if(activity.photo_object_path){const photoSlot=element("div","proof-slot"),photoButton=actionButton("Pripremi link fotografije","secondary",()=>createStorageLink(activity.photo_object_path,photoSlot,photoButton,"Otvori fotografiju (5 min)"));photoSlot.append(photoButton);proofCell.append(photoSlot);}tr.append(proofCell);
  const review=document.createElement("div");review.append(statusPill(activity.review_status));if(activity.review_note)review.append(element("span","secondary-cell","Napomena: "+activity.review_note));if(activity.reviewed_at)review.append(element("span","secondary-cell","Pregledano: "+formatDate(activity.reviewed_at,true)));
  const actions=element("div","row-actions");const detailsButton=actionButton("Detalji","secondary",()=>openActivityDetails(activity));actions.append(detailsButton);if(activity.review_status!=="approved"){const approve=actionButton("Odobri","approve",()=>reviewActivity(activity,"approved"));approve.disabled=!adminCan("activities.review");actions.append(approve);}if(activity.review_status!=="rejected"){const reject=actionButton("Odbij","reject",()=>reviewActivity(activity,"rejected"));reject.disabled=!adminCan("activities.review");actions.append(reject);}review.append(actions);tr.append(cell(review));
  setResponsiveCellLabels(tr,["Odabir / učesnik","Aktivnost","Datum","Udaljenost","Dokaz i fotografija","Status i odluka"]);activitiesBody.append(tr);
 }
 renderActivitySelectionCount();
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
  if(!adminCan("activities.review")){setMessage(dashboardMessage,"Tvoj administratorski nalog nema ovlaštenje za moderiranje aktivnosti.","error");return;}
  const verb = nextStatus === "approved" ? "odobriti" : "odbiti";
  if(nextStatus==="approved"&&["running","walking"].includes(String(activity.activity_type||""))&&!(Number(activity.duration_seconds)>0)){
    setMessage(dashboardMessage,"Prije odobravanja trčanja ili hodanja unesi stvarno trajanje u detaljima aktivnosti nakon pregleda dokaza.","error");
    openActivityDetails(activity);
    return;
  }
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
  await writeAuditLog("activity_review","activity",activity.id,"Aktivnost "+activity.distance_km+" km označena kao "+nextStatus,{before:{review_status:activity.review_status,review_note:activity.review_note||null},after:{review_status:nextStatus,review_note:reviewNote.trim()||null},distance_km:Number(activity.distance_km),reason:reviewNote.trim()||null});
  await loadDashboard();
}



async function deleteContactMessage(item) {
  if (!window.confirm("Arhivirati poruku od " + item.name + " (" + item.subject + ")? Poruka i prilozi ostaju sačuvani.")) return;
  const { error } = await raceSupabase.from("contact_messages").update({status:"archived",updated_at:new Date().toISOString()}).eq("id",item.id);
  if (error) { setMessage(dashboardMessage,"Poruka nije arhivirana: "+error.message,"error"); return; }
  await writeAuditLog("message_archive","message",item.id,"Arhivirana kontakt-poruka",{before:{status:item.status||"new"},after:{status:"archived"},category:item.category||"general"});
  await loadDashboardSummary();await loadContactPage();renderStats();
  setMessage(dashboardMessage,"Poruka je arhivirana. Sadržaj i prilozi su sačuvani.","success");
}

async function clearAllContactMessages() {
  if (!window.confirm("Arhivirati SVE kontakt-poruke? Poruke i prilozi ostaju sačuvani i dostupni u filteru Arhivirana.")) return;
  const confirmation=window.prompt("Za potvrdu upiši: ARHIVIRAJ SVE PORUKE");
  if(confirmation!=="ARHIVIRAJ SVE PORUKE"){setMessage(dashboardMessage,"Arhiviranje je otkazano.","error");return;}
  const button=$("#clear-contact-messages");if(button)button.disabled=true;
  try{
    const {data,error}=await fetchAllRows(()=>raceSupabase.from("contact_messages").select("id,status"));
    if(error)throw error;
    const {error:updateError}=await raceSupabase.from("contact_messages").update({status:"archived",updated_at:new Date().toISOString()}).not("id","is",null);
    if(updateError)throw updateError;
    await writeAuditLog("message_bulk_archive","message",null,"Arhivirane sve kontakt-poruke",{count:(data||[]).length,before_statuses:[...new Set((data||[]).map(x=>x.status||"new"))],after:{status:"archived"}});
    $("#contact-status-filter").value="all";contactPage=0;await loadDashboardSummary();await loadContactPage();renderStats();
    setMessage(dashboardMessage,"Kontakt-poruke su arhivirane. Nijedan zapis niti prilog nije trajno izbrisan.","success");
  }catch(error){setMessage(dashboardMessage,"Poruke nisu arhivirane: "+(error?.message||"greška u vezi"),"error");}
  finally{if(button)button.disabled=false;}
}

function renderContactMessages(){
 const body=$("#contact-messages-body");if(!body)return;const rows=contactMessages,totalRows=contactTotal;
 renderPagination($("#messages-pagination"),totalRows,contactPage,ADMIN_PAGE_SIZE,next=>{contactPage=next;loadContactPage().catch(showDashboardLoadError);});
 body.replaceChildren();$("#contact-message-count").textContent=totalRows+" poruka";
 if(!rows.length){const tr=document.createElement("tr"),td=cell("Nema poruka koje odgovaraju odabranim kriterijima.","empty-cell");td.colSpan=9;tr.append(td);body.append(tr);return;}
 for(const item of rows){
  const tr=document.createElement("tr"),sender=document.createElement("div");sender.append(element("span","primary-cell",item.name),element("span","secondary-cell",item.email));tr.append(cell(sender));
  const category=document.createElement("div");category.append(element("span","primary-cell",item.category==="problem"?"Prijava problema":"Opća poruka"));if(item.problem_type)category.append(element("span","secondary-cell",item.problem_type));tr.append(cell(category),cell(item.subject),cell(formatDate(item.created_at,true)),cell(item.message,"contact-message-preview"));
  const attachment=document.createElement("td");if(item.attachment_object_path){const b=actionButton("Pripremi link","",()=>createStorageLink(item.attachment_object_path,attachment,b,"Otvori prilog (5 min)"));attachment.append(b);}else attachment.append(element("span","secondary-cell","—"));tr.append(attachment);
  const status=document.createElement("select");status.className="contact-status-select";status.setAttribute("aria-label","Status kontakt-poruke");
  [["new","Nova"],["read","Pročitana"],["in_progress","U obradi"],["replied","Odgovoreno"],["resolved","Riješeno"],["rejected","Odbijeno"],["archived","Arhivirana"]].forEach(([value,label])=>{const option=document.createElement("option");option.value=value;option.textContent=label;status.append(option);});
  status.value=item.status||"new";status.disabled=!adminCan("support.manage");status.addEventListener("change",async()=>{const prev=item.status||"new",next=status.value;status.disabled=true;try{const {error}=await raceSupabase.from("contact_messages").update({status:next}).eq("id",item.id);if(error)throw error;item.status=next;await writeAuditLog("message_status","message",item.id,"Promijenjen status kontakt-poruke",{before:{status:prev},after:{status:next},category:item.category||"general"});await loadDashboardSummary();renderStats();setMessage(dashboardMessage,"Status kontakt-poruke je ažuriran.","success");}catch(error){status.value=prev;setMessage(dashboardMessage,"Status poruke nije sačuvan: "+(error?.message||"greška u vezi"),"error");}finally{status.disabled=false;}});tr.append(cell(status));
  const replyTemplate=element("select","reply-template-select");replyTemplate.setAttribute("aria-label","Predložak odgovora");const replyOptions=[["standard","Standardni odgovor"],["received","Potvrda prijema"],["details","Tražimo dodatne informacije"],["evidence","Dopuna dokaza aktivnosti"],["resolved","Problem je riješen"],["thanks","Zahvala za učešće"]];for(const [value,label] of replyOptions){const option=document.createElement("option");option.value=value;option.textContent=label;replyTemplate.append(option);}
  const mail=element("a","proof-link","Odgovori e-mailom"),nl=String.fromCharCode(10),greeting="Poštovani/a "+item.name+",",signoff="Organizator Virtualne novogodišnje trke";
  const bodies={standard:[greeting,"","Hvala na javljanju u vezi s događajem Virtualna novogodišnja trka.","","[Upiši odgovor ovdje]","","Srdačan pozdrav,",signoff].join(nl),received:[greeting,"","Potvrđujemo da smo zaprimili Vašu poruku. Organizator će je pregledati i javiti Vam se čim bude moguće.","","Hvala na strpljenju.","",signoff].join(nl),details:[greeting,"","Molimo Vas da nam pošaljete dodatne informacije kako bismo mogli provjeriti Vaš upit. Ako je potrebno, priložite screenshot ili drugi relevantan dokaz.","","Hvala na saradnji.","",signoff].join(nl),evidence:[greeting,"","Molimo Vas da dostavite jasniji dokaz aktivnosti na kojem se mogu provjeriti datum i ostvarena udaljenost. Aktivnost će ostati na čekanju dok se provjera ne završi.","","Hvala na razumijevanju.","",signoff].join(nl),resolved:[greeting,"","Prijavljeni problem je pregledan i riješen. Ako se poteškoća ponovi, slobodno nam se ponovo javite.","","Srdačan pozdrav,",signoff].join(nl),thanks:[greeting,"","Hvala Vam na učešću u Prvoj virtualnoj novogodišnjoj trci u Tuzli. Vaš trud i doprinos zajedničkom izazovu su nam važni.","","Srdačan pozdrav,",signoff].join(nl)};
  const update=()=>{mail.href="mailto:"+encodeURIComponent(item.email)+"?subject="+encodeURIComponent("Re: "+item.subject)+"&body="+encodeURIComponent(bodies[replyTemplate.value]||bodies.standard);};replyTemplate.addEventListener("change",update);update();const reply=element("div","reply-cell");reply.append(replyTemplate,mail);const workflow=element("div","support-workflow");
  const priority=element("select","reply-template-select");priority.setAttribute("aria-label","Prioritet poruke");
  [["low","Nizak prioritet"],["normal","Normalan prioritet"],["high","Visok prioritet"],["urgent","Hitno"]].forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;priority.append(o);});priority.value=item.priority||"normal";priority.disabled=!adminCan("support.manage");
  const assignee=element("select","reply-template-select");assignee.setAttribute("aria-label","Zaduženi administrator");const unassigned=document.createElement("option");unassigned.value="";unassigned.textContent="Nije dodijeljeno";assignee.append(unassigned);
  for(const admin of assignableAdmins){const o=document.createElement("option");o.value=admin.user_id;o.textContent=admin.email;assignee.append(o);}assignee.value=item.assigned_to||"";assignee.disabled=!adminCan("support.manage");
  const note=document.createElement("textarea");note.className="support-internal-note";note.rows=2;note.maxLength=2000;note.placeholder="Interna napomena (samo administratori)";note.value=item.internal_note||"";note.disabled=!adminCan("support.manage");
  const save=actionButton("Sačuvaj obradu","secondary",async()=>{save.disabled=true;const before={priority:item.priority||"normal",assigned_to:item.assigned_to||null,internal_note:item.internal_note||null};const after={priority:priority.value,assigned_to:assignee.value||null,internal_note:note.value.trim()||null};try{const {error}=await raceSupabase.from("contact_messages").update({...after,updated_at:new Date().toISOString()}).eq("id",item.id);if(error)throw error;Object.assign(item,after);await writeAuditLog("support_workflow","message",item.id,"Ažurirana obrada poruke",{before,after});setMessage(dashboardMessage,"Prioritet, zaduženje i interna napomena su sačuvani.","success");}catch(e){setMessage(dashboardMessage,"Obrada poruke nije sačuvana: "+e.message,"error");}finally{save.disabled=false;}});
  const archive=actionButton("Arhiviraj","secondary",()=>deleteContactMessage(item));save.disabled=!adminCan("support.manage");archive.disabled=!adminCan("support.manage");workflow.append(priority,assignee,note,save,archive);
  tr.append(cell(reply),cell(workflow));setResponsiveCellLabels(tr,["Pošiljalac","Vrsta","Tema","Datum","Poruka","Prilog","Status","Odgovor","Podrška / arhiva"]);body.append(tr);
 }
}

async function exportParticipantsCsv(){
 try{
  const result=await fetchAllRows(()=>buildParticipantsQuery());
  if(result.error)throw result.error;
  const filtered=result.data||[];
  if(!filtered.length){setMessage(dashboardMessage,"Nema prijava koje odgovaraju odabranim filterima za izvoz.","error");return;}
  const headers=["Kod učesnika","Ime i prezime","E-mail","Spol","Grad","Država","Dobna grupa","Godine","Sportski klub","Status prijave","Datum prijave"];
  const rows=filtered.map(x=>[x.participant_code,x.full_name,x.email,genderLabels[x.gender]||"Nije navedeno",x.city,x.country,ageGroup(x.age),x.age,x.club_name,labels[x.registration_status]||x.registration_status,formatDate(x.created_at,true)]);
  downloadCsv("virtualna-novogodisnja-trka-prijave-filtrirane.csv",[headers,...rows]);setMessage(dashboardMessage,"CSV filtriranih prijava je pripremljen ("+filtered.length+" zapisa).","success");
 }catch(error){setMessage(dashboardMessage,"Izvoz prijava nije uspio: "+error.message,"error");}
}

async function exportActivitiesCsv(){
 try{
  const {query}=await buildActivitiesQuery();
  const filtered=await fetchQueryRows(query);
  if(!filtered.length){setMessage(dashboardMessage,"Nema aktivnosti koje odgovaraju odabranim filterima za izvoz.","error");return;}
  const headers=["Kod učesnika","Ime i prezime","Vrsta aktivnosti","Datum aktivnosti","Udaljenost (km)","Status provjere","Napomena učesnika","Napomena organizatora","Datum pregleda"];
  const rows=filtered.map(x=>{const p=Array.isArray(x.participants)?x.participants[0]:x.participants;return[p?.participant_code,p?.full_name,activityLabels[x.activity_type]||x.activity_type,formatDate(x.activity_date),x.distance_km,labels[x.review_status]||x.review_status,x.participant_note,x.review_note,formatDate(x.reviewed_at,true)];});
  downloadCsv("virtualna-novogodisnja-trka-aktivnosti-filtrirane.csv",[headers,...rows]);setMessage(dashboardMessage,"CSV filtriranih aktivnosti je pripremljen ("+filtered.length+" zapisa).","success");
 }catch(error){setMessage(dashboardMessage,"Izvoz aktivnosti nije uspio: "+error.message,"error");}
}

$("#export-activities-button")?.addEventListener("click", exportActivitiesCsv);

$("#export-csv-button").addEventListener("click", exportParticipantsCsv);

async function getFilteredParticipantEmails(){
 const result=await fetchAllRows(()=>buildParticipantsQuery());
 if(result.error)throw result.error;
 const seen=new Set();
 return (result.data||[]).map(row=>String(row.email||"").trim()).filter(email=>{
  const key=email.toLocaleLowerCase("en");
  if(!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||seen.has(key))return false;
  seen.add(key);return true;
 });
}
function downloadEmailText(filename, emails){
 const content="\\uFEFF"+emails.join("\\r\\n")+"\\r\\n";
 const blob=new Blob([content],{type:"text/plain;charset=utf-8"});
 const url=URL.createObjectURL(blob),link=document.createElement("a");
 link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();
 window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function exportParticipantEmailList(){
 const button=$("#export-email-list-button");if(button)button.disabled=true;
 try{
  const emails=await getFilteredParticipantEmails();
  if(!emails.length){setMessage(dashboardMessage,"Nema važećih e-mail adresa za odabrane filtere.","error");return;}
  downloadCsv("virtualna-trka-e-mail-adrese.csv",[["E-mail"],...emails.map(email=>[email])]);
  setMessage(dashboardMessage,"CSV lista je preuzeta: "+emails.length+" jedinstvenih adresa, svaka u zasebnom redu. Datoteku možeš otvoriti u Excelu ili Notepadu.","success");
 }catch(error){setMessage(dashboardMessage,"Izvoz e-mail adresa nije uspio: "+(error?.message||"greška u vezi"),"error");}
 finally{if(button)button.disabled=false;}
}
async function exportParticipantEmailListTxt(){
 const button=$("#export-email-list-txt-button");if(button)button.disabled=true;
 try{
  const emails=await getFilteredParticipantEmails();
  if(!emails.length){setMessage(dashboardMessage,"Nema važećih e-mail adresa za odabrane filtere.","error");return;}
  downloadEmailText("virtualna-trka-e-mail-adrese.txt",emails);
  setMessage(dashboardMessage,"TXT lista je preuzeta: "+emails.length+" adresa, svaka u svom redu. Otvori datoteku desnim klikom → Otvori pomoću → Notepad.","success");
 }catch(error){setMessage(dashboardMessage,"Preuzimanje TXT liste nije uspjelo: "+(error?.message||"greška u vezi"),"error");}
 finally{if(button)button.disabled=false;}
}
async function copyParticipantEmailList(){
 const button=$("#copy-email-list-button");if(button)button.disabled=true;
 try{
  const emails=await getFilteredParticipantEmails();
  if(!emails.length){setMessage(dashboardMessage,"Nema važećih e-mail adresa za odabrane filtere.","error");return;}
  await navigator.clipboard.writeText(emails.join(", "));
  setMessage(dashboardMessage,"Kopirano "+emails.length+" jedinstvenih adresa. U Gmailu ih zalijepi u BCC polje radi zaštite privatnosti primalaca.","success");
 }catch(error){setMessage(dashboardMessage,"Kopiranje nije uspjelo. Provjeri dozvolu međuspremnika ili preuzmi CSV listu.","error");}
 finally{if(button)button.disabled=false;}
}
$("#export-email-list-button")?.addEventListener("click",exportParticipantEmailList);
$("#export-email-list-txt-button")?.addEventListener("click",exportParticipantEmailListTxt);
$("#copy-email-list-button")?.addEventListener("click",copyParticipantEmailList);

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
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    // Never leave the mobile login form disabled indefinitely when Auth is unreachable.
    const authController = new AbortController();
    const authTimeout = window.setTimeout(() => authController.abort(), 15000);
    let response;
    try {
      response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
        method: "POST",
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password }),
        signal: authController.signal
      });
    } catch (networkError) {
      if (networkError?.name === "AbortError") {
        throw new Error("Supabase prijava ne odgovara. Provjeri internet vezu i pokušaj ponovo.");
      }
      throw new Error("Nije moguće povezati se sa servisom za prijavu. Provjeri internet vezu i pokušaj ponovo.");
    } finally {
      window.clearTimeout(authTimeout);
    }
    let authData = {};
    try { authData = await response.json(); } catch {}
    if (!response.ok) {
      const detail = authData.msg || authData.message || authData.error_description || authData.error || "";
      if (response.status === 400 || response.status === 401) {
        throw new Error("E-mail ili lozinka nisu ispravni. Provjeri podatke i pokušaj ponovo.");
      }
      if (response.status === 429) {
        throw new Error("Previše pokušaja prijave. Sačekaj nekoliko minuta pa pokušaj ponovo.");
      }
      throw new Error(detail || "Prijava nije uspjela (HTTP " + response.status + ").");
    }
    if (!authData.access_token || !authData.refresh_token || !authData.user) {
      throw new Error("Supabase nije vratio potpunu prijavnu sesiju. Pokušaj ponovo.");
    }
    const { data: sessionData, error: sessionError } = await raceSupabase.auth.setSession({
      access_token: authData.access_token,
      refresh_token: authData.refresh_token
    });
    if (sessionError) throw sessionError;
    const authorized = await verifyAdministrator(sessionData.user || authData.user);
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

$("#participant-search").addEventListener("input", debounce(()=>{participantPage=0;loadParticipantsPage().catch(showDashboardLoadError);},250));
$("#participant-filter").addEventListener("change", () => { participantPage=0;loadParticipantsPage().catch(showDashboardLoadError); });
$("#participant-age-filter")?.addEventListener("change", () => { participantPage=0;loadParticipantsPage().catch(showDashboardLoadError); });
$("#participant-date-from")?.addEventListener("change", () => { participantPage=0;loadParticipantsPage().catch(showDashboardLoadError); });
$("#participant-date-to")?.addEventListener("change", () => { participantPage=0;loadParticipantsPage().catch(showDashboardLoadError); });
$("#activity-search").addEventListener("input", debounce(()=>{activityPage=0;loadActivitiesPage().catch(showDashboardLoadError);},250));
$("#activity-filter").addEventListener("change", () => { activityPage=0;loadActivitiesPage().catch(showDashboardLoadError); });
$("#activity-type-filter")?.addEventListener("change", () => { activityPage=0;loadActivitiesPage().catch(showDashboardLoadError); });
$("#activity-assignment-filter")?.addEventListener("change", () => { activityPage=0;loadActivitiesPage().catch(showDashboardLoadError); });
$("#activity-date-from")?.addEventListener("change", () => { activityPage=0;loadActivitiesPage().catch(showDashboardLoadError); });
$("#activity-date-to")?.addEventListener("change", () => { activityPage=0;loadActivitiesPage().catch(showDashboardLoadError); });
$("#clear-contact-messages")?.addEventListener("click", clearAllContactMessages);
$("#contact-message-search")?.addEventListener("input", debounce(()=>{contactPage=0;loadContactPage().catch(showDashboardLoadError);},250));
$("#contact-status-filter")?.addEventListener("change", () => { contactPage=0;loadContactPage().catch(showDashboardLoadError); });
$("#contact-message-refresh")?.addEventListener("click", async () => {
  try { await loadContactPage(); }
  catch (error) { setMessage(dashboardMessage, "Poruke nisu učitane: " + error.message, "error"); }
});


["#audit-search","#audit-action-filter","#audit-date-from","#audit-date-to"].forEach(selector=>$(selector)?.addEventListener(selector==="#audit-search"?"input":"change",renderAuditLogs));
$("#audit-refresh")?.addEventListener("click",loadAuditLog);
$("#checklist-refresh")?.addEventListener("click",()=>loadChecklist().catch(error=>setMessage($("#checklist-message"),"Kontrolna lista nije učitana: "+error.message,"error")));
$("#audit-export")?.addEventListener("click",()=>{
 const query=($("#audit-search")?.value||"").trim().toLocaleLowerCase("bs"),filter=$("#audit-action-filter")?.value||"all",from=$("#audit-date-from")?.value||"",to=$("#audit-date-to")?.value||"";
 const rows=auditLogs.filter(item=>{const haystack=[item.actor_email,item.action,item.entity_type,item.entity_id,item.summary,JSON.stringify(item.metadata||{})].filter(Boolean).join(" ").toLocaleLowerCase("bs"),day=String(item.created_at||"").slice(0,10);return(filter==="all"||item.entity_type===filter)&&haystack.includes(query)&&(!from||day>=from)&&(!to||day<=to);});
 downloadCsv("audit-trail-"+new Date().toISOString().slice(0,10)+".csv",[["Vrijeme","Administrator","Oblast","Radnja","ID zapisa","Opis","Metapodaci"],...rows.map(x=>[formatDate(x.created_at,true),x.actor_email,x.entity_type,x.action,x.entity_id,x.summary,JSON.stringify(x.metadata||{})])]);
});
$("#notifications-refresh")?.addEventListener("click",loadAdminNotifications);
$("#email-outbox-refresh")?.addEventListener("click",loadEmailOutbox);
$("#system-health-refresh")?.addEventListener("click",loadSystemHealth);
$("#participant-detail-close")?.addEventListener("click",()=>$("#participant-detail-dialog")?.close());
$("#participant-detail-dialog")?.addEventListener("click",event=>{if(event.target===$("#participant-detail-dialog"))$("#participant-detail-dialog").close();});
$("#print-pdf-report")?.addEventListener("click",()=>{const old=document.title;document.title="Izvjestaj-virtualna-novogodisnja-trka-2026-2027";window.print();window.setTimeout(()=>document.title=old,1000);});
$("#export-full-report")?.addEventListener("click",async()=>{
 const button=$("#export-full-report");if(button)button.disabled=true;
 try{
  const [peopleResult,activityResult]=await Promise.all([
   fetchAllRows(()=>raceSupabase.from("participants").select("id,participant_code,full_name,email,country,city,club_name,registration_status,created_at").order("created_at",{ascending:false})),
   fetchAllRows(()=>raceSupabase.from("activity_submissions").select("id,participant_id,activity_type,distance_km,activity_date,review_status,review_note,participant_note,participants!activity_submissions_participant_id_fkey(participant_code,full_name,country,city,club_name)").order("created_at",{ascending:false}))
  ]);
  if(peopleResult.error)throw peopleResult.error;
  if(activityResult.error)throw activityResult.error;
  const people=peopleResult.data||[],activityRows=activityResult.data||[];
  const peopleById=new Map(people.map(p=>[p.id,p]));
  const rows=[["VRSTA ZAPISA","KOD UČESNIKA","IME I PREZIME","E-MAIL","DRŽAVA","GRAD","KLUB","STATUS","VRSTA AKTIVNOSTI","DATUM","KM","NAPOMENA"],
   ["SAŽETAK"],["Ukupno prijava",dashboardSummary.participants_total||0],["Odobrene prijave",dashboardSummary.participants_approved||0],["Prijave na čekanju",dashboardSummary.participants_pending||0],["Ukupno aktivnosti",dashboardSummary.activities_total||0],["Odobrene aktivnosti",dashboardSummary.activities_approved||0],["Odobreni kilometri",dashboardSummary.approved_km||0],[""],["UČESNICI"],
   ...people.map(x=>["Učesnik",x.participant_code,x.full_name,x.email,x.country,x.city,x.club_name,labels[x.registration_status]||x.registration_status,"",formatDate(x.created_at,true),"",""]),
   [""],["AKTIVNOSTI"],
   ...activityRows.map(x=>{const p=Array.isArray(x.participants)?x.participants[0]:x.participants||peopleById.get(x.participant_id);return["Aktivnost",p?.participant_code,p?.full_name,"",p?.country,p?.city,p?.club_name,labels[x.review_status]||x.review_status,activityLabels[x.activity_type]||x.activity_type,formatDate(x.activity_date),x.distance_km,x.review_note||x.participant_note||""];})
  ];
  downloadCsv("virtualna-novogodisnja-trka-zavrsni-izvjestaj.csv",rows);setMessage(dashboardMessage,"Završni izvještaj je pripremljen. "+people.length+" prijava i "+activityRows.length+" aktivnosti.","success");
 }catch(error){setMessage(dashboardMessage,"Završni izvještaj nije pripremljen: "+error.message,"error");}
 finally{if(button)button.disabled=false;}
});



const passwordInput = $("#admin-password");
$("#toggle-password")?.addEventListener("click", () => {
  const reveal = passwordInput.type === "password";
  passwordInput.type = reveal ? "text" : "password";
  $("#toggle-password").textContent = reveal ? "Sakrij" : "Prikaži";
  $("#toggle-password").setAttribute("aria-pressed", String(reveal));
});

raceSupabase.auth.getSession().then(async ({ data, error }) => {
  if (error || !data.session?.user || recoveryCallbackInUrl) return;
  try {
    await verifyAdministrator(data.session.user);
  } catch (adminError) {
    await raceSupabase.auth.signOut();
    setDashboardVisible(false);
    setMessage(loginMessage, adminError.message || "Ovaj račun nema administratorski pristup.", "error");
  }
});


async function sendAdminPasswordRecovery(email) {
  // Use the same Supabase Auth client as the login and recovery flow.
  // The redirect must point to the deployed GitHub Pages admin screen.
  const redirectTo = new URL("./admin.html", window.location.href).toString();
  const { error } = await raceSupabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) {
    const message = error.message || "Supabase Auth nije prihvatio zahtjev.";
    if (/redirect|url|not allowed/i.test(message)) {
      throw new Error("Supabase blokira povratni link. U Authentication → URL Configuration dodaj tačno: " + redirectTo);
    }
    if (/rate limit|too many requests/i.test(message)) {
      throw new Error("Previše zahtjeva. Sačekaj nekoliko minuta pa pokušaj ponovo.");
    }
    throw new Error(message);
  }
}
$("#forgot-password-button")?.addEventListener("click", async () => {
  const emailInput = $("#admin-email");
  const email = emailInput.value.trim();
  if (!emailInput.reportValidity() || !email) {
    emailInput.focus();
    setMessage(loginMessage, "Unesi e-mail adresu administratorskog računa.", "error");
    return;
  }
  const button = $("#forgot-password-button");
  button.disabled = true;
  setMessage(loginMessage, "Šaljem sigurnosni link za promjenu lozinke…");
  try {
    await sendAdminPasswordRecovery(email);
    setMessage(loginMessage, "Ako administratorski račun postoji, poslan je link za promjenu lozinke. Provjeri Inbox i Spam/Junk folder.", "success");
  } catch (error) {
    console.error("Admin password recovery request failed:", error);
    setMessage(loginMessage, "Slanje linka nije uspjelo: " + (error?.message || "Provjeri internet vezu i pokušaj ponovo."), "error");
  } finally {
    button.disabled = false;
  }
});

recoveryForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const passwordInput = $("#new-admin-password");
  const confirmationInput = $("#confirm-admin-password");
  const password = passwordInput?.value || "";
  const confirmation = confirmationInput?.value || "";

  if (!passwordInput || !confirmationInput) {
    setMessage(loginMessage, "Polja za novu lozinku nisu dostupna. Osvježi stranicu i otvori novi link za oporavak.", "error");
    return;
  }
  if (password.length < 10) {
    setMessage(loginMessage, "Nova lozinka mora imati najmanje 10 znakova.", "error");
    passwordInput.focus();
    return;
  }
  if (password !== confirmation) {
    setMessage(loginMessage, "Potvrda lozinke se ne podudara.", "error");
    confirmationInput.focus();
    return;
  }

  const button = recoveryForm.querySelector('button[type="submit"]');
  if (button) button.disabled = true;
  passwordInput.disabled = true;
  confirmationInput.disabled = true;
  setMessage(loginMessage, "Sigurno spremam novu lozinku…");
  try {
    const { data: sessionData, error: sessionError } = await raceSupabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData?.session?.access_token) {
      throw new Error("Link za promjenu lozinke nije aktivan ili je istekao. Zatraži novi link.");
    }

    // Use the Supabase Auth SDK so the password update follows the active recovery session.
    const { data, error } = await raceSupabase.auth.updateUser({ password });
    if (error) throw error;
    if (!data?.user) throw new Error("Supabase nije potvrdio promjenu lozinke.");

    await raceSupabase.auth.signOut({ scope: "local" });
    if (recoveryPanel) recoveryPanel.hidden = true;
    if (loginForm) loginForm.hidden = false;
    recoveryForm.reset();
    setMessage(loginMessage, "Lozinka je uspješno promijenjena i sačuvana. Sada se prijavi novom lozinkom.", "success");
    window.history.replaceState({}, document.title, window.location.pathname);
  } catch (error) {
    console.error("Admin password update failed:", error);
    const message = error?.message || "Pokušaj ponovo.";
    setMessage(loginMessage, "Promjena lozinke nije uspjela: " + message, "error");
  } finally {
    if (button) button.disabled = false;
    passwordInput.disabled = false;
    confirmationInput.disabled = false;
  }
});

function showPasswordRecovery() {
  setDashboardVisible(false);
  if (loginForm) loginForm.hidden = true;
  if (recoveryPanel) recoveryPanel.hidden = false;
  if (recoveryPanel) {
    const firstPassword = $("#new-admin-password");
    window.setTimeout(() => firstPassword?.focus(), 80);
  }
  setMessage(loginMessage, "Unesi novu lozinku za administratorski račun.", "success");
}

// Handle the recovery callback even if Supabase resolves the URL before this module subscribes.
if (recoveryCallbackInUrl) {
  raceSupabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      setMessage(loginMessage, "Nije moguće potvrditi sigurnosni link: " + error.message, "error");
      return;
    }
    if (data?.session?.user) showPasswordRecovery();
  }).catch(error => setMessage(loginMessage, "Provjera linka nije uspjela: " + (error?.message || "Pokušaj ponovo."), "error"));
}

raceSupabase.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") showPasswordRecovery();
  if (event === "SIGNED_OUT") { if(inactivityTimer)clearTimeout(inactivityTimer);if(adminAutoRefreshTimer)clearInterval(adminAutoRefreshTimer);
    $("#login-button").disabled = false;
    currentUser = null;
    setDashboardVisible(false);
    if (loginForm) loginForm.hidden = false;
    if (recoveryPanel) recoveryPanel.hidden = true;
    if ($("#login-mfa-panel")) $("#login-mfa-panel").hidden = true;
    pendingAdminMfaUser=null; pendingAdminMfaChallenge=null;
  }
});


// Build persistent hide controls for every dashboard section.
initAdminSectionVisibility();
