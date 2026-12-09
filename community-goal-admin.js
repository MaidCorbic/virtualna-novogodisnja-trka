import { raceSupabase } from "./supabase-client.js";

const panel=document.querySelector("#admin-community-goal");
const form=document.querySelector("#community-goal-admin-form");
const status=document.querySelector("#community-goal-admin-status");
const targetInput=document.querySelector("#community-goal-target");
const headlineInput=document.querySelector("#community-goal-headline");
const save=document.querySelector("#community-goal-save");

function message(value,kind=""){if(status){status.textContent=value;status.className="status-message"+(kind?" "+kind:"");}}
async function initialize(){
  if(!panel||!form)return;
  const {data:userData}=await raceSupabase.auth.getUser();
  if(!userData?.user){panel.hidden=true;return;}
  const {data:allowed,error:permissionError}=await raceSupabase.rpc("has_event_admin_permission",{p_permission:"activities.review"});
  if(permissionError||allowed!==true){panel.hidden=true;return;}
  panel.hidden=false;
  const {data,error}=await raceSupabase.from("event_community_goal").select("target_km,headline").eq("id",1).single();
  if(error){message("Postavke cilja nisu dostupne. Provjeri da li je nova migracija primijenjena.","error");return;}
  targetInput.value=String(data.target_km);
  headlineInput.value=data.headline;
}
form?.addEventListener("submit",async(event)=>{
  event.preventDefault();
  if(!form.reportValidity())return;
  const target=Number(targetInput.value);
  const headline=headlineInput.value.trim();
  if(!Number.isFinite(target)||target<1||target>10000000){message("Cilj mora biti između 1 i 10.000.000 km.","error");return;}
  save.disabled=true;message("Čuvamo postavke cilja…");
  try{
    const {data:userData}=await raceSupabase.auth.getUser();
    const {error}=await raceSupabase.from("event_community_goal").update({
      target_km:target,headline,updated_at:new Date().toISOString(),updated_by:userData?.user?.id||null
    }).eq("id",1);
    if(error)throw error;
    const {error:auditError}=await raceSupabase.rpc("admin_write_audit_log",{p_action:"community_goal_updated",p_entity_type:"community_goal",p_entity_id:"1",p_summary:"Ažuriran zajednički kilometarski cilj",p_metadata:{target_km:target,headline}});
    if(auditError)message("Cilj je sačuvan, ali historija radnji nije ažurirana: "+auditError.message,"error");
    else message("Zajednički kilometarski cilj je ažuriran i evidentiran.","success");
  }catch(error){message(error?.message||"Cilj nije moguće sačuvati.","error");}
  finally{save.disabled=false;}
});
const client=raceSupabase.auth.onAuthStateChange(()=>{initialize().catch(()=>{panel.hidden=true;});});
initialize().catch(()=>{if(panel)panel.hidden=true;});
window.addEventListener("beforeunload",()=>client?.data?.subscription?.unsubscribe());
