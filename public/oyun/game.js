/* Futbol Fetih Çarkı — 2026/27 */
(() => {
'use strict';

// ---------- yardımcılar ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const R = Math.random;
const pick = a => a[Math.floor(R() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function wpick(arr, w) {
  let t = 0; const ws = arr.map(x => { const v = Math.max(0, w(x)); t += v; return v; });
  if (t <= 0) return pick(arr);
  let r = R() * t;
  for (let i = 0; i < arr.length; i++) { r -= ws[i]; if (r <= 0) return arr[i]; }
  return arr[arr.length - 1];
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function poissonish(l) { let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= R(); } while (p > L); return k - 1; }
function textColor(hex) {
  const h = (hex || '#888').replace('#', '');
  const r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#0b1220' : '#ffffff';
}
function crestColors(t) {
  let bg = t.c1 || '#555', fg = t.c2 || textColor(bg);
  if (contrast(bg, fg) < 1.8) fg = textColor(bg);
  return [bg, fg];
}
function lum(hex) {
  const h = (hex || '#888').replace('#', '');
  const c = [0, 2, 4].map(i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
}
function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
function crestHTML(t, cls = '') {
  const [bg, fg] = crestColors(t);
  const s = t.short.length > 4 ? 'font-size:.75em' : '';
  return `<span class="crest ${cls}" style="background:${bg};color:${fg};${s}">${esc(t.short)}</span>`;
}
function ovrClass(o) { return o >= 85 ? 'o90' : o >= 80 ? 'o80' : o >= 75 ? 'o75' : o >= 68 ? 'o70' : 'o0'; }
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
const SAVE_KEY = 'ffc_save_v1';

const LINE = { GK: 'GK', CB: 'DEF', LB: 'DEF', RB: 'DEF', LWB: 'DEF', RWB: 'DEF', CDM: 'MID', CM: 'MID', CAM: 'MID', LM: 'MID', RM: 'MID', LW: 'FWD', RW: 'FWD', ST: 'FWD', CF: 'FWD' };
const SLOTS = ['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD'];
const LINE_TR = { GK: 'KALECİ', DEF: 'DEFANS', MID: 'ORTA SAHA', FWD: 'FORVET' };
const SPEED = {
  yavas: { wheel: 5200, match: 16000, pause: 1800, pen: 700 },
  normal: { wheel: 3600, match: 8500, pause: 1100, pen: 450 },
  hizli: { wheel: 1800, match: 3000, pause: 500, pen: 180 },
  aninda: { wheel: 0, match: 0, pause: 150, pen: 0 }
};

// ---------- veri yükleme ----------
const cache = {};
function loadData(id) {
  if (window.GAME_DATA && window.GAME_DATA[id]) return Promise.resolve(window.GAME_DATA[id]);
  if (cache[id]) return cache[id];
  cache[id] = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'data/' + id + '.js?v=2';
    s.onload = () => res(window.GAME_DATA[id]);
    s.onerror = () => { delete cache[id]; rej(new Error('Veri yüklenemedi: ' + id)); };
    document.head.appendChild(s);
  });
  return cache[id];
}

// ---------- ekranlar ----------
function show(id) { $$('.screen').forEach(s => s.classList.toggle('active', s.id === 'scr-' + id)); window.scrollTo(0, 0); }
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { stopAuto(); show(g.dataset.go); refreshResume(); } });

// ---------- ana menü ----------
const MODE_INFO = id => (window.GAME_INDEX || []).find(m => m.id === id);
function buildHome() {
  const L = $('#grid-leagues'), S = $('#grid-special');
  L.innerHTML = ''; S.innerHTML = '';
  for (const m of window.GAME_INDEX) {
    const card = document.createElement('button');
    card.className = 'mode-card';
    if (m.kind === 'league') {
      card.innerHTML = `<div class="mc-flag">${m.flag}</div><div class="mc-name">${esc(m.name)}</div>
        <div class="mc-sub">${esc(m.country)} · ${m.n} takım</div>
        <div class="mc-tags"><span class="tag">Harita fethi</span><span class="tag gold">${esc(m.cup)}</span></div>`;
      card.onclick = () => openSetup(m.id, 'fetih');
      L.appendChild(card);
    } else if (m.kind === 'ucl') {
      const c1 = document.createElement('button'); c1.className = 'mode-card';
      c1.innerHTML = `<div class="mc-flag">🏆</div><div class="mc-name">Şampiyonlar Ligi · Eleme</div>
        <div class="mc-sub">2026/27 lig aşamasının 36 takımı · kura çarkı, tek maç eleme</div>
        <div class="mc-tags"><span class="tag gold">Kupa</span><span class="tag">Uzatma + penaltı</span></div>`;
      c1.onclick = () => openSetup('ucl', 'kupa');
      S.appendChild(c1);
      card.innerHTML = `<div class="mc-flag">🗺️</div><div class="mc-name">Şampiyonlar Ligi · Avrupa fethi</div>
        <div class="mc-sub">36 takım Avrupa haritasında · komşunu yen, toprağını al</div>
        <div class="mc-tags"><span class="tag">Harita fethi</span><span class="tag gold">Özel harita</span></div>`;
      card.onclick = () => openSetup('ucl', 'fetih');
      S.appendChild(card);
    } else {
      card.innerHTML = `<div class="mc-flag">${m.flag}</div><div class="mc-name">${esc(m.name)}</div>
        <div class="mc-sub">8 ligin ${m.n} takımı tek haritada</div>
        <div class="mc-tags"><span class="tag">Dev harita</span><span class="tag gold">Uzun oyun</span></div>`;
      card.onclick = () => openSetup(m.id, 'fetih');
      S.appendChild(card);
    }
  }
  refreshResume();
}
function refreshResume() {
  const s = store.get(SAVE_KEY);
  const box = $('#resume-box');
  if (s && s.teams && !s.over) {
    const m = MODE_INFO(s.mode);
    const my = s.myTeam != null ? s.teams[s.myTeam].name : 'izleyici';
    $('#resume-text').innerHTML = `Kayıtlı oyun: <b>${esc(m ? m.name : s.mode)}</b> · ${s.type === 'kupa' ? 'Kupa' : 'Fetih'} · ${esc(my)} · ${s.matchNo} maç`;
    box.classList.remove('hidden');
  } else box.classList.add('hidden');
}
$('#btn-resume').onclick = async () => {
  const s = store.get(SAVE_KEY); if (!s) return;
  try { DATA = await loadData(s.mode); } catch (e) { alert(e.message); return; }
  G = s; enterGame();
};
$('#btn-discard').onclick = () => { store.del(SAVE_KEY); refreshResume(); };

// ---------- kurulum ----------
let DATA = null, G = null, setup = { mode: null, type: 'fetih', rule: 'bolge', speed: 'normal' };
async function openSetup(id, type) {
  try { DATA = await loadData(id); } catch (e) { alert(e.message + '\nSayfayı yenileyip tekrar dene.'); return; }
  setup.mode = id; setup.type = type;
  $('#setup-title').textContent = `${DATA.flag} ${DATA.id === 'ucl' ? 'Şampiyonlar Ligi' : DATA.name}`;
  const types = DATA.kind === 'europe' ? [['fetih', 'Harita fethi'], ['kupa', DATA.cup]] :
    DATA.kind === 'ucl' ? [['fetih', 'Avrupa haritası fethi'], ['kupa', 'Eleme kupası']] : [['fetih', 'Harita fethi'], ['kupa', DATA.cup + ' (eleme)']];
  $('#opt-type').innerHTML = types.map(([v, l]) => `<button data-v="${v}" class="${v === type ? 'on' : ''}">${esc(l)}</button>`).join('');
  segInit('#opt-type', v => { setup.type = v; setupHint(); });
  segInit('#opt-rule', v => setup.rule = v, setup.rule);
  segInit('#opt-speed', v => setup.speed = v, setup.speed);
  setupHint();
  const teams = DATA.teams.map((t, i) => ({ t, i, r: xiAvgRaw(t.players) })).sort((a, b) => b.r - a.r);
  const max = teams[0].r, min = teams[teams.length - 1].r;
  $('#team-pick').innerHTML = teams.map(({ t, i, r }) => {
    const st = Math.round(1 + 4 * (r - min) / Math.max(1, max - min));
    return `<button class="tp" data-i="${i}">${crestHTML(t)}<span><div class="tp-name">${esc(t.name)}</div>
      <div class="tp-sub">${esc(t.city)} · İlk 11: <b>${r.toFixed(1)}</b></div><div class="stars">${'★'.repeat(st)}${'☆'.repeat(5 - st)}</div></span></button>`;
  }).join('');
  $$('#team-pick .tp').forEach(b => b.onclick = () => startGame(+b.dataset.i));
  show('setup');
}
function setupHint() {
  $('#rule-group').classList.toggle('hidden', setup.type === 'kupa');
  $('#setup-hint').innerHTML = setup.type === 'kupa'
    ? 'Kura çarkı önce bir takımı, sonra rakibini seçer. Tek maç eleme: berabere biterse uzatma ve penaltılar oynanır. Kazanan tura çıkar ve rakibinin topraklarını alır, kaybedenin en iyi oyuncusu kazanana geçer.'
    : '1. çark saldıran takımı seçer. 2. çark, o takımın haritadaki komşularından birini seçer. Maç simüle edilir, kazanan bölgeyi alır. Kaybeden en iyi oyuncusunu kazanana verir: oyuncu ilk 11\'den daha güçlüyse ilk 11\'e girer, değilse yedeğe geçer. Haritada tek takım kalınca oyun biter.';
}
function segInit(sel, cb, cur) {
  $$(sel + ' button').forEach(b => {
    if (cur !== undefined) b.classList.toggle('on', b.dataset.v === cur);
    b.onclick = () => { $$(sel + ' button').forEach(x => x.classList.remove('on')); b.classList.add('on'); cb(b.dataset.v); };
  });
}
$('#btn-start').onclick = () => startGame(null);

function xiAvgRaw(players) {
  const by = l => players.filter(p => (LINE[p[1]] || 'MID') === l).map(p => p[2]).sort((a, b) => b - a);
  const need = { GK: 1, DEF: 4, MID: 3, FWD: 3 }; let s = 0, n = 0;
  for (const l in need) { const a = by(l).slice(0, need[l]); a.forEach(v => { s += v; n++; }); }
  return n ? s / n : 60;
}

// ---------- oyun durumu ----------
function startGame(myIdx) {
  stopAuto(); G = null;
  let pid = 1;
  const teams = DATA.teams.map((t, i) => {
    const team = {
      i, name: t.name, short: t.short, c1: t.c1, c2: t.c2, city: t.city, stadium: t.stadium, league: t.league,
      players: t.players.map(r => ({ id: pid++, n: r[0], pos: r[1], ovr: r[2], age: r[3], nat: r[4], est: r[5], line: LINE[r[1]] || 'MID', orig: i })),
      slots: [], alive: true, w: 0, d: 0, l: 0, gf: 0, ga: 0, acad: 0, elimBy: null
    };
    pickXI(team);
    return team;
  });
  G = {
    v: 1, mode: DATA.id, type: setup.type, rule: setup.rule, speed: setup.speed, myTeam: myIdx, auto: false,
    teams, owner: DATA.teams.map((_, i) => i), matchNo: 0, log: [], goals: {}, nextPid: pid, over: false,
    round: 1, pool: null, next: [], pairs: [], champion: null
  };
  if (G.type === 'kupa') { G.pool = teams.map(t => t.i); G.roundSize = G.pool.length; }
  assignColors(teams);
  save();
  enterGame();
}
function save() { if (G) store.set(SAVE_KEY, G); }
// haritada birbirine benzeyen renkleri ayrıştır
function hexToRgb(h) { h = (h || '#888').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) || 0); }
function rgbToHex(c) { return '#' + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
function rgbToHsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h * 360, s, l]; }
function hslToRgb([h, s, l]) { h = ((h % 360) + 360) % 360 / 360; const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }
function cdist(a, b) { const x = hexToRgb(a), y = hexToRgb(b); const rm = (x[0] + y[0]) / 2; return Math.sqrt((2 + rm / 256) * (x[0] - y[0]) ** 2 + 4 * (x[1] - y[1]) ** 2 + (2 + (255 - rm) / 256) * (x[2] - y[2]) ** 2); }
function assignColors(teams) {
  const used = [];
  const order = [...teams].sort((a, b) => teamRatings(b).all - teamRatings(a).all);
  for (const t of order) {
    const [h, s, l] = rgbToHsl(hexToRgb(t.c1));
    const v = [t.c1, t.c2];
    for (const dh of [0, 22, -22, 44, -44, 70, -70, 100, -100, 140, 180]) for (const nl of [l, clamp(l + .18, .15, .85), clamp(l - .18, .15, .85)]) v.push(rgbToHex(hslToRgb([h + dh, Math.max(s, .45), nl])));
    let best = v[0], bd = -1;
    for (const c of v) {
      const d = used.length ? Math.min(...used.map(u => cdist(u, c))) : 999;
      const lc = rgbToHsl(hexToRgb(c))[2];
      const pen = (c === t.c1 ? 25 : c === t.c2 ? 10 : 0) - (lc > .92 || lc < .06 ? 40 : 0);
      if (d >= 95) { best = c; bd = 999; break; }
      if (d + pen > bd) { bd = d + pen; best = c; }
    }
    t.col = best; used.push(best);
  }
}

