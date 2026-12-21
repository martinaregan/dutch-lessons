'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const PASS = 8, QUIZ = 10;

/* ---------- Progress ----------
   Every value is stored with the time it changed (t), so two devices can be merged by keeping the newest.
   s:1-2 = week 1 session 2, p:1 = week 1 passed, i:hallo = how a phrase is going */
const KEY = 'dutchLessons';
const LG = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const LS = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
function clean(d) {
  const o = {};
  if (d && typeof d === 'object') for (const [k, v] of Object.entries(d)) {
    if (/^(s:\d+-[123]|p:\d+|i:.{1,80}|set:\w+)$/.test(k) && v && typeof v === 'object' && Number.isFinite(v.t)) o[k] = v;
  }
  return o;
}
function merge(a, b) {
  const o = clean(a);
  for (const [k, v] of Object.entries(clean(b))) if (!o[k] || v.t > o[k].t) o[k] = v;
  return o;
}
let ST = {};
try { ST = clean(JSON.parse(LG(KEY) || '{}')); } catch (e) {}
const get = (k, d) => (ST[k] && ST[k].v !== undefined ? ST[k].v : d);
function put(k, v, extra) { ST[k] = Object.assign({ v, t: Date.now() }, extra); LS(KEY, JSON.stringify(ST)); LS(KEY + '-dirty', String(Date.now())); queueSync(); }

/* ---------- Dutch numbers and personal details ---------- */
const ONES = 'nul een twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien'.split(' ');
const TENS = ',,twintig,dertig,veertig,vijftig,zestig,zeventig,tachtig,negentig'.split(',');
function numNL(n) {
  if (n < 20) return ONES[n];
  const u = n % 10, t = TENS[n / 10 | 0];
  return u ? ONES[u] + (/e$/.test(ONES[u]) ? 'ën' : 'en') + t : t;
}
const myName = () => get('set:name', 'Martina');
const myAge = () => get('set:age', 20);
const fill = s => s.replace(/\{name\}/g, myName()).replace(/\{age\}/g, numNL(myAge())).replace(/\{ageEn\}/g, myAge());

/* ---------- Phrases ---------- */
const ITEMS = [];
for (const w of WEEKS) (w.items || []).forEach((r, i) => {
  const o = r[3] || {};
  ITEMS.push({ id: r[0].toLowerCase().replace(/[{}?!.,]/g, '').replace(/ /g, '-'), nlRaw: r[0], enRaw: r[1], tip: r[2], accRaw: o.acc || [], enOk: o.enOk || [], hear: !!o.hear, week: w.n, ses: i < w.split ? 1 : 2,
    get nl() { return fill(this.nlRaw); }, get en() { return fill(this.enRaw); }, get acc() { return this.accRaw.map(fill); } });
});
const week = n => WEEKS[n - 1];
const itemsOf = n => ITEMS.filter(i => i.week === n);
const pool = n => { const w = week(n); return w.review ? ITEMS.filter(i => i.week >= w.review[0] && i.week <= w.review[1]) : itemsOf(n); };

/* ---------- Checking what was heard ---------- */
function norm(s) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’`]/g, "'").replace(/\b'n\b|(^| )'n(?= |$)/g, ' een').replace(/(^| )m'n(?= |$)/g, ' mijn').replace(/€/g, ' ')
    .replace(/(\d)[.,:](?=\d)/g, '$1 ').replace(/\d+/g, d => (+d < 100 ? ' ' + numNL(+d).normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' ' : d))
    .replace(/[^a-z0-9* ]/g, ' ').split(/\s+/).filter(Boolean)
    .map(w => ({ jij: 'je', zij: 'ze' }[w] || w)).join(' ');
}
function normEn(s) { return s.toLowerCase().replace(/[’`]/g, "'").replace(/[.,!?]/g, m => (m === '.' ? '.' : ' ')).replace(/\s+/g, ' ').replace(/\.( |$)/g, '$1').trim(); }
function sim(a, b) {
  const m = a.length, n = b.length; if (!m || !n) return 0;
  let p = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; }
  return 1 - p[n] / Math.max(m, n);
}
const flat = s => s.replace(/ /g, '');
let KNOWN = null; // every phrase in the course, so "mijn vriendin" never passes for "mijn vriend"
function judge(alts, answers) {
  if (!KNOWN) KNOWN = new Set(ITEMS.map(i => flat(norm(i.nl))));
  const want = answers.map(a => norm(fill(a)));
  const exact = new Set(want.map(flat));
  let best = 0;
  for (const alt of alts) {
    const h = norm(alt); if (!h) continue;
    for (const w of want) {
      if (w.includes('*')) {
        if (new RegExp('(^| )' + w.replace(/ ?\* ?/g, m => (m[0] === ' ' ? ' ' : '') + '.+' + (m.length > 1 && m.endsWith(' ') ? ' ' : '')) + '$').test(h)) return { ok: true, heard: alt };
        continue;
      }
      const a = flat(h), b = flat(w);
      if (a === b) return { ok: true, heard: alt };
      const extra = h.split(' ').length - w.split(' ').length;
      const at = (' ' + h + ' ').indexOf(' ' + w + ' ');
      if (at >= 0 && extra <= 2 && !/\b(niet|geen)\b/.test(h.replace(w, '')) && !KNOWN.has(a)) return { ok: true, heard: alt };
      const s = sim(a, b);
      if (s >= .86 && b.length >= 9 && !(KNOWN.has(a) && !exact.has(a))) return { ok: true, heard: alt };
      best = Math.max(best, s);
    }
  }
  return { ok: false, near: best >= .65, heard: alts[0] || '' };
}
function judgeEn(alts, item) {
  const want = [normEn(item.en), ...item.enOk.map(normEn)];
  for (const alt of alts) {
    const h = normEn(alt); if (!h) continue;
    for (const w of want) if ((' ' + h + ' ').includes(' ' + w + ' ') || sim(h, w) >= .8) return { ok: true, heard: alt };
  }
  return { ok: false, heard: alts[0] || '' };
}

