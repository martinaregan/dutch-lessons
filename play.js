'use strict';
/* Lessons inside the app: the stops on the path, making the questions, playing them, XP and the streak.
   Uses the phrases, progress and sound from app.js, but only once a page is drawn, so it can load first. */

/* ---------- XP and streak. x:2026-12-27 = XP earned that day ---------- */
const XP = { lesson: 10, review: 10, practice: 10, mix: 10, test: 20, talk: 20, cards: 5, perfect: 5, tried: 5 };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const xpOn = d => get('x:' + (typeof d === 'string' ? d : ymd(d)), 0);
const goal = () => get('set:goal', 10);
function addXP(n) { const k = 'x:' + ymd(new Date()); put(k, get(k, 0) + n); return n; }
function streak() { // days in a row. Today only counts once something's done, but not doing it yet doesn't break it
  const d = new Date(); d.setHours(12, 0, 0, 0); let n = 0;
  if (!xpOn(d)) d.setDate(d.getDate() - 1);
  while (xpOn(d)) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const everPlayed = () => Object.keys(ST).some(k => k.startsWith('x:') && ST[k].v);

/* ---------- The stops on the path ----------
   l:1-2 = week 1 lesson 2 done, l:1-p = practice done, p:1 = test passed, t:1 = speaking stop (1 done, 2 skipped) */
const halves = a => (a.length <= 3 ? [a] : [a.slice(0, Math.ceil(a.length / 2)), a.slice(Math.ceil(a.length / 2))]);
const passed = n => !!get('p:' + n, 0);
const STOPS = {};
function stopsOf(n) {
  if (STOPS[n]) return STOPS[n];
  const w = week(n), out = []; let k = 0;
  for (const ses of [1, 2]) {
    if (w.review) { k++; out.push({ w: n, kind: 'review', k, ses, id: `l:${n}-${k}`, name: `Review ${k}` }); }
    else for (const items of halves(itemsOf(n).filter(i => i.ses === ses))) { k++; out.push({ w: n, kind: 'lesson', k, ses, items, id: `l:${n}-${k}`, name: `Lesson ${k}` }); }
  }
  out.push({ w: n, kind: 'practice', k: 5, id: `l:${n}-p`, name: 'Practice' }, { w: n, kind: 'test', id: 'p:' + n, name: 'Test' }, { w: n, kind: 'talk', id: 't:' + n, name: 'Speaking' });
  out.forEach((s, i) => { s.i = i; });
  return STOPS[n] = out;
}
function stopDone(s) {
  if (s.kind === 'test') return passed(s.w);
  if (s.kind === 'talk') return passed(s.w) && get(s.id, 1) === 1; // weeks passed before there were speaking stops count as done
  return passed(s.w) || !!get(s.id, 0) || (!!s.ses && !!get(`s:${s.w}-${s.ses}`, 0));
}
function nextStop() {
  for (let n = get('set:start', 1); n <= 24; n++) for (const s of stopsOf(n)) if (!stopDone(s) && !(s.kind === 'talk' && get(s.id) === 2)) return s;
  return null;
}
function stopOpen(s) { const x = nextStop(); if (!x || stopDone(s) || s.w < x.w) return true; return s.w === x.w && s.i <= x.i; }

/* ---------- Making questions ---------- */
const wordsOf = s => s.replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean);
const PROPER = /^(Iers|Ierland|Amsterdam|Engels|Nederlands|Albert|Milly|Bonuskaart)$/;
const plain = (t, i) => (i === 0 && !PROPER.test(t) && t !== myName() ? t.toLowerCase() : t);
// Things too close in meaning to put on screen together, because both could be right
const CLASH = [['hallo', 'hoi'], ['doei', 'tot ziens'], ['kun', 'kan', 'mag'], ['leuk', 'lekker', 'goed', 'mooi'], ['heet', 'ben'], ['kan ik pinnen', 'mag ik afrekenen'], ['dat', 'het'], ['mijn vriend', 'mijn vriendin'], ['nee', 'nee dank u']];
const clash = (a, b) => { const x = norm(a), y = norm(b); return x === y || CLASH.some(c => c.includes(x) && c.includes(y)); };
// Other word orders that are just as right
const ALSO = { 'Ze heten Albert en Milly': ['ze heten milly en albert'], 'Pinnen of contant?': ['contant of pinnen'], 'Mooi weer vandaag': ['vandaag mooi weer'] };
const seen = it => !!ST['i:' + it.id];
function others(it, n) { // wrong answers: already met if possible, and about the same length
  const len = wordsOf(it.nl).length, score = x => (x.week > it.week && !seen(x) ? 6 : 0) + Math.abs(wordsOf(x.nl).length - len) * .8 + Math.abs(x.week - it.week) * .15 + Math.random() * 1.4;
  return ITEMS.filter(x => x !== it && x.en !== it.en && !clash(x.nl, it.nl)).map(x => [score(x), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
}
function spare(it, n, not) { // extra words for tiles and gaps
  const have = [...wordsOf(it.nl), ...not], out = [];
  const bag = shuffle(ITEMS.filter(x => x !== it && x.week <= it.week)).sort((a, b) => (it.week - a.week > 1) - (it.week - b.week > 1)).flatMap(x => wordsOf(x.nl).map(plain));
  for (const w of bag) { if (out.length >= n) break; if (w === myName() || have.some(h => clash(h, w)) || out.some(o => norm(o) === norm(w))) continue; out.push(w); }
  return out;
}
const NOGAP = new Set(['de', 'het', 'een', 'ik', 'je', 'u', 'en', 'albert', 'milly']);
const gapSpots = it => wordsOf(it.nl).map((w, i) => i).filter(i => { const w = wordsOf(it.nl)[i]; return !NOGAP.has(norm(w)) && w !== myName(); });
const many = it => wordsOf(it.nl).length;
const oneOf = a => a[Math.random() * a.length | 0];
// Which kind of question suits a phrase. Things staff say to you are only ever for understanding
const spot = (it, i) => ({ t: i % 2 ? 'hear' : 'mean', it });
const make = it => ({ t: it.hear ? 'hear' : many(it) >= 3 ? 'build' : many(it) === 2 ? (gapSpots(it).length ? oneOf(['build', 'gap']) : 'build') : 'pick', it });
const again = (it, i) => ({ t: it.hear ? 'mean' : many(it) >= 3 ? (gapSpots(it).length ? oneOf(['gap', 'tiles']) : 'tiles') : i % 2 ? 'mean' : 'hear', it });
function pairs(must, extra) { const L = must.slice(0, 5); for (const x of extra) if (L.length < 5 && !L.includes(x) && !L.some(y => clash(x.nl, y.nl) || x.en === y.en)) L.push(x); return L.length >= 3 ? [{ t: 'match', items: L }] : []; }
function signSteps(s) { // one new sign a lesson, then a question about it
  if (navigator.onLine === false) return [[], []];
  const g = SIGNS[(s.w - 1) % 4][s.k - 1];
  return [get('g:' + g[0]) ? [] : [{ t: 'sign', g }], [{ t: 'signq', g }]];
}
function stepsFor(s) {
  const out = [];
  if (s.kind === 'test') {
    const had = new Set();
    return quizItems(s.w).map((it, i) => { const q = had.has(it) ? { t: 'mean', it } : it.hear || i % 3 === 0 ? spot(it, i % 2) : make(it); had.add(it); return q; });
  }
  if (s.kind === 'mix') {
    const hard = hardOnes(), L = (s.items || [...hard.slice(0, 6), ...weakest(ITEMS.filter(i => seen(i) && !hard.includes(i)), 10)]).slice(0, 8);
    if (!L.length) L.push(...stopsOf(current())[0].items || pool(current()).slice(0, 5));
    return [...L.map((it, i) => spot(it, i)), ...pairs(L.slice(0, 5), []), ...shuffle(L).map(make)].slice(0, 16);
  }
  const [signA, signB] = signSteps(s), older = ITEMS.filter(i => seen(i) && (i.week < s.w || (i.week === s.w && !(s.items || []).includes(i))));
  if (s.kind === 'lesson') {
    const A = s.items, back = weakest(older, 3), say = shuffle(A.filter(i => !i.hear));
    A.forEach((it, i) => out.push({ t: 'new', it }, spot(it, i)));
    out.push(...signA, ...pairs(A, weakest(older, 6)), ...shuffle(A).map(make), ...back.slice(0, 2).map((it, i) => (i ? make(it) : spot(it, 0))));
    if (say[0]) out.push({ t: 'say', it: say[0] });
    out.push(...shuffle(A).map(again), ...signB);
    if (say[1]) out.push({ t: 'say', it: say[1] });
  } else if (s.kind === 'review') {
    const all = week(s.w).reviewAll ? ITEMS : pool(s.w), L = weakest(all, 20).filter((_, i) => i % 2 === s.k - 1);
    out.push(...L.slice(0, 5).map(spot), ...pairs(L.slice(0, 5), L), ...signA, ...L.slice(5).map(make), { t: 'say', it: L.find(i => !i.hear) || L[0] }, ...signB, ...L.slice(0, 3).map(make));
  } else { // practice: the whole week, then the role play
    const L = weakest(week(s.w).reviewAll ? ITEMS : pool(s.w), 9), R = week(s.w).role;
    out.push(...pairs(L.slice(0, 5), L), ...L.slice(0, 5).map(make), ...signA, ...L.slice(5).map(spot), { t: 'say', it: L.find(i => !i.hear) || L[0] }, ...signB, ...R.turns.map((turn, i) => ({ t: 'reply', R, turn, i })));
  }
  return out;
}

/* ---------- Sounds ---------- */
let ac = null;
const NOTES = { ok: [[660, 0, .12], [990, .09, .22]], no: [[210, 0, .16, 'triangle'], [156, .13, .28, 'triangle']], pair: [[784, 0, .12]], win: [[523, 0, .14], [659, .12, .14], [784, .24, .14], [1047, .36, .45]], none: [] };
function beep(name) {
  if (!get('set:sound', true)) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
    for (const [f, at, len, type] of NOTES[name]) {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at + .01;
      o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02);
    }
  } catch (e) {}
}

