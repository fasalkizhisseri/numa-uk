/* NUMA UK – Games World (brain training, creative, relaxation), Rewards & badges,
 * downloaded learning packs. 100% offline. Uses window.NumaApp provided by the main app. */
(function () {
  'use strict';
  function A() { return window.NumaApp; }
  function D() { return A().data; }
  function ml() { return D().lang === 'ml'; }
  function L(en, m) { return ml() ? m : en; }
  function esc(s) { return A().esc(s); }
  function today() { return A().today(); }
  var DAILY_GAME_STAR_CAP = 15;

  function award(n, game) {
    var d = D(); d.gameLog = d.gameLog || {}; var day = d.gameLog[today()] || (d.gameLog[today()] = { stars: 0, plays: {} });
    day.plays[game] = (day.plays[game] || 0) + 1;
    var give = Math.max(0, Math.min(n, DAILY_GAME_STAR_CAP - day.stars));
    day.stars += give; A().save();
    if (give) A().addStars(give);
    return give;
  }
  function back(to) { return '<button class="btn secondary smallbtn" onclick="NumaApp.go(\'' + (to === undefined ? 'games' : to) + '\')">← ' + L('Back', 'തിരികെ') + '</button>'; }
  function stop() { if (state.timer) { clearInterval(state.timer); state.timer = null; } if (state.breath) { clearTimeout(state.breath); state.breath = null; } }
  var state = {};

  // ---------------- hub ----------------
  var GAMES = [
    ['brain', 'memory', '🧩', 'Memory Match', 'ഓർമ്മ ജോഡി', 'Find all the pairs.', 'ജോഡികൾ കണ്ടെത്തൂ.'],
    ['brain', 'maths', '⚡', 'Maths Sprint', 'ഗണിത വേഗം', '60 seconds of quick sums.', '60 സെക്കൻഡ് വേഗ ഗണിതം.'],
    ['brain', 'scramble', '🔤', 'Word Scramble', 'വാക്ക് കുരുക്ക്', 'Unscramble English words.', 'ഇംഗ്ലീഷ് വാക്കുകൾ ശരിയാക്കൂ.'],
    ['brain', 'sequence', '🔢', 'Number Memory', 'സംഖ്യാ ഓർമ്മ', 'Remember a growing number.', 'വളരുന്ന സംഖ്യ ഓർക്കൂ.'],
    ['creative', 'draw', '🎨', 'Drawing Pad', 'ചിത്രപ്പലക', 'Draw and save your art.', 'വരച്ച് സേവ് ചെയ്യൂ.'],
    ['creative', 'story', '✍️', 'Story Spark', 'കഥാതീപ്പൊരി', 'A prompt to start a story.', 'കഥ തുടങ്ങാൻ ഒരു ആശയം.'],
    ['relax', 'breathe', '🌬️', 'Calm Breathing', 'ശാന്ത ശ്വസനം', 'Box breathing, 1–3 minutes.', 'ബോക്സ് ശ്വസനം, 1–3 മിനിറ്റ്.'],
    ['relax', 'gratitude', '🌸', 'Kind Thoughts', 'നല്ല ചിന്തകൾ', 'Three good things today.', 'ഇന്നത്തെ മൂന്ന് നല്ല കാര്യങ്ങൾ.']
  ];
  function hub() {
    stop();
    var day = (D().gameLog || {})[today()] || { stars: 0 };
    var sec = function (cat, title) {
      return '<div class="section-title" style="margin-top:16px"><h2>' + title + '</h2></div><div class="grid">' + GAMES.filter(function (g) { return g[0] === cat; }).map(function (g) {
        return '<button class="module" onclick="NumaGames.open(\'' + g[1] + '\')"><span class="micon">' + g[2] + '</span><b>' + (ml() ? g[4] : g[3]) + '</b><small>' + (ml() ? g[6] : g[5]) + '</small></button>';
      }).join('') + '</div>';
    };
    return back('') + '<div class="card hero-card" style="margin-top:12px"><h2 style="margin:0 0 6px">🎮 ' + L('Games World', 'ഗെയിംസ് ലോകം') + '</h2><p class="muted small">' + L('All games work offline. Earn up to ' + DAILY_GAME_STAR_CAP + ' stars a day from games — then it is a good time for a break!', 'എല്ലാ ഗെയിമുകളും ഓഫ്‌ലൈനിൽ. ദിവസം ' + DAILY_GAME_STAR_CAP + ' സ്റ്റാർ വരെ നേടാം — പിന്നെ ഒരു ഇടവേള എടുക്കാം!') + '</p><span class="tag">⭐ ' + day.stars + ' / ' + DAILY_GAME_STAR_CAP + ' ' + L('today', 'ഇന്ന്') + '</span></div>' +
      sec('brain', '🧠 ' + L('Brain Training', 'ബുദ്ധി പരിശീലനം')) + sec('creative', '🎨 ' + L('Creative', 'സർഗ്ഗാത്മകം')) + sec('relax', '🌿 ' + L('Relax', 'വിശ്രമം'));
  }
  function open(id) { stop(); if (id === 'memory') { A().startMemory(); return; } state = { game: id }; init[id] && init[id](); A().go('game:' + id); }

  // ---------------- Maths Sprint ----------------
  function mathQ() { var ops = ['+', '−', '×']; var op = ops[Math.floor(Math.random() * 3)], a, b, ans; if (op === '+') { a = rnd(5, 60); b = rnd(5, 40); ans = a + b; } else if (op === '−') { a = rnd(20, 90); b = rnd(1, a); ans = a - b; } else { a = rnd(2, 12); b = rnd(2, 12); ans = a * b; } return { text: a + ' ' + op + ' ' + b, ans: ans }; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  var init = {
    maths: function () { state.left = 60; state.score = 0; state.q = mathQ(); state.running = false; },
    scramble: function () { state.i = 0; state.score = 0; state.list = shuffle(WORDS.slice()).slice(0, 8); state.cur = scrambled(state.list[0][0]); },
    sequence: function () { state.len = 3; state.phase = 'ready'; state.best = 0; },
    story: function () { state.spark = sparkNow(); },
    breathe: function () { state.phase = 'ready'; state.rounds = 0; },
    gratitude: function () { },
    draw: function () { }
  };
  function mathsStart() { state.running = true; state.left = 60; state.score = 0; state.q = mathQ(); A().render(); setTimeout(function () { var i = document.getElementById('mathAns'); if (i) i.focus(); }, 50);
    state.timer = setInterval(function () { state.left--; var el = document.getElementById('mathLeft'); if (!el) { stop(); return; } el.textContent = state.left; if (state.left <= 0) { stop(); state.running = false; state.done = true; state.got = award(Math.min(5, Math.floor(state.score / 4)), 'maths'); A().render(); } }, 1000); }
  function mathsCheck() { var i = document.getElementById('mathAns'); if (!i) return; if (Number(i.value) === state.q.ans) { state.score++; state.q = mathQ(); document.getElementById('mathQ').textContent = state.q.text + ' = ?'; document.getElementById('mathScore').textContent = state.score; i.value = ''; } else { i.classList.add('shake'); setTimeout(function () { i.classList.remove('shake'); }, 300); } }
  function mathsPage() {
    var h = back() + '<div class="card" style="margin-top:12px"><h2>⚡ ' + L('Maths Sprint', 'ഗണിത വേഗം') + '</h2>';
    if (!state.running) {
      if (state.done) h += '<div class="metric">' + state.score + '</div><p>' + L('correct answers', 'ശരിയുത്തരങ്ങൾ') + (state.got ? ' · +' + state.got + ' ⭐' : '') + '</p>';
      h += '<p class="muted small">' + L('Answer as many sums as you can in 60 seconds.', '60 സെക്കൻഡിൽ കഴിയുന്നത്ര കണക്കുകൾ.') + '</p><button class="btn" onclick="NumaGames.mathsStart()">' + (state.done ? L('Play again', 'വീണ്ടും') : L('Start', 'തുടങ്ങുക')) + '</button>';
    } else {
      h += '<p>⏱ <b id="mathLeft">' + state.left + '</b>s · ✓ <b id="mathScore">' + state.score + '</b></p><div class="bigq" id="mathQ">' + state.q.text + ' = ?</div><div class="field"><input id="mathAns" inputmode="numeric" autocomplete="off" onkeydown="if(event.key===\'Enter\')NumaGames.mathsCheck()" oninput="if(String(this.value).length>=String(NumaGames._ans()).length)NumaGames.mathsCheck()"></div><button class="btn" onclick="NumaGames.mathsCheck()">' + L('Check', 'പരിശോധിക്കുക') + '</button>';
    }
    return h + '</div>';
  }

  // ---------------- Word Scramble ----------------
  var WORDS = [['planet', 'ഗ്രഹം'], ['garden', 'പൂന്തോട്ടം'], ['science', 'ശാസ്ത്രം'], ['friend', 'സുഹൃത്ത്'], ['river', 'നദി'], ['island', 'ദ്വീപ്'], ['library', 'ഗ്രന്ഥശാല'], ['rainbow', 'മഴവില്ല്'], ['forest', 'വനം'], ['teacher', 'അധ്യാപകൻ'], ['kitchen', 'അടുക്കള'], ['monsoon', 'മൺസൂൺ'], ['elephant', 'ആന'], ['coconut', 'തേങ്ങ'], ['festival', 'ഉത്സവം'], ['journey', 'യാത്ര'], ['market', 'ചന്ത'], ['history', 'ചരിത്രം'], ['energy', 'ഊർജ്ജം'], ['butterfly', 'ചിത്രശലഭം'], ['mountain', 'പർവ്വതം'], ['victory', 'വിജയം'], ['courage', 'ധൈര്യം'], ['harbour', 'തുറമുഖം']];
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function scrambled(w) { var s; do { s = shuffle(w.split('')).join(''); } while (s === w); return s; }
  function scramblePage() {
    var h = back() + '<div class="card" style="margin-top:12px"><h2>🔤 ' + L('Word Scramble', 'വാക്ക് കുരുക്ക്') + '</h2>';
    if (state.i >= state.list.length) {
      return h + '<div class="metric">' + state.score + ' / ' + state.list.length + '</div>' + (state.got ? '<p>+' + state.got + ' ⭐</p>' : '') + '<button class="btn" onclick="NumaGames.open(\'scramble\')">' + L('Play again', 'വീണ്ടും') + '</button></div>';
    }
    var w = state.list[state.i];
    return h + '<span class="tag">' + (state.i + 1) + ' / ' + state.list.length + '</span><div class="bigq" style="letter-spacing:6px">' + esc(state.cur.toUpperCase()) + '</div><p class="muted small">' + L('Hint (Malayalam): ', 'സൂചന: ') + esc(w[1]) + '</p><div class="field"><input id="scrAns" autocomplete="off" autocapitalize="none" onkeydown="if(event.key===\'Enter\')NumaGames.scrambleCheck()"></div><div class="btnrow"><button class="btn" onclick="NumaGames.scrambleCheck()">' + L('Check', 'പരിശോധിക്കുക') + '</button><button class="btn secondary" onclick="NumaGames.scrambleSkip()">' + L('Show & skip', 'ഉത്തരം കാണിക്കൂ') + '</button></div><p id="scrMsg" class="small"></p></div>';
  }
  function scrambleNext() { if (state.game !== 'scramble' || !state.list) return; state.i++; if (state.i < state.list.length) state.cur = scrambled(state.list[state.i][0]); else state.got = award(Math.min(5, Math.ceil(state.score / 2)), 'scramble'); A().render(); setTimeout(function () { var i = document.getElementById('scrAns'); if (i) i.focus(); }, 50); }
  function scrambleCheck() { var v = String((document.getElementById('scrAns') || {}).value || '').trim().toLowerCase(); if (v === state.list[state.i][0]) { state.score++; scrambleNext(); } else { var m = document.getElementById('scrMsg'); if (m) m.textContent = L('Not yet — try again!', 'ഇനിയും ശ്രമിക്കൂ!'); } }
  function scrambleSkip() { var m = document.getElementById('scrMsg'); if (m) m.textContent = '→ ' + state.list[state.i][0]; setTimeout(scrambleNext, 1100); }

  // ---------------- Number Memory ----------------
  function seqStart() { state.num = ''; for (var i = 0; i < state.len; i++) state.num += String(i === 0 ? rnd(1, 9) : rnd(0, 9)); state.phase = 'show'; A().render(); state.timer = setTimeout(function () { state.timer = null; state.phase = 'ask'; A().render(); var i = document.getElementById('seqAns'); if (i) i.focus(); }, 900 + state.len * 450); }
  function seqCheck() { var v = String((document.getElementById('seqAns') || {}).value || '').trim(); if (v === state.num) { state.best = Math.max(state.best, state.len); state.len++; state.phase = 'right'; } else { state.phase = 'over'; state.got = award(Math.max(0, Math.min(5, state.best - 3)), 'sequence'); } A().render(); }
  function sequencePage() {
    var h = back() + '<div class="card" style="margin-top:12px"><h2>🔢 ' + L('Number Memory', 'സംഖ്യാ ഓർമ്മ') + '</h2><p class="muted small">' + L('Remember the number, then type it.', 'സംഖ്യ ഓർത്ത് ടൈപ്പ് ചെയ്യൂ.') + '</p>';
    if (state.phase === 'show') return h + '<div class="bigq" style="letter-spacing:5px">' + state.num + '</div></div>';
    if (state.phase === 'ask') return h + '<div class="field"><input id="seqAns" inputmode="numeric" autocomplete="off" onkeydown="if(event.key===\'Enter\')NumaGames.seqCheck()"></div><button class="btn" onclick="NumaGames.seqCheck()">' + L('Check', 'പരിശോധിക്കുക') + '</button></div>';
    if (state.phase === 'over') return h + '<p>' + L('The number was', 'സംഖ്യ') + ' <b>' + state.num + '</b></p><div class="metric">' + state.best + ' ' + L('digits', 'അക്കം') + '</div>' + (state.got ? '<p>+' + state.got + ' ⭐</p>' : '') + '<button class="btn" onclick="NumaGames.open(\'sequence\')">' + L('Play again', 'വീണ്ടും') + '</button></div>';
    return h + (state.phase === 'right' ? '<p>✓ ' + L('Correct! Next: ', 'ശരി! അടുത്തത്: ') + state.len + ' ' + L('digits', 'അക്കം') + '</p>' : '') + '<button class="btn" onclick="NumaGames.seqStart()">' + (state.phase === 'right' ? L('Next', 'അടുത്തത്') : L('Start', 'തുടങ്ങുക')) + '</button></div>';
  }

  // ---------------- Drawing Pad ----------------
  function drawPage() {
    setTimeout(setupCanvas, 30);
    var colours = ['#f4f1e8', '#d9b66d', '#e68e91', '#75c9a1', '#89aee8', '#b28ef0', '#ff9f43', '#101827'];
    return back() + '<div class="card" style="margin-top:12px"><h2>🎨 ' + L('Drawing Pad', 'ചിത്രപ്പലക') + '</h2><div class="btnrow">' + colours.map(function (c) { return '<button class="swatch" style="background:' + c + '" aria-label="colour ' + c + '" onclick="NumaGames.colour(\'' + c + '\')"></button>'; }).join('') + '</div><div class="btnrow"><label class="small">' + L('Brush', 'ബ്രഷ്') + ' <input type="range" min="2" max="28" value="6" oninput="NumaGames.brush(this.value)"></label></div><canvas id="drawCanvas" class="drawpad"></canvas><div class="btnrow"><button class="btn secondary" onclick="NumaGames.clearCanvas()">' + L('Clear', 'മായ്ക്കുക') + '</button><button class="btn" onclick="NumaGames.saveCanvas()">' + L('Save picture', 'ചിത്രം സേവ്') + '</button></div></div>';
  }
  var pen = { c: '#d9b66d', w: 6 };
  function setupCanvas() {
    var cv = document.getElementById('drawCanvas'); if (!cv || cv._ready) return; cv._ready = true;
    var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.width * 0.9 * dpr); cv.style.height = Math.round(r.width * 0.9) + 'px';
    var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr); ctx.fillStyle = '#151f31'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var down = false, last = null;
    function pos(e) { var b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
    cv.addEventListener('pointerdown', function (e) { down = true; last = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
    cv.addEventListener('pointermove', function (e) { if (!down) return; var p = pos(e); ctx.strokeStyle = pen.c; ctx.lineWidth = pen.w; ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; e.preventDefault(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { cv.addEventListener(ev, function () { if (down) { down = false; state.drew = true; } }); });
  }
  function saveCanvas() {
    var cv = document.getElementById('drawCanvas'); if (!cv) return;
    var url = cv.toDataURL('image/png');
    if (window.NumaAndroid && window.NumaAndroid.saveImage) window.NumaAndroid.saveImage('numa-drawing-' + today() + '.png', url.split(',')[1]);
    else { var a = document.createElement('a'); a.href = url; a.download = 'numa-drawing-' + today() + '.png'; document.body.appendChild(a); a.click(); a.remove(); }
    if (state.drew && !state.drawAwarded) { state.drawAwarded = true; var g = award(2, 'draw'); if (g) window.NumaCloud && NumaCloud.toast('+' + g + ' ⭐'); }
  }

  // ---------------- Story Spark ----------------
  var WHO = [['a shy robot', 'ഒരു നാണക്കാരൻ റോബോട്ട്'], ['a girl who can talk to birds', 'പക്ഷികളോട് സംസാരിക്കുന്ന ഒരു പെൺകുട്ടി'], ['an old boatman in Alappuzha', 'ആലപ്പുഴയിലെ ഒരു വയസ്സൻ വള്ളക്കാരൻ'], ['a lost elephant calf', 'വഴിതെറ്റിയ ഒരു ആനക്കുട്ടി'], ['twin detectives', 'ഇരട്ട ഡിറ്റക്ടീവുകൾ'], ['a student from the year 2090', '2090-ൽ നിന്നുള്ള ഒരു വിദ്യാർത്ഥി']];
  var WHERE = [['in a library that opens only at midnight', 'അർദ്ധരാത്രി മാത്രം തുറക്കുന്ന ഗ്രന്ഥശാലയിൽ'], ['on a rainy monsoon morning', 'മഴയുള്ള ഒരു മൺസൂൺ പ്രഭാതത്തിൽ'], ['inside a giant jackfruit tree', 'ഒരു ഭീമൻ പ്ലാവിനുള്ളിൽ'], ['on a train to the Himalayas', 'ഹിമാലയത്തിലേക്കുള്ള ട്രെയിനിൽ'], ['at the school science fair', 'സ്കൂൾ ശാസ്ത്രമേളയിൽ']];
  var WHAT = [['finds a map with their own name on it', 'സ്വന്തം പേരുള്ള ഒരു ഭൂപടം കണ്ടെത്തുന്നു'], ['must keep a big secret for one day', 'ഒരു ദിവസം വലിയൊരു രഹസ്യം സൂക്ഷിക്കണം'], ['discovers a door that was never there before', 'മുമ്പില്ലാത്ത ഒരു വാതിൽ കണ്ടെത്തുന്നു'], ['has to help a new friend win a race', 'പുതിയ സുഹൃത്തിനെ ഓട്ടമത്സരത്തിൽ ജയിപ്പിക്കണം'], ['hears a song nobody else can hear', 'മറ്റാർക്കും കേൾക്കാനാകാത്ത ഒരു പാട്ട് കേൾക്കുന്നു']];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function sparkNow() { return [pick(WHO), pick(WHERE), pick(WHAT)]; }
  function storyPage() {
    var s = state.spark, k = ml() ? 1 : 0;
    return back() + '<div class="card" style="margin-top:12px"><h2>✍️ ' + L('Story Spark', 'കഥാതീപ്പൊരി') + '</h2><div class="notice" style="font-size:17px">' + esc(s[0][k]) + ' ' + esc(s[1][k]) + ' ' + esc(s[2][k]) + '…</div><div class="field"><label>' + L('Write your story', 'നിന്റെ കഥ എഴുതൂ') + '</label><textarea id="storyText" rows="8"></textarea></div><div class="btnrow"><button class="btn secondary" onclick="NumaGames.newSpark()">🎲 ' + L('New spark', 'പുതിയ ആശയം') + '</button><button class="btn" onclick="NumaGames.saveStory()">' + L('Save to diary', 'ഡയറിയിൽ സേവ്') + '</button></div><p id="storyMsg" class="small"></p></div>';
  }
  function saveStory() {
    var t = String((document.getElementById('storyText') || {}).value || '').trim(); if (t.length < 20) { document.getElementById('storyMsg').textContent = L('Write a little more first (20+ letters).', 'കുറച്ചുകൂടി എഴുതൂ.'); return; }
    var d = D(); d.stories = d.stories || []; d.stories.push({ date: today(), spark: state.spark.map(function (x) { return x[0]; }).join(' '), text: t }); A().save();
    var g = award(3, 'story'); document.getElementById('storyMsg').textContent = L('Saved in My Stories.', 'എന്റെ കഥകളിൽ സേവ് ചെയ്തു.') + (g ? ' +' + g + ' ⭐' : '');
  }

  // ---------------- Calm Breathing ----------------
  var PHASES = [['Breathe in', 'ശ്വാസം ഉള്ളിലേക്ക്', 'grow'], ['Hold', 'പിടിച്ചുനിർത്തൂ', 'hold'], ['Breathe out', 'ശ്വാസം പുറത്തേക്ക്', 'shrink'], ['Hold', 'പിടിച്ചുനിർത്തൂ', 'rest']];
  function breathePage() {
    var running = state.phase === 'run';
    return back() + '<div class="card" style="margin-top:12px;text-align:center"><h2>🌬️ ' + L('Calm Breathing', 'ശാന്ത ശ്വസനം') + '</h2><p class="muted small">' + L('Box breathing: in 4 · hold 4 · out 4 · hold 4.', 'ബോക്സ് ശ്വസനം: 4 ഉള്ളിലേക്ക് · 4 നിർത്തൂ · 4 പുറത്തേക്ക് · 4 നിർത്തൂ.') + '</p><div class="breath ' + (running ? 'grow' : '') + '" id="breathCircle"></div><div class="bigq" id="breathText" style="font-size:22px">' + (running ? '' : (state.phase === 'done' ? L('Well done 🌿', 'നന്നായി 🌿') : L('Ready when you are', 'തയ്യാറാകുമ്പോൾ തുടങ്ങാം'))) + '</div><p class="small muted" id="breathRounds">' + (state.rounds ? state.rounds + ' / ' + state.target : '') + '</p>' +
      (running ? '<button class="btn secondary" onclick="NumaGames.breatheStop()">' + L('Stop', 'നിർത്തുക') + '</button>' : '<div class="btnrow" style="justify-content:center"><button class="btn" onclick="NumaGames.breatheStart(4)">1 ' + L('min', 'മിനിറ്റ്') + '</button><button class="btn secondary" onclick="NumaGames.breatheStart(8)">2 ' + L('min', 'മിനിറ്റ്') + '</button><button class="btn secondary" onclick="NumaGames.breatheStart(12)">3 ' + L('min', 'മിനിറ്റ്') + '</button></div>') + '</div>';
  }
  function breatheStart(rounds) {
    state.phase = 'run'; state.rounds = 0; state.target = rounds; state.step = 0; A().render();
    function tick() {
      var c = document.getElementById('breathCircle'), t = document.getElementById('breathText'); if (!c) { stop(); return; }
      var p = PHASES[state.step % 4]; t.textContent = ml() ? p[1] : p[0]; c.className = 'breath ' + p[2];
      if (navigator.vibrate && state.step % 4 === 0) try { navigator.vibrate(40); } catch (e) { }
      state.step++; if (state.step % 4 === 0) { state.rounds++; var r = document.getElementById('breathRounds'); if (r) r.textContent = state.rounds + ' / ' + state.target; }
      if (state.rounds >= state.target) { state.breath = setTimeout(function () { state.phase = 'done'; var g = award(2, 'breathe'); A().render(); if (g && window.NumaCloud) NumaCloud.toast('+' + g + ' ⭐'); }, 4000); return; }
      state.breath = setTimeout(tick, 4000);
    }
    setTimeout(tick, 60);
  }
  function breatheStop() { stop(); state.phase = 'ready'; A().render(); }

  // ---------------- Kind Thoughts ----------------
  function gratitudePage() {
    var list = (D().gratitude || []).slice(-6).reverse();
    return back() + '<div class="card" style="margin-top:12px"><h2>🌸 ' + L('Kind Thoughts', 'നല്ല ചിന്തകൾ') + '</h2><p class="muted small">' + L('Write three good things from today — big or tiny.', 'ഇന്നത്തെ മൂന്ന് നല്ല കാര്യങ്ങൾ — വലുതോ ചെറുതോ.') + '</p>' + [1, 2, 3].map(function (n) { return '<div class="field"><input id="gr' + n + '" placeholder="' + n + '."></div>'; }).join('') + '<button class="btn" onclick="NumaGames.saveGratitude()">' + L('Save', 'സേവ്') + '</button><p id="grMsg" class="small"></p></div>' +
      (list.length ? '<div class="card"><h3>' + L('Earlier', 'മുമ്പ്') + '</h3>' + list.map(function (g) { return '<div class="entry"><b>' + esc(g.date) + '</b><br>' + g.items.map(esc).join(' · ') + '</div>'; }).join('') + '</div>' : '');
  }
  function saveGratitude() {
    var items = [1, 2, 3].map(function (n) { return String(document.getElementById('gr' + n).value || '').trim(); }).filter(Boolean);
    if (!items.length) return;
    var d = D(); d.gratitude = d.gratitude || []; d.gratitude.push({ date: today(), items: items }); A().save();
    var g = items.length === 3 ? award(2, 'gratitude') : 0; A().render(); if (window.NumaCloud) NumaCloud.toast(L('Saved 🌸', 'സേവ് ചെയ്തു 🌸') + (g ? ' +' + g + ' ⭐' : ''));
  }

  // ---------------- Rewards & badges ----------------
  function stats() {
    var d = D(), gl = d.gameLog || {};
    var gamesPlayed = Object.keys(gl).reduce(function (n, k) { var p = gl[k].plays || {}; return n + Object.keys(p).reduce(function (a, b) { return a + p[b]; }, 0); }, 0);
    var school = (A().schoolData().attempts || []);
    return { stars: d.stars || 0, streak: A().streak(), diary: d.diary.length, tasksDone: d.tasks.filter(function (x) { return x.done; }).length, goalsDone: d.goals.filter(function (x) { return x.done; }).length, modules: d.completedModules.length, quizzes: d.quizLog.length, games: gamesPlayed, schoolPassed: school.filter(function (a) { return a.passed; }).length, stories: (d.stories || []).length };
  }
  var BADGES = [
    ['first-diary', '📖', 'First Page', 'ആദ്യ താൾ', 'Write your first diary entry', 'ആദ്യ ഡയറി കുറിപ്പ്', function (s) { return s.diary >= 1; }],
    ['diary-10', '📚', 'Storyteller', 'കഥാകാരി', '10 diary entries', '10 ഡയറി കുറിപ്പുകൾ', function (s) { return s.diary >= 10; }],
    ['streak-3', '🔥', 'On a Roll', 'തുടർച്ച', '3-day streak', '3 ദിവസം തുടർച്ച', function (s) { return s.streak >= 3; }],
    ['streak-7', '🌟', 'Week Hero', 'ആഴ്ചയുടെ താരം', '7-day streak', '7 ദിവസം തുടർച്ച', function (s) { return s.streak >= 7; }],
    ['tasks-10', '✅', 'Task Master', 'ജോലി വിജയി', 'Complete 10 tasks', '10 ജോലികൾ പൂർത്തിയാക്കൂ', function (s) { return s.tasksDone >= 10; }],
    ['goal-1', '🎯', 'Dream Achiever', 'സ്വപ്ന സാക്ഷാത്കാരം', 'Complete a goal', 'ഒരു ലക്ഷ്യം പൂർത്തിയാക്കൂ', function (s) { return s.goalsDone >= 1; }],
    ['explorer', '🧭', 'Explorer', 'അന്വേഷി', 'Explore 6 learning worlds', '6 പഠനലോകങ്ങൾ', function (s) { return s.modules >= 6; }],
    ['school-1', '🏫', 'Revision Star', 'റിവിഷൻ താരം', 'Pass a School Revision quiz (80%)', 'സ്കൂൾ റിവിഷൻ ക്വിസ് ജയിക്കൂ (80%)', function (s) { return s.schoolPassed >= 1; }],
    ['school-5', '🎓', 'Scholar', 'പണ്ഡിത', 'Pass 5 School Revision quizzes', '5 റിവിഷൻ ക്വിസുകൾ ജയിക്കൂ', function (s) { return s.schoolPassed >= 5; }],
    ['games-10', '🎮', 'Game Player', 'കളിക്കാരി', 'Play 10 games', '10 ഗെയിമുകൾ', function (s) { return s.games >= 10; }],
    ['story-1', '✍️', 'Author', 'എഴുത്തുകാരി', 'Save a Story Spark story', 'ഒരു കഥ സേവ് ചെയ്യൂ', function (s) { return s.stories >= 1; }],
    ['stars-100', '💫', 'Star Collector', 'സ്റ്റാർ ശേഖരം', 'Collect 100 stars', '100 സ്റ്റാറുകൾ', function (s) { return s.stars >= 100; }]
  ];
  function level(stars) { return { n: Math.floor(stars / 50) + 1, pct: (stars % 50) * 2 }; }
  function rewardsPage() {
    var s = stats(), d = D(), lv = level(s.stars), earned = BADGES.filter(function (b) { return b[6](s); }).length;
    var rewards = d.rewardShop || [], reds = (d.redemptions || []).slice(-5).reverse();
    return back('') + '<div class="card hero-card" style="margin-top:12px"><h2 style="margin:0">🏆 ' + L('Rewards', 'സമ്മാനങ്ങൾ') + '</h2><div class="metric">⭐ ' + s.stars + '</div><p class="small">' + L('Level', 'ലെവൽ') + ' ' + lv.n + ' · ' + earned + '/' + BADGES.length + ' ' + L('badges', 'ബാഡ്ജുകൾ') + '</p><div class="bar"><span style="width:' + lv.pct + '%"></span></div><p class="muted small">' + (50 - s.stars % 50) + ' ' + L('stars to the next level', 'സ്റ്റാർ കൂടി അടുത്ത ലെവലിന്') + '</p></div>' +
      '<div class="section-title"><h2>' + L('Badges', 'ബാഡ്ജുകൾ') + '</h2></div><div class="badges">' + BADGES.map(function (b) { var on = b[6](s); return '<div class="badge ' + (on ? 'on' : '') + '"><span>' + (on ? b[1] : '🔒') + '</span><b>' + (ml() ? b[3] : b[2]) + '</b><small>' + (ml() ? b[5] : b[4]) + '</small></div>'; }).join('') + '</div>' +
      '<div class="card"><h3>🎁 ' + L('Family reward shop', 'കുടുംബ സമ്മാനക്കട') + '</h3><p class="muted small">' + L('Parents add rewards (with the Family PIN). Spend stars to claim them.', 'രക്ഷിതാക്കൾ Family PIN ഉപയോഗിച്ച് സമ്മാനങ്ങൾ ചേർക്കുന്നു. സ്റ്റാർ ഉപയോഗിച്ച് നേടാം.') + '</p>' +
      (rewards.length ? rewards.map(function (r, i) { return '<div class="listitem"><span>' + esc(r.title) + ' · ⭐' + r.cost + '</span><span><button class="btn smallbtn" ' + (s.stars < r.cost ? 'disabled' : '') + ' onclick="NumaGames.redeem(' + i + ')">' + L('Claim', 'നേടുക') + '</button> <button class="btn danger smallbtn" onclick="NumaGames.removeReward(' + i + ')">✕</button></span></div>'; }).join('') : '<p class="muted small">' + L('No rewards yet.', 'ഇതുവരെ സമ്മാനങ്ങളില്ല.') + '</p>') +
      '<div class="grid"><div class="field"><label>' + L('Reward', 'സമ്മാനം') + '</label><input id="rwTitle" placeholder="' + L('e.g. Extra 30 min of play', 'ഉദാ: 30 മിനിറ്റ് അധിക കളി') + '"></div><div class="field"><label>' + L('Stars', 'സ്റ്റാർ') + '</label><input id="rwCost" type="number" min="5" max="1000" value="50"></div></div><div class="field"><label>' + L('Family PIN', 'കുടുംബ PIN') + '</label><input id="rwPin" type="password" inputmode="numeric" maxlength="8"></div><button class="btn secondary" onclick="NumaGames.addReward()">' + L('Add reward', 'സമ്മാനം ചേർക്കുക') + '</button><p id="rwMsg" class="small"></p>' +
      (reds.length ? '<h3 style="margin-top:14px">' + L('Recently claimed', 'അടുത്തിടെ നേടിയത്') + '</h3>' + reds.map(function (r) { return '<div class="small">' + esc(r.date) + ' · ' + esc(r.title) + ' · −' + r.cost + '⭐</div>'; }).join('') : '') + '</div>';
  }
  function addReward() {
    var d = D(), msg = document.getElementById('rwMsg'), pin = document.getElementById('rwPin').value;
    if (!d.parentPin) { msg.textContent = L('Set a Family PIN first in Profile & settings.', 'ആദ്യം Settings-ൽ Family PIN സെറ്റ് ചെയ്യൂ.'); return; }
    if (pin !== d.parentPin) { msg.textContent = L('Incorrect PIN.', 'PIN തെറ്റാണ്.'); return; }
    var title = document.getElementById('rwTitle').value.trim(), cost = Math.max(5, Math.min(1000, Number(document.getElementById('rwCost').value) || 50));
    if (!title) return; d.rewardShop = d.rewardShop || []; d.rewardShop.push({ title: title.slice(0, 80), cost: cost }); A().save(); A().render();
  }
  function removeReward(i) { var pin = prompt(L('Family PIN', 'കുടുംബ PIN')); if (pin === null) return; if (pin !== D().parentPin) { alert(L('Incorrect PIN.', 'PIN തെറ്റാണ്.')); return; } D().rewardShop.splice(i, 1); A().save(); A().render(); }
  function redeem(i) {
    var d = D(), r = (d.rewardShop || [])[i]; if (!r || d.stars < r.cost) return;
    if (!confirm(L('Spend ' + r.cost + ' stars on “' + r.title + '”?', r.cost + ' സ്റ്റാർ ഉപയോഗിച്ച് “' + r.title + '” നേടട്ടേ?'))) return;
    d.stars -= r.cost; d.redemptions = d.redemptions || []; d.redemptions.push({ date: today(), title: r.title, cost: r.cost }); A().save(); A().render();
  }

  // ---------------- downloaded content packs ----------------
  function packsSection() {
    var p = window.NumaCloud ? NumaCloud.packs().packs : {}; var ids = Object.keys(p);
    if (!ids.length) return '';
    return '<div class="section-title" style="margin-top:22px"><h2>📦 ' + L('Downloaded lessons', 'ഡൗൺലോഡ് ചെയ്ത പാഠങ്ങൾ') + '</h2></div><div class="grid">' + ids.map(function (id) { return '<button class="module" onclick="NumaApp.go(\'pack:' + esc(id) + '\')"><span class="micon">📦</span><b>' + esc(p[id].title) + '</b><small>' + esc(p[id].description || '') + '</small></button>'; }).join('') + '</div>';
  }
  function packPage(id) {
    var p = (window.NumaCloud ? NumaCloud.packs().packs : {})[id]; if (!p) return back('');
    return back('') + '<div class="card hero-card" style="margin-top:12px"><h2>📦 ' + esc(p.title) + '</h2><p class="muted small">' + esc(p.description || '') + '</p></div>' + (p.lessons || []).map(function (l) { return '<div class="card"><h3>' + esc(l.title) + '</h3><p style="white-space:pre-wrap">' + esc(l.body) + '</p></div>'; }).join('');
  }

  function page(sub) {
    if (sub === 'games') return hub();
    if (sub === 'rewards') { stop(); return rewardsPage(); }
    if (sub.indexOf('pack:') === 0) return packPage(sub.slice(5));
    var g = sub.split(':')[1];
    if (!state.game || state.game !== g) { state = { game: g }; init[g] && init[g](); }
    return ({ maths: mathsPage, scramble: scramblePage, sequence: sequencePage, draw: drawPage, story: storyPage, breathe: breathePage, gratitude: gratitudePage }[g] || hub)();
  }
  function handles(sub) { return sub === 'games' || sub === 'rewards' || sub.indexOf('game:') === 0 || sub.indexOf('pack:') === 0; }

  window.NumaGames = {
    page: page, handles: handles, open: open, stop: stop, packsSection: packsSection, badgeCount: function () { var s = stats(); return BADGES.filter(function (b) { return b[6](s); }).length; }, badgeTotal: BADGES.length,
    mathsStart: mathsStart, mathsCheck: mathsCheck, _ans: function () { return state.q ? state.q.ans : 0; },
    scrambleCheck: scrambleCheck, scrambleSkip: scrambleSkip, seqStart: seqStart, seqCheck: seqCheck,
    colour: function (c) { pen.c = c; }, brush: function (w) { pen.w = Number(w); }, clearCanvas: function () { var cv = document.getElementById('drawCanvas'); if (cv) { cv._ready = false; var p = cv.parentNode, n = cv.cloneNode(); p.replaceChild(n, cv); setupCanvas(); } }, saveCanvas: saveCanvas,
    newSpark: function () { state.spark = sparkNow(); A().render(); }, saveStory: saveStory,
    breatheStart: breatheStart, breatheStop: breatheStop, saveGratitude: saveGratitude,
    addReward: addReward, removeReward: removeReward, redeem: redeem
  };
})();
