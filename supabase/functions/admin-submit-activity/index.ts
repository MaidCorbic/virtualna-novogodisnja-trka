import { createClient } from "npm:@supabase/supabase-js@2";
const allowedOrigin="https://maidcorbic.github.io";
const allowedOrigins=new Set([allowedOrigin,"https://virtualna-novogodisnja-trka.vercel.app"]);
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const json=(status:number,payload:Record<string,unknown>)=>new Response(JSON.stringify(payload),{status,headers:{...corsHeaders,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const types=["running","walking","hiking","cycling","swimming","ferata","other"];
function validDate(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+"T00:00:00.000Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;}
function sarajevoDate(value:string|Date){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(value));const get=(k:string)=>p.find(x=>x.type===k)?.value||"";return get("year")+"-"+get("month")+"-"+get("day");}
Deno.serve(async req=>{
 const origin=req.headers.get("origin");
 if(req.method==="OPTIONS"){if(!allowedOrigins.has(origin||""))return new Response("Forbidden",{status:403});return new Response("ok",{headers:corsHeaders});}
 if(!allowedOrigins.has(origin||""))return json(403,{error:"Nedozvoljen izvor zahtjeva."});
 if(req.method!=="POST")return json(405,{error:"Metoda nije dozvoljena."});
 const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),anon=Deno.env.get("SUPABASE_ANON_KEY");
 if(!url||!service||!anon)return json(500,{error:"Serverska konfiguracija nije potpuna."});
 const jwt=(req.headers.get("authorization")||"").match(/^Bearer\s+(.+)$/i)?.[1]||"";
 if(!jwt)return json(401,{error:"Potrebna je aktivna administratorska sesija."});
 try{
  const body=await req.json(),participantId=String(body?.participant_id||""),type=String(body?.activity_type||"");
  const distance=Number(body?.distance_km),date=String(body?.activity_date||""),note=String(body?.participant_note||"").trim();
  const durationRaw=String(body?.duration||"").trim();
  const requestId=String(body?.submission_request_id||"");
  let durationSeconds:number|null=null;
  if(["running","walking"].includes(type)&&!durationRaw)return json(400,{error:"Za trčanje i hodanje potrebno je unijeti ukupno trajanje aktivnosti za izračun tempa."});
  if(durationRaw){
   const match=durationRaw.match(/^(?:(\d{1,3}):)?([0-5]?\d):([0-5]\d)$/);
   if(!match)return json(400,{error:"Trajanje unesi u formatu MM:SS ili HH:MM:SS."});
   durationSeconds=(Number(match[1]||0)*3600)+(Number(match[2])*60)+Number(match[3]);
   if(durationSeconds<1||durationSeconds>864000)return json(400,{error:"Trajanje mora biti između 1 sekunde i 240 sati."});
  }
  if(!/^[0-9a-f-]{36}$/i.test(participantId))return json(400,{error:"Odabran je neispravan trkač."});
  if(!types.includes(type))return json(400,{error:"Odabrana vrsta aktivnosti nije podržana."});
  if(!Number.isFinite(distance)||distance<.01||distance>1000)return json(400,{error:"Udaljenost mora biti između 0,01 i 1.000 km."});
  if(["running","walking"].includes(type)&&durationSeconds!==null){
   const paceSecondsPerKm=durationSeconds/distance;
   if(paceSecondsPerKm<120||paceSecondsPerKm>1800)return json(400,{error:"Trajanje nije realno za unesenu udaljenost. Tempo mora biti između 2:00 i 30:00 min/km."});
  }
  if(!validDate(date))return json(400,{error:"Datum aktivnosti nije ispravan."});
  if(note.length>500)return json(400,{error:"Napomena može imati najviše 500 znakova."});
  if(!/^[0-9a-f-]{36}$/i.test(requestId))return json(400,{error:"Identifikator zahtjeva nije ispravan. Pokušaj ponovo."});
  const caller=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+jwt}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:user,error:userError}=await caller.auth.getUser(jwt);
  if(userError||!user?.user)return json(401,{error:"Administratorska sesija nije važeća."});
  const {data:permissions,error:permissionError}=await caller.rpc("admin_get_my_permissions");
  if(permissionError){console.error("Admin permission check failed:",permissionError.message);return json(503,{error:"Provjera administratorskih ovlasti trenutno nije dostupna."});}
  if(permissions?.["activities.submit_manual"]!==true)return json(403,{error:"Nemaš dozvolu za ručni unos aktivnosti."});
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:p,error:pError}=await db.from("participants").select("id,participant_code,registration_status,created_at").eq("id",participantId).maybeSingle();
  if(pError){console.error("Participant lookup failed:",pError.message);return json(503,{error:"Provjera trkača trenutno nije dostupna."});}
  if(!p)return json(404,{error:"Trkač nije pronađen."});
  if(p.registration_status!=="approved")return json(409,{error:"Aktivnost se može unijeti samo odobrenom trkaču."});
  const {data:settings,error:settingsError}=await db.from("event_control_settings").select("event_start_date,event_end_date,registration_start_date,registration_end_date").eq("id",true).maybeSingle();
  if(settingsError||!settings)return json(503,{error:"Postavke događaja trenutno nisu dostupne."});
  const es=String(settings.event_start_date||""),ee=String(settings.event_end_date||""),rs=String(settings.registration_start_date||""),re=String(settings.registration_end_date||"");
  if(![es,ee,rs,re].every(validDate)||es>ee||rs>re)return json(503,{error:"Postavke datuma događaja nisu ispravne."});
  const registered=sarajevoDate(p.created_at);
  if(registered<rs||registered>re)return json(403,{error:"Datum registracije trkača nije u dozvoljenom periodu događaja."});
  const end=new Date(es+"T00:00:00.000Z");end.setUTCDate(end.getUTCDate()+19);
  const mainEnd=end.toISOString().slice(0,10)<ee?end.toISOString().slice(0,10):ee;
  const ext=new Date(mainEnd+"T00:00:00.000Z");ext.setUTCDate(ext.getUTCDate()+1);
  const activityStart=registered<=mainEnd?es:ext.toISOString().slice(0,10),activityEnd=registered<=mainEnd?mainEnd:ee;
  if(date<activityStart||date>activityEnd)return json(400,{error:"Za ovog trkača priznaju se aktivnosti od "+activityStart+" do "+activityEnd+"."});
  if(date>sarajevoDate(new Date()))return json(400,{error:"Datum aktivnosti ne može biti u budućnosti."});
  const {data:existingRequest,error:existingError}=await db.from("activity_submission_requests")
   .select("participant_id,submission_id,created_at").eq("request_id",requestId).maybeSingle();
  if(existingError)return json(503,{error:"Provjera prethodnog slanja nije dostupna. Pokušaj ponovo."});
  if(existingRequest){
   if(existingRequest.participant_id!==p.id)return json(409,{error:"Identifikator je već iskorišten za drugog trkača."});
   if(existingRequest.submission_id)return json(200,{success:true,duplicate:true,submission_id:existingRequest.submission_id,review_status:"pending",participant_code:p.participant_code,message:"Ovaj unos je već zaprimljen i čeka pregled organizatora."});
   const staleBefore=Date.now()-10*60*1000;
   if(new Date(existingRequest.created_at).getTime()>=staleBefore)return json(409,{error:"Ovaj unos se već obrađuje. Sačekaj i osvježi karton trkača."});
   await db.from("activity_submission_requests").delete().eq("request_id",requestId).is("submission_id",null);
  }
  const {error:reservationError}=await db.from("activity_submission_requests").insert({request_id:requestId,participant_id:p.id});
  if(reservationError){
   if(reservationError.code==="23505")return json(409,{error:"Ovaj unos se već obrađuje. Osvježi karton trkača."});
   console.error("Manual activity reservation failed:",reservationError.message);
   return json(503,{error:"Unos trenutno nije moguće sigurno evidentirati."});
  }
  const {data:row,error:insertError}=await db.from("activity_submissions").insert({
   submission_request_id:requestId,participant_id:p.id,activity_type:type,distance_km:distance,duration_seconds:durationSeconds,
   activity_date:date,participant_note:note||null,submission_method:"manual",review_status:"pending",
   reviewed_by:null,reviewed_at:null,review_note:"Ručni unos administratora — obavezna provjera organizatora."
  }).select("id,review_status").single();
  if(insertError||!row?.id){
   await db.from("activity_submission_requests").delete().eq("request_id",requestId);
   console.error("Manual activity insert failed:",insertError?.message||"no row");
   if(insertError?.code==="23505")return json(409,{error:"Ovaj unos je duplikat postojeće aktivnosti."});
   return json(500,{error:"Aktivnost nije sačuvana. Pokušaj ponovo."});
  }
  const {error:linkError}=await db.from("activity_submission_requests").update({submission_id:row.id}).eq("request_id",requestId).eq("participant_id",p.id);
  if(linkError)console.error("Manual activity idempotency link failed:",linkError.message);
  return json(201,{success:true,submission_id:row.id,review_status:"pending",participant_code:p.participant_code,message:"Aktivnost je zaprimljena i čeka pregled organizatora."});
 }catch(error){console.error("Admin manual activity failed:",error instanceof Error?error.message:"unknown");return json(400,{error:"Podaci nisu mogli biti obrađeni. Provjeri obrazac i pokušaj ponovo."});}
});
