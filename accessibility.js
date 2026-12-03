(() => {
  const root = document.documentElement;
  const panel = document.getElementById('a11y-panel');
  if (!panel) return;
  const keys = {
    text: 'a11y-large-text',
    contrast: 'a11y-high-contrast',
    links: 'a11y-underline-links',
    motion: 'a11y-reduce-motion',
    spacing: 'a11y-text-spacing',
    font: 'a11y-readable-font',
    focus: 'a11y-keyboard-focus',
    align: 'a11y-left-align'
  };
  const buttons = [...panel.querySelectorAll('[data-a11y]')];
  const apply = (key, enabled) => {
    root.classList.toggle(keys[key], enabled);
    const button = panel.querySelector('[data-a11y="' + key + '"]');
    if (button) button.setAttribute('aria-pressed', String(enabled));
  };
  try {
    Object.keys(keys).forEach(key => apply(key, localStorage.getItem('vnt-a11y-' + key) === '1'));
  } catch (_) {
    Object.keys(keys).forEach(key => apply(key, false));
  }
  buttons.forEach(button => {
    const key = button.dataset.a11y;
    if (key === 'reset') {
      button.addEventListener('click', () => {
        Object.keys(keys).forEach(name => apply(name, false));
        try { Object.keys(keys).forEach(name => localStorage.removeItem('vnt-a11y-' + name)); } catch (_) {}
      });
      return;
    }
    button.addEventListener('click', () => {
      const enabled = button.getAttribute('aria-pressed') !== 'true';
      apply(key, enabled);
      try { localStorage.setItem('vnt-a11y-' + key, enabled ? '1' : '0'); } catch (_) {}
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panel.open) {
      panel.open = false;
      panel.querySelector('summary').focus();
    }
  });
})();
