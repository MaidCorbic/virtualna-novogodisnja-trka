(() => {
"use strict";
function init() {
 const main=document.querySelector("#glavni-sadrzaj"); if(!main) return;
 Array.from(main.children).filter(s=>s.tagName==="SECTION" && s.id!=="race-radio" && !s.hasAttribute("data-no-collapse")).forEach((section,i)=>{
  if(section.querySelector(":scope > .section-collapse-toggle")) return;
  const target=section.getAttribute("aria-labelledby");
  const heading=target?document.getElementById(target):section.querySelector("h1,h2,h3,h4");
  const title=(heading?.textContent||section.getAttribute("aria-label")||section.id||("Sekcija "+(i+1))).replace(/\s+/g," ").trim().slice(0,70);
  const button=document.createElement("button"); button.type="button"; button.className="section-collapse-toggle";
  button.setAttribute("aria-expanded","true"); button.setAttribute("aria-label","Sakrij sekciju: "+title); button.title="Sakrij sekciju: "+title;
  button.innerHTML='<span class="section-collapse-arrow" aria-hidden="true">⌃</span><span class="section-collapse-label">Sakrij</span>';
  button.addEventListener("click",()=>{
   const collapsed=section.classList.toggle("section-is-collapsed");
   button.setAttribute("aria-expanded",String(!collapsed));
   button.setAttribute("aria-label",(collapsed?"Prikaži":"Sakrij")+" sekciju: "+title);
   button.title=(collapsed?"Prikaži":"Sakrij")+" sekciju: "+title;
   button.querySelector(".section-collapse-arrow").textContent=collapsed?"⌄":"⌃";
   button.querySelector(".section-collapse-label").textContent=collapsed?title:"Sakrij";
  });
  section.classList.add("section-collapse-enabled"); section.insertBefore(button,section.firstChild);
 });
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init,{once:true}); else init();
})();