import { raceSupabase } from "./supabase-client.js";
const form=document.querySelector("#medal-form");
const statusNode=document.querySelector("#medal-status");
const result=document.querySelector("#medal-result");
const button=document.querySelector("#verify-button");
let medalData=null;
const escapeXml=(value)=>String(value).replace(/[<>&'"]/g,(char)=>({"<":"&lt;",">":"&gt;","&":"&amp;","'":"&apos;",'"':"&quot;"}[char]));
function buildSvg(){
 const name=escapeXml(medalData.name),code=escapeXml(medalData.code),km=escapeXml(new Intl.NumberFormat("bs-BA",{minimumFractionDigits:2,maximumFractionDigits:2}).format(medalData.km));
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><defs><radialGradient id="bg"><stop stop-color="#244b72"/><stop offset="1" stop-color="#0b1930"/></radialGradient><linearGradient id="gold"><stop stop-color="#fff0bd"/><stop offset="1" stop-color="#b88d4e"/></linearGradient></defs><rect width="1200" height="900" rx="48" fill="url(#bg)"/><rect x="24" y="24" width="1152" height="852" rx="36" fill="none" stroke="url(#gold)" stroke-width="12"/><text x="600" y="130" fill="#e8c477" font-family="Arial" font-size="28" font-weight="bold" letter-spacing="8" text-anchor="middle">TUZLA · 2026 / 2027</text><text x="600" y="270" fill="#e8c477" font-size="100" text-anchor="middle">✦</text><text x="600" y="365" fill="#c9d6e5" font-family="Arial" font-size="24" letter-spacing="8" text-anchor="middle">VIRTUALNA NOVOGODIŠNJA TRKA</text><text x="600" y="490" fill="#f4dfad" font-family="Arial" font-size="100" font-weight="bold" letter-spacing="12" text-anchor="middle">FINISHER</text><text x="600" y="575" fill="#fff" font-family="Arial" font-size="42" font-weight="bold" text-anchor="middle">${name}</text><text x="600" y="690" fill="#fff" font-family="Arial" font-size="64" font-weight="bold" text-anchor="middle">${km} KM</text><text x="600" y="740" fill="#c9d6e5" font-family="Arial" font-size="20" letter-spacing="5" text-anchor="middle">ODOBRENI KILOMETRI</text><text x="600" y="815" fill="#e8c477" font-family="Arial" font-size="22" letter-spacing="6" text-anchor="middle">IZ TUZLE · ZA CIJELI SVIJET · ${code}</text></svg>`;
}
form.addEventListener("submit",async(event)=>{
 event.preventDefault();result.hidden=true;statusNode.textContent="Provjera podataka…";button.disabled=true;
 const data=new FormData(form);const code=String(data.get("code")||"").trim().toUpperCase();const token=String(data.get("token")||"").trim();const name=String(data.get("display_name")||"").trim();
 try{
  const {data:record,error}=await raceSupabase.rpc("get_participant_status",{p_participant_code:code,p_access_token:token});
  if(error)throw error;
  if(!record||record.registration_status!=="approved")throw new Error("Prijava još nije odobrena ili podaci nisu ispravni.");
  const km=Number(record.approved_kilometres||0);
  if(km<4)throw new Error("Za digitalnu medalju potrebno je najmanje 4 km odobrenih aktivnosti. Trenutno je evidentirano "+km.toFixed(2)+" km.");
  medalData={name,code,km};document.querySelector("#medal-name").textContent=name;document.querySelector("#medal-distance").textContent=new Intl.NumberFormat("bs-BA",{minimumFractionDigits:2,maximumFractionDigits:2}).format(km);document.querySelector("#medal-code").textContent=code;result.hidden=false;statusNode.textContent="Rezultat je potvrđen. Medalja je spremna.";
 }catch(error){statusNode.textContent=error?.message||"Provjera trenutno nije uspjela.";}
 finally{button.disabled=false;}
});
document.querySelector("#download-medal").addEventListener("click",()=>{
 if(!medalData)return;const blob=new Blob([buildSvg()],{type:"image/svg+xml;charset=utf-8"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="digitalna-medalja-"+medalData.code+".svg";link.click();URL.revokeObjectURL(url);
});
document.querySelector("#share-medal").addEventListener("click",async()=>{
 if(!medalData)return;const blob=new Blob([buildSvg()],{type:"image/svg+xml"});const file=new File([blob],"digitalna-medalja-"+medalData.code+".svg",{type:"image/svg+xml"});
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:"Moja digitalna medalja",text:"Završio/la sam virtualnu novogodišnju trku u Tuzli!"});}else if(navigator.share){await navigator.share({title:"Virtualna novogodišnja trka u Tuzli",text:"Provjeri svoju digitalnu medalju: "+location.href,url:location.href});}else{await navigator.clipboard.writeText(location.href);statusNode.textContent="Link stranice je kopiran. SVG medalju preuzmi zasebno.";}}catch(error){if(error?.name!=="AbortError")statusNode.textContent="Dijeljenje nije uspjelo. Preuzmi SVG medalju i podijeli je ručno.";}
});
