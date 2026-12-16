/* NUMA UK – cloud layer: API access, secure sign-in, cloud backup/sync, content packs,
 * file saving on Android. Loaded before the main app script. The app works fully offline;
 * this layer only adds online features when signed in and connected. No API key here. */
(function () {
  'use strict';
  var LS_TOKEN = 'numa_cloud_token', LS_USER = 'numa_cloud_user', LS_META = 'numa_sync_meta', LS_DEVICE = 'numa_device_id', LS_CONTENT = 'numa_content_v1';
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function lsJson(k, d) { try { return JSON.parse(ls(k) || '') || d; } catch (e) { return d; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function app() { return window.NumaApp; }
  function ml() { return app() && app().data && app().data.lang === 'ml'; }
  function L(en, mal) { return ml() ? mal : en; }

  function isAndroid() { return !!window.NumaAndroid; }
  function apiBase() {
    try { if (isAndroid() && window.NumaAndroid.getApiBase) return String(window.NumaAndroid.getApiBase() || '').replace(/\/$/, ''); } catch (e) { }
    return String((window.NUMA_CONFIG && window.NUMA_CONFIG.apiBase) || '').replace(/\/$/, '');
  }
  function deviceId() { var d = ls(LS_DEVICE); if (!d) { d = 'd_' + Math.random().toString(36).slice(2) + Date.now().toString(36); ls(LS_DEVICE, d); } return d; }
  function token() { return ls(LS_TOKEN) || ''; }
  function user() { return lsJson(LS_USER, null); }
  function signedIn() { return !!token(); }
  function clearSession() { ls(LS_TOKEN, null); ls(LS_USER, null); window.__numaAiLogged = false; }

  // fetch wrapper: base URL (Android), bearer token, timeout, friendly offline errors.
  async function api(path, opts) {
    opts = opts || {};
    var ctrl = new AbortController();
    var ms = opts.timeout || (path.indexOf('/quiz/generate') >= 0 ? 200000 : 30000);
    var timer = setTimeout(function () { ctrl.abort(); }, ms);
    var headers = Object.assign({}, opts.headers || {});
    if (token()) headers.Authorization = 'Bearer ' + token();
    try {
      var r = await fetch(apiBase() + path, { method: opts.method || 'GET', headers: headers, body: opts.body, signal: ctrl.signal, credentials: 'omit', cache: 'no-store' });
      if (r.status === 401 && token() && path !== '/api/login') clearSession();
      return r;
    } catch (e) {
      if (e && e.name === 'AbortError') throw new Error(L('The server took too long. Please try again.', 'സെർവർ മറുപടി വൈകി. വീണ്ടും ശ്രമിക്കൂ.'));
      if (!apiBase() && location.protocol === 'file:') throw new Error('Open the deployed app, not the downloaded HTML file.');
      throw new Error(navigator.onLine === false ? L('You are offline. Offline features still work.', 'ഇന്റർനെറ്റ് ഇല്ല. ഓഫ്‌ലൈൻ സൗകര്യങ്ങൾ ഉപയോഗിക്കാം.') : L('Cannot reach NUMA cloud. Check the internet connection.', 'NUMA cloud-ലേക്ക് എത്താൻ കഴിയുന്നില്ല. ഇന്റർനെറ്റ് പരിശോധിക്കൂ.'));
    } finally { clearTimeout(timer); }
  }
  async function json(path, opts) {
    var r = await api(path, opts); var j = {};
    try { j = await r.json(); } catch (e) { }
    if (!r.ok) { var err = new Error(j.error || ('Request failed (' + r.status + ')')); err.status = r.status; err.data = j; throw err; }
    return j;
  }
  function jsonBody(method, obj) { return { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) }; }

  async function login(username, password) {
    var j = await json('/api/login', jsonBody('POST', { username: username, password: password }));
    ls(LS_TOKEN, j.token); ls(LS_USER, JSON.stringify(j.user)); window.__numaAiLogged = true;
    try { await syncAfterLogin(); } catch (e) { toast(e.message); }
    return j.user;
  }
  async function logout() {
    try { if (signedIn()) await api('/api/logout', { method: 'POST' }); } catch (e) { }
    clearSession();
    var m = meta(); m.version = 0; m.conflict = null; saveMeta(m);
  }

  // ---------------- cloud backup / sync ----------------
  function meta() { return lsJson(LS_META, { version: 0, dirty: false, lastSyncAt: null, auto: true, conflict: null }); }
  function saveMeta(m) { ls(LS_META, JSON.stringify(m)); }
  var pushTimer = null, syncing = false;
  function changed() {
    var m = meta(); if (!m.dirty) { m.dirty = true; saveMeta(m); }
    if (signedIn() && m.auto !== false && !m.conflict) { clearTimeout(pushTimer); pushTimer = setTimeout(function () { push(false).catch(function () { }); }, 15000); }
  }
  async function push(force) {
    if (!signedIn() || syncing) return;
    syncing = true;
    var m = meta();
    try {
      var r = await json('/api/sync', jsonBody('PUT', { baseVersion: m.version, payload: app().snapshot(), deviceId: deviceId(), force: !!force }));
      m.version = r.version; m.dirty = false; m.conflict = null; m.lastSyncAt = new Date().toISOString(); saveMeta(m);
      refreshCloudPage();
      return r;
    } catch (e) {
      if (e.status === 409) { m.conflict = e.data || { conflict: true }; saveMeta(m); toast(L('Cloud backup changed on another device. Open Cloud account to choose which copy to keep.', 'മറ്റൊരു ഉപകരണത്തിൽ backup മാറ്റിയിട്ടുണ്ട്. Cloud account തുറന്ന് ഏത് പകർപ്പ് വേണമെന്ന് തിരഞ്ഞെടുക്കൂ.')); refreshCloudPage(); }
      throw e;
    } finally { syncing = false; }
  }
  async function pull() {
    var r = await json('/api/sync');
    if (!r.version || !r.payload) throw new Error(L('There is no cloud backup yet.', 'ഇതുവരെ cloud backup ഇല്ല.'));
    app().replaceAll(r.payload.world, r.payload.school);
    var m = meta(); m.version = r.version; m.dirty = false; m.conflict = null; m.lastSyncAt = new Date().toISOString(); saveMeta(m);
    return r;
  }
  function localHasData() { var d = app().data; return (d.diary && d.diary.length) || d.stars > 0 || (d.tasks && d.tasks.length) || (d.goals && d.goals.length); }
  async function syncAfterLogin() {
    var r = await json('/api/sync'), m = meta();
    if (!r.version) { await push(true); return; }
    if (r.version === m.version && !m.dirty) return;
    if (m.version === 0 && localHasData()) { m.conflict = { conflict: true, serverVersion: r.version, serverUpdatedAt: r.updatedAt }; saveMeta(m); return; }
    if (r.version > m.version && !m.dirty) { await pull(); toast(L('Your data was restored from the cloud.', 'Cloud-ൽ നിന്ന് ഡാറ്റ തിരികെ ലഭിച്ചു.')); return; }
    if (r.version === m.version && m.dirty) { await push(false); return; }
    m.conflict = { conflict: true, serverVersion: r.version, serverUpdatedAt: r.updatedAt }; saveMeta(m);
  }
  async function autoSyncOnStart() {
    if (!signedIn() || navigator.onLine === false) return;
    try { await syncAfterLogin(); } catch (e) { /* offline or server down: try later */ }
  }

  // ---------------- content packs (new learning content, cached offline) ----------------
  function packs() { return lsJson(LS_CONTENT, { packs: {} }); }
  async function downloadPack(id) {
    var j = await json('/api/content/' + encodeURIComponent(id));
    var c = packs(); c.packs[id] = j.pack; ls(LS_CONTENT, JSON.stringify(c));
    toast(L('Downloaded – available offline.', 'ഡൗൺലോഡ് ചെയ്തു – ഓഫ്‌ലൈനിലും ലഭ്യം.'));
  }

  // ---------------- saving files (Android has no browser downloads) ----------------
  function saveFile(name, mime, text) {
    if (isAndroid() && window.NumaAndroid.saveFile) { window.NumaAndroid.saveFile(name, mime, text); return; }
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: mime }));
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1500);
  }

  function toast(msg) {
    var t = document.getElementById('numaToast');
    if (!t) { t = document.createElement('div'); t.id = 'numaToast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.className = 'show'; clearTimeout(t._h); t._h = setTimeout(function () { t.className = ''; }, 4200);
  }

  // ---------------- "Cloud account & backup" page ----------------
  var cloudMsg = '', snapshotsCache = null, packList = null;
  function refreshCloudPage() { if (app() && app().subpage() === 'cloud') app().render(); }
  function fmt(d) { try { return d ? new Date(d).toLocaleString() : '—'; } catch (e) { return d || '—'; } }
  function page() {
    var u = user(), m = meta(), online = navigator.onLine !== false;
    var h = '<button class="btn secondary smallbtn" onclick="NumaApp.go(\'\')">← ' + L('Back', 'തിരികെ') + '</button>';
    h += '<div class="card hero-card" style="margin-top:12px"><h2 style="margin:0 0 6px">☁️ ' + L('Cloud account & backup', 'Cloud അക്കൗണ്ടും ബാക്കപ്പും') + '</h2><p class="muted small">' + L('Everything works offline on this phone. Sign in to use AI features and to back up your diary, progress and saved papers safely.', 'എല്ലാം ഈ ഫോണിൽ ഓഫ്‌ലൈനായി പ്രവർത്തിക്കും. AI സൗകര്യങ്ങൾക്കും ഡയറി, പുരോഗതി, സേവ് ചെയ്ത ചോദ്യപേപ്പറുകൾ എന്നിവ സുരക്ഷിതമായി backup ചെയ്യാനും sign in ചെയ്യൂ.') + '</p><span class="tag">' + (online ? '● Online' : '○ Offline') + '</span></div>';
    if (!u) {
      h += '<div class="card"><h3>🔐 ' + L('Sign in', 'സൈൻ ഇൻ') + '</h3><p class="muted small">' + L('Use the account your parent created.', 'രക്ഷിതാവ് ഉണ്ടാക്കിയ അക്കൗണ്ട് ഉപയോഗിക്കൂ.') + '</p><div class="field"><label>' + L('Username', 'യൂസർനെയിം') + '</label><input id="cloudUser" autocomplete="username" autocapitalize="none"></div><div class="field"><label>' + L('Password', 'പാസ്‌വേഡ്') + '</label><input id="cloudPass" type="password" autocomplete="current-password"></div><button class="btn" onclick="NumaCloud.uiLogin()">' + L('Sign in securely', 'സുരക്ഷിതമായി സൈൻ ഇൻ') + '</button></div>';
    } else {
      h += '<div class="card"><h3>👤 ' + esc(u.displayName || u.username) + ' <span class="tag">' + esc(u.role) + '</span></h3><div class="btnrow"><button class="btn secondary smallbtn" onclick="NumaCloud.uiLogout()">' + L('Sign out', 'സൈൻ ഔട്ട്') + '</button></div></div>';
      if (m.conflict) {
        h += '<div class="card" style="border-color:#e68e91"><h3>⚠️ ' + L('Two different copies found', 'രണ്ട് വ്യത്യസ്ത പകർപ്പുകൾ') + '</h3><p class="small">' + L('The cloud backup (saved ' + fmt(m.conflict.serverUpdatedAt) + ') is different from the data on this phone. Choose which one to keep. The other one stays in the cloud history.', 'Cloud backup (' + fmt(m.conflict.serverUpdatedAt) + ') ഈ ഫോണിലെ ഡാറ്റയിൽ നിന്ന് വ്യത്യസ്തമാണ്. ഏത് വേണമെന്ന് തിരഞ്ഞെടുക്കൂ. മറ്റേത് cloud history-യിൽ ഉണ്ടാകും.') + '</p><div class="btnrow"><button class="btn" onclick="NumaCloud.uiKeepPhone()">' + L('Keep this phone’s data', 'ഈ ഫോണിലെ ഡാറ്റ') + '</button><button class="btn secondary" onclick="NumaCloud.uiUseCloud()">' + L('Use the cloud copy', 'Cloud പകർപ്പ്') + '</button></div></div>';
      }
      h += '<div class="card"><h3>🔄 ' + L('Backup & sync', 'ബാക്കപ്പ് & സിങ്ക്') + '</h3><p class="small">' + L('Last backup', 'അവസാന ബാക്കപ്പ്') + ': <b>' + fmt(m.lastSyncAt) + '</b> · ' + L('Cloud version', 'പതിപ്പ്') + ' ' + m.version + (m.dirty ? ' · <span class="tag">' + L('changes not yet backed up', 'ബാക്കപ്പ് ചെയ്യാത്ത മാറ്റങ്ങൾ') + '</span>' : '') + '</p>' +
        '<label class="checkrow"><input type="checkbox" ' + (m.auto !== false ? 'checked' : '') + ' onchange="NumaCloud.setAuto(this.checked)"><span>' + L('Back up automatically when online', 'ഓൺലൈനിൽ ആയിരിക്കുമ്പോൾ സ്വയം ബാക്കപ്പ്') + '</span></label>' +
        '<div class="btnrow"><button class="btn" onclick="NumaCloud.uiBackup()">' + L('Back up now', 'ഇപ്പോൾ ബാക്കപ്പ്') + '</button><button class="btn secondary" onclick="NumaCloud.uiSnapshots()">' + L('Restore an older backup', 'പഴയ ബാക്കപ്പ് തിരികെ') + '</button></div>';
      if (snapshotsCache) h += snapshotsCache.length ? snapshotsCache.map(function (s) { return '<div class="listitem"><span>v' + s.version + ' · ' + fmt(s.updatedAt) + ' · ' + s.diaryEntries + ' diary · ⭐' + s.stars + '</span><button class="btn secondary smallbtn" onclick="NumaCloud.uiRestore(' + s.version + ')">' + L('Restore', 'തിരികെ') + '</button></div>'; }).join('') : '<p class="muted small">' + L('No cloud backups yet.', 'ഇതുവരെ ബാക്കപ്പ് ഇല്ല.') + '</p>';
      h += '</div>';
      h += '<div class="card"><h3>📦 ' + L('New learning content', 'പുതിയ പഠന ഉള്ളടക്കം') + '</h3><p class="muted small">' + L('Download packs once; they then work offline in Learning Worlds.', 'ഒരിക്കൽ ഡൗൺലോഡ് ചെയ്താൽ പഠനലോകത്തിൽ ഓഫ്‌ലൈനായി കാണാം.') + '</p><button class="btn secondary smallbtn" onclick="NumaCloud.uiPacks()">' + L('Check for content', 'ഉള്ളടക്കം പരിശോധിക്കുക') + '</button>';
      if (packList) h += packList.length ? packList.map(function (p) { var have = packs().packs[p.id]; return '<div class="listitem"><span><b>' + esc(p.title) + '</b><br><small class="muted">' + esc(p.description) + '</small></span><button class="btn ' + (have ? 'secondary ' : '') + 'smallbtn" onclick="NumaCloud.uiDownload(\'' + esc(p.id) + '\')">' + (have ? '✓ ' + L('Update', 'പുതുക്കുക') : L('Download', 'ഡൗൺലോഡ്')) + '</button></div>'; }).join('') : '<p class="muted small">' + L('No new content packs yet.', 'പുതിയ ഉള്ളടക്കം ഇല്ല.') + '</p>';
      h += '</div>';
      h += '<div class="card"><h3>🔑 ' + L('Change password', 'പാസ്‌വേഡ് മാറ്റുക') + '</h3><div class="field"><label>' + L('Current password', 'ഇപ്പോഴത്തെ പാസ്‌വേഡ്') + '</label><input id="pwOld" type="password" autocomplete="current-password"></div><div class="field"><label>' + L('New password (8+ characters)', 'പുതിയ പാസ്‌വേഡ് (8+ അക്ഷരം)') + '</label><input id="pwNew" type="password" autocomplete="new-password"></div><button class="btn secondary" onclick="NumaCloud.uiPassword()">' + L('Change', 'മാറ്റുക') + '</button></div>';
      if (u.role === 'parent') h += '<div class="card"><h3>👨‍👩‍👧 ' + L('Parent: add a child account', 'രക്ഷിതാവ്: കുട്ടിയുടെ അക്കൗണ്ട്') + '</h3><div class="field"><label>Username</label><input id="newChildUser" autocapitalize="none" placeholder="numa"></div><div class="field"><label>Password</label><input id="newChildPass" type="password" autocomplete="new-password"></div><button class="btn secondary" onclick="NumaCloud.uiAddChild()">' + L('Create account', 'അക്കൗണ്ട് ഉണ്ടാക്കുക') + '</button></div>';
    }
    h += '<div class="ai-status" id="cloudMsg" aria-live="polite">' + esc(cloudMsg) + '</div>';
    h += '<div class="notice small">' + L('Privacy: backups are sent over HTTPS to your family’s own NUMA server and are visible only to the signed-in account. The OpenAI key stays on the server and is never inside this app.', 'സ്വകാര്യത: ബാക്കപ്പ് HTTPS വഴി നിങ്ങളുടെ കുടുംബത്തിന്റെ NUMA സെർവറിലേക്ക് മാത്രം പോകുന്നു; സൈൻ ഇൻ ചെയ്ത അക്കൗണ്ടിന് മാത്രം കാണാം. OpenAI key സെർവറിൽ മാത്രം; ഈ ആപ്പിൽ ഇല്ല.') + '</div>';
    return h;
  }
  function setMsg(m) { cloudMsg = m; var el = document.getElementById('cloudMsg'); if (el) el.textContent = m; }
  async function guard(fn) { try { setMsg('…'); await fn(); } catch (e) { setMsg(e.message); } }
  var ui = {
    uiLogin: function () { return guard(async function () { var u = (document.getElementById('cloudUser') || {}).value, p = (document.getElementById('cloudPass') || {}).value; if (!u || !p) throw new Error(L('Enter username and password.', 'യൂസർനെയിമും പാസ്‌വേഡും നൽകൂ.')); await login(u.trim(), p); cloudMsg = L('Signed in.', 'സൈൻ ഇൻ ചെയ്തു.'); app().render(); }); },
    uiLogout: function () { return guard(async function () { await logout(); snapshotsCache = null; packList = null; cloudMsg = L('Signed out. Your data stays on this phone.', 'സൈൻ ഔട്ട് ചെയ്തു. ഡാറ്റ ഈ ഫോണിൽ തുടരും.'); app().render(); }); },
    uiBackup: function () { return guard(async function () { await push(false); setMsg(L('Backed up ✓', 'ബാക്കപ്പ് ചെയ്തു ✓')); }); },
    uiKeepPhone: function () { return guard(async function () { await push(true); cloudMsg = L('This phone’s data is now the cloud backup.', 'ഈ ഫോണിലെ ഡാറ്റ ഇപ്പോൾ cloud backup ആണ്.'); app().render(); }); },
    uiUseCloud: function () { return guard(async function () { if (!confirm(L('Replace the data on this phone with the cloud copy?', 'ഈ ഫോണിലെ ഡാറ്റ cloud പകർപ്പ് കൊണ്ട് മാറ്റട്ടേ?'))) return setMsg(''); await pull(); cloudMsg = L('Cloud copy restored.', 'Cloud പകർപ്പ് തിരികെ ലഭിച്ചു.'); app().render(); }); },
    uiSnapshots: function () { return guard(async function () { snapshotsCache = (await json('/api/sync/snapshots')).snapshots; cloudMsg = ''; app().render(); }); },
    uiRestore: function (v) { return guard(async function () { if (!confirm(L('Restore backup version ' + v + '? The current data will be replaced (it stays in history once backed up).', 'പതിപ്പ് ' + v + ' തിരികെ കൊണ്ടുവരട്ടേ?'))) return setMsg(''); var s = await json('/api/sync/snapshots/' + v); app().replaceAll(s.payload.world, s.payload.school); var m = meta(); m.dirty = true; saveMeta(m); await push(true); cloudMsg = L('Restored version ' + v + '.', 'പതിപ്പ് ' + v + ' തിരികെ കൊണ്ടുവന്നു.'); app().render(); }); },
    uiPacks: function () { return guard(async function () { packList = (await json('/api/content')).packs; cloudMsg = ''; app().render(); }); },
    uiDownload: function (id) { return guard(async function () { await downloadPack(id); cloudMsg = ''; app().render(); }); },
    uiPassword: function () { return guard(async function () { var j = await json('/api/account/password', jsonBody('POST', { currentPassword: document.getElementById('pwOld').value, newPassword: document.getElementById('pwNew').value })); clearSession(); cloudMsg = j.message; app().render(); }); },
    uiAddChild: function () { return guard(async function () { var j = await json('/api/admin/users', jsonBody('POST', { username: document.getElementById('newChildUser').value, password: document.getElementById('newChildPass').value, role: 'child' })); setMsg(L('Created account: ', 'അക്കൗണ്ട് ഉണ്ടാക്കി: ') + j.user.username); }); },
    setAuto: function (on) { var m = meta(); m.auto = !!on; saveMeta(m); if (on) changed(); }
  };

  window.addEventListener('online', function () { var m = meta(); if (signedIn() && m.dirty && m.auto !== false && !m.conflict) push(false).catch(function () { }); });

  window.NumaCloud = Object.assign({ api: api, json: json, login: login, logout: logout, signedIn: signedIn, user: user, changed: changed, push: push, pull: pull, autoSyncOnStart: autoSyncOnStart, page: page, packs: packs, saveFile: saveFile, toast: toast, isAndroid: isAndroid, apiBase: apiBase, meta: meta }, ui);
  window.__numaAiLogged = signedIn();
})();
