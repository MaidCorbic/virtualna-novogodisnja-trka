(() => {
"use strict";
const root=document.documentElement;
const panel=document.getElementById("a11y-panel");
if(!panel)return;
const keys={text:"a11y-large-text",contrast:"a11y-high-contrast",links:"a11y-underline-links",motion:"a11y-reduce-motion",spacing:"a11y-text-spacing",font:"a11y-readable-font",focus:"a11y-keyboard-focus",align:"a11y-left-align","extra-text":"a11y-extra-large-text",headings:"a11y-highlight-headings",saturation:"a11y-low-saturation","reading-guide":"a11y-reading-guide",cursor:"a11y-large-cursor",controls:"a11y-highlight-controls",flat:"a11y-flat-display"};
const buttons=[...panel.querySelectorAll("[data-a11y]")];
const openers=[...document.querySelectorAll("#nav-a11y-open,#nav-a11y-open-desktop")];
const closeButton=document.getElementById("a11y-panel-close");
let readingGuide=null,lastTrigger=null;
const setReadingGuide=enabled=>{
 if(enabled&&!readingGuide){readingGuide=document.createElement("div");readingGuide.className="a11y-reading-guide-overlay";readingGuide.setAttribute("aria-hidden","true");document.body.append(readingGuide);}
 else if(!enabled&&readingGuide){readingGuide.remove();readingGuide=null;}
};
const apply=(key,enabled)=>{
 if(!keys[key])return;
 root.classList.toggle(keys[key],enabled);
 const button=panel.querySelector('[data-a11y="'+key+'"]');
 if(button)button.setAttribute("aria-pressed",String(enabled));
 if(key==="reading-guide")setReadingGuide(enabled);
};
try{Object.keys(keys).forEach(key=>apply(key,localStorage.getItem("vnt-a11y-"+key)==="1"));}
catch(_){Object.keys(keys).forEach(key=>apply(key,false));}
buttons.forEach(button=>{
 const key=button.dataset.a11y;
 if(key==="reset"){button.addEventListener("click",()=>{
  Object.keys(keys).forEach(name=>apply(name,false));
  try{Object.keys(keys).forEach(name=>localStorage.removeItem("vnt-a11y-"+name));}catch(_){}
 });return;}
 button.addEventListener("click",()=>{
  const enabled=button.getAttribute("aria-pressed")!=="true";apply(key,enabled);
  try{localStorage.setItem("vnt-a11y-"+key,enabled?"1":"0");}catch(_){}
 });
});
const setOpeners=expanded=>openers.forEach(button=>button.setAttribute("aria-expanded",String(expanded)));
const openPanel=trigger=>{
 if(!panel.hidden)return;
 lastTrigger=trigger||document.activeElement;panel.hidden=false;
 document.body.classList.add("a11y-panel-open");setOpeners(true);
 window.requestAnimationFrame(()=>closeButton?.focus({preventScroll:true}));
};
const closePanel=()=>{
 if(panel.hidden)return;
 panel.hidden=true;document.body.classList.remove("a11y-panel-open");setOpeners(false);
 const fallback=openers.find(button=>!button.hidden&&button.isConnected);
 (lastTrigger?.isConnected?lastTrigger:fallback)?.focus({preventScroll:true});lastTrigger=null;
};
closeButton?.addEventListener("click",closePanel);
panel.addEventListener("click",event=>{if(event.target===panel)closePanel();});
document.querySelectorAll(".contact-accessibility-link").forEach(link=>link.addEventListener("click",()=>openPanel(link)));
openers.forEach(button=>button.addEventListener("click",()=>openPanel(button)));
document.addEventListener("keydown",event=>{
 if(panel.hidden)return;
 if(event.key==="Escape"){event.preventDefault();closePanel();return;}
 if(event.key!=="Tab")return;
 const focusable=[...panel.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.getClientRects().length>0);
 if(!focusable.length){event.preventDefault();panel.focus();return;}
 const first=focusable[0],last=focusable[focusable.length-1];
 if(event.shiftKey&&(document.activeElement===first||document.activeElement===panel)){event.preventDefault();last.focus();}
 else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
});
window.__a11yPanelReady = true;
})();