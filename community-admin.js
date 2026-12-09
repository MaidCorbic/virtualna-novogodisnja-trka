import { raceSupabase } from "./supabase-client.js";

const $ = (selector) => document.querySelector(selector);
const panel = $("#admin-community-program");
const challengeForm = $("#admin-daily-challenge-form");
const challengeBody = $("#admin-daily-challenges-body");
const volunteerBody = $("#admin-volunteer-applications-body");
let authorized = false;
const categoryLabels = { movement:"Kretanje", consistency:"Kontinuitet", community:"Zajednica", wellbeing:"Dobrobit", optional:"Dodatni izazov" };
const statusLabels = { pending:"Na čekanju", contacted:"Kontaktiran", accepted:"Prihvaćen", declined:"Odbijen" };
const escText = (node, value) => { node.textContent = value == null ? "—" : String(value); return node; };
const el = (tag, cls, value) => { const node=document.createElement(tag); if(cls)node.className=cls; if(value!==undefined)node.textContent=String(value); return node; };
const dateText = (value) => value ? new Intl.DateTimeFormat("bs-BA",{day:"2-digit",month:"2-digit",year:"numeric"}).format(new Date(value+"T12:00:00")) : "—";
async function audit(action, entityType, entityId, summary, metadata={}) {
  try { await raceSupabase.rpc("admin_write_audit_log", { p_action:action, p_entity_type:entityType, p_entity_id:entityId ? String(entityId) : null, p_summary:summary, p_metadata:metadata }); }
  catch (error) { console.warn("Audit zapis nije potvrđen.", error); }
}
function setStatus(selector, message, kind="") { const node=$(selector); if(node){node.textContent=message;node.className="status-message"+(kind?" "+kind:"");} }

async function checkAccess() {
  if (!panel) return false;
  const { data: userData } = await raceSupabase.auth.getUser();
  if (!userData?.user) { authorized=false; panel.hidden=true; return false; }
  const { data, error } = await raceSupabase.rpc("has_event_admin_permission", { p_permission:"activities.review" });
  authorized = !error && data === true;
  panel.hidden = !authorized;
  if (authorized) await Promise.all([loadChallenges(), loadVolunteers()]);
  return authorized;
}
async function loadChallenges() {
  if (!authorized || !challengeBody) return;
  const { data, error } = await raceSupabase.from("event_daily_challenges")
    .select("id,title,description,challenge_date,category,is_published")
    .order("challenge_date",{ascending:false}).limit(100);
  challengeBody.replaceChildren();
  if(error){challengeBody.append(el("tr","",""));const td=el("td","empty-cell","Izazovi nisu dostupni: "+error.message);td.colSpan=4;challengeBody.firstChild.append(td);return;}
  if(!data?.length){const tr=el("tr");const td=el("td","empty-cell","Još nema unesenih izazova.");td.colSpan=4;tr.append(td);challengeBody.append(tr);return;}
  for(const item of data){
    const tr=el("tr");
    tr.append(el("td","",dateText(item.challenge_date)));
    const title=el("strong","",item.title); const desc=el("small","",item.description);
    const copy=el("div","community-admin-challenge-copy");copy.append(title,desc);tr.append(el("td",""));tr.cells[1].append(copy);
    tr.append(el("td","",item.is_published?"Objavljen":"Skica"));
    const actions=el("td","row-actions");
    const edit=el("button","button button-quiet","Uredi");edit.type="button";edit.addEventListener("click",()=>{
      challengeForm.elements.namedItem("id").value=item.id;
      challengeForm.elements.namedItem("title").value=item.title;
      challengeForm.elements.namedItem("description").value=item.description;
      challengeForm.elements.namedItem("challenge_date").value=item.challenge_date;
      challengeForm.elements.namedItem("category").value=item.category;
      challengeForm.elements.namedItem("is_published").checked=item.is_published;
      $("#admin-challenge-save").textContent="Sačuvaj izmjene";
      challengeForm.scrollIntoView({behavior:"smooth",block:"center"});
    });
    const remove=el("button","button button-danger","Obriši");remove.type="button";remove.addEventListener("click",async()=>{
      if(!confirm("Obrisati ovaj dnevni izazov?"))return;
      remove.disabled=true;const {error:deleteError}=await raceSupabase.from("event_daily_challenges").delete().eq("id",item.id);
      if(deleteError){setStatus("#admin-challenge-message","Izazov nije obrisan: "+deleteError.message,"error");remove.disabled=false;return;}
      await audit("daily_challenge_deleted","daily_challenge",item.id,"Obrisan dnevni izazov",{title:item.title});await loadChallenges();setStatus("#admin-challenge-message","Izazov je obrisan.","success");
    });
    actions.append(edit,remove);tr.append(actions);challengeBody.append(tr);
  }
}
function resetChallengeForm(){challengeForm?.reset();if(challengeForm)challengeForm.elements.namedItem("id").value="";const save=$("#admin-challenge-save");if(save)save.textContent="Sačuvaj izazov";}
challengeForm?.addEventListener("submit",async(event)=>{
  event.preventDefault();if(!authorized||!challengeForm.reportValidity())return;
  const values=new FormData(challengeForm),id=String(values.get("id")||"");
  const payload={title:String(values.get("title")||"").trim(),description:String(values.get("description")||"").trim(),challenge_date:String(values.get("challenge_date")||""),category:String(values.get("category")||"optional"),is_published:values.get("is_published")==="on"};
  const button=$("#admin-challenge-save");button.disabled=true;
  try{
    const query=id?raceSupabase.from("event_daily_challenges").update(payload).eq("id",id):raceSupabase.from("event_daily_challenges").insert({...payload,created_by:(await raceSupabase.auth.getUser()).data.user.id});
    const {data:saved,error}=await query.select("id").single();if(error)throw error;
    await audit(id?"daily_challenge_updated":"daily_challenge_created","daily_challenge",saved?.id,"Sačuvan dnevni izazov",{title:payload.title,is_published:payload.is_published,challenge_date:payload.challenge_date});
    resetChallengeForm();setStatus("#admin-challenge-message","Dnevni izazov je sačuvan.","success");await loadChallenges();
  }catch(error){setStatus("#admin-challenge-message","Izazov nije sačuvan: "+error.message,"error");}
  finally{button.disabled=false;}
});
$("#admin-challenge-reset")?.addEventListener("click",resetChallengeForm);