function pickXI(team) {
  const used = new Set(); team.slots = [];
  const best = (filter) => team.players.filter(p => !used.has(p.id) && filter(p)).sort((a, b) => b.ovr - a.ovr)[0];
  for (const line of SLOTS) {
    let p = best(p => p.line === line);
    if (!p) p = line === 'GK' ? best(() => true) : best(p => p.line !== 'GK');
    if (!p) { p = academy(team, line); }
    used.add(p.id); team.slots.push({ line, pid: p.id });
  }
}
function academy(team, line) {
  team.acad++;
  const p = { id: G ? G.nextPid++ : 900000 + Math.floor(R() * 99999), n: `Altyapı Oyuncusu ${team.acad}`, pos: line === 'GK' ? 'GK' : line === 'DEF' ? 'CB' : line === 'MID' ? 'CM' : 'ST', ovr: 52, age: 18, nat: '', est: 1, line, orig: team.i, acad: 1 };
  team.players.push(p);
  return p;
}
const P = (team, id) => team.players.find(p => p.id === id);
const xiPlayers = team => team.slots.map(s => P(team, s.pid)).filter(Boolean);
function benchPlayers(team) { const ids = new Set(team.slots.map(s => s.pid)); return team.players.filter(p => !ids.has(p.id)).sort((a, b) => b.ovr - a.ovr); }
function teamRatings(team) {
  const xi = team.slots.map(s => ({ line: s.line, p: P(team, s.pid) })).filter(x => x.p);
  const avg = l => { const a = xi.filter(x => x.line === l).map(x => x.p.ovr); return a.length ? a.reduce((s, v) => s + v, 0) / a.length : 50; };
  const gk = avg('GK'), def = avg('DEF'), mid = avg('MID'), att = avg('FWD');
  const all = xi.reduce((s, x) => s + x.p.ovr, 0) / Math.max(1, xi.length);
  return { gk, def, mid, att, all, A: .55 * att + .33 * mid + .12 * def, D: .5 * def + .3 * gk + .2 * mid };
}
function removePlayer(team, pid) {
  const slot = team.slots.find(s => s.pid === pid);
  team.players = team.players.filter(p => p.id !== pid);
  if (slot) {
    const bench = benchPlayers(team);
    let rep = bench.find(p => p.line === slot.line) || (slot.line === 'GK' ? bench[0] : bench.find(p => p.line !== 'GK')) || bench[0];
    if (!rep) rep = academy(team, slot.line);
    slot.pid = rep.id;
  }
  while (team.players.length < 11) academy(team, 'MID');
}
// kaybedenin en iyi oyuncusu kazanana geçer
function transferBest(loser, winner) {
  const best = [...loser.players].sort((a, b) => b.ovr - a.ovr)[0];
  if (!best) return null;
  removePlayer(loser, best.id);
  const p = { ...best, from: loser.i };
  winner.players.push(p);
  const sameLine = winner.slots.filter(s => s.line === p.line);
  let res = { name: p.n, ovr: p.ovr, pos: p.pos, from: loser.i, to: winner.i, xi: false, out: null, outOvr: null };
  if (sameLine.length) {
    const weakest = sameLine.map(s => ({ s, q: P(winner, s.pid) })).sort((a, b) => (a.q ? a.q.ovr : 0) - (b.q ? b.q.ovr : 0))[0];
    if (!weakest.q || p.ovr > weakest.q.ovr) {
      res.xi = true; res.out = weakest.q ? weakest.q.n : null; res.outOvr = weakest.q ? weakest.q.ovr : null;
      weakest.s.pid = p.id;
    }
  }
  return res;
}

// ---------- oyun ekranı ----------
function enterGame() {
  show('game');
  $('#g-flag').textContent = DATA.flag;
  $('#g-name').textContent = G.type === 'kupa' ? (DATA.id === 'ucl' ? 'Şampiyonlar Ligi' : DATA.cup) : (DATA.id === 'ucl' ? 'Şampiyonlar Ligi · Avrupa fethi' : DATA.name + ' · Fetih');
  $('#g-speed').value = G.speed;
  $('#g-auto').checked = false; G.auto = false;
  buildMap();
  updateMap();
  wheel.setItems([]);
  $('#wheel-label').textContent = '—';
  $('#vs-row').innerHTML = '';
  setWheelStep();
  renderTab();
  updateSub();
  $('#btn-spin').disabled = false;
  if (G.over) showChampion();
}
$('#g-speed').onchange = e => { G.speed = e.target.value; save(); };
$('#g-auto').onchange = e => { G.auto = e.target.checked; if (G.auto) loop(); };
$('#btn-menu').onclick = () => { stopAuto(); save(); show('home'); refreshResume(); };
function stopAuto() { if (G) { G.auto = false; } const a = $('#g-auto'); if (a) a.checked = false; }
function updateSub() {
  const alive = G.teams.filter(t => t.alive).length;
  let s = `· ${alive} takım ayakta · ${G.matchNo} maç`;
  if (G.type === 'kupa') s = `· ${roundName(G.roundSize)} · ${alive} takım kaldı`;
  if (G.myTeam != null) s += ` · Takımın: ${G.teams[G.myTeam].name}${G.teams[G.myTeam].alive ? '' : ' (elendi)'}`;
  $('#g-sub').textContent = s;
}
function roundName(n) {
  if (n <= 2) return 'Final'; if (n <= 4) return 'Yarı final'; if (n <= 8) return 'Çeyrek final';
  if (n <= 16) return 'Son 16'; if (n <= 32) return 'Son 32'; if (n <= 64) return 'Son 64'; return n + ' takımlı tur';
}
function setWheelStep(t) {
  $('#wheel-step').textContent = t || (G.type === 'kupa' ? `${roundName(G.roundSize)} · kura çarkı` : '1. çark: saldıran takım');
}

