// ==UserScript==
// @name         Crunchyroll tvOS tilt
// @namespace    https://crunchyroll.tvos
// @version      3.0.1
// @description  Cursor tilt + specular sheen on show posters only. No layout changes.
// @match        https://www.crunchyroll.com/*
// @match        https://crunchyroll.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

function startTileEffects() {
  'use strict';

  const MAX_TILT = 6;
  const HOVER_SCALE = 1.03;
  const PERSPECTIVE = 1000;

  // Poster cards only — never hero, never hover panels, never arrows
  const CARD = ':is(.browse-card, [class^="browse-card--"], [class*=" browse-card--"]), :is(.playable-card, [class^="playable-card--"], [class*=" playable-card--"])';

  const raf = window.requestAnimationFrame.bind(window);
  const caf = window.cancelAnimationFrame.bind(window);

  function isPosterCard(el) {
    if (!(el instanceof HTMLElement)) return false;
    const cls = typeof el.className === 'string' ? el.className : '';
    if (/hover|hero|arrow|skeleton|placeholder|carousel/i.test(cls)) return false;
    // Skip if nested inside another already-tilted card
    if (el.parentElement && el.parentElement.closest('[data-tvos-tilt]')) return false;
    const r = el.getBoundingClientRect();
    // Skip collapsed/skeleton/tiny elements
    return r.width >= 120 && r.height >= 120;
  }

  function ensureGlare(card) {
    let glare = card.querySelector(':scope > .tvos-glare');
    if (glare) return glare;
    glare = document.createElement('div');
    glare.className = 'tvos-glare';
    glare.style.cssText = [
      'position:absolute',
      'inset:0',
      'border-radius:inherit',
      'pointer-events:none',
      'z-index:3',
      'opacity:0',
      'transition:opacity 220ms ease',
      'mix-blend-mode:soft-light',
      'background:radial-gradient(420px circle at var(--mx,50%) var(--my,40%), rgba(255,216,132,.35), rgba(164,95,230,.16) 29%, transparent 58%)'
    ].join(';');
    if (getComputedStyle(card).position === 'static') {
      card.style.position = 'relative';
    }
    card.appendChild(glare);
    return glare;
  }

  function attach(card) {
    if (card.dataset.tvosTilt || !isPosterCard(card)) return;
    card.dataset.tvosTilt = '1';
    const glare = ensureGlare(card);

    let id = 0;
    let cx = 0, cy = 0, tx = 0, ty = 0;

    function tick() {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      card.style.transform =
        'perspective(' + PERSPECTIVE + 'px) rotateX(' + cx.toFixed(2) +
        'deg) rotateY(' + cy.toFixed(2) + 'deg) scale(' + HOVER_SCALE + ')';
      if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) id = raf(tick);
      else id = 0;
    }

    card.addEventListener('mousemove', function (e) {
      if (!document.documentElement.hasAttribute('data-cr-bento') ||
          matchMedia('(prefers-reduced-motion: reduce)').matches ||
          e.target.closest?.('input, textarea, select, button, [contenteditable], video')) return;
      const r = card.getBoundingClientRect();
      if (r.width < 80) return;
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      tx = Math.max(-MAX_TILT, Math.min(MAX_TILT, (0.5 - y) * MAX_TILT * 2));
      ty = Math.max(-MAX_TILT, Math.min(MAX_TILT, (x - 0.5) * MAX_TILT * 2));
      card.style.setProperty('--mx', (x * 100) + '%');
      card.style.setProperty('--my', (y * 100) + '%');
      if (!id) id = raf(tick);
    }, { passive: true });

    card.addEventListener('mouseenter', function () {
      if (!document.documentElement.hasAttribute('data-cr-bento') ||
          matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      card.style.transition = 'none';
      card.style.zIndex = '8';
      glare.style.opacity = '1';
    });

    card.addEventListener('mouseleave', function () {
      if (id) { caf(id); id = 0; }
      tx = ty = cx = cy = 0;
      card.style.transition = 'transform 420ms cubic-bezier(0.34, 1.4, 0.64, 1)';
      card.style.transform = 'perspective(' + PERSPECTIVE + 'px) rotateX(0) rotateY(0) scale(1)';
      card.style.zIndex = '';
      glare.style.opacity = '0';
    });
  }

  function scan() {
    document.querySelectorAll(CARD).forEach(attach);
  }

  return scan;
}
