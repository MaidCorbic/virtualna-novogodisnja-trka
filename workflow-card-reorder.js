/* Reorder only the six workflow cards inside #ucesce. The preference is local to this browser. */
(() => {
  'use strict';

  const initWorkflowReorder = () => {
    const section = document.getElementById('ucesce');
    const grid = section?.querySelector('.steps-grid-six');
    if (!section || !grid || grid.dataset.reorderReady === 'true') return;
    grid.dataset.reorderReady = 'true';

    const cards = () => [...grid.children].filter(node => node.matches('article.step-card'));
    const initialCards = cards();
    if (initialCards.length < 2) return;

    const storageKey = 'virtualna-novogodisnja-trka:workflow-order:v1';
    initialCards.forEach((card, index) => {
      const stableClass = [...card.classList].find(name => /^step-card-\d+$/.test(name));
      card.dataset.workflowOrderKey = stableClass || `workflow-step-${index + 1}`;
    });
    const originalOrder = initialCards.map(card => card.dataset.workflowOrderKey);
    let activeDrag = null;
    let dropTarget = null;

    const announce = message => {
      const status = section.querySelector('.workflow-reorder-status');
      if (status) status.textContent = message;
    };

    const updateNumbers = () => {
      cards().forEach((card, index) => {
        const number = card.querySelector('.step-number');
        if (number) number.textContent = String(index + 1).padStart(2, '0');
        const handle = card.querySelector('.workflow-drag-handle');
        if (handle) {
          const label = `Premjesti korak ${index + 1}: ${card.querySelector('h3')?.textContent?.trim() || ''}`;
          handle.setAttribute('aria-label', label);
          handle.title = label;
        }
      });
    };

    const saveOrder = () => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(cards().map(card => card.dataset.workflowOrderKey)));
      } catch (_) {
        // Reordering still works for this page view when storage is unavailable.
      }
    };

    const applyOrder = order => {
      const current = cards();
      const byKey = new Map(current.map(card => [card.dataset.workflowOrderKey, card]));
      order.forEach(key => {
        const card = byKey.get(key);
        if (card) grid.appendChild(card);
      });
      current.forEach(card => {
        if (!card.parentElement) grid.appendChild(card);
      });
      updateNumbers();
    };

    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (Array.isArray(saved) && saved.length === initialCards.length &&
          new Set(saved).size === originalOrder.length &&
          saved.every(key => originalOrder.includes(key))) {
        applyOrder(saved);
      }
    } catch (_) {
      // Ignore invalid or unavailable browser storage.
    }

    const toolbar = document.createElement('div');
    toolbar.className = 'workflow-reorder-tools';
    toolbar.innerHTML = '<p>Prevuci kartice pomoću oznake ⠿ ili koristi strelice na tastaturi. Redoslijed se pamti samo na ovom uređaju.</p><button class="workflow-reorder-reset" type="button">Vrati početni redoslijed</button><span class="workflow-reorder-status" role="status" aria-live="polite"></span>';
    grid.parentElement.insertBefore(toolbar, grid);

    cards().forEach(card => {
      const handle = document.createElement('button');
      handle.type = 'button';
      handle.className = 'workflow-drag-handle';
      handle.textContent = '⠿';
      handle.setAttribute('aria-label', 'Premjesti korak');
      handle.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown ArrowLeft ArrowRight');
      handle.title = 'Prevuci za promjenu redoslijeda';
      card.appendChild(handle);

      handle.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        activeDrag = {
          card,
          handle,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          moved: false
        };
        try { handle.setPointerCapture(event.pointerId); } catch (_) {}
        event.preventDefault();
      });

      handle.addEventListener('keydown', event => {
        if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        const list = cards();
        const index = list.indexOf(card);
        const direction = ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 1;
        const target = list[index + direction];
        if (!target) return;
        event.preventDefault();
        if (direction < 0) grid.insertBefore(card, target);
        else grid.insertBefore(target, card);
        updateNumbers();
        saveOrder();
        handle.focus();
        announce(`Korak je pomjeren na poziciju ${cards().indexOf(card) + 1} od ${list.length}.`);
      });
    });

    const clearDropTarget = () => {
      if (dropTarget) dropTarget.classList.remove('workflow-drop-before', 'workflow-drop-after');
      dropTarget = null;
    };

    document.addEventListener('pointermove', event => {
      if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;
      const dx = event.clientX - activeDrag.startX;
      const dy = event.clientY - activeDrag.startY;
      if (!activeDrag.moved && Math.hypot(dx, dy) < 6) return;

      activeDrag.moved = true;
      activeDrag.card.classList.add('workflow-card-dragging');
      const hit = document.elementFromPoint(event.clientX, event.clientY);
      const target = hit?.closest('article.step-card');
      if (!target || target === activeDrag.card || target.parentElement !== grid || !section.contains(target)) {
        clearDropTarget();
        return;
      }

      clearDropTarget();
      const rect = target.getBoundingClientRect();
      const before = event.clientY < rect.top + rect.height / 2;
      dropTarget = target;
      target.classList.add(before ? 'workflow-drop-before' : 'workflow-drop-after');
      if (before) grid.insertBefore(activeDrag.card, target);
      else grid.insertBefore(activeDrag.card, target.nextElementSibling);
    }, { passive: true });

    const finishDrag = event => {
      if (!activeDrag || (event && event.pointerId !== activeDrag.pointerId)) return;
      const { card, moved } = activeDrag;
      card.classList.remove('workflow-card-dragging');
      clearDropTarget();
      activeDrag = null;
      if (moved) {
        updateNumbers();
        saveOrder();
        announce(`Novi redoslijed je sačuvan na ovom uređaju. Pozicija kartice: ${cards().indexOf(card) + 1} od ${cards().length}.`);
      }
    };
    document.addEventListener('pointerup', finishDrag);
    document.addEventListener('pointercancel', finishDrag);

    toolbar.querySelector('.workflow-reorder-reset').addEventListener('click', () => {
      applyOrder(originalOrder);
      try { localStorage.removeItem(storageKey); } catch (_) {}
      announce('Vraćen je početni redoslijed koraka.');
    });

    updateNumbers();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWorkflowReorder, { once: true });
  } else {
    initWorkflowReorder();
  }
})();
