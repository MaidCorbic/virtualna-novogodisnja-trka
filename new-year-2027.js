(() => {
  const root = document.getElementById('ny27-experience');
  if (!root) return;
  const card = root.querySelector('#ny27-card');
  const flipCard = () => card.classList.toggle('is-flipped');
  root.querySelector('#ny27-flip').addEventListener('click', flipCard);
  card.addEventListener('keydown', event => {
    if (event.target !== card) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      flipCard();
    }
  });
  root.querySelector('#ny27-rotate').addEventListener('click', () => {
    if (typeof card.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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

  const messageInput = root.querySelector('#ny27-custom-message');
  const nameInput = root.querySelector('#ny27-custom-name');
  const themeInput = root.querySelector('#ny27-custom-theme');
  const messagePreview = root.querySelector('#ny27-card-message');
  const signaturePreview = root.querySelector('#ny27-card-signature');
  const status = root.querySelector('#ny27-maker-status');
  const themes = {
    acid: { background: '#d7ff00', foreground: '#080a0b' },
    blue: { background: '#3157ff', foreground: '#ffffff' },
    red: { background: '#ff493d', foreground: '#080a0b' },
    violet: { background: '#a855f7', foreground: '#ffffff' },
    orange: { background: '#ff8a00', foreground: '#080a0b' },
    ice: { background: '#8be9ff', foreground: '#080a0b' },
    pink: { background: '#ff4fa3', foreground: '#080a0b' },
    mono: { background: '#d6d3cd', foreground: '#080a0b' }
  };
  const getCardContent = () => ({
    message: messageInput.value.trim().slice(0, 100) || 'Sretna 2027. godina!',
    name: nameInput.value.trim().slice(0, 28),
    theme: themes[themeInput.value] || themes.acid
  });
  const updateCardPreview = () => {
    const content = getCardContent();
    messagePreview.textContent = content.message;
    signaturePreview.textContent = content.name ? '— ' + content.name : '';
    card.style.setProperty('--ny-card-accent', content.theme.background);
    card.style.setProperty('--ny-card-ink', content.theme.foreground);
  };
  [messageInput, nameInput, themeInput].forEach(input => input.addEventListener('input', updateCardPreview));
  themeInput.addEventListener('change', updateCardPreview);
  updateCardPreview();

  // Export the same rendered HTML card face used by the live preview.
  const createCardBlob = async () => {
    const front = card.querySelector('.ny27-card-front');
    const rect = front.getBoundingClientRect();
    if (!rect.width || !rect.height) throw new Error('Čestitka nije vidljiva za izvoz.');
    const scale = 1080 / rect.width;
    const clone = front.cloneNode(true);
    const inlineComputedStyles = (source, target) => {
      const computedStyle = getComputedStyle(source);
      const declarations = [];
      for (let index = 0; index < computedStyle.length; index += 1) {
        const property = computedStyle[index];
        declarations.push(property + ':' + computedStyle.getPropertyValue(property));
      }
      target.setAttribute('style', declarations.join(';'));
      Array.from(source.children).forEach((child, index) => {
        if (target.children[index]) inlineComputedStyles(child, target.children[index]);
      });
    };
    // SVG foreignObject is an isolated document in several browsers: inline the full
    // computed style tree so the exported artwork uses exactly the preview's typography,
    // spacing, borders, colors, shadows and responsive layout.
    inlineComputedStyles(front, clone);
    const computed = getComputedStyle(front);
    const wrapper = document.createElement('div');
    wrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    wrapper.style.cssText = 'position:relative;overflow:hidden;width:' + rect.width + 'px;height:' + rect.height + 'px;background:' + computed.backgroundColor + ';color:' + computed.color + ';font-family:' + computed.fontFamily + ';';
    clone.style.position = 'absolute';
    clone.style.left = '0';
    clone.style.top = '0';
    clone.style.width = rect.width + 'px';
    clone.style.height = rect.height + 'px';
    clone.style.transform = 'none';
    clone.style.margin = '0';
    clone.style.backfaceVisibility = 'visible';
    wrapper.append(clone);
    const serialized = new XMLSerializer().serializeToString(wrapper);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="' + Math.round(rect.height * scale) + '" viewBox="0 0 ' + rect.width + ' ' + rect.height + '"><foreignObject width="100%" height="100%">' + serialized + '</foreignObject></svg>';
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const sourceUrl = URL.createObjectURL(svgBlob);
    try {
      const image = new Image();
      image.decoding = 'sync';
      image.src = sourceUrl;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = Math.round(rect.height * scale);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas nije dostupan.');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG izvoz nije uspio.')), 'image/png'));
    } finally {
      URL.revokeObjectURL(sourceUrl);
    }
  };
  const saveOrShare = async (share) => {
    const button = share ? root.querySelector('#ny27-share-custom') : root.querySelector('#ny27-download');
    button.disabled = true;
    status.textContent = 'Pripremamo tvoju čestitku…';
    try {
      const blob = await createCardBlob();
      if (!blob) throw new Error('Nije moguće napraviti PNG sliku.');
      const file = new File([blob], 'moja-cestitka-2027.png', { type: 'image/png' });
      if (share && navigator.canShare?.({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], title: 'Moja čestitka za 2027.', text: 'Sretna Nova godina! Tuzla / 2027.' });
        status.textContent = 'Čestitka je podijeljena.';
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.name;
        link.click();
        URL.revokeObjectURL(url);
        status.textContent = share ? 'Dijeljenje nije podržano ovdje — PNG je preuzet.' : 'PNG čestitka je preuzeta.';
      }
    } catch (error) {
      if (error?.name === 'AbortError') status.textContent = 'Dijeljenje je otkazano.';
      else status.textContent = error?.message || 'Čestitku trenutno nije moguće pripremiti.';
    } finally {
      button.disabled = false;
    }
  };
  root.querySelector('#ny27-share').addEventListener('click', () => saveOrShare(true));
  root.querySelector('#ny27-download').addEventListener('click', () => saveOrShare(false));
  root.querySelector('#ny27-share-custom').addEventListener('click', () => saveOrShare(true));
})();
