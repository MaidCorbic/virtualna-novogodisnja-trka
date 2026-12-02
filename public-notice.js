import { raceSupabase } from "./supabase-client.js";
const host=document.querySelector("#public-event-notice");
const titleNode=document.querySelector("#public-event-notice-title");
const textNode=document.querySelector("#public-event-notice-text");\nconst navNoticeLink=document.querySelector("#nav-notice-link");
const typeLabels={info:"OBAVIJEST ORGANIZATORA",success:"DOBRE VIJESTI",warning:"VAŽNA NAPOMENA",urgent:"HITNA OBAVIJEST"};
async function loadPublicNotice(){
 if(!host||!titleNode||!textNode)return;
 try{
  const now=new Date().toISOString();
  const {data,error}=await raceSupabase.from("event_public_notices")
   .select("title,message,notice_type,starts_at,ends_at")
   .eq("is_active",true).lte("starts_at",now)
   .or("ends_at.is.null,ends_at.gt."+now)
   .order("created_at",{ascending:false}).limit(1);
  if(error)throw error;
  const notice=data?.[0];if(!notice){host.hidden=true;if(navNoticeLink)navNoticeLink.hidden=true;return;}
  titleNode.textContent=notice.title;textNode.textContent=notice.message;
  host.dataset.noticeType=notice.notice_type||"info";
  const label=host.querySelector(".public-event-notice-label");if(label)label.textContent=typeLabels[notice.notice_type]||typeLabels.info;
  host.hidden=false;if(navNoticeLink)navNoticeLink.hidden=false;
 }catch(error){console.warn("Javna obavijest trenutno nije dostupna.",error);host.hidden=true;if(navNoticeLink)navNoticeLink.hidden=true;}
}
loadPublicNotice();
window.setInterval(loadPublicNotice,300000);
