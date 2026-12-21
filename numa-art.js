/* NUMA Art Studio – drawing with brushes, colours, eraser and undo; handwriting pages; a gallery kept on the phone
   (IndexedDB, so pictures do not fill up the normal app storage); daily drawing prompts and simple how-to-draw lessons. */
(function () {
  'use strict';
  var NP = function () { return window.NumaPlus; };
  var A = function () { return window.NumaApp; };
  var L = function (a, b) { return NP().L(a, b); };
  var esc = function (s) { return NP().esc(s); };
  var PROMPTS = [
    'a rainy Kerala evening', 'your dream house', 'a houseboat on the backwaters', 'your best friend and you', 'a cat having a tea party', 'a garden full of flowers', 'a rocket going to the Moon',
    'your favourite food', 'a peacock dancing', 'a tree in four seasons', 'your school bag – and what is inside', 'a magical door', 'an elephant at a festival', 'the view from your window',
    'a lighthouse at night', 'yourself as a superhero', 'a fish under the sea', 'a bowl of fruit', 'a butterfly up close', 'your family at dinner', 'a city of the future', 'a hot cup of chai',
    'a hidden waterfall', 'a market full of colours', 'a girl reading under a tree', 'a mountain sunrise', 'a robot friend', 'your favourite season', 'a birthday cake', 'a bird’s nest',
    'a train in the hills', 'a lotus pond', 'shoes with a story', 'a sleepy owl', 'a kite festival', 'a snowy day (imagine it!)', 'a coconut tree by the beach', 'your hands holding something you love',
    'a mirror selfie in pencil', 'a dragon who is shy', 'a bicycle ride', 'a pattern only with circles', 'a monsoon umbrella', 'a jar of fireflies', 'a page of doodles about today'
  ];
  var LESSONS = [
    ['🙂', 'A face', ['Draw an egg shape.', 'Draw a light line across the middle – the eyes sit on it.', 'Halfway between the eyes and chin: the bottom of the nose.', 'Halfway between nose and chin: the mouth.', 'Ears go from eye line to nose line.', 'Add hair above the forehead – not on top of the head line.']],
    ['🐘', 'An elephant', ['Big oval for the body.', 'Smaller circle for the head, overlapping the front.', 'A long curved trunk from the head.', 'Four thick tube legs.', 'A big floppy ear like a fan.', 'Small eye, tusk and a little tail.']],
    ['🌳', 'A coconut tree', ['A slightly curved trunk, wider at the bottom.', 'Draw rings across the trunk.', 'From the top, draw 6–8 long curved lines like a fountain.', 'Add leaflets along each line like a feather.', 'A cluster of round coconuts below the leaves.']],
    ['🌸', 'A flower', ['A small circle in the centre.', 'Five petal shapes around it, like a star.', 'Add a second row of petals behind.', 'A curved stem and two leaves.', 'Shade near the centre to make it look round.']],
    ['📦', 'Perspective box', ['Draw a horizon line and one dot on it.', 'Draw a square.', 'Join its corners to the dot with light lines.', 'Draw the back edges parallel to the front.', 'Erase the extra lines – it looks 3D!']],
    ['🌗', 'Shading', ['Decide where the light comes from.', 'The side facing the light stays light.', 'The far side gets darker.', 'Add a shadow on the ground, opposite the light.', 'Blend softly with your finger or tissue.']],
    ['✍️', 'Pretty lettering', ['Write the word in simple letters.', 'Thicken every downstroke (lines going down).', 'Keep upstrokes thin.', 'Add a little curl to the first letter.', 'Decorate with stars, dots or leaves.']],
    ['🦋', 'A butterfly', ['A thin body with a small head.', 'Two big top wings.', 'Two smaller bottom wings.', 'Make both sides match – it is symmetrical.', 'Add patterns: circles and dots.']]
  ];
  var COLORS = ['#2B2A33', '#FFFFFF', '#C4462F', '#E0607E', '#F2B134', '#F6D365', '#1E8A62', '#7FD8BE', '#2563A8', '#6F4FCB', '#8B5A2B', '#9AA0A6'];

  /* ---------- gallery storage (IndexedDB) ---------- */
  var dbp = null, cache = {};
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(Error('no idb')); return; }
      var r = indexedDB.open('numa_media', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('art', { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction('art', mode), s = t.objectStore('art'), out = fn(s); t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { rej(t.error); }; }); }); }
  function all() { return tx('readonly', function (s) { return s.getAll(); }).then(function (a) { a = a || []; a.forEach(function (x) { cache[x.id] = x.url; }); return a.sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); }); }); }
  function put(item) { cache[item.id] = item.url; return tx('readwrite', function (s) { return s.put(item); }); }
  function del(id) { delete cache[id]; return tx('readwrite', function (s) { return s.delete(id); }); }
  var galleryList = null;

  /* ---------- drawing ---------- */
  var pen = { c: '#2B2A33', w: 6, erase: false }, undo = [], mode = 'draw';
  function promptToday() { var d = new Date(); var n = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate(); return PROMPTS[n % PROMPTS.length]; }
  function studioPage(arg) {
    mode = arg === 'hand' ? 'hand' : 'draw'; undo = [];
    var hand = mode === 'hand';
    return NP().backBtn() + '<div class="card" style="margin-top:12px"><h2>' + (hand ? '✍️ ' + L('Handwriting page', 'കൈയെഴുത്ത് പേജ്') : '🎨 Art Studio') + '</h2>' +
      (hand ? '<p class="muted small">' + L('Write with your finger or a stylus. It is saved with today’s date and shows in your diary.', 'വിരൽ കൊണ്ട് എഴുതൂ. ഇന്നത്തെ തീയതിയോടെ ഡയറിയിൽ കാണാം.') + '</p>' : '<div class="softcard" style="margin:6px 0 10px"><span class="em">💡</span><div><div class="small muted">' + L('Today’s idea', 'ഇന്നത്തെ ആശയം') + '</div><b>' + esc(promptToday()) + '</b></div></div>') +
      '<div class="tools">' + COLORS.map(function (c) { return '<button class="swatch" aria-label="' + c + '" style="background:' + c + '" onclick="NumaArt.color(\'' + c + '\',this)"></button>'; }).join('') + '<input type="color" aria-label="more colours" value="#2B2A33" oninput="NumaArt.color(this.value)" style="width:40px;height:36px;padding:0;border-radius:10px"></div>' +
      '<div class="tools" style="margin-top:8px">' + [[3, '✏️'], [7, '🖊️'], [14, '🖌️'], [28, '🖍️']].map(function (b) { return '<button class="btn secondary smallbtn" onclick="NumaArt.brush(' + b[0] + ',this)">' + b[1] + '</button>'; }).join('') +
      '<button class="btn secondary smallbtn" id="eraseBtn" onclick="NumaArt.eraser(this)">🧽 ' + L('Eraser', 'മായ്ക്കൽ') + '</button><button class="btn secondary smallbtn" onclick="NumaArt.undo()">↩️ ' + L('Undo', 'തിരികെ') + '</button><button class="btn secondary smallbtn" onclick="NumaArt.clear()">🗑️</button></div>' +
      '<canvas id="artCanvas" class="drawpad" style="background:' + (hand ? '#FFFDF6' : '#FFFFFF') + '"></canvas>' +
      '<div class="btnrow"><button class="btn" onclick="NumaArt.save()">💾 ' + L('Save to my gallery', 'ഗാലറിയിൽ സേവ്') + '</button><button class="btn secondary" onclick="NumaArt.toPhone()">📱 ' + L('Save to phone', 'ഫോണിൽ സേവ്') + '</button></div></div>' +
      (hand ? '' : '<div class="card"><h3>📘 ' + L('How to draw', 'എങ്ങനെ വരയ്ക്കാം') + '</h3>' + LESSONS.map(function (l, i) { return '<details class="entry"><summary><b>' + l[0] + ' ' + esc(l[1]) + '</b></summary><ol>' + l[2].map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></details>'; }).join('') + '</div>' +
        '<div class="card"><h3>✍️ ' + L('Lettering challenges', 'അക്ഷരഭംഗി ചാലഞ്ചുകൾ') + '</h3><p class="muted small">' + L('Do these on paper, then add a photo to your gallery!', 'പേപ്പറിൽ ചെയ്ത് ഫോട്ടോ ഗാലറിയിൽ ചേർക്കൂ!') + '</p>' + ['Write your name in bubble letters 🫧', 'A birthday card for someone you love 🎂', 'Your favourite quote with a flower border 🌸', 'The Malayalam alphabet അ ആ ഇ ഈ in your neatest writing', 'A “Thank you” card for a teacher 🍎', 'The word HAPPY in five different styles'].map(function (t) { return '<div class="kv"><span>' + esc(t) + '</span></div>'; }).join('') + '</div>');
  }
  function setupCanvas() {
    var cv = document.getElementById('artCanvas'); if (!cv || cv._ok) return; cv._ok = true;
    var w = cv.clientWidth || 320, h = Math.round(w * (mode === 'hand' ? 1.3 : 1.05)), r = Math.min(2, window.devicePixelRatio || 1);
    cv.width = w * r; cv.height = h * r; cv.style.height = h + 'px';
    var g = cv.getContext('2d'); g.scale(r, r); g.lineCap = 'round'; g.lineJoin = 'round';
    paper(g, w, h);
    var down = false, last = null;
    function pos(e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    cv.addEventListener('pointerdown', function (e) { down = true; cv.setPointerCapture(e.pointerId); last = pos(e); try { undo.push(g.getImageData(0, 0, cv.width, cv.height)); if (undo.length > 25) undo.shift(); } catch (x) { } dot(g, last); });
    cv.addEventListener('pointermove', function (e) { if (!down) return; var p = pos(e); var pr = e.pressure && e.pointerType === 'pen' ? 0.5 + e.pressure : 1; g.strokeStyle = pen.erase ? (mode === 'hand' ? '#FFFDF6' : '#FFFFFF') : pen.c; g.lineWidth = pen.w * pr * (pen.erase ? 2.5 : 1); g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); last = p; });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { cv.addEventListener(ev, function () { down = false; if (mode === 'hand') linesOver(g, w, h); }); });
  }
  function dot(g, p) { g.fillStyle = pen.erase ? (mode === 'hand' ? '#FFFDF6' : '#FFFFFF') : pen.c; g.beginPath(); g.arc(p[0], p[1], pen.w / 2 * (pen.erase ? 2.5 : 1), 0, Math.PI * 2); g.fill(); }
  function paper(g, w, h) { g.fillStyle = mode === 'hand' ? '#FFFDF6' : '#FFFFFF'; g.fillRect(0, 0, w, h); if (mode === 'hand') linesOver(g, w, h); }
  function linesOver(g, w, h) { g.save(); g.globalCompositeOperation = 'destination-over'; g.strokeStyle = '#C9DDF2'; g.lineWidth = 1; for (var y = 40; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = '#F2B8B8'; g.beginPath(); g.moveTo(34, 0); g.lineTo(34, h); g.stroke(); g.restore(); }
  function canvasUrl(type) { var cv = document.getElementById('artCanvas'); if (!cv) return ''; var o = document.createElement('canvas'), s = Math.min(1, 1000 / cv.width); o.width = cv.width * s; o.height = cv.height * s; var g = o.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, o.width, o.height); g.drawImage(cv, 0, 0, o.width, o.height); return o.toDataURL(type || 'image/jpeg', 0.85); }
  function saveArt() {
    var url = canvasUrl(); if (!url) return;
    var p = NP().P(), t = NP().today(), item = { id: 'a' + Date.now().toString(36), kind: mode === 'hand' ? 'hand' : 'drawing', date: t, title: mode === 'hand' ? 'Handwriting ' + t : promptToday(), url: url };
    put(item).then(function () {
      galleryList = null; p.artCount = (p.artCount || 0) + 1;
      var bonus = mode === 'draw' && p.drewToday !== t; if (mode === 'draw') p.drewToday = t;
      A().save(); NP().stars(bonus ? 15 : 2, mode === 'hand' ? '✍️' : '🎨'); NP().checkBadges(); NP().confetti();
    }).catch(function () { NP().toast(L('Could not save here. Use “Save to phone”.', 'ഇവിടെ സേവ് ആയില്ല. “ഫോണിൽ സേവ്” ഉപയോഗിക്കൂ.')); });
  }
  function toPhone(url, nm) {
    url = url || canvasUrl('image/png'); if (!url) return; nm = nm || 'numa-art-' + NP().today() + '.png';
    if (window.NumaAndroid && NumaAndroid.saveImage) NumaAndroid.saveImage(nm.replace(/\.jpe?g$/, '.png'), toPng(url));
    else { var a = document.createElement('a'); a.href = url; a.download = nm; a.click(); }
  }
  function toPng(url) { if (url.indexOf('image/png') > 0) return url.split(',')[1]; var im = new Image(); im.src = url; var c = document.createElement('canvas'); c.width = im.naturalWidth || 800; c.height = im.naturalHeight || 800; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/png').split(',')[1]; }

  /* ---------- gallery ---------- */
  function galleryPage(arg) {
    var pickFor = arg === 'buddy' || arg === 'avatar' ? arg : '';
    if (!galleryList) { all().then(function (a) { galleryList = a; A().render(); }).catch(function () { galleryList = []; A().render(); }); return NP().backBtn() + '<div class="card" style="margin-top:12px">…</div>'; }
    return NP().backBtn() + '<div class="section-title" style="margin-top:12px"><h2>🖼️ ' + (pickFor ? L('Choose a picture', 'ഒരു ചിത്രം തിരഞ്ഞെടുക്കൂ') : L('My gallery', 'എന്റെ ഗാലറി')) + '</h2><span class="tag">' + galleryList.length + '</span></div>' +
      (pickFor ? '' : '<div class="card"><div class="btnrow" style="margin-top:0"><button class="btn" onclick="NumaPlus.open(\'art\')">🎨 ' + L('Draw', 'വരയ്ക്കാം') + '</button><button class="btn secondary" onclick="NumaPlus.open(\'art:hand\')">✍️ ' + L('Handwrite', 'എഴുതാം') + '</button><label class="btn secondary" style="display:inline-flex;align-items:center">📷 ' + L('Add photo of paper art', 'പേപ്പർ ചിത്രത്തിന്റെ ഫോട്ടോ') + '<input type="file" accept="image/*" style="display:none" onchange="NumaArt.addPhoto(this)"></label></div></div>') +
      (galleryList.length ? '<div class="gallery">' + galleryList.map(function (x) { return '<button style="padding:0;border:0;background:none" onclick="NumaArt.view(\'' + x.id + '\',\'' + pickFor + '\')"><img alt="' + esc(x.title) + '" src="' + x.url + '"></button>'; }).join('') + '</div>' : '<div class="card"><p class="muted">' + L('Your art will live here 🎨', 'നിന്റെ ചിത്രങ്ങൾ ഇവിടെ 🎨') + '</p></div>') +
      (pickFor ? '' : '<div class="card"><h3>💾 ' + L('Gallery backup', 'ഗാലറി backup') + '</h3><div class="btnrow"><button class="btn secondary smallbtn" onclick="NumaArt.exportAll()">⬇️ ' + L('Save gallery backup', 'Backup സേവ്') + '</button><label class="btn secondary smallbtn" style="display:inline-flex;align-items:center">📥 ' + L('Restore', 'തിരികെ') + '<input type="file" accept=".json,application/json" style="display:none" onchange="NumaArt.importAll(this)"></label></div></div>');
  }
  function viewPage(id) {
    var x = (galleryList || []).find(function (g) { return g.id === id; }); if (!x) return galleryPage('');
    return NP().backBtn() + '<div class="card" style="margin-top:12px"><img alt="" src="' + x.url + '" style="width:100%;border-radius:14px;border:1px solid var(--line)"><p><b>' + esc(x.title) + '</b><br><small class="muted">' + esc(x.date) + '</small></p>' +
      '<div class="btnrow"><button class="btn secondary smallbtn" onclick="NumaArt.setPic(\'' + id + '\',\'buddy\')">🤖 ' + L('Make it my Buddy', 'Buddy ആക്കാം') + '</button><button class="btn secondary smallbtn" onclick="NumaArt.setPic(\'' + id + '\',\'avatar\')">🙂 ' + L('My picture', 'എന്റെ ചിത്രം') + '</button><button class="btn secondary smallbtn" onclick="NumaArt.phone(\'' + id + '\')">📱 ' + L('Save to phone', 'ഫോണിൽ') + '</button><button class="btn danger smallbtn" onclick="NumaArt.remove(\'' + id + '\')">🗑️</button></div></div>';
  }
  function diaryPages(v) {
    var t = NP().today();
    all().then(function (a) {
      var h = a.filter(function (x) { return x.kind === 'hand'; }).slice(0, 6); if (!h.length) return;
      var c = document.createElement('div'); c.className = 'card';
      c.innerHTML = '<h3>✍️ ' + L('My handwritten pages', 'എന്റെ കൈയെഴുത്ത് പേജുകൾ') + '</h3><div class="gallery">' + h.map(function (x) { return '<button style="padding:0;border:0;background:none" onclick="NumaArt.view(\'' + x.id + '\',\'\')"><img alt="' + esc(x.date) + '" src="' + x.url + '"></button>'; }).join('') + '</div>';
      if (document.getElementById('view') === v) v.appendChild(c);
    }).catch(function () { });
  }

  window.NumaArt = {
    handles: function (k) { return ['art', 'gallery', 'artview'].indexOf(k) >= 0; },
    page: function (k, arg) { if (k === 'art') return studioPage(arg); if (k === 'gallery') return galleryPage(arg); if (k === 'artview') { var p = arg.split(':'); return viewPage(p[0]); } return ''; },
    after: function (page, sub) { if (sub && sub.indexOf('p:art') === 0 && sub.indexOf('p:artview') !== 0) setupCanvas(); },
    promptToday: promptToday, diaryPages: diaryPages, cached: function (id) { if (!cache[id] && id) all().then(function () { if (cache[id]) A().render(); }).catch(function () { }); return cache[id]; },
    color: function (c, el) { pen.c = c; pen.erase = false; document.querySelectorAll('.tools .swatch').forEach(function (s) { s.classList.remove('on'); }); if (el) el.classList.add('on'); var e = document.getElementById('eraseBtn'); if (e) e.classList.remove('on'); },
    brush: function (w, el) { pen.w = w; document.querySelectorAll('.tools .btn').forEach(function (s) { s.classList.remove('on'); }); if (el) el.classList.add('on'); },
    eraser: function (el) { pen.erase = !pen.erase; if (el) el.classList.toggle('on', pen.erase); },
    undo: function () { var cv = document.getElementById('artCanvas'); if (!cv || !undo.length) return; cv.getContext('2d').putImageData(undo.pop(), 0, 0); },
    clear: function () { if (!confirm(L('Clear the page?', 'പേജ് മായ്ക്കട്ടേ?'))) return; var cv = document.getElementById('artCanvas'); if (!cv) return; var g = cv.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.restore(); var r = Math.min(2, window.devicePixelRatio || 1); paper(g, cv.width / r, cv.height / r); undo = []; },
    save: saveArt, toPhone: function () { toPhone(); },
    view: function (id, pickFor) { if (pickFor) { window.NumaArt.setPic(id, pickFor); return; } A().go('p:artview:' + id); },
    setPic: function (id, what) { var p = NP().P(); if (what === 'buddy') p.buddy.img = id; else p.avatar.img = id; A().save(); NP().toast('✨ ' + L('Done!', 'ചെയ്തു!')); NP().open('settings'); },
    phone: function (id) { var x = (galleryList || []).find(function (g) { return g.id === id; }); if (x) toPhone(x.url, 'numa-' + x.id + '.png'); },
    remove: function (id) { if (!confirm(L('Delete this picture?', 'ഈ ചിത്രം ഡിലീറ്റ് ചെയ്യട്ടേ?'))) return; del(id).then(function () { galleryList = null; var p = NP().P(); if (p.buddy.img === id) p.buddy.img = ''; if (p.avatar.img === id) p.avatar.img = ''; A().save(); NP().open('gallery'); }); },
    addPhoto: function (inp) {
      var f = inp.files && inp.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () { var im = new Image(); im.onload = function () { var s = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); var p = NP().P(); put({ id: 'a' + Date.now().toString(36), kind: 'photo', date: NP().today(), title: f.name || 'Photo', url: c.toDataURL('image/jpeg', 0.85) }).then(function () { galleryList = null; p.artCount = (p.artCount || 0) + 1; A().save(); NP().stars(3, '📷'); NP().checkBadges(); A().render(); }); }; im.src = r.result; };
      r.readAsDataURL(f);
    },
    exportAll: function () { all().then(function (a) { if (window.NumaCloud) NumaCloud.saveFile('numa-gallery-' + NP().today() + '.json', 'application/json', JSON.stringify({ app: 'numa-gallery', items: a })); }); },
    importAll: function (inp) { var f = inp.files && inp.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { var j = JSON.parse(r.result); if (!j || j.app !== 'numa-gallery' || !Array.isArray(j.items)) throw Error(); Promise.all(j.items.filter(function (x) { return x && x.id && /^data:image\//.test(String(x.url)); }).map(put)).then(function () { galleryList = null; NP().toast('🖼️ ✓'); A().render(); }); } catch (e) { NP().toast(L('That is not a gallery backup.', 'ഇത് ഗാലറി backup അല്ല.')); } }; r.readAsText(f); }
  };
})();