/* ---------- Speaking ---------- */
const synth = window.speechSynthesis;
let voices = [], liveUtter = null;
const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
if (synth) { loadVoices(); if (synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices); }
function voiceFor(lang) {
  if (!voices.length) loadVoices();
  const l = v => v.lang.replace('_', '-').toLowerCase();
  const good = v => (/premium|enhanced|natural|google/i.test(v.name + v.voiceURI) ? 1 : 0);
  // Netherlands Dutch first. Flemish only if there is nothing else.
  const order = lang === 'nl' ? ['nl-nl', 'nl'] : ['en-ie', 'en-gb', 'en'];
  for (const o of order) { const m = voices.filter(v => l(v).startsWith(o)).sort((a, b) => good(b) - good(a)); if (m.length) return m[0]; }
  return null;
}
const RATE = () => get('set:rate', 90) / 100;
function speak(text, lang, slow) {
  return new Promise(res => {
    if (!synth || !text) return res();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text), v = voiceFor(lang);
    if (v) u.voice = v;
    u.lang = v ? v.lang.replace('_', '-') : lang === 'nl' ? 'nl-NL' : 'en-GB';
    u.rate = lang === 'nl' ? RATE() * (slow ? .6 : 1) : 1;
    liveUtter = u; // keep a reference, or Safari can drop it before it finishes
    let done = false;
    const fin = () => { if (done) return; done = true; clearTimeout(dog); res(); };
    u.onend = u.onerror = fin;
    const dog = setTimeout(() => { synth.cancel(); fin(); }, 3500 + text.length * 170 / u.rate); // in case the phone never says it finished
    synth.speak(u);
  });
}

