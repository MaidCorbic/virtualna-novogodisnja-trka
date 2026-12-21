(() => {
  const root = document.getElementById('ny27-experience');
  if (!root) return;
  const card = root.querySelector('#ny27-card');
  root.querySelector('#ny27-flip').addEventListener('click', () => card.classList.toggle('is-flipped'));
  root.querySelector('#ny27-rotate').addEventListener('click', () => {
    card.animate(
      [{ transform: 'rotateZ(0deg)' }, { transform: 'rotateZ(-7deg)' }, { transform: 'rotateZ(5deg)' }, { transform: 'rotateZ(0deg)' }],
      { duration: 650, easing: 'ease-out' }
    );
  });
  root.querySelector('#ny27-wishes').addEventListener('click', () => document.getElementById('wishes-launcher')?.click());

  let pointerStart = null;
  let initialAngle = 0;
  card.addEventListener('pointerdown', event => {
    if (event.target.closest('button')) return;
    pointerStart = { x: event.clientX, y: event.clientY };
    initialAngle = card.classList.contains('is-flipped') ? 180 : 0;
    card.setPointerCapture(event.pointerId);
    card.style.transition = 'none';
  });
  card.addEventListener('pointermove', event => {
    if (!pointerStart) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    card.style.transform = 'rotateY(' + (initialAngle + dx * 0.45) + 'deg) rotateZ(' + Math.max(-8, Math.min(8, dy * -0.04)) + 'deg)';
  });
  const finishDrag = () => {
    if (!pointerStart) return;
    const match = card.style.transform.match(/rotateY\(([-\d.]+)deg\)/);
    const angle = match ? Number(match[1]) : initialAngle;
    card.style.transition = '';
    card.style.transform = '';
    card.classList.toggle('is-flipped', Math.abs(angle % 360) > 90 && Math.abs(angle % 360) < 270);
    pointerStart = null;
  };
  card.addEventListener('pointerup', finishDrag);
  card.addEventListener('pointercancel', finishDrag);

  root.querySelector('#ny27-share').addEventListener('click', async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#080a0b';
    ctx.fillRect(0, 0, 1080, 1350);
    ctx.fillStyle = '#d7ff00';
    ctx.fillRect(58, 58, 964, 1234);
    ctx.fillStyle = '#080a0b';
    ctx.font = '900 34px Arial';
    ctx.fillText('TUZLA / NOVA GODINA', 105, 145);
    ctx.font = '1000 250px Arial';
    ctx.fillText('2027', 92, 500);
    ctx.font = '1000 92px Arial';
    ctx.fillText('NOVA GODINA.', 92, 720);
    ctx.fillText('NOVE PRICE.', 92, 825);
    ctx.font = '700 40px Arial';
    ctx.fillText('JEDNA ZELJA. JEDNA ZAJEDNICA.', 92, 1110);
    ctx.font = '700 27px Arial';
    ctx.fillText('VIRTUALNA NOVOGODISNJA TRKA TUZLA', 92, 1190);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) {
      alert('Dijeljenje slike trenutno nije dostupno.');
      return;
    }
    const file = new File([blob], 'tuzla-nova-godina-2027.png', { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Tuzla — Nova godina 2027', text: 'Jedna želja. Jedna zajednica.' });
        return;
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  });
})();
