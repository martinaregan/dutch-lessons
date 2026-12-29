'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const PASS = 8, QUIZ = 10;

/* ---------- Progress ----------
   Every value is stored with the time it changed (t), so two devices can be merged by keeping the newest.
   s:1-2 = week 1 session 2, p:1 = week 1 passed, sc:1 = last score, q:1-3 = phrases in the ChatGPT prompt that was copied at the end of week 1,
   q:1-l2 = the same for lesson 2, c:1-2 = lesson 2 done out loud with ChatGPT,
   i:hallo = how a phrase is going, h:hallo = marked difficult by hand, g:kat = sign learnt, f:day = last flashcard day.
   l:, t: and x: are explained in play.js */
const KEY = 'dutchLessons';
const LG = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const LS = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
function clean(d) {
  const o = {};
  if (d && typeof d === 'object') for (const [k, v] of Object.entries(d)) {
    if (/^(s:\d+-[123]|p:\d+|sc:\d+|q:\d+-(?:[123]|l\d)|c:\d+-\d|l:\d+-[\dp]|t:\d+|x:\d{4}-\d\d-\d\d|[ihg]:.{1,80}|f:day|set:\w+)$/.test(k) && v && typeof v === 'object' && Number.isFinite(v.t)) o[k] = v;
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
const SAY1 = 'nuhl ayn tvay dree feer feyf zehss ZAY-fuh ahkht NAY-khuh teen ehlf tvaalf DEHR-teen FAYR-teen FEYF-teen ZEHSS-teen ZAY-fuhn-teen AHKH-teen NAY-khuhn-teen'.split(' ');
const SAY10 = ',,TVIN-tuhkh,DEHR-tuhkh,FAYR-tuhkh,FEYF-tuhkh,ZEHSS-tuhkh,ZAY-fuhn-tuhkh,TAHKH-tuhkh,NAY-khuhn-tuhkh'.split(',');
const numSay = n => (n < 20 ? SAY1[n] : (n % 10 ? SAY1[n % 10] + '-uhn-' : '') + SAY10[n / 10 | 0]);
const myName = () => get('set:name', 'Martina');
const myAge = () => get('set:age', 20);
const fill = s => s.replace(/\{name\}/g, myName()).replace(/\{age\}/g, numNL(myAge())).replace(/\{ageEn\}/g, myAge()).replace(/\{ageSay\}/g, numSay(myAge()));

/* ---------- Phrases ---------- */
const ITEMS = [];
for (const w of WEEKS) (w.items || []).forEach((r, i) => {
  const o = r[3] || {};
  ITEMS.push({ id: r[0].toLowerCase().replace(/[{}?!.,]/g, '').replace(/ /g, '-'), nlRaw: r[0], enRaw: r[1], tip: r[2], accRaw: o.acc || [], enOk: o.enOk || [], hear: !!o.hear, week: w.n, ses: i < w.split ? 1 : 2,
    get nl() { return fill(this.nlRaw); }, get en() { return fill(this.enRaw); }, get say() { return fill(SAY[this.nlRaw] || ''); }, get acc() { return this.accRaw.map(fill); } });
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
// Recordings, looked up without worrying about capitals or full stops
const clipKey = t => t.toLowerCase().replace(/[.!?]+$/, '').trim();
const CLIPS = {};
for (const [t, f] of Object.entries(AUDIO)) if (!CLIPS[clipKey(t)]) CLIPS[clipKey(t)] = f + '.mp3';
const clipFor = t => { const f = CLIPS[clipKey(t)]; return f && (get('set:voice', 'f') === 'm' ? 'audio/' : 'voice/') + f; }; // voice = female, audio = male
const player = new Audio(), ready = {}; // one player for everything, because iPhones only let a player start by itself once a tap has used it
player.preload = 'auto';
let endClip = null;
const session = t => { try { navigator.audioSession.type = t; } catch (e) {} }; // stops the mic leaving the sound quiet
async function preload(list) { for (const t of list) { const c = clipFor(t); if (c && !ready[c]) try { const r = await fetch(c); if (r.ok) ready[c] = URL.createObjectURL(await r.blob()); } catch (e) { return; } } }
function hush() { if (synth) synth.cancel(); player.pause(); if (endClip) { const f = endClip; endClip = null; f(); } }
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
function unlock() { player.src = SILENCE; const p = player.play(); if (p) p.catch(() => {}); if (synth) synth.speak(new SpeechSynthesisUtterance(' ')); }
function speak(text, lang, slow) {
  const c = lang === 'nl' && clipFor(text);
  if (!c) return phoneVoice(text, lang, slow);
  hush();
  return new Promise(res => {
    let done = false, dog;
    const fin = () => { if (done) return; done = true; clearTimeout(dog); if (endClip === fin) endClip = null; player.onended = player.onerror = null; res(); };
    const bad = () => { if (done) return; done = true; clearTimeout(dog); if (endClip === fin) endClip = null; phoneVoice(text, lang, slow).then(res); };
    endClip = fin; player.onended = fin; player.onerror = bad;
    player.src = ready[c] || c;
    player.defaultPlaybackRate = player.playbackRate = Math.min(1.3, RATE() / .9) * (slow ? .7 : 1);
    dog = setTimeout(fin, 12000);
    const p = player.play(); if (p) p.catch(e => { if (e.name !== 'AbortError') bad(); });
  });
}
function phoneVoice(text, lang, slow) {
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
const fromHome = navigator.standalone === true;
let micOff = fromHome ? 'Say it out loud, then check yourself.' : Rec ? '' : 'This browser can\'t listen, so say it out loud and check yourself.';
session('playback');
let rec = null;
function listen(lang, onPart) {
  return new Promise(res => {
    hush(); session('play-and-record');
    const r = rec = new Rec();
    r.lang = lang === 'nl' ? 'nl-NL' : 'en-GB'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
    let alts = [], err = '', done = false, quiet;
    const fin = () => { if (done) return; done = true; clearTimeout(cap); clearTimeout(quiet); if (rec === r) rec = null; try { r.abort(); } catch (e) {} session('playback'); res({ alts, err }); };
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
  if (r.act) { hush(); if (rec) { const x = rec; rec = null; try { x.abort(); } catch (e) {} } if (r.act === 'quit') throw QUIT; }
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

const learn = it => () => turn({ card: { kick: 'New. Listen, then say it back', big: it.nl, sub: it.en, tip: `Say: ${it.say}. ${it.tip}` }, nl: it.nl, en: it.en, tries: 3,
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

// c counts right answers in a row. A phrase stops being difficult after two.
const record = (it, ok) => { const o = ST['i:' + it.id] || {}; put('i:' + it.id, ok ? 1 : 0, { r: (o.r || 0) + (ok ? 1 : 0), w: (o.w || 0) + (ok ? 0 : 1), c: ok ? (o.c || 0) + 1 : 0 }); if (ok && ST['i:' + it.id].c >= 2 && get('h:' + it.id)) put('h:' + it.id, 0); };
const isHard = it => { const o = ST['i:' + it.id]; return !!get('h:' + it.id) || !!(o && o.w && (o.c || 0) < 2); };
const hardOnes = () => ITEMS.filter(isHard).sort((x, y) => ((ST['i:' + y.id] || {}).w || 0) - ((ST['i:' + x.id] || {}).w || 0));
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
  openLesson();
  const P = plan(n, s); let score = 0, passed = false; const missed = [];
  try {
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      $('prog').style.width = (i / P.length * 100) + '%'; $('step').textContent = `${i + 1}/${P.length}`;
      if (p.result) {
        passed = score >= PASS; put('sc:' + n, score);
        if (passed) { put('s:' + n + '-3', 1); put('p:' + n, score); if (get('t:' + n) === undefined) put('t:' + n, 0); } // saved now, so stopping during the role play loses nothing
        await results(n, score, passed, missed);
        if (!passed) break;
        continue;
      }
      const r = await p.f();
      if (p.it && r !== 'skip') record(p.it, r === 'ok');
      if (p.score) { if (r === 'ok') score++; else if (!missed.includes(p.it)) missed.push(p.it); }
    }
    if (s < 3) put(`s:${n}-${s}`, 1);
    if (s < 3 || passed) addXP(XP.lesson);
    $('prog').style.width = '100%';
    if (s < 3 || passed) await info({ kick: 'Done', sub: s < 3 ? `Session ${s} finished.` : n < 24 ? `Week ${n} finished. The lights are on.` : 'That\'s all 24 weeks. Goed gedaan!', tip: s < 3 ? 'Use one of these on somebody today if you can.' : n < 24 ? `Next up: ${week(n + 1).topic}.` : 'Go and find someone to talk to.', btn: 'Back home' }, s < 3 ? 'Done. That\'s the session finished.' : 'Done. That\'s the week finished.');
  } catch (e) { if (e !== QUIT) { console.error(e); window.lastError = e; } }
  closeLesson();
}
function openLesson() { $('home').hidden = true; $('lesson').hidden = false; window.scrollTo(0, 0); holdScreen(); }
function closeLesson() {
  click = null; busy = false;
  hush(); if (rec) { try { rec.abort(); } catch (e) {} rec = null; }
  if (wake) { wake.release().catch(() => {}); wake = null; }
  $('lesson').hidden = true; $('home').hidden = false;
  sel = null; note = null; render(); if (GH) pushSync();
}
async function results(n, score, passed, missed) {
  card({ kick: `${score} out of ${QUIZ}`, sub: passed ? 'You passed the week.' : 'Not this time.', tip: passed ? (missed.length ? 'These ones still need work:' : 'Not one wrong.') : `You need ${PASS}. Do a practice round, then try again.` });
  if (missed.length) $('opts').innerHTML = missed.map((it, i) => `<button data-a="c${i}"><b lang="nl">${esc(it.nl)}</b><br>${esc(it.en)}</button>`).join('');
  buttons(['next', passed ? 'On to the role play' : 'Back home'], []);
  let act = await sayAll([[`${score} out of ten. ${passed ? 'You passed.' : 'Try again after some practice.'}`, 'en']]);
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
  for (let n = from; n <= 24; n++) if (!passed(n)) return n;
  return 24;
}
const sesDone = (n, s) => (s === 3 ? passed(n) : !!get(`s:${n}-${s}`, 0));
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
/* ---------- Speaking with ChatGPT: every lesson, and the stop at the end of the week ---------- */
const DAY = 864e5, byId = id => ITEMS.find(i => i.id === id);
let sel = null; // a stop she picked to do with ChatGPT, when it isn't the one that comes up by itself
let draft = null;
const isLesson = s => s.kind === 'lesson' || s.kind === 'review', canTalk = s => isLesson(s) || s.kind === 'talk';
const qKey = s => (s.kind === 'talk' ? `q:${s.w}-3` : `q:${s.w}-l${s.k}`);
const asked = s => { const st = ST[qKey(s)]; return st && Date.now() - st.t < DAY && Array.isArray(st.v) && st.v.length && st.v.every(q => q && byId(q.id)) ? st : null; };
// Opened in ChatGPT and nobody has said how it went. Kept in the progress, because iPhones often reload the app on the way back
function talkOut() {
  let best = null, t = 0;
  for (const k of Object.keys(ST)) { const m = k.match(/^q:(\d+)-(3|l\d)$/), x = m && stopsOf(+m[1]).find(y => canTalk(y) && qKey(y) === k), st = x && asked(x); if (st && st.t > t) { best = x; t = st.t; } }
  return best;
}
// The lesson she just finished in the app, if she hasn't said it out loud yet
function unsaid() { const n = nextStop(), x = n && n.i > 0 ? stopsOf(n.w)[n.i - 1] : null; return x && isLesson(x) && get(x.id) && !get(`c:${x.w}-${x.k}`) ? x : null; }
const talkStop = () => { if (sel) return sel; const n = nextStop(); return talkOut() || (n && n.kind === 'talk' ? n : unsaid()); };
// Which phrases go in the prompt. Kept for a day once copied, so the recap is matched to the right ones
function talkItems(s) {
  const st = asked(s); if (st) return st.v;
  const hard = hardOnes(), sig = [s.id, ...hard.map(i => i.id), myName(), myAge()].join();
  if (draft && draft.sig === sig) return draft.v;
  const W = week(s.w), has = new Set(), add = (list, as) => list.filter(i => !has.has(i.id)).map(i => { has.add(i.id); return { id: i.id, as }; });
  let v;
  if (s.kind === 'talk') { const mine = W.reviewAll ? ITEMS : pool(s.w); v = [...add(hard.slice(0, 5), 'know'), ...add(mine.length > 14 ? weakest(mine, 14) : mine, 'know')]; }
  else if (s.kind === 'review') {
    const other = stopsOf(s.w).filter(x => x.kind === 'review' && x !== s).flatMap(x => (asked(x) || { v: [] }).v.map(q => q.id));
    v = add(weakest((W.reviewAll ? ITEMS : pool(s.w)).filter(i => !other.includes(i.id)), 10), 'back');
  } else {
    const earlier = stopsOf(s.w).filter(x => x.kind === 'lesson' && x.k < s.k).flatMap(x => x.items), later = itemsOf(s.w).filter(i => !earlier.includes(i));
    v = [...add(s.items, 'new'), ...add(hard.filter(i => !later.includes(i)).slice(0, 5), 'hard'), ...add(earlier, 'back')];
  }
  draft = { sig, v }; return v;
}
// The ?q= part matters: ChatGPT's app only takes over links that carry a question. Plain chatgpt.com opens the website
const askUrl = t => 'https://chatgpt.com/?q=' + encodeURIComponent(t);
const line = it => `${it.nl} = ${it.en} (say: ${it.say})`;
const TALKRULES = `RULES
- Speak Netherlands Dutch, the way people do in Amsterdam. Never Flemish.
- Speak slowly the whole way through. Say each Dutch phrase very slowly first, then at a normal easy pace.
- I'm a complete beginner. Talk to me in English and only use the Dutch written below.
- Don't add words, phrases or grammar, even if I seem to be doing well.
- Do one thing at a time, then stop and wait for me to answer.
- If I get something wrong, tell me the right version, let me try once more, then move on.
- Be honest about my pronunciation. If you couldn't make out what I said, ask me to say it again.
- In the pronunciation notes, kh is the ch in loch, ey is between "may" and "my", uy is "ow" with the lips pushed forward, eu is "ay" with rounded lips, ew is "ee" with rounded lips, aa is a long "ah" and capitals are stressed. Use real Dutch sounds, don't read the notes out.`;
const recapAsk = (w, k) => `RECAP
When we've finished, tell me to end voice and type "recap". When I type it, reply with only this, as plain text, in exactly this format:

DUTCH RECAP
Week: ${w}
${k ? `Lesson: ${k}\n` : ''}Done: yes
Wrong: phrase; phrase
END

- Done is "no" if we stopped before the end.
- Wrong lists every phrase I struggled with, using the Dutch exactly as written above, separated by semicolons. If there were none, write "Wrong: none".
- Be strict and truthful.`;
const READY = 'Reply to this message with only: "Ready. Tap the voice button." Then start as soon as I speak.';
const numbered = a => a.map((it, i) => `${i + 1}. ${line(it)}`).join('\n');
function buildPrompt(s) { return s.kind === 'talk' ? weekPrompt(s.w) : lessonPrompt(s); }
function lessonPrompt(s) {
  const W = week(s.w), L = talkItems(s), pick = as => L.filter(q => q.as === as).map(q => byId(q.id)), fresh = pick('new'), hard = pick('hard'), back = pick('back'), rev = s.kind === 'review';
  const steps = rev ? ['Go through the list. For each one, ask me how to say it in Dutch, then have me say it again after you.', 'Then mix them up and ask me what they mean, or how to say them.']
    : [...(hard.length ? ['Start with my difficult words. Ask me each one, then practise it with me.'] : []), 'Teach the new ones one by one. Say it, give me the English, and have me repeat it twice.', 'Then mix up the new ones and test me on each, both ways.', ...(back.length ? ['Then ask me easy questions I can answer with today\'s phrases and the ones from earlier this week.'] : [])];
  return [`You are my Dutch teacher. This is a short voice lesson: week ${s.w}, lesson ${s.k}, "${W.topic}".${get(s.id) ? ' I\'ve just done it by tapping answers in an app, so now I need to say it all out loud.' : ''}`,
    TALKRULES,
    ...(fresh.length ? [`NEW TODAY\n${numbered(fresh)}`] : []),
    rev ? `REVIEW, NOTHING NEW TODAY\n${numbered(back)}` : `MY DIFFICULT WORDS\n${hard.length ? numbered(hard) : 'None yet.'}`,
    ...(!rev && back.length ? [`FROM EARLIER THIS WEEK, FOR PRACTICE ONLY\n${numbered(back)}`] : []),
    `HOW TO RUN IT\n${steps.concat('Finish after about 10 minutes.').map((t, i) => `${i + 1}. ${t}`).join('\n')}`,
    recapAsk(s.w, s.k), READY].join('\n\n');
}
function weekPrompt(w) {
  const W = week(w), R = W.role, L = talkItems(stopsOf(w).find(x => x.kind === 'talk')).map(q => byId(q.id)), hard = L.filter(isHard);
  return [`You are my Dutch teacher. This is a short speaking session at the end of week ${w}, "${W.topic}". I've already learnt the phrases below in an app, so this is for saying them out loud and using them.`,
    TALKRULES,
    `PHRASES I KNOW\n${numbered(L)}`,
    ...(hard.length ? [`THE ONES I FIND HARD\n${hard.map(i => i.nl).join('; ')}`] : []),
    `ROLE PLAY
Scene: ${R.title}. You play: ${R.who}. Say your line in slow Dutch, then wait for my answer. If I'm stuck, tell me in English what to say.
${R.turns.map((t, i) => `${i + 1}. You say: ${fill(t.a)} (${fill(t.en)}) I should: ${t.go} Good answer: ${fill(t.ex)}`).join('\n')}`,
    `HOW TO RUN IT
1. Warm up: pick six of the phrases${hard.length ? ', hard ones first' : ''}. Ask me how to say each one in Dutch and work on how I pronounce it.
2. Do the role play once and help me through it.
3. Do the same role play again without helping, unless I'm properly stuck.
4. Finish with a short chat using only the phrases above. Stop after about 10 minutes in total.`,
    recapAsk(w), READY].join('\n\n');
}
// Has to finish inside the tap, because ChatGPT opens straight after
function copyText(t) {
  const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
  a.remove();
  if (!ok && navigator.clipboard) { navigator.clipboard.writeText(t).catch(() => {}); ok = true; }
  return ok;
}

/* ---------- Reading the recap ---------- */
function findItem(t) {
  const h = flat(norm(t.replace(/\(.*?\)/g, '').split(' = ')[0])); if (!h) return null;
  let best = null, top = 0;
  for (const it of ITEMS) for (const a of [it.nl]) { const m = sim(h, flat(norm(a))); if (m > top) { top = m; best = it; } }
  return top >= .8 ? best : null;
}
function readRecap(text) {
  const t = text.replace(/[*_`#>]/g, '').replace(/\r/g, ''), f = n => { const m = t.match(new RegExp('^[ \\t-]*' + n + '[ \\t]*:[ \\t]*(.*)$', 'im')); return m && m[1].trim(); };
  const w = parseInt(f('Week'), 10);
  if (!(w >= 1 && w <= 24)) return { error: 'I can\'t find a week in that. Paste the whole recap, starting at "DUTCH RECAP".' };
  // Wrong can be on one line or a list underneath
  const m = t.match(/^[ \t-]*Wrong[ \t]*:([\s\S]*?)(?=^[ \t]*END\b|^[ \t-]*(?:Week|Lesson|Session|Done|Score)[ \t]*:|(?![\s\S]))/im);
  if (!m) return { error: 'The "Wrong" line is missing. Ask ChatGPT for the recap again.' };
  const wrong = [], lost = [];
  if (!/^\s*[-•]?\s*(none|geen|nothing|n\/a|-)?\s*\.?\s*$/i.test(m[1])) for (const part of m[1].split(/[;|\n]/).map(x => x.replace(/^[\s\-•\d.)]+/, '').trim()).filter(Boolean)) {
    const it = findItem(part), bits = it ? [part] : part.split(',').map(x => x.trim()).filter(Boolean);
    for (const b of bits) { const x = findItem(b); if (x) { if (!wrong.includes(x)) wrong.push(x); } else lost.push(b); }
  }
  // If ChatGPT leaves out the lesson number, it's the lesson that was sent, unless the end of the week was sent too
  const S = stopsOf(w), l = parseInt(f('Lesson'), 10), end = S.find(x => x.kind === 'talk'), out = talkOut();
  const stop = S.find(x => isLesson(x) && x.k === l) || (sel && sel.w === w ? sel : out && out.w === w && !asked(end) ? out : end);
  return { w, stop, done: !/^n/i.test(f('Done') || 'yes'), wrong, lost };
}
const talkName = s => (s.kind === 'talk' ? `Week ${s.w} speaking` : `Week ${s.w}, lesson ${s.k} with ChatGPT`);
function describe(r) {
  const o = [`<b>${talkName(r.stop)}${r.done ? ' done' : ''}</b>`];
  if (!r.done) o.push('You stopped early, so it isn\'t ticked off. The hard ones still get saved.');
  o.push(r.wrong.length ? 'These will come back in your lessons: ' + r.wrong.map(i => esc(i.nl)).join('; ') : 'Nothing to bring back.');
  if (r.lost.length) o.push('Not in your lessons, so skipped: ' + r.lost.map(esc).join('; '));
  return o.map(x => `<p>${x}</p>`).join('');
}
function talkDone(s) {
  if (s.kind === 'talk') { put(s.id, 1); return addXP(XP.talk); }
  const learnt = !get(s.id); put(`c:${s.w}-${s.k}`, 1);
  if (learnt) lessonDone(s); // ChatGPT taught it, so it counts as the lesson
  return addXP(XP.lesson);
}
function saveRecap(text) {
  const r = readRecap(text); if (r.error) return r.error;
  const k = qKey(r.stop), sent = (get(k, []) || []).filter(q => q && byId(q.id));
  if (!sent.length && LG(KEY + '-last') === text.trim()) return 'You\'ve already saved this one.';
  // New phrases ChatGPT taught and didn't list as wrong count as met
  if (r.done && isLesson(r.stop) && !get(r.stop.id)) sent.filter(q => q.as !== 'back').map(q => byId(q.id)).forEach(i => { if (!r.wrong.includes(i)) record(i, true); });
  r.wrong.forEach(i => record(i, false));
  if (r.done) talkDone(r.stop);
  put(k, []); LS(KEY + '-last', text.trim()); sel = null; draft = null; backOpen = false;
  return null;
}

/* ---------- Flashcards ---------- */
const today = () => ymd(new Date());
function deck() {
  let met = ITEMS.filter(i => ST['i:' + i.id] || get('h:' + i.id) || get(`s:${i.week}-${i.ses}`) || passed(i.week));
  if (!met.length) met = itemsOf(current()).filter(i => i.ses === 1);
  const hard = hardOnes().slice(0, 5), rest = shuffle(met.filter(i => !hard.includes(i))).sort((x, y) => ((ST['i:' + x.id] || {}).t || 0) - ((ST['i:' + y.id] || {}).t || 0));
  const signs = shuffle(SIGNS.flat().filter(g => get('g:' + g[0]))).slice(0, 2);
  return [...shuffle([...hard, ...rest.slice(0, 10 - hard.length)]).map(it => ({ it, nlFirst: Math.random() < .5 })), ...signs.map(g => ({ g }))];
}
async function flash(c, again) {
  const kick = again ? 'One more go' : '';
  if (c.g) {
    card({ kick: 'Sign this, and say the Dutch out loud', big: c.g[0], sub: c.g[1], tip: `Say: ${c.g[2]}` });
    buttons(['flip', 'Show me the sign'], []); await waitAct();
    $('opts').innerHTML = `<video class="mini${duo(c.g[0]) ? ' duo' : ''}" src="${signSrc(c.g[0])}" autoplay loop muted playsinline></video>`;
    buttons(['yes', 'Got it'], [['no', 'Not yet']]);
    const a = await waitAct(); if (a === 'no') put('g:' + c.g[0], 0);
    return true;
  }
  const { it, nlFirst } = c;
  card(nlFirst ? { kick: kick || 'What does this mean?', big: it.nl } : { kick: kick || 'Say it in Dutch', sub: it.en });
  buttons(['flip', 'Show answer'], nlFirst ? [['play', 'Hear it']] : []);
  let a; while ((a = await waitAct()) === 'play') await either(speak(it.nl, 'nl'));
  card({ kick: nlFirst ? 'What does this mean?' : 'Say it in Dutch', big: it.nl, sub: it.en, tip: `Say: ${it.say}` });
  buttons(['yes', 'Got it'], [['no', 'Not yet'], ['play', 'Hear it'], ['slow', 'Slowly']]);
  a = await sayAll([[it.nl, 'nl']]);
  for (;;) { a = a || await waitAct(); if (a === 'play' || a === 'slow') a = await sayAll([[it.nl, 'nl', a === 'slow']]); else return a === 'yes'; }
}
async function cards() {
  if (busy) return; busy = true; openLesson();
  const D = deck(), redo = []; let got = 0;
  try {
    for (let i = 0; i < D.length; i++) {
      $('prog').style.width = (i / D.length * 100) + '%'; $('step').textContent = `${i + 1}/${D.length}`;
      const ok = await flash(D[i]); if (D[i].it) { record(D[i].it, ok); if (ok) got++; else redo.push(D[i]); }
    }
    for (const c of redo) await flash(c, true);
    put('f:day', today()); addXP(XP.cards); $('prog').style.width = '100%';
    const n = D.filter(c => c.it).length;
    card({ kick: 'Done for today', sub: `${got} out of ${n} first time.`, tip: redo.length ? 'The ones you missed are in your difficult words.' : 'Nothing to bring back.' });
    buttons(['next', 'Back home'], []); await waitAct();
  } catch (e) { if (e !== QUIT) { console.error(e); window.lastError = e; } }
  closeLesson();
}

/* ---------- Pages ---------- */
const TABS = ['today', 'words', 'signs', 'settings'];
function tab(t, keep) {
  TABS.forEach(x => { $('p-' + x).hidden = x !== t; const b = document.querySelector(`[data-tab="${x}"]`); if (x === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (!keep) window.scrollTo(0, 0);
  if (t === 'words') toChip('chips');
  const f = $('film'); if (t === 'signs') { const p = f.play(); if (p) p.catch(() => {}); } else f.pause();
}
const STAR = '<svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/></svg>';
const row = it => `<div class="ph"><button class="say" data-say="${ITEMS.indexOf(it)}" aria-label="Hear ${esc(it.nl)}, ${esc(it.en)}">${EAR}<span><b lang="nl">${esc(it.nl)}</b><small>${esc(it.en)}</small><small class="pr">${esc(it.say)}</small></span></button><button class="star" data-star="${ITEMS.indexOf(it)}" aria-pressed="${isHard(it)}" aria-label="${isHard(it) ? 'Take off' : 'Add to'} difficult words: ${esc(it.nl)}">${STAR}</button></div>`;
const slug = t => t.replace(/ /g, '-'), signSrc = t => 'signs/' + slug(t) + '.mp4';
// Most films hold the front view on the left and the side view on the right. These only exist from the front
const FRONT_ONLY = ['ja', 'nee', 'zus'], duo = t => !FRONT_ONLY.includes(t);
const chip = (attr, text, on, extra) => `<button class="chip ${extra || ''}" ${attr} aria-pressed="${!!on}">${esc(text)}</button>`;
let wordView = null, signSet = null, signAt = 0, backOpen = false, note = null;
function catSays(s, aloud) {
  const xp = xpOn(new Date()), n = streak();
  if (xp >= goal()) return ['albert', 'happy', oneOf(['Goal done. I also have a goal. It\'s dinner.', 'That\'s today sorted. Sit down so I can sit on you.', 'Done for today. More if you like. I\'ll be asleep.'])];
  if (aloud) return ['milly', 'happy', 'Out loud this time. You\'ll be grand.'];
  if (s && s.kind === 'test') return ['albert', 'judge', 'I\'ll be watching this one.'];
  if (!everPlayed()) return ['milly', 'happy', 'Hoi! It\'s a few taps and a few minutes. Off we go.'];
  if (!n) return ['albert', 'judge', 'Oh. You\'re back.'];
  if (!xp) return ['milly', 'sit', `${n} ${n === 1 ? 'day' : 'days'} so far. One lesson keeps it going.`];
  return ['milly', 'happy', 'Nearly at today\'s goal. One more?'];
}
const FLAME = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6 .5 1.500 1.200 2 2 2.500C10.500 7.500 11 5 12 2z" fill="currentColor"/></svg>';
let says = null; // so the cat doesn't change its mind every time the page redraws
function render() {
  const cur = current(), nx = nextStop(), tk = talkStop(), xp = xpOn(new Date()), days = streak(), key = [xp, days, !!tk, (tk || nx || {}).id].join();
  if (!says || says.key !== key) says = { key, v: catSays(tk || nx, !!tk) };
  $('stats').innerHTML = `<span class="${xp ? 'hot' : ''}" aria-label="${days} day streak">${FLAME}<b>${days}</b></span><span class="xpbar" aria-label="${xp} of ${goal()} XP today"><i style="width:${Math.min(100, xp / goal() * 100)}%"></i><em>${xp} / ${goal()} XP today</em></span>`;
  $('scene').innerHTML = `<div class="skyline">${[0, 1, 2, 3, 4, 5, 6].map(i => { const n = Math.min(24, Math.max(1, cur - 1)) + i; return n <= 24 ? house(n, passed(n) ? 6 : n === cur ? 3 : 0) : ''; }).join('')}</div><div class="quay"></div><div class="duo2">${cat('albert', says.v[0] === 'albert' ? says.v[1] : 'sit')}${cat('milly', says.v[0] === 'milly' ? says.v[1] : 'sit')}</div><p class="says ${says.v[0]}">${esc(says.v[2])}</p>`;
  $('promptText').value = buildPrompt(tk || (nx && canTalk(nx) ? nx : stopsOf(cur).find(x => x.kind === 'talk')));
  const flash = note ? `<div class="fb ${note.bad ? 'no' : 'ok'}" role="status">${note.html}</div>` : '';
  const chat = (x, cls, text) => `<a class="${cls}" id="go" data-talk="${x.w}:${x.i}" href="${esc(askUrl(buildPrompt(x)))}" target="_blank" rel="noopener">${text}</a>`, low = x => esc(x.name.toLowerCase());
  if (tk) {
    const end = tk.kind === 'talk';
    $('next').innerHTML = flash + `<p>Week ${tk.w}, ${end ? 'speaking' : low(tk)} with ChatGPT</p>` + (backOpen || asked(tk) ? `<h1>How did it go?</h1>
      <p>In ChatGPT, end voice and type "recap". Copy what it sends back, then tap this. Anything you found hard comes back in your lessons.</p>
      <button class="go" id="recapPaste">Paste my recap</button>
      <div id="byHand" hidden><textarea id="recap" rows="5" aria-label="Paste the recap here" placeholder="Hold here and tap Paste"></textarea><div class="fb" id="recapOut" role="status"></div><button class="go" id="recapSave" hidden>Save it</button></div>
      <button class="btn wide" id="talkedIt">I did it, but I have no recap</button>
      ${chat(tk, 'btn wide', 'Open ChatGPT again')}
      <a class="link pad" href="${esc(askUrl(buildPrompt(tk)).replace('https', 'chatgpt'))}">It opened the website, not my app</a>
      <button class="link" id="notYet">I haven't started it yet</button>` : `<h1>${end ? esc(week(tk.w).role.title) : 'Now say it out loud'}</h1>
      <p>${end ? 'About 10 minutes out loud, using what you learnt this week.' : `The ${low(tk)} phrases again, but talking. About 10 minutes.`} Tap the button, send the message, then tap ChatGPT's voice button.</p>
      ${chat(tk, 'go', 'Talk to ChatGPT')}
      ${!sel && !end && nx ? `<button class="btn wide" id="startNext">Go on to ${low(nx)}</button>` : ''}
      <button class="link" id="didIt">I've already done this one</button>
      ${sel || !end ? '' : '<button class="link" id="skipTalk">Skip it for now</button>'}`)
      + (sel ? '<button class="link" id="backNext">Back to my next lesson</button>' : '');
  } else if (nx) {
    const W = week(nx.w), last = get('sc:' + nx.w);
    const what = { lesson: () => `${nx.items.length} new phrases, about ${nx.items.length + 1} minutes.`, review: () => 'Nothing new, just going back over things.', practice: () => `The whole week mixed up, then a role play: "${W.role.title}".`, test: () => `10 questions. Get ${PASS} right and the week is done.${last !== undefined ? ` Last time you got ${last}.` : ''}` }[nx.kind]();
    $('next').innerHTML = `${flash}<p>Week ${nx.w}: ${esc(W.topic)}</p><h1>${nx.name}</h1><p>${esc(what)}</p><button class="go" id="startNext">Start</button>${isLesson(nx) ? chat(nx, 'btn wide', 'Learn it with ChatGPT instead') : ''}`;
  } else $('next').innerHTML = `${flash}<h1>That's all 24 weeks</h1><p>Keep it warm with a practice round, or tap any stop below to do it again.</p><button class="go" data-mix="1">Practise</button>`;
  // The path: this week first, earlier ones folded away
  const from = nx ? nx.w : 1, before = WEEKS.filter(w => w.n < from), open = $('path').querySelector('details') && $('path').querySelector('details').open;
  $('path').innerHTML = (before.length ? `<details${open ? ' open' : ''}><summary>Earlier weeks (${before.length})</summary><div class="in">${before.map(weekHtml).join('')}</div></details>` : '') + WEEKS.filter(w => w.n >= from).map(weekHtml).join('') + '<p class="mute center">That\'s the whole canal.</p>';
  $('cardMsg').textContent = get('f:day') === today() ? 'Flashcards done today.' : '';
  // Words: one flat list, one tap to change week
  const hard = hardOnes(), v = wordView === null ? cur : wordView, x = v && week(v), k = v === 0 ? hard : pool(v);
  $('chips').innerHTML = chip('data-words="0"', `Difficult (${hard.length})`, v === 0) + WEEKS.filter(y => !y.review).map(y => chip(`data-words="${y.n}"`, `${y.n}. ${y.topic}`, y.n === v, passed(y.n) ? 'done' : '')).join('');
  $('list').innerHTML = (k.length ? k.map(row).join('') : '<p class="mute">Nothing here yet. Anything you get wrong lands here until you get it right twice in a row. Tap a star to add one yourself.</p>');
  $('weekDo').innerHTML = x && v !== cur ? `<button class="btn wide" data-start="${v}">Make week ${v} my current week</button>` : '';
  if (!$('p-words').hidden) preload(k.map(i => i.nl));
  // Signs
  const home = (cur - 1) % 4, set = signSet === null ? home : signSet, g = SIGNS[set][signAt], src = signSrc(g[0]);
  $('sets').innerHTML = SIGNS.map((_, i) => chip(`data-set="${i}"`, i === home ? `Set ${i + 1}, this week` : `Set ${i + 1}`, i === set)).join('');
  $('five').innerHTML = SIGNS[set].map((y, i) => chip(`data-at="${i}"`, y[0], i === signAt, get('g:' + y[0]) ? 'done' : '')).join('');
  if ($('film').getAttribute('data-src') !== src) { $('film').setAttribute('data-src', src); $('film').src = src; }
  const view = duo(g[0]) ? get('set:view', 'both') : 'one';
  $('filmBox').className = view; $('views').innerHTML = view === 'one' ? '<p class="mute">Front view only for this one.</p>' : ['both', 'front', 'side'].map(x => chip(`data-view="${x}"`, { both: 'Both', front: 'Front', side: 'Side' }[x], x === view)).join('');
  $('signWord').innerHTML = `<h1 lang="nl">${esc(g[0])}</h1><p>${esc(g[1])}</p><p class="mute">Say: ${esc(g[2])}</p>`;
  $('know').textContent = get('g:' + g[0]) ? 'Known. Tap to undo' : 'I know this one';
  $('hands').checked = get('set:hands', false);
  $('backup').innerHTML = `<p>Week ${cur}, ${esc(week(cur).topic)}. These count towards the week too.</p><div class="dots">${[1, 2, 3].map(i => `<button data-run="${cur}-${i}" class="${sesDone(cur, i) ? 'done' : ''}">Session ${i}</button>`).join('')}</div>`;
  search();
}
const toChip = id => requestAnimationFrame(() => { const c = $(id).querySelector('[aria-pressed=true]'); if (c) $(id).scrollLeft = c.offsetLeft - 60; });
// Play a whole list in one go
let run1 = 0;
async function playAll(list, btn) {
  if (btn.dataset.on) { run1++; hush(); return; }
  const me = ++run1, was = btn.textContent; btn.dataset.on = 1; btn.textContent = 'Stop';
  for (const it of list) for (const slow of [true, false]) {
    if (me !== run1) break;
    document.querySelectorAll('.ph').forEach(r => r.classList.toggle('on', r.querySelector('.say').dataset.say === String(ITEMS.indexOf(it))));
    await speak(it.nl, 'nl', slow); if (me === run1) await sleep(slow ? 500 : 1100);
  }
  document.querySelectorAll('.ph.on').forEach(r => r.classList.remove('on')); delete btn.dataset.on; btn.textContent = was;
}
function search() {
  const q = flat(norm($('find').value)), e = $('find').value.trim().toLowerCase(), hit = e ? ITEMS.filter(i => (q && flat(norm(i.nl)).includes(q)) || i.en.toLowerCase().includes(e)) : [];
  $('found').innerHTML = e ? (hit.map(row).join('') || '<p class="mute">Nothing matches.</p>') : '';
  $('browse').hidden = !!e;
}
function checkRecap() {
  const t = $('recap').value.trim(), r = t ? readRecap(t) : null;
  $('recapOut').innerHTML = !r ? '' : r.error ? `<p>${esc(r.error)}</p>` : describe(r);
  $('recapOut').className = 'fb ' + (!r ? '' : r.error ? 'no' : 'ok'); $('recapSave').hidden = !r || !!r.error;
}
function renderSettings() {
  if (fromHome) { $('micBox').hidden = true; $('hands').closest('label').hidden = true; } // no mic there, so nothing to test
  $('mic').innerHTML = `<p>Only needed for backup lessons. Play the voice, then tap the mic and say "goedemorgen".</p><div class="dots"><button id="voiceGo">1. Play the voice</button><button id="micGo">2. Test the mic</button></div><p id="micOut" role="status" style="margin-top:12px"></p>`;
  const out = t => { $('micOut').textContent = t; };
  $('voiceGo').onclick = () => { out('Playing.'); speak('Goedemorgen', 'nl'); };
  $('micGo').onclick = async () => { // Safari only opens the mic straight from a tap, so nothing waits before listen()
    if (!Rec) return out(micOff);
    if (busy) return; busy = true;
    out('Listening. Say goedemorgen.');
    const r = await listen('nl', t => out('Hearing: ' + t)); busy = false;
    if (r.alts.length) { micOff = ''; out(`I heard "${r.alts[0]}". ${judge(r.alts, ['goedemorgen']).ok ? 'All working.' : 'The mic works, it just heard something else.'}`); }
    else out(micError(r.err) || `I didn't hear anything${r.err ? ' (' + r.err + ')' : ''}. Try once more.`);
  };
  $('about').innerHTML = `<p class="mute">Used in phrases like "ik heet ..." so you practise your own answers.</p><label class="field">Name<input id="fName" maxlength="30" autocomplete="off" value="${esc(myName())}"></label><label class="field">Age<input id="fAge" type="number" inputmode="numeric" min="1" max="99" value="${ST['set:age'] ? myAge() : ''}"></label>`;
  $('fName').onchange = e => { const v = e.target.value.trim(); if (v) { put('set:name', v); render(); } };
  $('fAge').onchange = e => { const v = Math.round(+e.target.value); if (v > 0 && v < 100) { put('set:age', v); render(); } };
  $('speed').innerHTML = `<div class="chips">${chip('data-voice="f"', 'Female', get('set:voice', 'f') === 'f')}${chip('data-voice="m"', 'Male', get('set:voice', 'f') === 'm')}</div><label>Normal Dutch speed<input type="range" id="fRate" min="60" max="110" step="5" value="${get('set:rate', 90)}"></label><button class="btn" id="tryRate">Hear it</button>`;
  $('goalBox').innerHTML = `<p>How much counts as a day done?</p><div class="chips">${[[10, '1 lesson'], [20, '2 lessons'], [30, '3 lessons']].map(([v, t]) => chip(`data-goal="${v}"`, t, goal() === v)).join('')}</div><p class="mute">The streak only needs one lesson a day, whatever you pick.</p>`;
  $('fx').checked = get('set:sound', true);
  $('fRate').onchange = e => put('set:rate', +e.target.value);
  $('tryRate').onclick = () => speak('Ik spreek een beetje Nederlands', 'nl');
}
const finish = err => { note = err ? { bad: 1, html: `<p>${esc(err)}</p>` } : note; render(); window.scrollTo(0, 0); if (GH) pushSync(); };
function takeRecap(t) { // straight from the clipboard. Saves itself unless something looks off
  const r = readRecap(t);
  if (r.error || r.lost.length) { $('byHand').hidden = false; $('recap').value = t.length < 3000 ? t : ''; checkRecap(); if (!$('recap').value) $('recap').focus(); return; }
  const html = describe(r), err = saveRecap(t); note = { html }; finish(err);
}
document.addEventListener('click', e => {
  const go = e.target.closest('#go');
  if (go) {
    const [w, i] = go.dataset.talk.split(':'), x = stopsOf(+w)[+i], L = talkItems(x), t = buildPrompt(x);
    if (copyText(t)) { put(qKey(x), L); note = { html: '<p>If it isn\'t in ChatGPT already, just paste it. It\'s copied for you.</p>' }; setTimeout(() => { render(); if (GH) pushSync(); }, 400); }
    else { e.preventDefault(); $('promptText').value = t; tab('settings'); $('promptBox').open = true; $('promptText').select(); $('promptBox').scrollIntoView(); }
    return;
  }
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, set = signSet === null ? (current() - 1) % 4 : signSet;
  if (d.p) playTap(d.p);
  else if (d.a) press(d.a);
  else if (b.id === 'startNext') playStop(nextStop());
  else if (d.stop) { const [n, i] = d.stop.split(':'); tapStop(stopsOf(+n)[+i]); }
  else if (d.mix) playStop({ kind: 'mix', name: 'Practice', w: current() });
  else if (d.goal) { put('set:goal', +d.goal); renderSettings(); render(); }
  else if (b.id === 'quit') press('quit');
  else if (d.tab) { run1++; hush(); tab(d.tab); }
  else if (d.run) { unlock(); const [n, s] = d.run.split('-'); run(+n, +s); }
  else if (b.id === 'cardGo') { unlock(); cards(); }
  else if (d.say) { run1++; speak(ITEMS[+d.say].nl, 'nl'); }
  else if (b.id === 'allWords') playAll(wordView === 0 ? hardOnes() : pool(wordView || current()), b);
  else if (d.star) {
    const it = ITEMS[+d.star], o = ST['i:' + it.id];
    if (isHard(it)) { put('h:' + it.id, 0); if (o) put('i:' + it.id, 1, { r: o.r || 0, w: o.w || 0, c: 2 }); } else put('h:' + it.id, 1);
    render();
  }
  else if (d.voice) { put('set:voice', d.voice); renderSettings(); speak('Goedemorgen', 'nl'); render(); }
  else if (d.view) { put('set:view', d.view); render(); }
  else if (d.words) { run1++; hush(); wordView = +d.words; const x = $('chips').scrollLeft; render(); $('chips').scrollLeft = x; }
  else if (d.set) { signSet = +d.set; signAt = 0; render(); $('film').play().catch(() => {}); }
  else if (d.at) { signAt = +d.at; render(); $('film').play().catch(() => {}); }
  else if (b.id === 'signNext') { signAt = (signAt + 1) % 5; signSet = set; render(); $('film').play().catch(() => {}); }
  else if (b.id === 'signSay') speak(SIGNS[set][signAt][0], 'nl');
  else if (b.id === 'signSlow') { const f = $('film'), on = f.playbackRate === 1; f.defaultPlaybackRate = f.playbackRate = on ? .5 : 1; b.setAttribute('aria-pressed', on); }
  else if (b.id === 'know') { const k = 'g:' + SIGNS[set][signAt][0]; put(k, get(k) ? 0 : 1); render(); }
  else if (b.id === 'backNext') { sel = null; backOpen = false; note = null; render(); window.scrollTo(0, 0); }
  else if (d.start) { jumpTo(+d.start); tab('today'); }
  else if (b.id === 'didIt') { sel = talkStop(); backOpen = true; note = null; render(); }
  else if (b.id === 'notYet') { const x = talkStop(); backOpen = false; note = null; if (get(qKey(x))) put(qKey(x), []); render(); }
  else if (b.id === 'skipTalk') { put(talkStop().id, 2); note = { html: '<p>Skipped. It stays on the path if you want it later.</p>' }; render(); }
  else if (b.id === 'talkedIt') { const x = talkStop(), xp = talkDone(x); put(qKey(x), []); sel = null; draft = null; backOpen = false; beep('win'); note = { html: `<p>${talkName(x)} done. ${xp} XP.</p>` }; finish(); }
  else if (b.id === 'recapPaste') {
    const hand = () => { $('byHand').hidden = false; $('recap').focus(); };
    if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(takeRecap).catch(hand); else hand();
  }
  else if (b.id === 'recapSave') { const t = $('recap').value, r = readRecap(t), html = r.error ? '' : describe(r), err = saveRecap(t); note = { html }; finish(err); }
});
document.addEventListener('input', e => { if (e.target.id === 'recap') checkRecap(); });
$('find').addEventListener('input', search);
$('hands').onchange = e => put('set:hands', e.target.checked);
$('fx').onchange = e => { put('set:sound', e.target.checked); beep('ok'); };
// Make a week the one she's on. It starts fresh even if it was done before
function jumpTo(n) {
  put('set:start', n);
  if (passed(n)) { put('p:' + n, 0); [1, 2, 3].forEach(x => put(`s:${n}-${x}`, 0)); stopsOf(n).forEach(s => { if (s.kind !== 'test') put(s.id, 0); if (isLesson(s)) put(`c:${n}-${s.k}`, 0); }); }
  sel = null; note = null; render();
}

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
$('signSay').innerHTML = EAR;
render(); renderSettings(); renderGH(); pullSync();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
