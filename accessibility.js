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
    align: 'a11y-left-align',
    'extra-text': 'a11y-extra-large-text',
    headings: 'a11y-highlight-headings',
    saturation: 'a11y-low-saturation',
    'reading-guide': 'a11y-reading-guide',
    cursor: 'a11y-large-cursor',
    controls: 'a11y-highlight-controls',
    flat: 'a11y-flat-display'
  };
  const buttons = [...panel.querySelectorAll('[data-a11y]')];
  let readingGuide = null;
  const setReadingGuide = enabled => {
    if (enabled && !readingGuide) {
      readingGuide = document.createElement('div');
      readingGuide.className = 'a11y-reading-guide-overlay';
      readingGuide.setAttribute('aria-hidden', 'true');
      document.body.append(readingGuide);
    } else if (!enabled && readingGuide) {
      readingGuide.remove();
      readingGuide = null;
    }
  };
  const apply = (key, enabled) => {
    root.classList.toggle(keys[key], enabled);
    const button = panel.querySelector('[data-a11y="' + key + '"]');
    if (button) button.setAttribute('aria-pressed', String(enabled));
    if (key === 'reading-guide') setReadingGuide(enabled);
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
  const closeButton = document.getElementById('a11y-panel-close');
  const summary = panel.querySelector('summary');
  const mobileOpener = document.getElementById('nav-a11y-open');
  const focusTrigger = () => {
    if (mobileOpener && window.matchMedia('(max-width: 760px)').matches) {
      mobileOpener.focus({ preventScroll: true });
    } else {
      summary?.focus({ preventScroll: true });
    }
  };
  const focusPanelEntry = () => {
    if (mobileOpener && window.matchMedia('(max-width: 760px)').matches) {
      closeButton?.focus({ preventScroll: true });
    } else {
      summary?.focus({ preventScroll: true });
    }
  };
  closeButton?.addEventListener('click', () => {
    panel.open = false;
    focusTrigger();
  });
  document.querySelectorAll('.contact-accessibility-link').forEach(link => {
    link.addEventListener('click', () => {
      panel.open = true;
      window.setTimeout(focusPanelEntry, 0);
    });
  });
  const navOpenButtons = document.querySelectorAll('#nav-a11y-open, #nav-a11y-open-desktop');
  navOpenButtons.forEach(button => {
    button.addEventListener('click', () => {
      panel.open = true;
      focusPanelEntry();
    });
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panel.open) {
      panel.open = false;
      focusTrigger();
    }
  });
})();