async function loadVolunteers(){
  if(!authorized||!volunteerBody)return;
  const {data,error}=await raceSupabase.from("event_volunteer_applications")
    .select("id,full_name,email,city,role_interest,experience,availability,status,admin_note,created_at")
    .order("created_at",{ascending:false}).limit(200);
  volunteerBody.replaceChildren();
  if(error){const tr=el("tr");const td=el("td","empty-cell","Prijave nisu dostupne: "+error.message);td.colSpan=5;tr.append(td);volunteerBody.append(tr);return;}
  if(!data?.length){const tr=el("tr");const td=el("td","empty-cell","Još nema prijava za volonterski program.");td.colSpan=5;tr.append(td);volunteerBody.append(tr);return;}
  for(const item of data){
    const tr=el("tr"),person=el("div","community-admin-person");
    const emailLink=el("a","",item.email);emailLink.href="mailto:"+item.email;person.append(el("strong","",item.full_name),emailLink,el("small","",item.city+" · "+dateText(item.created_at.slice(0,10))));
    const interest={volunteer:"Volonter",ambassador:"Ambasador",both:"Oboje"}[item.role_interest]||item.role_interest;
    tr.append(el("td",""));tr.cells[0].append(person);tr.append(el("td","",interest));
    const notes=el("div","community-admin-notes");notes.append(el("p","",item.availability||"Dostupnost nije navedena"),el("small","",item.experience||"Bez prethodno navedenog iskustva"));tr.append(el("td",""));tr.cells[2].append(notes);
    const statusCell=el("td"),select=el("select","community-admin-status");
    for(const [value,label] of Object.entries(statusLabels)){const option=el("option","",label);option.value=value;select.append(option);}select.value=item.status;
    const note=el("textarea","community-admin-note");note.maxLength=1000;note.rows=2;note.placeholder="Upiši internu napomenu ili ostavi prazno…";note.setAttribute("aria-label","Interna napomena za "+item.full_name);note.value=item.admin_note||"";
    select.setAttribute("aria-label","Status prijave za "+item.full_name);const noteClear=el("button","button button-quiet community-admin-note-clear","Obriši napomenu");noteClear.type="button";noteClear.addEventListener("click",()=>{note.value="";note.focus();});statusCell.append(select,note,noteClear);tr.append(statusCell);
    const save=el("button","button button-primary","Sačuvaj");save.type="button";save.addEventListener("click",async()=>{
      if(!authorized||save.disabled)return;
      save.disabled=true;setStatus("#admin-volunteer-message","Čuvam promjene prijave…");
      try{
        const {data:userData,error:userError}=await raceSupabase.auth.getUser();if(userError)throw userError;
        if(!userData?.user)throw new Error("Administratorska sesija je istekla.");
        const nextStatus=select.value,nextNote=note.value.trim()||null;
        const {error:updateError}=await raceSupabase.from("event_volunteer_applications").update({
          status:nextStatus,admin_note:nextNote,reviewed_by:userData.user.id,reviewed_at:new Date().toISOString()
        }).eq("id",item.id);
        if(updateError)throw updateError;
        item.status=nextStatus;item.admin_note=nextNote;
        await audit("volunteer_application_updated","volunteer_application",item.id,"Ažuriran status prijave volontera",{status:nextStatus});
        setStatus("#admin-volunteer-message","Status i interna napomena su sačuvani.","success");
      }catch(error){setStatus("#admin-volunteer-message","Izmjena nije sačuvana: "+(error?.message||"Provjeri vezu i ovlasti."),"error");}
      finally{save.disabled=false;}
    });
    tr.append(el("td"));tr.cells[4].append(save);volunteerBody.append(tr);
  }
}
let authListener;
if(panel){
  checkAccess().catch(()=>{panel.hidden=true;});
  const subscription=raceSupabase.auth.onAuthStateChange((_event)=>{setTimeout(()=>checkAccess().catch(()=>{panel.hidden=true;}),0);});
  authListener=subscription?.data?.subscription;
  $("#admin-volunteer-message")?.addEventListener("click",()=>{});
}
window.addEventListener("beforeunload",()=>authListener?.unsubscribe());
