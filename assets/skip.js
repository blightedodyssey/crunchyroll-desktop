// Clicks the skip intro/recap/credits buttons and moves on when an episode ends.
// Runs in every frame, because the player may sit in its own frame.
(() => {
  "use strict";
  const page = "https://www.crunchyroll.com";
  const player = "https://static.crunchyroll.com";
  if (![page, "https://crunchyroll.com", player].includes(location.origin)) return;

  const AUTO_NEXT = true;
  const SKIP = /^\s*skip\s+(intro|opening|recap|credits)\s*$/i;
  const NEXT = '[data-t="next-episode"] a, [data-testid*="next-episode" i], [aria-label="Next Episode" i]';
  const MESSAGE = "cr-next-episode";
  const clicked = new WeakMap();

  const visible = element => element.checkVisibility({opacityProperty: true, visibilityProperty: true});
  const label = element => element.getAttribute("aria-label") || element.textContent || "";

  setInterval(() => {
    if (document.documentElement.hasAttribute("data-cr-challenge")) return;
    const matches = [...document.querySelectorAll('button, [role="button"], [data-testid*="skip" i], [data-testid*="skip" i] *')]
      .filter(element => SKIP.test(label(element)) && visible(element));
    const button = matches.at(-1);
    if (!button || Date.now() - (clicked.get(button) || 0) < 10000) return;
    clicked.set(button, Date.now());
    button.click();
  }, 500);

  function goNext() {
    const button = document.querySelector(NEXT);
    if (button) button.click();
    else if (window !== window.top) window.parent.postMessage(MESSAGE, page);
  }

  addEventListener("message", event => {
    if (event.origin === player && event.data === MESSAGE) goNext();
  });

  document.addEventListener("ended", event => {
    const video = event.target;
    if (!AUTO_NEXT || video.tagName !== "VIDEO") return;
    setTimeout(() => {
      if (video.ended) goNext();
    }, 3000);
  }, true);

  // Shift+N: next episode now.
  addEventListener("keydown", event => {
    const typing = event.target.isContentEditable || /^(INPUT|TEXTAREA)$/.test(event.target.tagName);
    if (event.shiftKey && event.code === "KeyN" && !typing) goNext();
  });
})();
