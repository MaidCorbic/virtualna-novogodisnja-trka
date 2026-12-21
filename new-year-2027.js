(() => {
  const root=document.getElementById('ny27-experience');
  if(!root)return;
  const card=root.querySelector('#ny27-card');
  const stage=root.querySelector('.ny27-card-stage');
  const flip=()=>card.classList.toggle('is-flipped');
  root.querySelector('#ny27-flip').addEventListener('click',flip);
  root.querySelector('#ny27-rotate').addEventListener('click',()=>{card.animate([{transform:getComputedStyle(card).transform},{transform:'rotateZ(-7deg) rotateY(0deg)'},{transform:'rotateZ(5deg) rotateY(0deg)'},{transform:'rotateZ(0deg) rotateY(0deg)'}],{duration:650,easing:'ease-out'});});
  root.querySelector('#ny27-wishes').addEventListener('click',()=>document.getElementById('wishes-launcher')?.click());
  let start=null,base=0,dragged=false;
  card.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;start={x:e.clientX,y:e.clientY};base=card.classList.contains('is-flipped')?180:0;dragged=false;card.setPointerCapture(e.pointerId);card.style.transition='none';});
  card.addEventListener('pointermove',e=>{if(!start)return;const dx=e.clientX-start.x;if(Math.abs(dx)>5)dragged=true;card.style.transform='rotateY('+(base+dx*.45)+'deg) rotateZ('+Math.max(-8,Math.min(8,(e.clientY-start.y)*-.04))+'deg)';});
  const end=()=>{if(!start)return;card.style.transition='';if(dragged){const angle=base+(Number((card.style.transform.match(/rotateY\(([-\d.]+)/)||[])[1])||0)-base);card.classList.toggle('is-flipped',Math.abs(angle%360)>90&&Math.abs(angle%360)<270);card.style.transform='';}start=null;};
  card.addEventListener('pointerup',end);card.addEventListener('pointercancel',end);
  root.querySelector('#ny27-share').addEventListener('click',async()=>{
    const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#080a0b';ctx.fillRect(0,0,1080,1350);
    ctx.fillStyle='#d7ff00';ctx.fillRect(58,58,964,1234);
    ctx.fillStyle='#080a0b';ctx.font='900 34px Arial';ctx.fillText('TUZLA / NOVA GODINA',105,145);
    ctx.font='1000 250px Arial';ctx.fillText('2027',92,500);
    ctx.font='1000 92px Arial';ctx.fillText('NOVA GODINA.',92,720);ctx.fillText('NOVE PRIČE.',92,825);
    ctx.font='700 40px Arial';ctx.fillText('JEDNA ŽELJA. JEDNA ZAJEDNICA.',92,1110);
    ctx.font='700 27px Arial';ctx.fillText('VIRTUALNA NOVOGODIŠNJA TRKA TUZLA',92,1190);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob){alert('Dijeljenje slike trenutno nije dostupno.');return;}
    const file=new File([blob],'tuzla-nova-godina-2027.png',{type:'image/png'});
    try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Tuzla — Nova godina 2027',text:'Jedna želja. Jedna zajednica.'});return;}}catch(e){if(e.name==='AbortError')return;}
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
  });
})();