/* ---------- Listening ---------- */
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
let micOff = Rec ? '' : 'This browser can\'t listen. On your iPhone, open the app in Safari.';
let rec = null;
function listen(lang, onPart) {
  return new Promise(res => {
    if (synth) synth.cancel();
    const r = rec = new Rec();
    r.lang = lang === 'nl' ? 'nl-NL' : 'en-GB'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
    let alts = [], err = '', done = false, quiet;
    const fin = () => { if (done) return; done = true; clearTimeout(cap); clearTimeout(quiet); if (rec === r) rec = null; res({ alts, err }); };
    const stop = () => { try { r.stop(); } catch (e) {} setTimeout(fin, 1500); };
    const cap = setTimeout(stop, 9000);
    r.onresult = e => {
      const all = [...e.results];
      if (all.length === 1) alts = [...all[0]].map(a => a.transcript.trim()).filter(Boolean);
      else alts = [all.map(x => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim()];
      if (onPart && alts[0]) onPart(alts[0]);
      clearTimeout(quiet);
      quiet = setTimeout(stop, all[all.length - 1].isFinal ? 150 : 1800); // Safari doesn't always say when it's finished
    };
    r.onerror = e => { err = e.error; };
    r.onend = fin;
    try { r.start(); } catch (e) { err = 'start'; fin(); }
  });
}
const micError = e => ({
  'not-allowed': 'The mic is blocked. Allow the microphone for this site, and check Dictation is on in your iPhone\'s Keyboard settings.',
  'service-not-allowed': 'Speech recognition isn\'t allowed here. Open the app in Safari instead of from the Home Screen, and check Dictation is on in Keyboard settings.',
  'audio-capture': 'No microphone found.',
  'network': 'Listening needs an internet connection.',
  'language-not-supported': 'This phone can\'t recognise Dutch in this browser.'
}[e]);

/* ---------- Session engine ---------- */
const QUIT = { quit: true };
let click = null, busy = false, paused = false;
const hands = () => get('set:hands', false) && !micOff && !paused;
function press(a) {
  if (a === 'mic' && rec) { try { rec.stop(); } catch (e) {} return; }
  if (click) { const c = click; click = null; c(a); }
}
const waitAct = async () => { const a = await new Promise(r => { click = r; }); if (a === 'quit') throw QUIT; return a; };
// Wait for something, but let a button press cut in
async function either(p) {
  const r = await Promise.race([p.then(v => ({ v })), new Promise(res => { click = res; }).then(act => ({ act }))]);
  if (r.act) { if (synth) synth.cancel(); if (rec) { const x = rec; rec = null; try { x.abort(); } catch (e) {} } if (r.act === 'quit') throw QUIT; }
  click = null;
  return r;
}
async function sayAll(list) {
  for (const [t, lang, slow] of list) {
    status(lang === 'nl' ? (slow ? 'Slowly...' : 'Listen...') : '');
    let r = await either(speak(t, lang, slow)); if (r.act) return r.act;
    r = await either(sleep(350)); if (r.act) return r.act;
  }
  status('');
  return null;
}
const status = t => { $('status').textContent = t; };
const MIC = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const EAR = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.500 8.500a5 5 0 0 1 0 7"/></svg>';
function buttons(main, side) {
  $('mainbtn').innerHTML = main ? `<button data-a="${main[0]}" class="${main[2] || ''}">${main[0] === 'mic' ? MIC : ''}${esc(main[1])}</button>` : '';
  $('side').innerHTML = side.map(([a, t]) => `<button data-a="${a}">${esc(t)}</button>`).join('');
}
function card(o) {
  $('kick').textContent = o.kick || ''; $('big').textContent = o.big || ''; $('sub').textContent = o.sub || ''; $('tip').textContent = o.tip || '';
  $('opts').innerHTML = (o.opts || []).map((t, i) => `<button data-a="c${i}">${esc(t)}</button>`).join('');
  feedback('');
  $('stage').scrollTop = 0;
}
function feedback(html, cls) { $('fb').innerHTML = html; $('fb').className = 'fb ' + (cls || ''); }

/* One turn: play the prompt, wait for her answer, show the result.
   T.prompt = what to say, T.test(alts) = check, T.nl = the right answer, T.hidden = answer isn't on screen yet */
async function turn(T) {
  card(T.card);
  const side = T.hidden ? [['play', 'Hear again'], ['show', 'Show me']] : [['play', 'Hear again'], ['slow', 'Slowly'], ['skip', 'Skip']];
  const idle = () => micOff ? buttons(['said', T.hidden ? 'I said it. Check me' : 'I said it'], side) : buttons(['mic', T.lang === 'en' ? 'Say it in English' : 'Tap and speak'], side);
  idle();
  let act = await sayAll(T.prompt), tries = 0, empty = 0, right = null;
  if (micOff && !act) feedback(esc(micOff));
  while (right === null) {
    if (!act) { if (hands()) act = 'mic'; else { idle(); act = await waitAct(); } }
    const a = act; act = null;
    if (a === 'play') act = await sayAll(T.again || T.prompt);
    else if (a === 'slow') act = await sayAll([[T.nl, 'nl', true]]);
    else if (a === 'show') right = false;
    else if (a === 'skip') return 'skip';
    else if (a[0] === 'c') right = T.pick(+a.slice(1));
    else if (a === 'said') { // no mic: she checks herself
      if (!T.hidden) return 'ok';
      reveal(T); feedback('<b>Is that what you said?</b>'); buttons(['yes', 'Yes, I got it'], [['no', 'Not quite'], ['play', 'Hear it']]);
      let b = await sayAll([[T.nl, 'nl']]);
      for (;;) { b = b || await waitAct(); if (b === 'play') b = await sayAll([[T.nl, 'nl']]); else break; }
      return b === 'yes' ? 'ok' : 'no';
    }
    else if (a === 'mic') {
      buttons(['mic', 'Listening. Tap when done', 'live'], side); status(''); feedback('');
      const r = await either(listen(T.lang || 'nl', t => status(t)));
      status('');
      if (r.act) { act = r.act; idle(); continue; }
      const { alts, err } = r.v;
      if (!alts.length) {
        const m = micError(err);
        if (m) { if (err !== 'network') micOff = m; else paused = true; feedback(esc(m), 'no'); idle(); act = await waitAct(); continue; }
        if (++empty >= 2 && hands()) { paused = true; feedback('<b>I can\'t hear you.</b>Tap the button when you\'re ready.', 'no'); }
        else feedback('I didn\'t catch anything. Try again.', 'no');
        idle(); if (hands()) act = await sayAll([['I didn\'t catch that. Try again.', 'en']]);
        continue;
      }
      empty = 0; paused = false;
      const j = T.test(alts);
      if (j.ok) { right = true; feedback(`<b>Got it.</b>I heard: ${esc(j.heard)}`, 'ok'); break; }
      tries++;
      feedback(`<b>${j.near ? 'Nearly.' : 'Not quite.'}</b>I heard: ${esc(j.heard)}`, 'no');
      if (tries >= (T.tries || 2)) { right = false; break; }
      idle();
      act = await sayAll(T.hidden ? [[j.near ? 'Nearly. Try once more.' : 'Not quite. Try once more.', 'en']] : [[T.nl, 'nl', true], [T.nl, 'nl']]);
    }
  }
  reveal(T);
  if (!right && !$('fb').textContent) feedback('<b>Here it is.</b>', 'no');
  else if (right && !$('fb').textContent) feedback('<b>Got it.</b>', 'ok');
  buttons(['next', 'Next'], [['play', 'Hear it'], ['slow', 'Slowly'], ...(!right && tries ? [['miss', 'It misheard me']] : [])]);
  act = await sayAll([[T.nl, 'nl'], ...(right ? [] : [[T.nl, 'nl', true]])]);
  for (;;) {
    if (!act && hands()) { const r = await either(sleep(right ? 500 : 1500)); act = r.act || 'next'; }
    const a = act || await waitAct(); act = null;
    if (a === 'play') act = await sayAll([[T.nl, 'nl']]);
    else if (a === 'slow') act = await sayAll([[T.nl, 'nl', true]]);
    else if (a === 'miss') { right = true; break; }
    else break;
  }
  return right ? 'ok' : 'no';
}
function reveal(T) { if (!T.hidden) return; $('big').textContent = T.nl; $('sub').textContent = T.en; $('opts').innerHTML = ''; if (T.after) $('tip').textContent = T.after; }

async function info(o, speech) {
  card(o); buttons(['next', o.btn || 'Start'], []);
  let act = speech ? await sayAll([[speech, 'en']]) : null;
  if (!act && hands()) { const r = await either(sleep(700)); act = r.act || 'next'; }
  if (!act) await waitAct();
}

const learn = it => () => turn({ card: { kick: 'New. Listen, then say it back', big: it.nl, sub: it.en, tip: it.tip }, nl: it.nl, en: it.en, tries: 3,
  prompt: [[it.nl, 'nl', true], [it.nl, 'nl'], [it.en, 'en']], again: [[it.nl, 'nl']], test: a => judge(a, [it.nl, ...it.acc]) });
const recall = (it, kick) => () => turn({ hidden: true, card: { kick: kick || 'How do you say this in Dutch?', sub: it.en }, nl: it.nl, en: it.en, after: it.tip,
  prompt: [[`How do you say: ${it.en}?`, 'en']], test: a => judge(a, [it.nl, ...it.acc]) });
const hear = (it, kick) => () => {
  const right = it.en, others = shuffle(ITEMS.filter(x => x.id !== it.id && x.en !== right && Math.abs(x.week - it.week) < 5)).slice(0, 2).map(x => x.en);
  const opts = shuffle([right, ...others]);
  return turn({ hidden: true, lang: 'en', card: { kick: kick || 'What does this mean?', opts }, nl: it.nl, en: it.en, prompt: [[it.nl, 'nl']],
    test: a => judgeEn(a, it), pick: i => opts[i] === right });
};
const roleTurn = (R, t, n) => () => turn({ hidden: true, card: { kick: `${R.who} says`, big: t.a, sub: t.en, tip: t.go }, nl: fill(t.ex), en: 'One good answer', tries: 3,
  prompt: [[t.a, 'nl'], [t.go, 'en']], again: [[t.a, 'nl']], test: a => judge(a, [t.ex, ...(t.ok || [])]) });

const record = (it, ok) => { const o = ST['i:' + it.id] || {}; put('i:' + it.id, ok ? 1 : 0, { r: (o.r || 0) + (ok ? 1 : 0), w: (o.w || 0) + (ok ? 0 : 1) }); };
const weak = it => { const o = ST['i:' + it.id]; return o ? (o.v ? 0 : 3) + (o.w || 0) / ((o.r || 0) + (o.w || 0) + 1) + Math.random() : 1 + Math.random(); };
const weakest = (list, n) => list.slice().sort((a, b) => weak(b) - weak(a)).slice(0, n);

function quizItems(n) {
  const mine = pool(n), older = ITEMS.filter(i => i.week < (week(n).review ? week(n).review[0] : n));
  const k = older.length ? Math.min(mine.length, 8) : Math.min(mine.length, QUIZ);
  const out = [...weakest(mine, k), ...weakest(older, QUIZ - k)];
  for (let i = 0; out.length < QUIZ; i++) out.push(mine[i % mine.length]);
  return shuffle(out);
}
function plan(n, s) {
  const w = week(n), P = [];
  const add = (it, f, score) => P.push({ it, f, score });
  if (s < 3 && w.review) {
    const all = w.reviewAll ? ITEMS : pool(n), half = weakest(all, 16).filter((_, i) => i % 2 === s - 1);
    P.push({ f: () => info({ kick: `Week ${n}, session ${s}`, big: '', sub: w.topic, tip: w.note }, `Week ${n}. ${w.note}`) });
    half.forEach((it, i) => add(it, it.hear || i % 3 === 2 ? hear(it) : recall(it)));
  } else if (s < 3) {
    const mine = itemsOf(n).filter(i => i.ses === s);
    P.push({ f: () => info({ kick: `Week ${n}, session ${s}`, sub: w.topic, tip: `${mine.length} new things today. ${w.note}` }, `Week ${n}, session ${s}. ${mine.length} new things today.`) });
    const back = s === 2 ? itemsOf(n).filter(i => i.ses === 1) : [];
    if (s === 2) weakest(back, 3).forEach(it => add(it, it.hear ? hear(it, 'From last time') : recall(it, 'From last time')));
    mine.forEach(it => add(it, learn(it)));
    shuffle(mine).forEach(it => add(it, it.hear ? hear(it) : recall(it)));
    shuffle([...mine, ...back]).slice(0, 4).forEach(it => add(it, it.hear ? recall(it) : hear(it)));
  } else {
    P.push({ f: () => info({ kick: `Week ${n}, session 3`, sub: 'Ten quick questions', tip: `Get ${PASS} right and you move on. You get two goes at each one. Then a short role play.` }, `Ten quick questions. Get ${PASS} right and you move on.`) });
    quizItems(n).forEach(it => add(it, it.hear ? hear(it) : recall(it), true));
    P.push({ result: true });
    P.push({ f: () => info({ kick: 'Role play', sub: w.role.title, tip: `You're talking to: ${w.role.who}. Any sensible answer you know should work.`, btn: 'Begin' }, `Role play. ${w.role.title}.`) });
    w.role.turns.forEach((t, i) => P.push({ f: roleTurn(w.role, t, i) }));
  }
  return P;
}

let wake = null;
const holdScreen = async () => { try { wake = await navigator.wakeLock.request('screen'); } catch (e) {} };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (busy) holdScreen(); } });

