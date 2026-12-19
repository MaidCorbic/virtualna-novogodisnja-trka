import { raceSupabase } from "./supabase-client.js";
const host=document.querySelector("#public-event-notice");
const list=document.querySelector("#public-event-notice-list");
const typeLabels={info:"OBAVIJEST ORGANIZATORA",success:"DOBRE VIJESTI",warning:"VAŽNA NAPOMENA",urgent:"HITNA OBAVIJEST"};
function noticeCard(notice){
 const article=document.createElement("article");
 article.className="public-event-notice";
 article.dataset.noticeType=notice.notice_type||"info";
 const inner=document.createElement("div");inner.className="public-event-notice-inner";
 const label=document.createElement("span");label.className="public-event-notice-label";label.textContent=typeLabels[notice.notice_type]||typeLabels.info;
 const copy=document.createElement("div");copy.className="public-event-notice-copy";
 const title=document.createElement("strong");title.textContent=notice.title;
 const message=document.createElement("p");message.textContent=notice.message;
 copy.append(title,message);inner.append(label,copy);article.append(inner);
 return article;
}
async function loadPublicNotices(){
 if(!host||!list)return;
 try{
  const now=new Date().toISOString();
  const {data,error}=await raceSupabase.from("event_public_notices")
   .select("title,message,notice_type,starts_at,ends_at,created_at")
   .eq("is_active",true).lte("starts_at",now)
   .or("ends_at.is.null,ends_at.gt."+now)
   .order("created_at",{ascending:true}).limit(8);
  if(error)throw error;
  const notices=data||[];
  list.replaceChildren(...notices.map(noticeCard));
  host.hidden=notices.length===0;
 }catch(error){
  console.warn("Javne obavijesti trenutno nisu dostupne.",error);
  list.replaceChildren();host.hidden=true;
 }
}
loadPublicNotices();
window.setInterval(loadPublicNotices,300000);
