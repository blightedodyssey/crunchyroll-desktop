// Crunchyroll hardcodes its orange in many rules, so rewrite the loaded stylesheets to gold.
function startRecolor() {
  // Match by hue, so hover and pressed shades are caught too. Reds and yellows stay.
  function shade(r, g, b) {
    if (r < 150 || g <= b) return null;
    const hue = 60 * (g - b) / (r - b);
    if (hue < 15 || hue > 32 || (r - b) / r < 0.6) return null;
    return g >= 115 ? [255, 230, 164] : g < 90 || r < 200 ? [214, 170, 85] : [237, 198, 116];
  }
  const gold = text => text
    .replace(/#([0-9a-f]{6})(?=(?:[0-9a-f]{2})?(?![0-9a-f]))/gi, (match, hex) => {
      const to = shade(...[0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)));
      return to ? "#" + to.map(v => v.toString(16).padStart(2, "0")).join("") : match;
    })
    .replace(/(rgba?\(\s*)(\d+)(\s*[, ]\s*)(\d+)(\s*[, ]\s*)(\d+)/gi, (match, open, r, s1, g, s2, b) => {
      const to = shade(+r, +g, +b);
      return to ? open + to[0] + s1 + to[1] + s2 + to[2] : match;
    });
  const sizes = new WeakMap();

  function recolor(rules) {
    for (const rule of rules) {
      if (rule.style) {
        const before = rule.style.cssText;
        const after = gold(before);
        if (after !== before) rule.style.cssText = after;
      }
      if (rule.cssRules) recolor(rule.cssRules);
    }
  }

  return () => {
    for (const sheet of document.styleSheets) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        continue; // cross-origin sheet
      }
      if (sizes.get(sheet) === rules.length) continue;
      sizes.set(sheet, rules.length);
      recolor(rules);
    }
    for (const element of document.querySelectorAll('[style*="rgb"], [style*="#"]')) {
      const before = element.getAttribute("style");
      const after = gold(before);
      if (after !== before) element.setAttribute("style", after);
    }
  };
}