async function run(n, s) {
  if (busy) return;
  busy = true; paused = false; KNOWN = null;
  $('home').hidden = true; $('lesson').hidden = false; window.scrollTo(0, 0);
  holdScreen();
  const P = plan(n, s); let score = 0, passed = false; const missed = [];
  try {
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      $('prog').style.width = (i / P.length * 100) + '%'; $('step').textContent = `${i + 1}/${P.length}`;
      if (p.result) {
        passed = score >= PASS;
        if (passed) { put('s:' + n + '-3', 1); put('p:' + n, score); } // saved now, so stopping during the role play loses nothing
        await results(n, score, passed, missed);
        if (!passed) break;
        continue;
      }
      const r = await p.f();
      if (p.it && r !== 'skip') record(p.it, r === 'ok');
      if (p.score) { if (r === 'ok') score++; else if (!missed.includes(p.it)) missed.push(p.it); }
    }
    if (s < 3) put(`s:${n}-${s}`, 1);
    else if (!passed) [1, 2].forEach(x => put(`s:${n}-${x}`, 0));
    $('prog').style.width = '100%';
    if (s < 3 || passed) await info({ kick: 'Done', sub: s < 3 ? `Session ${s} finished.` : n < 24 ? `Week ${n} finished. The lights are on.` : 'That\'s all 24 weeks. Goed gedaan!', tip: s < 3 ? 'Use one of these on somebody today if you can.' : n < 24 ? `Next up: ${week(n + 1).topic}.` : 'Go and find someone to talk to.', btn: 'Back home' }, s < 3 ? 'Done. That\'s the session finished.' : 'Done. That\'s the week finished.');
  } catch (e) { if (e !== QUIT) { console.error(e); window.lastError = e; } }
  click = null; busy = false;
  if (synth) synth.cancel(); if (rec) { try { rec.abort(); } catch (e) {} rec = null; }
  if (wake) { wake.release().catch(() => {}); wake = null; }
  $('lesson').hidden = true; $('home').hidden = false;
  render(); if (GH) pushSync();
}
async function results(n, score, passed, missed) {
  card({ kick: `${score} out of ${QUIZ}`, sub: passed ? 'You passed the week.' : 'Do this week once more.', tip: passed ? (missed.length ? 'These ones still need work:' : 'Not one wrong.') : `You need ${PASS}. Repeating a week is normal, that's the point of going slowly.` });
  if (missed.length) $('opts').innerHTML = missed.map((it, i) => `<button data-a="c${i}"><b lang="nl">${esc(it.nl)}</b><br>${esc(it.en)}</button>`).join('');
  buttons(['next', passed ? 'On to the role play' : 'Back home'], []);
  let act = await sayAll([[`${score} out of ten. ${passed ? 'You passed.' : 'Do this week once more.'}`, 'en']]);
  for (;;) {
    if (!act && hands()) { const r = await either(sleep(1500)); act = r.act || 'next'; }
    act = act || await waitAct();
    if (act[0] === 'c') act = await sayAll([[missed[+act.slice(1)].nl, 'nl', true], [missed[+act.slice(1)].nl, 'nl']]);
    else return;
  }
}

