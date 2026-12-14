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
 const host=$("#finisher-wall");if(!host)return;
 const {data,error}=await raceSupabase.rpc("get_public_finisher_wall");if(error)throw error;
 host.replaceChildren();
 if(!Array.isArray(data)||!data.length){
  host.append(el("p","community-empty","Zid finishera se automatski ažurira čim učesnik ostvari najmanje 4 odobrena kilometra."));
  return;
 }
 const table=el("table","finisher-wall-table");
 const thead=el("thead","");
 const headRow=el("tr","");
 ["BIB","Ime i prezime","Odobreno km","Diploma"].forEach(label=>headRow.append(el("th","",label)));
 thead.append(headRow);
 const tbody=el("tbody","");
 data.forEach(person=>{
  const row=el("tr","");
  row.append(el("td","finisher-wall-bib",String(person.bib_number??"—").padStart(3,"0")));
  const nameCell=el("td","finisher-wall-name");
  nameCell.append(el("strong","",person.display_name||"Učesnik"));
  const issued=person.issued_at?new Intl.DateTimeFormat("bs-BA",{day:"2-digit",month:"long",year:"numeric"}).format(new Date(person.issued_at)):"";
  if(issued)nameCell.append(el("small","", "Diploma izdata "+issued));
  row.append(nameCell,el("td","finisher-wall-km",km(person.approved_km)+" km"));
  const diplomaCell=el("td","finisher-wall-diploma");
  const diplomaLink=el("a","finisher-wall-diploma-link","🏅");
  diplomaLink.href="./medal.html";
  diplomaLink.title="Otvori stranicu za preuzimanje personalizovane diplome. Potrebni su kod učesnika i pristupni token.";
  diplomaLink.setAttribute("aria-label","Preuzimanje diplome za BIB "+String(person.bib_number??""));
  diplomaCell.append(diplomaLink);
  row.append(diplomaCell);
  tbody.append(row);
 });
 table.append(thead,tbody);
 host.append(table);
}
async function loadEventCalendar(){
 const host=$("#event-calendar-grid");if(!host)return;const {data,error}=await raceSupabase.from("event_daily_challenges").select("id,title,description,challenge_date,category").eq("is_published",true).gte("challenge_date","2026-12-15").lte("challenge_date","2027-01-15").order("challenge_date",{ascending:true}).limit(40);if(error)throw error;
 const byDate=new Map((data||[]).map(item=>[item.challenge_date,item]));host.replaceChildren();const start=new Date("2026-12-15T12:00:00"),end=new Date("2027-01-15T12:00:00");
 for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1)){const key=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"),item=byDate.get(key),cell=el("article","event-calendar-day"+(item?" has-challenge":""));cell.append(el("time","",dateLabel(key)),el("strong","",String(d.getDate())));if(item)cell.append(el("span","",item.title),el("small","",item.description));else cell.append(el("small","calendar-rest","Dan za vlastiti ritam"));host.append(cell);}
}
async function loadAll(){const results=await Promise.allSettled([loadCountryMap(),loadFinisherWall(),loadEventCalendar()]);results.forEach(r=>{if(r.status==="rejected")console.warn("Javna funkcija zajednice nije dostupna.",r.reason);});}
loadAll();window.addEventListener("race-language-change",loadAll);
