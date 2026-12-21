/* NUMA Buddy – offline knowledge friend: ask (typed or spoken, Malayalam / Manglish / English, small mistakes OK),
   topic cards, adaptive quizzes, daily challenge, Brain Gym with Brain Score, "What would you do?" situations. */
(function () {
  'use strict';
  var NP = function () { return window.NumaPlus; };
  var A = function () { return window.NumaApp; };
  var D = function () { return A().data; };
  var P = function () { return NP().P(); };
  var L = function (a, b) { return NP().L(a, b); };
  var esc = function (s) { return NP().esc(s); };
  var ML = /[\u0D00-\u0D7F]/;

  /* ---------- data ---------- */
  var RAW = window.NUMA_BUDDY || { topics: [], items: [], jokes: [], scen: [] };
  var TOPICS = [
    ['world', '🌍', 'World', 'ലോകം'], ['india', '🇮🇳', 'India', 'ഇന്ത്യ'], ['kerala', '🌴', 'Kerala', 'കേരളം'], ['science', '🔬', 'Science & space', 'ശാസ്ത്രം'],
    ['nature', '🐾', 'Nature & animals', 'പ്രകൃതി'], ['body', '🫀', 'My body & health', 'ശരീരം'], ['family', '👨‍👩‍👧', 'Family & friends', 'കുടുംബം'], ['life', '🛡️', 'Life skills', 'ജീവിത കഴിവുകൾ'],
    ['mind', '😊', 'Feelings', 'മനസ്സ്'], ['art', '🎨', 'Art & words', 'കലയും ഭാഷയും'], ['why', '❓', 'Why & how?', 'എന്തുകൊണ്ട്? എങ്ങനെ?'],
    ['music', '🎵', 'Music & K-pop', 'സംഗീതം'], ['asia', '🇰🇷', 'Korea, Japan & China', 'കൊറിയ, ജപ്പാൻ, ചൈന'], ['history', '🏛️', 'History & faiths', 'ചരിത്രം'], ['islam', '🕌', 'Islam', 'ഇസ്ലാം'], ['fun', '😂', 'Jokes & riddles', 'തമാശ'], ['brain', '🧠', 'Brain Gym', 'Brain Gym'], ['news', '📰', 'This month', 'ഈ മാസം']
  ];
  var items = [];
  function reindex() {
    items = [];
    (RAW.items || []).forEach(function (r, i) { items.push({ id: r[0] + '-' + i, t: r[0], q: r[1], a: r[2], qm: r[3] || '', am: r[4] || '', o: r[5] || [], kw: r[6] || '' }); });
    var packs = NP() ? NP().packs() : {};
    Object.keys(packs).forEach(function (pid) {
      (packs[pid].items || []).forEach(function (r, i) {
        if (!r || typeof r !== 'object') return;
        var x = Array.isArray(r) ? { t: r[0], q: r[1], a: r[2], qm: r[3], am: r[4], o: r[5], kw: r[6] } : r;
        if (!x.q || !x.a) return;
        items.push({ id: 'pk-' + pid + '-' + i, t: TOPICS.some(function (t) { return t[0] === x.t; }) ? x.t : 'news', q: String(x.q), a: String(x.a), qm: String(x.qm || ''), am: String(x.am || ''), o: Array.isArray(x.o) ? x.o.map(String) : [], kw: String(x.kw || '') });
      });
    });
    items.forEach(function (it) { it.tok = tokens(it.q + ' ' + it.qm + ' ' + it.kw); it.atok = tokens(it.a).slice(0, 25); });
    df = {}; items.forEach(function (it) { var seen = {}; it.tok.forEach(function (t) { if (!seen[t]) { seen[t] = 1; df[t] = (df[t] || 0) + 1; } }); });
  }
  var df = {};

  /* ---------- understanding what she asks ---------- */
  var STOP = ('what whats is are was were the a an of in on at to why how which who whom whose does do did can could will would tell me about please i want know my you your it its and or for with from this that these those there much some any be been being has have had into than then so very just also really explain say give show let us we our please pls plz ' +
    'enthanu entha enthu enthaanu aanu aano engane enganeyanu ethu aaru aara ningal njan enikku enik ariyanam parayu parayamo paranju tharu ulla undo und onnu ee aa oru ennu enthukondu enthukondanu ' +
    'എന്താണ് എന്ത് എന്തു ആണ് ആണോ ആര് ആരാണ് എങ്ങനെ എങ്ങനെയാണ് ഏത് ഏതാണ് എനിക്ക് അറിയണം അറിയാമോ പറയൂ പറയാമോ പറഞ്ഞുതരൂ പറഞ്ഞു തരൂ ഉള്ള ഉണ്ട് ഉണ്ടോ ഒന്ന് ഈ ആ ഒരു എന്ന് എന്തുകൊണ്ട് എന്തുകൊണ്ടാണ് ചെയ്യുന്നത് എന്നാൽ എന്നു ആയ ആയി എന്ന').split(/\s+/);
  var STOPSET = {};
  var SYN = [
    ['howmany', 'many', 'എത്ര', 'ethra', 'count', 'number'],
    ['moon', 'ചന്ദ്രൻ', 'അമ്പിളി', 'chandran', 'ambili'], ['sun', 'സൂര്യൻ', 'suryan', 'sooryan'], ['sky', 'ആകാശം', 'akasham', 'aakasham'], ['earth', 'ഭൂമി', 'bhumi', 'bhoomi'],
    ['planet', 'ഗ്രഹം', 'graham'], ['star', 'നക്ഷത്രം', 'nakshathram'], ['water', 'വെള്ളം', 'ജലം', 'vellam'], ['tree', 'മരം', 'maram'], ['animal', 'മൃഗം', 'jeevi', 'ജീവി', 'mrugam'],
    ['bird', 'പക്ഷി', 'pakshi'], ['river', 'നദി', 'പുഴ', 'puzha', 'nadi'], ['mountain', 'മല', 'പർവ്വതം', 'peak', 'കൊടുമുടി', 'mala'], ['capital', 'തലസ്ഥാനം', 'thalasthanam'],
    ['country', 'രാജ്യം', 'rajyam', 'nation'], ['state', 'സംസ്ഥാനം', 'samsthanam'], ['india', 'ഇന്ത്യ', 'ഭാരതം', 'bharat', 'indian'], ['kerala', 'കേരളം', 'keralam', 'കേരള'],
    ['heart', 'ഹൃദയം', 'hrudayam'], ['blood', 'രക്തം', 'ചോര', 'raktham'], ['bone', 'അസ്ഥി', 'എല്ല്', 'ellu'], ['fish', 'മത്സ്യം', 'മീൻ', 'meen'], ['elephant', 'ആന', 'aana'],
    ['blue', 'നീല', 'neela'], ['red', 'ചുവപ്പ്', 'ചുവന്ന', 'chuvappu', 'chuvanna'], ['green', 'പച്ച', 'pacha'], ['colour', 'color', 'നിറം', 'niram'],
    ['largest', 'biggest', 'big', 'large', 'വലിയ', 'ഏറ്റവുംവലിയ', 'valiya'], ['smallest', 'small', 'ചെറിയ', 'cheriya'], ['highest', 'tallest', 'high', 'tall', 'ഉയരം', 'ഉയർന്ന', 'uyaram'],
    ['longest', 'long', 'നീളം', 'നീളമുള്ള', 'neelam'], ['fastest', 'fast', 'speed', 'വേഗം', 'വേഗത', 'vegam'], ['rain', 'മഴ', 'mazha'], ['light', 'വെളിച്ചം', 'പ്രകാശം', 'velicham'],
    ['sound', 'ശബ്ദം', 'shabdam'], ['father', 'അച്ഛൻ', 'ഉപ്പ', 'ബാപ്പ', 'അപ്പൻ', 'achan', 'uppa', 'dad'], ['mother', 'അമ്മ', 'ഉമ്മ', 'umma', 'amma', 'mum', 'mom'],
    ['brother', 'സഹോദരൻ', 'ചേട്ടൻ', 'ഇക്ക', 'ikka', 'chettan'], ['sister', 'സഹോദരി', 'ചേച്ചി', 'ഇത്ത', 'itha', 'chechi'], ['grandfather', 'മുത്തച്ഛൻ', 'ഉപ്പൂപ്പ', 'അപ്പൂപ്പൻ', 'grandpa'],
    ['grandmother', 'മുത്തശ്ശി', 'ഉമ്മൂമ്മ', 'അമ്മൂമ്മ', 'grandma'], ['money', 'പണം', 'കാശ്', 'paisa', 'rupee', 'രൂപ'], ['first', 'ആദ്യ', 'ആദ്യത്തെ', 'adya'], ['festival', 'ഉത്സവം', 'ആഘോഷം', 'perunnal', 'പെരുന്നാൾ'],
    ['dance', 'നൃത്തം', 'nrutham'], ['national', 'ദേശീയ', 'deshiya'], ['flower', 'പൂവ്', 'പൂ', 'പുഷ്പം', 'poovu'], ['district', 'ജില്ല', 'jilla'], ['ocean', 'sea', 'സമുദ്രം', 'കടൽ', 'kadal'],
    ['continent', 'ഭൂഖണ്ഡം'], ['desert', 'മരുഭൂമി'], ['lake', 'കായൽ', 'തടാകം', 'kayal'], ['song', 'ഗാനം', 'പാട്ട്', 'pattu'], ['language', 'ഭാഷ', 'bhasha'],
    ['eye', 'കണ്ണ്', 'kannu', 'eyes'], ['teeth', 'tooth', 'പല്ല്', 'pallu'], ['sleep', 'ഉറക്കം', 'urakkam'], ['food', 'ഭക്ഷണം', 'bhakshanam'], ['friend', 'കൂട്ടുകാരി', 'കൂട്ടുകാരൻ', 'സുഹൃത്ത്', 'koottukari', 'friends'],
    ['angry', 'ദേഷ്യം', 'deshyam'], ['sad', 'സങ്കടം', 'വിഷമം', 'sankadam', 'vishamam'], ['fear', 'scared', 'afraid', 'പേടി', 'pedi'], ['exam', 'പരീക്ഷ', 'pareeksha'],
    ['draw', 'drawing', 'വര', 'വരയ്ക്കാൻ', 'chithram', 'ചിത്രം'], ['write', 'writing', 'എഴുത്ത്', 'ezhuthu'], ['snake', 'പാമ്പ്', 'pambu'], ['dog', 'നായ', 'patti', 'പട്ടി'], ['cat', 'പൂച്ച', 'poocha'],
    ['computer', 'കമ്പ്യൂട്ടർ'], ['internet', 'online', 'ഇന്റർനെറ്റ്'], ['password', 'otp', 'പാസ്‌വേഡ്'], ['fire', 'തീ', 'thee'], ['electricity', 'current', 'വൈദ്യുതി'], ['plant', 'ചെടി', 'chedi'],
    ['hindi', 'ഹിന്ദി'], ['english', 'ഇംഗ്ലീഷ്'], ['malayalam', 'മലയാളം'], ['gandhi', 'ഗാന്ധി', 'gandhiji'], ['prime', 'പ്രധാന'], ['president', 'രാഷ്ട്രപതി'], ['wonder', 'അത്ഭുതം']
  ];
  var synMap = {};
  function chillu(s) { return s.replace(/ൺ/g, 'ണ്').replace(/ൻ/g, 'ന്').replace(/ർ/g, 'ര്').replace(/ൽ/g, 'ല്').replace(/ൾ/g, 'ള്').replace(/ൿ/g, 'ക്').replace(/[\u200c\u200d]/g, ''); }
  function latinNorm(w) { return w.replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/([kgcjtdpbsz])h/g, '$1').replace(/w/g, 'v').replace(/y(?=[aeiou])/g, 'y').replace(/(.)\1+/g, '$1'); }
  function stemEn(w) { if (w.length > 5 && /ies$/.test(w)) return w.slice(0, -3) + 'y'; if (w.length > 5 && /(ing|est)$/.test(w)) return w.slice(0, -3); if (w.length > 4 && /(es|ed|er)$/.test(w)) return w.slice(0, -2); if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1); return w; }
  function rawTokens(s) { return chillu(String(s || '').normalize('NFC').toLowerCase()).replace(/[^a-z0-9\u0D00-\u0D7F]+/g, ' ').split(' ').filter(Boolean); }
  function tokens(s) {
    var out = [];
    rawTokens(s).forEach(function (w) {
      if (STOPSET[w] || (w.length < 2 && !/\d/.test(w))) return;
      var c = canon(w); out.push(c);
    });
    return out;
  }
  function canon(w) {
    if (synMap[w]) return synMap[w];
    if (ML.test(w)) { for (var k in synMap) { if (ML.test(k) && mlClose(w, k)) return synMap[k]; } return w; }
    var s = stemEn(w); if (synMap[s]) return synMap[s];
    var ln = latinNorm(w); if (synMap['~' + ln]) return synMap['~' + ln];
    for (var i = 0; i < SYNLAT.length; i++) {
      var k = SYNLAT[i];
      if (k.length >= 4 && ln.length > k.length && ln.indexOf(k) === 0 && ln.length - k.length <= 5) return synMap['~' + k]; // Manglish endings: chandran-il, keralathil
      if (k.length >= 6 && Math.abs(k.length - ln.length) <= 1 && lev(ln, k) <= 1) return synMap['~' + k]; // small typos: largst
    }
    return s;
  }
  function mlClose(a, b) { var n = 0, m = Math.min(a.length, b.length); while (n < m && a[n] === b[n]) n++; return n >= 3 && n >= 0.6 * m && Math.abs(a.length - b.length) <= 8; }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 3) return 9; var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) { cur = [i]; for (j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[b.length];
  }
  // Malayalam script -> rough Latin so "akasham" (Manglish) can meet "ആകാശം".
  var V = { 'അ': 'a', 'ആ': 'a', 'ഇ': 'i', 'ഈ': 'i', 'ഉ': 'u', 'ഊ': 'u', 'ഋ': 'ru', 'എ': 'e', 'ഏ': 'e', 'ഐ': 'ai', 'ഒ': 'o', 'ഓ': 'o', 'ഔ': 'au' };
  var S = { 'ാ': 'a', 'ി': 'i', 'ീ': 'i', 'ു': 'u', 'ൂ': 'u', 'ൃ': 'ru', 'െ': 'e', 'േ': 'e', 'ൈ': 'ai', 'ൊ': 'o', 'ോ': 'o', 'ൌ': 'au', 'ൗ': 'au', 'ം': 'm', 'ഃ': 'h' };
  var C = { 'ക': 'k', 'ഖ': 'k', 'ഗ': 'g', 'ഘ': 'g', 'ങ': 'ng', 'ച': 'c', 'ഛ': 'c', 'ജ': 'j', 'ഝ': 'j', 'ഞ': 'nj', 'ട': 't', 'ഠ': 't', 'ഡ': 'd', 'ഢ': 'd', 'ണ': 'n', 'ത': 't', 'ഥ': 't', 'ദ': 'd', 'ധ': 'd', 'ന': 'n', 'പ': 'p', 'ഫ': 'f', 'ബ': 'b', 'ഭ': 'b', 'മ': 'm', 'യ': 'y', 'ര': 'r', 'റ': 'r', 'ല': 'l', 'ള': 'l', 'ഴ': 'l', 'വ': 'v', 'ശ': 's', 'ഷ': 's', 'സ': 's', 'ഹ': 'h' };
  function translit(w) {
    var o = '', i, ch;
    for (i = 0; i < w.length; i++) {
      ch = w[i];
      if (V[ch]) o += V[ch]; else if (C[ch]) { o += C[ch]; var nx = w[i + 1]; if (!(nx && (S[nx] !== undefined && nx !== 'ം' && nx !== 'ഃ')) && nx !== '്') o += 'a'; }
      else if (S[ch] !== undefined) o += S[ch]; else if (ch === '്') { if (i === w.length - 1) o += 'u'; } else if (/[a-z0-9]/.test(ch)) o += ch;
    }
    return latinNorm(o);
  }
  function sim(q, t) {
    if (q === t) return 1;
    var qm = ML.test(q), tm = ML.test(t);
    if (qm && tm) return mlClose(q, t) ? 0.85 : 0;
    if (!qm && !tm) {
      if (q.length >= 4 && t.length >= 4 && (t.indexOf(q) === 0 || q.indexOf(t) === 0) && Math.min(q.length, t.length) >= 4) return 0.85;
      var d = lev(q, t), n = Math.max(q.length, t.length);
      if (n >= 4 && d <= (n >= 7 ? 2 : 1)) return 0.8;
      var lq = latinNorm(q), lt = latinNorm(t); if (lq === lt) return 0.9; return 0;
    }
    var lat = qm ? q : t, ml = qm ? t : q, tr = translit(ml), ln = latinNorm(lat);
    if (tr === ln) return 0.85;
    if (ln.length >= 4 && (tr.indexOf(ln) === 0 || ln.indexOf(tr) === 0) && Math.min(ln.length, tr.length) >= 4) return 0.75;
    var dd = lev(ln, tr); return Math.max(ln.length, tr.length) >= 5 && dd <= 2 ? 0.7 : 0;
  }
  function score(qt, it) {
    var tot = 0, got = 0;
    qt.forEach(function (q) {
      var w = Math.log(1 + items.length / (1 + Math.max(2, df[q] || 0))); tot += w;
      var best = 0; it.tok.forEach(function (t) { var s = sim(q, t); if (s > best) best = s; });
      if (best < 0.7) it.atok.forEach(function (t) { var s = sim(q, t) * 0.5; if (s > best) best = s; });
      got += best * w;
    });
    return tot ? got / tot : 0;
  }
  function nearStop(w) { return !ML.test(w) && w.length >= 4 && w.length <= 6 && STOPLAT.some(function (x) { return Math.abs(x.length - w.length) <= 1 && lev(w, x) <= 1; }); }
  function search(text) {
    var qt = tokens(text).filter(function (q) { return df[q] || !nearStop(q); }); // drop typo'd little words like "whch", keep real ones like "home"
    if (!qt.length) return [];
    return items.map(function (it) { return [it, score(qt, it)]; }).filter(function (x) { return x[1] > 0.25; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5);
  }

  /* ---------- talking ---------- */
  var chat = [];
  function has(text, words) { var t = ' ' + chillu(String(text).toLowerCase()) + ' '; return words.some(function (w) { return t.indexOf(chillu(w)) >= 0; }); }
  var TOPICWORDS = {
    world: ['world', 'ലോക', 'countries', 'continent', 'ocean'], india: ['india', 'ഇന്ത്യ', 'bharat'], kerala: ['kerala', 'കേരള'],
    science: ['science', 'ശാസ്ത്ര', 'space', 'ബഹിരാകാശ', 'planet', 'ഗ്രഹ'], nature: ['animal', 'മൃഗ', 'bird', 'പക്ഷി', 'nature', 'പ്രകൃതി', 'plant'],
    body: ['body', 'ശരീര', 'health', 'ആരോഗ്യ'], family: ['family', 'കുടുംബ', 'relative', 'ബന്ധു', 'friendship'], life: ['safety', 'സുരക്ഷ', 'first aid', 'money', 'പണ', 'life skill'],
    mind: ['feeling', 'emotion', 'മനസ്സ', 'വികാര'], art: ['art', 'drawing', 'ചിത്ര', 'proverb', 'പഴഞ്ചൊല്ല', 'idiom', 'handwriting', 'കൈയക്ഷര'],
    music: ['music', 'സംഗീത', 'song', 'പാട്ട', 'kpop', 'k-pop', 'bts', 'blackpink', 'army', 'singer', 'ഗായ'], asia: ['korea', 'കൊറിയ', 'japan', 'ജപ്പാ', 'china', 'ചൈന', 'anime', 'hangul', 'seoul', 'tokyo'],
    history: ['history', 'ചരിത്ര', 'ancient', 'king', 'രാജാവ', 'religion', 'മത'], islam: ['islam', 'ഇസ്ലാ', 'quran', 'ഖുർആ', 'prophet', 'നബി', 'ramadan', 'റമദാ', 'eid', 'പെരുന്നാ', 'namaz', 'നിസ്കാര', 'hajj', 'ഹജ്ജ', 'allah', 'അല്ലാഹ', 'muslim', 'മുസ്ലി'],
    why: ['why', 'എന്തുകൊണ്ട', 'how does', 'എങ്ങനെയാണ'], fun: ['riddle', 'കടങ്കഥ']
  };
  function topicIn(t) { var low = chillu(String(t).toLowerCase()), hit = null; Object.keys(TOPICWORDS).forEach(function (k) { if (!hit && TOPICWORDS[k].some(function (w) { return low.indexOf(chillu(w)) >= 0; })) hit = k; }); return hit; }
  function topicChips() { return '<div class="pills" style="margin:8px 0 0">' + TOPICS.filter(function (t) { return t[0] !== 'news'; }).map(function (t) { var on = t[0] === 'brain' ? "NumaPlus.open('brain')" : "NumaPlus.open('topic:" + t[0] + "')"; return '<button class="pill2" onclick="' + on + '">' + t[1] + ' ' + L(t[2], t[3]) + '</button>'; }).join('') + '</div>'; }
  function qButtons(list) { return list.map(function (x) { return '<button class="quizopt" onclick="NumaBuddy.show(\'' + x.id + '\')">' + topicIcon(x.t) + ' ' + esc(ml() && x.qm ? x.qm : x.q) + '</button>'; }).join(''); }
  function topicReply(k) {
    var list = shuffle(items.filter(function (x) { return x.t === k; })).slice(0, 5);
    return L('Here are things I know about ', 'ഇതാ ') + topicIcon(k) + ' <b>' + esc(topicName(k)) + '</b>' + L(' – tap one!', ' – ഒന്ന് തൊടൂ!') + qButtons(list) +
      '<button class="btn secondary smallbtn" onclick="NumaPlus.open(\'topic:' + k + '\')">' + L('See all', 'എല്ലാം കാണാം') + ' (' + items.filter(function (x) { return x.t === k; }).length + ')</button>';
  }
  function HELPSTRONG(t) { return has(t, ['what can i learn', 'what can you do', 'what do you know', 'what is this app', 'what can i do here', 'എന്ത് പഠിക്ക', 'എന്തൊക്കെ പഠിക്ക', 'എന്ത് കാര്യങ്ങ', 'എന്തൊക്കെ കാര്യ', 'എന്തൊക്കെ ചെയ്യാ', 'enthu padikkam']) && !topicIn(t); }
  function HELPQ(t) { return has(t, ['what can i learn', 'what can you do', 'what do you know', 'help me', 'help', 'what is this app', 'teach me something', 'fun fact', 'tell me something', 'എന്ത് പഠിക്ക', 'എന്തൊക്കെ പഠിക്ക', 'എന്ത് ചെയ്യാ', 'എന്തൊക്കെ ചെയ്യാ', 'എന്ത് കാര്യങ്ങ', 'എന്തൊക്കെ കാര്യ', 'സഹായ', 'പഠിപ്പിക്കൂ', 'എന്തെങ്കിലും പറ', 'രസകരമായ', 'enthu padikkam', 'enthokke']) && !topicIn(t); }
  function helpReply() {
    return L('I am ' + bname() + ' 🤖 Here is what we can do together:', 'ഞാൻ ' + bname() + ' 🤖 നമുക്ക് ഒരുമിച്ച് ചെയ്യാവുന്നത്:') +
      '<div style="margin-top:6px">' + L('❓ Ask me “why” and “how” questions · 🌍 Learn about the world, India, Kerala, Korea, Japan, music, history, Islam and more · 🎯 Take quizzes · 🧠 Brain Gym · 😂 Jokes · 🤔 “What would you do?” · 🥇 Tell me your wins!', '❓ “എന്തുകൊണ്ട്, എങ്ങനെ” ചോദ്യങ്ങൾ · 🌍 ലോകം, ഇന്ത്യ, കേരളം, കൊറിയ, ജപ്പാൻ, സംഗീതം, ചരിത്രം, ഇസ്ലാം… · 🎯 Quiz · 🧠 Brain Gym · 😂 തമാശ · 🤔 “നീയാണെങ്കിൽ?” · 🥇 നിന്റെ വിജയങ്ങൾ പറയൂ!') + '</div>' +
      '<div class="small muted" style="margin-top:6px">' + L('Try: “Who are the BTS members?”, “Why is the sea salty?”, “What is Ramadan?”', 'ഉദാ: “BTS അംഗങ്ങൾ ആരെല്ലാം?”, “കടൽ ഉപ്പായത് എന്തുകൊണ്ട്?”, “റമദാൻ എന്താണ്?”') + '</div>' + topicChips();
  }
  function bname() { return P().buddy.name || 'Buddy'; }
  function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }
  function answerCard(it, intro, inTopic) {
    var q = ml() && it.qm ? it.qm : it.q, a = ml() && it.am ? it.am : it.a, other = ml() ? it.a : it.am;
    return (intro ? '<div>' + intro + '</div>' : '') + '<b>' + esc(q) + '</b><div style="margin-top:6px">' + esc(a) + '</div>' + (other && other !== a ? '<div class="small muted" style="margin-top:6px">' + esc(other) + '</div>' : '') +
      '<div class="btnrow" style="margin-top:8px"><button class="btn secondary smallbtn" onclick="NumaBuddy.say(\'' + it.id + '\')">🔊</button><button class="btn secondary smallbtn" onclick="NumaBuddy.saveNote(\'' + it.id + '\')">📌 ' + L('Save to notes', 'നോട്ടിൽ') + '</button>' + (inTopic ? '' : '<button class="btn secondary smallbtn" onclick="NumaPlus.open(\'topic:' + it.t + '\')">' + topicIcon(it.t) + ' ' + L('More like this', 'ഇതുപോലെ കൂടുതൽ') + '</button>') + '</div>';
  }
  function ml() { return D().lang === 'ml'; }
  function reply(text) {
    var p = P(), n = NP().name(), t = String(text || '').trim(); if (!t) return;
    chat.push({ me: true, html: esc(t) });
    var out;
    if (has(t, ['suicide', 'kill myself', 'want to die', 'hurt myself', 'മരിക്കണം', 'ആത്മഹത്യ', 'ജീവിക്കണ്ട', 'marikkanam'])) {
      out = L('I care about you so much, ' + n + ' 💗 Please tell Mum, Dad or a trusted adult right now – you do not have to carry this alone. You can also call Childline 1098 or Tele-MANAS 14416 (free, any time).', 'നീ എനിക്ക് വളരെ പ്രിയപ്പെട്ടതാണ് 💗 ഇപ്പോൾ തന്നെ ഉമ്മയോടോ ഉപ്പയോടോ വിശ്വാസമുള്ള ഒരാളോടോ പറയൂ. Childline 1098, Tele-MANAS 14416 എന്നിവയിലും വിളിക്കാം (സൗജന്യം).');
    } else if (has(t, ['won ', 'i won', 'first prize', 'second prize', 'full mark', 'full marks', 'a+', 'selected', 'got prize', 'ജയിച്ചു', 'സമ്മാനം കിട്ടി', 'ഫുൾ മാർക്ക്', 'ഒന്നാം സ്ഥാനം', 'രണ്ടാം സ്ഥാനം', 'jayichu', 'full mark', 'i finished', 'i did it', 'ഞാൻ ചെയ്തു'])) {
      out = NP().addWin(t) + ' ' + L('I saved it in “My wins” 🥇 +5 ⭐', '“എന്റെ വിജയങ്ങൾ”-ൽ ചേർത്തു 🥇 +5 ⭐');
    } else if (has(t, ['sad', 'lonely', 'alone', 'crying', 'cry ', 'stress', 'tension', 'scared', 'worried', 'angry', 'സങ്കടം', 'വിഷമം', 'ടെൻഷൻ', 'പേടി', 'ദേഷ്യം', 'കരച്ചിൽ', 'ഒറ്റയ്ക്ക്', 'sankadam', 'vishamam', 'pedi'])) {
      out = L('I hear you, ' + n + ' 💗 Feelings like this are normal and they pass. Try 4 slow breaths with me: in… hold… out… 🌬️ Talking to Mum, Dad or a friend you trust really helps too. Want to write it in your diary?', 'നിന്റെ മനസ്സ് എനിക്ക് മനസ്സിലാകുന്നു 💗 ഇത്തരം തോന്നലുകൾ സാധാരണമാണ്, അത് മാറും. എന്റെ കൂടെ 4 തവണ പതുക്കെ ശ്വാസമെടുക്കൂ 🌬️ ഉമ്മയോടോ ഉപ്പയോടോ കൂട്ടുകാരിയോടോ സംസാരിക്കുന്നതും നല്ലതാണ്. ഡയറിയിൽ എഴുതിയാലോ?') +
        '<div class="btnrow"><button class="btn secondary smallbtn" onclick="NumaApp.go(\'game:breathe\')">🌬️ ' + L('Breathe', 'ശ്വസനം') + '</button><button class="btn secondary smallbtn" onclick="setPage(\'diary\')">📔 ' + L('Diary', 'ഡയറി') + '</button></div>';
    } else if (has(t, ['joke', 'funny', 'riddle', 'തമാശ', 'കടങ്കഥ', 'thamasha', 'kadamkatha', 'chirikkan'])) {
      var j = pickOne(RAW.jokes || [['Why did the student eat her homework? Because the teacher said it was a piece of cake! 🍰', '']]);
      out = '😂 ' + esc(ml() && j[1] ? j[1] : j[0]) + (j[2] ? '<details><summary class="small muted">' + L('Answer', 'ഉത്തരം') + '</summary>' + esc(j[2]) + '</details>' : '');
    } else if (has(t, ['quiz', 'ക്വിസ്', 'test me', 'ask me', 'ചോദ്യം ചോദിക്കൂ'])) {
      startQuiz('mix'); return;
    } else if (has(t, ['bored', 'boring', 'ബോറടി', 'bore'])) {
      out = L('Let’s fix that! 🎉 Pick one: draw today’s prompt 🎨, beat your Brain Score 🧠, or spin the wheel 🎡!', 'വാ, ഒരു കാര്യം ചെയ്യാം! 🎨 വരയ്ക്കാം, 🧠 Brain Gym, അല്ലെങ്കിൽ 🎡 spin!') + '<div class="btnrow"><button class="btn secondary smallbtn" onclick="NumaPlus.open(\'art\')">🎨</button><button class="btn secondary smallbtn" onclick="NumaPlus.open(\'brain\')">🧠</button><button class="btn secondary smallbtn" onclick="NumaPlus.open(\'wheel\')">🎡</button></div>';
    } else if (has(t, ['thank', 'thanks', 'നന്ദി', 'nanni']) && t.split(/\s+/).length <= 4 && !has(t, ['korean', 'japanese', 'chinese', 'arabic', 'say', 'പറയ'])) {
      out = L('You are welcome, ' + n + '! 🌸 Ask me anything, any time.', 'സന്തോഷം, ' + n + '! 🌸 എപ്പോൾ വേണമെങ്കിലും ചോദിക്കൂ.');
    } else if (has(t, ['who are you', 'your name', 'ആരാണ് നീ', 'നിന്റെ പേര്', 'ninte peru'])) {
      out = L('I am ' + bname() + ', your learning buddy! 🤖 I love facts, puzzles and cheering for you.', 'ഞാൻ ' + bname() + ', നിന്റെ പഠന കൂട്ടുകാരി! 🤖');
    } else if (/^(hi|hello|hai|hey|hii+|good (morning|evening|afternoon)|assalamu|salam|ഹായ്|ഹലോ|നമസ്കാരം|സലാം)\b/i.test(t) || has(t, ['how are you', 'സുഖമാണോ', 'sukhamano'])) {
      out = L('Hi ' + n + '! 👋 I am happy to see you. What shall we explore today?', 'ഹായ് ' + n + '! 👋 നിന്നെ കണ്ടതിൽ സന്തോഷം. ഇന്ന് എന്താണ് അറിയേണ്ടത്?');
    } else {
      p.asked++; NP().P().asked = p.asked; A().save();
      var r = HELPSTRONG(t) ? [] : search(t);
      if (HELPSTRONG(t)) out = helpReply();
      else if (topicIn(t) && has(t, ['tell me about', 'about ', 'കുറിച്ച്', 'patti', 'kurichu']) && t.split(/\s+/).length <= 6) out = topicReply(topicIn(t));
      else if (r.length === 1 && r[0][1] >= 0.45) out = answerCard(r[0][0], L('Here you go! ✨', 'ഇതാ! ✨'));
      else if (r.length && r[0][1] >= 0.55 && (!r[1] || r[0][1] - r[1][1] >= 0.08)) out = answerCard(r[0][0], pickOne([L('Great question! 🌟', 'നല്ല ചോദ്യം! 🌟'), L('Ooh, I love this one!', 'ഇത് എനിക്ക് ഇഷ്ടമാണ്!'), L('Here you go! ✨', 'ഇതാ! ✨')]));
      else if (HELPQ(t)) out = helpReply();
      else if (topicIn(t) && (!r.length || r[0][1] < 0.45)) out = topicReply(topicIn(t));
      else if (r.length && r[0][1] >= 0.3) out = '<div>' + L('Did you mean one of these? 🤔', 'ഇതിൽ ഏതെങ്കിലുമാണോ ഉദ്ദേശിച്ചത്? 🤔') + '</div>' + r.slice(0, 3).map(function (x) { return '<button class="quizopt" onclick="NumaBuddy.show(\'' + x[0].id + '\')">' + topicIcon(x[0].t) + ' ' + esc(ml() && x[0].qm ? x[0].qm : x[0].q) + '</button>'; }).join('');
      else {
        p.unknown.push({ q: t.slice(0, 200), date: NP().today() }); if (p.unknown.length > 300) p.unknown.shift(); A().save(); NP().checkBadges();
        var near = r.slice(0, 3).map(function (x) { return x[0]; }); if (near.length < 3) near = near.concat(shuffle(items.filter(function (x) { return x.t !== 'fun'; })).slice(0, 3 - near.length));
        out = pickOne([L('Ooh, what a big question! 🌟 Here are some things close to it – or pick a topic to explore:', 'ഹോ, എന്തൊരു നല്ല ചോദ്യം! 🌟 ഇതിനോട് അടുത്ത ചില അറിവുകൾ – അല്ലെങ്കിൽ ഒരു വിഷയം തിരഞ്ഞെടുക്കൂ:'),
          L('You think like a scientist! 🔭 Let’s explore – these are close to your question:', 'നീ ഒരു ശാസ്ത്രജ്ഞയെപ്പോലെ ചിന്തിക്കുന്നു! 🔭 നിന്റെ ചോദ്യത്തോട് അടുത്തവ ഇതാ:')]) + qButtons(near) + topicChips();
      }
    }
    chat.push({ me: false, html: out });
    if (chat.length > 24) chat = chat.slice(-24);
    A().render(); setTimeout(function () { var c = document.getElementById('chatEnd'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, 60);
  }

  /* ---------- pages ---------- */
  function topicIcon(id) { var t = TOPICS.find(function (x) { return x[0] === id; }); return t ? t[1] : '✨'; }
  function topicName(id) { var t = TOPICS.find(function (x) { return x[0] === id; }); return t ? L(t[2], t[3]) : id; }
  function factOfDay() { var d = new Date(), n = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate(); var pool = items.filter(function (x) { return x.t !== 'fun' && x.t !== 'family'; }); return pool.length ? pool[n % pool.length] : null; }
  function bav() { return NP().avatarHtml(P().buddy, 'bav'); }
  function buddyPage() {
    var p = P(), f = factOfDay(), n = NP().name();
    var h = new Date().getHours(), hi = h < 12 ? L('Good morning', 'സുപ്രഭാതം') : h < 17 ? L('Hi', 'ഹായ്') : L('Good evening', 'ശുഭ സായാഹ്നം');
    return '<div class="ptop"><div><h1>' + esc(bname()) + '</h1><div class="sub">' + L('What shall we explore today?', 'ഇന്ന് എന്താണ് അറിയേണ്ടത്?') + '</div></div>' + NP().avatarHtml(p.buddy) + '</div>' +
      '<div class="brow">' + bav() + '<div class="bubble">' + hi + ', ' + esc(n) + '! ' + (f ? L('Did you know? 💡', 'നിനക്കറിയാമോ? 💡') + '<div style="margin-top:6px"><b>' + esc(ml() && f.qm ? f.qm : f.q) + '</b><br>' + esc(ml() && f.am ? f.am : f.a) + '</div>' : '') + '</div></div>' +
      chat.map(function (m) { return m.me ? '<div class="bubble me">' + m.html + '</div>' : '<div class="brow">' + bav() + '<div class="bubble">' + m.html + '</div></div>'; }).join('') + '<div id="chatEnd"></div>' +
      '<div class="askbox"><input id="askIn" placeholder="' + L('Ask me anything… e.g. why is the sky blue?', 'എന്തും ചോദിക്കൂ… ഉദാ: ആകാശം നീലയാകുന്നത് എന്തുകൊണ്ട്?') + '" onkeydown="if(event.key===\'Enter\')NumaBuddy.ask()"><button class="roundbtn alt" aria-label="voice" onclick="NumaBuddy.voice()">🎤</button><button class="roundbtn" aria-label="send" onclick="NumaBuddy.ask()">➤</button></div>' +
      '<div class="small muted" style="margin:-8px 4px 12px">🎤 ' + NP().micLabel() + ' · <button class="pill2" style="padding:3px 9px" onclick="NumaPlus.micLang()">' + L('change', 'മാറ്റുക') + '</button></div>' +
      '<div class="pills"><button class="pill2" onclick="NumaBuddy.quiz(\'mix\')">🎯 ' + L('Quiz me', 'Quiz') + '</button><button class="pill2" onclick="NumaBuddy.reply(\'joke\')">😂 ' + L('Tell a joke', 'തമാശ') + '</button><button class="pill2" onclick="NumaPlus.open(\'daily\')">⚡ ' + L('Daily challenge', 'ദിന ചാലഞ്ച്') + '</button><button class="pill2" onclick="NumaPlus.open(\'scen\')">🤔 ' + L('What would you do?', 'നീയാണെങ്കിൽ?') + '</button><button class="pill2" onclick="NumaPlus.open(\'wins\')">🥇 ' + L('I did something great!', 'ഞാൻ ഒരു കാര്യം നേടി!') + '</button></div>' +
      '<div class="h2">' + L('Explore', 'ടാബുകൾ') + '</div><div class="topics">' +
      TOPICS.map(function (t, i) { var on = t[0] === 'brain' ? "NumaPlus.open('brain')" : "NumaPlus.open('topic:" + t[0] + "')"; return '<button class="tp" style="background:var(--t' + (i % 4 + 1) + ')" onclick="' + on + '"><span>' + t[1] + '</span><b>' + L(t[2], t[3]) + '</b></button>'; }).join('') + '</div>';
  }
  var shown = {};
  function topicPage(arg) {
    var parts = arg.split(':'), id = parts[0];
    if (parts[1] === 'quiz') return quizView();
    var list = items.filter(function (x) { return x.t === id; }), n = shown[id] || 12;
    var news = id === 'news' ? newsList() : '';
    if (id === 'fun') return funPage();
    return NP().backBtn() + '<div class="section-title" style="margin-top:12px"><h2>' + topicIcon(id) + ' ' + esc(topicName(id)) + '</h2>' + (list.length >= 4 ? '<button class="btn smallbtn" onclick="NumaBuddy.quiz(\'' + id + '\')">🎯 Quiz</button>' : '') + '</div>' + news +
      (list.slice(0, n).map(function (it) { return '<div class="card">' + answerCard(it, '', true) + '</div>'; }).join('') || (news ? '' : '<div class="card"><p class="muted">' + L('New things for this topic arrive with content packs 📦', 'ഈ വിഷയത്തിലെ പുതിയ അറിവുകൾ pack ആയി വരും 📦') + '</p></div>')) +
      (list.length > n ? '<button class="btn secondary" style="width:100%" onclick="NumaBuddy.more(\'' + id + '\')">' + L('Show more', 'കൂടുതൽ') + ' (' + (list.length - n) + ')</button>' : '');
  }
  function newsList() {
    var packs = NP().packs(), out = [];
    Object.keys(packs).forEach(function (k) { (packs[k].news || []).forEach(function (n) { out.push(n); }); });
    if (!out.length) return '<div class="card"><p>📰 ' + L('This month’s world news for kids arrives here as a pack when you are online. 🌍', 'ഈ മാസത്തെ കുട്ടികൾക്കുള്ള വാർത്തകൾ ഇവിടെ വരും 🌍') + '</p></div>';
    return out.slice(-20).reverse().map(function (n) { return '<div class="card"><b>' + esc(ml() && n.titleMl ? n.titleMl : n.title) + '</b><p>' + esc(ml() && n.textMl ? n.textMl : n.text) + '</p>' + (n.date ? '<small class="muted">' + esc(n.date) + '</small>' : '') + '</div>'; }).join('');
  }
  function funPage() {
    return NP().backBtn() + '<div class="section-title" style="margin-top:12px"><h2>😂 ' + L('Jokes & riddles', 'തമാശകളും കടങ്കഥകളും') + '</h2></div>' +
      (RAW.jokes || []).map(function (j) { return '<div class="card"><div>' + esc(ml() && j[1] ? j[1] : j[0]) + '</div>' + (j[2] ? '<details><summary class="small muted">' + L('Answer', 'ഉത്തരം') + '</summary><b>' + esc(j[2]) + '</b></details>' : '') + '</div>'; }).join('');
  }

  /* ---------- quizzes (topic / mixed / daily) ---------- */
  var Q = null;
  function seen() { var p = P(); if (!p.seen) p.seen = {}; return p.seen; }
  function weight(it) {
    var s = seen()[it.id] || { c: 0, w: 0, t: 0 }, st = P().stats[it.t] || { r: 0, w: 0 }, acc = (st.r + st.w) ? st.r / (st.r + st.w) : 0.5;
    var w = 1 + s.w * 2 + (1 - acc) * 2 - Math.min(2, s.c * 0.7); if (Date.now() - s.t < 864e5) w *= 0.2; return Math.max(0.05, w);
  }
  function weightedPick(pool, n) {
    var out = [], copy = pool.slice();
    while (out.length < n && copy.length) { var ws = copy.map(weight), tot = ws.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * tot, i = 0; for (; i < copy.length; i++) { r -= ws[i]; if (r <= 0) break; } out.push(copy.splice(Math.min(i, copy.length - 1), 1)[0]); }
    return out;
  }
  function toQ(it) { var o = it.o.slice(); var ans = o[0]; o = shuffle(o); return { id: it.id, t: it.t, q: ml() && it.qm ? it.qm : it.q, opts: o, ans: o.indexOf(ans), expl: ml() && it.am ? it.am : it.a }; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function startQuiz(kind) {
    var pool = items.filter(function (x) { return x.o && x.o.length >= 2 && x.t !== 'fun' && (kind === 'mix' || kind === 'daily' || x.t === kind); });
    var qs = weightedPick(pool, kind === 'daily' ? 5 : 8).map(toQ);
    Q = { kind: kind, qs: qs, i: 0, score: 0, picked: -1 };
    A().go(kind === 'daily' ? 'p:daily' : 'p:topic:' + kind + ':quiz');
  }
  function quizView() {
    if (!Q || !Q.qs.length) return NP().backBtn() + '<div class="card"><p>' + L('Let’s start!', 'തുടങ്ങാം!') + '</p><button class="btn" onclick="NumaBuddy.quiz(\'mix\')">🎯 Quiz</button></div>';
    if (Q.i >= Q.qs.length) return quizEnd();
    var q = Q.qs[Q.i], done = Q.picked >= 0;
    return NP().backBtn() + '<div class="card" style="margin-top:12px"><span class="tag">' + (Q.kind === 'daily' ? '⚡ ' + L('Daily challenge', 'ദിന ചാലഞ്ച്') : topicIcon(q.t) + ' ' + esc(topicName(q.t))) + ' · ' + (Q.i + 1) + '/' + Q.qs.length + '</span><h2 style="margin-top:10px">' + esc(q.q) + '</h2>' +
      q.opts.map(function (o, i) { var cls = done ? (i === q.ans ? 'correct' : i === Q.picked ? 'wrong' : '') : ''; return '<button class="quizopt ' + cls + '" ' + (done ? 'disabled' : '') + ' onclick="NumaBuddy.pick(' + i + ')">' + esc(o) + '</button>'; }).join('') +
      (done ? '<div class="bubble" style="margin-top:10px">' + (Q.picked === q.ans ? pickOne([L('Yes! You got it! 🎉', 'ശരി! 🎉'), L('Brilliant! ⭐', 'ഗംഭീരം! ⭐'), L('Correct – smart girl! 💡', 'ശരിയാണ് – മിടുക്കി! 💡')]) : L('Nice try! Now you know this one 🌱', 'നല്ല ശ്രമം! ഇപ്പോൾ നിനക്കറിയാം 🌱')) + '<div class="small" style="margin-top:6px">' + esc(q.expl) + '</div></div><button class="btn" style="width:100%" onclick="NumaBuddy.next()">' + (Q.i + 1 < Q.qs.length ? L('Next →', 'അടുത്തത് →') : L('Finish 🎉', 'കഴിഞ്ഞു 🎉')) + '</button>' : '') + '</div>';
  }
  function quizEnd() {
    var p = P(), n = Q.qs.length, s = Q.score, extra = '';
    if (!Q.rewarded) {
      Q.rewarded = true; var st = s * 2;
      if (Q.kind === 'daily') {
        var d = p.daily, t = NP().today(), y = new Date(Date.now() - 864e5), yk = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'), y2 = new Date(Date.now() - 2 * 864e5), y2k = y2.getFullYear() + '-' + String(y2.getMonth() + 1).padStart(2, '0') + '-' + String(y2.getDate()).padStart(2, '0');
        if (d.date !== t) { d.streak = (d.last === yk || d.last === y2k) ? (d.streak || 0) + 1 : 1; d.last = t; d.total = (d.total || 0) + 1; st += 20; extra = '<p>🔥 ' + L('Streak: ', 'Streak: ') + d.streak + ' · ' + L('one rest day never breaks it 😊', 'ഒരു ദിവസം വിട്ടാലും streak പോകില്ല 😊') + '</p>'; }
        d.date = t; d.done = true;
      }
      A().addStars(st); A().save(); NP().checkBadges(); if (s === n) NP().confetti();
      Q.st = st;
    }
    return '<div class="card" style="margin-top:12px;text-align:center"><div style="font-size:48px">' + (s === n ? '🏆' : s >= n / 2 ? '🌟' : '🌱') + '</div><h2>' + s + ' / ' + n + '</h2><p>' + (s === n ? L('Perfect score! You are amazing!', 'മുഴുവൻ ശരി! അടിപൊളി!') : s >= n / 2 ? L('Great work – your brain is growing! 💪', 'നല്ല പ്രകടനം! 💪') : L('Every try makes you smarter. Let’s go again! 🌱', 'ഓരോ ശ്രമവും നിന്നെ മിടുക്കിയാക്കുന്നു 🌱')) + '</p><p class="tag">+' + (Q.st || 0) + ' ⭐</p>' + extra +
      '<div class="btnrow" style="justify-content:center"><button class="btn" onclick="NumaBuddy.quiz(\'' + (Q.kind === 'daily' ? 'mix' : Q.kind) + '\')">' + L('Play again', 'വീണ്ടും') + '</button><button class="btn secondary" onclick="setPage(\'buddy\')">' + esc(bname()) + '</button></div></div>';
  }
  function dailyPage() {
    var p = P();
    if (p.daily.date === NP().today() && p.daily.done && !(Q && Q.kind === 'daily' && Q.i >= Q.qs.length)) return NP().backBtn() + '<div class="card" style="margin-top:12px;text-align:center"><div style="font-size:48px">✅</div><h2>' + L('Done for today!', 'ഇന്നത്തേത് കഴിഞ്ഞു!') + '</h2><p>🔥 ' + (p.daily.streak || 0) + ' ' + L('day streak', 'ദിവസം') + '</p><p class="muted">' + L('Come back tomorrow for 5 new questions. Want a bonus quiz?', 'നാളെ പുതിയ 5 ചോദ്യങ്ങൾ. ഒരു bonus quiz?') + '</p><button class="btn" onclick="NumaBuddy.quiz(\'mix\')">🎯 Bonus quiz</button></div>';
    if (!Q || Q.kind !== 'daily') { var pool = items.filter(function (x) { return x.o && x.o.length >= 2 && x.t !== 'fun'; }); Q = { kind: 'daily', qs: weightedPick(pool, 5).map(toQ), i: 0, score: 0, picked: -1 }; }
    return quizView();
  }

  /* ---------- What would you do? ---------- */
  var scenI = -1, scenPick = -1;
  function scenPage() {
    var list = RAW.scen || []; if (!list.length) return NP().backBtn();
    if (scenI < 0) scenI = Math.floor(Math.random() * list.length);
    var s = list[scenI];
    return NP().backBtn() + '<div class="card" style="margin-top:12px"><span class="tag">🤔 ' + L('What would you do?', 'നീയാണെങ്കിൽ എന്ത് ചെയ്യും?') + '</span><h2 style="margin-top:10px">' + esc(ml() && s[1] ? s[1] : s[0]) + '</h2>' +
      s[2].map(function (o, i) { var cls = scenPick >= 0 ? (o[2] ? 'correct' : i === scenPick ? 'wrong' : '') : ''; return '<button class="quizopt ' + cls + '" ' + (scenPick >= 0 ? 'disabled' : '') + ' onclick="NumaBuddy.scen(' + i + ')">' + esc(ml() && o[1] ? o[1] : o[0]) + '</button>'; }).join('') +
      (scenPick >= 0 ? '<div class="bubble" style="margin-top:10px">' + esc(ml() && s[2][scenPick][4] ? s[2][scenPick][4] : s[2][scenPick][3]) + '</div><button class="btn" style="width:100%" onclick="NumaBuddy.scenNext()">' + L('Another one →', 'അടുത്തത് →') + '</button>' : '') + '</div>';
  }

  /* ---------- Brain Gym ---------- */
  var CATS = {
    fruit: ['Mango', 'Banana', 'Apple', 'Jackfruit', 'Papaya', 'Guava', 'Grapes', 'Orange'], animal: ['Tiger', 'Elephant', 'Lion', 'Deer', 'Bear', 'Monkey', 'Giraffe', 'Zebra'],
    colour: ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange', 'Pink', 'Brown'], planet: ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Neptune', 'Uranus', 'Earth'],
    instrument: ['Violin', 'Flute', 'Guitar', 'Tabla', 'Veena', 'Piano', 'Drum', 'Chenda'], shape: ['Circle', 'Square', 'Triangle', 'Rectangle', 'Hexagon', 'Pentagon', 'Oval'],
    vegetable: ['Carrot', 'Potato', 'Onion', 'Brinjal', 'Cabbage', 'Beans', 'Tomato'], bird: ['Parrot', 'Crow', 'Peacock', 'Sparrow', 'Eagle', 'Owl', 'Hornbill', 'Kingfisher'],
    metal: ['Iron', 'Copper', 'Gold', 'Silver', 'Aluminium', 'Zinc'], body: ['Heart', 'Lungs', 'Liver', 'Kidney', 'Brain', 'Stomach']
  };
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function numOpts(ans) { var s = {}; s[ans] = 1; var o = [ans]; while (o.length < 4) { var v = ans + ri(-6, 6) * (Math.abs(ans) > 50 ? ri(1, 5) : 1); if (v !== ans && !s[v] && v >= 0) { s[v] = 1; o.push(v); } } return o.map(String); }
  var GEN = {
    seq: function () {
      var k = ri(0, 3), a = ri(1, 12), d = ri(2, 9), s = [], i;
      if (k === 0) for (i = 0; i < 5; i++) s.push(a + d * i); else if (k === 1) { var r = ri(2, 3); for (i = 0; i < 5; i++) s.push(a * Math.pow(r, i)); } else if (k === 2) for (i = 0; i < 5; i++) s.push((i + a) * (i + a)); else { s = [a, a + d]; for (i = 2; i < 5; i++) s.push(s[i - 1] + s[i - 2]); }
      var ans = s.pop(); return { q: L('What comes next? ', 'അടുത്ത സംഖ്യ ഏത്? ') + s.join(', ') + ', ?', opts: numOpts(ans), ans: String(ans), expl: L('Look at how each number changes.', 'ഓരോ സംഖ്യയും എങ്ങനെ മാറുന്നു എന്ന് നോക്കൂ.') };
    },
    odd: function () {
      var keys = Object.keys(CATS), a = keys[ri(0, keys.length - 1)], b; do { b = keys[ri(0, keys.length - 1)]; } while (b === a);
      var three = shuffle(CATS[a]).slice(0, 3), odd = shuffle(CATS[b])[0];
      return { q: L('Which one is the odd one out?', 'കൂട്ടത്തിൽ ചേരാത്തത് ഏത്?'), opts: shuffle(three.concat(odd)), ans: odd, expl: odd + ' ≠ ' + a };
    },
    math: function () {
      var k = ri(0, 3), x, y, ans, q;
      if (k === 0) { x = ri(15, 89); y = ri(11, 69); ans = x + y; q = x + ' + ' + y; } else if (k === 1) { x = ri(40, 99); y = ri(11, 39); ans = x - y; q = x + ' − ' + y; }
      else if (k === 2) { x = ri(3, 12); y = ri(3, 12); ans = x * y; q = x + ' × ' + y; } else { var pc = [10, 20, 25, 50][ri(0, 3)]; x = ri(2, 20) * 20; ans = x * pc / 100; q = pc + '% of ' + x; }
      return { q: q + ' = ?', opts: numOpts(ans), ans: String(ans), expl: q + ' = ' + ans };
    },
    letters: function () { var st = ri(0, 8), d = ri(1, 3), s = []; for (var i = 0; i < 5; i++) s.push(String.fromCharCode(65 + st + d * i)); var ans = s.pop(); var o = [ans]; while (o.length < 4) { var c = String.fromCharCode(65 + Math.min(25, Math.max(0, ans.charCodeAt(0) - 65 + ri(-3, 3)))); if (o.indexOf(c) < 0) o.push(c); } return { q: L('Next letter? ', 'അടുത്ത അക്ഷരം? ') + s.join(' ') + ' ?', opts: shuffle(o), ans: ans, expl: L('The letters jump by ', 'ഓരോ അക്ഷരവും ചാടുന്നത് ') + d + '.' }; },
    logic: function () {
      var names = shuffle(['Anu', 'Riya', 'Sana', 'Meera', 'Diya', 'Fathima', 'Nila', 'Aisha']), k = ri(0, 2);
      if (k === 0) { var y = ri(7, 12), d = ri(2, 6); return { q: names[0] + L(' is ', ' ') + d + L(' years older than ', ' വയസ്സ് മൂത്തതാണ് ') + names[1] + '. ' + names[1] + L(' is ', ' ന് ') + y + L('. How old is ', ' വയസ്സ്. എത്ര വയസ്സ്: ') + names[0] + '?', opts: numOpts(y + d), ans: String(y + d), expl: y + ' + ' + d + ' = ' + (y + d) }; }
      if (k === 1) { var n = ri(2, 5), c = ri(3, 9) * n, m = ri(2, 9); var ans = c / n * m; return { q: n + L(' pencils cost ₹', ' പെൻസിലിന് ₹') + c + L('. How much do ', '. ') + m + L(' pencils cost?', ' എണ്ണത്തിന് എത്ര?'), opts: numOpts(ans).map(function (v) { return '₹' + v; }), ans: '₹' + ans, expl: '₹' + c + ' ÷ ' + n + ' × ' + m + ' = ₹' + ans }; }
      return { q: names[0] + L(' is taller than ', ' ന് ') + names[1] + '. ' + names[1] + L(' is taller than ', ' ന് ') + names[2] + L('. Who is the shortest?', ' – ഏറ്റവും ഉയരം കുറവ് ആർക്ക്?'), opts: shuffle(names.slice(0, 3)), ans: names[2], expl: names[0] + ' > ' + names[1] + ' > ' + names[2] };
    },
    mem: function () { var pool = shuffle(['🍎', '🚲', '🌙', '🎈', '🐢', '📚', '⚽', '🌻', '🎧', '🍩', '🦋', '🚀']), show = pool.slice(0, 6), missing = pool[ri(6, 11)]; return { q: L('Which one was NOT shown?', 'കാണിക്കാത്തത് ഏത്?'), opts: shuffle(show.slice(0, 3).concat(missing)), ans: missing, mem: show, expl: L('Shown: ', 'കാണിച്ചത്: ') + show.join(' ') }; }
  };
  var B = null;
  function brainPage() {
    var p = P();
    if (B && B.i < B.qs.length) return brainQ();
    if (B && B.i >= B.qs.length) return brainEnd();
    var hist = p.brain.slice(-8), mx = Math.max.apply(null, [150].concat(hist.map(function (h) { return h.score; })));
    return NP().backBtn() + '<div class="card" style="margin-top:12px;text-align:center"><div style="font-size:46px">🧠</div><h2>Brain Gym</h2><p class="muted">' + L('10 quick puzzles: patterns, numbers, logic, memory. Be quick and careful!', '10 പസിലുകൾ: പാറ്റേൺ, കണക്ക്, ലോജിക്, ഓർമ്മ.') + '</p><button class="btn" onclick="NumaBuddy.brainStart()">▶ ' + L('Start Brain Score test', 'Brain Score test തുടങ്ങാം') + '</button></div>' +
      (hist.length ? '<div class="card"><h3>📈 ' + L('My Brain Score', 'എന്റെ Brain Score') + '</h3><div style="display:flex;align-items:flex-end;gap:6px;height:120px">' + hist.map(function (h) { return '<div style="flex:1;text-align:center"><div class="small"><b>' + h.score + '</b></div><div style="height:' + Math.round(h.score / mx * 90) + 'px;background:var(--accent2);border-radius:8px 8px 0 0"></div><div class="small muted">' + esc(h.date.slice(5)) + '</div></div>'; }).join('') + '</div><p class="small muted">' + L('Brain Score is a game score that shows your own progress – it is not an IQ test.', 'Brain Score നിന്റെ പുരോഗതി കാണിക്കുന്ന ഗെയിം സ്കോർ ആണ് – IQ test അല്ല.') + '</p></div>' : '') +
      '<div class="card"><h3>' + L('Practice one type', 'ഒരു തരം മാത്രം') + '</h3><div class="pills">' + [['seq', '🔢', 'Number patterns', 'സംഖ്യാ ശ്രേണി'], ['odd', '🧩', 'Odd one out', 'ചേരാത്തത്'], ['math', '⚡', 'Quick maths', 'വേഗ കണക്ക്'], ['letters', '🔤', 'Letter patterns', 'അക്ഷര ശ്രേണി'], ['logic', '🕵️', 'Logic', 'ലോജിക്'], ['mem', '👀', 'Memory', 'ഓർമ്മ']].map(function (g) { return '<button class="pill2" onclick="NumaBuddy.brainStart(\'' + g[0] + '\')">' + g[1] + ' ' + L(g[2], g[3]) + '</button>'; }).join('') + '</div></div>';
  }
  function brainStart(type) {
    var kinds = type ? [type] : ['seq', 'odd', 'math', 'letters', 'logic', 'mem', 'seq', 'math', 'logic', 'odd'];
    var qs = []; for (var i = 0; i < 10; i++) qs.push(GEN[kinds[i % kinds.length]]());
    B = { qs: qs, i: 0, score: 0, picked: -1, t0: Date.now(), test: !type, memPhase: true }; A().go('p:brain');
  }
  function brainQ() {
    var q = B.qs[B.i], done = B.picked >= 0;
    if (q.mem && B.memPhase) { setTimeout(function () { if (B && B.qs[B.i] === q) { B.memPhase = false; A().render(); } }, 4000); return '<div class="card" style="margin-top:12px;text-align:center"><span class="tag">🧠 ' + (B.i + 1) + '/10</span><h2>' + L('Remember these! 👀', 'ഇവ ഓർക്കൂ! 👀') + '</h2><div style="font-size:40px;letter-spacing:6px">' + q.mem.join(' ') + '</div></div>'; }
    return '<div class="card" style="margin-top:12px"><span class="tag">🧠 ' + (B.i + 1) + '/10</span><h2 style="margin-top:10px">' + esc(q.q) + '</h2>' +
      q.opts.map(function (o) { var cls = done ? (o === q.ans ? 'correct' : o === B.pickedV ? 'wrong' : '') : ''; return '<button class="quizopt ' + cls + '" style="' + (q.mem ? 'font-size:28px;text-align:center' : '') + '" ' + (done ? 'disabled' : '') + ' onclick="NumaBuddy.brainPick(this.dataset.v)" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') +
      (done ? '<div class="small muted">' + esc(q.expl) + '</div><button class="btn" style="width:100%;margin-top:10px" onclick="NumaBuddy.brainNext()">' + L('Next →', 'അടുത്തത് →') + '</button>' : '') + '</div>';
  }
  function brainEnd() {
    var p = P();
    if (!B.done) {
      B.done = true; B.sec = Math.round((Date.now() - B.t0) / 1000);
      B.final = B.score * 10 + Math.max(0, 50 - Math.floor(B.sec / 6));
      if (B.test) { p.brain.push({ date: NP().today(), score: B.final, correct: B.score, sec: B.sec }); if (p.brain.length > 60) p.brain.shift(); }
      A().addStars(B.score); A().save(); NP().checkBadges(); if (B.score >= 9) NP().confetti();
    }
    var prev = p.brain.length > 1 && B.test ? p.brain[p.brain.length - 2].score : null;
    return '<div class="card" style="margin-top:12px;text-align:center"><div style="font-size:48px">🧠</div><h2>' + (B.test ? 'Brain Score: ' + B.final : B.score + ' / 10') + '</h2><p>' + B.score + '/10 ' + L('correct', 'ശരി') + ' · ' + B.sec + 's</p>' +
      (prev !== null ? '<p>' + (B.final > prev ? L('🚀 Better than last time (' + prev + ')!', '🚀 കഴിഞ്ഞ തവണത്തേക്കാൾ മെച്ചം (' + prev + ')!') : L('Last time: ' + prev + '. Practice makes your brain stronger 💪', 'കഴിഞ്ഞ തവണ: ' + prev + '. പരിശീലനം തുടരൂ 💪')) + '</p>' : '') +
      '<div class="btnrow" style="justify-content:center"><button class="btn" onclick="NumaBuddy.brainStart()">' + L('Again', 'വീണ്ടും') + '</button><button class="btn secondary" onclick="NumaBuddy.brainReset()">' + L('Brain Gym', 'Brain Gym') + '</button></div></div>';
  }

  /* ---------- public ---------- */
  window.NumaBuddy = {
    handles: function (k) { return ['topic', 'daily', 'scen', 'brain', 'buddy'].indexOf(k) >= 0; },
    page: function (k, arg) { if (!items.length) reindex(); if (k === 'buddy') return buddyPage(); if (k === 'topic') return topicPage(arg); if (k === 'daily') return dailyPage(); if (k === 'scen') return scenPage(); if (k === 'brain') return brainPage(); return ''; },
    after: function () { }, reindex: reindex, topicName: topicName, search: search, tokens: tokens, count: function () { if (!items.length) reindex(); return items.length; },
    ask: function () { var e = document.getElementById('askIn'); if (!e || !e.value.trim()) return; var v = e.value; e.value = ''; reply(v); },
    voice: function () { NP().dictate('askIn', function (txt) { var e = document.getElementById('askIn'); if (e) e.value = ''; reply(txt); }); },
    reply: reply, show: function (id) { var it = items.find(function (x) { return x.id === id; }); if (!it) return; chat.push({ me: false, html: answerCard(it) }); A().render(); setTimeout(function () { var c = document.getElementById('chatEnd'); if (c) c.scrollIntoView({ block: 'end' }); }, 60); },
    say: function (id) { var it = items.find(function (x) { return x.id === id; }); if (!it) return; var tx = ml() && it.am ? it.qm + '. ' + it.am : it.q + '. ' + it.a; if (window.NumaAndroid && NumaAndroid.speak) NumaAndroid.speak(tx, ML.test(tx) ? 'ml-IN' : 'en-IN'); else if (window.speakText) speakText(tx); },
    saveNote: function (id) { var it = items.find(function (x) { return x.id === id; }); if (!it) return; var p = P(); p.notes.push({ id: 'n' + Date.now().toString(36), title: ml() && it.qm ? it.qm : it.q, body: (it.a + (it.am ? '\n' + it.am : '')), cat: 'study', color: 2, pin: false, items: [], updated: new Date().toISOString() }); A().save(); NP().toast('📌 ' + L('Saved to notes', 'നോട്ടിൽ സേവ് ചെയ്തു')); NP().checkBadges(); },
    more: function (id) { shown[id] = (shown[id] || 12) + 12; A().render(); },
    quiz: startQuiz, pick: function (i) { if (!Q || Q.picked >= 0) return; var q = Q.qs[Q.i]; Q.picked = i; var ok = i === q.ans; if (ok) Q.score++; var s = seen(); var e = s[q.id] = s[q.id] || { c: 0, w: 0, t: 0 }; if (ok) e.c++; else e.w++; e.t = Date.now(); NP().recordStat(q.t, ok); A().render(); },
    next: function () { Q.i++; Q.picked = -1; A().render(); window.scrollTo(0, 0); },
    scen: function (i) { scenPick = i; var s = (RAW.scen || [])[scenI]; if (s && s[2][i][2]) { var p = P(); p.scenarios = (p.scenarios || 0) + 1; A().addStars(3); NP().checkBadges(); } A().render(); },
    scenNext: function () { scenI = (scenI + 1 + Math.floor(Math.random() * 3)) % (RAW.scen || [1]).length; scenPick = -1; A().render(); },
    brainStart: brainStart, brainReset: function () { B = null; A().render(); },
    brainPick: function (v) { if (!B || B.picked >= 0) return; var q = B.qs[B.i]; B.picked = 1; B.pickedV = v; if (v === q.ans) B.score++; A().render(); },
    brainNext: function () { B.i++; B.picked = -1; B.pickedV = null; B.memPhase = true; A().render(); },
    _gen: GEN, _sim: sim, _translit: translit
  };
  STOP.forEach(function (w) { STOPSET[chillu(w)] = 1; });
  var STOPLAT = STOP.filter(function (w) { return !ML.test(w) && w.length >= 3; });
  var SYNLAT = [];
  SYN.forEach(function (g) { var c = 'syn:' + g[0]; g.forEach(function (w) { rawTokens(w).forEach(function (t) { synMap[t] = c; if (!ML.test(t)) { synMap[stemEn(t)] = c; synMap['~' + latinNorm(t)] = c; SYNLAT.push(latinNorm(t)); } }); }); });
})();