/* ---------- Home ---------- */
function current() {
  const from = get('set:start', 1);
  for (let n = from; n <= 24; n++) if (!ST['p:' + n]) return n;
  return 24;
}
const sesDone = (n, s) => (s === 3 ? !!ST['p:' + n] : !!get(`s:${n}-${s}`, 0));
const nextSes = n => (!sesDone(n, 1) ? 1 : !sesDone(n, 2) ? 2 : 3);
const BRICK = ['#8e3b2f', '#5d3a34', '#a65b3a', '#6f4a45', '#3f4c55', '#b07a4c', '#7a2f33'];
function house(n, lit) {
  const h = 92 + (n * 37 % 5) * 9, y = 150 - h, c = BRICK[n * 3 % 7], g = n * 5 % 4;
  // Four real Amsterdam gable shapes: step, neck, bell, spout
  const roof = [
    `M2 ${y}h8v-8h7v-8h7v-7h4v7h7v8h7v8h8V150H2z`,
    `M2 ${y}h11v-20q13 -10 26 0v20h11V150H2z`,
    `M2 ${y}q13 -2 14 -20q10 -9 20 0q1 18 14 20V150H2z`,
    `M2 ${y}L20 ${y - 20}v-5h12v5L50 ${y}V150H2z`][g];
  let w = '', k = 0;
  const rows = 3, gap = (h - 44) / rows;
  for (let r = rows - 1; r >= 0; r--) for (let i = 0; i < 2; i++, k++) w += `<rect class="w ${k < lit ? 'lit' : ''}" x="${i ? 30 : 11}" y="${(y + 8 + r * gap).toFixed(1)}" width="11" height="${Math.min(17, gap - 6).toFixed(1)}" stroke="#f3ede0" stroke-width="1.500"/>`;
  return `<svg viewBox="0 0 52 150" aria-hidden="true"><path d="${roof}" fill="${c}" stroke="#f3ede0" stroke-opacity=".55" stroke-width="1.200"/>${w}<rect x="20" y="124" width="12" height="26" fill="#12222d" stroke="#f3ede0" stroke-width="1.200"/></svg>`;
}
function render() {
  const cur = current(), s = nextSes(cur), w = week(cur), done = WEEKS.filter(x => ST['p:' + x.n]).length;
  $('count').textContent = `${done} of 24 weeks`;
  $('houses').innerHTML = WEEKS.map(x => {
    const lit = ST['p:' + x.n] ? 6 : (sesDone(x.n, 1) ? 2 : 0) + (sesDone(x.n, 2) ? 2 : 0), svg = house(x.n, lit);
    return `<button class="house ${x.n === cur ? 'now' : ''}" data-week="${x.n}" aria-label="Week ${x.n}, ${esc(x.topic)}${ST['p:' + x.n] ? ', passed' : ''}">${svg}<div class="refl">${svg}</div><span class="lab">${x.n}</span></button>`;
  }).join('');
  requestAnimationFrame(() => { $('houses').scrollLeft = Math.max(0, (cur - 1) * 52 - $('houses').clientWidth / 2 + 46); });
  const names = ['Learn', 'Learn and use', 'Review'];
  $('next').innerHTML = `<p>Week ${cur}, ${STAGES.find(g => cur >= g.from && cur <= g.to).name.toLowerCase()}</p><h1>${esc(w.topic)}</h1><p>${esc(w.note)}</p>
    <button class="go" data-run="${cur}-${s}">Start session ${s}</button>
    <div class="dots">${names.map((t, i) => `<button data-run="${cur}-${i + 1}" class="${sesDone(cur, i + 1) ? 'done' : ''}" aria-label="Session ${i + 1}, ${t}${sesDone(cur, i + 1) ? ', done' : ''}">${i + 1}. ${t}</button>`).join('')}</div>`;
  $('hands').checked = get('set:hands', false);
  const open = new Set([...document.querySelectorAll('#stages details[open]')].map(d => d.id));
  $('stages').innerHTML = STAGES.map(g => `<details id="g${g.n}"><summary>${g.name} (${g.from} to ${g.to})</summary>${WEEKS.slice(g.from - 1, g.to).map(x => `<details id="wk${x.n}"><summary>${x.n}. ${esc(x.topic)}${ST['p:' + x.n] ? ' (passed)' : ''}</summary><div class="in"><p class="mute">${esc(x.note)}</p>
    ${itemsOf(x.n).map(it => `<button class="ph" data-say="${ITEMS.indexOf(it)}"><span><b lang="nl">${esc(it.nl)}</b><small>${esc(it.en)}</small></span>${EAR}</button>`).join('')}
    <div class="dots">${[1, 2, 3].map(i => `<button data-run="${x.n}-${i}" class="${sesDone(x.n, i) ? 'done' : ''}">Session ${i}</button>`).join('')}</div>
    ${x.n !== cur ? `<p style="margin:14px 0 0"><button class="btn" data-start="${x.n}">Make this my current week</button></p>` : ''}</div></details>`).join('')}</details>`).join('');
  open.forEach(id => { if ($(id)) $(id).open = true; });
}
function renderSettings() {
  $('mic').innerHTML = `<p>Do this before your first lesson. Play the voice, then tap the mic and say "goedemorgen".</p><div class="dots"><button id="voiceGo">1. Play the voice</button><button id="micGo">2. Test the mic</button></div><p id="micOut" role="status" style="margin-top:12px"></p>`;
  const out = t => { $('micOut').textContent = t; };
  $('voiceGo').onclick = () => { const v = voiceFor('nl'); out(v ? `Voice: ${v.name} (${v.lang}).` : 'No Dutch voice found on this device, so it may sound wrong.'); speak('Goedemorgen', 'nl'); };
  $('micGo').onclick = async () => { // Safari only opens the mic straight from a tap, so nothing waits before listen()
    if (!Rec) return out(micOff);
    if (busy) return; busy = true;
    out('Listening. Say goedemorgen.');
    const r = await listen('nl', t => out('Hearing: ' + t));
    if (r.alts.length) { micOff = ''; out(`I heard "${r.alts[0]}". ${judge(r.alts, ['goedemorgen']).ok ? 'All working.' : 'The mic works, it just heard something else.'}`); }
    else out(micError(r.err) || `I didn't hear anything${r.err ? ' (' + r.err + ')' : ''}. Try once more.`);
    busy = false;
  };
  $('about').innerHTML = `<p class="mute">Used in phrases like "ik heet ..." so you practise your own answers.</p><label class="field">Name<input id="fName" maxlength="30" autocomplete="off" value="${esc(myName())}"></label><label class="field">Age<input id="fAge" type="number" inputmode="numeric" min="1" max="99" value="${ST['set:age'] ? myAge() : ''}"></label>`;
  $('fName').onchange = e => { const v = e.target.value.trim(); if (v) { put('set:name', v); render(); } };
  $('fAge').onchange = e => { const v = Math.round(+e.target.value); if (v > 0 && v < 100) { put('set:age', v); render(); } };
  $('speed').innerHTML = `<label>Normal Dutch speed<input type="range" id="fRate" min="60" max="110" step="5" value="${get('set:rate', 90)}"></label><button class="btn" id="tryRate">Hear it</button>`;
  $('fRate').onchange = e => put('set:rate', +e.target.value);
  $('tryRate').onclick = () => speak('Ik spreek een beetje Nederlands', 'nl');
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.a) press(b.dataset.a);
  else if (b.id === 'quit') press('quit');
  else if (b.dataset.run) { speak(' ', 'en'); const [n, s] = b.dataset.run.split('-'); run(+n, +s); }
  else if (b.dataset.say) speak(ITEMS[+b.dataset.say].nl, 'nl');
  else if (b.dataset.start) { put('set:start', +b.dataset.start); const n = +b.dataset.start; if (ST['p:' + n]) { delete ST['p:' + n]; put('s:' + n + '-3', 0); } render(); window.scrollTo(0, 0); }
  else if (b.dataset.week) { const n = +b.dataset.week, g = STAGES.find(x => n >= x.from && n <= x.to); $('g' + g.n).open = true; const d = $('wk' + n); d.open = true; d.scrollIntoView({ block: 'start' }); }
});
$('hands').onchange = e => put('set:hands', e.target.checked);