// ---------- harita ----------
const SVGNS = 'http://www.w3.org/2000/svg';
let view = null;
function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function buildMap() {
  const svg = $('#map'); svg.innerHTML = '';
  const M = DATA.map;
  view = { x: 0, y: 0, w: M.W, h: M.H, W: M.W, H: M.H };
  setVB();
  const defs = el('defs', {}, svg);
  const cp = el('clipPath', { id: 'landclip' }, defs);
  el('path', { d: M.land, 'clip-rule': 'evenodd' }, cp);
  const mk = el('marker', { id: 'arrow', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
  el('path', { d: 'M0,0L10,5L0,10z', fill: '#fbbf24' }, mk);
  el('rect', { x: -2000, y: -2000, width: M.W + 4000, height: M.H + 4000, fill: 'transparent' }, svg);
  el('path', { d: M.ctx, class: 'ctx', 'fill-rule': 'evenodd' }, svg);
  const gl = el('g', { 'clip-path': 'url(#landclip)' }, svg);
  const cellG = el('g', {}, gl);
  M.cells.forEach((c, i) => {
    const p = el('path', { d: c.p, class: 'cell', 'data-i': i }, cellG);
    p.addEventListener('mousemove', ev => showTip(ev, i));
    p.addEventListener('mouseleave', hideTip);
    p.addEventListener('click', ev => { if (!dragMoved) showTeam(G.owner[i]); });
  });
  const edgeG = el('g', {}, gl);
  M.edges.forEach(e => { el('path', { d: e[2], class: 'edge', 'data-a': e[0], 'data-b': e[1] }, edgeG); });
  el('path', { d: M.land, class: 'land-out', 'fill-rule': 'evenodd' }, svg);
  (M.insets || []).forEach(r => {
    el('rect', { x: r[0] - 4, y: r[1] - 4, width: r[2] + 8, height: r[3] + 8, rx: 6, class: 'inset-box' }, svg);
    const t = el('text', { x: r[0] - 2, y: r[1] - 8, class: 'inset-lbl' }, svg); t.textContent = r[4];
  });
  el('g', { id: 'hl-layer' }, svg);
  const bg = el('g', { id: 'badges' }, svg);
  M.cells.forEach((c, i) => {
    const g = el('g', { class: 'badge', transform: `translate(${c.x},${c.y})`, 'data-i': i }, bg);
    el('circle', { r: c.r }, g);
    el('text', {}, g);
    g.style.cursor = 'pointer';
    g.addEventListener('mousemove', ev => showTip(ev, i));
    g.addEventListener('mouseleave', hideTip);
    g.addEventListener('click', () => { if (!dragMoved) showTeam(G.owner[i]); });
  });
}
function updateMap() {
  const M = DATA.map;
  $$('#map .cell').forEach(p => { const t = G.teams[G.owner[+p.dataset.i]]; p.setAttribute('fill', t.col || t.c1 || '#666'); });
  $$('#map .edge').forEach(e => e.classList.toggle('border', G.owner[+e.dataset.a] !== G.owner[+e.dataset.b]));
  $$('#map .badge').forEach(g => {
    const i = +g.dataset.i, t = G.teams[G.owner[i]], c = M.cells[i];
    const [bg, fg] = crestColors(t);
    const circ = g.firstChild, tx = g.lastChild;
    circ.setAttribute('fill', bg);
    tx.setAttribute('fill', fg);
    const fs = c.r * (t.short.length >= 4 ? 0.62 : t.short.length === 3 ? 0.75 : 0.9);
    tx.setAttribute('font-size', fs.toFixed(1));
    tx.textContent = t.short;
    g.classList.toggle('cap', G.owner[i] === i);
    if (G.myTeam != null && G.owner[i] === G.myTeam) circ.setAttribute('stroke', '#22c55e'), circ.setAttribute('stroke-width', '2.5');
    else circ.removeAttribute('stroke'), circ.removeAttribute('stroke-width');
  });
}
function setVB() { $('#map').setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`); }
function zoomAt(f, cx, cy) {
  const nw = clamp(view.w * f, view.W / 12, view.W * 1.3);
  const k = nw / view.w;
  view.x = cx - (cx - view.x) * k; view.y = cy - (cy - view.y) * k;
  view.w = nw; view.h = view.h * k; setVB();
}
function svgPoint(ev) {
  const svg = $('#map'); const r = svg.getBoundingClientRect();
  // preserveAspectRatio xMidYMid meet
  const s = Math.min(r.width / view.w, r.height / view.h);
  const ox = (r.width - view.w * s) / 2, oy = (r.height - view.h * s) / 2;
  return { x: view.x + (ev.clientX - r.left - ox) / s, y: view.y + (ev.clientY - r.top - oy) / s, s };
}
let dragMoved = false;
(function mapInteractions() {
  const svg = $('#map');
  svg.addEventListener('wheel', ev => { ev.preventDefault(); const p = svgPoint(ev); zoomAt(ev.deltaY > 0 ? 1.15 : 1 / 1.15, p.x, p.y); }, { passive: false });
  const pts = new Map(); let last = null, pinch = null;
  svg.addEventListener('pointerdown', ev => { pts.set(ev.pointerId, ev); dragMoved = false; last = ev; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } });
  window.addEventListener('pointermove', ev => {
    if (!pts.has(ev.pointerId)) return;
    pts.set(ev.pointerId, ev);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinch) { const mid = { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }; const p = svgPoint(mid); zoomAt(pinch / d, p.x, p.y); }
      pinch = d; dragMoved = true; return;
    }
    if (!last) return;
    const dx = ev.clientX - last.clientX, dy = ev.clientY - last.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true;
    if (dragMoved) {
      svg.classList.add('drag');
      const s = svgPoint(ev).s; view.x -= dx / s; view.y -= dy / s; setVB(); last = ev; hideTip();
    }
  });
  const up = ev => { pts.delete(ev.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { last = null; svg.classList.remove('drag'); } };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  $('#z-in').onclick = () => zoomAt(1 / 1.4, view.x + view.w / 2, view.y + view.h / 2);
  $('#z-out').onclick = () => zoomAt(1.4, view.x + view.w / 2, view.y + view.h / 2);
  $('#z-reset').onclick = () => { view.x = 0; view.y = 0; view.w = view.W; view.h = view.H; setVB(); };
})();
function showTip(ev, i) {
  const tip = $('#tip'), box = $('#map-box').getBoundingClientRect();
  const region = DATA.teams[i], owner = G.teams[G.owner[i]];
  const r = teamRatings(owner);
  const cells = G.owner.filter(o => o === owner.i).length;
  tip.innerHTML = `<b>${esc(region.city)}</b> bölgesi <span class="muted">(${esc(region.name)})</span><br>
    Sahibi: <b>${esc(owner.name)}</b><br><span class="muted">${cells} bölge · İlk 11: ${r.all.toFixed(1)}</span>`;
  tip.classList.remove('hidden');
  let x = ev.clientX - box.left + 14, y = ev.clientY - box.top + 14;
  if (x + 250 > box.width) x -= 270;
  if (y + 90 > box.height) y -= 100;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
function hideTip() { $('#tip').classList.add('hidden'); }
function highlight(cellA, cellB) {
  const L = $('#hl-layer'); L.innerHTML = '';
  if (cellA == null) return;
  const M = DATA.map;
  const a = M.cells[cellA];
  el('path', { d: a.p, class: 'hl', 'clip-path': 'url(#landclip)' }, L);
  if (cellB != null) {
    const b = M.cells[cellB];
    el('path', { d: b.p, class: 'hl b', 'clip-path': 'url(#landclip)' }, L);
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    const sx = a.x + dx / d * a.r, sy = a.y + dy / d * a.r, ex = b.x - dx / d * (b.r + 3), ey = b.y - dy / d * (b.r + 3);
    const mx = (sx + ex) / 2 - dy * .15, my = (sy + ey) / 2 + dx * .15;
    el('path', { d: `M${sx},${sy}Q${mx},${my} ${ex},${ey}`, class: 'atk' }, L);
  }
}
function banner(txt, ms = 2500) {
  const b = $('#map-banner'); b.innerHTML = txt; b.classList.remove('hidden');
  clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.add('hidden'), ms);
}

// ---------- çark ----------
const wheel = (() => {
  const cv = $('#wheel'), ctx = cv.getContext('2d');
  let items = [], rot = 0;
  function draw() {
    const W = cv.width, c = W / 2, r = c - 6;
    ctx.clearRect(0, 0, W, W);
    if (!items.length) {
      ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fillStyle = '#16273f'; ctx.fill();
      ctx.fillStyle = '#8aa0bd'; ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Çarkı çevir', c, c); return;
    }
    const n = items.length, seg = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = rot + i * seg - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, r, a0, a0 + seg); ctx.closePath();
      const [bg, fg] = crestColors(items[i]);
      ctx.fillStyle = bg; ctx.fill();
      ctx.strokeStyle = '#0008'; ctx.lineWidth = n > 60 ? 1 : 2; ctx.stroke();
      if (n <= 48) {
        ctx.save(); ctx.translate(c, c); ctx.rotate(a0 + seg / 2);
        ctx.fillStyle = fg; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        const fs = clamp(seg * r * .55, 12, 30);
        ctx.font = `900 ${fs}px system-ui`;
        ctx.fillText(n <= 12 ? items[i].name.slice(0, 14) : items[i].short, r - 12, 0);
        ctx.restore();
      }
    }
    ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.lineWidth = 8; ctx.strokeStyle = '#0b1626'; ctx.stroke();
    ctx.beginPath(); ctx.arc(c, c, 34, 0, 7); ctx.fillStyle = '#0b1626'; ctx.fill();
    ctx.beginPath(); ctx.arc(c, c, 24, 0, 7); ctx.fillStyle = '#fbbf24'; ctx.fill();
  }
  function under() {
    const n = items.length; if (!n) return null;
    const seg = Math.PI * 2 / n;
    let a = (-rot) % (Math.PI * 2); if (a < 0) a += Math.PI * 2;
    return items[Math.floor(a / seg) % n];
  }
  return {
    setItems(a) { items = a; draw(); },
    spin(a, target, dur) {
      items = a; const n = a.length, seg = Math.PI * 2 / n;
      const idx = a.indexOf(target);
      const jitter = (R() * .7 + .15) * seg;
      const want = -(idx * seg + jitter);
      let base = rot - (rot % (Math.PI * 2));
      let end = base + want - Math.PI * 2 * (dur ? Math.round(3 + dur / 900) : 0);
      while (end > rot - (dur ? Math.PI * 4 : 0)) end -= Math.PI * 2;
      if (!dur) { rot = end; draw(); $('#wheel-label').innerHTML = labelFor(target); return Promise.resolve(target); }
      const start = rot, t0 = performance.now();
      return new Promise(res => {
        let lastU = null;
        function f(now) {
          const t = clamp((now - t0) / dur, 0, 1);
          const e = 1 - Math.pow(1 - t, 4);
          rot = start + (end - start) * e; draw();
          const u = under(); if (u !== lastU) { lastU = u; $('#wheel-label').innerHTML = labelFor(u); }
          if (t < 1) requestAnimationFrame(f); else { $('#wheel-label').innerHTML = labelFor(target); res(target); }
        }
        requestAnimationFrame(f);
      });
    }
  };
})();
function labelFor(t) { return t ? `<span class="chip">${crestHTML(t, 'sm')} ${esc(t.name)}</span>` : '—'; }

// ---------- akış ----------
let busy = false;
$('#btn-spin').onclick = () => { if (!busy) step(); };
let looping = false;
async function loop() {
  if (looping) return; looping = true;
  try {
    while (G && G.auto && !G.over) {
      if (busy) { await sleep(200); continue; }
      await step();
      if (!G || !G.auto || G.over) break;
      await sleep(SPEED[G.speed].pause);
    }
  } finally { looping = false; }
}
async function step() {
  if (busy || !G || G.over) return;
  busy = true; $('#btn-spin').disabled = true;
  try {
    if (G.type === 'kupa') await cupStep(); else await conquestStep();
  } catch (e) { console.error(e); }
  busy = false;
  if (G && !G.over) $('#btn-spin').disabled = false;
}
function neighborsOf(ti) {
  const M = DATA.map, set = new Set();
  G.owner.forEach((o, ci) => { if (o === ti) M.cells[ci].nb.forEach(nb => { const on = G.owner[nb]; if (on !== ti) set.add(on); }); });
  return [...set].map(i => G.teams[i]);
}
async function conquestStep() {
  const sp = SPEED[G.speed];
  const alive = G.teams.filter(t => t.alive);
  if (alive.length <= 1) return finish(alive[0]);
  setWheelStep('1. çark: saldıran takım');
  $('#vs-row').innerHTML = '';
  highlight(null);
  const A = pick(alive);
  await wheel.spin(alive, A, sp.wheel);
  const nbs = neighborsOf(A.i);
  if (!nbs.length) return;
  focusTeam(A.i);
  $('#vs-row').innerHTML = `${labelFor(A)} <span class="vs">⚔️</span> <span class="muted">?</span>`;
  await sleep(sp.pause * .6);
  setWheelStep(`2. çark: ${A.name} kime saldıracak? (komşular)`);
  const B = pick(nbs);
  await wheel.spin(nbs, B, sp.wheel * .8);
  // çekişilen bölgeler
  const M = DATA.map;
  const pairs = [];
  G.owner.forEach((o, ci) => { if (o === B.i) M.cells[ci].nb.forEach(n => { if (G.owner[n] === A.i) pairs.push([n, ci]); }); });
  const [cellA, cellB] = pick(pairs);
  highlight(cellA, cellB);
  $('#vs-row').innerHTML = `${labelFor(A)} <span class="vs">⚔️</span> ${labelFor(B)}`;
  banner(`${esc(A.name)} → ${esc(DATA.teams[cellB].city)} (${esc(B.name)})`, 2500);
  await sleep(sp.pause * .7);
  // ev sahibi: savunan takım
  const res = simulate(B, A, { knockout: true, comp: `${DATA.id === 'ucl' ? 'Şampiyonlar Ligi' : DATA.name} · Fetih maçı #${G.matchNo + 1} · ${DATA.teams[cellB].city}` });
  const W = res.winner === 'h' ? B : A, Lz = W === A ? B : A;
  // fetih
  const lostCells = [];
  if (G.rule === 'hepsi') { G.owner.forEach((o, ci) => { if (o === Lz.i) { G.owner[ci] = W.i; lostCells.push(ci); } }); }
  else { const c = W === A ? cellB : cellA; G.owner[c] = W.i; lostCells.push(c); }
  const elim = !G.owner.includes(Lz.i);
  if (elim) { Lz.alive = false; Lz.elimBy = W.i; }
  const tr = transferBest(Lz, W);
  record(res, B, A, W, Lz, tr, { cells: lostCells, elim });
  await playMatch(res, B, A, tr, elim ? Lz : null, lostCells);
  updateMap(); highlight(null);
  if (elim) banner(`💥 ${esc(Lz.name)} haritadan silindi!`, 2600);
  afterMatch();
  const left = G.teams.filter(t => t.alive);
  if (left.length === 1) finish(left[0]);
}
async function cupStep() {
  const sp = SPEED[G.speed];
  if (!G.pool.length) { nextRound(); }
  if (G.over) return;
  const pool = G.pool.map(i => G.teams[i]);
  setWheelStep(`${roundName(G.roundSize)} · 1. kura: takım`);
  $('#vs-row').innerHTML = ''; highlight(null);
  const A = pick(pool);
  await wheel.spin(pool, A, sp.wheel);
  G.pool = G.pool.filter(i => i !== A.i);
  if (!G.pool.length) {
    G.next.push(A.i); G.pairs.push({ a: A.i, b: null });
    banner(`${esc(A.name)} rakipsiz kaldı, bay geçerek tur atladı`, 2500);
    $('#vs-row').innerHTML = `${labelFor(A)} <span class="muted">bay geçti</span>`;
    save(); renderTab(); updateSub();
    await sleep(sp.pause);
    if (!G.pool.length) nextRound();
    return;
  }
  focusTeam(A.i);
  $('#vs-row').innerHTML = `${labelFor(A)} <span class="vs">⚔️</span> <span class="muted">?</span>`;
  await sleep(sp.pause * .5);
  setWheelStep(`${roundName(G.roundSize)} · 2. kura: rakip`);
  const rest = G.pool.map(i => G.teams[i]);
  const B = pick(rest);
  await wheel.spin(rest, B, sp.wheel * .8);
  G.pool = G.pool.filter(i => i !== B.i);
  const ca = G.owner.indexOf(A.i), cb = G.owner.indexOf(B.i);
  highlight(ca, cb);
  $('#vs-row').innerHTML = `${labelFor(A)} <span class="vs">⚔️</span> ${labelFor(B)}`;
  await sleep(sp.pause * .6);
  const comp = DATA.id === 'ucl' ? 'Şampiyonlar Ligi' : DATA.cup;
  const res = simulate(A, B, { knockout: true, comp: `${comp} · ${roundName(G.roundSize)}` });
  const W = res.winner === 'h' ? A : B, Lz = W === A ? B : A;
  const lostCells = [];
  G.owner.forEach((o, ci) => { if (o === Lz.i) { G.owner[ci] = W.i; lostCells.push(ci); } });
  Lz.alive = false; Lz.elimBy = W.i;
  G.next.push(W.i);
  const tr = transferBest(Lz, W);
  G.pairs.push({ a: A.i, b: B.i, sa: res.score[0], sb: res.score[1], pens: res.pens ? [res.pens.h, res.pens.a] : null, w: W.i });
  record(res, A, B, W, Lz, tr, { cells: lostCells, elim: true });
  await playMatch(res, A, B, tr, Lz, lostCells);
  updateMap(); highlight(null);
  afterMatch();
  if (!G.pool.length) nextRound();
}
function nextRound() {
  if (G.next.length === 1 && !G.pool.length) { return finish(G.teams[G.next[0]]); }
  if (G.pool.length) return;
  G.pool = G.next; G.next = []; G.pairs = []; G.round++; G.roundSize = G.pool.length;
  if (G.pool.length === 1) return finish(G.teams[G.pool[0]]);
  setWheelStep(); updateSub(); renderTab(); save();
  banner(`🏁 ${roundName(G.roundSize)} başlıyor!`, 2200);
}
function focusTeam() { }
function record(res, H, A, W, L, tr, extra) {
  G.matchNo++;
  const item = {
    no: G.matchNo, h: H.i, a: A.i, sh: res.score[0], sa: res.score[1], et: res.et, pens: res.pens ? [res.pens.h, res.pens.a] : null,
    w: W.i, l: L.i, sum: res.summary, tr, elim: extra.elim, cells: extra.cells.length, comp: res.comp,
    ev: res.events.filter(e => e.k === 'goal' || e.k === 'red' || e.k === 'penmiss').map(e => [e.m, e.icon, e.text])
  };
  G.log.unshift(item); if (G.log.length > 300) G.log.length = 300;
  H.gf += res.score[0]; H.ga += res.score[1]; A.gf += res.score[1]; A.ga += res.score[0];
  if (res.score[0] === res.score[1]) { H.d++; A.d++; }
  W.w++; L.l++;
  for (const e of res.events) {
    if (e.k === 'goal' && e.scorer && !e.og) {
      const key = e.scorer.n + '|' + e.team;
      const g = G.goals[key] || (G.goals[key] = { n: e.scorer.n, t: e.team, g: 0, a: 0 }); g.g++;
    }
    if (e.k === 'goal' && e.assist) {
      const key = e.assist.n + '|' + e.team;
      const g = G.goals[key] || (G.goals[key] = { n: e.assist.n, t: e.team, g: 0, a: 0 }); g.a++;
    }
  }
}
function afterMatch() { renderTab(); updateSub(); save(); }
function finish(team) {
  if (!team) return;
  G.over = true; G.champion = team.i; G.auto = false; $('#g-auto').checked = false;
  $('#btn-spin').disabled = true;
  save(); store.del(SAVE_KEY);
  updateSub(); renderTab();
  showChampion();
}
function showChampion() {
  const t = G.teams[G.champion];
  const mine = G.myTeam === t.i;
  const r = teamRatings(t);
  openInfo(`<div class="champ"><div class="trophy">🏆</div>
    <div style="display:flex;justify-content:center;margin:6px 0">${crestHTML(t, 'lg')}</div>
    <h2>${esc(t.name)} şampiyon!</h2>
    <p class="muted">${G.type === 'kupa' ? (DATA.id === 'ucl' ? 'Şampiyonlar Ligi' : DATA.cup) + ' kupasını kaldırdı' : 'Haritanın tamamını fethetti'} · ${G.matchNo} maç oynandı</p>
    ${mine ? '<p style="color:#86efac;font-weight:800">Senin takımın kazandı! 🎉</p>' : (G.myTeam != null ? `<p class="muted">Senin takımın ${esc(G.teams[G.myTeam].name)} bu kez olmadı.</p>` : '')}
    <p>Galibiyet: <b>${t.w}</b> · Beraberlik: <b>${t.d}</b> · Yenilgi: <b>${t.l}</b> · Gol: <b>${t.gf}-${t.ga}</b> · Son ilk 11: <b>${r.all.toFixed(1)}</b></p>
    <div style="display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap">
      <button class="btn" id="ch-squad">Şampiyon kadro</button>
      <button class="btn primary" id="ch-again">Yeniden oyna</button>
    </div></div>`);
  confetti();
  $('#ch-squad').onclick = () => showTeam(t.i);
  $('#ch-again').onclick = () => { closeInfo(); openSetup(DATA.id, G.type); };
}

// ---------- maç simülasyonu ----------
const T = {
  goalA: [
    '{a} ortaladı, {p} kafayı vurdu ve top ağlarda!',
    '{a} ara pası attı, {p} kaleciyle karşı karşıya kaldı ve affetmedi!',
    '{a} geriye çevirdi, {p} tek vuruşla topu filelere gönderdi!',
    'Hızlı hücum! {a} çizgiye indi, {p} arka direkte tamamladı!',
    '{a} pasıyla topla buluşan {p} plase vuruşla uzak köşeyi buldu!',
    'Korner! {a} kullandı, {p} yükseldi ve kafayla golü attı!',
    '{a} ile duvar pası yapan {p} ceza sahasına girdi ve ağları sarstı!',
    'Kontra atak! {a} topu taşıdı, {p} soğukkanlı bitirdi!'
  ],
  goal: [
    '{p} ceza sahası dışından füzeyi ateşledi, top doksanda!',
    '{p} iki rakibini çalımladı ve topu ağlara yolladı!',
    '{p} serbest vuruştan topu barajın üzerinden ağlara gönderdi!',
    'Karambolde top {p} önünde kaldı, gol!',
    '{p} kalecinin elinden dönen topu tamamladı!',
    '{p} yaptığı solo akınla takımını öne taşıyan golü attı!'
  ],
  penAward: ['Penaltı! {f} ceza sahasında yerde kaldı, hakem beyaz noktayı gösterdi.', 'VAR incelemesi sonrası penaltı! Elle oynama var.', 'Penaltı kararı! {f} ceza sahasında indirildi.'],
  penGoal: ['{p} penaltıda kaleciyi ters köşeye yatırdı, gol!', '{p} penaltıyı orta direğin üstüne çaktı, gol!', '{p} beyaz noktadan hata yapmadı!'],
  penMiss: ['{gk} uzandı ve {p} tarafından kullanılan penaltıyı kurtardı!', '{p} penaltıda topu dışarı gönderdi!', '{p} penaltıda direğe nişan aldı, top dışarıda!'],
  og: ['Talihsiz an! {p} topu kendi kalesine gönderdi.', 'Kendi kalesine gol! {p} uzaklaştırmak isterken topu ağlara yolladı.'],
  var: ['{p} golü attı ama VAR ofsayt gerekçesiyle golü iptal etti!', '{p} topu ağlara gönderdi, ancak öncesinde faul var: gol geçersiz!'],
  yellow: ['{p} sert müdahalesi nedeniyle sarı kart gördü.', '{p} itirazdan sarı kart gördü.', '{p} taktik faul yaptı, sarı kart.', 'Hakem {p} oyuncusuna sarı kartını gösterdi.'],
  red2: ['{p} ikinci sarı karttan kırmızı kart gördü! {t} 10 kişi kaldı.'],
  red: ['{p} son adam pozisyonunda faul yaptı, direkt kırmızı kart!', '{p} çok sert girdi, hakem direkt kırmızı kartı çıkardı!'],
  save: ['{gk} {p} tarafından çekilen şutta müthiş bir kurtarış yaptı!', '{p} kafayı vurdu, {gk} gole izin vermedi!', '{gk} bire birde {p} karşısında kalesini gole kapattı!'],
  post: ['{p} tarafından çekilen şut direkten döndü!', '{p} vurdu, top üst direğe çarptı!'],
  miss: ['{p} boş pozisyonda topu auta gönderdi!', '{p} net pozisyonu kaçırdı, inanılmaz!', '{p} kafayı vurdu ama top az farkla dışarıda.'],
  inj: ['{p} sakatlandı ve oyuna devam edemedi, yerine {s} girdi.'],
  sub: ['Oyuncu değişikliği: {s} oyuna girdi, {p} kenara geldi.']
};
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] != null ? esc(o[k]) : '');

