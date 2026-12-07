/* One-shot, section-specific reveal transitions with reduced-motion support. */
(() => {
"use strict";
const main=document.getElementById("glavni-sadrzaj");
if(!main)return;
const sections=Array.from(main.querySelectorAll(":scope > section:not(.hero)"));
if(!sections.length)return;
const variants=["rise","slide-left","slide-right","soft-zoom","tilt-up","sweep"];
const named={novagodina:"soft-zoom",ucesce:"slide-left",aktivnosti:"slide-right",pravila:"tilt-up",poredak:"sweep",rezultati:"soft-zoom","dnevni-izazovi":"slide-left","zid-finishera":"slide-right",pitanja:"tilt-up",kontakt:"sweep"};
sections.forEach((section,index)=>{
section.dataset.revealVariant=named[section.id]||variants[index%variants.length];
section.style.setProperty("--reveal-delay",(index%4)*55+"ms");
});
if(window.matchMedia("(prefers-reduced-motion: reduce)").matches||!("IntersectionObserver" in window))return;
main.classList.add("section-reveal-ready");
const observer=new IntersectionObserver(entries=>{
entries.forEach(entry=>{
if(!entry.isIntersecting)return;
entry.target.classList.add("is-section-visible");
observer.unobserve(entry.target);
});
},{rootMargin:"220px 0px",threshold:.025});
sections.forEach(section=>{
if(section.getBoundingClientRect().top<window.innerHeight*.9)section.classList.add("is-section-visible");
else observer.observe(section);
});
window.addEventListener("pagehide",()=>observer.disconnect(),{once:true});
})();