/* ---------- Taps and the pop-up ---------- */
let tapped = null, asking = false, quiet = false;
function playTap(v) { if (tapped) { const r = tapped; tapped = null; r(v); } }
async function waitTap() { for (;;) { const a = await new Promise(r => { tapped = r; }); if (a !== 'x') return a; if (await sure()) throw QUIT; } }
function sheet(html) {
  const d = $('sheet'); d.innerHTML = `<div class="shin">${html}</div>`; asking = true; d.showModal();
  return new Promise(res => {
    const end = v => { d.onclick = d.oncancel = null; d.close(); asking = false; res(v); };
    d.onclick = e => { if (e.target === d) return end(null); const b = e.target.closest('[data-v]'); if (b) end(b.dataset.v); };
    d.oncancel = e => { e.preventDefault(); end(null); };
  });
}
const sure = async () => (await sheet(`<div class="shcat">${cat('albert', 'judge')}</div><h2>Leaving already?</h2><p>You'll lose your place in this lesson.</p><button class="cta" data-v="">Keep going</button><button class="link mid" data-v="quit">Stop the lesson</button>`)) === 'quit';

/* ---------- One question ---------- */
const TURTLE = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15a7 7 0 0 1 14 0zM18 13.500c1-2 3.500-2 3.500 0s-1.500 2-3.500 1.500M6.500 15v2.500M15 15v2.500M11 8.500V15"/></svg>';
const earBtn = big => `<button class="ear${big ? ' bigear' : ''}" data-p="say" aria-label="Hear it">${EAR}</button>`;
const slowBtn = '<button class="ear slowear" data-p="slow" aria-label="Hear it slowly">' + TURTLE + '</button>';
const bubble = (who, mood, html) => `<div class="talk"><div class="tcat">${cat(who, mood)}</div><div class="bub">${html}</div></div>`;
const optHtml = (o, i) => `<button class="pick" data-p="o${i}"><span${o.nl ? ' lang="nl"' : ''}>${esc(o.text)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`;
const YES = ['Goed zo!', 'Top!', 'Netjes!', 'Heel goed!', 'Precies!'], NO = ['Not quite.', 'Nearly.', 'Nope, this one.', 'Albert saw that.'];
const paint = (html, foot, cls) => { $('ps').innerHTML = html; $('ps').scrollTop = 0; $('pf').className = 'pfoot ' + (cls || ''); $('pf').innerHTML = foot || ''; };
const speakNL = (t, slow) => speak(t, 'nl', slow);
// Show right or wrong. Right moves on by itself, wrong waits for a tap
async function verdict(ok, o) {
  beep(ok ? 'ok' : 'no');
  $('pf').className = 'pfoot ' + (ok ? 'ok' : 'no');
  $('pf').innerHTML = `<div class="vd"><div class="vcat">${cat(ok ? 'milly' : 'albert', ok ? 'happy' : 'judge')}</div><div><b>${esc(ok ? (o.combo >= 5 && o.combo % 5 === 0 ? `${o.combo} in a row!` : oneOf(YES)) : oneOf(NO))}</b><p>${o.nl ? `<span lang="nl">${esc(o.nl)}</span>` : ''}${o.en ? `<small>${esc(o.en)}</small>` : ''}</p></div>${o.nl && !o.mute ? earBtn() : ''}</div><button class="cta" data-p="go">Continue</button>`;
  const show = $('ps').querySelector('.pick.yes'); if (show) show.scrollIntoView({ block: 'nearest' });
  const talk = o.nl && !o.mute && (o.speak || !ok) ? sleep(ok ? 260 : 420).then(() => (busy ? speakNL(o.nl) : 0)) : sleep(ok ? 500 : 0);
  const auto = ok ? talk.then(() => sleep(550)).then(async () => { while (asking) await sleep(150); return 'go'; }) : new Promise(() => {});
  for (;;) { const a = await Promise.race([waitTap(), auto]); if (a === 'say') { speakNL(o.nl); continue; } tapped = null; hush(); return; }
}
function lockIn(i, right) { document.querySelectorAll('#ps .pick').forEach((b, x) => { b.removeAttribute('data-p'); b.disabled = true; if (x === right) b.classList.add('yes'); else if (x === i) b.classList.add('nope'); }); }
// opts = [{ text, nl, sub, ok }]
async function choose(head, opts, say, after) {
  opts = shuffle(opts); const right = opts.findIndex(o => o.ok); window.RIGHT = right;
  paint(`${head}<div class="picks">${opts.map(optHtml).join('')}</div>`);
  if (say) speakNL(say);
  for (;;) {
    const a = await waitTap();
    if (a === 'say') speakNL(say || after.nl); else if (a === 'slow') speakNL(say || after.nl, true); else if (a === 'nofilm') return null;
    else if (a[0] === 'o') { hush(); const i = +a.slice(1), ok = i === right; lockIn(i, right); if (after.fill) after.fill(); await verdict(ok, Object.assign({}, after, { combo: ok ? combo + 1 : 0 })); return ok; }
  }
}
let combo = 0;
async function tiles(it, audio) {
  const want = wordsOf(it.nl).map(plain), rest = shuffle([...want, ...spare(it, want.length > 5 ? 1 : 2, [])]), on = [];
  const good = [want.join(' '), ...(ALSO[it.nlRaw] || [])].map(x => x.toLowerCase()); window.RIGHT = want;
  paint(`<h1 class="ask">${audio ? 'Tap what you hear' : 'Put it in Dutch'}</h1>${audio ? `<div class="hearrow">${earBtn(true)}${slowBtn}</div>` : bubble('milly', 'sit', `<span>${esc(it.en)}</span>`)}<div class="line" id="line" aria-label="Your answer"></div><div class="bank" id="bank">${rest.map((w, i) => `<button class="tile" lang="nl" data-p="t${i}">${esc(w)}</button>`).join('')}</div>`,
    '<button class="cta" data-p="check" disabled>Check</button>');
  const draw = () => { $('line').innerHTML = on.map(i => `<button class="tile" lang="nl" data-p="b${i}">${esc(rest[i])}</button>`).join(''); document.querySelectorAll('#bank .tile').forEach((b, i) => { b.classList.toggle('used', on.includes(i)); b.disabled = on.includes(i); }); $('pf').querySelector('.cta').disabled = !on.length; };
  if (audio) speakNL(it.nl);
  for (;;) {
    const a = await waitTap();
    if (a === 'say') speakNL(it.nl); else if (a === 'slow') speakNL(it.nl, true);
    else if (a[0] === 't') { on.push(+a.slice(1)); draw(); } else if (a[0] === 'b') { on.splice(on.indexOf(+a.slice(1)), 1); draw(); }
    else if (a === 'check') {
      const ok = good.includes(on.map(i => rest[i]).join(' ').toLowerCase()); hush();
      document.querySelectorAll('#ps .tile').forEach(b => { b.removeAttribute('data-p'); b.disabled = true; }); $('line').classList.add(ok ? 'yes' : 'nope');
      await verdict(ok, { nl: it.nl, en: it.en, speak: true, combo: ok ? combo + 1 : 0 }); return ok;
    }
  }
}
async function match(items) { // returns the ones that went wrong
  const L = shuffle(items), R = shuffle(items), bad = new Set(), done = new Set(); let l = -1, r = -1;
  paint(`<h1 class="ask">Match the pairs</h1><div class="pairs"><div>${L.map((x, i) => `<button class="pick" data-p="l${i}">${esc(x.en)}</button>`).join('')}</div><div>${R.map((x, i) => `<button class="pick" lang="nl" data-p="r${i}">${esc(x.nl)}</button>`).join('')}</div></div>`);
  window.RIGHT = L.map(x => R.indexOf(x));
  const btn = (s, i) => document.querySelectorAll(`#ps .pairs>div:nth-child(${s === 'l' ? 1 : 2}) .pick`)[i];
  while (done.size < items.length) {
    const a = await waitTap(), s = a[0], i = +a.slice(1);
    if (s === 'l') { if (l >= 0) btn('l', l).classList.remove('on'); l = l === i ? -1 : i; if (l >= 0) btn('l', l).classList.add('on'); }
    if (s === 'r') { if (r >= 0) btn('r', r).classList.remove('on'); r = r === i ? -1 : i; if (r >= 0) { btn('r', r).classList.add('on'); speakNL(R[i].nl); } }
    if (l < 0 || r < 0) continue;
    const x = btn('l', l), y = btn('r', r), ok = L[l] === R[r];
    [x, y].forEach(b => b.classList.remove('on'));
    if (ok) { done.add(L[l]); beep('pair'); [x, y].forEach(b => { b.classList.add('gone'); b.disabled = true; b.removeAttribute('data-p'); }); }
    else { bad.add(R[r]); beep('no'); [x, y].forEach(b => { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 450); }); }
    l = r = -1;
  }
  await verdict(true, { en: bad.size ? 'All matched. The ones you mixed up will come back.' : 'All matched, no mistakes.' });
  return [...bad];
}
const film = g => `<div class="filmq"><video src="${signSrc(g[0])}" class="${duo(g[0]) ? 'duo' : ''}" autoplay loop muted playsinline onerror="playTap('nofilm')" aria-label="A sign"></video></div>`;
// true or false = scored, null = nothing to score, a list = phrases that went wrong in a matching game
async function askQ(q) {
  const it = q.it;
  if (q.t === 'new') {
    paint(`<p class="tag">New</p>${bubble('milly', 'happy', `<span class="nlbig${/\S{10}/.test(it.nl) ? ' long' : ''}" lang="nl">${esc(it.nl)}</span>`)}<p class="enbig">${esc(it.en)}</p><div class="hearrow">${earBtn(true)}${slowBtn}</div><p class="how2">Say: <b>${esc(it.say)}</b></p><p class="mute">${esc(it.tip)}</p>`, '<button class="cta" data-p="go">Got it</button>');
    let here = true; speakNL(it.nl, true).then(() => sleep(300)).then(() => { if (here && busy) speakNL(it.nl); });
    for (;;) { const a = await waitTap(); here = false; if (a === 'say') speakNL(it.nl); else if (a === 'slow') speakNL(it.nl, true); else { hush(); return null; } }
  }
  if (q.t === 'say') {
    paint(`<h1 class="ask">Say it out loud</h1>${bubble('albert', 'shock', `<span class="nlbig${/\S{10}/.test(it.nl) ? ' long' : ''}" lang="nl">${esc(it.nl)}</span>`)}<p class="enbig">${esc(it.en)}</p><div class="hearrow">${earBtn(true)}${slowBtn}</div><p class="how2">Say: <b>${esc(it.say)}</b></p>`, '<button class="cta" data-p="go">I said it</button><button class="link mid" data-p="mute">I can\'t talk right now</button>');
    speakNL(it.nl);
    for (;;) { const a = await waitTap(); if (a === 'say') speakNL(it.nl); else if (a === 'slow') speakNL(it.nl, true); else { hush(); if (a === 'mute') quiet = true; else beep('pair'); return null; } }
  }
  if (q.t === 'match') return match(q.items);
  if (q.t === 'build') return tiles(it, false);
  if (q.t === 'tiles') return tiles(it, true);
  if (q.t === 'mean') return choose(`<h1 class="ask">What does this mean?</h1>${bubble(oneOf(['albert', 'milly']), 'sit', `${earBtn()}<span lang="nl">${esc(it.nl)}</span>`)}`, [{ text: it.en, ok: 1 }, ...others(it, 2).map(x => ({ text: x.en }))], it.nl, { nl: it.nl, en: it.en });
  if (q.t === 'hear') return choose(`<h1 class="ask">Tap what you hear</h1><div class="hearrow">${earBtn(true)}${slowBtn}</div>`, [{ text: it.nl, nl: 1, ok: 1 }, ...others(it, 2).map(x => ({ text: x.nl, nl: 1 }))], it.nl, { nl: it.nl, en: it.en });
  if (q.t === 'pick') return choose(`<h1 class="ask">How do you say this?</h1>${bubble('milly', 'sit', `<span>${esc(it.en)}</span>`)}`, [{ text: it.nl, nl: 1, ok: 1 }, ...others(it, 2).map(x => ({ text: x.nl, nl: 1 }))], '', { nl: it.nl, en: it.en, speak: true });
  if (q.t === 'gap') {
    const W = it.nl.split(/\s+/), spots = gapSpots(it), long = spots.filter(i => wordsOf(it.nl)[i].length > 3), at = oneOf(long.length ? long : spots), w = plain(wordsOf(it.nl)[at], at), end = (W[at].match(/[.,!?]+$/) || [''])[0];
    return choose(`<h1 class="ask">Fill in the missing word</h1>${bubble('milly', 'sit', `<span>${esc(it.en)}</span>`)}<p class="gapline" lang="nl">${W.map((x, i) => (i === at ? `<i id="hole"></i>${esc(end)}` : esc(x))).join(' ')}</p>`, [{ text: w, nl: 1, ok: 1 }, ...spare(it, 2, [w]).map(x => ({ text: x, nl: 1 }))], '',
      { nl: it.nl, en: it.en, speak: true, fill: () => { $('hole').textContent = W[at].replace(/[.,!?]+$/, ''); $('hole').className = 'full'; } });
  }
  if (q.t === 'reply') {
    const { R, turn } = q, line = fill(turn.a), ex = fill(turn.ex), good = [turn.ex, ...(turn.ok || [])], wrong = [];
    for (const c of [...shuffle(R.turns.map(x => fill(x.ex))), ...shuffle(pool(R.wk || current())).map(x => x.nl), ...shuffle(ITEMS).map(x => x.nl)]) if (wrong.length < 2 && !judge([c], good).ok && !wrong.some(x => norm(x) === norm(c)) && !clash(c, ex)) wrong.push(c);
    return choose(`<p class="scene">${esc(R.title)}</p>${bubble(q.i % 2 ? 'albert' : 'milly', 'sit', `<small>${esc(R.who)}</small>${earBtn()}<span lang="nl">${esc(line)}</span><small>${esc(fill(turn.en))}</small>`)}<h1 class="ask">${esc(turn.go)}</h1>`, [{ text: ex, nl: 1, ok: 1 }, ...wrong.map(x => ({ text: x, nl: 1 }))], line, { nl: ex, speak: true });
  }
  if (q.t === 'sign') {
    paint(`<p class="tag">New sign</p>${film(q.g)}<p class="nlbig center" lang="nl">${esc(q.g[0])}</p><p class="enbig">${esc(q.g[1])}</p><p class="how2">Copy it and say: <b>${esc(q.g[2])}</b></p>`, '<button class="cta" data-p="go">Got it</button>');
    speakNL(q.g[0]); await waitTap(); hush(); return null;
  }
  if (q.t === 'signq') {
    const set = SIGNS.find(s => s.includes(q.g)), opts = shuffle([{ g: q.g, ok: 1 }, ...shuffle(set.filter(x => x !== q.g)).slice(0, 2).map(g => ({ g }))]).map(o => ({ text: o.g[0], nl: 1, sub: o.g[1], ok: o.ok }));
    const r = await choose(`<h1 class="ask">What's this sign?</h1>${film(q.g)}`, opts, '', { nl: q.g[0], en: q.g[1], speak: true });
    if (r) put('g:' + q.g[0], 1);
    return r;
  }
}

