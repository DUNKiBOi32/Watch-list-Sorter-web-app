/* Theme: "light" or "dark", defaulting to OS preference on first load.
   Stored under localStorage "theme" when explicitly toggled.
   Loaded in <head> so the right theme is set before the first paint. */
(function () {
  var KEY = 'theme', root = document.documentElement, mq = window.matchMedia('(prefers-color-scheme: dark)');
  function stored() { try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : null; } catch (e) { return null; } }
  function current() { return stored() || (mq.matches ? 'dark' : 'light'); }
  function apply() {
    var t = current();
    root.setAttribute('data-theme', t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'dark' ? '#0b0e14' : '#f5f6fb');
    document.querySelectorAll('.theme-switch button').forEach(function (b) {
      var next = t === 'dark' ? 'light' : 'dark';
      var lbl = 'Switch to ' + next + ' theme';
      b.setAttribute('aria-label', lbl);
      b.title = lbl;
      b.setAttribute('aria-pressed', String(t === 'dark'));
    });
  }
  apply();
  function onSystemChange() { if (!stored()) apply(); }
  if (mq.addEventListener) mq.addEventListener('change', onSystemChange); else if (mq.addListener) mq.addListener(onSystemChange);
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(); });

  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></g>' +
    '<g class="moon"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></g>' +
    '</svg>';

  function build() {
    document.querySelectorAll('.theme-switch').forEach(function (box) {
      box.textContent = '';
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'theme-toggle';
      b.innerHTML = SVG;
      b.addEventListener('click', function () {
        var next = current() === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(KEY, next); } catch (e) {}
        b.classList.add('anim');
        apply();
      });
      box.appendChild(b);
    });
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
