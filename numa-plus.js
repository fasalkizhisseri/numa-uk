/* NUMA 3 – new home, tabs, Aura themes, spin wheel, birthday, notes, badges, certificates,
   admin settings, eye rest, updates and content packs. Works fully offline; everything is stored on the phone. */
(function () {
  'use strict';
  var REPO = 'fasalkizhisseri/numa-uk';
  var A = function () { return window.NumaApp; };
  var D = function () { return A().data; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ml = function () { return D().lang === 'ml'; };
  var L = function (en, m) { return ml() && m ? m : en; };
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var save = function () { A().save(); };
  var go = function (s) { A().go(s); };
  var unlockedAdmin = 0, diaryOpen = false, view = {};

  /* ---------- state ---------- */
  var DEFAULT_PRIZES = [
    { id: 'p100', label: '₹100 Bumper', icon: '💰', money: 100, w: 3 },
    { id: 'p30', label: '₹30', icon: '💵', money: 30, w: 10 },
    { id: 'p20', label: '₹20', icon: '💵', money: 20, w: 15 },
    { id: 'p15', label: '₹15', icon: '🪙', money: 15, w: 17 },
    { id: 'p10', label: '₹10', icon: '🪙', money: 10, w: 20 }
  ];
  var FUN = [
    ['🍽️', 'You choose dinner today', 'ഇന്നത്തെ dinner നീ തീരുമാനിക്കൂ'], ['📱', '15 min extra screen time', '15 മിനിറ്റ് അധിക screen time'],
    ['⭐', '+50 bonus stars', '+50 bonus stars'], ['🔁', 'Spin again (free)', 'ഒരിക്കൽ കൂടി spin'], ['🍦', 'Ice-cream treat', 'ഐസ്ക്രീം'],
    ['🎬', 'You pick the family movie', 'കുടുംബ സിനിമ നീ തിരഞ്ഞെടുക്കൂ'], ['🛌', 'Skip one chore', 'ഒരു ജോലി ഒഴിവ്'], ['🎨', 'New colour pens', 'പുതിയ കളർ പേനകൾ'],
    ['🏞️', 'Outing of your choice', 'നിനക്കിഷ്ടമുള്ള യാത്ര'], ['🍫', 'Chocolate', 'ചോക്ലേറ്റ്'], ['📚', 'A new book', 'ഒരു പുതിയ പുസ്തകം'], ['👭', 'Friend play-date', 'കൂട്ടുകാരിയുമായി കളി']
  ];
  function P() {
    var d = D();
    if (!d.plus || typeof d.plus !== 'object') d.plus = {};
    var p = d.plus, def = {
      theme: 'sketch', autoNight: true, fs: 1, eyeRest: true,
      buddy: { icon: '🤖', name: 'Buddy', img: '' }, avatar: { icon: '🎨', img: '' },
      wheel: { cost: 50, perWeek: 3, mode: 'alternate', prizes: DEFAULT_PRIZES.slice(), funW: 35, log: [], week: '', used: 0, free: 0, bdaySpin: '' },
      birthday: '04-02', letter: '', capsule: [], familyQuiz: [], parentNotes: [], admin: null,
      notes: [], diaryPin: '', unknown: [], stats: {}, brain: [], badges: {}, certs: [], wins: [], reading: [],
      daily: { date: '', done: false, streak: 0, last: '' }, asked: 0, stickers: ['💖', '✨', '🌸', '🌈', '⭐', '😊', '👭', '🎨'],
      update: null, lastCheck: 0, usage: { date: '', min: 0 }, limit: 0
    };
    Object.keys(def).forEach(function (k) { if (p[k] === undefined) p[k] = def[k]; });
    if (!p.wheel.prizes || !p.wheel.prizes.length) p.wheel.prizes = DEFAULT_PRIZES.slice();
    return p;
  }

  /* ---------- small UI helpers ---------- */
  function toast(msg) {
    var t = document.getElementById('numaToast');
    if (!t) { t = document.createElement('div'); t.id = 'numaToast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function confetti() {
    var c = document.createElement('div'); c.className = 'confetti';
    var cols = ['#E0607E', '#7B5CD6', '#1E8A62', '#2867B2', '#F2B134', '#C4462F'];
    for (var i = 0; i < 70; i++) { var e = document.createElement('i'); e.style.left = Math.random() * 100 + 'vw'; e.style.background = cols[i % cols.length]; e.style.animationDelay = Math.random() * 1.2 + 's'; c.appendChild(e); }
    document.body.appendChild(c); setTimeout(function () { c.remove(); }, 4800);
  }
  function stars(n, why) { if (!n) return; A().addStars(n); toast('+' + n + ' ⭐ ' + (why || '')); }
  function back(to) { return '<button class="btn secondary smallbtn" onclick="NumaPlus.goBack()">← ' + L('Back', 'തിരികെ') + '</button>'; }
  function avatarHtml(o, cls) { return '<div class="' + (cls || 'avatar') + '">' + (o.img && window.NumaArt && NumaArt.cached(o.img) ? '<img alt="" src="' + NumaArt.cached(o.img) + '">' : esc(o.icon)) + '</div>'; }
  function name() { var n = (D().profile && D().profile.name) || 'Numa'; return n.length <= 5 ? n.toUpperCase() : n; }
  function dayKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function weekKey() { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d); }
  function weekNo() { return Math.floor(new Date(weekKey()).getTime() / 6048e5); }

  /* ---------- themes ---------- */
  var THEMES = [
    ['sketch', '🧡 Sketchbook', '#FBF6EE', '#C4462F', '#1F7F7F'], ['lavender', '💜 Lavender', '#F6F3FC', '#6F4FCB', '#B2437D'],
    ['mint', '🌿 Mint', '#F2F8F4', '#187A56', '#B4631F'], ['ocean', '🌊 Ocean', '#F1F6FB', '#2563A8', '#0F7F7F'],
    ['peach', '🍑 Peach', '#FFF5F0', '#BF3F63', '#B5631F'], ['night', '🌙 Calm Night', '#1F2433', '#7FD8BE', '#B9A6F2']
  ];
  function applyTheme() {
    var p = P(), h = new Date().getHours(), t = p.theme;
    if (p.autoNight && (h >= 19 || h < 6)) t = 'night';
    document.documentElement.setAttribute('data-theme', t);
    document.documentElement.setAttribute('data-fs', String(p.fs));
  }

  /* ---------- birthday & special days ---------- */
  function bdayInfo() {
    var p = P(), m = /^(\d\d)-(\d\d)$/.exec(p.birthday || ''); if (!m) return null;
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var next = new Date(now.getFullYear(), Number(m[1]) - 1, Number(m[2]));
    if (next < now) next.setFullYear(now.getFullYear() + 1);
    var days = Math.round((next - now) / 864e5);
    return { days: days, today: days === 0, date: next };
  }
  var DAYS = {
    '01-12': ['National Youth Day', 'ദേശീയ യുവജന ദിനം', 'Swami Vivekananda’s birthday.'], '01-26': ['Republic Day 🇮🇳', 'റിപ്പബ്ലിക് ദിനം', 'India’s Constitution came into force on 26 January 1950.'],
    '02-21': ['Mother Language Day', 'മാതൃഭാഷാ ദിനം', 'A day to love your mother tongue – Malayalam!'], '02-28': ['National Science Day 🔬', 'ദേശീയ ശാസ്ത്ര ദിനം', 'Marks C. V. Raman’s discovery of the Raman effect (1928).'],
    '03-08': ['Women’s Day 👩', 'വനിതാ ദിനം', 'Celebrating women everywhere.'], '03-22': ['World Water Day 💧', 'ലോക ജലദിനം', 'Save every drop.'],
    '04-07': ['World Health Day', 'ലോകാരോഗ്യ ദിനം', 'Health is real wealth.'], '04-22': ['Earth Day 🌍', 'ഭൗമ ദിനം', 'Look after our planet.'], '04-23': ['World Book Day 📚', 'ലോക പുസ്തക ദിനം', 'Read something new today!'],
    '06-05': ['World Environment Day 🌳', 'ലോക പരിസ്ഥിതി ദിനം', 'Plant a tree or save some plastic.'], '06-19': ['Reading Day (Kerala) 📖', 'വായനാ ദിനം', 'Remembers P. N. Panicker, father of Kerala’s library movement.'],
    '06-21': ['International Yoga Day 🧘', 'യോഗ ദിനം', 'Stretch and breathe.'], '07-01': ['Doctors’ Day 🩺', 'ഡോക്ടർമാരുടെ ദിനം', 'Thank a doctor!'],
    '08-15': ['Independence Day 🇮🇳', 'സ്വാതന്ത്ര്യ ദിനം', 'India became independent on 15 August 1947.'], '08-23': ['National Space Day 🚀', 'ദേശീയ ബഹിരാകാശ ദിനം', 'Chandrayaan-3 landed on the Moon on 23 August 2023.'],
    '09-05': ['Teachers’ Day 🍎', 'അധ്യാപക ദിനം', 'Birthday of Dr S. Radhakrishnan.'], '09-16': ['Ozone Day', 'ഓസോൺ ദിനം', 'The ozone layer protects us from UV rays.'],
    '10-02': ['Gandhi Jayanti 🕊️', 'ഗാന്ധി ജയന്തി', 'Mahatma Gandhi was born on 2 October 1869.'], '10-16': ['World Food Day 🍚', 'ലോക ഭക്ഷ്യ ദിനം', 'Don’t waste food.'],
    '11-01': ['Kerala Piravi 🌴', 'കേരളപ്പിറവി', 'Kerala state was formed on 1 November 1956.'], '11-14': ['Children’s Day 🧒', 'ശിശുദിനം', 'Jawaharlal Nehru’s birthday.'],
    '12-25': ['Christmas 🎄', 'ക്രിസ്മസ്', 'Merry Christmas!'], '01-01': ['New Year 🎉', 'പുതുവർഷം', 'A fresh start – set one small goal.']
  };

  /* ---------- badges & certificates ---------- */
  var BADGES = [
    ['first-q', '🌱', 'First question', 'ആദ്യ ചോദ്യം', function (p) { return p.asked >= 1; }],
    ['curious10', '🔎', 'Curious mind', 'ജിജ്ഞാസ', function (p) { return p.asked >= 25; }],
    ['thinker', '🌟', 'Big thinker', 'ചിന്തക', function (p) { return p.unknown.length >= 1; }],
    ['daily7', '🔥', '7 daily challenges', '7 ദിന ചാലഞ്ച്', function (p) { return (p.daily.total || 0) >= 7; }],
    ['daily30', '🏆', '30 daily challenges', '30 ദിന ചാലഞ്ച്', function (p) { return (p.daily.total || 0) >= 30; }, true],
    ['diary7', '📔', '7 diary days', '7 ഡയറി ദിവസം', function (p, d) { return d.diary.length >= 7; }],
    ['diary30', '📖', '30 diary days', '30 ഡയറി ദിവസം', function (p, d) { return d.diary.length >= 30; }, true],
    ['art1', '🖍️', 'First artwork', 'ആദ്യ ചിത്രം', function (p) { return (p.artCount || 0) >= 1; }],
    ['art10', '🎨', '10 artworks', '10 ചിത്രങ്ങൾ', function (p) { return (p.artCount || 0) >= 10; }, true],
    ['notes10', '📝', '10 notes', '10 നോട്ടുകൾ', function (p) { return p.notes.length >= 10; }],
    ['brain100', '🧠', 'Brain Score 100+', 'ബ്രെയിൻ 100+', function (p) { return p.brain.some(function (b) { return b.score >= 100; }); }, true],
    ['kerala', '🌴', 'Kerala expert', 'കേരള വിദഗ്ധ', function (p) { return ((p.stats.kerala || {}).r || 0) >= 15; }, true],
    ['space', '🚀', 'Space explorer', 'ബഹിരാകാശ യാത്രിക', function (p) { return ((p.stats.science || {}).r || 0) >= 15; }, true],
    ['world', '🌍', 'World traveller', 'ലോക സഞ്ചാരി', function (p) { return ((p.stats.world || {}).r || 0) >= 15; }, true],
    ['reader5', '📚', '5 books read', '5 പുസ്തകങ്ങൾ', function (p) { return p.reading.length >= 5; }, true],
    ['win1', '🥇', 'First win shared', 'ആദ്യ വിജയം', function (p) { return p.wins.length >= 1; }],
    ['wins10', '👑', '10 wins', '10 വിജയങ്ങൾ', function (p) { return p.wins.length >= 10; }, true],
    ['spin1', '🎡', 'First spin', 'ആദ്യ spin', function (p) { return p.wheel.log.length >= 1; }],
    ['kind', '💗', 'Kind heart', 'നല്ല മനസ്സ്', function (p) { return (p.scenarios || 0) >= 5; }]
  ];
  function checkBadges() {
    var p = P(), d = D(), got = [];
    BADGES.forEach(function (b) {
      if (p.badges[b[0]]) return;
      var ok = false; try { ok = b[4](p, d); } catch (e) { }
      if (ok) { p.badges[b[0]] = today(); got.push(b); if (b[5]) p.certs.push({ id: b[0], title: b[2], date: today() }); }
    });
    if (got.length) { save(); var b = got[0]; setTimeout(function () { confetti(); toast(b[1] + ' ' + L('New badge: ', 'പുതിയ badge: ') + L(b[2], b[3]) + (b[5] ? ' · 🏆 ' + L('certificate!', 'സർട്ടിഫിക്കറ്റ്!') : '')); A().addStars(10); }, 300); }
  }

  /* ---------- tabs ---------- */
  var TABMAP = { home: 'home', learnhub: 'learnhub', school: 'learnhub', study: 'learnhub', learn: 'learnhub', buddy: 'buddy', play: 'play', me: 'me', diary: 'me', more: 'me' };
  var TABLABEL = { home: ['Home', 'ഹോം'], learnhub: ['Learn', 'പഠനം'], buddy: ['Buddy', 'Buddy'], play: ['Play', 'കളി'], me: ['Me', 'ഞാൻ'] };

  function handles(page, sub) {
    if (sub && sub.indexOf('p:') === 0) return true;
    if (sub) return false;
    if (page === 'diary') return !!P().diaryPin && !diaryOpen;
    return ['home', 'learnhub', 'buddy', 'play', 'me'].indexOf(page) >= 0;
  }
  function pageHtml(page, sub) {
    if (sub && sub.indexOf('p:') === 0) {
      var parts = sub.slice(2).split(':'), k = parts[0], arg = parts.slice(1).join(':');
      var f = SUB[k]; if (f) return f(arg);
      if (window.NumaBuddy && NumaBuddy.handles(k)) return NumaBuddy.page(k, arg);
      if (window.NumaArt && NumaArt.handles(k)) return NumaArt.page(k, arg);
      return '<div class="card">…</div>';
    }
    if (page === 'diary') return diaryGate();
    if (page === 'buddy') return window.NumaBuddy ? NumaBuddy.page('buddy', '') : '';
    return ({ home: home, learnhub: learnHub, play: play, me: me })[page]();
  }

  /* ---------- HOME ---------- */
  function home() {
    var p = P(), d = D(), b = bdayInfo(), sd = DAYS[today().slice(5)], h = new Date().getHours();
    var hi = h < 12 ? L('Good morning', 'സുപ്രഭാതം') : h < 17 ? L('Good afternoon', 'ശുഭ ഉച്ച') : L('Good evening', 'ശുഭ സായാഹ്നം');
    var note = p.parentNotes.length ? p.parentNotes[(new Date().getDate()) % p.parentNotes.length] : null;
    var daily = p.daily.date === today() && p.daily.done, diaryDone = d.diary.some(function (x) { return x.date === today(); });
    var prompt = window.NumaArt ? NumaArt.promptToday() : 'Draw something you love';
    var drew = p.drewToday === today();
    var r = (d.routineLog[today()] || []).length, rg = d.routine.length;
    var upd = p.update && p.update.code > curVersion() ? '<div class="updbar"><span style="font-size:26px">🎉</span><div style="flex:1"><b>' + L('A new version is ready', 'പുതിയ version തയ്യാർ') + '</b><div class="small">NUMA ' + esc(p.update.name) + '</div></div><button class="btn smallbtn" onclick="NumaPlus.doUpdate()">' + L('Update', 'Update') + '</button></div>' : '';
    return '<div class="ptop"><div><h1>' + L('Hi', 'ഹായ്') + ' ' + esc(name()) + ' 👋</h1><div class="sub">' + hi + ' · ' + new Date().toLocaleDateString(ml() ? 'ml-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) + '</div></div><button class="avatar" style="padding:0" onclick="NumaPlus.open(\'settings\')" aria-label="My Aura">' + avatarHtml(p.avatar, 'bav').replace('class="bav"', 'class="bav" style="width:100%;height:100%;background:none"') + '</button></div>' + upd +
      (b && b.today ? '<div class="softcard" style="background:var(--t4)" onclick="NumaPlus.open(\'birthday\')"><span class="em">🎂</span><div><b>' + L('Happy Birthday, ', 'ജന്മദിനാശംസകൾ, ') + esc(name()) + '! 🎉</b><div class="small muted">' + L('Your birthday surprises are waiting – tap here!', 'നിന്റെ പിറന്നാൾ സമ്മാനങ്ങൾ കാത്തിരിക്കുന്നു – ഇവിടെ തൊടൂ!') + '</div></div></div>' :
        b ? '<button class="softcard" style="width:100%;border:0;text-align:left;color:var(--ink)" onclick="NumaPlus.open(\'birthday\')"><span class="em">🎂</span><div><b>' + b.days + ' ' + L('days', 'ദിവസം') + '</b> ' + L('to your birthday', 'പിറന്നാളിലേക്ക്') + '<div class="small muted">' + b.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' }) + ' · ' + L('something special is waiting 🎁', 'ഒരു സർപ്രൈസ് കാത്തിരിക്കുന്നു 🎁') + '</div></div></button>' : '') +
      (note ? '<div class="softcard" style="background:var(--t2)"><span class="em">💌</span><div><div class="small muted">' + L('A note from home', 'വീട്ടിൽ നിന്നൊരു കുറിപ്പ്') + '</div><b>' + esc(note) + '</b></div></div>' : '') +
      (sd ? '<div class="softcard" style="background:var(--t3)"><span class="em">📅</span><div><b>' + L('Today: ', 'ഇന്ന്: ') + esc(L(sd[0], sd[1])) + '</b><div class="small muted">' + esc(sd[2]) + '</div></div></div>' : '') +
      '<div class="chiprow"><span class="chip">⭐ <b>' + (d.stars || 0) + '</b> ' + L('stars', 'stars') + '</span><span class="chip">🔥 <b>' + (p.daily.streak || 0) + '</b> ' + L('days', 'ദിവസം') + '</span><button class="chip go" onclick="NumaPlus.open(\'wheel\')">🎡 ' + L('Spin', 'Spin') + '</button></div>' +
      '<div class="h2">' + L('Today', 'ഇന്ന്') + '</div><div class="card" style="padding:4px 14px">' +
      todo(daily, '⚡ ' + L('Daily challenge', 'ഇന്നത്തെ ചാലഞ്ച്'), L('5 questions · +20 ⭐', '5 ചോദ്യങ്ങൾ · +20 ⭐'), "NumaPlus.open('daily')") +
      todo(diaryDone, '📔 ' + L('Write your diary', 'ഡയറി എഴുതൂ'), L('🎤 speak or type', '🎤 പറയൂ അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യൂ'), "setPage('diary')") +
      todo(drew, '🎨 ' + L('Draw: ', 'വരയ്ക്കൂ: ') + esc(prompt), L('Art Studio · +15 ⭐', 'Art Studio · +15 ⭐'), "NumaPlus.open('art')") +
      todo(r >= rg && rg > 0, '☀️ ' + L('Daily routine', 'ദിനചര്യ') + ' ' + r + '/' + rg, L('tick as you go', 'ചെയ്യുന്നതനുസരിച്ച് ✓'), "NumaPlus.open('routine')") +
      '</div><div class="ptiles">' +
      tile('🤖', L('Ask ', '') + esc(p.buddy.name), L('Learn anything', 'എന്തും ചോദിക്കൂ'), 't1', "setPage('buddy')") + tile('🎨', 'Art Studio', L('Draw & gallery', 'വരയും ഗാലറിയും'), 't2', "NumaPlus.open('art')") +
      tile('📝', L('Notes', 'നോട്ടുകൾ'), p.notes.length + ' ' + L('notes', 'നോട്ടുകൾ'), 't3', "NumaPlus.open('notes')") + tile('🧠', 'Brain Gym', p.brain.length ? 'Score ' + p.brain[p.brain.length - 1].score : L('Test your brain', 'ബുദ്ധി പരീക്ഷ'), 't4', "NumaPlus.open('brain')") +
      tile('🥇', L('My wins', 'എന്റെ വിജയങ്ങൾ'), L('Tell me what you achieved', 'നിന്റെ നേട്ടം പറയൂ'), 't2', "NumaPlus.open('wins')") + tile('📚', L('School revision', 'സ്കൂൾ റിവിഷൻ'), L('Textbook papers', 'പാഠപുസ്തക papers'), 't1', "setPage('school')") +
      '</div>' + (usageNote());
  }
  function todo(done, t, s, on) { return '<button class="todo" onclick="' + on + '"><span class="ck ' + (done ? 'done' : '') + '">' + (done ? '✓' : '') + '</span><div><b>' + t + '</b><div class="small muted">' + s + '</div></div></button>'; }
  function tile(i, a, b, t, on) { return '<button class="ptile" style="background:var(--' + t + ')" onclick="' + on + '"><div class="ti">' + i + '</div><b>' + a + '</b><small>' + b + '</small></button>'; }
  function usageNote() { var p = P(); if (!p.limit || p.usage.date !== today() || p.usage.min < p.limit) return ''; return '<div class="notice" style="margin-top:14px">🌙 ' + L('You have used NUMA for ' + p.usage.min + ' minutes today. Time to rest your eyes and do something offline! 🌳', 'ഇന്ന് ' + p.usage.min + ' മിനിറ്റ് ആയി. കണ്ണിന് വിശ്രമം കൊടുക്കാം 🌳') + '</div>'; }

  /* ---------- LEARN / PLAY / ME hubs ---------- */
  function hub(title, items) {
    return '<div class="ptop"><div><h1>' + title + '</h1></div></div><div class="ptiles">' + items.map(function (x) { return tile(x[0], x[1], x[2], x[3], x[4]); }).join('') + '</div>';
  }
  function learnHub() {
    return hub('📚 ' + L('Learn', 'പഠനം'), [
      ['🏫', L('School revision', 'സ്കൂൾ റിവിഷൻ'), L('Textbook question papers', 'പാഠപുസ്തക ചോദ്യപേപ്പറുകൾ'), 't1', "setPage('school')"],
      ['🗓️', L('Study planner', 'പഠന പ്ലാനർ'), L('Tasks & focus timer', 'ജോലികളും ടൈമറും'), 't2', "setPage('study')"],
      ['🌍', L('Learning worlds', 'പഠന ലോകങ്ങൾ'), L('Lessons & quizzes', 'പാഠങ്ങൾ'), 't3', "setPage('learn')"],
      ['⏱️', L('Focus timer', 'ഫോക്കസ് ടൈമർ'), L('25 min study, 5 min rest', '25 മിനിറ്റ് പഠനം'), 't4', "setPage('study')"],
      ['📖', L('Reading list', 'വായനാ പട്ടിക'), P().reading.length + ' ' + L('books', 'പുസ്തകങ്ങൾ'), 't2', "NumaPlus.open('reading')"],
      ['⚡', L('Daily challenge', 'ദിന ചാലഞ്ച്'), L('5 quick questions', '5 ചോദ്യങ്ങൾ'), 't1', "NumaPlus.open('daily')"]
    ]);
  }
  function play() {
    var p = P();
    return hub('🎮 ' + L('Play', 'കളി'), [
      ['🎡', L('Spin wheel', 'Spin wheel'), p.wheel.cost + ' ⭐ ' + L('per spin', 'ഒരു spin-ന്'), 't1', "NumaPlus.open('wheel')"],
      ['🧠', 'Brain Gym', L('Puzzles & Brain Score', 'പസിലുകൾ'), 't4', "NumaPlus.open('brain')"],
      ['🎮', L('Games world', 'ഗെയിമുകൾ'), L('Memory, maths, words…', 'മെമ്മറി, കണക്ക്…'), 't2', "NumaApp.go('games')"],
      ['😂', L('Jokes & riddles', 'തമാശകൾ'), L('Laugh a little', 'ചിരിക്കാം'), 't3', "NumaPlus.open('topic:fun')"],
      ['🏅', L('Badges', 'ബാഡ്ജുകൾ'), Object.keys(p.badges).length + '/' + BADGES.length, 't1', "NumaPlus.open('badges')"],
      ['🏆', L('Certificates', 'സർട്ടിഫിക്കറ്റുകൾ'), p.certs.length + '', 't2', "NumaPlus.open('certs')"],
      ['🎁', L('Reward shop', 'സമ്മാനക്കട'), L('Spend stars', 'Stars ചെലവാക്കാം'), 't4', "NumaApp.go('rewards')"]
    ]);
  }
  function me() {
    var p = P(), d = D();
    return '<div class="ptop"><div><h1>🌸 ' + esc(name()) + '</h1><div class="sub">⭐ ' + (d.stars || 0) + ' · 🏅 ' + Object.keys(p.badges).length + ' · 🥇 ' + p.wins.length + '</div></div>' + avatarHtml(p.avatar) + '</div><div class="ptiles">' +
      tile('📔', L('My diary', 'എന്റെ ഡയറി'), d.diary.length + ' ' + L('days', 'ദിവസം') + (p.diaryPin ? ' · 🔒' : ''), 't1', "setPage('diary')") +
      tile('📝', L('Notes', 'നോട്ടുകൾ'), p.notes.length + '', 't2', "NumaPlus.open('notes')") +
      tile('🎨', 'Art Studio', L('Draw & handwriting', 'വരയും കൈയക്ഷരവും'), 't3', "NumaPlus.open('art')") +
      tile('🖼️', L('My gallery', 'എന്റെ ഗാലറി'), (p.artCount || 0) + '', 't4', "NumaPlus.open('gallery')") +
      tile('🥇', L('My wins', 'എന്റെ വിജയങ്ങൾ'), p.wins.length + '', 't2', "NumaPlus.open('wins')") +
      tile('📖', L('Reading list', 'വായനാ പട്ടിക'), p.reading.length + '', 't1', "NumaPlus.open('reading')") +
      tile('✨', L('My Aura', 'എന്റെ Aura'), L('Themes, Buddy, text size', 'തീം, Buddy, അക്ഷരം'), 't4', "NumaPlus.open('settings')") +
      tile('🎯', L('Goals & progress', 'ലക്ഷ്യങ്ങൾ'), L('Goals, habits, reports', 'ലക്ഷ്യങ്ങൾ, ശീലങ്ങൾ'), 't3', "setPage('more')") +
      '</div>';
  }

  /* ---------- routine ---------- */
  function routinePage() {
    var d = D(), r = d.routineLog[today()] || [];
    return back() + '<div class="card" style="margin-top:12px"><h2>☀️ ' + L('Daily routine', 'ദിനചര്യ') + ' ' + r.length + '/' + d.routine.length + '</h2>' +
      d.routine.map(function (x, i) { var on = r.indexOf(i) >= 0; return '<label class="checkrow"><input type="checkbox" ' + (on ? 'checked' : '') + ' onchange="toggleRoutine(' + i + ',this.checked)"><span>' + esc(x) + '</span></label>'; }).join('') +
      '<div class="btnrow"><button class="btn secondary smallbtn" onclick="subpage=\'routineEdit\';render()">✏️ ' + L('Edit routine', 'മാറ്റുക') + '</button></div></div>';
  }

  /* ---------- diary lock & voice typing ---------- */
  function diaryGate() {
    return '<div class="card" style="text-align:center"><div style="font-size:44px">🔒</div><h2>' + L('My diary', 'എന്റെ ഡയറി') + '</h2><div class="field"><input id="dpin" type="password" inputmode="numeric" placeholder="PIN" style="text-align:center;font-size:22px"></div><button class="btn" onclick="NumaPlus.unlockDiary()">' + L('Open', 'തുറക്കുക') + '</button><p class="muted small" id="dmsg">' + L('Forgot it? Ask a parent to reset it in Admin.', 'മറന്നോ? രക്ഷിതാവിന് Admin-ൽ reset ചെയ്യാം.') + '</p></div>';
  }
  function unlockDiary() { var v = (document.getElementById('dpin') || {}).value; if (v && v === P().diaryPin) { diaryOpen = true; A().render(); } else { var m = document.getElementById('dmsg'); if (m) m.textContent = L('That PIN is not right. Try again 🙂', 'PIN ശരിയല്ല. വീണ്ടും ശ്രമിക്കൂ 🙂'); } }
  var speechTarget = null, speechAfter = null;
  window.NumaSpeech = {
    onResult: function (text) {
      var el = speechTarget && document.getElementById(speechTarget);
      if (el) { el.value = (el.value ? el.value.replace(/\s+$/, '') + ' ' : '') + text; el.dispatchEvent(new Event('input')); }
      if (speechAfter) { var f = speechAfter; speechAfter = null; f(text); }
    },
    onError: function (code) { if (code === 'unavailable') toast(L('Voice typing needs the Google app. You can use the 🎤 on your keyboard.', 'Voice typing-ന് Google ആപ്പ് വേണം. Keyboard-ലെ 🎤 ഉപയോഗിക്കാം.')); }
  };
  function dictate(id, after, lang) {
    speechTarget = id; speechAfter = after || null;
    var lg = lang || (P().voiceLang || (ml() ? 'ml-IN' : 'en-IN'));
    if (window.NumaAndroid && NumaAndroid.startSpeech) { NumaAndroid.startSpeech(lg); return; }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { window.NumaSpeech.onError('unavailable'); return; }
    var r = new SR(); r.lang = lg; r.interimResults = false;
    r.onresult = function (e) { window.NumaSpeech.onResult(e.results[0][0].transcript); }; r.onerror = function () { window.NumaSpeech.onError('cancel'); }; r.start();
  }
  function micLangToggle() { var p = P(); p.voiceLang = (p.voiceLang || (ml() ? 'ml-IN' : 'en-IN')) === 'ml-IN' ? 'en-IN' : 'ml-IN'; save(); toast('🎤 ' + (p.voiceLang === 'ml-IN' ? 'മലയാളം' : 'English')); A().render(); }
  function micLabel() { var v = P().voiceLang || (ml() ? 'ml-IN' : 'en-IN'); return v === 'ml-IN' ? 'മലയാളം' : 'English'; }

  /* ---------- decorate old pages (diary gets stickers + handwriting) ---------- */
  function decorate(page, sub) {
    window.dictate = function (id) { dictate(id); };
    if (page === 'diary' && !sub) {
      var v = document.getElementById('view'); if (!v) return;
      var box = document.createElement('div'); box.className = 'card';
      box.innerHTML = '<h3>✨ ' + L('Make it yours', 'കൂടുതൽ ഭംഗിയാക്കാം') + '</h3><div class="muted small">' + L('Voice typing language:', 'Voice typing ഭാഷ:') + ' <button class="btn secondary smallbtn" onclick="NumaPlus.micLang()">🎤 ' + micLabel() + '</button></div>' +
        '<div class="muted small" style="margin-top:10px">' + L('Tap a sticker to add it to “Today’s moment”:', 'Sticker ചേർക്കാൻ തൊടൂ:') + '</div><div class="pills">' + P().stickers.map(function (s) { return '<button class="pill2" onclick="NumaPlus.addSticker(\'d1\',\'' + s + '\')">' + s + '</button>'; }).join('') + '</div>' +
        '<div class="btnrow"><button class="btn secondary" onclick="NumaPlus.open(\'art:hand\')">✍️ ' + L('Handwrite a page', 'കൈകൊണ്ട് എഴുതാം') + '</button><button class="btn secondary" onclick="NumaPlus.open(\'wins\')">🥇 ' + L('Add a win', 'ഒരു വിജയം ചേർക്കാം') + '</button></div>';
      v.insertBefore(box, v.children[2] || null);
      if (window.NumaArt) NumaArt.diaryPages(v);
    }
  }
  function addSticker(id, s) { var el = document.getElementById(id); if (el) { el.value = (el.value || '') + s; el.focus(); } }

  /* ---------- WHEEL ---------- */
  function wheelSegments() {
    var p = P(), w = p.wheel, segs = w.prizes.map(function (x) { return { id: x.id, icon: x.icon, label: x.label, money: x.money || 0, w: Number(x.w) || 0 }; });
    var wn = weekNo(), funs = [0, 1, 2].map(function (i) { return FUN[(wn * 3 + i * 5) % FUN.length]; });
    funs.forEach(function (f, i) { segs.push({ id: 'fun' + i, icon: f[0], label: L(f[1], f[2]), money: 0, w: (Number(w.funW) || 35) / 3, fun: f[1] }); });
    return segs.filter(function (s) { return s.w > 0; });
  }
  function wheelHidden() { var m = P().wheel.mode; return m === 'surprise' || (m === 'alternate' && weekNo() % 2 === 1); }
  function wheelSvg(segs, hidden) {
    var n = segs.length, R = 150, cols = ['var(--t1)', 'var(--t2)', 'var(--t3)', 'var(--t4)'], out = '';
    segs.forEach(function (s, i) {
      var a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2, am = (a0 + a1) / 2;
      var x0 = 160 + R * Math.cos(a0), y0 = 160 + R * Math.sin(a0), x1 = 160 + R * Math.cos(a1), y1 = 160 + R * Math.sin(a1);
      out += '<path d="M160 160 L' + x0 + ' ' + y0 + ' A' + R + ' ' + R + ' 0 0 1 ' + x1 + ' ' + y1 + ' Z" fill="' + (s.id === 'p100' && !hidden ? '#F6D365' : cols[i % 4]) + '" stroke="var(--panel)" stroke-width="3"/>';
      var tx = 160 + R * 0.68 * Math.cos(am), ty = 160 + R * 0.68 * Math.sin(am), deg = am * 180 / Math.PI + 90;
      out += '<g transform="translate(' + tx + ' ' + ty + ') rotate(' + deg + ')"><text text-anchor="middle" font-size="24" y="0">' + (hidden ? '🎁' : s.icon) + '</text>' + (hidden ? '' : '<text text-anchor="middle" font-size="11" font-weight="700" y="20" fill="var(--ink)">' + esc(s.money ? '₹' + s.money : '') + '</text>') + '</g>';
    });
    return '<svg id="wheelSvg" viewBox="0 0 320 320"><circle cx="160" cy="160" r="156" fill="var(--accent)"/>' + out + '<circle cx="160" cy="160" r="26" fill="var(--panel)" stroke="var(--accent)" stroke-width="4"/><text x="160" y="168" text-anchor="middle" font-size="22">⭐</text></svg>';
  }
  function wheelPage() {
    var p = P(), w = p.wheel, segs = wheelSegments(), hidden = wheelHidden();
    if (w.week !== weekKey()) { w.week = weekKey(); w.used = 0; save(); }
    var b = bdayInfo(), bfree = b && b.today && w.bdaySpin !== today();
    var left = Math.max(0, w.perWeek - w.used) + (w.free || 0);
    return back() + '<div class="card" style="margin-top:12px;text-align:center"><h2>🎡 ' + L('Spin wheel', 'Spin wheel') + '</h2><div class="muted">' + (hidden ? L('🎁 Surprise week – prizes are hidden!', '🎁 സർപ്രൈസ് ആഴ്ച – സമ്മാനങ്ങൾ മറച്ചിരിക്കുന്നു!') : L('This week’s prizes', 'ഈ ആഴ്ചത്തെ സമ്മാനങ്ങൾ')) + '</div>' +
      '<div class="wheelwrap"><div class="wheelptr">🔻</div>' + wheelSvg(segs, hidden) + '</div>' +
      (bfree ? '<button class="btn" style="width:100%;background:#E0A800;color:#2b2000" onclick="NumaPlus.spin(true)">🎂 ' + L('Free Birthday Spin!', 'സൗജന്യ Birthday Spin!') + '</button>' :
        '<button class="btn" id="spinBtn" style="width:100%" onclick="NumaPlus.spin()" ' + (left <= 0 ? 'disabled' : '') + '>' + L('Spin', 'Spin') + ' · ' + w.cost + ' ⭐</button>') +
      '<p class="muted small">⭐ ' + (D().stars || 0) + ' · ' + L('Spins left this week: ', 'ഈ ആഴ്ച ബാക്കി: ') + left + '</p><div id="spinResult"></div></div>' +
      (!hidden ? '<div class="card"><h3>' + L('Prizes', 'സമ്മാനങ്ങൾ') + '</h3>' + segs.map(function (s) { return '<div class="kv"><span>' + s.icon + ' ' + esc(s.label) + '</span></div>'; }).join('') + '</div>' : '') +
      '<div class="card"><h3>🎁 ' + L('My prizes', 'എന്റെ സമ്മാനങ്ങൾ') + '</h3>' + (w.log.slice().reverse().slice(0, 12).map(function (x) { return '<div class="kv"><span>' + esc(x.icon + ' ' + x.label) + '<br><small class="muted">' + esc(x.date) + '</small></span><span class="tag">' + (x.given ? L('Received ✓', 'കിട്ടി ✓') : L('Waiting', 'കാത്തിരിക്കുന്നു')) + '</span></div>'; }).join('') || '<p class="muted">' + L('No spins yet.', 'ഇതുവരെ ഇല്ല.') + '</p>') + '</div>';
  }
  function pick(segs, bday) {
    var ws = segs.map(function (s) { return s.id === 'p100' && bday ? s.w * 10 : s.w; }), tot = ws.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * tot;
    for (var i = 0; i < segs.length; i++) { r -= ws[i]; if (r < 0) return i; } return segs.length - 1;
  }
  var spinning = false;
  function spin(bday) {
    if (spinning) return;
    var p = P(), w = p.wheel, d = D(), segs = wheelSegments();
    if (!bday) {
      if (w.week !== weekKey()) { w.week = weekKey(); w.used = 0; }
      if (w.free > 0) w.free--; else {
        if (w.used >= w.perWeek) { toast(L('No spins left this week – see you next week! 🌟', 'ഈ ആഴ്ചത്തെ spins കഴിഞ്ഞു 🌟')); return; }
        if ((d.stars || 0) < w.cost) { toast(L('You need ' + w.cost + ' ⭐. Keep learning – you are close! 💪', w.cost + ' ⭐ വേണം. തുടരൂ 💪')); return; }
        d.stars -= w.cost; w.used++;
      }
    } else w.bdaySpin = today();
    var i = pick(segs, bday), s = segs[i], n = segs.length, mid = (i + 0.5) / n * 360;
    var turn = 360 * 6 + (360 - mid) + (Math.random() - 0.5) * (160 / n);
    spinning = true; save();
    var svg = document.getElementById('wheelSvg'); if (svg) { svg.style.transform = 'rotate(' + turn + 'deg)'; }
    setTimeout(function () {
      spinning = false;
      var entry = { date: today(), id: s.id, icon: s.icon, label: s.label, money: s.money, given: false };
      if (s.fun === '+50 bonus stars') { d.stars += 50; entry.given = true; }
      if (s.fun === 'Spin again (free)') { w.free = (w.free || 0) + 1; entry.given = true; }
      w.log.push(entry); save(); confetti(); checkBadges();
      var r = document.getElementById('spinResult');
      if (r) r.innerHTML = '<div class="softcard" style="margin-top:12px;justify-content:center"><span class="em">' + s.icon + '</span><div><b>' + L('You won: ', 'നിനക്ക് കിട്ടി: ') + esc(s.label) + '!</b><div class="small muted">' + (entry.given ? L('Added already 🎉', 'ചേർത്തു 🎉') : L('Show this to Mum or Dad 💖', 'ഇത് ഉമ്മയെ/ഉപ്പയെ കാണിക്കൂ 💖')) + '</div></div></div><button class="btn secondary" onclick="render()">OK</button>';
      var b = document.getElementById('spinBtn'); if (b) b.disabled = true; var info = b && b.nextElementSibling; if (info) info.textContent = '⭐ ' + (d.stars || 0);
    }, 4400);
  }

  /* ---------- birthday ---------- */
  function birthdayPage() {
    var p = P(), b = bdayInfo(), yr = new Date().getFullYear();
    var cap = p.capsule.filter(function (c) { return c.openYear <= yr && b && (b.today || new Date() > new Date(c.openYear, Number(p.birthday.slice(0, 2)) - 1, Number(p.birthday.slice(3)))); });
    var waiting = p.capsule.filter(function (c) { return cap.indexOf(c) < 0; });
    var summary = yearSummary();
    if (b && b.today && p.bdayShown !== today()) { p.bdayShown = today(); save(); setTimeout(confetti, 200); }
    return back() + '<div class="card" style="margin-top:12px;text-align:center"><div style="font-size:52px">🎂</div><h2>' + (b && b.today ? L('Happy Birthday, ', 'ജന്മദിനാശംസകൾ, ') + esc(name()) + '! 🎉' : (b ? b.days : '?') + ' ' + L('days to go!', 'ദിവസം കൂടി!')) + '</h2>' +
      (b && b.today ? '<button class="btn" onclick="NumaPlus.open(\'wheel\')">🎡 ' + L('Your free Birthday Spin', 'സൗജന്യ Birthday Spin') + '</button>' : '<p class="muted">' + L('On your birthday: a secret letter, a free spin and your year in review!', 'പിറന്നാളിന്: രഹസ്യ കത്ത്, സൗജന്യ spin, നിന്റെ വർഷം!') + '</p>') + '</div>' +
      '<div class="card"><h3>💌 ' + L('Secret letter from home', 'വീട്ടിൽ നിന്നുള്ള രഹസ്യ കത്ത്') + '</h3>' + (p.letter ? (b && b.today ? '<p style="white-space:pre-wrap">' + esc(p.letter) + '</p>' : '<p class="muted">🔒 ' + L('A letter is waiting. It opens on your birthday!', 'ഒരു കത്ത് കാത്തിരിക്കുന്നു. പിറന്നാളിന് തുറക്കും!') + '</p>') : '<p class="muted">' + L('No letter yet.', 'ഇതുവരെ കത്തില്ല.') + '</p>') + '</div>' +
      '<div class="card"><h3>🌟 ' + L('My year so far', 'എന്റെ ഈ വർഷം') + '</h3>' + summary + '</div>' +
      (p.familyQuiz.length ? '<div class="card"><h3>👨‍👩‍👧 ' + L('Family quiz: do you know me?', 'കുടുംബ quiz') + '</h3>' + (b && b.today ? p.familyQuiz.map(function (q, i) { return '<div class="entry"><b>' + esc(q.q) + '</b><details><summary class="muted small">' + L('Show answer', 'ഉത്തരം') + '</summary>' + esc(q.a) + '</details></div>'; }).join('') : '<p class="muted">🔒 ' + p.familyQuiz.length + ' ' + L('questions are waiting for your birthday!', 'ചോദ്യങ്ങൾ പിറന്നാളിന് തുറക്കും!') + '</p>') + '</div>' : '') +
      '<div class="card"><h3>⏳ ' + L('Time capsule', 'ടൈം കാപ്സ്യൂൾ') + '</h3><p class="muted small">' + L('Write a letter to future you. It opens on your next birthday.', 'ഭാവിയിലെ നിനക്ക് ഒരു കത്ത്. അടുത്ത പിറന്നാളിന് തുറക്കും.') + '</p>' +
      cap.map(function (c) { return '<div class="entry"><small class="muted">' + L('Written on ', 'എഴുതിയത് ') + esc(c.date) + '</small><p style="white-space:pre-wrap">' + esc(c.text) + '</p></div>'; }).join('') +
      (waiting.length ? '<p>🔒 ' + waiting.length + ' ' + L('letter(s) sealed for the future', 'കത്ത് ഭാവിക്കായി അടച്ചുവെച്ചിരിക്കുന്നു') + '</p>' : '') +
      '<textarea id="capText" placeholder="' + L('Dear future me…', 'പ്രിയ ഭാവിയിലെ ഞാൻ…') + '"></textarea><div class="btnrow"><button class="btn secondary smallbtn" onclick="NumaPlus.dictate(\'capText\')">🎤</button><button class="btn" onclick="NumaPlus.sealCapsule()">🔒 ' + L('Seal it', 'അടയ്ക്കാം') + '</button></div></div>';
  }
  function sealCapsule() {
    var t = (document.getElementById('capText') || {}).value || ''; if (!t.trim()) return;
    var b = bdayInfo(), y = b ? b.date.getFullYear() + (b.today ? 1 : 0) : new Date().getFullYear() + 1;
    P().capsule.push({ date: today(), text: t.trim(), openYear: y }); save(); confetti(); toast(L('Sealed until your birthday! ⏳', 'പിറന്നാൾ വരെ അടച്ചു! ⏳')); A().render();
  }
  function yearSummary() {
    var p = P(), d = D(), y = String(new Date().getFullYear()), cnt = function (arr, f) { return arr.filter(f).length; };
    var rows = [
      ['📔', L('Diary days', 'ഡയറി ദിവസങ്ങൾ'), cnt(d.diary, function (x) { return String(x.date).indexOf(y) === 0; })],
      ['⚡', L('Daily challenges', 'ദിന ചാലഞ്ചുകൾ'), p.daily.total || 0], ['❓', L('Questions asked', 'ചോദിച്ച ചോദ്യങ്ങൾ'), p.asked],
      ['🎨', L('Artworks', 'ചിത്രങ്ങൾ'), p.artCount || 0], ['📚', L('Books read', 'വായിച്ച പുസ്തകങ്ങൾ'), p.reading.length],
      ['🏅', L('Badges', 'ബാഡ്ജുകൾ'), Object.keys(p.badges).length], ['🥇', L('Wins', 'വിജയങ്ങൾ'), p.wins.length], ['⭐', L('Stars now', 'Stars'), d.stars || 0]
    ];
    var best = Object.keys(p.stats).sort(function (a, b) { return (p.stats[b].r || 0) - (p.stats[a].r || 0); })[0];
    var bs = p.brain.length ? p.brain[0].score + ' → ' + p.brain[p.brain.length - 1].score : '';
    return rows.map(function (r) { return '<div class="kv"><span>' + r[0] + ' ' + r[1] + '</span><b>' + r[2] + '</b></div>'; }).join('') +
      (best ? '<div class="kv"><span>💪 ' + L('Strongest topic', 'ഏറ്റവും ശക്തം') + '</span><b>' + esc(window.NumaBuddy ? NumaBuddy.topicName(best) : best) + '</b></div>' : '') + (bs ? '<div class="kv"><span>🧠 Brain Score</span><b>' + bs + '</b></div>' : '');
  }

  /* ---------- NOTES ---------- */
  var NOTECAT = [['study', '📘', 'Study', 'പഠനം'], ['todo', '✅', 'To-do', 'ചെയ്യാനുള്ളവ'], ['ideas', '💡', 'Ideas', 'ആശയങ്ങൾ'], ['remember', '📌', 'Remember', 'ഓർമ്മിക്കാൻ']];
  var NOTECOL = ['var(--panel)', 'var(--t1)', 'var(--t2)', 'var(--t3)', 'var(--t4)'];
  function notesPage() {
    var p = P(), q = (view.noteQ || '').toLowerCase(), cat = view.noteCat || '';
    var list = p.notes.filter(function (n) { return (!cat || n.cat === cat) && (!q || (n.title + ' ' + n.body).toLowerCase().indexOf(q) >= 0); })
      .sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || String(b.updated).localeCompare(String(a.updated)); });
    return back() + '<div class="section-title" style="margin-top:12px"><h2>📝 ' + L('My notes', 'എന്റെ നോട്ടുകൾ') + '</h2><button class="btn smallbtn" onclick="NumaPlus.editNote(\'\')">+ ' + L('New', 'പുതിയത്') + '</button></div>' +
      '<div class="askbox" style="border-width:1.5px"><span>🔍</span><input id="noteQ" value="' + esc(view.noteQ || '') + '" placeholder="' + L('Search notes', 'തിരയുക') + '" oninput="NumaPlus.noteSearch(this.value)"></div>' +
      '<div class="pills"><button class="pill2" style="' + (!cat ? 'outline:2px solid var(--accent)' : '') + '" onclick="NumaPlus.noteCat(\'\')">' + L('All', 'എല്ലാം') + '</button>' + NOTECAT.map(function (c) { return '<button class="pill2" style="' + (cat === c[0] ? 'outline:2px solid var(--accent)' : '') + '" onclick="NumaPlus.noteCat(\'' + c[0] + '\')">' + c[1] + ' ' + L(c[2], c[3]) + '</button>'; }).join('') + '</div><div id="noteList">' +
      (list.map(function (n) {
        var done = (n.items || []).filter(function (x) { return x.d; }).length;
        return '<button class="notec" style="display:block;width:100%;text-align:left;background:' + (NOTECOL[n.color || 0]) + ';color:var(--ink)" onclick="NumaPlus.editNote(\'' + n.id + '\')"><b>' + (n.pin ? '📌 ' : '') + esc(n.title || L('Untitled', 'പേരില്ല')) + '</b><div class="small muted">' + esc(String(n.body || '').slice(0, 90)) + ((n.items || []).length ? ' · ✅ ' + done + '/' + n.items.length : '') + '</div></button>';
      }).join('') || '<p class="muted">' + L('No notes yet. Tap “+ New”.', 'നോട്ടുകൾ ഇല്ല. “+ പുതിയത്” അമർത്തൂ.') + '</p>') + '</div>';
  }
  function noteEditPage(id) {
    var p = P(), n = p.notes.find(function (x) { return x.id === id; }) || { id: '', title: '', body: '', cat: view.noteCat || 'study', color: 0, pin: false, items: [] };
    view.draft = JSON.parse(JSON.stringify(n));
    return '<button class="btn secondary smallbtn" onclick="NumaPlus.saveNote(true)">← ' + L('Save & back', 'സേവ് ചെയ്ത് തിരികെ') + '</button><div class="card" style="margin-top:12px;background:' + NOTECOL[n.color || 0] + '">' +
      '<input id="nTitle" placeholder="' + L('Title', 'തലക്കെട്ട്') + '" value="' + esc(n.title) + '" style="font-weight:700;font-size:18px">' +
      '<div class="field"><textarea id="nBody" placeholder="' + L('Write or speak…', 'എഴുതൂ അല്ലെങ്കിൽ പറയൂ…') + '">' + esc(n.body) + '</textarea></div>' +
      '<div class="btnrow" style="margin-top:0"><button class="btn secondary smallbtn" onclick="NumaPlus.dictate(\'nBody\')">🎤 ' + micLabel() + '</button><button class="btn secondary smallbtn" onclick="NumaPlus.micLang()">🔁</button>' + P().stickers.slice(0, 6).map(function (s) { return '<button class="btn secondary smallbtn" onclick="NumaPlus.addSticker(\'nBody\',\'' + s + '\')">' + s + '</button>'; }).join('') + '</div>' +
      '<h3 style="margin-top:14px">✅ ' + L('Checklist', 'ചെക്ക്‌ലിസ്റ്റ്') + '</h3><div id="nItems">' + (n.items || []).map(function (it, i) { return '<label class="checkrow"><input type="checkbox" ' + (it.d ? 'checked' : '') + ' onchange="NumaPlus.noteItem(' + i + ',this.checked)"><span>' + esc(it.t) + '</span></label>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:8px"><input id="nNewItem" placeholder="' + L('Add an item', 'ഒരു ഇനം ചേർക്കൂ') + '"><button class="btn smallbtn" onclick="NumaPlus.noteAddItem()">+</button></div>' +
      '<div class="field"><label>' + L('Type', 'തരം') + '</label><select id="nCat">' + NOTECAT.map(function (c) { return '<option value="' + c[0] + '"' + (n.cat === c[0] ? ' selected' : '') + '>' + c[1] + ' ' + L(c[2], c[3]) + '</option>'; }).join('') + '</select></div>' +
      '<div class="pills">' + NOTECOL.map(function (c, i) { return '<button class="swatch" aria-label="colour ' + i + '" style="background:' + c + ';' + (n.color === i ? 'outline:3px solid var(--accent)' : '') + '" onclick="NumaPlus.noteColor(' + i + ')"></button>'; }).join('') + '</div>' +
      '<label class="checkrow"><input type="checkbox" id="nPin" ' + (n.pin ? 'checked' : '') + '><span>📌 ' + L('Pin to top', 'മുകളിൽ pin ചെയ്യുക') + '</span></label>' +
      '<div class="btnrow"><button class="btn" onclick="NumaPlus.saveNote(true)">' + L('Save', 'സേവ്') + '</button>' + (n.id ? '<button class="btn danger" onclick="NumaPlus.deleteNote()">' + L('Delete', 'ഡിലീറ്റ്') + '</button>' : '') + '</div></div>';
  }
  function readNoteForm() { var d = view.draft; if (!d) return; ['Title', 'Body'].forEach(function (k) { var el = document.getElementById('n' + k); if (el) d[k.toLowerCase()] = el.value; }); var c = document.getElementById('nCat'); if (c) d.cat = c.value; var pn = document.getElementById('nPin'); if (pn) d.pin = pn.checked; }
  function saveNote(leave) {
    readNoteForm(); var d = view.draft, p = P(); if (!d) return;
    if (!d.title.trim() && !d.body.trim() && !(d.items || []).length) { if (leave) A().go('p:notes'); return; }
    d.updated = new Date().toISOString();
    if (!d.id) { d.id = 'n' + Date.now().toString(36); p.notes.push(d); stars(1, L('note saved', 'നോട്ട്')); } else { var i = p.notes.findIndex(function (x) { return x.id === d.id; }); if (i >= 0) p.notes[i] = d; else p.notes.push(d); }
    save(); checkBadges(); if (leave) A().go('p:notes');
  }

  /* ---------- WINS ---------- */
  var CHEERS = [
    ['WOW! That is amazing, {n}! 🎉 I am so proud of you!', 'വൗ! അടിപൊളി, {n}! 🎉 നിന്നെക്കുറിച്ച് എനിക്ക് അഭിമാനം!'],
    ['You worked hard and it shows! 💪 Superstar move!', 'നീ കഠിനാധ്വാനം ചെയ്തു, അതിന്റെ ഫലം! 💪'],
    ['Yesss! 🌟 Write this one in your heart – you did it!', 'യെസ്! 🌟 നീ ചെയ്തു!'],
    ['That is brilliant! 🏆 Every win starts with trying – and you tried!', 'ഗംഭീരം! 🏆 ശ്രമിച്ചതുകൊണ്ടാണ് ജയിച്ചത്!'],
    ['High five! ✋ Mum and Dad will love hearing this!', 'ഹൈ ഫൈവ്! ✋ ഉമ്മയും ഉപ്പയും സന്തോഷിക്കും!']
  ];
  function cheer() { var c = CHEERS[Math.floor(Math.random() * CHEERS.length)]; return L(c[0], c[1]).replace('{n}', name()); }
  function addWin(text) {
    text = String(text || '').trim(); if (!text) return '';
    var p = P(); p.wins.push({ date: today(), text: text.slice(0, 300) }); save(); A().addStars(5); confetti(); checkBadges();
    if (p.wins.length % 5 === 0) { p.certs.push({ id: 'wins' + p.wins.length, title: p.wins.length + ' wins', date: today() }); save(); }
    return cheer();
  }
  function winsPage() {
    var p = P();
    return back() + '<div class="card" style="margin-top:12px"><h2>🥇 ' + L('My wins', 'എന്റെ വിജയങ്ങൾ') + '</h2><p class="muted small">' + L('Big or small – every win counts! Won a prize? Finished homework? Helped a friend? Tell me!', 'ചെറുതോ വലുതോ – എല്ലാ വിജയവും വിലപ്പെട്ടതാണ്! പറയൂ!') + '</p>' +
      '<textarea id="winText" placeholder="' + L('Today I…', 'ഇന്ന് ഞാൻ…') + '"></textarea><div class="btnrow"><button class="btn secondary" onclick="NumaPlus.dictate(\'winText\')">🎤 ' + micLabel() + '</button><button class="btn" onclick="NumaPlus.saveWin()">🎉 ' + L('Celebrate!', 'ആഘോഷിക്കാം!') + '</button></div><div id="winMsg"></div></div>' +
      '<div class="card">' + (p.wins.slice().reverse().map(function (w) { return '<div class="entry"><small class="muted">' + esc(w.date) + '</small><div>🏅 ' + esc(w.text) + '</div></div>'; }).join('') || '<p class="muted">' + L('Your first win is coming soon! 🌱', 'ആദ്യ വിജയം ഉടൻ വരും! 🌱') + '</p>') + '</div>';
  }

  /* ---------- READING ---------- */
  function readingPage() {
    var p = P();
    return back() + '<div class="card" style="margin-top:12px"><h2>📖 ' + L('My reading list', 'എന്റെ വായനാ പട്ടിക') + '</h2>' +
      '<div class="field"><input id="rbTitle" placeholder="' + L('Book title', 'പുസ്തകത്തിന്റെ പേര്') + '"></div><div class="field"><input id="rbAuthor" placeholder="' + L('Author (optional)', 'എഴുത്തുകാരൻ') + '"></div>' +
      '<div class="field"><label>' + L('Rating', 'റേറ്റിംഗ്') + '</label><select id="rbRate"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></div>' +
      '<div class="field"><textarea id="rbNote" placeholder="' + L('What did you like?', 'എന്താണ് ഇഷ്ടപ്പെട്ടത്?') + '" style="min-height:70px"></textarea></div><button class="btn" onclick="NumaPlus.addBook()">+ ' + L('Add book', 'ചേർക്കുക') + '</button></div>' +
      '<div class="card">' + (p.reading.slice().reverse().map(function (b) { return '<div class="entry"><b>' + esc(b.title) + '</b> ' + '⭐'.repeat(b.rating || 0) + '<div class="small muted">' + esc(b.author || '') + ' · ' + esc(b.date) + '</div>' + (b.note ? '<div>' + esc(b.note) + '</div>' : '') + '</div>'; }).join('') || '<p class="muted">' + L('Add the first book you read!', 'ആദ്യ പുസ്തകം ചേർക്കൂ!') + '</p>') + '</div>';
  }

  /* ---------- BADGES & CERTIFICATES ---------- */
  function badgesPage() {
    var p = P();
    return back() + '<div class="section-title" style="margin-top:12px"><h2>🏅 ' + L('Badges', 'ബാഡ്ജുകൾ') + '</h2><span class="tag">' + Object.keys(p.badges).length + '/' + BADGES.length + '</span></div><div class="badges">' +
      BADGES.map(function (b) { var on = !!p.badges[b[0]]; return '<div class="badge ' + (on ? 'on' : '') + '"><span>' + b[1] + '</span><b>' + esc(L(b[2], b[3])) + '</b><small>' + (on ? esc(p.badges[b[0]]) : L('Keep going!', 'തുടരൂ!')) + '</small></div>'; }).join('') + '</div>';
  }
  function certsPage() {
    var p = P();
    return back() + '<div class="section-title" style="margin-top:12px"><h2>🏆 ' + L('My certificates', 'എന്റെ സർട്ടിഫിക്കറ്റുകൾ') + '</h2></div>' +
      (p.certs.slice().reverse().map(function (c, i) { var idx = p.certs.length - 1 - i; return '<div class="cert" style="margin-bottom:12px"><div style="font-size:13px;letter-spacing:2px">CERTIFICATE OF ACHIEVEMENT</div><div style="font-size:34px">🏆</div><div>This is proudly presented to</div><div style="font:700 26px Poppins,serif;margin:6px 0">' + esc(name()) + '</div><div>for <b>' + esc(c.title) + '</b></div><div style="font-size:13px;margin-top:6px">' + esc(c.date) + ' · NUMA</div><button class="btn smallbtn" style="margin-top:10px" onclick="NumaPlus.saveCert(' + idx + ')">⬇️ ' + L('Save picture', 'ചിത്രമായി സേവ്') + '</button></div>'; }).join('') ||
        '<div class="card"><p class="muted">' + L('Certificates arrive with big badges – 30 daily challenges, 10 artworks, 5 books, 5 wins… You can do it! 💪', 'വലിയ badges നേടുമ്പോൾ സർട്ടിഫിക്കറ്റ് കിട്ടും 💪') + '</p></div>');
  }
  function saveCert(i) {
    var c = P().certs[i]; if (!c) return;
    var cv = document.createElement('canvas'); cv.width = 1200; cv.height = 850; var g = cv.getContext('2d');
    g.fillStyle = '#FFFDF5'; g.fillRect(0, 0, 1200, 850); g.strokeStyle = '#C9A227'; g.lineWidth = 18; g.strokeRect(30, 30, 1140, 790); g.lineWidth = 4; g.strokeRect(62, 62, 1076, 726);
    g.fillStyle = '#3a2c12'; g.textAlign = 'center';
    g.font = 'bold 40px Georgia, serif'; g.fillText('CERTIFICATE OF ACHIEVEMENT', 600, 170); g.font = '90px sans-serif'; g.fillText('🏆', 600, 300);
    g.font = '32px Georgia, serif'; g.fillText('This is proudly presented to', 600, 380); g.font = 'bold 76px Georgia, serif'; g.fillText(name(), 600, 480);
    g.font = '36px Georgia, serif'; g.fillText('for ' + c.title, 600, 560); g.font = '28px Georgia, serif'; g.fillText(c.date + '   ·   NUMA My World', 600, 680);
    var url = cv.toDataURL('image/png');
    if (window.NumaAndroid && NumaAndroid.saveImage) NumaAndroid.saveImage('numa-certificate-' + c.id + '.png', url.split(',')[1]);
    else { var a = document.createElement('a'); a.href = url; a.download = 'numa-certificate-' + c.id + '.png'; a.click(); }
  }

  /* ---------- MY AURA (settings she can use) ---------- */
  var BUDDIES = ['🤖', '👭', '👯‍♀️', '🧕', '👧', '👩‍🎨', '👩‍🔬', '👩‍🚀', '🧚‍♀️', '🦄', '🐱', '🦋', '🌸', '🌟', '🌈', '🦉'];
  var STICKERS = ['💖', '✨', '🌸', '🌈', '⭐', '😊', '👭', '🎨', '📚', '🏆', '🎉', '😂', '🥳', '💪', '🍦', '🎀', '🦋', '🌻', '🍓', '🧁', '💫', '👑', '🌙', '☀️'];
  function settingsPage() {
    var p = P(), d = D();
    return back() + '<div class="card" style="margin-top:12px"><h2>✨ ' + L('My Aura', 'എന്റെ Aura') + '</h2><h3>🎨 ' + L('Theme', 'തീം') + '</h3><div class="themegrid">' +
      THEMES.map(function (t) { return '<button class="themebtn ' + (p.theme === t[0] ? 'on' : '') + '" style="background:' + t[2] + ';color:' + (t[0] === 'night' ? '#F3F4F8' : '#2B2A33') + '" onclick="NumaPlus.setTheme(\'' + t[0] + '\')"><i><u style="background:' + t[3] + '"></u><u style="background:' + t[4] + '"></u></i>' + t[1] + '</button>'; }).join('') + '</div>' +
      '<label class="checkrow"><input type="checkbox" ' + (p.autoNight ? 'checked' : '') + ' onchange="NumaPlus.setAuto(this.checked)"><span>🌗 ' + L('Auto: Calm Night after 7 pm', 'Auto: രാത്രി 7 മണിക്ക് ശേഷം Calm Night') + '</span></label>' +
      '<h3 style="margin-top:14px">🔠 ' + L('Text size', 'അക്ഷര വലിപ്പം') + '</h3><div class="btnrow">' + ['A−', 'A', 'A+', 'A++'].map(function (x, i) { return '<button class="btn ' + (p.fs === i ? '' : 'secondary') + '" onclick="NumaPlus.setFs(' + i + ')">' + x + '</button>'; }).join('') + '</div>' +
      '<h3 style="margin-top:14px">🌐 ' + L('Language', 'ഭാഷ') + '</h3><div class="btnrow"><button class="btn ' + (ml() ? 'secondary' : '') + '" onclick="NumaPlus.setLang(\'en\')">English</button><button class="btn ' + (ml() ? '' : 'secondary') + '" onclick="NumaPlus.setLang(\'ml\')">മലയാളം</button></div>' +
      '<label class="checkrow"><input type="checkbox" ' + (p.eyeRest ? 'checked' : '') + ' onchange="NumaPlus.setEye(this.checked)"><span>👀 ' + L('Eye rest reminder every 20 minutes', '20 മിനിറ്റിൽ കണ്ണിന് വിശ്രമം') + '</span></label></div>' +
      '<div class="card"><h2>🤖 ' + L('My Buddy', 'എന്റെ Buddy') + '</h2><div class="field"><label>' + L('Buddy’s name', 'Buddy-യുടെ പേര്') + '</label><input id="bName" value="' + esc(p.buddy.name) + '" onchange="NumaPlus.setBuddyName(this.value)"></div><div class="stickers">' +
      BUDDIES.map(function (b) { return '<button class="stk ' + (p.buddy.icon === b && !p.buddy.img ? 'on' : '') + '" onclick="NumaPlus.setBuddy(\'' + b + '\')">' + b + '</button>'; }).join('') + '</div>' +
      '<div class="btnrow"><button class="btn secondary smallbtn" onclick="NumaPlus.open(\'gallery:buddy\')">🖼️ ' + L('Use my drawing as Buddy', 'എന്റെ ചിത്രം Buddy ആക്കാം') + '</button><button class="btn secondary smallbtn" onclick="NumaPlus.open(\'gallery:avatar\')">🙂 ' + L('Use my drawing as my picture', 'എന്റെ ചിത്രം profile ആക്കാം') + '</button></div></div>' +
      '<div class="card"><h2>💖 ' + L('Sticker pack', 'Sticker pack') + '</h2><p class="muted small">' + L('Unlock new stickers for diary and notes – 20 ⭐ each.', 'പുതിയ stickers – 20 ⭐ വീതം.') + '</p><div class="stickers">' +
      STICKERS.map(function (s) { var on = p.stickers.indexOf(s) >= 0; return '<button class="stk ' + (on ? 'on' : 'locked') + '" onclick="NumaPlus.unlockSticker(\'' + s + '\')">' + s + '</button>'; }).join('') + '</div></div>' +
      '<div class="card"><h2>ℹ️ ' + L('App', 'ആപ്പ്') + '</h2><div class="kv"><span>' + L('Version', 'Version') + '</span><b>' + esc(verName()) + '</b></div>' + (p.update && p.update.code > curVersion() ? '<button class="btn" style="margin-top:10px" onclick="NumaPlus.doUpdate()">🎉 ' + L('Update to ', 'Update: ') + esc(p.update.name) + '</button>' : '') +
      '<div class="btnrow"><button class="btn secondary smallbtn" onclick="NumaPlus.checkUpdate(true)">🔄 ' + L('Check for updates', 'Update ഉണ്ടോ നോക്കൂ') + '</button><button class="btn secondary smallbtn" onclick="NumaPlus.open(\'admin\')">🔐 ' + L('Parent admin', 'രക്ഷിതാവ് (Admin)') + '</button></div></div>';
  }

  /* ---------- ADMIN ---------- */
  async function sha(s) { if (window.crypto && crypto.subtle) { var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); } var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 'x' + h; }
  function randCode() { var c = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', o = ''; var a = new Uint32Array(10); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 1e9; }); a.forEach(function (x, i) { o += c[x % c.length] + (i === 4 ? '-' : ''); }); return o; }
  function adminOk() { return unlockedAdmin && Date.now() - unlockedAdmin < 15 * 60e3; }
  function adminPage() {
    var p = P();
    if (!p.admin) return back() + '<div class="card" style="margin-top:12px"><h2>🔐 ' + L('Create the parent admin password', 'Admin password ഉണ്ടാക്കുക') + '</h2><p class="muted small">' + L('Only for parents. Use at least 6 characters.', 'രക്ഷിതാവിന് മാത്രം. കുറഞ്ഞത് 6 അക്ഷരം.') + '</p><div class="field"><input id="ap1" type="password" placeholder="Password"></div><div class="field"><input id="ap2" type="password" placeholder="' + L('Repeat password', 'വീണ്ടും') + '"></div><button class="btn" onclick="NumaPlus.adminCreate()">' + L('Create', 'ഉണ്ടാക്കുക') + '</button><div id="apMsg"></div></div>';
    if (!adminOk()) return back() + '<div class="card" style="margin-top:12px"><h2>🔐 ' + L('Parent admin', 'Admin') + '</h2><div class="field"><input id="ap1" type="password" placeholder="Password"></div><button class="btn" onclick="NumaPlus.adminLogin()">' + L('Open', 'തുറക്കുക') + '</button><details style="margin-top:14px"><summary class="muted small">' + L('Forgot the password?', 'Password മറന്നോ?') + '</summary><div class="field"><input id="arc" placeholder="' + L('Recovery code', 'Recovery code') + '"></div><button class="btn secondary smallbtn" onclick="NumaPlus.adminRecover()">' + L('Use recovery code', 'Recovery code ഉപയോഗിക്കുക') + '</button></details><div id="apMsg"></div></div>';
    var w = p.wheel, pending = w.log.map(function (x, i) { return [x, i]; }).filter(function (a) { return !a[0].given; });
    var owed = pending.reduce(function (s, a) { return s + (a[0].money || 0); }, 0);
    return back() + '<div class="section-title" style="margin-top:12px"><h2>🔐 ' + L('Parent admin', 'Admin') + '</h2><button class="btn secondary smallbtn" onclick="NumaPlus.adminLock()">🔒 ' + L('Lock', 'പൂട്ടുക') + '</button></div>' +
      '<div class="card"><h3>🎁 ' + L('Prizes to give', 'കൊടുക്കാനുള്ള സമ്മാനങ്ങൾ') + (owed ? ' · ₹' + owed : '') + '</h3>' + (pending.map(function (a) { return '<div class="kv"><span>' + esc(a[0].icon + ' ' + a[0].label) + '<br><small class="muted">' + esc(a[0].date) + '</small></span><button class="btn smallbtn" onclick="NumaPlus.prizeGiven(' + a[1] + ')">' + L('Given ✓', 'കൊടുത്തു ✓') + '</button></div>'; }).join('') || '<p class="muted">' + L('Nothing pending.', 'ഒന്നുമില്ല.') + '</p>') + '</div>' +
      '<div class="card"><h3>🎡 ' + L('Spin wheel settings', 'Spin wheel') + '</h3><div class="grid"><div class="field"><label>' + L('Stars per spin', 'ഒരു spin-ന് stars') + '</label><input id="wCost" type="number" min="1" value="' + w.cost + '"></div><div class="field"><label>' + L('Spins per week', 'ആഴ്ചയിൽ spins') + '</label><input id="wPer" type="number" min="0" value="' + w.perWeek + '"></div></div>' +
      '<div class="field"><label>' + L('Show prizes', 'സമ്മാനങ്ങൾ കാണിക്കുക') + '</label><select id="wMode"><option value="alternate"' + (w.mode === 'alternate' ? ' selected' : '') + '>' + L('Alternate weeks (visible / surprise)', 'ആഴ്ച മാറിമാറി') + '</option><option value="show"' + (w.mode === 'show' ? ' selected' : '') + '>' + L('Always visible', 'എപ്പോഴും കാണാം') + '</option><option value="surprise"' + (w.mode === 'surprise' ? ' selected' : '') + '>' + L('Always surprise', 'എപ്പോഴും surprise') + '</option></select></div>' +
      '<p class="muted small">' + L('Prize · chance weight (bigger = more often). Total weight: ', 'സമ്മാനം · സാധ്യത. ആകെ: ') + (w.prizes.reduce(function (s, x) { return s + Number(x.w || 0); }, 0) + Number(w.funW || 0)) + '</p>' +
      w.prizes.map(function (x, i) { return '<div style="display:grid;grid-template-columns:52px 1fr 70px 70px 40px;gap:6px;margin-bottom:6px"><input data-wi="' + i + '" data-k="icon" value="' + esc(x.icon) + '"><input data-wi="' + i + '" data-k="label" value="' + esc(x.label) + '"><input data-wi="' + i + '" data-k="money" type="number" value="' + (x.money || 0) + '" title="₹"><input data-wi="' + i + '" data-k="w" type="number" value="' + x.w + '" title="weight"><button class="btn danger smallbtn" onclick="NumaPlus.prizeDel(' + i + ')">✕</button></div>'; }).join('') +
      '<div class="field"><label>' + L('Weight of the 3 fun (non-money) prizes together', 'പണമല്ലാത്ത 3 സമ്മാനങ്ങളുടെ ആകെ weight') + '</label><input id="wFun" type="number" min="0" value="' + (w.funW || 0) + '"></div>' +
      '<div class="btnrow"><button class="btn secondary smallbtn" onclick="NumaPlus.prizeAdd()">+ ' + L('Add prize', 'സമ്മാനം ചേർക്കുക') + '</button><button class="btn" onclick="NumaPlus.saveWheel()">' + L('Save wheel', 'സേവ്') + '</button></div></div>' +
      '<div class="card"><h3>⭐ ' + L('Stars', 'Stars') + ': ' + (D().stars || 0) + '</h3><div style="display:flex;gap:8px"><input id="aStars" type="number" placeholder="+10 / -10"><button class="btn" onclick="NumaPlus.adjStars()">' + L('Apply', 'ശരി') + '</button></div></div>' +
      '<div class="card"><h3>🎂 ' + L('Birthday', 'പിറന്നാൾ') + '</h3><div class="field"><label>' + L('Birthday (month-day)', 'തീയതി (MM-DD)') + '</label><input id="aBday" value="' + esc(p.birthday) + '" placeholder="04-02"></div><div class="field"><label>💌 ' + L('Secret letter (opens on her birthday)', 'രഹസ്യ കത്ത്') + '</label><textarea id="aLetter">' + esc(p.letter) + '</textarea></div>' +
      '<div class="field"><label>👨‍👩‍👧 ' + L('Family quiz – one per line: question = answer', 'കുടുംബ quiz – ഓരോ വരിയിൽ: ചോദ്യം = ഉത്തരം') + '</label><textarea id="aFq">' + esc(p.familyQuiz.map(function (q) { return q.q + ' = ' + q.a; }).join('\n')) + '</textarea></div><button class="btn" onclick="NumaPlus.saveBday()">' + L('Save', 'സേവ്') + '</button></div>' +
      '<div class="card"><h3>💌 ' + L('Notes from home (one per line, shown on Home)', 'വീട്ടിൽ നിന്നുള്ള കുറിപ്പുകൾ (ഓരോ വരിയിൽ)') + '</h3><textarea id="aNotes">' + esc(p.parentNotes.join('\n')) + '</textarea><button class="btn" onclick="NumaPlus.saveNotesHome()">' + L('Save', 'സേവ്') + '</button></div>' +
      '<div class="card"><h3>🔑 PIN</h3><div class="btnrow"><button class="btn secondary" onclick="NumaPlus.resetPin(\'diary\')">' + L('Reset diary PIN', 'ഡയറി PIN reset') + '</button><button class="btn secondary" onclick="NumaPlus.resetPin(\'family\')">' + L('Reset family PIN', 'Family PIN reset') + '</button></div><div class="field"><label>' + L('Set a diary PIN (4–8 digits, empty = no lock)', 'ഡയറി PIN (4–8 അക്കം)') + '</label><div style="display:flex;gap:8px"><input id="aDpin" inputmode="numeric" maxlength="8"><button class="btn" onclick="NumaPlus.setDiaryPin()">OK</button></div></div></div>' +
      '<div class="card"><h3>📊 ' + L('Weekly report', 'ആഴ്ചയിലെ report') + '</h3>' + report() + '</div>' +
      '<div class="card"><h3>🌟 ' + L('Questions Buddy could grow on', 'Buddy-ക്ക് പഠിക്കാനുള്ള ചോദ്യങ്ങൾ') + ' (' + p.unknown.length + ')</h3><p class="muted small">' + L('She asked these and Buddy showed related facts instead. Send this list to make a new knowledge pack.', 'ഇവയ്ക്കുള്ള ഉത്തരങ്ങൾ pack ആയി ചേർക്കാം.') + '</p>' + p.unknown.slice(-30).reverse().map(function (u) { return '<div class="kv"><span>' + esc(u.q) + '</span><small class="muted">' + esc(u.date) + '</small></div>'; }).join('') + '<div class="btnrow"><button class="btn secondary smallbtn" onclick="NumaPlus.exportUnknown()">⬇️ ' + L('Save list', 'സേവ്') + '</button><button class="btn danger smallbtn" onclick="NumaPlus.clearUnknown()">' + L('Clear', 'മായ്ക്കുക') + '</button></div></div>' +
      '<div class="card"><h3>⏰ ' + L('Daily time reminder', 'ദിവസ സമയ ഓർമ്മപ്പെടുത്തൽ') + '</h3><p class="muted small">' + L('Shows a gentle “time to rest” note on Home after this many minutes (0 = off). Today: ', 'ഇത്രയും മിനിറ്റിന് ശേഷം ഓർമ്മപ്പെടുത്തൽ (0 = off). ഇന്ന്: ') + (p.usage.date === today() ? p.usage.min : 0) + ' min</p><div style="display:flex;gap:8px"><input id="aLimit" type="number" min="0" value="' + (p.limit || 0) + '"><button class="btn" onclick="NumaPlus.setLimit()">OK</button></div></div>' +
      '<div class="card"><h3>📦 ' + L('Content packs', 'Content packs') + '</h3><p class="muted small">' + L('New knowledge downloads by itself when online. You can also add a pack file here.', 'ഇന്റർനെറ്റ് ഉള്ളപ്പോൾ തനിയെ ഡൗൺലോഡ് ആകും.') + '</p>' + packList() + '<input type="file" id="packFile" accept=".json,application/json"><div class="btnrow"><button class="btn secondary smallbtn" onclick="NumaPlus.importPack()">📥 ' + L('Add pack from file', 'File-ൽ നിന്ന് ചേർക്കുക') + '</button><button class="btn secondary smallbtn" onclick="NumaPlus.syncPacks(true)">🔄 ' + L('Check online', 'Online നോക്കുക') + '</button></div></div>' +
      '<div class="card"><h3>💾 Backup</h3><p class="muted small">' + L('Save a backup at least once a month (diary, stars, notes, papers…). Drawings are saved separately from the gallery.', 'മാസത്തിലൊരിക്കൽ backup എടുക്കുക.') + '</p><div class="btnrow"><button class="btn" onclick="exportData()">⬇️ ' + L('Download full backup', 'Backup ഡൗൺലോഡ്') + '</button><button class="btn secondary" onclick="NumaPlus.open(\'gallery\')">🖼️ ' + L('Gallery backup', 'ഗാലറി backup') + '</button><button class="btn secondary" onclick="subpage=\'settings\';render()">' + L('Profile & restore', 'Profile & restore') + '</button></div></div>' +
      '<div class="card"><h3>🔑 ' + L('Change admin password', 'Admin password മാറ്റുക') + '</h3><div class="field"><input id="ap1" type="password" placeholder="' + L('New password', 'പുതിയ password') + '"></div><div class="field"><input id="ap2" type="password" placeholder="' + L('Repeat', 'വീണ്ടും') + '"></div><button class="btn" onclick="NumaPlus.adminCreate()">' + L('Change', 'മാറ്റുക') + '</button><div id="apMsg"></div></div>';
  }
  function report() {
    var p = P(), d = D(), since = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
    var topics = Object.keys(p.stats).map(function (k) { var s = p.stats[k], tot = (s.r || 0) + (s.w || 0); return [k, tot ? Math.round((s.r || 0) * 100 / tot) : 0, tot]; }).filter(function (x) { return x[2]; }).sort(function (a, b) { return b[1] - a[1]; });
    return '<div class="kv"><span>📔 ' + L('Diary days this week', 'ഈ ആഴ്ച ഡയറി') + '</span><b>' + d.diary.filter(function (x) { return x.date >= since; }).length + '</b></div>' +
      '<div class="kv"><span>⚡ ' + L('Daily challenge streak', 'ചാലഞ്ച് streak') + '</span><b>' + (p.daily.streak || 0) + '</b></div><div class="kv"><span>❓ ' + L('Questions asked (all time)', 'ചോദ്യങ്ങൾ') + '</span><b>' + p.asked + '</b></div>' +
      '<div class="kv"><span>🧠 Brain Score</span><b>' + (p.brain.slice(-3).map(function (b) { return b.score; }).join(' → ') || '–') + '</b></div>' +
      topics.map(function (t) { return '<div class="kv"><span>' + esc(window.NumaBuddy ? NumaBuddy.topicName(t[0]) : t[0]) + '</span><b>' + t[1] + '% · ' + t[2] + ' Q</b></div>'; }).join('') +
      (topics.length ? '<p class="small muted">' + L('Strongest: ', 'ശക്തം: ') + esc(NumaBuddy.topicName(topics[0][0])) + ' · ' + L('Needs practice: ', 'പരിശീലനം വേണം: ') + esc(NumaBuddy.topicName(topics[topics.length - 1][0])) + '</p>' : '');
  }

  /* ---------- eye rest & usage ---------- */
  var activeSec = 0;
  setInterval(function () {
    if (!window.NumaApp || document.hidden) return;
    var p = P(); activeSec += 30;
    if (p.usage.date !== today()) { p.usage = { date: today(), min: 0 }; }
    if (activeSec % 60 === 0) { p.usage.min++; save(); }
    if (p.eyeRest && activeSec >= 20 * 60 && !document.querySelector('.eyerest')) { activeSec = 0; eyeRest(); }
  }, 30000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) activeSec = Math.max(0, activeSec - 120); });
  function eyeRest() {
    var o = document.createElement('div'); o.className = 'eyerest';
    o.innerHTML = '<div class="card"><div style="font-size:48px">👀🌳</div><h2>' + L('Eye break!', 'കണ്ണിന് വിശ്രമം!') + '</h2><p>' + L('Look at something far away for 20 seconds. Blink slowly.', '20 സെക്കന്റ് ദൂരെയുള്ള ഒന്നിലേക്ക് നോക്കൂ. പതുക്കെ കണ്ണ് ചിമ്മൂ.') + '</p><div class="bigq" id="eyeN">20</div><button class="btn secondary" id="eyeSkip">' + L('Skip', 'ഒഴിവാക്കുക') + '</button></div>';
    document.body.appendChild(o); var n = 20, t = setInterval(function () { n--; var e = document.getElementById('eyeN'); if (e) e.textContent = n; if (n <= 0) { clearInterval(t); o.remove(); A().addStars(1); toast('+1 ⭐ ' + L('Fresh eyes!', 'കണ്ണ് ഫ്രഷ്!')); } }, 1000);
    o.querySelector('#eyeSkip').onclick = function () { clearInterval(t); o.remove(); };
  }

  /* ---------- updates & packs ---------- */
  function curVersion() { try { return window.NumaAndroid && NumaAndroid.getVersionCode ? Number(NumaAndroid.getVersionCode()) : 0; } catch (e) { return 0; } }
  function verName() { try { return window.NumaAndroid && NumaAndroid.getAppVersion ? NumaAndroid.getAppVersion() : 'web'; } catch (e) { return 'web'; } }
  function checkUpdate(manual) {
    var p = P(); if (!manual && Date.now() - (p.lastCheck || 0) < 6 * 3600e3) return; if (navigator.onLine === false) { if (manual) toast(L('You are offline.', 'ഇന്റർനെറ്റ് ഇല്ല.')); return; }
    p.lastCheck = Date.now(); save();
    fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.tag_name) { if (manual) toast(L('No update found.', 'Update ഇല്ല.')); return; }
      var m = /(\d+)$/.exec(j.tag_name), code = m ? Number(m[1]) : 0, asset = (j.assets || []).find(function (a) { return /\.apk$/i.test(a.name); });
      if (!asset) return;
      p.update = { code: code, name: j.tag_name.replace(/^v/, ''), url: asset.browser_download_url }; save();
      if (manual) toast(code > curVersion() ? L('🎉 Update available!', '🎉 Update ലഭ്യം!') : L('You have the latest version ✓', 'ഏറ്റവും പുതിയ version ✓'));
      if (code > curVersion() && ['home'].indexOf(A().page()) >= 0 && !A().subpage()) A().render();
    }).catch(function () { if (manual) toast(L('Could not check right now.', 'ഇപ്പോൾ നോക്കാൻ കഴിഞ്ഞില്ല.')); });
  }
  function doUpdate() {
    var u = P().update; if (!u) return;
    if (window.NumaAndroid && NumaAndroid.openUrl) { NumaAndroid.openUrl(u.url); toast(L('Downloading… then tap the file and choose Install.', 'ഡൗൺലോഡ് ആകുന്നു… എന്നിട്ട് file തുറന്ന് Install അമർത്തൂ.')); }
    else window.open(u.url, '_blank');
  }
  function packs() { try { return JSON.parse(localStorage.getItem('numa_packs_v1') || '{}'); } catch (e) { return {}; } }
  function storePack(j) {
    if (!j || typeof j !== 'object' || !j.id || !Array.isArray(j.items)) throw Error('Not a NUMA pack');
    var all = packs(); all[String(j.id).slice(0, 60)] = { id: String(j.id).slice(0, 60), title: String(j.title || j.id).slice(0, 80), version: Number(j.version) || 1, items: j.items.slice(0, 3000), news: Array.isArray(j.news) ? j.news.slice(0, 60) : [], added: today() };
    localStorage.setItem('numa_packs_v1', JSON.stringify(all)); if (window.NumaBuddy) NumaBuddy.reindex();
  }
  function packList() { var all = packs(), k = Object.keys(all); return k.length ? k.map(function (id) { return '<div class="kv"><span>📦 ' + esc(all[id].title) + '</span><small class="muted">v' + all[id].version + ' · ' + all[id].items.length + '</small></div>'; }).join('') : '<p class="muted small">' + L('No extra packs yet.', 'ഇതുവരെ ഇല്ല.') + '</p>'; }
  function syncPacks(manual) {
    if (navigator.onLine === false) return;
    var base = 'https://raw.githubusercontent.com/' + REPO + '/main/packs/';
    fetch(base + 'index.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (idx) {
      if (!idx || !Array.isArray(idx.packs)) { if (manual) toast(L('No packs online yet.', 'Online packs ഇല്ല.')); return; }
      var all = packs(), jobs = idx.packs.filter(function (x) { return x && x.id && x.file && /^[\w.-]+\.json$/.test(x.file) && (!all[x.id] || all[x.id].version < (Number(x.version) || 1)); });
      if (!jobs.length) { if (manual) toast(L('Packs are up to date ✓', 'Packs പുതിയതാണ് ✓')); return; }
      return Promise.all(jobs.map(function (x) { return fetch(base + x.file, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { j.id = x.id; j.version = Number(x.version) || 1; storePack(j); }); })).then(function () { toast('📦 ' + L('New things to learn arrived!', 'പുതിയ അറിവുകൾ എത്തി!')); });
    }).catch(function () { if (manual) toast(L('Could not check right now.', 'ഇപ്പോൾ നോക്കാൻ കഴിഞ്ഞില്ല.')); });
  }

  /* ---------- sub-page table ---------- */
  var SUB = {
    wheel: wheelPage, birthday: birthdayPage, notes: notesPage, note: noteEditPage, wins: winsPage, reading: readingPage,
    badges: badgesPage, certs: certsPage, settings: settingsPage, admin: adminPage, routine: routinePage
  };

  /* ---------- public API ---------- */
  window.NumaPlus = {
    handles: handles, page: pageHtml, P: P, L: L, esc: esc, toast: toast, confetti: confetti, stars: stars, today: today, checkBadges: checkBadges, addWin: addWin, cheer: cheer, name: name, dictate: dictate, micLabel: micLabel, backBtn: back,
    avatarHtml: avatarHtml,
    after: function (page, sub) { decorate(page, sub); if (window.NumaBuddy) NumaBuddy.after(page, sub); if (window.NumaArt) NumaArt.after(page, sub); checkBadges(); },
    decorate: decorate,
    tabFor: function (pg) { return TABMAP[pg] || 'me'; },
    tabLabel: function (k) { var l = TABLABEL[k] || [k]; return L(l[0], l[1]); },
    parentTab: function (pg) { var t = TABMAP[pg] || 'home'; return t === pg ? 'home' : t; },
    back: function (page, sub) { if (sub && sub.indexOf('p:') === 0) { var k = sub.slice(2); A().go(k.indexOf('note:') === 0 ? 'p:notes' : k.indexOf('artview:') === 0 ? 'p:gallery' : k.indexOf('topic:') === 0 && k.split(':').length > 2 ? 'p:' + k.split(':').slice(0, 2).join(':') : ''); return true; } if (page === 'diary') diaryOpen = false; return false; },
    goBack: function () { window.NumaApp.back(); },
    open: function (k) { A().go('p:' + k); },
    setTheme: function (t) { P().theme = t; save(); applyTheme(); A().render(); }, setAuto: function (v) { P().autoNight = v; save(); applyTheme(); },
    setFs: function (i) { P().fs = i; save(); applyTheme(); A().render(); }, setLang: function (l) { D().lang = l; save(); A().render(); },
    setEye: function (v) { P().eyeRest = v; save(); }, setBuddy: function (b) { var p = P(); p.buddy.icon = b; p.buddy.img = ''; save(); A().render(); },
    setBuddyName: function (v) { P().buddy.name = String(v || 'Buddy').trim().slice(0, 20) || 'Buddy'; save(); },
    unlockSticker: function (s) { var p = P(), d = D(); if (p.stickers.indexOf(s) >= 0) return; if ((d.stars || 0) < 20) { toast(L('You need 20 ⭐ 🌟', '20 ⭐ വേണം 🌟')); return; } d.stars -= 20; p.stickers.push(s); save(); toast(s + ' ' + L('unlocked!', 'കിട്ടി!')); A().render(); },
    addSticker: addSticker, micLang: micLangToggle, unlockDiary: unlockDiary,
    spin: spin, sealCapsule: sealCapsule,
    editNote: function (id) { A().go('p:note:' + id); }, noteSearch: function (v) { view.noteQ = v; var l = document.getElementById('noteList'); var h = notesPage(); var tmp = document.createElement('div'); tmp.innerHTML = h; var nl = tmp.querySelector('#noteList'); if (l && nl) l.innerHTML = nl.innerHTML; },
    noteCat: function (c) { view.noteCat = c; A().render(); }, saveNote: saveNote,
    noteItem: function (i, on) { readNoteForm(); view.draft.items[i].d = on; }, noteAddItem: function () { readNoteForm(); var e = document.getElementById('nNewItem'); if (!e || !e.value.trim()) return; view.draft.items = view.draft.items || []; view.draft.items.push({ t: e.value.trim(), d: false }); saveNote(false); var id = view.draft.id; A().go('p:note:' + id); },
    noteColor: function (i) { readNoteForm(); view.draft.color = i; saveNote(false); A().go('p:note:' + view.draft.id); },
    deleteNote: function () { if (!confirm(L('Delete this note?', 'ഈ നോട്ട് ഡിലീറ്റ് ചെയ്യട്ടേ?'))) return; var p = P(); p.notes = p.notes.filter(function (x) { return x.id !== view.draft.id; }); save(); A().go('p:notes'); },
    saveWin: function () { var e = document.getElementById('winText'); var msg = addWin(e && e.value); if (!msg) return; var m = document.getElementById('winMsg'); A().render(); setTimeout(function () { var m2 = document.getElementById('winMsg'); if (m2) m2.innerHTML = '<div class="bubble" style="margin-top:12px">' + esc(msg) + '</div>'; }, 50); },
    addBook: function () { var t = (document.getElementById('rbTitle') || {}).value || ''; if (!t.trim()) return; var p = P(); p.reading.push({ title: t.trim().slice(0, 120), author: ((document.getElementById('rbAuthor') || {}).value || '').trim().slice(0, 80), rating: Number((document.getElementById('rbRate') || {}).value) || 5, note: ((document.getElementById('rbNote') || {}).value || '').trim().slice(0, 500), date: today() }); save(); stars(5, '📚'); checkBadges(); A().render(); },
    saveCert: saveCert,
    adminCreate: async function () {
      var a = document.getElementById('ap1').value, b = document.getElementById('ap2').value, m = document.getElementById('apMsg');
      if (a.length < 6) { m.innerHTML = '<p class="muted">' + L('Use at least 6 characters.', 'കുറഞ്ഞത് 6 അക്ഷരം.') + '</p>'; return; } if (a !== b) { m.innerHTML = '<p class="muted">' + L('Passwords do not match.', 'Passwords ഒന്നല്ല.') + '</p>'; return; }
      var p = P(), first = !p.admin, salt = randCode(), code = randCode();
      p.admin = { salt: salt, hash: await sha(salt + a), rec: first || !p.admin.rec ? await sha('rec' + code) : p.admin.rec }; save(); unlockedAdmin = Date.now();
      if (first) { A().go('p:admin'); setTimeout(function () { alert(L('Recovery code (write it down and keep it safe – it is shown only once):\n\n', 'Recovery code (എഴുതി സൂക്ഷിക്കുക – ഒരിക്കൽ മാത്രം കാണിക്കും):\n\n') + code); }, 100); }
      else { toast(L('Password changed ✓', 'Password മാറ്റി ✓')); A().render(); }
    },
    adminLogin: async function () { var p = P(), a = document.getElementById('ap1').value; if (await sha(p.admin.salt + a) === p.admin.hash) { unlockedAdmin = Date.now(); A().render(); } else document.getElementById('apMsg').innerHTML = '<p class="muted">' + L('Wrong password.', 'Password തെറ്റാണ്.') + '</p>'; },
    adminRecover: async function () { var p = P(), c = (document.getElementById('arc').value || '').trim().toUpperCase(); if (c && await sha('rec' + c) === p.admin.rec) { unlockedAdmin = Date.now(); A().render(); setTimeout(function () { toast(L('Now set a new password below.', 'താഴെ പുതിയ password സെറ്റ് ചെയ്യൂ.')); }, 200); } else document.getElementById('apMsg').innerHTML = '<p class="muted">' + L('That code is not right.', 'Code ശരിയല്ല.') + '</p>'; },
    adminLock: function () { unlockedAdmin = 0; A().render(); },
    prizeGiven: function (i) { if (!adminOk()) return; P().wheel.log[i].given = true; save(); A().render(); },
    prizeAdd: function () { if (!adminOk()) return; P().wheel.prizes.push({ id: 'c' + Date.now().toString(36), label: '₹50', icon: '💵', money: 50, w: 5 }); save(); A().render(); },
    prizeDel: function (i) { if (!adminOk()) return; P().wheel.prizes.splice(i, 1); save(); A().render(); },
    saveWheel: function () {
      if (!adminOk()) return; var w = P().wheel;
      document.querySelectorAll('[data-wi]').forEach(function (el) { var x = w.prizes[Number(el.dataset.wi)]; if (!x) return; var k = el.dataset.k; x[k] = k === 'money' || k === 'w' ? Math.max(0, Number(el.value) || 0) : el.value.slice(0, 40); });
      w.cost = Math.max(1, Number(document.getElementById('wCost').value) || 50); w.perWeek = Math.max(0, Number(document.getElementById('wPer').value) || 0); w.mode = document.getElementById('wMode').value; w.funW = Math.max(0, Number(document.getElementById('wFun').value) || 0);
      save(); toast(L('Wheel saved ✓', 'സേവ് ചെയ്തു ✓')); A().render();
    },
    adjStars: function () { if (!adminOk()) return; var n = Number(document.getElementById('aStars').value) || 0; var d = D(); d.stars = Math.max(0, (d.stars || 0) + n); save(); A().render(); },
    saveBday: function () {
      if (!adminOk()) return; var p = P(), b = (document.getElementById('aBday').value || '').trim();
      if (!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(b)) { toast(L('Use MM-DD, e.g. 04-02', 'MM-DD രൂപത്തിൽ, ഉദാ. 04-02')); return; }
      p.birthday = b; p.letter = document.getElementById('aLetter').value.slice(0, 5000);
      p.familyQuiz = document.getElementById('aFq').value.split('\n').map(function (l) { var i = l.indexOf('='); return i > 0 ? { q: l.slice(0, i).trim(), a: l.slice(i + 1).trim() } : null; }).filter(Boolean).slice(0, 30);
      save(); toast(L('Saved ✓', 'സേവ് ✓'));
    },
    saveNotesHome: function () { if (!adminOk()) return; P().parentNotes = document.getElementById('aNotes').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 60); save(); toast(L('Saved ✓', 'സേവ് ✓')); },
    resetPin: function (k) { if (!adminOk()) return; if (k === 'diary') { P().diaryPin = ''; diaryOpen = false; } else D().parentPin = ''; save(); toast(L('PIN removed ✓ – a new one can be set.', 'PIN മാറ്റി ✓')); },
    setDiaryPin: function () { if (!adminOk()) return; var v = document.getElementById('aDpin').value.trim(); if (v && !/^\d{4,8}$/.test(v)) { toast('4–8 digits'); return; } P().diaryPin = v; diaryOpen = false; save(); toast(v ? '🔒 ✓' : '🔓 ✓'); },
    setLimit: function () { if (!adminOk()) return; P().limit = Math.max(0, Number(document.getElementById('aLimit').value) || 0); save(); toast('✓'); },
    exportUnknown: function () { var t = P().unknown.map(function (u) { return u.date + '  ' + u.q; }).join('\n'); if (window.NumaCloud) NumaCloud.saveFile('numa-buddy-questions-' + today() + '.txt', 'text/plain', t); },
    clearUnknown: function () { if (!adminOk() || !confirm('Clear?')) return; P().unknown = []; save(); A().render(); },
    importPack: function () { var f = (document.getElementById('packFile') || {}).files; if (!f || !f[0]) { toast(L('Choose a pack file first.', 'ആദ്യം file തിരഞ്ഞെടുക്കൂ.')); return; } var r = new FileReader(); r.onload = function () { try { storePack(JSON.parse(r.result)); toast('📦 ✓'); A().render(); } catch (e) { toast(L('That file is not a NUMA pack.', 'ഇത് NUMA pack അല്ല.')); } }; r.readAsText(f[0]); },
    packs: packs, syncPacks: syncPacks, checkUpdate: checkUpdate, doUpdate: doUpdate,
    recordStat: function (topic, ok) { var p = P(); var s = p.stats[topic] = p.stats[topic] || { r: 0, w: 0 }; if (ok) s.r++; else s.w++; save(); },
    bdayInfo: bdayInfo
  };

  function boot() { if (!window.NumaApp) { setTimeout(boot, 50); return; } applyTheme(); }
  boot();
  setInterval(function () { if (window.NumaApp) applyTheme(); }, 10 * 60e3);
  // Automatic checks only inside the phone app (the PC server page blocks outside connections on purpose).
  setTimeout(function () { if (window.NumaAndroid) { checkUpdate(false); syncPacks(false); } }, 4000);
})();