/* ---------- A whole lesson ---------- */
let far = 0;
async function playStop(s) {
  if (busy) return; busy = true; quiet = false; combo = 0; far = 0; KNOWN = null; run1++;
  unlock(); beep('none'); $('home').hidden = true; $('play').hidden = false; window.scrollTo(0, 0); holdScreen();
  if (week(s.w || 1).role) week(s.w || 1).role.wk = s.w || 1;
  const Q = stepsFor(s), test = s.kind === 'test', missed = []; let done = 0, right = 0, asked = 0, more = null;
  $('pp').style.width = '0'; $('play').classList.toggle('exam', test);
  preload([...new Set(Q.flatMap(q => (q.items || (q.it ? [q.it] : [])).map(i => i.nl).concat(q.turn ? [fill(q.turn.a), fill(q.turn.ex)] : [])))]);
  const miss = it => { if (it && !missed.includes(it)) missed.push(it); };
  try {
    while (Q.length) {
      const q = Q.shift();
      if (q.t === 'say' && quiet) { done++; continue; }
      far = Math.max(far, done / (done + Q.length + 1)); $('pp').style.width = far * 100 + '%';
      const r = await askQ(q);
      if (Array.isArray(r)) { r.forEach(it => { record(it, false); miss(it); Q.push({ t: 'mean', it, redo: 1 }); }); if (r.length) combo = 0; done++; continue; }
      if (r === null) { done++; continue; }
      combo = r ? combo + 1 : 0;
      if (!q.redo) { asked++; if (r) right++; }
      if (q.it && (!q.redo || !r)) record(q.it, r);
      if (!r) { miss(q.it); if (!test && (q.redo || 0) < 3) { Q.push(Object.assign({}, q, { redo: (q.redo || 0) + 1 })); continue; } }
      done++;
    }
    $('pp').style.width = '100%';
    more = await wrapUp(s, right, asked, missed);
  } catch (e) { if (e !== QUIT) { console.error(e); window.lastError = e; } }
  tapped = null; busy = false; hush(); $('play').hidden = true; $('play').classList.remove('exam'); $('home').hidden = false; paint('');
  if (wake) { wake.release().catch(() => {}); wake = null; }
  sel = null; note = null; render(); tab('today'); if (GH) pushSync();
  if (more) playStop(more);
}
const dots = () => { const d = new Date(), t = ymd(d); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return `<div class="days">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(l => { const k = ymd(d), on = xpOn(k); d.setDate(d.getDate() + 1); return `<span class="${on ? 'on' : ''}${k === t ? ' today' : ''}">${l}</span>`; }).join('')}</div>`; };
const confetti = () => `<div class="conf" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#ffcf5c', '#d9604c', '#3f8f7f', '#4f86d9', '#fffaf2'][i % 5]};animation-delay:${(i % 9) * .09}s;animation-duration:${1.9 + (i % 5) * .25}s"></i>`).join('')}</div>`;
function lessonDone(s) { put(s.id, 1); if (s.ses && stopsOf(s.w).filter(x => x.ses === s.ses).every(x => get(x.id, 0))) put(`s:${s.w}-${s.ses}`, 1); }
async function wrapUp(s, right, asked, missed) {
  const test = s.kind === 'test', ok = !test || right >= PASS, before = xpOn(new Date()), was = passed(s.w);
  if (test) {
    put('sc:' + s.w, right);
    if (ok) { put(`s:${s.w}-3`, 1); put('p:' + s.w, right); if (get('t:' + s.w) === undefined && !was) put('t:' + s.w, 0); }
  } else if (s.id) {
    lessonDone(s);
  }
  const perfect = ok && asked > 0 && right === asked, xp = addXP((ok ? XP[s.kind] : XP.tried) + (perfect ? XP.perfect : 0)), days = streak(), hit = before < goal() && before + xp >= goal();
  if (ok) beep('win');
  const nx = nextStop(), go = nx && nx.kind !== 'talk' && nx !== s ? nx : null;
  const title = test ? (ok ? `Week ${s.w} done` : `${right} out of ${asked}`) : perfect ? 'Not one wrong' : s.kind === 'mix' ? 'Practice done' : `${s.name} done`;
  const sub = test ? (ok ? `${right} out of ${asked}. ${s.w < 24 ? 'The lights are on in this one.' : 'That was the last test. Goed gedaan!'}` : `${was ? 'You\'d already passed this one, so nothing changes.' : `You need ${PASS} to pass. Practise the ones below and try again.`}`) : hit ? 'That\'s your daily goal done.' : before ? 'Extra one today. Show-off.' : `Day ${days} sorted.`;
  paint(`${ok ? confetti() : ''}<div class="end"><div class="both">${cat('albert', ok ? 'happy' : 'judge')}${cat('milly', ok ? 'happy' : 'sit')}</div><h1>${esc(title)}</h1><p>${esc(sub)}</p>
    <div class="stats"><div><b>+${xp}</b><span>XP</span></div><div><b>${asked ? Math.round(right / asked * 100) : 100}%</b><span>first try</span></div><div><b>${days}</b><span>day streak</span></div></div>${dots()}
    ${missed.length ? `<div class="look"><p>${test ? 'The ones you missed' : 'Worth another look'}</p>${missed.map(it => `<button class="pick" data-p="m${ITEMS.indexOf(it)}"><span lang="nl">${esc(it.nl)}</span><small>${esc(it.en)}</small></button>`).join('')}</div>` : ''}</div>`,
    ok ? `<button class="cta" data-p="go">Continue</button>${go ? `<button class="link mid" data-p="more">Straight on to ${esc(go.w !== s.w ? `week ${go.w}, ` : '')}${esc(go.name.replace(/^./, c => c.toLowerCase()))}</button>` : ''}` : '<button class="cta" data-p="fix">Practise the ones I missed</button><button class="link mid" data-p="go">Back home</button>');
  for (;;) { const a = await new Promise(r => { tapped = r; }); if (a[0] === 'm' && a !== 'more') { speakNL(ITEMS[+a.slice(1)].nl); continue; } return a === 'more' ? go : a === 'fix' ? { kind: 'mix', name: 'Practice', w: s.w, items: missed } : null; }
}

/* ---------- The path ---------- */
const ICON = {
  lesson: '<path d="M12 4l2.500 5.100 5.500.8-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.500-.8z"/>', review: '<path d="M19 12a7 7 0 1 1-2.100-5M19 4v4h-4"/>',
  practice: '<circle cx="12" cy="12" r="8"/><path d="M5.500 8c5 0 9 3 11 10M9 4.600c5 1.500 8.500 5 10.500 9.400M4.200 13c3 .5 5.500 2.500 6.800 6.800"/>', test: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.500 3.300 5M17 6h3c0 3-1 4.500-3.300 5M12 14v3M8 20h8M9.500 20c0-2 1-3 2.500-3s2.500 1 2.500 3"/>',
  talk: '<path d="M4 6h16v10h-9l-4 4v-4H4zM8 10h8M8 13h5"/>', done: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', lock: '<path d="M7 11h10v8H7zM9 11V8a3 3 0 0 1 6 0v3"/>'
};
const icon = k => `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
const BEND = [0, 54, 74, 40, -30, -70, -48], GAP = 112, TOP = 92;
function weekHtml(w) {
  const S = stopsOf(w.n), nx = nextStop(), H = TOP + GAP * (S.length - 1) + 78, flip = w.n % 2 ? 1 : -1, pos = S.map((s, i) => [BEND[i % 7] * flip, TOP + GAP * i]);
  let d = 'M180 -20', px = 180, py = -20; for (const [x, y] of [...pos.map(([x, y]) => [180 + x, y]), [180, H + 20]]) { const my = (py + y) / 2; d += `C${px} ${my} ${x} ${my} ${x} ${y}`; px = x; py = y; }
  const n = S.filter(s => s.kind !== 'talk' && stopDone(s)).length, lit = passed(w.n) ? 6 : Math.floor(n / (S.length - 1) * 6), stage = STAGES.find(t => w.n >= t.from && w.n <= t.to).n;
  return `<section class="wk st${stage}" id="wk${w.n}"><div class="wkhead"><div class="wkhouse">${house(w.n, lit)}</div><div><p>Week ${w.n}</p><h2>${esc(w.topic)}</h2></div></div>
    <div class="run" style="height:${H}px"><svg class="water" viewBox="0 0 360 ${H}" width="360" height="${H}" aria-hidden="true"><path d="${d}"/><path class="rip" d="${d}"/></svg>${S.map((s, i) => {
    const [x, y] = pos[i], done = stopDone(s), now = nx === s, open = stopOpen(s), left = x > 0, skip = s.kind === 'talk' && get(s.id) === 2;
    return `<div class="stop ${done ? 'done' : now ? 'now' : open ? 'open' : 'lock'}" style="--x:${x}px;top:${y}px">${now ? '<span class="here">Next</span>' : ''}<button class="node" data-stop="${w.n}:${i}" aria-label="Week ${w.n}, ${s.name}${done ? ', done' : open ? '' : ', locked'}">${icon(done ? 'done' : s.kind)}</button><span class="nlab ${left ? 'l' : 'r'}">${s.name}${skip ? '<small>skipped</small>' : ''}</span>${s.kind === 'test' && !done ? `<span class="guard ${left ? 'l' : 'r'}">${cat('albert', 'judge')}</span>` : ''}</div>`;
  }).join('')}</div></section>`;
}
async function tapStop(s) {
  const aloud = () => { sel = s; note = null; backOpen = false; render(); window.scrollTo(0, 0); };
  if (stopOpen(s)) {
    if (s.kind === 'talk') return aloud();
    if (!isLesson(s) || !stopDone(s)) return playStop(s);
    const v = await sheet(`<div class="shcat">${cat('milly', 'happy')}</div><h2>${s.name} again</h2><p>${esc(week(s.w).topic)}</p><button class="cta" data-v="play">In the app</button><button class="link mid" data-v="talk">Out loud with ChatGPT</button><button class="link mid" data-v="">Not now</button>`);
    return v === 'play' ? playStop(s) : v === 'talk' ? aloud() : undefined;
  }
  const nx = nextStop(), jump = s.w !== nx.w;
  const v = await sheet(`<div class="shcat">${cat('albert', 'judge')}</div><h2>Not yet</h2><p>${jump ? `You're on week ${nx.w}. Already know this stuff? You can jump ahead.` : `Finish ${esc(nx.name.toLowerCase())} first.`}</p><button class="cta" data-v="">Okay</button>${jump ? `<button class="link mid" data-v="jump">Jump to week ${s.w}</button>` : ''}`);
  if (v === 'jump') { jumpTo(s.w); window.scrollTo(0, 0); }
}