function simulate(H, A, opts = {}) {
  const rH = teamRatings(H), rA = teamRatings(A);
  const base = 1.32;
  let lH = base * Math.exp(.068 * (rH.A - rA.D)) * 1.1 - .08;
  let lA = base * Math.exp(.068 * (rA.A - rH.D)) / 1.05 - .08;
  lH = clamp(lH, .15, 4.3); lA = clamp(lA, .12, 4.0);
  const S = {
    h: { team: H, on: xiPlayers(H).map(p => ({ ...p })), bench: benchPlayers(H).map(p => ({ ...p })), lam: lH, reds: 0, yel: new Set(), subs: 0, cameOn: new Set(), r: rH },
    a: { team: A, on: xiPlayers(A).map(p => ({ ...p })), bench: benchPlayers(A).map(p => ({ ...p })), lam: lA, reds: 0, yel: new Set(), subs: 0, cameOn: new Set(), r: rA }
  };
  const score = { h: 0, a: 0 };
  const events = [];
  const st = { h: { shots: 0, on: 0, corners: 0, yel: 0, red: 0, fouls: 0 }, a: { shots: 0, on: 0, corners: 0, yel: 0, red: 0, fouls: 0 } };
  const contrib = {}; // pid -> puan
  const addC = (p, v) => { if (p) contrib[p.id] = (contrib[p.id] || 0) + v; };
  const other = s => s === 'h' ? 'a' : 'h';
  const gkOf = s => S[s].on.find(p => p.line === 'GK') || S[s].on[0];
  const scorerW = p => ({ ST: 6, CF: 6, LW: 4.5, RW: 4.5, CAM: 3.5, LM: 3, RM: 3, CM: 1.8, CDM: 1.1, LB: .8, RB: .8, LWB: .9, RWB: .9, CB: .7, GK: .01 }[p.pos] || 1) * Math.pow(Math.max(1, p.ovr - 45), 1.3);
  const assistW = p => ({ CAM: 5, LM: 4.5, RM: 4.5, LW: 4.5, RW: 4.5, CM: 3.5, ST: 3, CF: 3, CDM: 1.5, LB: 2.5, RB: 2.5, LWB: 2.8, RWB: 2.8, CB: .8, GK: .1 }[p.pos] || 1) * Math.pow(Math.max(1, p.ovr - 45), 1.2);
  const cardW = p => ({ CB: 3, CDM: 3, LB: 2, RB: 2, CM: 2, GK: .3 }[p.pos] || 1);
  const outfield = s => S[s].on.filter(p => p.line !== 'GK');
  const ml = (m, extra) => extra ? `${m}+${extra}'` : `${m}'`;
  const push = (m, side, k, icon, text, x = {}) => events.push({ m, side, k, icon, text, score: [score.h, score.a], ...x });
  let fluff = 0;
  const usedTxt = new Set();

  function minute(m, label, factor = 1) {
    for (const s of ['h', 'a']) {
      const o = other(s), me = S[s];
      const redMul = Math.pow(.78, me.reds) * Math.pow(1.12, S[o].reds);
      let late = 1;
      if (m >= 80 && score[s] < score[o]) late = 1.18;
      const pGoal = me.lam / 90 * redMul * late * factor;
      const r = R();
      if (r < pGoal) {
        st[s].shots++; st[s].on++;
        if (R() < .04) { // VAR iptal
          const p = wpick(outfield(s), scorerW);
          push(label, s, 'var', '🖥️', fill(pick(T.var), { p: p.n }));
          continue;
        }
        if (R() < .03) { // kendi kalesine
          const p = wpick(S[o].on.filter(x => x.line === 'DEF').length ? S[o].on.filter(x => x.line === 'DEF') : outfield(o), () => 1);
          score[s]++;
          push(label, s, 'goal', '⚽', fill(pick(T.og), { p: p.n }), { scorer: p, og: true, team: S[s].team.i });
          addC(p, -1);
          continue;
        }
        const p = wpick(outfield(s), scorerW);
        let a = null;
        if (R() < .82) { const cands = S[s].on.filter(x => x.id !== p.id && x.line !== 'GK'); if (cands.length) a = wpick(cands, assistW); }
        score[s]++;
        const txt = a ? fill(pick(T.goalA), { p: p.n, a: a.n }) : fill(pick(T.goal), { p: p.n });
        push(label, s, 'goal', '⚽', txt, { scorer: p, assist: a, team: S[s].team.i });
        addC(p, 3); addC(a, 2);
        continue;
      }
      // penaltı
      if (R() < .0013 * factor * redMul) {
        const f = wpick(outfield(s), scorerW);
        st[s].shots++;
        push(label, s, 'pen', '🎯', fill(pick(T.penAward), { f: f.n }));
        const taker = outfield(s).sort((x, y) => scorerW(y) - scorerW(x))[0];
        const gk = gkOf(o);
        const prob = clamp(.76 + (taker.ovr - 75) * .006 - (gk.ovr - 75) * .005, .6, .9);
        if (R() < prob) {
          score[s]++; st[s].on++;
          push(label, s, 'goal', '⚽', fill(pick(T.penGoal), { p: taker.n }) + ' <span class="muted">(P)</span>', { scorer: taker, pen: true, team: S[s].team.i });
          addC(taker, 3);
        } else {
          push(label, s, 'penmiss', '❌', fill(pick(T.penMiss), { p: taker.n, gk: gk.n }));
          addC(gk, 2.5); addC(taker, -1);
        }
        // faul yapan savunmacıya kart ihtimali
        if (R() < .35 && outfield(o).length >= 8) { const d = wpick(outfield(o), cardW); card(label, o, d); }
        continue;
      }
      // kartlar
      if (outfield(s).length < 8) { /* çok eksik kaldı */ }
      else if (R() < .021 * factor) { const p = wpick(outfield(s), cardW); card(label, s, p); }
      else if (R() < .0007 * factor) {
        const p = wpick(outfield(s), cardW);
        sendOff(label, s, p, pick(T.red), '🟥');
      }
      // renk: kurtarış, direk, kaçan pozisyon
      if (fluff < 9 && R() < .03 * factor * (me.lam / 1.4)) {
        fluff++; st[s].shots++;
        const p = wpick(outfield(s), scorerW), gk = gkOf(o);
        const kind = R();
        const k = kind < .45 ? 'save' : kind < .65 ? 'post' : 'miss';
        let txt = null;
        for (let tries = 0; tries < 4 && !txt; tries++) { const c = fill(pick(T[k]), { p: p.n, gk: gk.n }); if (!usedTxt.has(c)) txt = c; }
        if (txt) {
          usedTxt.add(txt);
          if (k === 'save') { st[s].on++; addC(gk, .6); }
          push(label, s, k, k === 'save' ? '🧤' : k === 'post' ? '🥅' : '😱', txt);
        }
      } else if (R() < .12 * factor) { st[s].shots++; if (R() < .35) st[s].on++; }
      if (R() < .055 * factor) st[s].corners++;
      if (R() < .14 * factor) st[s].fouls++;
      // sakatlık
      if (R() < .0016 * factor) {
        const p = pick(outfield(s)); const rep = subFor(s, p);
        if (rep) push(label, s, 'inj', '🚑', fill(pick(T.inj), { p: p.n, s: rep.n }));
      }
    }
  }
  function card(label, s, p) {
    st[s].fouls++;
    if (S[s].yel.has(p.id) && R() < .7) { const alt = outfield(s).filter(x => !S[s].yel.has(x.id)); if (alt.length) p = wpick(alt, cardW); }
    if (S[s].yel.has(p.id)) { sendOff(label, s, p, pick(T.red2), '🟨🟥'); return; }
    S[s].yel.add(p.id); st[s].yel++;
    push(label, s, 'yellow', '🟨', fill(pick(T.yellow), { p: p.n }));
    addC(p, -.3);
  }
  function sendOff(label, s, p, tpl, icon) {
    S[s].on = S[s].on.filter(x => x.id !== p.id); S[s].reds++; st[s].red++;
    push(label, s, 'red', icon, fill(tpl, { p: p.n, t: S[s].team.name }), { player: p });
    addC(p, -3);
  }
  function subFor(s, p) {
    const me = S[s];
    if (me.subs >= 5 || !me.bench.length) return null;
    const rep = me.bench.find(b => b.line === p.line && !b.acad) || me.bench.find(b => b.line !== 'GK');
    if (!rep) return null;
    me.bench = me.bench.filter(b => b.id !== rep.id);
    me.on = me.on.map(x => x.id === p.id ? rep : x);
    me.subs++; me.cameOn.add(rep.id);
    return rep;
  }
  function doSubs(label, s) {
    const me = S[s], o = other(s);
    const n = 1 + Math.floor(R() * 2);
    for (let k = 0; k < n; k++) {
      let pool = outfield(s).filter(p => !me.cameOn.has(p.id));
      if (score[s] < score[o]) pool = pool.filter(p => p.line !== 'DEF').length ? pool.filter(p => p.line !== 'DEF') : pool;
      const out = pool.sort((x, y) => x.ovr - y.ovr)[Math.floor(R() * Math.min(3, pool.length))];
      if (!out) return;
      const rep = subFor(s, out);
      if (rep) push(label, s, 'sub', '🔄', fill(pick(T.sub), { p: out.n, s: rep.n }));
    }
  }

  const s1 = 1 + Math.floor(R() * 4), s2 = 2 + Math.floor(R() * 6);
  for (let m = 1; m <= 45; m++) minute(m, ml(m));
  for (let e = 1; e <= s1; e++) minute(45, ml(45, e));
  push('İY', null, 'info', '⏸️', `İlk yarı sona erdi: ${esc(H.name)} ${score.h}-${score.a} ${esc(A.name)}`);
  for (let m = 46; m <= 90; m++) {
    if (m === 60 || m === 72) { for (const s of ['h', 'a']) if (R() < .8) doSubs(ml(m), s); }
    minute(m, ml(m));
  }
  for (let e = 1; e <= s2; e++) minute(90, ml(90, e));
  let et = false, pens = null;
  const regular = [score.h, score.a];
  if (opts.knockout && score.h === score.a) {
    et = true;
    push('90\'', null, 'info', '⏱️', `Normal süre ${score.h}-${score.a} bitti. Uzatmalara gidiliyor!`);
    for (let m = 91; m <= 120; m++) { if (m === 106) push('105\'', null, 'info', '🔁', `Uzatmaların ilk yarısı bitti: ${score.h}-${score.a}`); minute(m, ml(m), .95); }
    if (score.h === score.a) {
      push('120\'', null, 'info', '🎯', 'Uzatmalarda da eşitlik bozulmadı. Seri penaltı atışları!');
      pens = shootout();
    }
  }
  function shootout() {
    const order = s => outfield(s).sort((x, y) => (scorerW(y) + y.ovr) - (scorerW(x) + x.ovr));
    const oh = order('h'), oa = order('a');
    const gh = gkOf('h'), ga = gkOf('a');
    const res = { h: 0, a: 0, seq: [] };
    const kick = (s, i) => {
      const list = s === 'h' ? oh : oa; const t = list[i % list.length]; const gk = s === 'h' ? ga : gh;
      const ok = R() < clamp(.75 + (t.ovr - 75) * .006 - (gk.ovr - 75) * .006, .55, .92);
      if (ok) res[s]++; else addC(gk, 1.2);
      res.seq.push({ s, n: t.n, ok, gk: gk.n });
    };
    for (let i = 0; i < 5; i++) {
      kick('h', i); if (res.h > res.a + (5 - i) || res.a > res.h + (5 - i - 1)) break;
      kick('a', i); if (res.h > res.a + (5 - i - 1) || res.a > res.h + (5 - i - 1)) break;
    }
    let i = 5;
    while (res.h === res.a) { kick('h', i); kick('a', i); i++; if (i > 40) { res.h++; break; } }
    return res;
  }
  let winner = null;
  if (pens) winner = pens.h > pens.a ? 'h' : 'a';
  else if (score.h !== score.a) winner = score.h > score.a ? 'h' : 'a';
  // geri dönüş tespiti
  let maxDef = { h: 0, a: 0 };
  for (const e of events) { if (e.k === 'goal') { maxDef.h = Math.max(maxDef.h, e.score[1] - e.score[0]); maxDef.a = Math.max(maxDef.a, e.score[0] - e.score[1]); } }
  // maçın adamı
  const allP = [...S.h.on, ...S.h.bench, ...S.a.on, ...S.a.bench, ...xiPlayers(H), ...xiPlayers(A)];
  const sideOf = id => (H.players.some(p => p.id === id) ? 'h' : 'a');
  for (const s of ['h', 'a']) if (score[other(s)] === 0) addC(gkOf(s), 1.5);
  let motm = null, best = -99;
  const seen = new Set();
  for (const p of allP) {
    if (seen.has(p.id)) continue; seen.add(p.id);
    const v = (contrib[p.id] || 0) + p.ovr / 100 + (winner && sideOf(p.id) === winner ? .8 : 0);
    if (v > best) { best = v; motm = p; }
  }
  // istatistik
  const poss = clamp(Math.round(50 + (rH.mid - rA.mid) * 1.3 + (R() * 8 - 4) + (S.a.reds - S.h.reds) * 5), 26, 74);
  for (const s of ['h', 'a']) { st[s].shots = Math.max(st[s].shots, score[s] + st[s].on); st[s].on = Math.max(st[s].on, score[s]); st[s].shots = Math.max(st[s].shots, st[s].on); }
  const res = { score: [score.h, score.a], regular, et, pens, winner, events, motm, poss, st, comp: opts.comp || '', maxDef, rH, rA };
  res.summary = summarize(res, H, A);
  return res;
}
function summarize(res, H, A) {
  const [sh, sa] = res.score;
  const W = res.winner === 'h' ? H : A, L = W === H ? A : H;
  const ws = res.winner === 'h' ? sh : sa, ls = res.winner === 'h' ? sa : sh;
  const parts = [];
  const rW = res.winner === 'h' ? res.rH : res.rA, rL = res.winner === 'h' ? res.rA : res.rH;
  const upset = rL.all - rW.all >= 4;
  if (res.pens) {
    parts.push(`${pick(['Nefes kesen maç', 'Gergin bir mücadele', 'Kader anı'])}: normal süre${res.et ? ' ve uzatmalar' : ''} <b>${sh}-${sa}</b> bitti, penaltılarda <b>${esc(W.name)}</b> ${res.winner === 'h' ? res.pens.h + '-' + res.pens.a : res.pens.a + '-' + res.pens.h} kazandı.`);
  } else if (res.et) {
    parts.push(`Normal süre ${res.regular[0]}-${res.regular[1]} bitti; uzatmalarda gelen gollerle <b>${esc(W.name)}</b> ${ws}-${ls} kazandı.`);
  } else {
    const d = ws - ls;
    const v = d >= 4 ? pick(['farklı kazandı', 'rakibini darmadağın etti', 'gol yağdırdı']) : d >= 2 ? pick(['net bir galibiyet aldı', 'rahat kazandı', 'üstünlüğünü skora yansıttı']) : pick(['kıl payı kazandı', 'zorlu maçtan galip çıktı', 'tek golle güldü']);
    parts.push(`<b>${esc(W.name)}</b> ${ws}-${ls} ${v}.`);
  }
  if (upset) parts.push(pick(['Büyük sürpriz! Kağıt üzerinde zayıf olan taraf kazandı.', 'Günün sürprizi: favori takım sahadan eli boş ayrıldı.']));
  const md = res.winner === 'h' ? res.maxDef.h : res.maxDef.a;
  if (md >= 2) parts.push(`${esc(W.name)} ${md} farklı geriden gelerek muhteşem bir geri dönüşe imza attı!`);
  else if (md === 1 && !res.pens) parts.push(`${esc(W.name)} geriye düştüğü maçta geri dönmeyi bildi.`);
  const goalsBy = side => res.events.filter(e => e.k === 'goal' && e.side === side).map(e => `${esc(e.og ? e.scorer.n + ' (k.k.)' : e.scorer.n)} ${e.m}${e.pen ? ' (P)' : ''}`);
  const gh = goalsBy('h'), ga = goalsBy('a');
  if (gh.length || ga.length) parts.push(`Goller: ${gh.length ? `<b>${esc(H.name)}</b>: ${gh.join(', ')}` : ''}${gh.length && ga.length ? ' · ' : ''}${ga.length ? `<b>${esc(A.name)}</b>: ${ga.join(', ')}` : ''}`);
  else if (!res.pens) parts.push('Gol sesi çıkmadı.');
  const reds = res.events.filter(e => e.k === 'red').map(e => esc(e.player.n));
  if (reds.length) parts.push(`Kırmızı kart: ${reds.join(', ')}.`);
  const pm = res.events.filter(e => e.k === 'penmiss').length;
  if (pm) parts.push(`${pm} penaltı kaçtı.`);
  if (res.pens) {
    const misses = res.pens.seq.filter(k => !k.ok).map(k => esc(k.n));
    if (misses.length) parts.push(`Seride kaçıranlar: ${misses.join(', ')}.`);
  }
  if (res.motm) parts.push(`⭐ Maçın adamı: <b>${esc(res.motm.n)}</b>`);
  return parts.join(' ');
}

