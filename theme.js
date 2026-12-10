/* Theme: "light", "dark", or "system" (follow the OS). Stored under localStorage "theme".
   Loaded in <head> so the right theme is set before the first paint. */
(function () {
  var KEY = 'theme', root = document.documentElement, mq = window.matchMedia('(prefers-color-scheme: dark)');
  function stored() { try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'system'; } catch (e) { return 'system'; } }
  function apply() {
    var pref = stored(), t = pref === 'system' ? (mq.matches ? 'dark' : 'light') : pref;
    root.setAttribute('data-theme', t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'dark' ? '#0b0e14' : '#f5f6fb');
    document.querySelectorAll('.theme-switch button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === pref)); });
  }
  apply();
  if (mq.addEventListener) mq.addEventListener('change', apply); else if (mq.addListener) mq.addListener(apply);
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(); });

  var ICONS = {
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    system: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    dark: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'
  };
  var LABELS = { light: 'Light theme', system: 'Match system theme', dark: 'Dark theme' };
  function build() {
    document.querySelectorAll('.theme-switch').forEach(function (box) {
      box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Colour theme'); box.textContent = '';
      ['light', 'system', 'dark'].forEach(function (mode) {
        var b = document.createElement('button'); b.type = 'button'; b.dataset.mode = mode; b.title = LABELS[mode]; b.setAttribute('aria-label', LABELS[mode]);
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[mode] + '</svg>';
        b.addEventListener('click', function () {
          try { if (mode === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, mode); } catch (e) {}
          apply();
        });
        box.appendChild(b);
      });
    });
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