/* ---------- GitHub: dutch-lessons.json in the private life-hub-data repo, same access key as the Life hub ---------- */
const FILE = 'dutch-lessons.json';
let GH = null, syncT = null, chain = Promise.resolve();
try { GH = JSON.parse(LG('lh-gh') || 'null'); } catch (e) {}
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
const b64e = s => { let r = ''; for (const x of new TextEncoder().encode(s)) r += String.fromCharCode(x); return btoa(r); };
const ghH = () => ({ Authorization: 'Bearer ' + GH.token, Accept: 'application/vnd.github+json' });
const ghUrl = () => `https://api.github.com/repos/${GH.repo}/contents/${FILE}`;
async function ghGet() {
  const r = await fetch(ghUrl() + '?t=' + Date.now(), { headers: ghH(), cache: 'no-store' });
  if (r.status === 404) return null; if (!r.ok) throw r.status;
  const j = await r.json(); return { sha: j.sha, data: JSON.parse(b64d(j.content)) };
}
async function ghPut(data, sha) {
  const r = await fetch(ghUrl(), { method: 'PUT', headers: ghH(), body: JSON.stringify(Object.assign({ message: 'Dutch progress', content: b64e(JSON.stringify(data, null, 1)) }, sha && { sha })) });
  if (!r.ok) throw r.status;
}
const syncStatus = t => { $('syncMsg').textContent = t; };
const syncErr = e => (e === 401 || e === 403 || e === 404 ? 'That access key isn\'t working. Your progress is still saved on this device.' : navigator.onLine === false ? 'You\'re offline. Saved on this device for now.' : 'Couldn\'t reach GitHub. Saved on this device for now.');
function queueSync() { if (!GH) return; clearTimeout(syncT); syncT = setTimeout(pushSync, 15000); }
function pushSync() {
  if (!GH) return chain; clearTimeout(syncT);
  chain = chain.then(async () => {
    for (let i = 0; i < 3; i++) try {
      const stamp = LG(KEY + '-dirty'), cur = await ghGet();
      ST = merge(cur ? cur.data.progress : {}, ST); LS(KEY, JSON.stringify(ST));
      await ghPut({ v: 1, updated: new Date().toISOString(), progress: ST }, cur && cur.sha);
      if (LG(KEY + '-dirty') === stamp) LS(KEY + '-dirty');
      return syncStatus('Saved to GitHub.');
    } catch (e) { if (e === 409 || e === 422) continue; return syncStatus(syncErr(e)); }
    syncStatus('Couldn\'t save to GitHub. It will try again later.');
  });
  return chain;
}
async function pullSync() {
  if (!GH) return syncStatus('Not connected. Saved on this device only.');
  try {
    const cur = await ghGet();
    if (cur) { ST = merge(ST, cur.data.progress); LS(KEY, JSON.stringify(ST)); if (!busy) { render(); renderSettings(); } }
    if (LG(KEY + '-dirty')) await pushSync(); else syncStatus('Up to date with GitHub.');
  } catch (e) { syncStatus(syncErr(e)); }
}
function renderGH() {
  if (GH) { $('gh').innerHTML = `<p>Connected to <b>${esc(GH.repo)}</b>. Progress is saved there as ${FILE}.</p>`; return; }
  $('gh').innerHTML = `<p>Paste the same access key you use for your Life hub. Progress goes in your private repo as ${FILE}.</p><form id="ghForm"><label class="field">Access key<input id="ghTok" type="password" autocomplete="off"></label><label class="field">Repo<input id="ghRepo" value="martinaregan/life-hub-data"></label><button class="btn">Connect</button></form>`;
  $('ghForm').onsubmit = async e => {
    e.preventDefault();
    const token = $('ghTok').value.trim(), repo = $('ghRepo').value.trim();
    if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return syncStatus('Fill in both boxes.');
    GH = { token, repo }; syncStatus('Checking...');
    try { // check the repo itself, because a missing file and a bad key both come back as 404
      const r = await fetch('https://api.github.com/repos/' + repo, { headers: ghH(), cache: 'no-store' }); if (!r.ok) throw r.status;
      LS('lh-gh', JSON.stringify(GH)); renderGH(); LS(KEY + '-dirty', '1'); pullSync();
    } catch (err) { GH = null; syncStatus(err > 400 && err < 405 ? 'That key or repo didn\'t work. Check it and try again.' : 'Couldn\'t reach GitHub. Try again when you\'re online.'); }
  };
}
window.addEventListener('online', () => { if (LG(KEY + '-dirty')) pushSync(); });
render(); renderSettings(); renderGH(); pullSync();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
