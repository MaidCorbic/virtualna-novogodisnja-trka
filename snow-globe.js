const globe=document.getElementById("snow-globe");
const shake=document.getElementById("snow-globe-shake");
const close=document.getElementById("snow-globe-close");
if(globe&&shake&&close){
  globe.dataset.ready="true";
  shake.addEventListener("click",()=>{
    globe.classList.remove("is-shaking");
    void globe.offsetWidth;
    globe.classList.add("is-shaking");
    if(typeof navigator.vibrate==="function") navigator.vibrate(25);
    window.setTimeout(()=>globe.classList.remove("is-shaking"),700);
  });
  close.addEventListener("click",()=>{globe.hidden=true;});
}
