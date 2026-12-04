import { raceSupabase } from "./supabase-client.js";
const $ = (selector) => document.querySelector(selector);
const locale = () => document.documentElement.lang || "bs";
const km = (value) => new Intl.NumberFormat(locale(), { maximumFractionDigits: 2 }).format(Number(value) || 0);
const dateLabel = (value) => new Intl.DateTimeFormat("bs-BA", { day: "2-digit", month: "short" }).format(new Date(value + "T12:00:00"));
const el = (tag, cls, value) => { const node = document.createElement(tag); if (cls) node.className = cls; if (value !== undefined) node.textContent = String(value); return node; };
const countryPoints = {
"bosna i hercegovina":[17.8,44.2],"bosnia and herzegovina":[17.8,44.2],"bosnia":[17.8,44.2],
"hrvatska":[15.8,45.2],"croatia":[15.8,45.2],"srbija":[20.8,44.0],"serbia":[20.8,44.0],
"crna gora":[19.3,42.7],"montenegro":[19.3,42.7],"slovenija":[14.9,46.1],"slovenia":[14.9,46.1],
"njemačka":[10.4,51.2],"germany":[10.4,51.2],"austrija":[13.3,47.6],"austria":[13.3,47.6],
"švicarska":[8.2,46.8],"switzerland":[8.2,46.8],"francuska":[2.2,46.2],"france":[2.2,46.2],
"italija":[12.6,42.8],"italy":[12.6,42.8],"švedska":[15,62],"sweden":[15,62],
"norveška":[8.5,61],"norway":[8.5,61],"nizozemska":[5.3,52.1],"netherlands":[5.3,52.1],
"ujedinjeno kraljevstvo":[-3.4,55],"united kingdom":[-3.4,55],"uk":[-3.4,55],
"španija":[-3.7,40.4],"spain":[-3.7,40.4],"portugal":[-8,39.5],"poljska":[19.1,52.1],"poland":[19.1,52.1],
"češka":[15.5,49.8],"czechia":[15.5,49.8],"mađarska":[19.5,47.2],"hungary":[19.5,47.2],
"rumunija":[25,46],"romania":[25,46],"bugarska":[25.5,42.7],"bulgaria":[25.5,42.7],
"grčka":[22,39],"greece":[22,39],"turska":[35,39],"turkey":[35,39],
"sad":[-98,39],"united states":[-98,39],"usa":[-98,39],"kanada":[-106,56],"canada":[-106,56],
"australija":[134,-25],"australia":[134,-25],"novi zeland":[172,-41],"new zealand":[172,-41],
"japan":[138,37],"uae":[54,24],"saudijska arabija":[45,24]
};
function renderCountryMap(rows) {
 const host=$("#participant-world-map"),list=$("#participant-country-list"); if(!host||!list)return;
 host.replaceChildren();list.replaceChildren();const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
 svg.setAttribute("viewBox","0 0 720 340");svg.setAttribute("role","img");svg.setAttribute("aria-label","Zemlje iz kojih dolaze odobreni učesnici");
 const landmasses = [
  [[-168,70],[-145,72],[-130,60],[-125,50],[-117,32],[-105,25],[-98,18],[-82,8],[-78,25],[-60,48],[-82,58],[-100,72],[-135,75]],
  [[-81,12],[-65,9],[-50,-5],[-42,-22],[-55,-55],[-70,-43],[-76,-15]],
  [[-11,36],[-10,58],[8,70],[32,68],[42,55],[28,42],[15,35],[5,36]],
  [[-18,35],[10,37],[35,30],[50,10],[42,-12],[28,-35],[16,-35],[2,-25],[-10,5],[-17,20]],
  [[35,70],[65,75],[100,72],[135,58],[160,60],[178,48],[150,35],[125,20],[105,5],[80,8],[60,25],[45,38],[35,55]],
  [[112,-11],[135,-10],[154,-25],[145,-40],[120,-35],[113,-22]],
  [[-52,60],[-42,78],[-20,75],[-28,60]]
 ];
 landmasses.forEach(points=>{const polygon=document.createElementNS(ns,"polygon");polygon.setAttribute("points",points.map(([lon,lat])=>((lon+180)/360*720)+","+((90-lat)/180*340)).join(" "));polygon.setAttribute("class","map-landmass");svg.append(polygon);});
 for(let lon=-180;lon<=180;lon+=30){const x=(lon+180)/360*720,line=document.createElementNS(ns,"line");line.setAttribute("x1",x);line.setAttribute("x2",x);line.setAttribute("y1","0");line.setAttribute("y2","340");line.setAttribute("class","map-grid-line");svg.append(line);}
 for(let lat=-60;lat<=60;lat+=30){const y=(90-lat)/180*340,line=document.createElementNS(ns,"line");line.setAttribute("x1","0");line.setAttribute("x2","720");line.setAttribute("y1",y);line.setAttribute("y2",y);line.setAttribute("class","map-grid-line");svg.append(line);}
 rows.forEach(item=>{const point=countryPoints[String(item.country||"").trim().toLocaleLowerCase("bs")];if(point){const c=document.createElementNS(ns,"circle");c.setAttribute("cx",(point[0]+180)/360*720);c.setAttribute("cy",(90-point[1])/180*340);c.setAttribute("r",String(Math.min(15,5+Math.sqrt(Number(item.participant_count)||0)*2)));c.setAttribute("class","map-country-dot");const title=document.createElementNS(ns,"title");title.textContent=item.country+": "+item.participant_count+" učesnika";c.append(title);svg.append(c);}
 const li=el("li","country-map-row");li.append(el("span","",item.country),el("strong","",String(item.participant_count)+" · "+km(item.approved_km)+" km"));list.append(li);});
 if(!rows.length)list.append(el("li","community-empty","Zemlje će se prikazati nakon odobrenja prijava."));host.append(svg);
}
async function loadCountryMap(){
 const section=$("#mapa-uspjeha"),host=$("#participant-world-map");
 // The public map is intentionally hidden in the current layout; do not issue
 // an RPC or build a large SVG that cannot be seen.
 if(!host||!section||section.hidden||getComputedStyle(section).display==="none")return;
 const {data,error}=await raceSupabase.rpc("get_public_country_map");
 if(error)throw error;
 renderCountryMap(Array.isArray(data)?data:[]);
}
async function loadFinisherWall(){
 const host=$("#finisher-wall");if(!host)return;const {data,error}=await raceSupabase.rpc("get_public_finisher_wall");if(error)throw error;host.replaceChildren();
 if(!Array.isArray(data)||!data.length){host.append(el("p","community-empty","Zid uspjeha će se popuniti nakon što organizator potvrdi prve finishere."));return;}
 data.forEach(person=>{const card=el("article","finisher-wall-card");card.append(el("span","finisher-wall-mark","FINISHER"),el("strong","",person.display_name||"Učesnik"),el("b","",km(person.approved_km)+" km"),el("small","", "Potvrđeno "+new Intl.DateTimeFormat("bs-BA",{day:"2-digit",month:"long",year:"numeric"}).format(new Date(person.issued_at))));host.append(card);});
}
async function loadEventCalendar(){
 const host=$("#event-calendar-grid");if(!host)return;const {data,error}=await raceSupabase.from("event_daily_challenges").select("id,title,description,challenge_date,category").eq("is_published",true).gte("challenge_date","2026-12-15").lte("challenge_date","2027-01-15").order("challenge_date",{ascending:true}).limit(40);if(error)throw error;
 const byDate=new Map((data||[]).map(item=>[item.challenge_date,item]));host.replaceChildren();const start=new Date("2026-12-15T12:00:00"),end=new Date("2027-01-15T12:00:00");
 for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1)){const key=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"),item=byDate.get(key),cell=el("article","event-calendar-day"+(item?" has-challenge":""));cell.append(el("time","",dateLabel(key)),el("strong","",String(d.getDate())));if(item)cell.append(el("span","",item.title),el("small","",item.description));else cell.append(el("small","calendar-rest","Dan za vlastiti ritam"));host.append(cell);}
}
function csvCell(value){return '"'+String(value??"").replace(/"/g,'""')+'"';}
async function loadFinalReport(){
 const section=$("#final-event-report");if(!section)return;section.hidden=true;
 const localParts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const today=Object.fromEntries(localParts.map(part=>[part.type,part.value]));
 const localDay=`${today.year}-${today.month}-${today.day}`;
 // The report becomes relevant only after the announced event period ends.
 if(localDay<="2027-01-15")return;
 const status=$("#final-report-status"),button=$("#download-final-report");
 try{const {data,error}=await raceSupabase.rpc("get_public_event_report");if(error)throw error;const report=data||{};if(report.available!==true){section.hidden=true;if(status)status.textContent="Završni izvještaj bit će dostupan nakon "+(report.available_from||"završetka događaja")+".";return;}section.hidden=false;const summary=[["Pokazatelj","Vrijednost"],["Odobreni učesnici",report.participants],["Aktivni učesnici",report.active_participants],["Države",report.countries],["Odobrene aktivnosti",report.activities],["Odobreni kilometri",report.approved_km],["Potvrđeni finisheri",report.finishers]];
 $("#final-report-summary")?.replaceChildren(...summary.slice(1).map(([label,value])=>{const row=el("div","final-report-metric");row.append(el("span","",label),el("strong","",value??"—"));return row;}));
 if(button)button.onclick=()=>{const rows=[...summary,...(report.by_activity||[]).map(x=>["Aktivnost: "+x.activity_type,String(x.activities)+" aktivnosti / "+x.kilometres+" km"]),...(report.by_day||[]).map(x=>["Datum: "+x.date,String(x.activities)+" aktivnosti / "+x.kilometres+" km"])],blob=new Blob(["\ufeff"+rows.map(row=>row.map(csvCell).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="zavrsni-izvjestaj-virtualna-trka-tuzla-2026-2027.csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 if(status)status.textContent="Završni zbirni izvještaj je generisan iz odobrenih podataka.";
 }catch(error){if(status)status.textContent="Završni izvještaj trenutno nije dostupan.";console.warn("Final event report unavailable",error);}
}
async function loadAll(){const results=await Promise.allSettled([loadCountryMap(),loadFinisherWall(),loadEventCalendar(),loadFinalReport()]);results.forEach(r=>{if(r.status==="rejected")console.warn("Javna funkcija zajednice nije dostupna.",r.reason);});}
loadAll();window.addEventListener("race-language-change",loadAll);
