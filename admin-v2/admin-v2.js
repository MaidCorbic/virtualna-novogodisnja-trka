import { raceSupabase } from "../supabase-client.js";

const $ = (s, root=document) => root.querySelector(s);
const loginScreen=$("#login-screen"), loginForm=$("#login-form"), loginMessage=$("#login-message");
const statusText = value => ({approved:"Odobreno",rejected:"Odbijeno",pending:"Na čekanju",new:"Nova",read:"Pročitana",replied:"Odgovoreno",archived:"Arhivirano",in_progress:"U obradi",resolved:"Riješeno"})[value]||value||"—";
const fmt = value => value ? new Date(value).toLocaleDateString("bs-BA",{day:"2-digit",month:"short",year:"numeric"}) : "—";
let participantRows=[],activityRows=[],messageRows=[],auditRows=[],communityChallenges=[],volunteerApplications=[],checklistRows=[];
let participantPage=0,participantTotal=0;
let activityPage=0,activityTotal=0,assignableAdmins=[];
let messagePage=0,messageTotal=0,selectedMessage=null;
let diplomaRows=[],appealRows=[],appealPage=0,appealTotal=0,clubRows=[],noticeRows=[],editingNotice=null,emailRows=[],adminRoleRows=[],securityEventRows=[],adminNotificationRows=[],assignableSupportUsers=[];
let detailParticipant=null,detailActivityPage=0,detailActivityTotal=0;
let user=null, authorized=false, permissions={}, pendingMfaFactor=null, pendingMfaChallenge=null,pendingEnrollmentFactor=null,pendingEnrollmentChallenge=null,inactivityTimer=null,adminAutoRefreshTimer=null;
const ADMIN_IDLE_LIMIT_MS=12*60*60*1000;