// ---------- maç penceresi ----------
let skipFlag = false;
$('#m-skip').onclick = () => { skipFlag = true; };
function playMatch(res, H, A, tr, elimTeam, lostCells) {
  return new Promise(async resolve => {
    const sp = SPEED[G.speed];
    const modal = $('#match-modal');
    skipFlag = sp.match === 0;
    $('#m-comp').textContent = res.comp;
    const teamBox = (t, r) => `${crestHTML(t, 'lg')}<div>${esc(t.name)}</div><div class="sb-r">İlk 11: ${r.all.toFixed(1)}</div>`;
    $('#m-home').innerHTML = teamBox(H, res.rH) + '<div class="sb-r">🏟️ Ev sahibi</div>';
    $('#m-away').innerHTML = teamBox(A, res.rA);
    $('#m-score').textContent = '0 - 0'; $('#m-min').textContent = "0'";
    $('#m-pens').classList.add('hidden'); $('#m-pens').textContent = '';
    $('#m-feed').innerHTML = ''; $('#m-after').classList.add('hidden'); $('#m-after').innerHTML = '';
    $('#m-close').classList.add('hidden'); $('#m-skip').classList.remove('hidden');
    $('#m-progress').style.width = '0%';
    modal.classList.remove('hidden');
    const feed = $('#m-feed');
    const total = res.et ? 120 : 90;
    const numOf = m => { const mm = String(m).match(/^(\d+)(?:\+(\d+))?/); return mm ? (+mm[1] + (mm[2] ? +mm[2] * .01 : 0)) : 0; };
    const addEv = e => {
      const d = document.createElement('div');
      d.className = 'ev ' + (e.k === 'goal' ? 'goal' : e.k === 'info' ? 'info' : '');
      const side = e.side ? (e.side === 'h' ? H : A) : null;
      d.innerHTML = `<div class="em">${esc(e.m)}</div><div class="ei">${e.icon}</div><div>${side ? crestHTML(side, 'sm') + ' ' : ''}${e.text}</div>`;
      feed.appendChild(d); feed.scrollTop = feed.scrollHeight;
      if (e.k === 'goal' || e.k === 'info') $('#m-score').textContent = `${e.score[0]} - ${e.score[1]}`;
    };
    if (!skipFlag) {
      const dur = sp.match * (res.et ? 1.25 : 1);
      const t0 = performance.now();
      let idx = 0;
      await new Promise(r2 => {
        function f(now) {
          const t = skipFlag ? 1 : clamp((now - t0) / dur, 0, 1);
          const curMin = t * total;
          while (idx < res.events.length && (numOf(res.events[idx].m) <= curMin + .001 || res.events[idx].m === 'İY' && curMin >= 45 || t >= 1)) {
            const e = res.events[idx];
            if (e.m === 'İY' && curMin < 45 && t < 1) break;
            addEv(e); idx++;
          }
          $('#m-min').textContent = Math.min(total, Math.floor(curMin)) + "'";
          $('#m-progress').style.width = (t * 100) + '%';
          if (t < 1) requestAnimationFrame(f); else r2();
        }
        requestAnimationFrame(f);
      });
      while (idx < res.events.length) addEv(res.events[idx++]);
    } else {
      res.events.forEach(addEv);
    }
    $('#m-min').textContent = res.et ? "120'" : 'MS';
    $('#m-progress').style.width = '100%';
    $('#m-score').textContent = `${res.score[0]} - ${res.score[1]}`;
    if (res.pens) {
      const pe = $('#m-pens'); pe.classList.remove('hidden');
      let h = 0, a = 0;
      for (const k of res.pens.seq) {
        if (k.ok) k.s === 'h' ? h++ : a++;
        const d = document.createElement('div'); d.className = 'ev';
        d.innerHTML = `<div class="em">P</div><div class="ei">${k.ok ? '✅' : '❌'}</div><div>${crestHTML(k.s === 'h' ? H : A, 'sm')} ${esc(k.n)} ${k.ok ? 'penaltıyı gole çevirdi' : pick(['penaltıyı kaçırdı', 'karşısında ' + esc(k.gk) + ' kurtardı', 'direğe nişanladı'])} <span class="muted">(${h}-${a})</span></div>`;
        feed.appendChild(d); feed.scrollTop = feed.scrollHeight;
        pe.textContent = `Penaltılar: ${h} - ${a}`;
        if (!skipFlag && sp.pen) await sleep(sp.pen);
      }
    }
    // sonuç
    const W = res.winner === 'h' ? H : A, L = W === H ? A : H;
    const pct = (a, b) => (a + b) ? Math.round(a / (a + b) * 100) : 50;
    const colH = H.col || crestColors(H)[0];
    let colA = A.col || crestColors(A)[0];
    if (cdist(colH, colA) < 90) colA = '#94a3b8';
    const statRow = (lbl, a, b) => `<div class="sl">${lbl}</div><div class="sv">${a}</div><div class="sbar"><i style="width:${pct(a, b)}%;background:${colH}"></i><i style="width:${100 - pct(a, b)}%;background:${colA}"></i></div><div class="sv">${b}</div>`;
    const sh = res.st.h, sa = res.st.a;
    let after = `<div class="sum">${res.summary}</div>
      <div class="stats">${statRow('Topla oynama %', res.poss, 100 - res.poss)}${statRow('Şut', sh.shots, sa.shots)}${statRow('İsabetli şut', sh.on, sa.on)}${statRow('Korner', sh.corners, sa.corners)}${statRow('Faul', sh.fouls, sa.fouls)}${statRow('Sarı / kırmızı kart', sh.yel + ' / ' + sh.red, sa.yel + ' / ' + sa.red)}</div>`;
    const conquerText = G.type === 'kupa' ? `<b>${esc(W.name)}</b> bir üst tura yükseldi${lostCells.length ? ' ve ' + esc(L.name) + ' topraklarını aldı' : ''}.` :
      `<b>${esc(W.name)}</b> ${lostCells.length > 1 ? lostCells.length + ' bölgeyi' : esc(DATA.teams[lostCells[0]].city) + ' bölgesini'} ele geçirdi.`;
    after += `<div class="sum">🗺️ ${conquerText}</div>`;
    if (tr) {
      after += `<div class="transfer"><div class="tr-ic">🔁</div><div><b>${esc(tr.name)}</b> <span class="muted">(${tr.pos}, ${tr.ovr})</span> kaybeden takımın en iyi oyuncusu olarak ${esc(L.name)} → <b>${esc(W.name)}</b> transfer oldu.<br>
        ${tr.xi ? `✅ İlk 11'e girdi${tr.out ? ` · ${esc(tr.out)} (${tr.outOvr}) yedeğe çekildi` : ''}` : '🪑 İlk 11\'deki oyunculardan güçlü değil, yedek kulübesine geçti.'}</div></div>`;
    }
    if (elimTeam) after += `<div class="elim">💥 ${esc(elimTeam.name)} ${G.type === 'kupa' ? 'kupadan elendi.' : 'haritadan silindi!'}</div>`;
    if (G.myTeam != null && (H.i === G.myTeam || A.i === G.myTeam)) {
      after += W.i === G.myTeam ? `<div class="sum" style="border-color:#166534">🎉 Takımın kazandı!</div>` : `<div class="sum" style="border-color:#7f1d1d">😞 Takımın kaybetti.${L.alive ? '' : ' Yolculuk burada bitti, istersen izlemeye devam edebilirsin.'}</div>`;
    }
    const af = $('#m-after'); af.innerHTML = after; af.classList.remove('hidden');
    $('#m-skip').classList.add('hidden');
    const close = () => { modal.classList.add('hidden'); resolve(); };
    $('#m-close').classList.remove('hidden');
    $('#m-close').onclick = close;
    if (G.auto) {
      const wait = sp.match === 0 ? 700 : Math.max(1600, sp.pause * 2.2);
      await sleep(wait);
      if (!modal.classList.contains('hidden')) close();
    }
  });
}

// ---------- panel sekmeleri ----------
let curTab = 'durum';
$$('.tabs button').forEach(b => b.onclick = () => { curTab = b.dataset.tab; $$('.tabs button').forEach(x => x.classList.toggle('on', x === b)); renderTab(); });
function renderTab() {
  const body = $('#tab-body'); if (!G) return;
  if (curTab === 'durum') body.innerHTML = G.type === 'kupa' ? cupView() : standingsView();
  else if (curTab === 'gecmis') body.innerHTML = logView();
  else if (curTab === 'takim') body.innerHTML = G.myTeam != null ? squadHTML(G.teams[G.myTeam]) : `<p class="muted">Takım seçmeden izliyorsun. Haritada bir bölgeye ya da durum listesindeki bir takıma tıklayarak kadrosunu görebilirsin.</p>`;
  else body.innerHTML = scorersView();
  $$('#tab-body [data-team]').forEach(r => r.onclick = () => showTeam(+r.dataset.team));
  $$('#tab-body [data-log]').forEach(r => r.onclick = () => showLog(+r.dataset.log));
}
function standingsView() {
  const n = DATA.map.cells.length;
  const cnt = {}; G.owner.forEach(o => cnt[o] = (cnt[o] || 0) + 1);
  const rows = [...G.teams].sort((a, b) => (cnt[b.i] || 0) - (cnt[a.i] || 0) || b.alive - a.alive || teamRatings(b).all - teamRatings(a).all);
  return rows.map(t => {
    const c = cnt[t.i] || 0, r = teamRatings(t);
    return `<div class="row ${t.alive ? '' : 'dead'} ${t.i === G.myTeam ? 'me' : ''}" data-team="${t.i}">${crestHTML(t, 'sm')}
      <div class="r-name">${esc(t.name)}${t.alive ? '' : ` <span class="muted small">· ${esc(G.teams[t.elimBy] ? G.teams[t.elimBy].short : '')} eledi</span>`}
      <div class="bar"><i style="width:${c / n * 100}%;background:${t.col || crestColors(t)[0]}"></i></div></div>
      <div class="r-val">${r.all.toFixed(1)}</div><div class="r-big">${c}</div></div>`;
  }).join('') + `<p class="muted small">Sağdaki sayı bölge sayısı, gri sayı ilk 11 ortalaması.</p>`;
}
function cupView() {
  let h = `<div class="round-title">${roundName(G.roundSize)} · ${G.pool.length} takım kurada bekliyor</div>`;
  for (const p of G.pairs) {
    const a = G.teams[p.a];
    if (p.b == null) { h += `<div class="pair">${crestHTML(a, 'sm')} ${esc(a.name)} <span class="p-res muted">bay</span></div>`; continue; }
    const b = G.teams[p.b];
    h += `<div class="pair"><span style="${p.w === a.i ? 'font-weight:800' : 'opacity:.6'}">${esc(a.short)}</span> ${p.sa}-${p.sb}${p.pens ? ` <span class="muted">(p ${p.pens[0]}-${p.pens[1]})</span>` : ''} <span style="${p.w === b.i ? 'font-weight:800' : 'opacity:.6'}">${esc(b.short)}</span>
      <span class="p-res">${crestHTML(G.teams[p.w], 'sm')}</span></div>`;
  }
  if (G.next.length) h += `<div class="round-title">Tur atlayanlar (${G.next.length})</div>` + G.next.map(i => `<div class="row" data-team="${i}">${crestHTML(G.teams[i], 'sm')}<div class="r-name">${esc(G.teams[i].name)}</div><div class="r-val">${teamRatings(G.teams[i]).all.toFixed(1)}</div></div>`).join('');
  if (G.pool.length) h += `<div class="round-title">Kurada bekleyenler</div>` + G.pool.map(i => `<div class="row" data-team="${i}">${crestHTML(G.teams[i], 'sm')}<div class="r-name">${esc(G.teams[i].name)}</div><div class="r-val">${teamRatings(G.teams[i]).all.toFixed(1)}</div></div>`).join('');
  return h;
}
function logView() {
  if (!G.log.length) return '<p class="muted">Henüz maç oynanmadı. Çarkı çevir!</p>';
  return G.log.slice(0, 120).map(l => {
    const H = G.teams[l.h], A = G.teams[l.a];
    return `<div class="log-item" data-log="${l.no}"><div class="li-score">#${l.no} ${crestHTML(H, 'sm')} ${esc(H.short)} <span>${l.sh}-${l.sa}</span> ${esc(A.short)} ${crestHTML(A, 'sm')}
      ${l.pens ? `<span class="muted small">(pen. ${l.pens[0]}-${l.pens[1]})</span>` : l.et ? '<span class="muted small">(uzt.)</span>' : ''}</div>
      <div class="li-sub">${l.tr ? `🔁 ${esc(l.tr.name)} → ${esc(G.teams[l.tr.to].short)} ${l.tr.xi ? '(ilk 11)' : '(yedek)'}` : ''}${l.elim ? ` · 💥 ${esc(G.teams[l.l].name)} ${G.type === 'kupa' ? 'elendi' : 'silindi'}` : ''}</div></div>`;
  }).join('');
}
function scorersView() {
  const arr = Object.values(G.goals).filter(x => x.g > 0).sort((a, b) => b.g - a.g || b.a - a.a).slice(0, 40);
  if (!arr.length) return '<p class="muted">Henüz gol yok.</p>';
  return arr.map((x, k) => `<div class="row" data-team="${x.t}"><div class="r-big" style="min-width:20px">${k + 1}</div>${crestHTML(G.teams[x.t], 'sm')}<div class="r-name">${esc(x.n)}</div><div class="r-val">${x.a} asist</div><div class="r-big">${x.g}</div></div>`).join('');
}
function showLog(no) {
  const l = G.log.find(x => x.no === no); if (!l) return;
  const H = G.teams[l.h], A = G.teams[l.a];
  openInfo(`<div class="m-comp" style="padding:0 0 6px">${esc(l.comp || '')}</div>
    <div class="scoreboard" style="padding:4px 0 10px"><div class="sb-team">${crestHTML(H, 'lg')}<div>${esc(H.name)}</div></div>
    <div class="sb-mid"><div class="sb-score">${l.sh} - ${l.sa}</div>${l.pens ? `<div class="sb-pens">Penaltılar ${l.pens[0]}-${l.pens[1]}</div>` : l.et ? '<div class="sb-min">uzatmalarda</div>' : ''}</div>
    <div class="sb-team">${crestHTML(A, 'lg')}<div>${esc(A.name)}</div></div></div>
    ${l.ev.map(e => `<div class="ev"><div class="em">${esc(e[0])}</div><div class="ei">${e[1]}</div><div>${e[2]}</div></div>`).join('')}
    <div class="sum" style="margin-top:10px">${l.sum}</div>
    ${l.tr ? `<div class="transfer"><div class="tr-ic">🔁</div><div><b>${esc(l.tr.name)}</b> (${l.tr.ovr}) → ${esc(G.teams[l.tr.to].name)} · ${l.tr.xi ? 'İlk 11' + (l.tr.out ? ', ' + esc(l.tr.out) + ' yedeğe' : '') : 'Yedek'}</div></div>` : ''}`);
}
function squadHTML(t) {
  const r = teamRatings(t);
  const cells = G.owner.filter(o => o === t.i).length;
  const xiIds = new Set(t.slots.map(s => s.pid));
  const pl = (p, slotLine) => `<div class="pl"><span class="ovr ${ovrClass(p.ovr)}">${p.est ? '~' : ''}${p.ovr}</span><span class="pos">${esc(p.pos)}</span>
    <span class="nm">${esc(p.n)}${p.from != null ? ` <span class="nw">↗ ${esc(G.teams[p.from].short)}</span>` : ''}${slotLine && slotLine !== p.line ? ` <span class="muted small">(${LINE_TR[slotLine].toLowerCase()} oynuyor)</span>` : ''}</span>
    <span class="muted small">${p.age ? p.age + ' yş' : ''}</span></div>`;
  let h = `<div style="display:flex;gap:10px;align-items:center;margin-bottom:6px">${crestHTML(t, 'lg')}<div><div style="font-weight:800;font-size:18px">${esc(t.name)}</div>
    <div class="muted small">${esc(t.city)}${t.stadium ? ' · ' + esc(t.stadium) : ''}</div>
    <div class="small">${t.alive ? `🗺️ ${cells} bölge` : '💥 Elendi'} · ${t.w}G ${t.d}B ${t.l}M · Gol ${t.gf}-${t.ga}</div></div></div>
    <div class="small" style="margin:6px 0 2px">İlk 11: <b>${r.all.toFixed(1)}</b> · Kaleci ${r.gk.toFixed(0)} · Defans ${r.def.toFixed(1)} · Orta saha ${r.mid.toFixed(1)} · Forvet ${r.att.toFixed(1)}</div>
    <div class="sq-line">İLK 11 (4-3-3)</div>`;
  for (const line of ['GK', 'DEF', 'MID', 'FWD']) {
    t.slots.filter(s => s.line === line).map(s => ({ s, p: P(t, s.pid) })).filter(x => x.p).sort((a, b) => b.p.ovr - a.p.ovr).forEach(x => h += pl(x.p, x.s.line));
  }
  const bench = t.players.filter(p => !xiIds.has(p.id)).sort((a, b) => b.ovr - a.ovr);
  h += `<div class="sq-line">YEDEKLER (${bench.length})</div>` + bench.map(p => pl(p)).join('');
  if (t.players.some(p => p.est)) h += `<p class="muted small">~ işaretli puanlar tahminidir (EA FC 27 verisinde bulunmayan oyuncular).</p>`;
  return h;
}
function showTeam(i) { if (!G || i == null) return; openInfo(squadHTML(G.teams[i])); }
function openInfo(html) { $('#info-body').innerHTML = html; $('#info-modal').classList.remove('hidden'); }
function closeInfo() { $('#info-modal').classList.add('hidden'); }
$('#info-x').onclick = closeInfo;
$('#info-modal').addEventListener('click', e => { if (e.target.id === 'info-modal') closeInfo(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeInfo();
  if ((e.key === ' ' || e.key === 'Enter') && $('#scr-game').classList.contains('active') && $('#info-modal').classList.contains('hidden')) {
    if (!$('#match-modal').classList.contains('hidden')) { if (!$('#m-close').classList.contains('hidden')) $('#m-close').click(); else skipFlag = true; e.preventDefault(); return; }
    if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') { e.preventDefault(); if (!busy) step(); }
  }
});

// ---------- konfeti ----------
function confetti() {
  const cv = $('#confetti'), ctx = cv.getContext('2d');
  cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#22c55e', '#fbbf24', '#ffffff', '#ef4444', '#3b82f6'];
  const ps = Array.from({ length: 180 }, () => ({ x: R() * cv.width, y: -20 - R() * cv.height * .5, vx: R() * 4 - 2, vy: 2 + R() * 4, r: 4 + R() * 6, c: pick(cols), a: R() * 6, va: R() * .2 - .1 }));
  const t0 = performance.now();
  (function f(now) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.a += p.va; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); }
    if (now - t0 < 5000) requestAnimationFrame(f); else ctx.clearRect(0, 0, cv.width, cv.height);
  })(t0);
}

// başlat
buildHome();
window.__FFC = { get G() { return G; }, open: (id, type) => openSetup(id, type), start: i => startGame(i), simulate: (a, b) => simulate(G.teams[a], G.teams[b], { knockout: true }), step: () => step() };
})();
