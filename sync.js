/* Google sign-in + sync, with no server of our own.
   The list, API keys and dismissed franchises are stored as one JSON file in the signed-in user's
   hidden Google Drive "appDataFolder". Only this app (this OAuth client ID) can read it.

   Scopes: drive.appdata (private app folder), openid + email (to show who is signed in).

   Sync rules (see syncNow):
   - Nothing online yet: upload what is on this device.
   - Online copy changed and this device has no unsynced edits: take the online copy.
   - First sign-in on a device, or both sides changed: merge by title, then upload.
   - Only this device changed: upload. */
(function () {
  var CFG = window.WATCHLIST_SYNC || {};
  var CLIENT_ID = (CFG.googleClientId || '').trim();
  var SCOPE = 'https://www.googleapis.com/auth/drive.appdata openid email';
  var FILE = 'watchlist-sync.json';
  var META = 'sync-meta', TOKEN = 'g-token';
  var LIST_KEY = 'watchlist-sorter-v2', DISMISS_KEY = 'dismissed-colls', KEY_IDS = ['tmdb-key', 'omdb-key'];

  var available = !!CLIENT_ID && /^https?:$/.test(location.protocol);
  var state = { status: 'out', msg: '' };   // status: out | busy | ok | reauth | error
  var tokenClient = null, gisPromise = null, pushTimer = null, running = false, again = false, version = 0;

  // ---------- small helpers ----------
  function rd(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function wr(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function meta() { try { return JSON.parse(rd(META)) || {}; } catch (e) { return {}; } }
  function setMeta(m) { wr(META, JSON.stringify(m)); }
  function norm(t) { return String(t || '').toLowerCase().replace(/\(anime\)/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').replace(/^the /, '').trim(); }
  function rev() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  // ---------- local data <-> document ----------
  function readLocal() {
    var list = {}; try { list = JSON.parse(rd(LIST_KEY)) || {}; } catch (e) {}
    var dis = []; try { dis = JSON.parse(rd(DISMISS_KEY)) || []; } catch (e) {}
    var keys = {}; KEY_IDS.forEach(function (k) { var v = (rd(k) || '').trim(); if (v) keys[k] = v; });
    var items = Array.isArray(list.items) ? list.items : [];
    return { items: items, seq: list.seq || items.length, keys: keys, dismissed: Array.isArray(dis) ? dis : [] };
  }
  function isEmpty(d) { return !d.items.length && !Object.keys(d.keys).length && !d.dismissed.length; }
  function writeLocal(d) {
    wr(LIST_KEY, JSON.stringify({ items: d.items, seq: d.seq }));
    wr(DISMISS_KEY, JSON.stringify(d.dismissed || []));
    KEY_IDS.forEach(function (k) { wr(k, d.keys && d.keys[k] ? d.keys[k] : null); });
    window.dispatchEvent(new Event('wl-remote-applied'));
  }
  function toDoc(d) { return { v: 1, rev: rev(), savedAt: new Date().toISOString(), items: d.items, seq: d.seq, keys: d.keys, dismissed: d.dismissed }; }
  function fromDoc(doc) {
    var items = Array.isArray(doc.items) ? doc.items : [];
    var seq = doc.seq || 0; items.forEach(function (i) { if (i.id > seq) seq = i.id; });
    return { items: items, seq: seq, keys: doc.keys || {}, dismissed: Array.isArray(doc.dismissed) ? doc.dismissed : [] };
  }

  // Merge two copies by title. A title deleted on one side comes back, so we only merge on first sign-in or a real conflict.
  function merge(local, remote) {
    var out = { items: remote.items.map(function (i) { return Object.assign({}, i); }), seq: Math.max(remote.seq, local.seq), keys: {}, dismissed: [] };
    var byKey = {}; out.items.forEach(function (i) { byKey[norm(i.title)] = i; });
    local.items.forEach(function (l) {
      var k = norm(l.title), r = byKey[k];
      if (r) {
        r.done = !!(r.done || l.done); r.rating = Math.max(r.rating || 0, l.rating || 0);
        r.date = r.date || l.date; r.plat = r.plat || l.plat; r.note = r.note || l.note;
        if (!(r.score && r.score.v) && l.score) r.score = l.score;
        ['genres', 'streams', 'ref', 'metaAt', 'metaRegion', 'addedAt', 'scanAt', 'poster', 'posterManual', 'overview', 'metaKeyless'].forEach(function (f) { if (r[f] == null && l[f] != null) r[f] = l[f]; });
      } else {
        var n = Object.assign({}, l); n.id = ++out.seq; out.items.push(n); byKey[k] = n;
      }
    });
    out.items.forEach(function (i) { if (i.id > out.seq) out.seq = i.id; });
    KEY_IDS.forEach(function (k) { var v = local.keys[k] || remote.keys[k]; if (v) out.keys[k] = v; });
    out.dismissed = remote.dismissed.concat(local.dismissed.filter(function (x) { return remote.dismissed.indexOf(x) < 0; }));
    return out;
  }

  // ---------- Google token ----------
  function loadGis() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    if (gisPromise) return gisPromise;
    gisPromise = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () { res(); }; s.onerror = function () { gisPromise = null; rej(new Error('Could not load Google sign-in. Check your connection.')); };
      document.head.appendChild(s);
    });
    return gisPromise;
  }
  function getToken() {
    try { var t = JSON.parse(sessionStorage.getItem(TOKEN)); if (t && t.exp > Date.now() + 30000) return t.t; } catch (e) {}
    return null;
  }
  function setToken(t, secs) { try { sessionStorage.setItem(TOKEN, JSON.stringify({ t: t, exp: Date.now() + (secs || 3600) * 1000 })); } catch (e) {} }
  function dropToken() { try { sessionStorage.removeItem(TOKEN); } catch (e) {} }

  function requestToken(interactive) {
    return loadGis().then(function () {
      return new Promise(function (res, rej) {
        var m = meta();
        tokenClient = google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID, scope: SCOPE, login_hint: m.email || undefined,
          callback: function (r) { if (r.error || !r.access_token) rej(new Error(r.error_description || r.error || 'Sign-in was cancelled.')); else { setToken(r.access_token, +r.expires_in); res(r.access_token); } },
          error_callback: function (e) { rej(new Error(e && e.type === 'popup_closed' ? 'Sign-in was cancelled.' : e && e.type === 'popup_failed_to_open' ? 'The sign-in window was blocked. Allow pop-ups and try again.' : 'Sign-in failed.')); }
        });
        tokenClient.requestAccessToken({ prompt: interactive && !m.email ? 'select_account' : '' });
      });
    });
  }

  // ---------- Drive calls ----------
  function api(url, opt) {
    var tok = getToken();
    if (!tok) return Promise.reject(Object.assign(new Error('reauth'), { reauth: true }));
    opt = opt || {}; opt.headers = Object.assign({ Authorization: 'Bearer ' + tok }, opt.headers || {});
    return fetch(url, opt).then(function (r) {
      if (r.status === 401) { dropToken(); throw Object.assign(new Error('reauth'), { reauth: true }); }
      if (!r.ok) throw new Error('Google Drive said ' + r.status + '.');
      return r;
    });
  }
  function findFile() {
    return api('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=1&fields=files(id)&q=' + encodeURIComponent("name='" + FILE + "' and trashed=false"))
      .then(function (r) { return r.json(); }).then(function (j) { return j.files && j.files[0] ? j.files[0].id : null; });
  }
  function download(id) { return api('https://www.googleapis.com/drive/v3/files/' + id + '?alt=media').then(function (r) { return r.json(); }); }
  function upload(id, doc) {
    var body = JSON.stringify(doc);
    if (id) return api('https://www.googleapis.com/upload/drive/v3/files/' + id + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: body }).then(function () { return id; });
    var b = 'wlsync' + rev(), md = JSON.stringify({ name: FILE, parents: ['appDataFolder'], mimeType: 'application/json' });
    var multi = '--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + md + '\r\n--' + b + '\r\nContent-Type: application/json\r\n\r\n' + body + '\r\n--' + b + '--';
    return api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: multi })
      .then(function (r) { return r.json(); }).then(function (j) { return j.id; });
  }

  // ---------- the sync ----------
  function syncNow() {
    if (!available) return Promise.resolve();
    if (running) { again = true; return Promise.resolve(); }
    if (!getToken()) { setState('reauth', ''); return Promise.resolve(); }
    running = true; setState('busy', 'Syncing...');
    var startVersion = version, m = meta(), fileId = null, local = readLocal();
    return findFile().then(function (id) {
      fileId = id;
      return id ? download(id) : null;
    }).then(function (doc) {
      var result;
      if (!doc) { result = { push: local, apply: false }; }
      else {
        var remote = fromDoc(doc);
        if (doc.rev === m.lastRev) result = m.dirty ? { push: local, apply: false } : { done: true };
        else if (m.lastRev && !m.dirty) result = { push: remote, apply: true, keepRev: doc.rev, reuse: true };
        else if (isEmpty(local)) result = { push: remote, apply: true, keepRev: doc.rev, reuse: true };
        else { var mg = merge(local, remote); result = { push: mg, apply: true }; }
      }
      if (result.done) return m.lastRev;
      if (result.apply) writeLocal(result.push);
      if (result.reuse) return result.keepRev;   // adopted the online copy as is, nothing to upload
      var d = toDoc(result.push);
      return upload(fileId, d).then(function () { return d.rev; });
    }).then(function (newRev) {
      var m2 = meta(); m2.lastRev = newRev; m2.dirty = version !== startVersion; m2.lastSync = Date.now(); setMeta(m2);
      running = false; setState('ok', '');
      if (again || version !== startVersion) { again = false; schedule(); }
    }).catch(function (e) {
      running = false;
      if (e && e.reauth) setState('reauth', ''); else setState('error', (e && e.message) || 'Could not sync.');
    });
  }
  function schedule() { clearTimeout(pushTimer); pushTimer = setTimeout(syncNow, 1500); }

  // Called by the pages after any change to the list, keys or dismissed franchises.
  function touch() {
    version++;
    var m = meta(); if (!m.email) return;       // not signed in: nothing to do
    m.dirty = true; setMeta(m);
    if (getToken()) schedule(); else setState('reauth', '');
  }

  function afterToken() {
    return api('https://www.googleapis.com/oauth2/v3/userinfo').then(function (r) { return r.json(); }).then(function (u) {
      var m = meta(); m.email = u.email || m.email || 'Google account'; setMeta(m);
      return syncNow();
    });
  }
  function signIn() {
    if (!available) return Promise.resolve();
    setState('busy', 'Signing in...');
    return requestToken(true).then(afterToken).catch(function (e) {
      var m = meta(); setState(m.email ? 'reauth' : 'out', ''); if (e && e.message) flash(e.message);
    });
  }
  function signOut() {
    var tok = getToken(), done = function () {
      dropToken(); setMeta({}); setState('out', '');
    };
    if (tok && window.google && google.accounts && google.accounts.oauth2) { try { google.accounts.oauth2.revoke(tok, done); return; } catch (e) {} }
    done();
  }

  // ---------- account button ----------
  var host = null, msgTimer = null, flashMsg = '';
  function flash(t) { flashMsg = t; render(); clearTimeout(msgTimer); msgTimer = setTimeout(function () { flashMsg = ''; render(); }, 6000); }
  function setState(status, msg) { state = { status: status, msg: msg }; render(); }
  function mk(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  var G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.3 5.7c4.3-4 6.7-9.8 6.7-17.4z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.6 2.3-8.6 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';

  function render() {
    if (!host) return;
    host.textContent = '';
    var m = meta();
    if (!m.email) {
      var b = mk('button', 'gbtn'); b.type = 'button'; b.innerHTML = G + '<span>Sign in with Google</span>';
      b.disabled = state.status === 'busy';
      if (state.status === 'busy') b.lastChild.textContent = 'Signing in...';
      b.addEventListener('click', signIn); host.appendChild(b);
      if (flashMsg) host.appendChild(mk('p', 'acct-flash', flashMsg));
      return;
    }
    var det = mk('details', 'acct-menu'), sum = mk('summary', 'acct-chip');
    sum.setAttribute('aria-label', 'Account: ' + m.email);
    sum.appendChild(mk('span', 'acct-avatar', m.email.charAt(0).toUpperCase()));
    var label = state.status === 'busy' ? 'Syncing...' : state.status === 'reauth' ? 'Reconnect' : state.status === 'error' ? 'Sync problem' : 'Synced';
    sum.appendChild(mk('span', 'acct-state ' + state.status, label));
    det.appendChild(sum);
    var pop = mk('div', 'acct-pop');
    pop.appendChild(mk('p', 'acct-mail', m.email));
    var line = state.status === 'error' ? state.msg : state.status === 'reauth' ? 'Your Google session ended. Reconnect to keep syncing.' :
      m.lastSync ? 'Last synced ' + new Date(m.lastSync).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '.' : '';
    if (flashMsg) line = flashMsg;
    if (line) pop.appendChild(mk('p', 'note', line));
    var row = mk('div', 'acct-row');
    if (state.status === 'reauth') {
      var rc = mk('button', 'primary', 'Reconnect'); rc.type = 'button';
      rc.addEventListener('click', function () { setState('busy', ''); requestToken(true).then(afterToken).catch(function (e) { setState('reauth', ''); flash(e.message); }); });
      row.appendChild(rc);
    } else {
      var sn = mk('button', '', 'Sync now'); sn.type = 'button'; sn.disabled = state.status === 'busy';
      sn.addEventListener('click', function () { syncNow(); }); row.appendChild(sn);
    }
    var so = mk('button', '', 'Sign out'); so.type = 'button'; so.addEventListener('click', function () { det.open = false; signOut(); });
    row.appendChild(so); pop.appendChild(row);
    pop.appendChild(mk('p', 'note', 'Signing out keeps the list on this device.'));
    det.appendChild(pop); host.appendChild(det);
    det.addEventListener('toggle', function () {   // phones: popup is fixed to the screen, so place it under the chip
      if (det.open && window.matchMedia('(max-width: 560px)').matches) pop.style.top = (sum.getBoundingClientRect().bottom + 8) + 'px'; else pop.style.top = '';
    });
    if (flashMsg || state.status === 'reauth' || state.status === 'error') { /* keep menu closed; the chip colour shows the problem */ }
  }
  document.addEventListener('click', function (e) { var d = host && host.querySelector('details[open]'); if (d && !d.contains(e.target)) d.open = false; });

  function init() {
    host = document.getElementById('acct');
    document.querySelectorAll('[data-needs-sync]').forEach(function (n) { n.hidden = !available; });
    if (!available) { if (host) host.hidden = true; return; }
    var m = meta();
    state = { status: m.email ? 'reauth' : 'out', msg: '' };
    render();
    if (m.email) { if (getToken()) syncNow(); }   // new page in the same tab: pull the latest straight away
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.Sync = { available: available, touch: touch, signIn: signIn, syncNow: syncNow, signOut: signOut, merge: merge, _norm: norm };
})();