function applyAdminTheme(theme, persist = true) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  const button = $("#theme-toggle");
  if (button) {
    const dark = next === "dark";
    button.setAttribute("aria-pressed", String(dark));
    button.setAttribute("aria-label", dark ? "Uključi svijetlu temu" : "Uključi tamnu temu");
    const label = button.querySelector(".theme-label");
    const icon = button.querySelector(".theme-toggle-icon");
    if (label) label.textContent = dark ? "Svijetla tema" : "Tamna tema";
    if (icon) icon.textContent = dark ? "☼" : "◐";
  }
  if (persist) { try { localStorage.setItem("admin-v2-theme", next); } catch { /* Storage can be disabled. */ } }
}
function initializeAdminTheme() {
  let saved = null;
  try { saved = localStorage.getItem("admin-v2-theme"); } catch { /* Use system preference. */ }
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  applyAdminTheme(saved || (prefersDark ? "dark" : "light"), false);
  $("#theme-toggle")?.addEventListener("click", () => applyAdminTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
}
function closeMobileNavigation() {
  $("#sidebar")?.classList.remove("open");
  $(".app-shell")?.classList.remove("nav-open");
  $("#mobile-menu")?.setAttribute("aria-expanded", "false");
}
initializeAdminTheme();

function showMessage(message, error=false){loginMessage.textContent=message||"";loginMessage.style.color=error?"#a94d46":"#31815a";}
function pill(status){const el=document.createElement("span");el.className="status-pill status-"+(status||"pending");el.textContent=statusText(status);return el;}
function td(value){const el=document.createElement("td");if(value instanceof Node)el.append(value);else el.textContent=value??"—";return el;}
function rowCells(body,cells){const tr=document.createElement("tr");cells.forEach(v=>tr.append(td(v)));body.append(tr);return tr;}
function empty(body,cols,message){const tr=document.createElement("tr"),cell=td(message);cell.colSpan=cols;cell.className="empty-state";tr.append(cell);body.replaceChildren(tr);}
function actionButton(label,kind,handler){const b=document.createElement("button");b.type="button";b.className="button "+(kind==="primary"?"button-primary":"button-outline");b.textContent=label;b.addEventListener("click",handler);return b;}
async function audit(action,entityType,entityId,summary,metadata={}){const {error}=await raceSupabase.rpc("admin_write_audit_log",{p_action:action,p_entity_type:entityType,p_entity_id:String(entityId),p_summary:summary,p_metadata:metadata});if(error)throw error;}
function startAdminAutoRefresh(){if(adminAutoRefreshTimer)clearInterval(adminAutoRefreshTimer);const interval=window.matchMedia("(max-width: 700px)").matches?300000:180000;adminAutoRefreshTimer=setInterval(()=>{if(authorized&&document.visibilityState==="visible")loadOverview();},interval);}
function stopAdminAutoRefresh(){if(adminAutoRefreshTimer)clearInterval(adminAutoRefreshTimer);adminAutoRefreshTimer=null;}
function resetAdminInactivityTimer(){if(!user)return;if(inactivityTimer)clearTimeout(inactivityTimer);inactivityTimer=setTimeout(async()=>{await recordSecurityEvent("session_timeout",{idle_minutes:720});await raceSupabase.auth.signOut();stopAdminAutoRefresh();authorized=false;user=null;permissions={};canShow();showMessage("Sesija je zatvorena nakon 12 sati neaktivnosti.");},ADMIN_IDLE_LIMIT_MS);}
async function beginMfaEnrollment(){
 if(!authorized)return;const button=$("#mfa-enroll-button");button.disabled=true;$("#mfa-message").textContent="Priprema TOTP QR koda…";
 try{const {data,error}=await raceSupabase.auth.mfa.enroll({factorType:"totp",friendlyName:"Virtualna trka Admin"});if(error)throw error;pendingEnrollmentFactor=data.id;$("#mfa-qr-code").src=data.totp.qr_code;$("#mfa-secret").textContent="Rezervni TOTP ključ: "+data.totp.secret+". Sačuvaj ga na sigurnom mjestu i ne dijeli ga.";$("#mfa-enroll-panel").hidden=false;$("#mfa-message").textContent="Skeniraj QR kod aplikacijom za autentifikaciju i unesi šestocifreni kod.";}catch(error){$("#mfa-message").textContent="MFA nije moguće postaviti: "+error.message;}finally{button.disabled=false;}
}
async function verifyMfaEnrollment(){
 const code=$("#mfa-verify-code").value.trim(),button=$("#mfa-verify-button");if(!pendingEnrollmentFactor||!/^\d{6}$/.test(code)){ $("#mfa-message").textContent="Unesi važeći šestocifreni kod.";return;}button.disabled=true;
 try{const {data:challenge,error:challengeError}=await raceSupabase.auth.mfa.challenge({factorId:pendingEnrollmentFactor});if(challengeError)throw challengeError;pendingEnrollmentChallenge=challenge.id;const {error:verifyError}=await raceSupabase.auth.mfa.verify({factorId:pendingEnrollmentFactor,challengeId:pendingEnrollmentChallenge,code});if(verifyError)throw verifyError;pendingEnrollmentFactor=null;pendingEnrollmentChallenge=null;$("#mfa-enroll-panel").hidden=true;$("#mfa-message").textContent="MFA je uspješno aktiviran za ovaj administratorski račun.";await recordSecurityEvent("reauthentication",{method:"totp_mfa_enrollment"});await verifyAdmin();await loadSecurityCenter();}catch(error){$("#mfa-message").textContent="Kod nije potvrđen: "+error.message;}finally{button.disabled=false;}
}
async function recordSecurityEvent(eventType,details={}){if(!user?.id)return;const allowed=["login","logout","session_timeout","mfa_status","reauthentication"];if(!allowed.includes(eventType))return;try{const {error}=await raceSupabase.from("admin_security_events").insert({actor_id:user.id,actor_email:user.email||null,event_type:eventType,details});if(error)console.warn("Security event was not recorded:",error.message);}catch(error){console.warn("Security event was not recorded:",error?.message||error);}}
function canShow(){loginScreen.classList.toggle("visible",!authorized);}

function activateView(name){
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));
  document.querySelectorAll(".nav-item[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
  const active=$('.nav-item[data-view="'+name+'"]');
  document.querySelectorAll(".nav-item[data-view]").forEach(button => {
    if (button === active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  $("#crumb-title").textContent=active?.textContent.trim()||"Pregled";
  closeMobileNavigation();
  if(name==="participants")loadParticipants();
  if(name==="activities"){loadActivities();loadActivityInsights();}
  if(name==="messages")loadMessages();
  if(name==="diplomas")loadDiplomas();
  if(name==="appeals")loadAppeals();
  if(name==="clubs")loadClubs();
  if(name==="notices")loadNotices();
  if(name==="email")loadEmailCenter();
  if(name==="roles")loadRoleCenter();
  if(name==="security")loadSecurityCenter();
  if(name==="community")loadCommunityCenter();
  if(name==="checklist")loadEventChecklist();
  if(name==="operations"&&permissions.is_super_admin)loadEventControlSettings();
  if(name==="audit")loadAudit();
}
document.querySelectorAll(".nav-item[data-view]").forEach(b=>b.addEventListener("click",()=>activateView(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>activateView(b.dataset.go)));
$("#mobile-menu").addEventListener("click", () => {
  const open = !$("#sidebar").classList.contains("open");
  $("#sidebar").classList.toggle("open", open);
  $(".app-shell").classList.toggle("nav-open", open);
  $("#mobile-menu").setAttribute("aria-expanded", String(open));
});
$("#sidebar-backdrop")?.addEventListener("click", closeMobileNavigation);
document.addEventListener("keydown", event => { if (event.key === "Escape") closeMobileNavigation(); });
$("#today-label").textContent=new Date().toLocaleDateString("bs-BA",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
$("#user-avatar").addEventListener("click",()=>$("#sign-out").focus());

async function verifyAdmin(){
  const {data:{session},error}=await raceSupabase.auth.getSession();
  if(error)throw error;
  if(!session)return false;
  const {data:aal,error:aalError}=await raceSupabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if(aalError)throw aalError;
  if(aal?.nextLevel==="aal2"&&aal?.currentLevel!=="aal2"){
    const {data:factors,error:factorError}=await raceSupabase.auth.mfa.listFactors();
    if(factorError)throw factorError;
    const factor=(factors?.totp||[]).find(item=>item.status==="verified");
    if(!factor)throw new Error("MFA je obavezan, ali nema potvrđenog TOTP faktora. Kontaktiraj super-administratora.");
    const {data:challenge,error:challengeError}=await raceSupabase.auth.mfa.challenge({factorId:factor.id});
    if(challengeError)throw challengeError;
    pendingMfaFactor=factor.id;pendingMfaChallenge=challenge.id;
    $("#login-form").hidden=true;$("#login-mfa-panel").hidden=false;
    showMessage("Za nastavak je potrebna MFA potvrda.");
    return false;
  }
  const {data,error:permissionError}=await raceSupabase.rpc("is_event_admin");
  if(permissionError)throw permissionError;
  if(data!==true)throw new Error("Ovaj račun nema administratorsko ovlaštenje za događaj.");
  const {data:permissionSnapshot,error:permissionSnapshotError}=await raceSupabase.rpc("admin_get_my_permissions");
  if(permissionSnapshotError)throw permissionSnapshotError;
  permissions=permissionSnapshot||{};
  user=session.user;authorized=true;canShow();resetAdminInactivityTimer();startAdminAutoRefresh();
  ["participants","activities","messages","diplomas","appeals","clubs","notices","email","roles","security","community","checklist","analytics","audit","operations"].forEach(section=>{
    const btn=$('.nav-item[data-view="'+section+'"]');
    if(btn)btn.hidden=(section==="participants"&&!permissions["participants.read"])||(section==="activities"&&!permissions["activities.read"])||(section==="messages"&&!permissions["support.read"])||(section==="diplomas"&&!permissions["diplomas.manage"])||(section==="appeals"&&!permissions["activities.read"])||(section==="clubs"&&!permissions["analytics.read"])||(section==="notices"&&!permissions.is_super_admin)||(section==="email"&&!permissions.is_super_admin)||(section==="roles"&&!permissions.is_super_admin)||(section==="security"&&!permissions["system.read"]&&!permissions.is_super_admin)||(section==="community"&&!permissions["activities.review"])||(section==="checklist"&&!permissions.is_super_admin)||(section==="analytics"&&!permissions["analytics.read"])||(section==="audit"&&!permissions["audit.read"])||(section==="operations"&&!permissions["system.read"]&&!permissions.is_super_admin);
  });
  $("#auth-state").textContent="Aktivno";$("#permission-state").textContent="Potvrđeno";
  const initials=(user.email||"A").slice(0,1).toUpperCase();$("#user-avatar").textContent=initials;
  return true;
}
$("#login-mfa-verify").addEventListener("click",async()=>{
  const code=$("#login-mfa-code").value.trim(),button=$("#login-mfa-verify");
  if(!/^\d{6}$/.test(code)||!pendingMfaFactor||!pendingMfaChallenge){showMessage("Unesi važeći šestocifreni kod.",true);return;}
  button.disabled=true;
  try{
    const {error}=await raceSupabase.auth.mfa.verify({factorId:pendingMfaFactor,challengeId:pendingMfaChallenge,code});
    if(error)throw error;
    pendingMfaFactor=null;pendingMfaChallenge=null;$("#login-mfa-panel").hidden=true;$("#login-form").hidden=false;
    const ok=await verifyAdmin();if(ok){await recordSecurityEvent("login",{source:"admin-v2",mfa_verified:true});showMessage("");await loadOverview();}
  }catch(e){showMessage("MFA kod nije potvrđen: "+e.message,true);}
  finally{button.disabled=false;}
});
$("#login-mfa-cancel").addEventListener("click",async()=>{
  pendingMfaFactor=null;pendingMfaChallenge=null;await raceSupabase.auth.signOut();
  $("#login-mfa-panel").hidden=true;$("#login-form").hidden=false;$("#login-password").value="";
  authorized=false;canShow();showMessage("Prijava je otkazana.");
});

async function signIn(event){
  event.preventDefault();const button=$("#login-submit");button.disabled=true;showMessage("Provjera pristupa…");
  try{
    const {error}=await raceSupabase.auth.signInWithPassword({email:$("#login-email").value.trim(),password:$("#login-password").value});
    if(error)throw error;
    const ok=await verifyAdmin();showMessage("");
    if(ok){await recordSecurityEvent("login",{source:"admin-v2"});await loadOverview();}
  }catch(e){await raceSupabase.auth.signOut();authorized=false;canShow();showMessage(e.message||"Prijava nije uspjela.",true);}
  finally{button.disabled=false;}
}
loginForm.addEventListener("submit",signIn);
$("#login-password-recovery").addEventListener("click",async()=>{const email=$("#login-email").value.trim();if(!email){showMessage("Unesi e-mail adresu za oporavak lozinke.",true);$("#login-email").focus();return;}const button=$("#login-password-recovery");button.disabled=true;try{const redirectTo=new URL("../reset-password.html",window.location.href).toString();const {error}=await raceSupabase.auth.resetPasswordForEmail(email,{redirectTo});if(error)throw error;showMessage("Ako račun postoji, poslat će se link za promjenu lozinke.");}catch(error){showMessage("Zahtjev za promjenu lozinke nije poslan: "+error.message,true);}finally{button.disabled=false;}});
document.addEventListener("visibilitychange",()=>{if(authorized&&document.visibilityState==="visible")loadOverview();});
$("#sign-out").addEventListener("click",async()=>{await recordSecurityEvent("logout",{source:"admin-v2"});await raceSupabase.auth.signOut();stopAdminAutoRefresh();authorized=false;user=null;canShow();});
raceSupabase.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"){if(inactivityTimer)clearTimeout(inactivityTimer);inactivityTimer=null;stopAdminAutoRefresh();authorized=false;user=null;permissions={};canShow();}});
["pointerdown","keydown","touchstart","scroll"].forEach(name=>document.addEventListener(name,resetAdminInactivityTimer,{passive:true}));

const noticeTypeLabels={info:"Informacija",success:"Uspjeh",warning:"Upozorenje",urgent:"Hitno"};
function localDateTime(value){
  if(!value)return "";
  const date=new Date(value);if(Number.isNaN(date.getTime()))return "";
  const local=new Date(date.getTime()-date.getTimezoneOffset()*60000);
  return local.toISOString().slice(0,16);
}
function noticeWindowStatus(item){
  const now=Date.now(),start=new Date(item.starts_at).getTime(),end=item.ends_at?new Date(item.ends_at).getTime():Infinity;
  if(!item.is_active)return "Arhivirana";
  if(start>now)return "Zakazana";
  if(end<=now)return "Istekla";
  return "Aktivna";
}
const emailTemplateLabels={registration_received:"Potvrda prijave",activity_received:"Potvrda aktivnosti",registration_approved:"Prijava odobrena",registration_rejected:"Prijava odbijena",activity_approved:"Aktivnost odobrena",activity_rejected:"Aktivnost odbijena"};
const adminRoleLabels={registration_admin:"Registracije i diplome",activity_moderator:"Moderator aktivnosti",support:"Podrška učesnicima",auditor:"Revizor",read_only:"Samo čitanje"};
async function loadEmailCenter(){
 const body=$("#email-body");if(!permissions.is_super_admin){empty(body,6,"Pregled email reda dostupan je samo super-administratoru.");return;}
 try{
  const {data,error}=await raceSupabase.from("email_outbox").select("id,event_key,template_key,recipient_email,recipient_name,status,attempts,last_error,created_at,sent_at,updated_at").order("created_at",{ascending:false}).limit(200);
  if(error)throw error;emailRows=data||[];renderEmailCenter();
  $("#email-status").textContent="Učitano "+emailRows.length+" posljednjih zapisa. Isporuka zavisi od postojećeg server-side worker/CRON procesa i njegovih konfigurisanih tajni.";
 }catch(error){emailRows=[];empty(body,6,"Email red nije dostupan: "+error.message);$("#email-status").textContent="Provjeri email_outbox RLS i dostupnost tabele.";}
}
function renderEmailCenter(){
 const body=$("#email-body"),term=($("#email-search").value||"").trim().toLowerCase(),filter=$("#email-filter").value;
 const rows=emailRows.filter(x=>(x.recipient_email+" "+(x.recipient_name||"")).toLowerCase().includes(term)&&(filter==="all"||x.status===filter));
 for(const state of ["queued","sending","sent","failed"])$("#email-"+state).textContent=emailRows.filter(x=>x.status===state).length;
 body.replaceChildren();if(!rows.length){empty(body,6,"Nema e-mailova za odabrani filter.");return;}
 const retryAllowed=Boolean(permissions.is_super_admin);
 for(const item of rows){
  const recipient=document.createElement("div"),name=document.createElement("strong"),email=document.createElement("small");name.textContent=item.recipient_name||"Učesnik";email.className="secondary-cell";email.textContent=item.recipient_email;recipient.append(name,email);
  const state=document.createElement("div"),pillNode=document.createElement("span");pillNode.className="status-pill "+(item.status==="sent"?"status-approved":item.status==="failed"?"status-rejected":"status-pending");pillNode.textContent=item.status;state.append(pillNode);
  if(item.last_error){const error=document.createElement("small");error.className="secondary-cell";error.textContent=item.last_error;state.append(error);}
  const action=document.createElement("div");action.className="row-actions";
  if(item.status==="failed"&&retryAllowed)action.append(actionButton("Vrati u red","primary",()=>retryEmail(item)));
  rowCells(body,[recipient,emailTemplateLabels[item.template_key]||item.template_key,state,item.attempts+" pokušaja",fmt(item.sent_at||item.updated_at||item.created_at),action]);
 }
 $("#email-footer").textContent="Prikazano "+rows.length+" od "+emailRows.length+" učitanih zapisa. Maksimalno 200 najnovijih.";
}
async function retryEmail(item){
 if(!permissions.is_super_admin||item.status!=="failed")return;
 if(!window.confirm("Vratiti neuspjeli e-mail za "+item.recipient_email+" u red?"))return;
 try{
  const {error}=await raceSupabase.from("email_outbox").update({status:"queued",last_error:null,updated_at:new Date().toISOString()}).eq("id",item.id).eq("status","failed");if(error)throw error;
  await audit("email_retry_queued","email_outbox",item.id,"Neuspjeli e-mail vraćen u red",{recipient_email:item.recipient_email,template_key:item.template_key});
  $("#email-status").textContent="E-mail je vraćen u red za server-side slanje.";await loadEmailCenter();
 }catch(error){$("#email-status").textContent="Ponovni pokušaj nije sačuvan: "+error.message;}
}
async function loadRoleCenter(){
 const body=$("#roles-body");if(!permissions.is_super_admin){empty(body,4,"Upravljanje ulogama dostupno je samo super-administratoru.");return;}
 try{
  const {data,error}=await raceSupabase.rpc("admin_list_user_roles");if(error)throw error;adminRoleRows=data||[];renderRoleCenter();
  $("#roles-status").textContent="Server je vratio "+adminRoleRows.length+" dodijeljenih uloga. Glavni administratori su odvojeni u event_admins i ne prikazuju se u ovoj listi.";
 }catch(error){empty(body,4,"Uloge nisu učitane: "+error.message);$("#roles-status").textContent="Provjeri RPC admin_list_user_roles.";}
}
function renderRoleCenter(){
 const body=$("#roles-body");body.replaceChildren();$("#roles-count").textContent=adminRoleRows.length+" uloga";
 if(!adminRoleRows.length){empty(body,4,"Nema dodatnih administratorskih uloga.");return;}
 for(const item of adminRoleRows){
  const remove=actionButton("Ukloni ulogu","",async()=>{
   if(!permissions.is_super_admin||!window.confirm("Ukloniti ulogu za "+item.email+"?"))return;
   remove.disabled=true;
   try{const {error}=await raceSupabase.rpc("admin_remove_user_role",{p_email:item.email});if(error)throw error;
    await audit("admin_role_removed","admin",item.user_id,"Uklonjena administratorska uloga za "+item.email,{role:item.role_key});
    await loadRoleCenter();$("#roles-status").textContent="Uloga je uklonjena.";
   }catch(error){$("#roles-status").textContent="Uloga nije uklonjena: "+error.message;remove.disabled=false;}
  });
  rowCells(body,[item.email,adminRoleLabels[item.role_key]||item.role_key,fmt(item.assigned_at),remove]);
 }
}
async function saveAdminRole(event){
 event.preventDefault();if(!permissions.is_super_admin)return;
 const email=$("#role-email").value.trim(),role=$("#role-select").value,button=$("#role-save");
 if(!email)return;button.disabled=true;
 try{
  const {error}=await raceSupabase.rpc("admin_set_user_role",{p_email:email,p_role_key:role});if(error)throw error;
  await audit("admin_role_assigned","admin",email,"Dodijeljena administratorska uloga",{role});
  $("#role-email").value="";$("#roles-status").textContent="Uloga je dodijeljena ili ažurirana.";await loadRoleCenter();
 }catch(error){$("#roles-status").textContent="Uloga nije sačuvana: "+error.message;}
 finally{button.disabled=false;}
}
async function loadSecurityCenter(){
 if(!permissions["system.read"]&&!permissions.is_super_admin){empty($("#security-events-body"),4,"Nemaš dozvolu za sigurnosni dnevnik.");return;}
 const {data:aal,error:aalError}=await raceSupabase.auth.mfa.getAuthenticatorAssuranceLevel();
 $("#security-account").textContent=user?.email||"—";
 $("#security-aal").textContent=aalError?"Nedostupno":(aal?.currentLevel||"aal1").toUpperCase();
 $("#security-next-aal").textContent=aalError?"Nedostupno":(aal?.nextLevel||aal?.currentLevel||"aal1").toUpperCase();
 $("#security-role").textContent=permissions.is_super_admin?"Super-administrator":"Administrator sa ograničenim ovlastima";
 $("#security-session-note").textContent=aalError?"MFA status nije moguće provjeriti: "+aalError.message:aal?.nextLevel==="aal2"&&aal?.currentLevel!=="aal2"?"Potrebna je dodatna MFA potvrda za AAL2.":"Trenutna sesija je autentifikovana prema Supabase Auth nivou.";
 const {data:factorsData,error:factorsError}=await raceSupabase.auth.mfa.listFactors();if(factorsError)throw factorsError;const factors=factorsData?.totp||[],verifiedFactors=factors.filter(item=>item.status==="verified");$("#mfa-enrollment-status").textContent=verifiedFactors.length?verifiedFactors.length+" aktivnih TOTP faktora":"MFA nije postavljen";$("#mfa-enroll-button").hidden=false;$("#mfa-enroll-button").disabled=factors.length>=10;$("#mfa-enroll-button").textContent=verifiedFactors.length?"Dodaj rezervni TOTP faktor":"Postavi MFA";const factorHost=$("#mfa-factors-list");factorHost.replaceChildren();if(!factors.length)factorHost.append(Object.assign(document.createElement("p"),{className:"empty-state",textContent:"Nema registrovanih TOTP faktora."}));for(const factor of factors){const row=document.createElement("div");row.className="mfa-factor-row";const name=document.createElement("strong"),status=document.createElement("small");name.textContent=factor.friendly_name||"TOTP uređaj";status.textContent=(factor.status==="verified"?"Potvrđen":"Nije potvrđen")+" · "+fmt(factor.created_at);row.append(name,status);factorHost.append(row);}
 const checks=$("#security-checks");checks.replaceChildren();
 const tests=[
  ["Supabase Auth",async()=>{const {data,error}=await raceSupabase.auth.getSession();if(error||!data.session)throw error||new Error("Nema aktivne sesije.");}],
  ["Permission snapshot",async()=>{const {error}=await raceSupabase.rpc("admin_get_my_permissions");if(error)throw error;}],
  ["Dashboard agregat",async()=>{const {error}=await raceSupabase.rpc("admin_dashboard_summary");if(error)throw error;}],
  ...(permissions.is_super_admin?[[ "Email red",async()=>{const {error}=await raceSupabase.from("email_outbox").select("id").limit(1);if(error)throw error;}],["Javne objave",async()=>{const {error}=await raceSupabase.from("event_public_notices").select("id").limit(1);if(error)throw error;}]]:[]),
  ["Privatni dokazi",async()=>{const {error}=await raceSupabase.storage.from("activity-proofs").list("",{limit:1});if(error)throw error;}]
 ];
 for(const [label,run] of tests){const row=document.createElement("div");row.className="check-row";const name=document.createElement("span"),state=document.createElement("b");name.textContent=label;state.textContent="Provjera…";row.append(name,state);checks.append(row);try{await run();state.textContent="Dostupno";}catch(error){state.textContent="Nedostupno";state.title=error.message;}}
 try{
  const {data,error}=await raceSupabase.from("admin_notifications").select("id,event_type,title,message,entity_type,entity_id,read_at,created_at").order("created_at",{ascending:false}).limit(60);
  if(error)throw error;adminNotificationRows=data||[];renderAdminNotifications();
 }catch(error){$("#admin-notifications-list").textContent="Notifikacije nisu dostupne: "+error.message;}
 try{
  const {data,error}=await raceSupabase.from("admin_security_events").select("id,actor_email,event_type,details,created_at").order("created_at",{ascending:false}).limit(50);
  if(error)throw error;securityEventRows=data||[];renderSecurityEvents();
 }catch(error){empty($("#security-events-body"),4,"Sigurnosni dnevnik nije dostupan: "+error.message);}
}
function renderAdminNotifications(){
 const host=$("#admin-notifications-list");host.replaceChildren();
 const unread=adminNotificationRows.filter(x=>!x.read_at).length;$("#admin-notifications-count").textContent=unread+" nepročitanih / "+adminNotificationRows.length;
 if(!adminNotificationRows.length){host.append(Object.assign(document.createElement("p"),{className:"empty-state",textContent:"Nema sistemskih obavijesti."}));return;}
 for(const item of adminNotificationRows){
  const row=document.createElement("article");row.className="admin-notification-row"+(item.read_at?" is-read":"");
  const copy=document.createElement("div"),title=document.createElement("strong"),message=document.createElement("p"),date=document.createElement("small");
  title.textContent=item.title;message.textContent=item.message;date.textContent=fmt(item.created_at);copy.append(title,message,date);
  const action=document.createElement("div");action.className="row-actions";
  if(!item.read_at)action.append(actionButton("Označi pročitano","",async()=>{
   const {error}=await raceSupabase.from("admin_notifications").update({read_at:new Date().toISOString()}).eq("id",item.id);
   if(error){$("#security-status").textContent="Notifikacija nije ažurirana: "+error.message;return;}
   await audit("admin_notification_read","admin_notification",item.id,"Označena administratorska notifikacija kao pročitana",{event_type:item.event_type});await loadSecurityCenter();
  }));
  row.append(copy,action);host.append(row);
 }
}
function renderSecurityEvents(){
 const body=$("#security-events-body");body.replaceChildren();
 if(!securityEventRows.length){empty(body,4,"Nema evidentiranih sigurnosnih događaja.");return;}
 for(const item of securityEventRows){
  const detail=JSON.stringify(item.details||{});rowCells(body,[fmt(item.created_at),item.actor_email||"Administrator",item.event_type,detail.length>180?detail.slice(0,177)+"…":detail]);
 }
 $("#security-status").textContent="Prikazano posljednjih "+securityEventRows.length+" sigurnosnih događaja. Detalji su ograničeni na podatke koje bilježi postojeća šema.";
}
const challengeCategoryLabels={movement:"Kretanje",consistency:"Kontinuitet",community:"Zajednica",wellbeing:"Dobrobit",optional:"Dodatni izazov"};
const volunteerStatusLabels={pending:"Na čekanju",contacted:"Kontaktiran",accepted:"Prihvaćen",declined:"Odbijen"};
async function loadCommunityCenter(){
 if(!permissions["activities.review"]){$("#community-goal-status").textContent="Nemaš dozvolu za upravljanje community programom.";return;}
 await Promise.all([loadCommunityGoal(),loadCommunityChallenges(),loadVolunteerApplications()]);
}
async function loadCommunityGoal(){
 try{
  const [{data:goal,error:goalError},{data:progress,error:progressError}]=await Promise.all([
   raceSupabase.from("event_community_goal").select("target_km,headline").eq("id",1).single(),
   raceSupabase.rpc("get_public_community_goal")
  ]);
  if(goalError)throw goalError;if(progressError)throw progressError;
  $("#community-goal-headline").value=goal.headline;$("#community-goal-target").value=goal.target_km;
  $("#community-goal-progress").textContent=Number(progress?.approved_km||0).toLocaleString("bs-BA")+" / "+Number(goal.target_km).toLocaleString("bs-BA")+" km";
  $("#community-goal-status").textContent="Ostvareno "+Number(progress?.progress_percent||0).toLocaleString("bs-BA")+"% zajedničkog cilja.";
 }catch(error){$("#community-goal-status").textContent="Cilj zajednice nije dostupan: "+error.message;}
}
async function saveCommunityGoal(event){
 event.preventDefault();if(!permissions["activities.review"])return;
 const headline=$("#community-goal-headline").value.trim(),target=Number($("#community-goal-target").value);
 if(headline.length<3||headline.length>100||!Number.isFinite(target)||target<1||target>10000000){$("#community-goal-status").textContent="Provjeri naslov i cilj (1–10.000.000 km).";return;}
 const button=$("#community-goal-save");button.disabled=true;
 try{
  const {error}=await raceSupabase.from("event_community_goal").update({headline,target_km:target,updated_at:new Date().toISOString(),updated_by:user.id}).eq("id",1);if(error)throw error;
  await audit("community_goal_updated","community_goal","1","Ažuriran zajednički kilometarski cilj",{target_km:target,headline});
  $("#community-goal-status").textContent="Cilj zajednice je sačuvan.";await loadCommunityGoal();
 }catch(error){$("#community-goal-status").textContent="Cilj nije sačuvan: "+error.message;}
 finally{button.disabled=false;}
}
function resetChallengeForm(){
 $("#challenge-form").reset();$("#challenge-id").value="";$("#challenge-save").textContent="Sačuvaj izazov";
}
async function loadCommunityChallenges(){
 const body=$("#challenges-body");
 try{
  const {data,error}=await raceSupabase.from("event_daily_challenges").select("id,title,description,challenge_date,category,is_published,created_at").order("challenge_date",{ascending:false}).limit(100);
  if(error)throw error;communityChallenges=data||[];$("#challenge-count").textContent=communityChallenges.length+" izazova";body.replaceChildren();
  if(!communityChallenges.length){empty(body,5,"Nema dnevnih izazova.");return;}
  for(const item of communityChallenges){
   const copy=document.createElement("div"),title=document.createElement("strong"),desc=document.createElement("small");title.textContent=item.title;desc.className="secondary-cell";desc.textContent=item.description;copy.append(title,desc);
   const edit=actionButton("Uredi","",()=>{$("#challenge-id").value=item.id;$("#challenge-title").value=item.title;$("#challenge-date").value=item.challenge_date;$("#challenge-category").value=item.category;$("#challenge-description").value=item.description;$("#challenge-published").checked=item.is_published;$("#challenge-save").textContent="Sačuvaj izmjene";$("#challenge-form").scrollIntoView({behavior:"smooth",block:"center"});});
   const remove=actionButton("Obriši","",async()=>{if(!window.confirm("Obrisati izazov „"+item.title+"“?"))return;remove.disabled=true;try{const {error}=await raceSupabase.from("event_daily_challenges").delete().eq("id",item.id);if(error)throw error;await audit("daily_challenge_deleted","daily_challenge",item.id,"Obrisan dnevni izazov",{title:item.title});await loadCommunityChallenges();}catch(error){$("#challenge-status").textContent="Izazov nije obrisan: "+error.message;remove.disabled=false;}});
   const actions=document.createElement("div");actions.className="row-actions";actions.append(edit,remove);
   rowCells(body,[fmt(item.challenge_date),copy,challengeCategoryLabels[item.category]||item.category,item.is_published?"Objavljen":"Skica",actions]);
  }
 }catch(error){empty(body,5,"Dnevni izazovi nisu dostupni: "+error.message);$("#challenge-status").textContent="Provjeri event_daily_challenges RLS."; }
}
async function saveCommunityChallenge(event){
 event.preventDefault();if(!permissions["activities.review"])return;
 const id=$("#challenge-id").value,title=$("#challenge-title").value.trim(),description=$("#challenge-description").value.trim(),date=$("#challenge-date").value,category=$("#challenge-category").value,is_published=$("#challenge-published").checked;
 if(title.length<3||title.length>100||description.length<5||description.length>500||!date){$("#challenge-status").textContent="Provjeri naslov, opis i datum izazova.";return;}
 const button=$("#challenge-save");button.disabled=true;
 const payload={title,description,challenge_date:date,category,is_published,updated_at:new Date().toISOString()};
 try{
  let savedId=id;
  if(id){const {error}=await raceSupabase.from("event_daily_challenges").update(payload).eq("id",id);if(error)throw error;}
  else{const {data,error}=await raceSupabase.from("event_daily_challenges").insert({...payload,created_by:user.id}).select("id").single();if(error)throw error;savedId=data.id;}
  await audit(id?"daily_challenge_updated":"daily_challenge_created","daily_challenge",savedId,id?"Uređen dnevni izazov":"Kreiran dnevni izazov",{title,challenge_date:date,category,is_published});
  resetChallengeForm();$("#challenge-status").textContent="Dnevni izazov je sačuvan.";await loadCommunityChallenges();
 }catch(error){$("#challenge-status").textContent="Izazov nije sačuvan: "+error.message;}
 finally{button.disabled=false;}
}
async function loadVolunteerApplications(){
 const body=$("#volunteers-body");
 try{
  const {data,error}=await raceSupabase.from("event_volunteer_applications").select("id,full_name,email,city,role_interest,experience,availability,status,admin_note,created_at,reviewed_by,reviewed_at").order("created_at",{ascending:false}).limit(200);
  if(error)throw error;volunteerApplications=data||[];$("#volunteer-count").textContent=volunteerApplications.length+" prijava";body.replaceChildren();
  if(!volunteerApplications.length){empty(body,6,"Nema prijava u volonterskom programu.");return;}
  for(const item of volunteerApplications){
   const person=document.createElement("div"),name=document.createElement("strong"),email=document.createElement("small");name.textContent=item.full_name;email.className="secondary-cell";email.textContent=item.email+" · "+item.city;person.append(name,email);
   const role={volunteer:"Volonter",ambassador:"Ambasador",both:"Oboje"}[item.role_interest]||item.role_interest;
   const info=document.createElement("div"),availability=document.createElement("small"),experience=document.createElement("small");availability.textContent=item.availability||"Dostupnost nije navedena";experience.textContent=item.experience||"Iskustvo nije navedeno";info.append(availability,experience);
   const status=document.createElement("select");for(const [value,label] of Object.entries(volunteerStatusLabels)){const option=document.createElement("option");option.value=value;option.textContent=label;status.append(option);}status.value=item.status;
   const note=document.createElement("textarea");note.rows=2;note.maxLength=1000;note.placeholder="Interna napomena…";note.value=item.admin_note||"";
   const save=actionButton("Sačuvaj","primary",async()=>{save.disabled=true;try{const next=status.value,admin_note=note.value.trim()||null;const {error}=await raceSupabase.from("event_volunteer_applications").update({status:next,admin_note,reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq("id",item.id);if(error)throw error;await audit("volunteer_application_updated","volunteer_application",item.id,"Ažurirana prijava volontera",{before:{status:item.status},after:{status:next,note_present:Boolean(admin_note)}});$("#volunteers-status").textContent="Prijava je ažurirana.";await loadVolunteerApplications();}catch(error){$("#volunteers-status").textContent="Prijava nije ažurirana: "+error.message;save.disabled=false;}});
   rowCells(body,[person,role,info,status,note,save]);
  }
  $("#volunteers-status").textContent="Prikazano "+volunteerApplications.length+" posljednjih prijava.";
 }catch(error){empty(body,6,"Prijave volontera nisu dostupne: "+error.message);$("#volunteers-status").textContent=error.message;}
}
async function loadNotices(){
  const body=$("#notices-body");
  if(!permissions.is_super_admin){empty(body,6,"Upravljanje javnim objavama dostupno je samo super-administratoru.");$("#notices-status").textContent="Pristup je ograničen serverskim RLS pravilima.";return;}
  body.replaceChildren();$("#notices-status").textContent="Učitavanje objava…";
  try{
    const {data,error}=await raceSupabase.from("event_public_notices").select("id,title,message,notice_type,is_active,starts_at,ends_at,created_by,created_at,updated_at").order("created_at",{ascending:false}).limit(200);
    if(error)throw error;
    noticeRows=data||[];renderNotices();
    $("#notices-status").textContent="Učitano "+noticeRows.length+" objava. Javna stranica prikazuje samo aktivne objave unutar vremenskog prozora.";
  }catch(error){
    noticeRows=[];empty(body,6,"Objave nisu učitane: "+error.message);
    $("#notices-status").textContent="Provjeri RLS pristup super-administratora i tabelu event_public_notices.";
  }
}
function renderNotices(){
  const body=$("#notices-body"),term=($("#notice-search").value||"").trim().toLocaleLowerCase("bs"),filter=$("#notice-filter").value;
  const rows=noticeRows.filter(item=>{
    const status=noticeWindowStatus(item),matches=(item.title+" "+item.message).toLocaleLowerCase("bs").includes(term);
    return matches&&(filter==="all"||(filter==="active"&&status==="Aktivna")||(filter==="inactive"&&!item.is_active)||(filter==="scheduled"&&status==="Zakazana")||(filter==="expired"&&status==="Istekla"));
  });
  body.replaceChildren();
  if(!rows.length){empty(body,6,"Nema objava za odabrani filter.");return;}
  for(const item of rows){
    const copy=document.createElement("div"),title=document.createElement("strong"),message=document.createElement("small");
    title.textContent=item.title;message.className="secondary-cell";message.textContent=item.message;copy.append(title,message);
    const status=noticeWindowStatus(item),statusNode=document.createElement("span");
    statusNode.className="status-pill "+(status==="Aktivna"?"status-approved":status==="Arhivirana"||status==="Istekla"?"status-rejected":"status-pending");statusNode.textContent=status;
    const edit=actionButton("Uredi","",()=>openNoticeEditor(item));
    const toggle=actionButton(item.is_active?"Arhiviraj":"Aktiviraj",item.is_active?"":"primary",()=>toggleNotice(item));
    rowCells(body,[copy,noticeTypeLabels[item.notice_type]||item.notice_type,fmt(item.starts_at),item.ends_at?fmt(item.ends_at):"Bez roka",statusNode,(()=>{const box=document.createElement("div");box.className="row-actions";box.append(edit,toggle);return box;})()]);
  }
}
function openNoticeEditor(item=null){
  if(!permissions.is_super_admin)return;
  editingNotice=item;
  $("#notice-dialog-title").textContent=item?"Uredi objavu":"Nova objava";
  $("#notice-title").value=item?.title||"";
  $("#notice-message").value=item?.message||"";
  $("#notice-type").value=item?.notice_type||"info";
  $("#notice-start").value=item?localDateTime(item.starts_at):localDateTime(new Date().toISOString());
  $("#notice-end").value=item?.ends_at?localDateTime(item.ends_at):"";
  $("#notice-form-message").textContent="";
  $("#notice-save").textContent=item?"Sačuvaj izmjene":"Sačuvaj objavu";
  $("#notice-dialog").showModal();
}
async function saveNotice(event){
  event.preventDefault();if(!permissions.is_super_admin)return;
  const title=$("#notice-title").value.trim(),message=$("#notice-message").value.trim(),type=$("#notice-type").value;
  const startValue=$("#notice-start").value,endValue=$("#notice-end").value;
  const start=startValue?new Date(startValue):null,end=endValue?new Date(endValue):null;
  if(title.length<3||title.length>100||message.length<3||message.length>700){$("#notice-form-message").textContent="Provjeri dužinu naslova i teksta objave.";return;}
  if(!start||Number.isNaN(start.getTime())||(endValue&&(!end||Number.isNaN(end.getTime())||end<=start))){$("#notice-form-message").textContent="Vremenski period nije ispravan. Kraj mora biti nakon početka.";return;}
  const button=$("#notice-save");button.disabled=true;
  const payload={title,message,notice_type:type,starts_at:start.toISOString(),ends_at:end?end.toISOString():null,updated_at:new Date().toISOString()};
  try{
    let query;
    if(editingNotice){
      const {data,error}=await raceSupabase.from("event_public_notices").update(payload).eq("id",editingNotice.id).select("id").single();if(error)throw error;
      await audit("public_notice_updated","event_public_notice",editingNotice.id,"Uređena javna objava",{before:{title:editingNotice.title,notice_type:editingNotice.notice_type,starts_at:editingNotice.starts_at,ends_at:editingNotice.ends_at},after:payload});
    }else{
      const {data,error}=await raceSupabase.from("event_public_notices").insert({...payload,is_active:true}).select("id").single();if(error)throw error;
      await audit("public_notice_created","event_public_notice",data.id,"Kreirana javna objava",{title,notice_type:type,starts_at:payload.starts_at,ends_at:payload.ends_at});
    }
    $("#notice-dialog").close();$("#notices-status").textContent="Objava je sačuvana.";await loadNotices();
  }catch(error){$("#notice-form-message").textContent="Objava nije sačuvana: "+error.message;}
  finally{button.disabled=false;}
}
async function toggleNotice(item){
  if(!permissions.is_super_admin)return;
  const next=!item.is_active,verb=next?"aktivirati":"arhivirati";
  if(!window.confirm("Želiš li "+verb+" objavu „"+item.title+"“?"))return;
  try{
    const {error}=await raceSupabase.from("event_public_notices").update({is_active:next,updated_at:new Date().toISOString()}).eq("id",item.id);if(error)throw error;
    await audit(next?"public_notice_activated":"public_notice_archived","event_public_notice",item.id,(next?"Aktivirana":"Arhivirana")+" javna objava",{before:{is_active:item.is_active},after:{is_active:next},title:item.title});
    await loadNotices();
  }catch(error){$("#notices-status").textContent="Status objave nije promijenjen: "+error.message;}
}
async function loadClubs(){
  const body=$("#clubs-body");
  if(!permissions["analytics.read"]){empty(body,5,"Nemaš dozvolu za pregled statistike klubova.");$("#clubs-status").textContent="Pristup je ograničen postojećom serverskom dozvolom analytics.read.";return;}
  body.replaceChildren();$("#clubs-status").textContent="Učitavanje agregirane statistike…";
  try{
    const {data,error}=await raceSupabase.rpc("admin_club_stats");
    if(error)throw error;
    clubRows=(Array.isArray(data)?data:[]).map(item=>({
      name:String(item.name||"Nepoznat klub"),
      members:Number(item.members||0),
      km:Number(item.km||0),
      countries:String(item.countries||"")
    }));
    renderClubs();
    $("#clubs-status").textContent="Podaci dolaze iz postojeće admin_club_stats RPC funkcije i prate datume događaja iz centralnih postavki. Nema izmjena podataka u ovom modulu.";
  }catch(error){
    clubRows=[];empty(body,5,"Statistika klubova nije dostupna: "+error.message);
    $("#clubs-count").textContent="—";
    $("#clubs-status").textContent="Provjeri serversku dozvolu analytics.read i dostupnost RPC funkcije.";
  }
}
function renderClubs(){
  const body=$("#clubs-body"),term=($("#club-search").value||"").trim().toLocaleLowerCase("bs"),sort=$("#club-sort").value;
  const rows=clubRows.filter(row=>(row.name+" "+row.countries).toLocaleLowerCase("bs").includes(term));
  rows.sort((a,b)=>sort==="km"?b.km-a.km||a.name.localeCompare(b.name,"bs"):sort==="name"?a.name.localeCompare(b.name,"bs"):b.members-a.members||a.name.localeCompare(b.name,"bs"));
  $("#clubs-count").textContent=rows.length+" / "+clubRows.length+" klubova";
  if(!rows.length){empty(body,5,clubRows.length?"Nema klubova koji odgovaraju pretrazi.":"Nema odobrenih učesnika koji su naveli klub.");return;}
  body.replaceChildren();
  const number=value=>new Intl.NumberFormat("bs-BA",{maximumFractionDigits:2}).format(value);
  for(const row of rows){
    const average=row.members?row.km/row.members:0;
    rowCells(body,[row.name,number(row.members),number(row.km)+" km",row.countries||"—",number(average)+" km"]);
  }
}
async function rpcSummary(){
  const {data,error}=await raceSupabase.rpc("admin_dashboard_summary");
  if(error)throw error;return data||{};
}
function pick(obj,keys){for(const key of keys){const v=obj?.[key];if(v!==undefined&&v!==null)return v;}return 0;}
const defaultChecklistTasks=[
 ["registration_review","Pregledati sve prijave na čekanju"],
 ["activity_moderation","Obraditi sve aktivnosti i žalbe"],
 ["support_inbox","Pregledati kontakt poruke i prijave problema"],
 ["public_information","Provjeriti javne objave i informacije događaja"],
 ["email_delivery","Provjeriti red transakcijskih e-mailova"],
 ["community_program","Provjeriti dnevne izazove i volonterski program"],
 ["results_validation","Provjeriti zbirne rezultate i rang-liste"],
 ["diploma_eligibility","Provjeriti uslove i izdavanje diploma"],
 ["privacy_review","Provjeriti saglasnosti i javni prikaz imena"],
 ["final_report","Pripremiti završni izvještaj i arhivu događaja"]
];
async function loadEventChecklist(){
 const host=$("#checklist-items");if(!permissions.is_super_admin){host.replaceChildren(Object.assign(document.createElement("p"),{className:"empty-state",textContent:"Kontrolna lista dostupna je samo super-administratoru."}));return;}
 try{
  const {data,error}=await raceSupabase.from("admin_event_checklist").select("task_key,label,completed,updated_at,updated_by").order("task_key");if(error)throw error;
  checklistRows=data||[];renderEventChecklist();
  $("#checklist-seed").hidden=checklistRows.length>0;
  $("#checklist-status").textContent=checklistRows.length?"Lista je učitana i dijeli se s ovlaštenim super-administratorima.":"Lista još nema stavki. Možeš dodati standardni skup zadataka.";
 }catch(error){$("#checklist-status").textContent="Kontrolna lista nije dostupna: "+error.message;host.replaceChildren(Object.assign(document.createElement("p"),{className:"empty-state",textContent:"Provjeri admin_event_checklist RLS."}));}
}
function renderEventChecklist(){
 const host=$("#checklist-items");host.replaceChildren();
 const completed=checklistRows.filter(x=>x.completed).length,total=checklistRows.length,percent=total?Math.round(completed/total*100):0;
 $("#checklist-progress").textContent=completed+" / "+total+" završeno";
 $("#checklist-progress-fill").style.width=percent+"%";
 if(!total){host.append(Object.assign(document.createElement("p"),{className:"empty-state",textContent:"Nema stavki na kontrolnoj listi."}));return;}
 for(const item of checklistRows){
  const label=document.createElement("label");label.className="checklist-row"+(item.completed?" is-complete":"");
  const input=document.createElement("input");input.type="checkbox";input.checked=Boolean(item.completed);
  const copy=document.createElement("span"),name=document.createElement("strong"),meta=document.createElement("small");name.textContent=item.label;meta.textContent=item.updated_at?"Ažurirano: "+fmt(item.updated_at):"Nije označeno";copy.append(name,meta);label.append(input,copy);
  input.addEventListener("change",async()=>{input.disabled=true;const next=input.checked;try{const {error}=await raceSupabase.from("admin_event_checklist").update({completed:next,updated_by:user.id,updated_at:new Date().toISOString()}).eq("task_key",item.task_key);if(error)throw error;await audit("checklist_update","checklist",item.task_key,(next?"Završeno: ":"Ponovo otvoreno: ")+item.label,{task_key:item.task_key,completed:next});item.completed=next;item.updated_at=new Date().toISOString();renderEventChecklist();$("#checklist-status").textContent="Kontrolna lista je ažurirana.";}catch(error){input.checked=!next;input.disabled=false;$("#checklist-status").textContent="Promjena nije sačuvana: "+error.message;}});
  host.append(label);
 }
}
async function seedEventChecklist(){
 if(!permissions.is_super_admin||checklistRows.length)return;
 if(!window.confirm("Dodati standardnih 10 operativnih zadataka u zajedničku kontrolnu listu?"))return;
 const button=$("#checklist-seed");button.disabled=true;
 try{
  const rows=defaultChecklistTasks.map(([task_key,label])=>({task_key,label,completed:false,updated_by:user.id,updated_at:new Date().toISOString()}));
  const {error}=await raceSupabase.from("admin_event_checklist").upsert(rows,{onConflict:"task_key"});if(error)throw error;
  await audit("checklist_seeded","checklist","event","Kreirana standardna kontrolna lista",{items:rows.length});
  await loadEventChecklist();
 }catch(error){$("#checklist-status").textContent="Kontrolna lista nije kreirana: "+error.message;}
 finally{button.disabled=false;}
}
async function loadAdvancedAnalytics(){
 const top=$("#analytics-top-finishers"),countries=$("#analytics-countries");if(!top||!countries)return;
 if(!permissions["analytics.read"]){empty(top,4,"Nemaš dozvolu za analitiku.");empty(countries,3,"Nemaš dozvolu za analitiku.");return;}
 try{
  const {data,error}=await raceSupabase.rpc("admin_advanced_analytics");if(error)throw error;
  const result=data||{};top.replaceChildren();countries.replaceChildren();
  for(const item of result.top_finishers||[])rowCells(top,[item.full_name||"Učesnik",item.participant_code||"—",Number(item.approved_km||0).toLocaleString("bs-BA",{maximumFractionDigits:2})+" km",Number(item.activity_count||0)]);
  if(!top.children.length)empty(top,4,"Nema podataka o finisherima.");
  for(const item of result.countries||[])rowCells(countries,[item.country||"Nepoznato",Number(item.participants||0),Number(item.approved_km||0).toLocaleString("bs-BA",{maximumFractionDigits:2})+" km"]);
  if(!countries.children.length)empty(countries,3,"Nema podataka po državama.");
 }catch(error){empty(top,4,"Napredna analitika nije dostupna: "+error.message);empty(countries,3,"Napredna analitika nije dostupna.");}
}
let loadedEventSettings=null;
async function fetchAllRows(table,columns="*"){
 const rows=[];for(let offset=0;;offset+=500){const {data,error}=await raceSupabase.from(table).select(columns).range(offset,offset+499);if(error)throw new Error(table+": "+error.message);rows.push(...(data||[]));if(!data||data.length<500)break;}return rows;
}
function downloadFile(name,data,type){
 const blob=new Blob([data],{type}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);
}
async function exportOperationsSnapshot(){
 if(!permissions.is_super_admin)return;
 if(!window.confirm("Izvesti lične podatke učesnika i operativne zapise na ovaj uređaj? Datoteku čuvaj na sigurnom mjestu."))return;
 const button=$("#operations-backup-export");button.disabled=true;$("#operations-backup-status").textContent="Pripremam operativni izvoz…";
 try{
  const [people,activities,messages,certificates,notices,checklist,communityGoal,challenges,volunteers,settings]=await Promise.all([
   fetchAllRows("participants","id,participant_code,full_name,email,city,country,club_name,age,gender,is_minor,guardian_name,guardian_email,guardian_consent,privacy_consent,rules_consent,registration_status,created_at,updated_at,achievement_approved,achievement_approved_at,achievement_approved_by,public_name_consent"),
   fetchAllRows("activity_submissions","id,participant_id,activity_type,distance_km,activity_date,participant_note,review_status,reviewed_by,reviewed_at,review_note,created_at,updated_at,evidence_review_status,evidence_review_note,evidence_reviewed_at,evidence_fingerprint,moderation_checklist,assigned_to,assigned_at,assigned_by"),
   fetchAllRows("contact_messages"),fetchAllRows("participant_certificates"),fetchAllRows("event_public_notices"),fetchAllRows("admin_event_checklist"),
   fetchAllRows("event_community_goal"),fetchAllRows("event_daily_challenges"),fetchAllRows("event_volunteer_applications"),
   raceSupabase.rpc("admin_get_event_control_settings")
  ]);
  if(settings.error)throw settings.error;
  const snapshot={export_type:"application_data_snapshot_not_full_database_backup",created_at:new Date().toISOString(),warning:"Ne sadrži PostgreSQL šemu, Auth korisnike ni fizičke Storage datoteke. Nije automatski restore paket.",event_settings:settings.data,participants:people,activities,messages,certificates,public_notices:notices,checklist,community_goal:communityGoal,daily_challenges:challenges,volunteer_applications:volunteers};
  downloadFile("virtualna-trka-operativni-izvoz-"+new Date().toISOString().slice(0,10)+".json",JSON.stringify(snapshot,null,2),"application/json;charset=utf-8");
  $("#operations-backup-status").textContent="Izvoz preuzet: "+people.length+" učesnika, "+activities.length+" aktivnosti i "+messages.length+" poruka.";
  try{await audit("operations_data_export","data_export","operations","Preuzet operativni izvoz podataka",{participants:people.length,activities:activities.length,messages:messages.length,certificates:certificates.length});}catch(auditError){console.warn("Export audit not confirmed:",auditError.message);$("#operations-backup-status").textContent+=" Audit zapis nije potvrđen.";}
 }catch(error){$("#operations-backup-status").textContent="Izvoz nije završen: "+error.message;}
 finally{button.disabled=false;}
}
async function fetchCampaignRecipients(audience){
 const rows=[];for(let offset=0;;offset+=500){
  let query=raceSupabase.from("participants").select("participant_code,full_name,email,registration_status,created_at").not("email","is",null).order("created_at",{ascending:true});
  if(audience!=="all")query=query.eq("registration_status",audience);
  const {data,error}=await query.range(offset,offset+499);if(error)throw error;
  rows.push(...(data||[]));if(!data||data.length<500)break;
 }
 return rows.filter(item=>item.email);
}
async function prepareEmailCampaign(event){
 event.preventDefault();if(!permissions.is_super_admin)return;
 const form=event.currentTarget,data=new FormData(form),audience=String(data.get("audience")),subject=String(data.get("subject")||"").trim(),message=String(data.get("message")||"").trim(),button=form.querySelector('[type="submit"]');
 if(subject.length<3||subject.length>160||message.length<5||message.length>5000){$("#operations-campaign-status").textContent="Provjeri naslov i tekst kampanje.";return;}
 if(!window.confirm("Pripremiti CSV listu e-mail adresa i tekst kampanje za "+(audience==="all"?"sve učesnike":audience)+"? Slanje neće biti izvršeno."))return;
 button.disabled=true;$("#operations-campaign-status").textContent="Pripremam listu primalaca…";
 try{
  const recipients=await fetchCampaignRecipients(audience);if(!recipients.length)throw new Error("Nema primalaca u odabranoj grupi.");
  const quote=value=>{let text=String(value??"");if(/^[\t\r ]*[=+\-@]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
  const csv="\uFEFF"+[["E-mail","Ime i prezime","Kod učesnika"],...recipients.map(item=>[item.email,item.full_name,item.participant_code])].map(row=>row.map(quote).join(";")).join("\r\n");
  downloadFile("primaoci-kampanje-"+new Date().toISOString().slice(0,10)+".csv",csv,"text/csv;charset=utf-8");
  downloadFile("tekst-kampanje.txt","NASLOV: "+subject+"\n\n"+message,"text/plain;charset=utf-8");
  $("#operations-campaign-status").textContent="Pripremljeno "+recipients.length+" primalaca i tekst poruke. Slanje nije izvršeno.";
  try{await audit("email_campaign_prepared","email_campaign","operations","Pripremljena lista primalaca za e-mail kampanju",{audience,count:recipients.length,subject});}catch(auditError){console.warn("Campaign audit not confirmed:",auditError.message);$("#operations-campaign-status").textContent+=" Audit zapis nije potvrđen.";}
 }catch(error){$("#operations-campaign-status").textContent="Kampanja nije pripremljena: "+error.message;}
 finally{button.disabled=false;}
}
async function loadEventControlSettings(){
 const panel=$("#event-controls-panel");if(!panel)return;
 if(!permissions.is_super_admin){panel.hidden=true;$("#operations-backup-panel").hidden=true;$("#operations-campaign-panel").hidden=true;return;}panel.hidden=false;$("#operations-backup-panel").hidden=false;$("#operations-campaign-panel").hidden=false;
 $("#event-controls-status").textContent="Učitavanje centralnih postavki…";
 try{
  const {data,error}=await raceSupabase.rpc("admin_get_event_control_settings");if(error)throw error;
  loadedEventSettings=data||{};
  $("#event-name").value=loadedEventSettings.event_name||"";
  $("#event-start").value=String(loadedEventSettings.event_start_date||"").slice(0,10);
  $("#event-end").value=String(loadedEventSettings.event_end_date||"").slice(0,10);
  $("#registration-start").value=String(loadedEventSettings.registration_start_date||"").slice(0,10);
  $("#registration-end").value=String(loadedEventSettings.registration_end_date||"").slice(0,10);
  $("#event-min-distance").value=loadedEventSettings.min_distance_km??4;
  $("#event-maintenance-mode").checked=Boolean(loadedEventSettings.maintenance_mode);
  $("#event-maintenance-message").value=loadedEventSettings.maintenance_message||"";
  $("#event-controls-status").textContent="Postavke su učitane. Posljednje ažuriranje: "+fmt(loadedEventSettings.updated_at||new Date().toISOString())+".";
 }catch(error){$("#event-controls-status").textContent="Postavke nisu učitane: "+error.message;}
}
async function saveEventControlSettings(event){
 event.preventDefault();if(!permissions.is_super_admin)return;
 const payload={
  p_event_name:$("#event-name").value.trim(),
  p_event_start_date:$("#event-start").value,
  p_event_end_date:$("#event-end").value,
  p_registration_start_date:$("#registration-start").value,
  p_registration_end_date:$("#registration-end").value,
  p_min_distance_km:Number($("#event-min-distance").value),
  p_maintenance_mode:$("#event-maintenance-mode").checked,
  p_maintenance_message:$("#event-maintenance-message").value.trim()
 };
 if(!payload.p_event_name||!payload.p_event_start_date||!payload.p_event_end_date||!payload.p_registration_start_date||!payload.p_registration_end_date||payload.p_event_start_date>payload.p_event_end_date||payload.p_registration_start_date>payload.p_registration_end_date||!Number.isFinite(payload.p_min_distance_km)||payload.p_min_distance_km<=0||payload.p_min_distance_km>1000||payload.p_maintenance_message.length<5||payload.p_maintenance_message.length>300){$("#event-controls-status").textContent="Provjeri naziv, datume, minimalnu distancu i poruku održavanja.";return;}
 const changedMaintenance=Boolean(loadedEventSettings?.maintenance_mode)!==payload.p_maintenance_mode;
 const changedDates=loadedEventSettings&&(loadedEventSettings.event_start_date!==payload.p_event_start_date||loadedEventSettings.event_end_date!==payload.p_event_end_date||loadedEventSettings.registration_start_date!==payload.p_registration_start_date||loadedEventSettings.registration_end_date!==payload.p_registration_end_date);
 if(!window.confirm("Sačuvati centralne postavke? Promjene datuma i režima održavanja odmah utiču na javne prijave i slanje aktivnosti."))return;
 const button=$("#event-controls-save");button.disabled=true;
 try{
  const {data,error}=await raceSupabase.rpc("admin_update_event_control_settings",payload);if(error)throw error;
  await audit("event_controls_updated","event_settings","main","Ažurirane centralne postavke događaja",{maintenance_mode:payload.p_maintenance_mode,dates_changed:Boolean(changedDates),maintenance_changed:changedMaintenance,min_distance_km:payload.p_min_distance_km});
  loadedEventSettings=data||{};$("#event-controls-status").textContent="Postavke su sačuvane. Serverska pravila odmah primjenjuju nove rokove i režim održavanja.";await loadEventControlSettings();
 }catch(error){$("#event-controls-status").textContent="Postavke nisu sačuvane: "+error.message;}
 finally{button.disabled=false;}
}
async function loadOverview(){
  if(!permissions.is_super_admin&&!permissions["analytics.read"]){$("#analytics-detail").textContent="Nemaš dozvolu za analitiku.";return;}
  try{
    const s=await rpcSummary();
    const participants=pick(s,["participants_total"]);
    const approved=pick(s,["participants_approved"]);
    const pending=pick(s,["activities_pending"]);
    const km=pick(s,["approved_km"]);
    $("#metric-participants").textContent=Number(participants).toLocaleString("bs-BA");
    $("#metric-approved").textContent=Number(approved).toLocaleString("bs-BA");
    $("#metric-pending-activities").textContent=Number(pending).toLocaleString("bs-BA");
    $("#metric-km").textContent=Number(km).toLocaleString("bs-BA",{maximumFractionDigits:1});
    $("#analytics-participants").textContent=$("#metric-participants").textContent;
    $("#analytics-approved").textContent=$("#metric-approved").textContent;
    $("#analytics-km").textContent=$("#metric-km").textContent;
    $("#analytics-activities").textContent=Number(pick(s,["total_activities","activities_total","activity_count"])).toLocaleString("bs-BA");
    $("#analytics-detail").textContent="Statistika je učitana iz admin_dashboard_summary RPC funkcije.";
    loadAdvancedAnalytics();
    const items=[["Prijave na čekanju",pick(s,["participants_pending"])],["Aktivnosti za pregled",pending],["Nove kontakt-poruke",pick(s,["contact_new"])]];
    $("#queue-list").replaceChildren(...items.map(([label,value])=>{const div=document.createElement("div");div.className="queue-row";const span=document.createElement("span"),strong=document.createElement("strong");span.textContent=label;strong.textContent=Number(value).toLocaleString("bs-BA");div.append(span,strong);return div;}));
    $("#message-badge").textContent=String(items[2][1]);
  }catch(e){$("#analytics-detail").textContent="Analitika nije dostupna: "+e.message;$("#queue-list").textContent="Nije moguće učitati operativni red.";}
  try{
    const {data,error}=await raceSupabase.from("activity_submissions").select("id,activity_type,distance_km,activity_date,review_status,participant:participants!inner(full_name,participant_code,registration_status)").eq("participants.registration_status","approved").order("created_at",{ascending:false}).limit(5);
    if(error)throw error;
    renderActivities(data||[],"recent-activity-body");
  }catch(e){empty($("#recent-activity-body"),4,"Nedavne aktivnosti nisu dostupne.");}
}
async function openActivityDetails(activity){
  if(!permissions["activities.read"])return;
  const dialog=$("#activity-detail-dialog"),host=$("#activity-detail-content");
  $("#activity-detail-title").textContent="Detalji aktivnosti";$("#activity-detail-status").textContent="Učitavanje…";host.replaceChildren();
  if(!dialog.open)dialog.showModal();
  try{
    const {data:row,error}=await raceSupabase.from("activity_submissions")
      .select("id,participant_id,activity_type,distance_km,activity_date,review_status,review_note,created_at,proof_object_path,photo_object_path,participant_note,assigned_to,assigned_at,moderation_checklist,moderation_checklist_by,moderation_checklist_at,evidence_review_status,evidence_review_note,evidence_reviewed_at,evidence_fingerprint,submission_method,source_provider,source_activity_id,participants!activity_submissions_participant_id_fkey(full_name,participant_code,city,country,club_name)")
      .eq("id",activity.id).single();
    if(error)throw error;
    const person=Array.isArray(row.participants)?row.participants[0]:row.participants||{};
    $("#activity-detail-title").textContent=(person.full_name||"Učesnik")+" · "+Number(row.distance_km||0).toLocaleString("bs-BA")+" km";
    const profile=document.createElement("div");profile.className="participant-detail-grid";
    [
      ["Učesnik",person.full_name],["Kod",person.participant_code],["Grad / država",[person.city,person.country].filter(Boolean).join(", ")],
      ["Klub",person.club_name],["Vrsta aktivnosti",row.activity_type],["Datum aktivnosti",fmt(row.activity_date)],
      ["Distanca",Number(row.distance_km||0).toLocaleString("bs-BA")+" km"],["Status",statusText(row.review_status)],
      ["Zaprimljeno",formatDateTime(row.created_at)],["Način prijave",row.submission_method==="manual"?"Ručni unos":row.source_provider==="strava"?"Strava":"Dokaz"],
      ["Napomena učesnika",row.participant_note],["Odluka moderatora",row.review_note]
    ].forEach(([label,value])=>profile.append(detailField(label,value)));
    host.replaceChildren(profile);
    const section=(title)=>{const h=document.createElement("h3");h.className="participant-detail-section-title";h.textContent=title;const el=document.createElement("section");el.className="activity-detail-panel";host.append(h,el);return el;};
    const evidence=section("Dokazi i provjera");
    const proofActions=document.createElement("div");proofActions.className="participant-proof-actions";
    for(const [path,label] of [[row.proof_object_path,"Otvori originalni dokaz"],[row.photo_object_path,"Otvori fotografiju"]]){
      if(!path)continue;
      const btn=actionButton(label,"",async()=>{
        btn.disabled=true;const popup=window.open("about:blank","_blank");if(popup)popup.opener=null;
        try{const {data,error}=await raceSupabase.storage.from("activity-proofs").createSignedUrl(path,300);if(error)throw error;if(!data?.signedUrl)throw new Error("Privremeni link nije dostupan.");if(popup)popup.location.href=data.signedUrl;else throw new Error("Preglednik je blokirao novi prozor.");}
        catch(e){if(popup)popup.close();$("#activity-detail-status").textContent="Dokaz nije otvoren: "+e.message;}
        finally{btn.disabled=false;}
      });proofActions.append(btn);
    }
    if(proofActions.childElementCount)evidence.append(proofActions);
    else{const noProof=document.createElement("p");noProof.className="empty-state";noProof.textContent="Nije priložen privatni dokaz.";evidence.append(noProof);}
    const evidenceControls=document.createElement("div");evidenceControls.className="activity-detail-controls";
    const evidenceStatus=document.createElement("select");evidenceStatus.setAttribute("aria-label","Status provjere dokaza");
    [["unreviewed","Nije pregledan"],["verified","Dokaz pregledan"],["needs_review","Potrebna dodatna provjera"],["suspicious","Sumnjiv dokaz"]].forEach(([v,l])=>evidenceStatus.add(new Option(l,v)));
    evidenceStatus.value=row.evidence_review_status||"unreviewed";
    const evidenceNote=document.createElement("textarea");evidenceNote.rows=2;evidenceNote.maxLength=500;evidenceNote.placeholder="Obrazloženje provjere dokaza…";evidenceNote.value=row.evidence_review_note||"";
    const saveEvidence=actionButton("Sačuvaj provjeru","primary",async()=>{
      if(!permissions["activities.review"])return;
      if(["needs_review","suspicious"].includes(evidenceStatus.value)&&!evidenceNote.value.trim()){$("#activity-detail-status").textContent="Za upozorenje ili sumnjiv dokaz unesi razlog.";return;}
      saveEvidence.disabled=true;
      try{
        const next={evidence_review_status:evidenceStatus.value,evidence_review_note:evidenceNote.value.trim()||null,evidence_reviewed_at:new Date().toISOString(),evidence_reviewed_by:user.id};
        const {error}=await raceSupabase.from("activity_submissions").update(next).eq("id",row.id);if(error)throw error;
        await audit("activity_evidence_review","activity",row.id,"Ažurirana provjera dokaza",{status:next.evidence_review_status,note:next.evidence_review_note});
        row.evidence_review_status=next.evidence_review_status;row.evidence_review_note=next.evidence_review_note;
        $("#activity-detail-status").textContent="Provjera dokaza je sačuvana.";
      }catch(e){$("#activity-detail-status").textContent="Provjera nije sačuvana: "+e.message;}
      finally{saveEvidence.disabled=false;}
    });
    evidenceStatus.disabled=!permissions["activities.review"];evidenceNote.disabled=!permissions["activities.review"];saveEvidence.disabled=!permissions["activities.review"];
    evidenceControls.append(evidenceStatus,evidenceNote,saveEvidence);evidence.append(evidenceControls);
    if(row.evidence_fingerprint){const hash=document.createElement("small");hash.className="secondary-cell";hash.textContent="SHA-256: "+row.evidence_fingerprint;evidence.append(hash);}
    const checklist=section("Kontrolna lista moderatora");
    const checks=[["proof_reviewed","Dokaz ili način prijave je pregledan"],["date_valid","Datum aktivnosti je ispravan"],["distance_checked","Distanca je provjerena"],["duplicate_checked","Mogući duplikati su provjereni"],["rules_confirmed","Aktivnost ispunjava pravila izazova"]];
    for(const [key,label] of checks){
      const item=document.createElement("label");item.className="activity-check-row";
      const input=document.createElement("input");input.type="checkbox";input.checked=(row.moderation_checklist||{})[key]===true;input.disabled=!permissions["activities.review"];
      const caption=document.createElement("span");caption.textContent=label;item.append(input,caption);checklist.append(item);
      input.addEventListener("change",async()=>{
        input.disabled=true;const next={...(row.moderation_checklist||{}),[key]:input.checked};
        try{
          const {error}=await raceSupabase.from("activity_submissions").update({moderation_checklist:next,moderation_checklist_by:user.id,moderation_checklist_at:new Date().toISOString()}).eq("id",row.id);
          if(error)throw error;
          await audit("activity_moderation_checklist","activity",row.id,"Ažurirana kontrolna lista moderatora",{check:key,value:input.checked});
          row.moderation_checklist=next;$("#activity-detail-status").textContent="Kontrolna lista je sačuvana.";
        }catch(e){input.checked=!input.checked;$("#activity-detail-status").textContent="Kontrolna lista nije sačuvana: "+e.message;}
        finally{input.disabled=!permissions["activities.review"];}
      });
    }
    const assignment=section("Dodjela moderatora");
    const select=document.createElement("select");select.setAttribute("aria-label","Dodijeljeni moderator");select.add(new Option("Bez dodjele",""));
    assignableAdmins.forEach(admin=>select.add(new Option(admin.email,admin.user_id)));select.value=row.assigned_to||"";
    const assign=actionButton("Sačuvaj dodjelu","primary",async()=>{
      if(!permissions.is_super_admin)return;assign.disabled=true;
      try{
        const {error}=await raceSupabase.rpc("admin_bulk_update_activities",{p_activity_ids:[row.id],p_action:select.value?"assign":"unassign",p_note:null,p_assignee:select.value||null});if(error)throw error;
        await audit("activity_assignment","activity",row.id,select.value?"Dodijeljen moderator aktivnosti":"Uklonjena dodjela moderatora",{assigned_to:select.value||null,previous_assigned_to:row.assigned_to||null});
        row.assigned_to=select.value||null;$("#activity-detail-status").textContent="Dodjela moderatora je sačuvana.";
      }catch(e){$("#activity-detail-status").textContent="Dodjela nije sačuvana: "+e.message;}
      finally{assign.disabled=false;}
    });
    select.disabled=!permissions.is_super_admin;assign.disabled=!permissions.is_super_admin;assignment.append(select,assign);
    if(row.assigned_at){const stamp=document.createElement("small");stamp.className="secondary-cell";stamp.textContent="Posljednja dodjela: "+formatDateTime(row.assigned_at);assignment.append(stamp);}
    if(["approved","rejected"].includes(row.review_status)&&permissions["activities.review"]){
      const reopen=section("Ponovni pregled");
      const reason=document.createElement("textarea");reason.rows=2;reason.maxLength=500;reason.placeholder="Obavezno obrazloženje (najmanje 5 znakova)…";
      const reopenBtn=actionButton("Vrati na čekanje","",async()=>{
        if(reason.value.trim().length<5){$("#activity-detail-status").textContent="Unesi obrazloženje od najmanje 5 znakova.";return;}
        reopenBtn.disabled=true;
        try{
          const {error}=await raceSupabase.rpc("admin_reopen_activity_for_review",{p_activity_id:row.id,p_reason:reason.value.trim()});if(error)throw error;
          await audit("activity_reopened_for_review","activity",row.id,"Aktivnost vraćena na ponovni pregled",{reason:reason.value.trim(),previous_status:row.review_status});
          $("#activity-detail-status").textContent="Aktivnost je vraćena na čekanje.";dialog.close();await loadActivities();await loadOverview();
        }catch(e){$("#activity-detail-status").textContent="Vraćanje nije uspjelo: "+e.message;reopenBtn.disabled=false;}
      });reopen.append(reason,reopenBtn);
    }
    const history=section("Historija svih promjena");
    const {data:events,error:historyError}=await raceSupabase.from("activity_moderation_history")
      .select("action_key,note,old_values,new_values,actor_email,actor_id,created_at")
      .eq("activity_id",row.id).order("created_at",{ascending:false}).limit(40);
    if(historyError){const p=document.createElement("p");p.className="empty-state";p.textContent="Historija nije dostupna: "+historyError.message;history.append(p);}
    else if(!(events||[]).length){const p=document.createElement("p");p.className="empty-state";p.textContent="Nema evidentiranih promjena.";history.append(p);}
    else for(const event of events){
      const card=document.createElement("article");card.className="activity-history-card";
      const title=document.createElement("strong");title.textContent=String(event.action_key||"Promjena").replaceAll("_"," ");
      const meta=document.createElement("small");meta.textContent=formatDateTime(event.created_at)+" · "+(event.actor_email||event.actor_id||"Sistemska radnja");
      const values=document.createElement("small");values.textContent="Prije: "+JSON.stringify(event.old_values||{})+" · Nakon: "+JSON.stringify(event.new_values||{});
      card.append(title,meta,values);if(event.note){const note=document.createElement("p");note.textContent=event.note;card.append(note);}history.append(card);
    }
    $("#activity-detail-status").textContent="";
  }catch(e){host.replaceChildren();const p=document.createElement("p");p.className="empty-state";p.textContent="Detalji aktivnosti nisu učitani: "+e.message;host.append(p);$("#activity-detail-status").textContent="";}
}

function renderActivities(rows,targetId="activities-body"){
  const body=$("#"+targetId);body.replaceChildren();
  const isRecent=targetId==="recent-activity-body";
  if(!rows.length){empty(body,isRecent?4:6,"Nema aktivnosti za prikaz.");return;}
  rows.forEach(r=>{
    const participant=Array.isArray(r.participants)?r.participants[0]:r.participants||r.participant||{};
    const who=participant.full_name||participant.participant_code||"Učesnik";
    const distance=r.distance_km?Number(r.distance_km).toLocaleString("bs-BA")+" km":"—";
    if(isRecent){rowCells(body,[who,r.activity_type||"—",distance,pill(r.review_status)]);return;}
    const type=document.createElement("div");type.textContent=r.activity_type||"—";
    if(r.is_duplicate){const flag=document.createElement("small");flag.className="activity-duplicate-flag";flag.textContent="Mogući duplikat";type.append(flag);}
    const actions=document.createElement("div");actions.className="row-actions";
    actions.append(actionButton("Detalji","",()=>openActivityDetails(r)));
    if(permissions["activities.review"]){
      if(r.review_status!=="approved")actions.append(actionButton("Odobri","primary",()=>reviewActivity(r,"approve")));
      if(r.review_status!=="rejected")actions.append(actionButton("Odbij","",()=>reviewActivity(r,"reject")));
    }
    rowCells(body,[who,type,distance,fmt(r.activity_date),pill(r.review_status),actions]);
  });
}
function csvValue(value){let text=String(value??"");if(/^[\t\r ]*[=+\-@]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';}
function downloadCsvRows(filename,headers,rows){
 const csv="\uFEFF"+[headers,...rows].map(row=>row.map(csvValue).join(";")).join("\r\n");
 const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");
 link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function exportParticipantsPage(){
 if(!permissions["participants.read"]||!participantRows.length)return;
 downloadCsvRows("virtualna-trka-ucenici-stranica-"+(participantPage+1)+".csv",["Kod","Ime i prezime","E-mail","Grad","Država","Klub","Status prijave","Datum prijave"],participantRows.map(x=>[x.participant_code,x.full_name,x.email,x.city,x.country,x.club_name,x.registration_status,x.created_at]));
 try{await audit("participants_page_export","data_export","participants-page","Izvezena trenutna stranica učesnika",{count:participantRows.length,page:participantPage+1});}catch(error){console.warn("Export audit not confirmed:",error.message);}
}
async function exportActivitiesPage(){
 if(!permissions["activities.read"]||!activityRows.length)return;
 downloadCsvRows("virtualna-trka-aktivnosti-stranica-"+(activityPage+1)+".csv",["Učesnički kod","Učesnik","Vrsta","Kilometri","Datum aktivnosti","Status","Izvor","Napomena moderatora"],activityRows.map(x=>{const person=Array.isArray(x.participants)?x.participants[0]:x.participants||{};return[person.participant_code,person.full_name,x.activity_type,x.distance_km,x.activity_date,x.review_status,x.source_provider||x.submission_method,x.review_note];}));
 try{await audit("activities_page_export","data_export","activities-page","Izvezena trenutna stranica aktivnosti",{count:activityRows.length,page:activityPage+1});}catch(error){console.warn("Export audit not confirmed:",error.message);}
}
async function loadParticipants(){
  if(!permissions["participants.read"]){empty($("#participants-body"),6,"Nemaš dozvolu za pregled učesnika.");return;}
  const body=$("#participants-body");body.replaceChildren();
  let q=raceSupabase.from("participants").select("id,participant_code,full_name,email,city,country,club_name,registration_status,created_at",{count:"exact"}).order("created_at",{ascending:false}).range(participantPage*20,participantPage*20+19);
  const term=$("#participant-search").value.trim(),state=$("#participant-status").value;
  if(state!=="all")q=q.eq("registration_status",state);
  if(term)q=q.or("full_name.ilike.%"+term+"%,email.ilike.%"+term+"%,participant_code.ilike.%"+term+"%,city.ilike.%"+term+"%,country.ilike.%"+term+"%,club_name.ilike.%"+term+"%");
  try{
    const {data,error,count}=await q;if(error)throw error;participantRows=data||[];participantTotal=count||0;
    if(!participantRows.length){empty(body,6,"Nema prijava koje odgovaraju filterima.");return;}
    participantRows.forEach(r=>{
      const actions=document.createElement("div");actions.className="row-actions";
      if(permissions["registrations.manage"]){
        if(r.registration_status!=="approved")actions.append(actionButton("Odobri","primary",()=>updateParticipant(r,"approved")));
        if(r.registration_status!=="rejected")actions.append(actionButton("Odbij","",()=>updateParticipant(r,"rejected")));
        if(r.registration_status!=="pending")actions.append(actionButton("Vrati na čekanje","",()=>updateParticipant(r,"pending")));
      }
      actions.append(actionButton("Detalji","",()=>openParticipantDetails(r)));
      rowCells(body,[r.full_name,r.participant_code,r.email,fmt(r.created_at),pill(r.registration_status),actions]);
    });
    $("#participants-footer").textContent=participantTotal?"Prikaz "+(participantPage*20+1)+"–"+Math.min(participantTotal,(participantPage+1)*20)+" od "+participantTotal+" učesnika":"Nema rezultata.";
    const pager=$("#participants-pagination");pager.replaceChildren();
    if(participantTotal>20){
      const prev=actionButton("Prethodna","",()=>{participantPage=Math.max(0,participantPage-1);loadParticipants();});prev.disabled=participantPage===0;
      const next=actionButton("Sljedeća","",()=>{participantPage++;loadParticipants();});next.disabled=(participantPage+1)*20>=participantTotal;
      pager.append(prev,document.createTextNode(" Stranica "+(participantPage+1)+" "),next);
    }
  }catch(e){empty(body,6,"Greška pri učitavanju: "+e.message);}
}
function detailField(label,value){
  const box=document.createElement("div");box.className="participant-detail-field";
  const caption=document.createElement("small");caption.textContent=label;
  const valueNode=document.createElement("strong");valueNode.textContent=value===null||value===undefined||value===""?"—":String(value);
  box.append(caption,valueNode);return box;
}
function formatDateTime(value){
  if(!value)return "—";const d=new Date(value);if(Number.isNaN(d.getTime()))return String(value);
  return new Intl.DateTimeFormat("bs-BA",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Sarajevo"}).format(d);
}
async function openParticipantDetails(participant){
  if(!permissions["participants.read"])return;
  detailParticipant=participant;detailActivityPage=0;
  $("#participant-detail-title").textContent=participant.full_name||"Detalji učesnika";
  const content=$("#participant-detail-content");content.replaceChildren();
  const loading=document.createElement("p");loading.className="empty-state";loading.textContent="Učitavanje profila i historije…";content.append(loading);
  const dialog=$("#participant-detail-dialog");
  if(typeof dialog.showModal==="function"&&!dialog.open)dialog.showModal();else if(!dialog.open)dialog.setAttribute("open","");
  try{
    const {data,error}=await raceSupabase.from("participants")
      .select("id,participant_code,full_name,email,city,country,club_name,age,gender,is_minor,guardian_name,guardian_email,registration_status,achievement_approved,achievement_approved_at,created_at")
      .eq("id",participant.id).single();
    if(error)throw error;
    detailParticipant=data;$("#participant-detail-title").textContent=data.full_name||"Detalji učesnika";
    const profile=document.createElement("div");profile.className="participant-detail-grid";
    const gender={female:"Žensko",male:"Muško",other:"Drugo",prefer_not_to_say:"Ne želi navesti"};
    [
      ["Učesnički kod",data.participant_code],["E-mail",data.email],["Status prijave",statusText(data.registration_status)],
      ["Grad",data.city],["Država",data.country],["Sportski klub",data.club_name],
      ["Dob",data.age?data.age+" godina":null],["Spol",gender[data.gender]||data.gender],
      ["Maloljetan učesnik",data.is_minor?"Da":"Ne"],["Ime staratelja",data.guardian_name],
      ["E-mail staratelja",data.guardian_email],["Datum prijave",formatDateTime(data.created_at)],
      ["Diploma",data.achievement_approved?"Odobrena":"Nije odobrena"],["Datum odobrenja diplome",formatDateTime(data.achievement_approved_at)]
    ].forEach(([label,value])=>profile.append(detailField(label,value)));
    content.replaceChildren(profile);
    if(permissions["clubs.manage"]){
      const clubEditor=document.createElement("section");clubEditor.className="participant-detail-panel";
      const label=document.createElement("label");label.textContent="Sportski klub";label.htmlFor="participant-club-edit";
      const input=document.createElement("input");input.id="participant-club-edit";input.type="text";input.maxLength=120;input.value=data.club_name||"";input.placeholder="Naziv sportskog kluba";
      const save=actionButton("Sačuvaj naziv kluba","primary",async()=>{save.disabled=true;try{const next=input.value.trim()||null;const {error}=await raceSupabase.from("participants").update({club_name:next}).eq("id",data.id);if(error)throw error;await audit("participant_club_updated","participant",data.id,"Ažuriran sportski klub učesnika",{before:{club_name:data.club_name||null},after:{club_name:next}});await loadParticipants();await loadClubs();await openParticipantDetails(data);$("#participant-detail-status").textContent="Sportski klub je ažuriran.";}catch(error){$("#participant-detail-status").textContent="Naziv kluba nije sačuvan: "+error.message;save.disabled=false;}});
      clubEditor.append(label,input,save);content.append(clubEditor);
    }
    const addSection=(title,id,cls)=>{const h=document.createElement("h3");h.className="participant-detail-section-title";h.textContent=title;const host=document.createElement("div");host.id=id;host.className=cls;content.append(h,host);return host;};
    addSection("Historija aktivnosti","participant-activity-history","participant-activity-history");
    const footer=document.createElement("div");footer.id="participant-activity-footer";footer.className="table-footer";content.append(footer);
    const pager=document.createElement("div");pager.id="participant-activity-pagination";pager.className="message-pagination";content.append(pager);
    addSection("Historija administratorskih odluka","participant-audit-history","participant-activity-history");
    await Promise.all([loadParticipantActivityPage(),loadParticipantAudit(data.id)]);
  }catch(e){
    content.replaceChildren();const errorNode=document.createElement("p");errorNode.className="empty-state";errorNode.textContent="Detalji učesnika nisu učitani: "+e.message;content.append(errorNode);
  }
}
async function loadParticipantActivityPage(){
  if(!detailParticipant)return;
  const host=$("#participant-activity-history"),footer=$("#participant-activity-footer"),pager=$("#participant-activity-pagination");
  host.replaceChildren();const loading=document.createElement("p");loading.className="empty-state";loading.textContent="Učitavanje aktivnosti…";host.append(loading);
  try{
    const {data,error,count}=await raceSupabase.from("activity_submissions")
      .select("id,activity_type,distance_km,activity_date,proof_object_path,photo_object_path,participant_note,review_status,review_note,created_at,submission_method,source_provider,source_activity_id,evidence_review_status,evidence_review_note",{count:"exact"})
      .eq("participant_id",detailParticipant.id).order("activity_date",{ascending:false}).order("created_at",{ascending:false})
      .range(detailActivityPage*20,detailActivityPage*20+19);
    if(error)throw error;
    const rows=data||[];detailActivityTotal=count||0;host.replaceChildren();
    if(!rows.length){const msg=document.createElement("p");msg.className="empty-state";msg.textContent="Učesnik još nije prijavio aktivnosti.";host.append(msg);}
    for(const activity of rows){
      const card=document.createElement("article");card.className="participant-activity-card";
      const top=document.createElement("div");top.className="participant-activity-top";
      const heading=document.createElement("strong");heading.textContent=(activity.activity_type||"Aktivnost")+" · "+Number(activity.distance_km||0).toLocaleString("bs-BA",{maximumFractionDigits:2})+" km";
      top.append(heading,pill(activity.review_status));card.append(top);
      const meta=document.createElement("small");meta.textContent=fmt(activity.activity_date)+" · Zaprimljeno "+formatDateTime(activity.created_at);card.append(meta);
      if(activity.participant_note){const note=document.createElement("p");note.textContent="Napomena učesnika: "+activity.participant_note;card.append(note);}
      if(activity.review_note){const note=document.createElement("p");note.textContent="Napomena moderatora: "+activity.review_note;card.append(note);}
      const source=document.createElement("small");source.textContent=activity.source_provider==="strava"?"Izvor: Strava · ID aktivnosti: "+(activity.source_activity_id||"—"):"Način prijave: "+(activity.submission_method==="manual"?"Ručni unos":"Dokaz aktivnosti");card.append(source);
      if(activity.evidence_review_status&&activity.evidence_review_status!=="unreviewed"){const evidence=document.createElement("small");evidence.textContent="Provjera dokaza: "+activity.evidence_review_status+(activity.evidence_review_note?" · "+activity.evidence_review_note:"");card.append(evidence);}
      const files=document.createElement("div");files.className="participant-proof-actions";
      for(const [path,label] of [[activity.proof_object_path,"Otvori dokaz"],[activity.photo_object_path,"Otvori fotografiju"]]){
        if(!path)continue;
        const btn=actionButton(label,"",async()=>{
          btn.disabled=true;const popup=window.open("about:blank","_blank");
          if(popup)popup.opener=null;
          try{
            const {data,error}=await raceSupabase.storage.from("activity-proofs").createSignedUrl(path,300);
            if(error)throw error;if(!data?.signedUrl)throw new Error("Sigurni link nije dostupan.");
            if(popup)popup.location.href=data.signedUrl;
            else{const a=document.createElement("a");a.href=data.signedUrl;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Otvori privatni prilog";files.append(a);}
          }catch(e){if(popup)popup.close();$("#participant-detail-status").textContent="Prilog nije otvoren: "+e.message;}
          finally{btn.disabled=false;}
        });
        files.append(btn);
      }
      if(files.childElementCount)card.append(files);host.append(card);
    }
    footer.textContent=detailActivityTotal?"Prikaz "+(detailActivityPage*20+1)+"–"+Math.min(detailActivityTotal,(detailActivityPage+1)*20)+" od "+detailActivityTotal+" aktivnosti":"";
    pager.replaceChildren();
    if(detailActivityTotal>20){
      const prev=actionButton("Prethodna","",()=>{detailActivityPage=Math.max(0,detailActivityPage-1);loadParticipantActivityPage();});prev.disabled=detailActivityPage===0;
      const next=actionButton("Sljedeća","",()=>{detailActivityPage++;loadParticipantActivityPage();});next.disabled=(detailActivityPage+1)*20>=detailActivityTotal;
      pager.append(prev,document.createTextNode(" Stranica "+(detailActivityPage+1)+" "),next);
    }
  }catch(e){empty(host,1,"Historija aktivnosti nije učitana: "+e.message);footer.textContent="";}
}
async function loadParticipantAudit(participantId){
  const host=$("#participant-audit-history");host.replaceChildren();
  const {data,error}=await raceSupabase.from("admin_audit_logs").select("actor_email,action,summary,metadata,created_at")
    .eq("entity_type","participant").eq("entity_id",String(participantId)).order("created_at",{ascending:false}).limit(30);
  if(error){const p=document.createElement("p");p.className="empty-state";p.textContent="Historija odluka nije dostupna.";host.append(p);return;}
  if(!(data||[]).length){const p=document.createElement("p");p.className="empty-state";p.textContent="Nema dodatnih evidentiranih odluka.";host.append(p);return;}
  for(const item of data){
    const row=document.createElement("article");row.className="participant-activity-card";
    const title=document.createElement("strong");title.textContent=item.summary||item.action||"Administratorska radnja";
    const meta=document.createElement("small");meta.textContent=formatDateTime(item.created_at)+" · "+(item.actor_email||"Administrator");row.append(title,meta);
    if(item.metadata&&(item.metadata.before||item.metadata.after)){const details=document.createElement("small");details.textContent="Prije: "+JSON.stringify(item.metadata.before||{})+" · Nakon: "+JSON.stringify(item.metadata.after||{});row.append(details);}
    host.append(row);
  }
}

async function updateParticipant(participant,nextStatus){
  if(!permissions["registrations.manage"])return;
  const action=nextStatus==="approved"?"odobriti":nextStatus==="rejected"?"odbiti":"vratiti na čekanje";
  if(!window.confirm("Da li želiš "+action+" prijavu "+participant.full_name+"?"))return;
  const {error}=await raceSupabase.from("participants").update({registration_status:nextStatus}).eq("id",participant.id);
  if(error){showMessage("Promjena nije sačuvana: "+error.message,true);return;}
  try{await audit("participant_status","participant",participant.id,"Status prijave "+participant.participant_code+" promijenjen na "+nextStatus,{before:{registration_status:participant.registration_status},after:{registration_status:nextStatus}});}catch(e){showMessage("Status je promijenjen, ali audit zapis nije potvrđen: "+e.message,true);}
  await loadParticipants();await loadOverview();
}
async function loadActivitySlaMetrics(){
 const summary=$("#activity-sla-summary"),body=$("#activity-sla-body");if(!permissions["activities.read"])return;
 try{
  const {data,error}=await raceSupabase.rpc("admin_activity_sla_metrics");if(error)throw error;const m=data||{};
  summary.textContent=Number(m.pending_over_24h||0)+" aktivnosti čekaju duže od 24 sata · "+Number(m.pending_over_48h||0)+" duže od 48 sati · prosječno vrijeme obrade: "+(m.average_review_hours==null?"—":Number(m.average_review_hours).toLocaleString("bs-BA")+" sati");
  body.replaceChildren();
  for(const item of m.moderators||[])rowCells(body,[String(item.moderator_id||"").slice(0,8)||"—",Number(item.reviewed_count||0),item.average_hours==null?"—":Number(item.average_hours).toLocaleString("bs-BA")+" sati"]);
  if(!body.children.length)empty(body,3,"Nema završenih moderacija za obračun prosjeka.");
 }catch(error){summary.textContent="SLA mjerenja nisu dostupna: "+error.message;empty(body,3,"Podaci o moderatorima nisu dostupni.");}
}
async function loadActivityRiskOverview(){
 const body=$("#activity-risk-body");if(!permissions["activities.read"])return;
 try{
  const {data,error}=await raceSupabase.rpc("admin_activity_risk_overview");if(error)throw error;body.replaceChildren();
  if(!(data||[]).length){empty(body,6,"Nema učesnika s kombinovanim upozorenjima.");return;}
  for(const item of data){
   const person=document.createElement("div"),name=document.createElement("strong"),code=document.createElement("small");name.textContent=item.full_name||"Učesnik";code.className="secondary-cell";code.textContent=item.participant_code||"";person.append(name,code);
   const action=actionButton("Otvori","",()=>{$("#activity-search").value=item.participant_code||item.full_name||"";activityPage=0;loadActivities();});
   rowCells(body,[person,Number(item.rejected_count||0),Number(item.duplicate_count||0),Number(item.suspicious_count||0),Number(item.open_appeals||0),action]);
  }
 }catch(error){empty(body,6,"Pregled rizika nije dostupan: "+error.message);}
}
async function loadActivityTrends(){
 const host=$("#activity-trend-chart");if(!permissions["activities.read"])return;
  const fromInput=$("#activity-trends-from"),toInput=$("#activity-trends-to");
  if(!fromInput.value||!toInput.value){
   try{
    const {data:settings,error:settingsError}=await raceSupabase.rpc("admin_get_event_control_settings");
    if(settingsError)throw settingsError;
    if(!fromInput.value)fromInput.value=String(settings?.event_start_date||"").slice(0,10);
    if(!toInput.value)toInput.value=String(settings?.event_end_date||"").slice(0,10);
   }catch(settingsError){
    $("#activity-trend-summary").textContent="Datumi događaja nisu dostupni: "+settingsError.message;
    return;
   }
  }
  const from=fromInput.value,to=toInput.value;
  if(!from||!to){$("#activity-trend-summary").textContent="Nedostaju datumi događaja u centralnim postavkama.";return;}
 if(to<from){$("#activity-trend-summary").textContent="Kraj perioda mora biti nakon početka.";return;}
 host.replaceChildren(Object.assign(document.createElement("p"),{className:"empty-state",textContent:"Učitavanje dnevne statistike…"}));
 try{
  const {data,error}=await raceSupabase.rpc("admin_activity_trends",{p_from:from,p_to:to});if(error)throw error;
  const days=data||[],max=Math.max(1,...days.map(x=>Number(x.total||0))),total=days.reduce((n,x)=>n+Number(x.total||0),0),km=days.reduce((n,x)=>n+Number(x.km||0),0);
  $("#activity-trend-summary").textContent=total+" aktivnosti · "+km.toLocaleString("bs-BA",{maximumFractionDigits:2})+" km · "+days.reduce((n,x)=>n+Number(x.approved||0),0)+" odobrenih";
  host.replaceChildren();
  for(const day of days){const col=document.createElement("div"),bar=document.createElement("div"),label=document.createElement("small"),count=document.createElement("strong");col.className="activity-trend-day";bar.className="activity-trend-bar";bar.style.height=Math.max(3,Number(day.total||0)/max*100)+"%";bar.title=fmt(day.activity_date)+": "+day.total+" aktivnosti · "+Number(day.km||0).toFixed(2)+" km";count.textContent=String(day.total||0);label.textContent=new Intl.DateTimeFormat("bs-BA",{day:"2-digit",month:"2-digit"}).format(new Date(String(day.activity_date).slice(0,10)+"T12:00:00"));col.append(count,bar,label);host.append(col);}
  if(!days.length)host.append(Object.assign(document.createElement("p"),{className:"empty-state",textContent:"Nema podataka u odabranom periodu."}));
 }catch(error){host.replaceChildren(Object.assign(document.createElement("p"),{className:"empty-state",textContent:"Trend nije dostupan: "+error.message}));}
}
async function loadActivityInsights(){await Promise.allSettled([loadActivitySlaMetrics(),loadActivityRiskOverview(),loadActivityTrends()]);}
async function loadActivities(){
  if(!permissions["activities.read"]){empty($("#activities-body"),6,"Nemaš dozvolu za pregled aktivnosti.");return;}
  const body=$("#activities-body");body.replaceChildren();
  const state=$("#activity-status").value,term=$("#activity-search").value.trim();
  try{
    let q=raceSupabase.from("activity_submissions")
      .select("id,participant_id,activity_type,distance_km,activity_date,review_status,review_note,created_at,proof_object_path,photo_object_path,participant_note,assigned_to,assigned_at,moderation_checklist,moderation_checklist_by,moderation_checklist_at,evidence_review_status,evidence_review_note,evidence_reviewed_at,evidence_fingerprint,submission_method,source_provider,source_activity_id,participants!activity_submissions_participant_id_fkey(full_name,participant_code,registration_status,city,country,club_name)",{count:"exact"})
      .order("created_at",{ascending:false}).order("id",{ascending:false});
    if(state!=="all")q=q.eq("review_status",state);
    if(term){
      const safe=term.replace(/[,%()]/g," ").trim();
      if(safe){
        const {data:matched,error:matchError}=await raceSupabase.from("participants").select("id")
          .or(["full_name","participant_code","city","club_name"].map(k=>k+".ilike.%"+safe+"%").join(",")).limit(500);
        if(matchError)throw matchError;
        const ids=(matched||[]).map(x=>x.id);
        const ors=["activity_type.ilike.%"+safe+"%","participant_note.ilike.%"+safe+"%"];
        if(ids.length)ors.push("participant_id.in.("+ids.join(",")+")");
        q=q.or(ors.join(","));
      }
    }
    const {data,error,count}=await q.range(activityPage*20,activityPage*20+19);
    if(error)throw error;
    activityRows=data||[];activityTotal=count||0;
    if(activityRows.length){
      const {data:flags,error:flagError}=await raceSupabase.rpc("admin_activity_duplicate_flags",{p_activity_ids:activityRows.map(x=>x.id)});
      if(flagError)activityRows.forEach(x=>x.is_duplicate=false);
      else{const byId=new Map((flags||[]).map(x=>[x.activity_id,Boolean(x.is_duplicate)]));activityRows.forEach(x=>x.is_duplicate=byId.get(x.id)||false);}
    }
    renderActivities(activityRows);
    $("#activities-footer").textContent=activityTotal?"Prikaz "+(activityPage*20+1)+"–"+Math.min(activityTotal,(activityPage+1)*20)+" od "+activityTotal+" aktivnosti":"Nema rezultata.";
    const pager=$("#activities-pagination");pager.replaceChildren();
    if(activityTotal>20){
      const prev=actionButton("Prethodna","",()=>{activityPage=Math.max(0,activityPage-1);loadActivities();});prev.disabled=activityPage===0;
      const next=actionButton("Sljedeća","",()=>{activityPage++;loadActivities();});next.disabled=(activityPage+1)*20>=activityTotal;
      pager.append(prev,document.createTextNode(" Stranica "+(activityPage+1)+" "),next);
    }
    if(!assignableAdmins.length&&permissions["activities.review"]){
      const {data:admins,error:adminError}=await raceSupabase.rpc("admin_list_assignable_users");
      if(!adminError)assignableAdmins=admins||[];
    }
  }catch(e){empty(body,6,"Greška pri učitavanju: "+e.message);$("#activities-footer").textContent=e.message;}
}
async function reviewActivity(activity,action){
  if(!permissions["activities.review"])return;
  const note=window.prompt(action==="reject"?"Obavezno navedi razlog odbijanja:":"Napomena organizatora (opcionalno):",activity.review_note||"");
  if(note===null)return;
  if(action==="reject"&&!note.trim()){showMessage("Za odbijanje aktivnosti razlog je obavezan.",true);return;}
  if(note.length>500){showMessage("Napomena može imati najviše 500 znakova.",true);return;}
  const {error}=await raceSupabase.rpc("admin_bulk_update_activities",{p_activity_ids:[activity.id],p_action:action,p_note:note.trim()||null,p_assignee:null});
  if(error){showMessage("Odluka nije sačuvana: "+error.message,true);return;}
  try{await audit("activity_review","activity",activity.id,"Aktivnost "+activity.distance_km+" km označena kao "+(action==="approve"?"odobrena":"odbijena"),{before:{review_status:activity.review_status},after:{review_status:action==="approve"?"approved":"rejected",review_note:note.trim()||null}});}catch(e){showMessage("Odluka je sačuvana, audit zapis nije potvrđen: "+e.message,true);}
  await loadActivities();await loadOverview();
}
async function saveMessageWorkflow(item,payload,button){
 if(!permissions["support.manage"])return;
 button.disabled=true;
 const before={status:item.status||"new",priority:item.priority||"normal",assigned_to:item.assigned_to||null,internal_note:item.internal_note||null};
 try{
  const {error}=await raceSupabase.from("contact_messages").update({...payload,updated_at:new Date().toISOString()}).eq("id",item.id);if(error)throw error;
  await audit("message_workflow_updated","message",item.id,"Ažuriran status, prioritet, zaduženje ili interna bilješka",{before:{status:before.status,priority:before.priority,assigned_to:before.assigned_to,internal_note_present:Boolean(before.internal_note)},after:{status:payload.status,priority:payload.priority,assigned_to:payload.assigned_to,internal_note_present:Boolean(payload.internal_note),internal_note_length:payload.internal_note?.length||0}});
  Object.assign(item,payload);await loadMessages();renderMessageDetail(item);
  $("#message-detail-status").textContent="Promjene su sačuvane.";
 }catch(error){$("#message-detail-status").textContent="Promjene nisu sačuvane: "+error.message;}
 finally{button.disabled=false;}
}
async function openMessageAttachment(path,button){button.disabled=true;const popup=window.open("about:blank","_blank");if(popup)popup.opener=null;try{const {data,error}=await raceSupabase.storage.from("activity-proofs").createSignedUrl(path,300);if(error)throw error;if(!data?.signedUrl)throw new Error("Storage nije vratio sigurni link.");if(popup)popup.location.href=data.signedUrl;else{const link=document.createElement("a");link.href=data.signedUrl;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Otvori privatni prilog";$("#message-detail").append(link);}}catch(error){if(popup)popup.close();$("#message-detail-status").textContent="Privatni prilog nije dostupan: "+error.message;}finally{button.disabled=false;}}
async function loadMessages(){
  const body=$("#messages-body");
  if(!permissions["support.read"]){empty(body,5,"Nemaš dozvolu za pregled poruka.");return;}
  const term=$("#message-search").value.trim(),state=$("#message-status").value;
  try{
    let q=raceSupabase.from("contact_messages")
      .select("id,name,email,subject,message,category,problem_type,attachment_object_path,status,priority,assigned_to,internal_note,created_at,updated_at",{count:"exact"})
      .order("created_at",{ascending:false}).order("id",{ascending:false});
    if(state==="new")q=q.or("status.eq.new,status.is.null");else if(state!=="all")q=q.eq("status",state);
    if(term){const safe=term.replace(/[,%()]/g," ").trim();if(safe)q=q.or(["name","email","subject","message","problem_type"].map(k=>k+".ilike.%"+safe+"%").join(","));}
    const {data,error,count}=await q.range(messagePage*25,messagePage*25+24);if(error)throw error;
    messageRows=data||[];messageTotal=count||0;
    if(permissions["support.manage"]){const {data:agents,error:agentsError}=await raceSupabase.rpc("admin_list_assignable_users");assignableSupportUsers=agentsError?[]:(agents||[]);}
    $("#messages-footer").textContent=messageTotal?("Prikaz "+(messagePage*25+1)+"–"+Math.min(messageTotal,(messagePage+1)*25)+" od "+messageTotal+" poruka"):"";
    const pager=$("#messages-pagination");pager.replaceChildren();
    if(messageTotal>25){const prev=actionButton("Prethodna","",()=>{messagePage=Math.max(0,messagePage-1);loadMessages();});prev.disabled=messagePage===0;const next=actionButton("Sljedeća","",()=>{messagePage++;loadMessages();});next.disabled=(messagePage+1)*25>=messageTotal;pager.append(prev,document.createTextNode(" Stranica "+(messagePage+1)+" "),next);}
    body.replaceChildren();
    if(!messageRows.length){empty(body,5,"Nema poruka koje odgovaraju filterima.");renderMessageDetail(null);return;}
    messageRows.forEach(r=>{
      const category=r.category==="problem"?"Prijava problema":"Opća poruka";
      const tr=rowCells(body,[r.name||"Posjetilac",r.email||"—",r.subject||category,fmt(r.created_at),pill(r.status||"new")]);
      tr.tabIndex=0;tr.classList.add("selectable-row");tr.setAttribute("aria-label","Otvori poruku: "+(r.subject||category));
      tr.addEventListener("click",()=>renderMessageDetail(r));
      tr.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();renderMessageDetail(r);}});
    });
    if(selectedMessage){const fresh=messageRows.find(x=>x.id===selectedMessage.id);if(fresh)renderMessageDetail(fresh);else renderMessageDetail(null);}
  }catch(e){empty(body,5,"Poruke nisu dostupne: "+e.message);$("#messages-footer").textContent=e.message;}
}
function renderMessageDetail(item){
  selectedMessage=item;const host=$("#message-detail");host.replaceChildren();
  if(!item){host.append(Object.assign(document.createElement("p"),{className:"muted",textContent:"Odaberi poruku iz inboxa da vidiš puni sadržaj."}));return;}
  const heading=document.createElement("div");heading.className="card-heading";
  const title=document.createElement("h2");title.textContent=item.subject||"Kontakt poruka";heading.append(title);
  const meta=document.createElement("p");meta.className="muted";meta.textContent=(item.name||"Posjetilac")+" · "+(item.email||"bez e-maila")+" · "+fmt(item.created_at);host.append(heading,meta);
  const kind=document.createElement("p");kind.className="soft-tag";kind.textContent=item.category==="problem"?"Prijava problema"+(item.problem_type?" · "+item.problem_type:""):"Opća poruka";host.append(kind);
  const message=document.createElement("p");message.className="message-full-text";message.textContent=item.message||"Poruka nema tekst.";host.append(message);
  if(item.attachment_object_path){const attachment=actionButton("Otvori privatni prilog","",()=>openMessageAttachment(item.attachment_object_path,attachment));host.append(attachment);}
  const controls=document.createElement("div");controls.className="message-controls";
  const status=document.createElement("select");status.setAttribute("aria-label","Status poruke");
  [["new","Nova"],["read","Pročitana"],["in_progress","U obradi"],["replied","Odgovoreno"],["resolved","Riješeno"],["rejected","Odbijeno"],["archived","Arhivirana"]].forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;status.append(o);});
  status.value=item.status||"new";status.disabled=!permissions["support.manage"];
  const priority=document.createElement("select");priority.setAttribute("aria-label","Prioritet poruke");
  [["low","Nizak prioritet"],["normal","Normalan prioritet"],["high","Visok prioritet"],["urgent","Hitno"]].forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;priority.append(o);});
  priority.value=item.priority||"normal";priority.disabled=!permissions["support.manage"];
  const assigned=document.createElement("select");assigned.setAttribute("aria-label","Zaduženi administrator");
  const unassigned=document.createElement("option");unassigned.value="";unassigned.textContent="Nije dodijeljeno";assigned.append(unassigned);
  for(const agent of assignableSupportUsers){const option=document.createElement("option");option.value=agent.user_id;option.textContent=agent.email||agent.user_id;assigned.append(option);}
  if(item.assigned_to&&!assignableSupportUsers.some(agent=>agent.user_id===item.assigned_to)){const existing=document.createElement("option");existing.value=item.assigned_to;existing.textContent="Trenutno zaduženi administrator";assigned.append(existing);}
  assigned.value=item.assigned_to||"";assigned.disabled=!permissions["support.manage"];
  const internalNote=document.createElement("textarea");internalNote.rows=3;internalNote.maxLength=2000;internalNote.placeholder="Interna bilješka (vidljiva samo administratorima)…";internalNote.value=item.internal_note||"";internalNote.disabled=!permissions["support.manage"];
  const save=actionButton("Sačuvaj promjene","primary",async()=>saveMessageWorkflow(item,{status:status.value,priority:priority.value,assigned_to:assigned.value||null,internal_note:internalNote.value.trim()||null},save));
  save.disabled=!permissions["support.manage"];
  controls.append(status,priority,assigned);host.append(controls);
  const noteLabel=document.createElement("label");noteLabel.className="message-note-label";noteLabel.textContent="Interna bilješka";host.append(noteLabel,internalNote,save);
  const replyTemplate=document.createElement("select");replyTemplate.setAttribute("aria-label","Predložak odgovora");
  const replyOptions=[["standard","Standardni odgovor"],["received","Potvrda prijema"],["details","Tražimo dodatne informacije"],["evidence","Dopuna dokaza aktivnosti"],["resolved","Problem je riješen"],["thanks","Zahvala za učešće"]];
  replyOptions.forEach(([value,label])=>{const option=document.createElement("option");option.value=value;option.textContent=label;replyTemplate.append(option);});
  const reply=document.createElement("a");reply.className="button button-outline";reply.textContent="Odgovori e-mailom";
  const nl=String.fromCharCode(10),greeting="Poštovani/a "+(item.name||"")+",",signoff="Organizator Virtualne novogodišnje trke";
  const replyBodies={standard:[greeting,"","Hvala na javljanju u vezi s događajem Virtualna novogodišnja trka.","","[Upiši odgovor ovdje]","","Srdačan pozdrav,",signoff].join(nl),received:[greeting,"","Potvrđujemo da smo zaprimili Vašu poruku. Organizator će je pregledati i javiti Vam se čim bude moguće.","","Hvala na strpljenju.","",signoff].join(nl),details:[greeting,"","Molimo Vas da nam pošaljete dodatne informacije kako bismo mogli provjeriti Vaš upit. Ako je potrebno, priložite screenshot ili drugi relevantan dokaz.","","Hvala na saradnji.","",signoff].join(nl),evidence:[greeting,"","Molimo Vas da dostavite jasniji dokaz aktivnosti na kojem se mogu provjeriti datum i ostvarena udaljenost. Aktivnost će ostati na čekanju dok se provjera ne završi.","","Hvala na razumijevanju.","",signoff].join(nl),resolved:[greeting,"","Prijavljeni problem je pregledan i riješen. Ako se poteškoća ponovi, slobodno nam se ponovo javite.","","Srdačan pozdrav,",signoff].join(nl),thanks:[greeting,"","Hvala Vam na učešću u Virtualnoj novogodišnjoj trci. Vaš trud i doprinos zajedničkom izazovu su nam važni.","","Srdačan pozdrav,",signoff].join(nl)};
  const updateReply=()=>{reply.href="mailto:"+encodeURIComponent(item.email)+"?subject="+encodeURIComponent("Re: "+item.subject)+"&body="+encodeURIComponent(replyBodies[replyTemplate.value]||replyBodies.standard);};
  replyTemplate.addEventListener("change",updateReply);updateReply();const replyTools=document.createElement("div");replyTools.className="message-controls";replyTools.append(replyTemplate,reply);host.append(replyTools);
  const statusLine=document.createElement("p");statusLine.id="message-detail-status";statusLine.className="helper";host.append(statusLine);
}

async function loadDiplomas(){
  const body=$("#diplomas-body");
  if(!permissions["diplomas.manage"]){empty(body,6,"Nemaš dozvolu za upravljanje diplomama.");return;}
  body.replaceChildren();$("#diplomas-count").textContent="Učitavanje…";
  try{
    const {data,error}=await raceSupabase.rpc("admin_diploma_candidates");if(error)throw error;
    diplomaRows=data||[];$("#diplomas-count").textContent=diplomaRows.length+" kandidata";
    if(!diplomaRows.length){empty(body,6,"Trenutno nema kandidata koji ispunjavaju uslov za diplomu.");return;}
    for(const p of diplomaRows){
      const issued=Boolean(p.certificate_number&&!p.certificate_revoked_at);
      const revoked=Boolean(p.certificate_revoked_at);
      const cert=p.certificate_number?(revoked?"Povučena · "+p.certificate_number:p.certificate_number):"Nije izdata";
      const person=document.createElement("div");const strong=document.createElement("strong");strong.textContent=p.full_name||"Učesnik";const small=document.createElement("small");small.className="secondary-cell";small.textContent=p.participant_code||"";person.append(strong,small);
      const action=actionButton(issued?"Povuci diplomu":revoked?"Ponovno izdavanje blokirano":"Izdaj diplomu",issued?"":"primary",()=>changeDiploma(p,!issued));
      action.disabled=!permissions["diplomas.manage"]||revoked;
      rowCells(body,[person,p.participant_code,Number(p.approved_km||0).toLocaleString("bs-BA",{maximumFractionDigits:2})+" km",p.achievement_approved?"Odobrena":"Nije odobrena",cert,action]);
    }
  }catch(e){$("#diplomas-count").textContent="Greška";empty(body,6,"Kandidati nisu učitani: "+e.message);}
}
async function changeDiploma(person,issue){
  if(!permissions["diplomas.manage"])return;
  const verb=issue?"izdati diplomu":"povući diplomu";
  if(!window.confirm("Da li želiš "+verb+" za "+person.full_name+" ("+person.participant_code+")?"))return;
  try{
    const rpc=issue?"admin_issue_certificate":"admin_revoke_certificate";
    const {data,error}=await raceSupabase.rpc(rpc,{p_participant_id:person.id});if(error)throw error;
    await audit(issue?"certificate_issued":"certificate_revoked","participant",person.id,(issue?"Izdana":"Povučena")+" diploma za "+person.participant_code,{participant_code:person.participant_code,certificate_number:data?.certificate_number||person.certificate_number||null,approved_km:data?.approved_km||person.approved_km});
    $("#diplomas-status").textContent=issue?"Diploma je izdata.":"Diploma je povučena.";
    await loadDiplomas();
  }catch(e){$("#diplomas-status").textContent="Radnja nije uspjela: "+e.message;}
}
function appealStatusLabel(value){return ({pending:"Na čekanju",in_review:"U obradi",accepted:"Prihvaćena",rejected:"Odbijena"})[value]||value||"—";}
async function openAppealEvidence(path,button){
  button.disabled=true;const popup=window.open("about:blank","_blank");if(popup)popup.opener=null;
  try{
    const {data,error}=await raceSupabase.storage.from("activity-proofs").createSignedUrl(path,300);
    if(error)throw error;
    if(!data?.signedUrl)throw new Error("Storage nije vratio sigurni link.");
    if(popup)popup.location.href=data.signedUrl;else{const link=document.createElement("a");link.href=data.signedUrl;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Otvori privatni dokaz";$("#appeals-status").append(link);}
  }catch(e){if(popup)popup.close();$("#appeals-status").textContent="Prilog nije dostupan: "+e.message;}
  finally{button.disabled=false;}
}
async function loadAppeals(){
  const body=$("#appeals-body");
  if(!permissions["activities.read"]){empty(body,6,"Nemaš dozvolu za pregled žalbi.");return;}
  const filter=$("#appeal-status").value;
  try{
    let q=raceSupabase.from("activity_appeals")
      .select("id,activity_id,participant_id,appeal_message,new_proof_object_path,status,resolution_note,submission_source,created_at,reviewed_at,participants!activity_appeals_participant_id_fkey(full_name,participant_code),activity_submissions!activity_appeals_activity_id_fkey(activity_type,distance_km,activity_date,review_status)",{count:"exact"})
      .order("created_at",{ascending:false});
    if(filter!=="all")q=q.eq("status",filter);
    const {data,error,count}=await q.range(appealPage*20,appealPage*20+19);if(error)throw error;
    appealRows=data||[];appealTotal=count||0;
    $("#appeals-count").textContent=appealTotal+" žalbi";
    $("#appeals-footer").textContent=appealTotal?("Prikaz "+(appealPage*20+1)+"–"+Math.min(appealTotal,(appealPage+1)*20)+" od "+appealTotal):"";
    const pager=$("#appeals-pagination");pager.replaceChildren();
    if(appealTotal>20){const prev=actionButton("Prethodna","",()=>{appealPage=Math.max(0,appealPage-1);loadAppeals();});prev.disabled=appealPage===0;const next=actionButton("Sljedeća","",()=>{appealPage++;loadAppeals();});next.disabled=(appealPage+1)*20>=appealTotal;pager.append(prev,document.createTextNode(" Stranica "+(appealPage+1)+" "),next);}
    body.replaceChildren();
    if(!appealRows.length){empty(body,6,"Nema žalbi za odabrani status.");return;}
    for(const appeal of appealRows){
      const p=Array.isArray(appeal.participants)?appeal.participants[0]:appeal.participants||{};
      const a=Array.isArray(appeal.activity_submissions)?appeal.activity_submissions[0]:appeal.activity_submissions||{};
      const who=document.createElement("div");const name=document.createElement("strong");name.textContent=p.full_name||"Učesnik";const code=document.createElement("small");code.className="secondary-cell";code.textContent=p.participant_code||"";who.append(name,code);
      const activity=document.createElement("div");const at=document.createElement("strong");at.textContent=(a.activity_type||"Aktivnost")+" · "+(a.distance_km??"—")+" km";const ad=document.createElement("small");ad.className="secondary-cell";ad.textContent=fmt(a.activity_date)+" · "+(a.review_status||"");activity.append(at,ad);
      const detail=document.createElement("div");const msg=document.createElement("p");msg.className="appeal-message";msg.textContent=appeal.appeal_message||"";const origin=document.createElement("small");origin.className="secondary-cell";origin.textContent=appeal.submission_source==="participant"?"Žalba učesnika":"Evidentirao administrator";detail.append(msg,origin);
      if(appeal.new_proof_object_path){const proof=actionButton("Otvori privatni dokaz","",()=>openAppealEvidence(appeal.new_proof_object_path,proof));detail.append(proof);}
      const decision=document.createElement("div");decision.className="appeal-controls";
      const status=document.createElement("select");status.setAttribute("aria-label","Status žalbe");
      [["pending","Na čekanju"],["in_review","U obradi"],["accepted","Prihvaćena"],["rejected","Odbijena"]].forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;status.append(o);});
      status.value=appeal.status;status.disabled=!permissions["activities.review"];
      const note=document.createElement("textarea");note.rows=2;note.maxLength=500;note.placeholder="Obrazloženje odluke (obavezno za prihvatanje/odbijanje)…";note.value=appeal.resolution_note||"";note.disabled=!permissions["activities.review"];
      const save=actionButton("Sačuvaj odluku","primary",()=>saveAppealDecision(appeal,status,note,save));save.disabled=!permissions["activities.review"];
      decision.append(status,note,save);
      rowCells(body,[who,activity,detail,fmt(appeal.created_at),appealStatusLabel(appeal.status),decision]);
    }
  }catch(e){$("#appeals-count").textContent="Greška";empty(body,6,"Žalbe nisu učitane: "+e.message);}
}
async function saveAppealDecision(appeal,status,note,button){
  if(!permissions["activities.review"])return;
  const next=status.value,reason=note.value.trim();
  if(["accepted","rejected"].includes(next)&&reason.length<3){$("#appeals-status").textContent="Za prihvatanje ili odbijanje unesi obrazloženje od najmanje 3 znaka.";return;}
  button.disabled=true;
  try{
    const {error}=await raceSupabase.from("activity_appeals").update({
      status:next,resolution_note:reason||null,reviewed_by:user.id,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()
    }).eq("id",appeal.id);
    if(error)throw error;
    await audit("activity_appeal_decision","activity_appeal",appeal.id,"Promijenjen status žalbe na "+appealStatusLabel(next),{before:{status:appeal.status},after:{status:next,resolution_note:reason||null}});
    $("#appeals-status").textContent="Odluka o žalbi je sačuvana.";
    await loadAppeals();
  }catch(e){$("#appeals-status").textContent="Odluka nije sačuvana: "+e.message;button.disabled=false;}
}

async function loadAudit(){
  if(!permissions["audit.read"]){empty($("#audit-body"),4,"Nemaš dozvolu za pregled historije.");return;}
  const body=$("#audit-body");try{const {data,error}=await raceSupabase.from("admin_audit_logs").select("created_at,actor_email,action,summary,entity_type",{count:"exact"}).order("created_at",{ascending:false}).range(0,49);if(error)throw error;auditRows=data||[];body.replaceChildren();if(!auditRows.length){empty(body,4,"Nema evidentiranih radnji.");return;}auditRows.forEach(r=>rowCells(body,[fmt(r.created_at),r.actor_email||"Administrator",r.entity_type||r.action,r.summary||r.action]));}catch(e){empty(body,4,"Historija nije dostupna: "+e.message);}
}
$("#participant-search").addEventListener("input",()=>loadParticipants());
$("#participant-status").addEventListener("change",()=>loadParticipants());
$("#activity-search").addEventListener("input",()=>loadActivities());
$("#activity-status").addEventListener("change",()=>loadActivities());
$("#message-search").addEventListener("input",()=>{messagePage=0;loadMessages();});
$("#message-status").addEventListener("change",()=>{messagePage=0;loadMessages();});
$("#refresh-overview").addEventListener("click",loadOverview);
$("#participants-refresh").addEventListener("click",loadParticipants);
$("#participants-export").addEventListener("click",exportParticipantsPage);
$("#activities-export").addEventListener("click",exportActivitiesPage);
$("#participant-search").addEventListener("keydown",e=>{if(e.key==="Enter"){participantPage=0;loadParticipants();}});
$("#participant-status").addEventListener("change",()=>{participantPage=0;loadParticipants();});
$("#participant-detail-close").addEventListener("click",()=>$("#participant-detail-dialog").close());
$("#participant-detail-dialog").addEventListener("click",e=>{if(e.target===$("#participant-detail-dialog"))$("#participant-detail-dialog").close();});
$("#activities-refresh").addEventListener("click",()=>{activityPage=0;loadActivities();loadActivityInsights();});
$("#activity-search").addEventListener("keydown",e=>{if(e.key==="Enter"){activityPage=0;loadActivities();}});
$("#activity-status").addEventListener("change",()=>{activityPage=0;loadActivities();});
$("#activity-detail-close").addEventListener("click",()=>$("#activity-detail-dialog").close());
$("#activity-sla-refresh").addEventListener("click",loadActivitySlaMetrics);
$("#activity-risk-refresh").addEventListener("click",loadActivityRiskOverview);
$("#activity-trends-refresh").addEventListener("click",loadActivityTrends);
$("#activity-detail-dialog").addEventListener("click",e=>{if(e.target===$("#activity-detail-dialog"))$("#activity-detail-dialog").close();});
$("#messages-refresh").addEventListener("click",loadMessages);
$("#diplomas-refresh").addEventListener("click",loadDiplomas);
$("#appeals-refresh").addEventListener("click",()=>{appealPage=0;loadAppeals();});
$("#appeal-status").addEventListener("change",()=>{appealPage=0;loadAppeals();});
$("#analytics-refresh").addEventListener("click",loadOverview);
$("#clubs-refresh").addEventListener("click",loadClubs);
$("#email-refresh").addEventListener("click",loadEmailCenter);
$("#email-search").addEventListener("input",renderEmailCenter);
$("#email-filter").addEventListener("change",renderEmailCenter);
$("#role-form").addEventListener("submit",saveAdminRole);
$("#roles-refresh").addEventListener("click",loadRoleCenter);
$("#security-refresh").addEventListener("click",loadSecurityCenter);
$("#mfa-enroll-button").addEventListener("click",beginMfaEnrollment);
$("#mfa-verify-button").addEventListener("click",verifyMfaEnrollment);
$("#community-refresh").addEventListener("click",loadCommunityCenter);
$("#checklist-refresh").addEventListener("click",loadEventChecklist);
$("#checklist-seed").addEventListener("click",seedEventChecklist);
$("#advanced-analytics-refresh").addEventListener("click",loadAdvancedAnalytics);
$("#event-controls-form").addEventListener("submit",saveEventControlSettings);
$("#event-controls-refresh").addEventListener("click",loadEventControlSettings);
$("#operations-backup-export").addEventListener("click",exportOperationsSnapshot);
$("#operations-campaign-form").addEventListener("submit",prepareEmailCampaign);
$("#community-goal-form").addEventListener("submit",saveCommunityGoal);
$("#challenge-form").addEventListener("submit",saveCommunityChallenge);
$("#challenge-reset").addEventListener("click",resetChallengeForm);
$("#notice-create").addEventListener("click",()=>openNoticeEditor());
$("#notices-refresh").addEventListener("click",loadNotices);
$("#notice-search").addEventListener("input",renderNotices);
$("#notice-filter").addEventListener("change",renderNotices);
$("#notice-form").addEventListener("submit",saveNotice);
$("#notice-close").addEventListener("click",()=>$("#notice-dialog").close());
$("#notice-cancel").addEventListener("click",()=>$("#notice-dialog").close());
$("#notice-dialog").addEventListener("click",event=>{if(event.target===$("#notice-dialog"))$("#notice-dialog").close();});
$("#club-search").addEventListener("input",renderClubs);
$("#club-sort").addEventListener("change",renderClubs);
$("#audit-refresh").addEventListener("click",loadAudit);

$("#run-checks").addEventListener("click",async()=>{
  if(!permissions["system.read"]&&!permissions.is_super_admin){$("#check-summary").textContent="Nemaš dozvolu za sistemske provjere.";return;}
  const host=$("#check-results");host.replaceChildren();const tests=[
    ["Auth sesija",async()=>{const {data,error}=await raceSupabase.auth.getSession();if(error||!data.session)throw error||new Error("Nema aktivne sesije.");}],
    ["Administratorska prava",async()=>{const {data,error}=await raceSupabase.rpc("is_event_admin");if(error||data!==true)throw error||new Error("Pristup odbijen.");}],
    ["MFA / AAL",async()=>{const {data,error}=await raceSupabase.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw error;if(data?.nextLevel==="aal2"&&data?.currentLevel!=="aal2")throw new Error("MFA potvrda nedostaje — sesija nije AAL2.");}],
    ["Agregatni dashboard RPC",async()=>{const {error}=await raceSupabase.rpc("admin_dashboard_summary");if(error)throw error;}],
    ["Tabela učesnika",async()=>{const {error}=await raceSupabase.from("participants").select("id").limit(1);if(error)throw error;}],
    ["Tabela aktivnosti",async()=>{const {error}=await raceSupabase.from("activity_submissions").select("id").limit(1);if(error)throw error;}],
    ["Historija administratorskih radnji",async()=>{const {error}=await raceSupabase.from("admin_audit_logs").select("id").limit(1);if(error)throw error;}]
  ];
  let passed=0;for(const [label,run] of tests){const div=document.createElement("div");div.className="check-row";const name=document.createElement("span"),result=document.createElement("b");name.textContent=label;result.textContent="Provjera…";div.append(name,result);host.append(div);try{await run();result.textContent="Uspješno";passed++;}catch(e){result.textContent="Greška: "+e.message;result.style.color="#ad554c";}}
  $("#check-summary").textContent=passed+" od "+tests.length+" provjera uspješno. Ovo nije penetration niti load test.";
});

async function start(){
  canShow();
  try{const ok=await verifyAdmin();if(ok){await recordSecurityEvent("login",{source:"admin-v2"});await loadOverview();}}catch(e){authorized=false;canShow();showMessage(e.message,true);}
}
start();
