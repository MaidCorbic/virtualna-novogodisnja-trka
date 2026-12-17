import { raceSupabase } from "./supabase-client.js";
const $=s=>document.querySelector(s),form=$("#event-controls-form");
const element=(tag,className="",value)=>{const node=document.createElement(tag);if(className)node.className=className;if(value!==undefined&&value!==null)node.textContent=String(value);return node;};
const status=(s,m,k="")=>{const n=$(s);if(n){n.textContent=m;n.className="status-message"+(k?" "+k:"");}};
let authorized=false;
async function requireSuperAdmin(){const {data:s}=await raceSupabase.auth.getSession();if(!s?.session?.user)return false;const {data,error}=await raceSupabase.rpc("is_event_super_admin");if(error)throw error;return data===true;}
function dateValue(v){return v?String(v).slice(0,10):"";}
async function loadSettings(){const {data,error}=await raceSupabase.rpc("admin_get_event_control_settings");if(error)throw error;for(const [k,v] of Object.entries(data||{})){const field=form?.elements.namedItem(k);if(!field)continue;if(field.type==="checkbox")field.checked=Boolean(v);else field.value=k.endsWith("_date")?dateValue(v):String(v??"");}status("#event-controls-status","Postavke su učitane iz baze.","success");}
form?.addEventListener("submit",async e=>{e.preventDefault();if(!authorized)return;const b=form.querySelector('[type=submit]'),f=new FormData(form);b.disabled=true;try{const {error}=await raceSupabase.rpc("admin_update_event_control_settings",{p_event_name:String(f.get("event_name")||"").trim(),p_event_start_date:f.get("event_start_date"),p_event_end_date:f.get("event_end_date"),p_registration_start_date:f.get("registration_start_date"),p_registration_end_date:f.get("registration_end_date"),p_min_distance_km:Number(f.get("min_distance_km")),p_maintenance_mode:f.get("maintenance_mode")==="on",p_maintenance_message:String(f.get("maintenance_message")||"").trim()});if(error)throw error;await raceSupabase.rpc("admin_write_audit_log",{p_action:"event_controls_updated",p_entity_type:"event_settings",p_entity_id:"main",p_summary:"Ažurirane centralne postavke događaja",p_metadata:{maintenance_mode:f.get("maintenance_mode")==="on"}});status("#event-controls-status","Postavke su sačuvane. Baza odmah primjenjuje nove rokove i režim održavanja.","success");}catch(err){status("#event-controls-status","Postavke nisu sačuvane: "+err.message,"error");}finally{b.disabled=false;b.textContent=b.dataset.originalLabel||"Pokreni sve provjere";}});
$("#event-controls-refresh")?.addEventListener("click",()=>loadSettings().catch(e=>status("#event-controls-status",e.message,"error")));
async function fetchAll(table,columns="*"){const rows=[];for(let offset=0;;offset+=500){const {data,error}=await raceSupabase.from(table).select(columns).range(offset,offset+499);if(error)throw new Error(table+": "+error.message);rows.push(...(data||[]));if(!data||data.length<500)break;}return rows;}
function download(name,data,type="application/json"){const blob=new Blob([type==="application/json"?JSON.stringify(data,null,2):data],{type:type==="application/json"?"application/json;charset=utf-8":type==="text/plain"?"text/plain;charset=utf-8":"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);}
$("#operations-backup-export")?.addEventListener("click",async()=>{if(!authorized||!confirm("Izvesti lične podatke učesnika i operativne zapise na ovaj uređaj? Datoteku čuvaj na sigurnom mjestu."))return;const b=$("#operations-backup-export");b.disabled=true;status("#operations-backup-status","Pripremam izvoz…");try{const [people,activities,messages,certificates,notices,checklist,settings]=await Promise.all([fetchAll("participants","id,participant_code,full_name,email,city,country,club_name,age,gender,is_minor,guardian_name,guardian_email,guardian_consent,privacy_consent,rules_consent,registration_status,created_at,updated_at,achievement_approved,achievement_approved_at,achievement_approved_by,public_name_consent,verification_id"),fetchAll("activity_submissions","id,participant_id,activity_type,distance_km,activity_date,participant_note,review_status,reviewed_by,reviewed_at,review_note,created_at,updated_at,evidence_review_status,evidence_review_note,evidence_reviewed_at,evidence_fingerprint,moderation_checklist,assigned_to,assigned_at,assigned_by"),fetchAll("contact_messages"),fetchAll("participant_certificates"),fetchAll("event_public_notices"),fetchAll("admin_event_checklist"),raceSupabase.rpc("admin_get_event_control_settings")]);if(settings.error)throw settings.error;download("virtualna-trka-operativni-izvoz-"+new Date().toISOString().slice(0,10)+".json",{export_type:"application_data_snapshot_not_full_database_backup",created_at:new Date().toISOString(),warning:"Ne sadrži PostgreSQL šemu, Auth korisnike ni fizičke Storage datoteke. Nije automatski restore paket.",event_settings:settings.data,participants:people,activities,messages,certificates,public_notices:notices,checklist});status("#operations-backup-status","Izvoz preuzet: "+people.length+" učesnika, "+activities.length+" aktivnosti i "+messages.length+" poruka.","success");await raceSupabase.rpc("admin_write_audit_log",{p_action:"operations_data_export",p_entity_type:"data_export",p_entity_id:null,p_summary:"Preuzet operativni izvoz podataka",p_metadata:{participants:people.length,activities:activities.length,messages:messages.length}});}catch(err){status("#operations-backup-status","Izvoz nije završen: "+err.message,"error");}finally{b.disabled=false;}});
const campaignForm=$("#operations-campaign-form");
const campaignEditor=$("#campaign-message-editor"),campaignPlain=$("#campaign-message-plain"),campaignHtml=$("#campaign-message-html");
function syncCampaignEditor(){if(!campaignEditor||!campaignPlain||!campaignHtml)return;campaignPlain.value=campaignEditor.innerText.trim();campaignHtml.value=campaignEditor.innerHTML;}
campaignEditor?.addEventListener("input",syncCampaignEditor);
$("#campaign-editor")?.querySelectorAll("[data-command]").forEach(button=>button.addEventListener("click",()=>{campaignEditor?.focus();document.execCommand(button.dataset.command,false,null);syncCampaignEditor();}));
$("#campaign-insert-link")?.addEventListener("click",()=>{const url=prompt("Unesi HTTPS adresu linka:");if(!url)return;try{const parsed=new URL(url);if(parsed.protocol!=="https:")throw new Error();campaignEditor?.focus();document.execCommand("createLink",false,parsed.href);syncCampaignEditor();}catch{status("#operations-campaign-status","Link mora počinjati sa https://.","error");}});
$("#campaign-insert-image")?.addEventListener("click",()=>$("#campaign-image-file")?.click());
$("#campaign-image-file")?.addEventListener("change",async event=>{const file=event.target.files?.[0];event.target.value="";if(!file)return;if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>30*1024*1024){status("#operations-campaign-status","Odaberi PNG, JPG, WebP ili GIF sliku do 30 MB.","error");return;}const button=$("#campaign-insert-image");if(button)button.disabled=true;status("#operations-campaign-status","Učitavam sliku…");try{const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-").slice(-80),path=Date.now()+"-"+crypto.randomUUID()+"-"+safeName;const {data,error}=await raceSupabase.storage.from("email-campaign-assets").upload(path,file,{contentType:file.type,upsert:false});if(error)throw error;const {data:publicData}=raceSupabase.storage.from("email-campaign-assets").getPublicUrl(data.path);campaignEditor?.focus();document.execCommand("insertHTML",false,'<p><img src="'+publicData.publicUrl+'" alt="'+safeName.replace(/["&<>]/g,"")+'" style="max-width:100%;height:auto;border-radius:10px"></p>');syncCampaignEditor();status("#operations-campaign-status","Slika je dodana u poruku.","success");}catch(error){status("#operations-campaign-status","Slika nije dodana: "+(error?.message||"greška"),"error");}finally{if(button)button.disabled=false;}});
function campaignLocalDateTime(date=new Date()){const pad=n=>String(n).padStart(2,"0");return date.getFullYear()+"-"+pad(date.getMonth()+1)+"-"+pad(date.getDate())+"T"+pad(date.getHours())+":"+pad(date.getMinutes());}
function updateCampaignSchedule(){if(!campaignForm)return;const mode=campaignForm.querySelector('[name="send_mode"]:checked')?.value||"now",fields=$("#campaign-datetime-fields"),preview=$("#campaign-schedule-preview"),date=$("#campaign-send-date"),time=$("#campaign-send-time"),scheduled=mode==="scheduled";fields.hidden=!scheduled;if(scheduled){const value=date.value&&time.value?new Date(date.value+"T"+time.value):null;preview.textContent=value&&!Number.isNaN(value.getTime())?"Zakazano za: "+new Intl.DateTimeFormat("bs-BA",{dateStyle:"full",timeStyle:"short"}).format(value):"Odaberi datum i vrijeme slanja."; }else preview.textContent="Poruka će biti dodana u red za slanje odmah."; }
campaignForm?.querySelectorAll('[name="send_mode"]').forEach(input=>input.addEventListener("change",updateCampaignSchedule));
$("#campaign-send-date")?.addEventListener("change",updateCampaignSchedule);$("#campaign-send-time")?.addEventListener("change",updateCampaignSchedule);
const campaignMin=campaignLocalDateTime();if($("#campaign-send-date"))$("#campaign-send-date").min=campaignMin.slice(0,10);if($("#campaign-send-time"))$("#campaign-send-time").min=campaignMin.slice(11);updateCampaignSchedule();
campaignForm?.addEventListener("submit",async e=>{e.preventDefault();if(!authorized)return;syncCampaignEditor();const form=e.currentTarget,f=new FormData(form),b=form.querySelector('[type=submit]'),htmlMessage=String(f.get("html_message")||""),audience=String(f.get("audience")||"all"),subject=String(f.get("subject")||"").trim(),message=String(f.get("message")||"").trim(),mode=String(f.get("send_mode")||"now");if(subject.length<3||message.length<5){status("#operations-campaign-status","Unesi naslov i poruku (najmanje 5 znakova).","error");return;}let scheduledAt=null;if(mode==="scheduled"){const date=String(f.get("send_date")||""),time=String(f.get("send_time")||"");if(!date||!time){status("#operations-campaign-status","Odaberi datum i vrijeme slanja.","error");return;}const localDate=new Date(date+"T"+time);if(Number.isNaN(localDate.getTime())||localDate.getTime()<=Date.now()+30000){status("#operations-campaign-status","Vrijeme slanja mora biti najmanje 30 sekundi u budućnosti.","error");return;}scheduledAt=localDate.toISOString();}const labels={all:"sve učesnike s evidentiranom e-mail adresom",approved:"učesnike s odobrenom prijavom",pending:"učesnike čija je prijava na čekanju"},when=scheduledAt?" za "+new Intl.DateTimeFormat("bs-BA",{dateStyle:"full",timeStyle:"short"}).format(new Date(scheduledAt)):" odmah";if(!confirm("Zakazati slanje"+when+" za "+labels[audience]+"? Poruka će biti stavljena u red za dostavu."))return;b.disabled=true;status("#operations-campaign-status","Sigurno pripremam kampanju…");try{const {data,error}=await raceSupabase.rpc("admin_queue_email_campaign",{p_audience:audience,p_subject:subject,p_message:message,p_html_message:htmlMessage,p_scheduled_at:scheduledAt});if(error)throw error;const count=Number(data||0);if(!count)throw new Error("Nema primalaca s važećom e-mail adresom u odabranoj grupi.");const action=scheduledAt?"Zakazano slanje":"Dodano u red za slanje";status("#operations-campaign-status",action+" za "+count+" primalaca"+(scheduledAt?" · "+new Intl.DateTimeFormat("bs-BA",{dateStyle:"medium",timeStyle:"short"}).format(new Date(scheduledAt)):"")+". Dostava se obrađuje automatski; status prati u Centru e-mailova.","success");await raceSupabase.rpc("admin_write_audit_log",{p_action:scheduledAt?"email_campaign_scheduled":"email_campaign_queued",p_entity_type:"email_campaign",p_entity_id:null,p_summary:scheduledAt?"Organizator zakazao e-mail kampanju":"Organizator pripremio e-mail kampanju",p_metadata:{audience,count,subject,scheduled_at:scheduledAt}});form.reset();if(campaignEditor)campaignEditor.innerHTML="";syncCampaignEditor();updateCampaignSchedule();}catch(err){status("#operations-campaign-status","Kampanja nije pripremljena: "+(err?.message||"nepoznata greška"),"error");}finally{b.disabled=false;}});
async function runChecks(){const host=$("#operations-check-results"),b=$("#operations-run-checks");if(!authorized||!host||!b)return;b.disabled=true;b.dataset.originalLabel=b.textContent;b.textContent="Provjera u toku…";host.replaceChildren();host.setAttribute("role","list");status("#operations-check-status","Pokrećem "+22+" sigurnosne i funkcionalne provjere…");const checks=[["Administratorska sesija",async()=>{const {data,error}=await raceSupabase.auth.getSession();if(error||!data.session)throw error||Error("Nema aktivne sesije.");return"Sesija aktivna";}],["Administratorska prava",async()=>{const {data,error}=await raceSupabase.rpc("is_event_admin");if(error||data!==true)throw error||Error("Pristup odbijen.");return"Pristup potvrđen";}],["MFA nivo sesije",async()=>{const {data,error}=await raceSupabase.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw error;const level=data?.currentLevel||"aal1";if(data?.nextLevel==="aal2"&&level!=="aal2")throw Error("MFA je dostupna, ali ova sesija još nije podignuta na AAL2.");return"Trenutni nivo: "+level.toUpperCase();}],["Administratorske dozvole",async()=>{const {data,error}=await raceSupabase.rpc("admin_get_my_permissions");if(error)throw error;if(!data?.is_super_admin)throw Error("Nedostaju super-admin ovlasti.");return"Dozvole učitane";}],["Sažetak događaja",async()=>{const {error}=await raceSupabase.rpc("admin_dashboard_summary");if(error)throw error;return"RPC odgovara";}],["Centralne postavke",async()=>{const {error}=await raceSupabase.rpc("admin_get_event_control_settings");if(error)throw error;return"Postavke dostupne";}],["Registracije",async()=>{const {error}=await raceSupabase.from("participants").select("id").limit(1);if(error)throw error;return"Tabela dostupna";}],["Aktivnosti i moderacija",async()=>{const {error}=await raceSupabase.from("activity_submissions").select("id,review_status").limit(1);if(error)throw error;return"Tabela dostupna";}],["Centar diploma",async()=>{const {error}=await raceSupabase.rpc("admin_diploma_candidates");if(error)throw error;return"Kandidati dostupni";}],["Sportski klubovi",async()=>{const {error}=await raceSupabase.rpc("admin_club_stats");if(error)throw error;return"Statistika dostupna";}],["Analitika događaja",async()=>{const {error}=await raceSupabase.rpc("admin_advanced_analytics");if(error)throw error;return"Agregati dostupni";}],["Podrška i poruke",async()=>{const {error}=await raceSupabase.from("contact_messages").select("id,status").limit(1);if(error)throw error;return"Inbox dostupan";}],["Javne objave",async()=>{const {error}=await raceSupabase.from("event_public_notices").select("id,is_active").limit(1);if(error)throw error;return"Objave dostupne";}],["Zajednica i izazovi",async()=>{const [c,v]=await Promise.all([raceSupabase.from("event_daily_challenges").select("id").limit(1),raceSupabase.from("event_volunteer_applications").select("id,status").limit(1)]);if(c.error||v.error)throw c.error||v.error;return"Izazovi i volonteri dostupni";}],["Zajednički cilj",async()=>{const {error}=await raceSupabase.from("event_community_goal").select("id,target_km").limit(1);if(error)throw error;return"Cilj dostupan";}],["Obavijesti i e-mail red",async()=>{const [n,e]=await Promise.all([raceSupabase.from("admin_notifications").select("id").limit(1),raceSupabase.from("email_outbox").select("id,status").limit(1)]);if(n.error||e.error)throw n.error||e.error;return"Obavijesti i red dostupni";}],["Administratorske uloge",async()=>{const {error}=await raceSupabase.rpc("admin_list_user_roles");if(error)throw error;return"Uloge dostupne";}],["Žalbe i historija moderacije",async()=>{const [a,h]=await Promise.all([raceSupabase.from("activity_appeals").select("id,status").limit(1),raceSupabase.from("activity_moderation_history").select("id").limit(1)]);if(a.error||h.error)throw a.error||h.error;return"Žalbe i historija dostupne";}],["Sigurnosni događaji",async()=>{const {error}=await raceSupabase.from("admin_security_events").select("id,event_type").limit(1);if(error)throw error;return"Evidencija sigurnosti dostupna";}],["Historija radnji",async()=>{const {error}=await raceSupabase.from("admin_audit_logs").select("id").limit(1);if(error)throw error;return"Evidencija dostupna";}],["Tehnički nadzor",async()=>{const {error}=await raceSupabase.rpc("admin_control_centre_metrics");if(error)throw error;return"Metrike dostupne";}],["Privatni Storage dokaza",async()=>{const {error}=await raceSupabase.storage.from("activity-proofs").list("",{limit:1});if(error)throw error;return"Privatni bucket dostupan";}]];let passed=0,failed=0;try{for(const [label,run] of checks){const row=document.createElement("div");row.className="operations-check-row is-running";row.setAttribute("role","listitem");const mark=element("span","operations-check-mark","…");mark.setAttribute("aria-hidden","true");const body=element("div","operations-check-copy");const name=element("strong","operations-check-name",label);const result=element("span","operations-check-detail","Provjera je u toku…");body.append(name,result);row.append(mark,body);host.append(row);try{result.textContent=await run();row.classList.remove("is-running");row.classList.add("is-ok");mark.textContent="✓";passed++;}catch(err){result.textContent=err?.message||"Provjera nije prošla.";row.classList.remove("is-running");row.classList.add("is-error");mark.textContent="!";failed++;}}status("#operations-check-status",passed+" od "+checks.length+" provjera uspješno · "+failed+" nije prošlo. Ovo nije penetration ili load test.",failed===0?"success":"error");}finally{b.disabled=false;b.textContent=b.dataset.originalLabel||"Pokreni sve provjere";}}
$("#operations-run-checks")?.addEventListener("click",runChecks);
async function loadReminders(){
 const host=$("#operations-reminders");if(!host||!authorized)return;
 const [p,a,m]=await Promise.all([
  raceSupabase.from("participants").select("id",{count:"exact",head:true}).eq("registration_status","pending"),
  raceSupabase.from("activity_submissions").select("id",{count:"exact",head:true}).eq("review_status","pending"),
  raceSupabase.from("contact_messages").select("id",{count:"exact",head:true})
 ]);
 const failure=[p,a,m].find(x=>x.error);if(failure)throw failure.error;
 const items=[
  {label:"Registracije na čekanju",count:p.count||0,href:"#admin-participants",hint:"Potrebna administrativna odluka"},
  {label:"Aktivnosti za pregled",count:a.count||0,href:"#admin-activities",hint:"Čeka se verifikacija aktivnosti"},
  {label:"Poruke u evidenciji",count:m.count||0,href:"#admin-messages",hint:"Ukupan broj poruka u inboxu"}
 ];
 host.replaceChildren();
 for(const item of items){
  const link=document.createElement("a");link.className="operations-reminder"+(item.count>0?" has-pending":" is-clear");link.href=item.href;
  link.append(element("span","operations-reminder-top",item.count>0?"ZA OBRADU":"BEZ STAVKI"),element("strong","",String(item.count)),element("span","operations-reminder-label",item.label),element("small","",item.hint));host.append(link);
 }
 const total=(p.count||0)+(a.count||0),summary=$("#operations-reminders-summary");
 if(summary){summary.replaceChildren(element("strong","",String(total)),element("span","",total===1?"stavka čeka obradu":"stavki čeka obradu"));}
 const updated=$("#operations-reminders-updated");if(updated)updated.textContent="Osvježeno "+new Intl.DateTimeFormat("bs-BA",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Sarajevo"}).format(new Date());
}
async function initialize(){try{authorized=await requireSuperAdmin();const section=$("#admin-operations-centre");if(!authorized){if(section)section.hidden=true;return;}if(section)section.hidden=false;await Promise.all([loadSettings(),loadReminders()]);}catch(err){status("#event-controls-status","Centar nije dostupan: "+err.message,"error");}}
raceSupabase.auth.getSession().then(({data})=>{if(data?.session)initialize();});raceSupabase.auth.onAuthStateChange((event,session)=>{if(session&&(event==="SIGNED_IN"))setTimeout(initialize,0);if(event==="SIGNED_OUT"){authorized=false;const section=$("#admin-operations-centre");if(section)section.hidden=true;}});


const singleEmailForm=$("#operations-single-email-form");

const singleRecipientInput=$("#operations-recipient-email");
const singleRecipientList=$("#operations-recipient-suggestions");
const singleRecipientHint=$("#operations-recipient-hint");
const singleRecipientName=singleEmailForm?.querySelector('[name="recipient_name"]');
let singleRecipientMatches=new Map();
let singleRecipientSearchTimer=null;
let singleRecipientSearchSequence=0;
singleRecipientInput?.addEventListener("input",()=>{
 const term=singleRecipientInput.value.trim();
 clearTimeout(singleRecipientSearchTimer);
 singleRecipientMatches.clear();
 if(singleRecipientList)singleRecipientList.replaceChildren();
 if(term.length<2){
  if(singleRecipientHint)singleRecipientHint.textContent="Upiši najmanje dva slova za pronalazak registrovanog učesnika ili unesi adresu ručno.";
  return;
 }
 singleRecipientSearchTimer=setTimeout(()=>searchSingleEmailRecipients(term),280);
});
async function searchSingleEmailRecipients(term){
 const sequence=++singleRecipientSearchSequence;
 if(singleRecipientHint)singleRecipientHint.textContent="Tražim učesnike…";
 try{
  const pattern=term.replace(/[%_]/g,"")+"%";
  const [byName,byEmail]=await Promise.all([
   raceSupabase.from("participants").select("id,full_name,email").ilike("full_name",pattern).not("email","is",null).limit(8),
   raceSupabase.from("participants").select("id,full_name,email").ilike("email",pattern).not("email","is",null).limit(8)
  ]);
  if(byName.error)throw byName.error;
  if(byEmail.error)throw byEmail.error;
  if(sequence!==singleRecipientSearchSequence)return;
  const seen=new Set(),matches=[...(byName.data||[]),...(byEmail.data||[])].filter(person=>{
   const email=String(person.email||"").trim().toLowerCase();
   if(!email||seen.has(email))return false;
   seen.add(email);return true;
  }).slice(0,12);
  singleRecipientMatches=new Map(matches.map(person=>[String(person.email).trim().toLowerCase(),person]));
  if(singleRecipientList){
   singleRecipientList.replaceChildren();
   for(const person of matches){
    const option=new Option();
    option.value=String(person.email).trim().toLowerCase();
    option.label=(person.full_name||"Učesnik")+" · "+option.value;
    singleRecipientList.append(option);
   }
  }
  if(singleRecipientHint)singleRecipientHint.textContent=matches.length
   ? "Pronađeno "+matches.length+" učesnika. Izaberi e-mail iz prijedloga ili nastavi unos ručno."
   : "Nema podudaranja među učesnicima. E-mail možeš unijeti ručno.";
 }catch(error){
  if(sequence!==singleRecipientSearchSequence)return;
  if(singleRecipientHint)singleRecipientHint.textContent="Pretraga nije uspjela: "+(error?.message||"greška")+". E-mail možeš unijeti ručno.";
 }
}
singleRecipientInput?.addEventListener("change",()=>{
 const email=singleRecipientInput.value.trim().toLowerCase();
 const person=singleRecipientMatches.get(email);
 if(!person)return;
 if(singleRecipientName)singleRecipientName.value=person.full_name||"";
 if(singleRecipientHint)singleRecipientHint.textContent="Odabran učesnik: "+(person.full_name||"Učesnik")+". Provjeri adresu prije slanja.";
});

singleEmailForm?.addEventListener("submit",async event=>{
 event.preventDefault();
 if(!authorized)return;
 const form=event.currentTarget,values=new FormData(form),button=form.querySelector('[type="submit"]');
 const recipient=String(values.get("recipient_email")||"").trim().toLowerCase();
 const name=String(values.get("recipient_name")||"").trim();
 const subject=String(values.get("subject")||"").trim();
 const message=String(values.get("message")||"").trim();
 if(!recipient||subject.length<3||message.length<5){
  status("#operations-single-email-status","Provjeri e-mail adresu, naslov i poruku (najmanje 5 znakova).","error");
  return;
 }
 if(!confirm("Dodati individualni e-mail u red za slanje na adresu "+recipient+"?"))return;
 button.disabled=true;
 status("#operations-single-email-status","Pripremam individualnu poruku…");
 try{
  const {data,error}=await raceSupabase.rpc("admin_queue_single_email",{
   p_recipient_email:recipient,
   p_recipient_name:name||null,
   p_subject:subject,
   p_message:message
  });
  if(error)throw error;
  if(!data)throw new Error("Poruka nije dodana u red za dostavu.");
  await raceSupabase.rpc("admin_write_audit_log",{
   p_action:"individual_email_queued",
   p_entity_type:"email_outbox",
   p_entity_id:String(data),
   p_summary:"Organizator pripremio individualni e-mail",
   p_metadata:{recipient_email:recipient,subject}
  });
  status("#operations-single-email-status","Poruka je stavljena u red za slanje primaocu i kopiju na administratorsku adresu. Evidencija je dodana u Centar obavijesti.","success");
  document.querySelector("#notifications-refresh")?.click();
  document.querySelector("#email-outbox-refresh")?.click();
  form.reset();
 }catch(error){
  status("#operations-single-email-status","Poruka nije pripremljena: "+(error?.message||"nepoznata greška"),"error");
 }finally{
  button.disabled=false;
 }
});
