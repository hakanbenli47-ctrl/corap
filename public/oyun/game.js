/* Futbol Fetih Çarkı — 2026/27 */
(() => {
'use strict';

// ================= yardımcılar =================
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const R = Math.random;
const pick = a => a[Math.floor(R() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function wpick(arr, w) {
  let t = 0; const ws = arr.map(x => { const v = Math.max(0, w(x)); t += v; return v; });
  if (t <= 0) return pick(arr);
  let r = R() * t;
  for (let i = 0; i < arr.length; i++) { r -= ws[i]; if (r <= 0) return arr[i]; }
  return arr[arr.length - 1];
}
function hexToRgb(h) { h = (h || '#888').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) || 0); }
function rgbToHex(c) { return '#' + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
function rgbToHsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h * 360, s, l]; }
function hslToRgb([h, s, l]) { h = ((h % 360) + 360) % 360 / 360; const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }
function lum(hex) { const c = hexToRgb(hex).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
function cdist(a, b) { const x = hexToRgb(a), y = hexToRgb(b); const rm = (x[0] + y[0]) / 2; return Math.sqrt((2 + rm / 256) * (x[0] - y[0]) ** 2 + 4 * (x[1] - y[1]) ** 2 + (2 + (255 - rm) / 256) * (x[2] - y[2]) ** 2); }
function textOn(hex) { return lum(hex) > .4 ? '#0b1220' : '#ffffff'; }
function crestColors(t) { let bg = t.c1 || '#555', fg = t.c2 || textOn(bg); if (contrast(bg, fg) < 1.8) fg = textOn(bg); return [bg, fg]; }
function crestHTML(t, cls = '') {
  if (!t) return '';
  const [bg, fg] = crestColors(t);
  const im = t.logo ? `<img src="img/${t.logo}" alt="" draggable="false" onload="this.parentNode.classList.add('ok')" onerror="this.remove()">` : '';
  const sh = t.short || '';
  const fs = sh.length > 4 ? 'font-size:.72em;' : sh.length > 3 ? 'font-size:.85em;' : '';
  return `<span class="crest ${cls} ${t.nation ? 'flag' : ''}" style="--bg:${bg};--fg:${fg};${fs}"><b>${esc(sh)}</b>${im}</span>`;
}
const chip = t => t ? `<span class="chip">${crestHTML(t, 'sm')} ${esc(t.name)}</span>` : '—';
function ovrClass(o) { return o >= 85 ? 'o90' : o >= 80 ? 'o80' : o >= 75 ? 'o75' : o >= 68 ? 'o70' : 'o0'; }
function rateClass(r) { return r >= 8 ? 'r8' : r >= 7 ? 'r7' : r >= 6 ? 'r6' : 'r5'; }
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
const SAVE_KEY = 'ffc_save_v3';

const LINE = { GK: 'GK', CB: 'DEF', LB: 'DEF', RB: 'DEF', LWB: 'DEF', RWB: 'DEF', CDM: 'MID', CM: 'MID', CAM: 'MID', LM: 'MID', RM: 'MID', LW: 'FWD', RW: 'FWD', ST: 'FWD', CF: 'FWD' };
const SIDE = { LB: -1, LWB: -1, LM: -1, LW: -1, RB: 1, RWB: 1, RM: 1, RW: 1 };
const SLOTS = ['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD'];
const SPEED = {
  yavas: { wheel: 5200, match: 17000, pause: 1800, pen: 750, goal: 1700 },
  normal: { wheel: 3700, match: 9000, pause: 1100, pen: 480, goal: 1300 },
  hizli: { wheel: 1900, match: 3400, pause: 520, pen: 200, goal: 650 },
  aninda: { wheel: 0, match: 0, pause: 150, pen: 0, goal: 0 }
};

// ================= ses =================
const SND = {
  on: store.get('ffc_snd') !== false, ctx: null,
  ac() { if (!this.on) return null; if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },
  tone(f, d, type = 'sine', g = .08, t0 = 0, f2) {
    const a = this.ac(); if (!a) return;
    const o = a.createOscillator(), v = a.createGain(), t = a.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(v); v.connect(a.destination); o.start(t); o.stop(t + d + .02);
  },
  noise(d, g = .2, f = 1200, t0 = 0) {
    const a = this.ac(); if (!a) return;
    const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (R() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), bp = a.createBiquadFilter(), v = a.createGain(), t = a.currentTime + t0;
    bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = .7; s.buffer = b;
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t + .12); v.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(bp); bp.connect(v); v.connect(a.destination); s.start(t);
  },
  tick() { this.tone(1500, .03, 'square', .025); },
  whistle(n = 1) { for (let i = 0; i < n; i++) this.tone(2800, .22, 'sine', .05, i * .3, 3100); },
  goal() { this.noise(1.6, .25, 900); this.tone(523, .25, 'triangle', .08); this.tone(659, .25, 'triangle', .08, .12); this.tone(784, .45, 'triangle', .08, .24); },
  win() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, .35, 'triangle', .09, i * .14)); this.noise(2, .2, 800, .1); },
  pick() { this.tone(880, .12, 'triangle', .07); this.tone(1320, .2, 'triangle', .06, .08); }
};
function syncSoundBtn() { $('#btn-sound').textContent = SND.on ? '🔊' : '🔇'; }
$('#btn-sound').onclick = () => { SND.on = !SND.on; store.set('ffc_snd', SND.on); syncSoundBtn(); };
syncSoundBtn();

// ================= veri =================
const cache = {};
function loadData(id) {
  if (window.GAME_DATA && window.GAME_DATA[id]) return Promise.resolve(window.GAME_DATA[id]);
  if (cache[id]) return cache[id];
  cache[id] = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'data/' + id + '.js?v=3';
    s.onload = () => window.GAME_DATA && window.GAME_DATA[id] ? res(window.GAME_DATA[id]) : rej(new Error('Veri yüklenemedi'));
    s.onerror = () => { delete cache[id]; rej(new Error('Veri yüklenemedi: ' + id)); };
    document.head.appendChild(s);
  });
  return cache[id];
}
const imgCache = {};
function getImg(src, onload) {
  if (!src) return null;
  let e = imgCache[src];
  if (!e) { e = imgCache[src] = { img: new Image(), ok: false, cbs: [] }; e.img.onload = () => { e.ok = true; e.cbs.forEach(f => f()); e.cbs = []; }; e.img.src = src; }
  if (!e.ok && onload && e.cbs.length < 3) e.cbs.push(onload);
  return e;
}

// ================= ekranlar =================
function show(id) { $$('.screen').forEach(s => s.classList.toggle('active', s.id === 'scr-' + id)); window.scrollTo(0, 0); }
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { stopAuto(); show(g.dataset.go); refreshResume(); } });

// ================= ana menü =================
const MODE_INFO = id => (window.GAME_INDEX || []).find(m => m.id === id);
function silSVG(s) { return s && s.d ? `<svg class="sil" viewBox="0 0 ${s.W} ${s.H}" preserveAspectRatio="xMaxYMax meet"><path d="${s.d}"/></svg>` : ''; }
function logosRow(m) {
  return `<div class="mc-logos">${(m.logos || []).filter(Boolean).map(l => crestHTML({ short: '', logo: l, nation: m.kind === 'nations', c1: '#334155' }, 'sm')).join('')}</div>`;
}
function modeCard(m, opts) {
  const b = document.createElement('button');
  b.className = 'mode-card';
  b.innerHTML = `${silSVG(m.sil)}<div class="mc-top"><span class="mc-flag">${opts.flag || m.flag}</span></div>
    <div class="mc-name">${esc(opts.name || m.name)}</div><div class="mc-sub">${esc(opts.sub || m.country)}</div>
    ${logosRow(m)}<div class="mc-tags">${opts.tags.map(t => `<span class="tag ${t[1] || ''}">${esc(t[0])}</span>`).join('')}</div>`;
  b.onclick = () => openSetup(m.id, opts.type);
  return b;
}
function buildHome() {
  const L = $('#grid-leagues'), N = $('#grid-nations'), U = $('#grid-ucl');
  L.innerHTML = N.innerHTML = U.innerHTML = '';
  for (const m of window.GAME_INDEX) {
    if (m.kind === 'league') L.appendChild(modeCard(m, { type: 'fetih', sub: `${m.country} · ${m.n} takım`, tags: [['Harita fethi', 'green'], [m.cup, 'gold']] }));
    else if (m.kind === 'ucl') {
      U.appendChild(modeCard(m, { type: 'fetih', name: 'Avrupa haritasında fetih', flag: '🗺️', sub: '2026/27 lig aşamasının 36 takımı', tags: [['Harita fethi', 'green'], ['Özel harita', 'gold']] }));
      U.appendChild(modeCard(m, { type: 'kupa', name: 'Şampiyonlar Ligi · eleme', flag: '🏆', sub: 'Kura çarkı · tek maç eleme · uzatma ve penaltı', tags: [['Kupa', 'gold'], ['36 takım']] }));
    } else if (m.kind === 'nations') {
      if (m.id === 'world') N.appendChild(modeCard(m, { type: 'fetih', sub: m.country, tags: [['Dünya haritası', 'green'], ['Uzun oyun']] }));
      else if (m.id === 'wc') {
        N.appendChild(modeCard(m, { type: 'kupa', name: 'Dünya Kupası', flag: '🏆', sub: '2026 Dünya Kupası\'nın 48 takımı · eleme', tags: [['Kupa', 'gold'], ['Uzatma + penaltı']] }));
        N.appendChild(modeCard(m, { type: 'fetih', name: 'Dünya Kupası takımlarıyla fetih', flag: '🌍', sub: '48 milli takım · dünya haritası', tags: [['Harita fethi', 'green']] }));
      } else if (m.id === 'euro') {
        N.appendChild(modeCard(m, { type: 'fetih', name: 'Avrupa fethi', flag: '🇪🇺', sub: m.country, tags: [['Harita fethi', 'green']] }));
        N.appendChild(modeCard(m, { type: 'kupa', name: 'Avrupa Şampiyonası', flag: '🏆', sub: '34 Avrupa milli takımı · eleme', tags: [['Kupa', 'gold']] }));
      }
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
    $('#resume-text').innerHTML = `💾 Kayıtlı oyun: <b>${esc(s.title || (m ? m.name : s.mode))}</b> · ${esc(my)} · ${s.matchNo} maç`;
    box.classList.remove('hidden');
  } else box.classList.add('hidden');
}
$('#btn-resume').onclick = async () => {
  const s = store.get(SAVE_KEY); if (!s) return;
  try { DATA = await loadData(s.mode); } catch (e) { alert(e.message); return; }
  G = s; enterGame();
};
$('#btn-discard').onclick = () => { store.del(SAVE_KEY); refreshResume(); };

// ================= kurulum =================
let DATA = null, G = null;
const setup = { mode: null, type: 'fetih', rule: 'bolge', speed: 'normal' };
function compName(type) {
  if (!DATA) return '';
  if (type === 'kupa') return DATA.id === 'ucl' ? 'Şampiyonlar Ligi' : DATA.cup;
  if (DATA.id === 'ucl') return 'Şampiyonlar Ligi · Avrupa fethi';
  if (DATA.kind === 'nations') return DATA.id === 'euro' ? 'Avrupa fethi' : DATA.id === 'wc' ? 'Dünya Kupası takımları · fetih' : 'Dünya fethi';
  return DATA.name + ' · fetih';
}
async function openSetup(id, type) {
  try { DATA = await loadData(id); } catch (e) { alert(e.message + '\nSayfayı yenileyip tekrar dene.'); return; }
  setup.mode = id; setup.type = type;
  const types = DATA.kind === 'ucl' ? [['fetih', '🗺️ Avrupa haritasında fetih'], ['kupa', '🏆 Eleme kupası']] : [['fetih', '🗺️ Harita fethi'], ['kupa', '🏆 ' + DATA.cup + ' (eleme)']];
  $('#opt-type').innerHTML = types.map(([v, l]) => `<button data-v="${v}" class="${v === type ? 'on' : ''}">${esc(l)}</button>`).join('');
  segInit('#opt-type', v => { setup.type = v; setupHint(); });
  segInit('#opt-rule', v => setup.rule = v, setup.rule);
  segInit('#opt-speed', v => setup.speed = v, setup.speed);
  setupHint();
  $('#pick-label').textContent = DATA.kind === 'nations' ? 'Ülkeni seç' : 'Takımını seç';
  const teams = DATA.teams.map((t, i) => ({ t, i, r: xiAvgRaw(t.players) })).sort((a, b) => b.r - a.r);
  const max = teams[0].r, min = teams[teams.length - 1].r;
  $('#team-pick').innerHTML = teams.map(({ t, i, r }) => {
    const st = Math.round(1 + 4 * (r - min) / Math.max(1, max - min));
    const top = [...t.players].sort((a, b) => b[2] - a[2])[0];
    return `<button class="tp" data-i="${i}" style="--c1:${t.c1};--c2:${t.c2}">${crestHTML(t, 'md')}<span style="min-width:0"><div class="tp-name">${esc(t.name)}</div>
      <div class="tp-sub">⭐ ${esc(top ? top[0] : '')}</div><div class="stars">${'★'.repeat(st)}${'☆'.repeat(5 - st)}</div></span><span class="tp-ovr">${r.toFixed(0)}</span></button>`;
  }).join('');
  $$('#team-pick .tp').forEach(b => b.onclick = () => startGame(+b.dataset.i));
  show('setup');
}
function setupHint() {
  $('#rule-group').classList.toggle('hidden', setup.type === 'kupa');
  $('#setup-title').innerHTML = `${DATA.flag} ${esc(compName(setup.type))}`;
  $('#setup-hint').innerHTML = setup.type === 'kupa'
    ? '🎡 Kura çarkı önce bir takımı, sonra rakibini seçer.<br>⚽ Tek maç eleme: berabere biterse uzatma, yine eşitlikte penaltılar.<br>🔁 Kaybeden en iyi oyuncusunu kazanana verir: ilk 11\'deki aynı mevkideki en zayıftan iyiyse ilk 11\'e girer, değilse yedeğe geçer.'
    : '🎡 1. çark saldıran takımı, 2. çark haritadaki komşulardan rakibi seçer.<br>⚽ Maç simüle edilir, kazanan bölgeyi alır. Bölgesi kalmayan takım elenir.<br>🔁 Kaybeden en iyi oyuncusunu kazanana verir: ilk 11\'deki aynı mevkideki en zayıftan iyiyse ilk 11\'e girer, değilse yedeğe geçer.';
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
  for (const l in need) by(l).slice(0, need[l]).forEach(v => { s += v; n++; });
  return n ? s / n : 60;
}

// ================= oyun durumu =================
function startGame(myIdx) {
  stopAuto(); G = null;
  let pid = 1;
  const cells = DATA.map.cells;
  const teams = DATA.teams.map((t, i) => ({
    i, name: t.name, short: t.short, c1: t.c1, c2: t.c2, city: t.city, stadium: t.stadium, league: t.league, logo: t.logo || '', nation: t.nation ? 1 : 0,
    players: t.players.map(r => ({ id: pid++, n: r[0], pos: r[1], ovr: r[2], age: r[3], info: r[4], est: r[5], line: LINE[r[1]] || 'MID' })),
    slots: [], alive: true, pl: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, acad: 0, elimBy: null, form: []
  }));
  G = {
    v: 3, mode: DATA.id, type: setup.type, rule: setup.rule, speed: setup.speed, myTeam: myIdx, auto: false, title: compName(setup.type),
    teams, owner: cells.map((c, i) => c.own != null ? c.own : i), matchNo: 0, log: [], ps: {}, nextPid: pid, over: false,
    round: 1, pool: null, next: [], pairs: [], champion: null
  };
  teams.forEach(t => pickXI(t));
  if (G.type === 'kupa') { G.pool = teams.map(t => t.i); G.roundSize = G.pool.length; }
  assignColors(teams);
  save();
  enterGame();
}
function save() { if (!G) return; if (!store.set(SAVE_KEY, G)) { const l = G.log; G.log = l.slice(0, 30); store.set(SAVE_KEY, G); G.log = l; } }
function assignColors(teams) {
  const used = [];
  const order = [...teams].sort((a, b) => teamRatings(b).all - teamRatings(a).all);
  for (const t of order) {
    const [h, s, l] = rgbToHsl(hexToRgb(t.c1));
    const v = [t.c1, t.c2];
    for (const dh of [0, 22, -22, 44, -44, 70, -70, 100, -100, 140, 180]) for (const nl of [l, l + .18, l - .18]) v.push(rgbToHex(hslToRgb([h + dh, Math.max(s, .5), clamp(nl, .22, .78)])));
    let best = v[0], bd = -1;
    for (const c of v) {
      const d = used.length ? Math.min(...used.map(u => cdist(u, c))) : 999;
      const lc = rgbToHsl(hexToRgb(c))[2];
      const pen = (c === t.c1 ? 25 : c === t.c2 ? 10 : 0) - (lc > .9 || lc < .08 ? 45 : 0);
      if (d >= 95 && pen >= 0) { best = c; break; }
      if (d + pen > bd) { bd = d + pen; best = c; }
    }
    t.col = best; used.push(best);
  }
}
function pickXI(team) {
  const used = new Set(); team.slots = [];
  const best = f => team.players.filter(p => !used.has(p.id) && f(p)).sort((a, b) => b.ovr - a.ovr)[0];
  for (const line of SLOTS) {
    let p = best(p => p.line === line);
    if (!p) p = line === 'GK' ? best(() => true) : best(p => p.line !== 'GK');
    if (!p) p = academy(team, line);
    used.add(p.id); team.slots.push({ line, pid: p.id });
  }
}
function academy(team, line) {
  team.acad++;
  const p = { id: G.nextPid++, n: `Altyapı oyuncusu ${team.acad}`, pos: line === 'GK' ? 'GK' : line === 'DEF' ? 'CB' : line === 'MID' ? 'CM' : 'ST', ovr: 52, age: 18, info: '', est: 1, line, acad: 1 };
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
function transferBest(loser, winner) {
  const best = [...loser.players].sort((a, b) => b.ovr - a.ovr)[0];
  if (!best) return null;
  removePlayer(loser, best.id);
  const p = { ...best, from: loser.i };
  winner.players.push(p);
  if (G.ps[p.id]) G.ps[p.id].t = winner.i;
  const sameLine = winner.slots.filter(s => s.line === p.line);
  const res = { pid: p.id, name: p.n, ovr: p.ovr, pos: p.pos, from: loser.i, to: winner.i, xi: false, out: null, outOvr: null };
  if (sameLine.length) {
    const weakest = sameLine.map(s => ({ s, q: P(winner, s.pid) })).sort((a, b) => (a.q ? a.q.ovr : 0) - (b.q ? b.q.ovr : 0))[0];
    if (!weakest.q || p.ovr > weakest.q.ovr) {
      res.xi = true; res.out = weakest.q ? weakest.q.n : null; res.outOvr = weakest.q ? weakest.q.ovr : null;
      weakest.s.pid = p.id;
    }
  }
  return res;
}

// ================= oyun ekranı =================
function enterGame() {
  show('game');
  $('#g-flag').textContent = DATA.flag;
  $('#g-name').textContent = G.title || compName(G.type);
  $('#g-speed').value = G.speed;
  $('#g-auto').checked = false; G.auto = false;
  buildMap(); updateMap();
  wheel.setItems(aliveForWheel());
  $('#wheel-label').innerHTML = '—';
  $('#vs-row').innerHTML = '';
  setWheelStep(); renderTab(); updateSub(); updateMyCard();
  $('#btn-spin').disabled = !!G.over;
  if (G.over) showChampion();
}
function aliveForWheel() { return G.type === 'kupa' ? (G.pool || []).map(i => G.teams[i]) : G.teams.filter(t => t.alive); }
$('#g-speed').onchange = e => { G.speed = e.target.value; save(); };
$('#g-auto').onchange = e => { G.auto = e.target.checked; if (G.auto) loop(); };
$('#btn-menu').onclick = () => { stopAuto(); save(); show('home'); refreshResume(); };
function stopAuto() { if (G) G.auto = false; const a = $('#g-auto'); if (a) a.checked = false; }
function updateSub() {
  const alive = G.teams.filter(t => t.alive).length;
  $('#g-sub').textContent = G.type === 'kupa' ? `· ${roundName(G.roundSize)} · ${alive} takım kaldı` : `· ${alive} takım ayakta · ${G.matchNo} maç`;
}
function updateMyCard() {
  const c = $('#my-card');
  if (G.myTeam == null) { c.classList.add('hidden'); return; }
  const t = G.teams[G.myTeam], cells = G.owner.filter(o => o === t.i).length;
  c.classList.remove('hidden');
  c.innerHTML = `${crestHTML(t, 'md')}<div><b>${esc(t.name)}</b><div class="muted">${t.alive ? (G.type === 'kupa' ? '🏆 Kupada' : `🗺️ ${cells} bölge`) + ` · ${t.pts} puan · İlk 11 ${teamRatings(t).all.toFixed(1)}` : '💥 Elendi'}</div></div>`;
  c.onclick = () => showTeam(t.i);
}
function roundName(n) {
  const names = { 2: 'Final', 4: 'Yarı final', 8: 'Çeyrek final', 16: 'Son 16', 32: 'Son 32', 64: 'Son 64' };
  return names[n] || (n === 3 ? 'Yarı final (3 takım)' : `${n} takımlı tur`);
}
function setWheelStep(t) { $('#wheel-step').textContent = t || (G.type === 'kupa' ? `${roundName(G.roundSize)} · kura çarkı` : '1. çark: saldıran takım'); }

// ================= harita =================
const SVGNS = 'http://www.w3.org/2000/svg';
let view = null, noiseURL = null;
function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function makeNoise() {
  if (noiseURL) return noiseURL;
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const x = c.getContext('2d'), d = x.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) { const v = 110 + R() * 145; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0);
  return (noiseURL = c.toDataURL());
}
function buildMap() {
  const svg = $('#map'); svg.innerHTML = '';
  const M = DATA.map, nations = DATA.kind === 'nations';
  view = { x: 0, y: 0, w: M.W, h: M.H, W: M.W, H: M.H };
  setVB();
  const defs = el('defs', {}, svg);
  const landD = M.land || M.cells.map(c => c.p).join('');
  const fr = M.land ? 'evenodd' : 'nonzero';
  el('path', { d: landD, 'clip-rule': fr }, el('clipPath', { id: 'landclip' }, defs));
  el('circle', { cx: .5, cy: .5, r: .5 }, el('clipPath', { id: 'cc', clipPathUnits: 'objectBoundingBox' }, defs));
  el('path', { d: 'M0,0L10,5L0,10z', fill: '#fbbf24' }, el('marker', { id: 'arrow', viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 4.5, markerHeight: 4.5, orient: 'auto-start-reverse' }, defs));
  el('feGaussianBlur', { stdDeviation: Math.max(2, M.W / 300) }, el('filter', { id: 'shadow', x: '-10%', y: '-10%', width: '120%', height: '120%' }, defs));
  el('feDropShadow', { dx: 0, dy: 1.2, stdDeviation: 1.3, 'flood-color': '#000', 'flood-opacity': .75 }, el('filter', { id: 'bshadow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs));
  const lg = el('radialGradient', { id: 'shine', cx: '30%', cy: '20%', r: '90%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#fff', 'stop-opacity': .22 }, lg);
  el('stop', { offset: '55%', 'stop-color': '#fff', 'stop-opacity': 0 }, lg);
  el('stop', { offset: '100%', 'stop-color': '#000', 'stop-opacity': .35 }, lg);
  el('image', { href: makeNoise(), width: 160, height: 160 }, el('pattern', { id: 'noise', patternUnits: 'userSpaceOnUse', width: 160, height: 160 }, defs));

  el('rect', { x: -3000, y: -3000, width: M.W + 6000, height: M.H + 6000, fill: 'transparent' }, svg);
  if (M.ctx) el('path', { d: M.ctx, class: 'ctx', 'fill-rule': 'evenodd' }, svg);
  (M.insets || []).forEach(r => el('rect', { x: r[0] - 4, y: r[1] - 4, width: r[2] + 8, height: r[3] + 8, rx: 6, class: 'inset-box' }, svg));
  el('path', { d: landD, fill: '#000', opacity: .55, transform: `translate(${M.W / 260},${M.W / 180})`, filter: 'url(#shadow)', 'fill-rule': fr, 'pointer-events': 'none' }, svg);
  const gl = el('g', { 'clip-path': M.land ? 'url(#landclip)' : null }, svg);
  const cellG = el('g', {}, gl);
  M.cells.forEach((c, i) => {
    const p = el('path', { d: c.p, class: 'cell', 'data-i': i }, cellG);
    p.addEventListener('mousemove', ev => showTip(ev, i));
    p.addEventListener('mouseleave', hideTip);
    p.addEventListener('click', () => { if (!dragMoved) showTeam(G.owner[i]); });
  });
  const edgeG = el('g', {}, gl);
  (M.edges || []).forEach(e => el('path', { d: e[2], class: 'edge', 'data-a': e[0], 'data-b': e[1] }, edgeG));
  const ov = el('g', { 'clip-path': 'url(#landclip)', 'pointer-events': 'none' }, svg);
  el('rect', { x: 0, y: 0, width: M.W, height: M.H, fill: 'url(#noise)', opacity: .1, style: 'mix-blend-mode:overlay' }, ov);
  el('rect', { x: 0, y: 0, width: M.W, height: M.H, fill: 'url(#shine)', style: 'mix-blend-mode:soft-light' }, ov);
  el('path', { d: landD, class: 'land-out', 'fill-rule': fr }, svg);
  (M.insets || []).forEach(r => { const t = el('text', { x: r[0] - 2, y: r[1] - 8, class: 'inset-lbl' }, svg); t.textContent = r[4]; });
  el('g', { id: 'hl-layer' }, svg);
  const bg = el('g', { id: 'badges', filter: 'url(#bshadow)' }, svg);
  M.cells.forEach((c, i) => {
    if (!c.r) return;
    const g = el('g', { class: 'badge', transform: `translate(${c.x},${c.y})`, 'data-i': i }, bg);
    const inner = el('g', { class: 'bi' }, g);
    el('circle', { r: c.r, class: 'bd' }, inner);
    el('text', {}, inner);
    const k = nations ? 1 : .8;
    const im = el('image', { x: -c.r * k, y: -c.r * k, width: 2 * c.r * k, height: 2 * c.r * k, preserveAspectRatio: nations ? 'xMidYMid slice' : 'xMidYMid meet', 'clip-path': nations ? 'url(#cc)' : null }, inner);
    im.addEventListener('load', () => g.classList.add('ok'));
    im.addEventListener('error', () => g.classList.remove('ok'));
    el('circle', { r: c.r + 1.2, class: 'ring', fill: 'none' }, inner);
    g.addEventListener('mousemove', ev => showTip(ev, i));
    g.addEventListener('mouseleave', hideTip);
    g.addEventListener('click', () => { if (!dragMoved) showTeam(G.owner[i]); });
  });
}
function updateMap(changed = []) {
  const M = DATA.map;
  $$('#map .cell').forEach(p => { const t = G.teams[G.owner[+p.dataset.i]]; p.setAttribute('fill', t.col || t.c1 || '#666'); });
  $$('#map .edge').forEach(e => e.classList.toggle('border', G.owner[+e.dataset.a] !== G.owner[+e.dataset.b]));
  $$('#map .badge').forEach(g => {
    const i = +g.dataset.i, t = G.teams[G.owner[i]], c = M.cells[i];
    const [bg, fg] = crestColors(t);
    const inner = g.firstChild, circ = inner.children[0], tx = inner.children[1], im = inner.children[2];
    circ.setAttribute('fill', bg);
    tx.setAttribute('fill', fg);
    tx.setAttribute('font-size', (c.r * (t.short.length >= 4 ? .6 : t.short.length === 3 ? .74 : .9)).toFixed(1));
    tx.textContent = t.short;
    const href = t.logo ? 'img/' + t.logo : '';
    if ((im.getAttribute('href') || '') !== href) { g.classList.remove('ok'); if (href) im.setAttribute('href', href); else im.removeAttribute('href'); }
    g.classList.toggle('club', !t.nation);
    g.classList.toggle('cap', !!c.cap && G.owner[i] === (c.own != null ? c.own : i));
    g.classList.toggle('mine', G.myTeam != null && G.owner[i] === G.myTeam);
  });
  for (const ci of changed) {
    const p = $(`#map .cell[data-i="${ci}"]`); if (p) { p.classList.remove('flash'); void p.getBBox(); p.classList.add('flash'); }
    const b = $(`#map .badge[data-i="${ci}"]`); if (b) { b.classList.remove('pop'); void b.getBBox(); b.classList.add('pop'); }
  }
}
function setVB() { $('#map').setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`); }
function zoomAt(f, cx, cy) {
  const nw = clamp(view.w * f, view.W / 14, view.W * 1.3);
  const k = nw / view.w;
  view.x = cx - (cx - view.x) * k; view.y = cy - (cy - view.y) * k;
  view.w = nw; view.h = view.h * k; setVB();
}
function svgPoint(ev) {
  const r = $('#map').getBoundingClientRect();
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
      if (pinch) { const p = svgPoint({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }); zoomAt(pinch / d, p.x, p.y); }
      pinch = d; dragMoved = true; return;
    }
    if (!last) return;
    const dx = ev.clientX - last.clientX, dy = ev.clientY - last.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true;
    if (dragMoved) { svg.classList.add('drag'); const s = svgPoint(ev).s; view.x -= dx / s; view.y -= dy / s; setVB(); last = ev; hideTip(); }
  });
  const up = ev => { pts.delete(ev.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { last = null; svg.classList.remove('drag'); } };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  $('#z-in').onclick = () => zoomAt(1 / 1.4, view.x + view.w / 2, view.y + view.h / 2);
  $('#z-out').onclick = () => zoomAt(1.4, view.x + view.w / 2, view.y + view.h / 2);
  $('#z-reset').onclick = () => { view.x = 0; view.y = 0; view.w = view.W; view.h = view.H; setVB(); };
})();
function regionName(i) { const c = DATA.map.cells[i]; return (c && c.name) || (DATA.teams[i] ? DATA.teams[i].city : ''); }
function showTip(ev, i) {
  const tip = $('#tip'), box = $('#map-box').getBoundingClientRect();
  const owner = G.teams[G.owner[i]];
  const cells = G.owner.filter(o => o === owner.i).length;
  tip.innerHTML = `${crestHTML(owner, 'md')}<div><b>${esc(regionName(i))}</b><br><span class="muted">Sahibi:</span> <b>${esc(owner.name)}</b><br><span class="muted">${cells} bölge · İlk 11 ${teamRatings(owner).all.toFixed(1)}</span></div>`;
  tip.classList.remove('hidden');
  let x = ev.clientX - box.left + 14, y = ev.clientY - box.top + 14;
  if (x + 270 > box.width) x -= 290;
  if (y + 90 > box.height) y -= 100;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
function hideTip() { $('#tip').classList.add('hidden'); }
function highlight(cellA, cellB) {
  const L = $('#hl-layer'); if (!L) return; L.innerHTML = '';
  if (cellA == null || cellA < 0) return;
  const M = DATA.map, a = M.cells[cellA], clip = M.land ? 'url(#landclip)' : null;
  el('path', { d: a.p, class: 'hl', 'clip-path': clip }, L);
  if (cellB == null || cellB < 0) return;
  const b = M.cells[cellB];
  el('path', { d: b.p, class: 'hl b', 'clip-path': clip }, L);
  const ra = a.r || 4, rb = b.r || 4;
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
  const sx = a.x + dx / d * ra, sy = a.y + dy / d * ra, ex = b.x - dx / d * (rb + 3), ey = b.y - dy / d * (rb + 3);
  const mx = (sx + ex) / 2 - dy * .18, my = (sy + ey) / 2 + dx * .18;
  const path = `M${sx},${sy}Q${mx},${my} ${ex},${ey}`;
  el('path', { d: path, class: 'atk', 'marker-end': 'url(#arrow)' }, L);
  const ball = el('text', { 'font-size': clamp(Math.min(ra, rb) * .9 + 4, 9, 18), 'text-anchor': 'middle', 'dominant-baseline': 'central' }, L); ball.textContent = '⚽';
  el('animateMotion', { dur: '1.1s', repeatCount: 'indefinite', path }, ball);
}
function banner(html, ms = 2500) {
  const b = $('#map-banner'); b.innerHTML = html; b.classList.remove('hidden');
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.add('hidden'), ms);
}

// ================= çark =================
const wheel = (() => {
  const cv = $('#wheel'), ctx = cv.getContext('2d');
  let items = [], rot = 0, spinning = false, bulbPhase = 0, hub = null;
  const redraw = () => { if (!spinning) draw(); };
  function draw() {
    const W = cv.width, c = W / 2, R0 = c - 4, r = R0 - 22;
    ctx.clearRect(0, 0, W, W);
    const rim = ctx.createLinearGradient(0, 0, W, W); rim.addColorStop(0, '#fde68a'); rim.addColorStop(.5, '#b45309'); rim.addColorStop(1, '#fbbf24');
    ctx.beginPath(); ctx.arc(c, c, R0, 0, 7); ctx.fillStyle = rim; ctx.fill();
    ctx.beginPath(); ctx.arc(c, c, R0 - 8, 0, 7); ctx.fillStyle = '#1a1206'; ctx.fill();
    for (let k = 0; k < 28; k++) {
      const a = k / 28 * Math.PI * 2, on = spinning ? ((k + bulbPhase) % 2 === 0) : k % 2 === 0;
      ctx.beginPath(); ctx.arc(c + Math.cos(a) * (R0 - 4), c + Math.sin(a) * (R0 - 4), 4.5, 0, 7);
      ctx.fillStyle = on ? '#fff7d6' : '#7c5a12'; ctx.shadowColor = on ? '#fde68a' : 'transparent'; ctx.shadowBlur = on ? 10 : 0; ctx.fill();
    }
    ctx.shadowBlur = 0;
    if (!items.length) {
      ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fillStyle = '#16273f'; ctx.fill();
      ctx.fillStyle = '#8aa0bd'; ctx.font = '800 32px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Çarkı çevir', c, c);
      return;
    }
    const n = items.length, seg = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = rot + i * seg - Math.PI / 2, t = items[i];
      ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, r, a0, a0 + seg); ctx.closePath();
      ctx.fillStyle = t.col || crestColors(t)[0]; ctx.fill();
      if (n <= 60) { ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = n > 30 ? 1 : 2; ctx.stroke(); }
      ctx.save(); ctx.translate(c, c); ctx.rotate(a0 + seg / 2);
      const e = n <= 24 && t.logo ? getImg('img/' + t.logo, redraw) : null;
      const sz = clamp(seg * r * .6, 22, 74);
      if (e && e.ok) {
        const rr = r - sz * .62 - 8;
        ctx.translate(rr, 0); ctx.rotate(Math.PI / 2);
        if (t.nation) {
          ctx.save(); ctx.beginPath(); ctx.arc(0, 0, sz * .5, 0, 7); ctx.clip(); ctx.drawImage(e.img, -sz * .67, -sz * .5, sz * 1.34, sz); ctx.restore();
          ctx.beginPath(); ctx.arc(0, 0, sz * .5, 0, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(0, 0, sz * .56, 0, 7); ctx.fillStyle = '#ffffffee'; ctx.fill();
          ctx.drawImage(e.img, -sz * .42, -sz * .42, sz * .84, sz * .84);
        }
      } else if (n <= 60) {
        ctx.fillStyle = textOn(t.col || t.c1); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.font = `900 ${clamp(seg * r * .5, 11, 30)}px system-ui`;
        ctx.fillText(n <= 10 ? t.name.slice(0, 14) : t.short, r - 14, 0);
      }
      ctx.restore();
    }
    const gl = ctx.createRadialGradient(c * .7, c * .55, 10, c, c, r);
    gl.addColorStop(0, '#ffffff38'); gl.addColorStop(.6, '#ffffff00'); gl.addColorStop(1, '#00000055');
    ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fillStyle = gl; ctx.fill();
    const hg = ctx.createRadialGradient(c - 10, c - 10, 4, c, c, 52); hg.addColorStop(0, '#fff4c2'); hg.addColorStop(.6, '#f59e0b'); hg.addColorStop(1, '#92400e');
    ctx.beginPath(); ctx.arc(c, c, 50, 0, 7); ctx.fillStyle = hg; ctx.fill();
    ctx.beginPath(); ctx.arc(c, c, 40, 0, 7); ctx.fillStyle = '#0b1626'; ctx.fill();
    const ht = hub || under();
    const he = ht && ht.logo ? getImg('img/' + ht.logo, redraw) : null;
    if (he && he.ok) {
      ctx.save(); ctx.beginPath(); ctx.arc(c, c, 37, 0, 7); ctx.clip();
      if (ht.nation) ctx.drawImage(he.img, c - 50, c - 37, 100, 74);
      else { ctx.fillStyle = '#f4f7fb'; ctx.fillRect(c - 40, c - 40, 80, 80); ctx.drawImage(he.img, c - 28, c - 28, 56, 56); }
      ctx.restore();
    } else { ctx.fillStyle = '#fbbf24'; ctx.font = '900 30px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('⚽', c, c + 1); }
  }
  function under() {
    const n = items.length; if (!n) return null;
    const seg = Math.PI * 2 / n;
    let a = (-rot) % (Math.PI * 2); if (a < 0) a += Math.PI * 2;
    return items[Math.floor(a / seg) % n];
  }
  return {
    setItems(a) { if (!spinning) { items = a; hub = null; draw(); } },
    spin(a, target, dur) {
      items = a; hub = null;
      const n = a.length, seg = Math.PI * 2 / n, idx = a.indexOf(target);
      const want = -(idx * seg + (R() * .7 + .15) * seg);
      let end = rot - (rot % (Math.PI * 2)) + want - Math.PI * 2 * (dur ? Math.round(3 + dur / 900) : 0);
      while (end > rot - (dur ? Math.PI * 4 : 0)) end -= Math.PI * 2;
      if (!dur) { rot = end; hub = target; draw(); $('#wheel-label').innerHTML = chip(target); return Promise.resolve(target); }
      const start = rot, t0 = performance.now();
      spinning = true;
      return new Promise(res => {
        let lastU = null;
        function f(now) {
          const t = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - t, 4);
          rot = start + (end - start) * e; bulbPhase = Math.floor(now / 120);
          const u = under();
          if (u !== lastU) { lastU = u; $('#wheel-label').innerHTML = chip(u); SND.tick(); const p = $('.pointer'); p.classList.remove('tick'); void p.offsetWidth; p.classList.add('tick'); }
          draw();
          if (t < 1) requestAnimationFrame(f);
          else { spinning = false; hub = target; draw(); $('#wheel-label').innerHTML = chip(target); SND.pick(); res(target); }
        }
        requestAnimationFrame(f);
      });
    }
  };
})();

// ================= akış =================
let busy = false, looping = false;
$('#btn-spin').onclick = () => { if (!busy) step(); };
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
  try { if (G.type === 'kupa') await cupStep(); else await conquestStep(); }
  catch (e) { console.error(e); }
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
  $('#vs-row').innerHTML = ''; highlight(null);
  const A = pick(alive);
  await wheel.spin(alive, A, sp.wheel);
  const nbs = neighborsOf(A.i);
  if (!nbs.length) return;
  $('#vs-row').innerHTML = `${chip(A)} <span class="vs">⚔️</span> <span class="muted">?</span>`;
  await sleep(sp.pause * .6);
  setWheelStep(`2. çark: ${A.name} kime saldıracak? (komşular)`);
  const B = pick(nbs);
  await wheel.spin(nbs, B, sp.wheel * .8);
  const M = DATA.map, pairs = [];
  G.owner.forEach((o, ci) => { if (o === B.i) M.cells[ci].nb.forEach(n => { if (G.owner[n] === A.i) pairs.push([n, ci]); }); });
  const [cellA, cellB] = pick(pairs);
  highlight(cellA, cellB);
  $('#vs-row').innerHTML = `${chip(A)} <span class="vs">⚔️</span> ${chip(B)}`;
  banner(`${crestHTML(A, 'sm')} ${esc(A.name)} <span class="muted">→</span> ${esc(regionName(cellB))} ${crestHTML(B, 'sm')}`, 2600);
  await sleep(sp.pause * .7);
  const res = simulate(B, A, { knockout: true, comp: `${G.title} · Maç ${G.matchNo + 1} · ${regionName(cellB)}` });
  const W = res.winner === 'h' ? B : A, Lz = W === A ? B : A;
  const lostCells = [];
  if (G.rule === 'hepsi') G.owner.forEach((o, ci) => { if (o === Lz.i) { G.owner[ci] = W.i; lostCells.push(ci); } });
  else { const c = W === A ? cellB : cellA; G.owner[c] = W.i; lostCells.push(c); }
  const elim = !G.owner.includes(Lz.i);
  if (elim) { Lz.alive = false; Lz.elimBy = W.i; }
  const tr = transferBest(Lz, W);
  record(res, B, A, W, Lz, tr, { cells: lostCells, elim });
  await playMatch(res, B, A, tr, elim ? Lz : null, lostCells, W, true);
  updateMap(lostCells); highlight(null);
  if (elim) banner(`💥 ${crestHTML(Lz, 'sm')} ${esc(Lz.name)} haritadan silindi!`, 2600);
  afterMatch();
  const left = G.teams.filter(t => t.alive);
  if (left.length === 1) finish(left[0]);
}
async function cupStep() {
  const sp = SPEED[G.speed];
  if (!G.pool.length) nextRound();
  if (G.over) return;
  const pool = G.pool.map(i => G.teams[i]);
  setWheelStep(`${roundName(G.roundSize)} · 1. kura: takım`);
  $('#vs-row').innerHTML = ''; highlight(null);
  const A = pick(pool);
  await wheel.spin(pool, A, sp.wheel);
  G.pool = G.pool.filter(i => i !== A.i);
  if (!G.pool.length) {
    G.next.push(A.i); G.pairs.push({ a: A.i, b: null });
    banner(`${crestHTML(A, 'sm')} ${esc(A.name)} rakipsiz kaldı, bay geçti`, 2500);
    $('#vs-row').innerHTML = `${chip(A)} <span class="muted">bay geçti</span>`;
    save(); renderTab(); updateSub();
    await sleep(sp.pause);
    if (!G.pool.length) nextRound();
    return;
  }
  $('#vs-row').innerHTML = `${chip(A)} <span class="vs">⚔️</span> <span class="muted">?</span>`;
  await sleep(sp.pause * .5);
  setWheelStep(`${roundName(G.roundSize)} · 2. kura: rakip`);
  const rest = G.pool.map(i => G.teams[i]);
  const B = pick(rest);
  await wheel.spin(rest, B, sp.wheel * .8);
  G.pool = G.pool.filter(i => i !== B.i);
  highlight(G.owner.indexOf(A.i), G.owner.indexOf(B.i));
  $('#vs-row').innerHTML = `${chip(A)} <span class="vs">⚔️</span> ${chip(B)}`;
  await sleep(sp.pause * .6);
  const res = simulate(A, B, { knockout: true, neutral: true, comp: `${G.title} · ${roundName(G.roundSize)}` });
  const W = res.winner === 'h' ? A : B, Lz = W === A ? B : A;
  const lostCells = [];
  G.owner.forEach((o, ci) => { if (o === Lz.i) { G.owner[ci] = W.i; lostCells.push(ci); } });
  Lz.alive = false; Lz.elimBy = W.i;
  G.next.push(W.i);
  const tr = transferBest(Lz, W);
  G.pairs.push({ a: A.i, b: B.i, sa: res.score[0], sb: res.score[1], pens: res.pens ? [res.pens.h, res.pens.a] : null, w: W.i });
  record(res, A, B, W, Lz, tr, { cells: lostCells, elim: true });
  await playMatch(res, A, B, tr, Lz, lostCells, W, false);
  updateMap(lostCells); highlight(null);
  afterMatch();
  if (!G.pool.length) nextRound();
}
function nextRound() {
  if (G.pool.length) return;
  if (G.next.length === 1) return finish(G.teams[G.next[0]]);
  G.pool = G.next; G.next = []; G.pairs = []; G.round++; G.roundSize = G.pool.length;
  setWheelStep(); updateSub(); renderTab(); save();
  wheel.setItems(aliveForWheel()); $('#wheel-label').innerHTML = '—'; $('#vs-row').innerHTML = '';
  banner(`🏁 ${roundName(G.roundSize)} başlıyor!`, 2200);
}
function pstat(p, team) {
  let s = G.ps[p.id];
  if (!s) s = G.ps[p.id] = { n: p.n, t: team.i, pos: p.pos, m: 0, g: 0, a: 0, pg: 0, y: 0, r: 0, motm: 0, rs: 0 };
  s.t = team.i;
  return s;
}
function record(res, H, A, W, L, tr, extra) {
  G.matchNo++;
  G.log.unshift({
    no: G.matchNo, h: H.i, a: A.i, sh: res.score[0], sa: res.score[1], et: res.et, pens: res.pens ? [res.pens.h, res.pens.a] : null,
    w: W.i, l: L.i, sum: res.summary, tr, elim: extra.elim, cells: extra.cells.length, comp: res.comp, motm: res.motm ? res.motm.n : '',
    ev: res.events.filter(e => e.k === 'goal' || e.k === 'red' || e.k === 'penmiss').map(e => [e.m, e.icon, e.text, e.side])
  });
  if (G.log.length > 150) G.log.length = 150;
  const [sh, sa] = res.score;
  for (const [Tm, gf, ga] of [[H, sh, sa], [A, sa, sh]]) {
    Tm.pl++; Tm.gf += gf; Tm.ga += ga;
    const r = gf > ga ? 'G' : gf < ga ? 'M' : 'B';
    if (r === 'G') { Tm.w++; Tm.pts += 3; } else if (r === 'B') { Tm.d++; Tm.pts += 1; } else Tm.l++;
    Tm.form = [...(Tm.form || []), r].slice(-5);
  }
  // oyuncu istatistikleri (oyuncu kimliğiyle, transferden bağımsız)
  for (const [side, Tm] of [['h', H], ['a', A]]) for (const p of res.apps[side]) { const s = pstat(p, Tm); s.m++; s.rs += res.ratings[p.id] || 6; }
  for (const e of res.events) {
    const Tm = e.side === 'h' ? H : A;
    if (e.k === 'goal' && e.scorer && !e.og) { const s = pstat(e.scorer, Tm); s.g++; if (e.pen) s.pg++; }
    if (e.k === 'goal' && e.assist) pstat(e.assist, Tm).a++;
    if (e.k === 'yellow' && e.player) pstat(e.player, Tm).y++;
    if (e.k === 'red' && e.player) pstat(e.player, Tm).r++;
  }
  if (res.motm) pstat(res.motm, res.motmSide === 'h' ? H : A).motm++;
  if (tr && G.ps[tr.pid]) G.ps[tr.pid].t = tr.to;
}
function afterMatch() { renderTab(); updateSub(); updateMyCard(); save(); }
function finish(team) {
  if (!team) return;
  G.over = true; G.champion = team.i; G.auto = false; $('#g-auto').checked = false;
  $('#btn-spin').disabled = true;
  store.del(SAVE_KEY);
  updateSub(); renderTab(); updateMyCard();
  showChampion();
}
function showChampion() {
  const t = G.teams[G.champion];
  const mine = G.myTeam === t.i, r = teamRatings(t);
  const ts = Object.values(G.ps).filter(s => s.t === t.i && s.g > 0).sort((a, b) => b.g - a.g)[0];
  const best = Object.values(G.ps).filter(s => s.g > 0).sort((a, b) => b.g - a.g || b.a - a.a)[0];
  openInfo(`<div class="champ"><div class="trophy">🏆</div>
    <div style="display:flex;justify-content:center;margin:6px 0">${crestHTML(t, 'xl')}</div>
    <h2>${esc(t.name)} şampiyon!</h2>
    <p class="muted">${G.type === 'kupa' ? esc(G.title) + ' kupasını kaldırdı' : 'Haritanın tamamını fethetti'} · ${G.matchNo} maç oynandı</p>
    ${mine ? '<p style="color:#86efac;font-weight:900;font-size:18px">Senin takımın kazandı! 🎉</p>' : (G.myTeam != null ? `<p class="muted">Senin takımın ${esc(G.teams[G.myTeam].name)} bu kez olmadı.</p>` : '')}
    <div class="cs"><div><b>${t.w}</b>Galibiyet</div><div><b>${t.d}</b>Beraberlik</div><div><b>${t.l}</b>Yenilgi</div><div><b>${t.gf}-${t.ga}</b>Gol</div></div>
    <p>İlk 11 gücü: <b>${r.all.toFixed(1)}</b>${ts ? ` · Takımın golcüsü: <b>${esc(ts.n)}</b> (${ts.g})` : ''}${best ? `<br>👑 Gol kralı: <b>${esc(best.n)}</b> (${best.g} gol, ${esc(G.teams[best.t].name)})` : ''}</p>
    <div style="display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap">
      <button class="btn" id="ch-squad">Şampiyon kadro</button>
      <button class="btn primary" id="ch-again">Yeniden oyna</button>
    </div></div>`);
  confetti([t.col || t.c1, t.c2, '#fbbf24', '#ffffff']);
  SND.win();
  $('#ch-squad').onclick = () => showTeam(t.i);
  $('#ch-again').onclick = () => { closeInfo(); openSetup(DATA.id, G.type); };
}

// ================= maç simülasyonu =================
const T = {
  goalA: ['{a} ortaladı, {p} kafayı vurdu ve top ağlarda!', '{a} ara pası attı, {p} kaleciyle karşı karşıya kaldı ve affetmedi!',
    '{a} geriye çevirdi, {p} tek vuruşla topu filelere gönderdi!', 'Hızlı hücum! {a} çizgiye indi, {p} arka direkte tamamladı!',
    '{a} pasıyla topla buluşan {p} plase vuruşla uzak köşeyi buldu!', 'Korner! {a} kullandı, {p} yükseldi ve kafayla golü attı!',
    '{a} ile duvar pası yapan {p} ceza sahasına girdi ve ağları sarstı!', 'Kontra atak! {a} topu taşıdı, {p} soğukkanlı bitirdi!',
    '{a} uzun topu gönderdi, {p} göğsüyle yumuşattı ve voleyi yapıştırdı!'],
  goal: ['{p} ceza sahası dışından füzeyi ateşledi, top doksanda!', '{p} iki rakibini çalımladı ve topu ağlara yolladı!',
    '{p} serbest vuruştan topu barajın üzerinden ağlara gönderdi!', 'Karambolde top {p} önünde kaldı, gol!',
    '{p} kalecinin elinden dönen topu tamamladı!', '{p} yaptığı solo akınla takımını öne taşıyan golü attı!'],
  penAward: ['Penaltı! {f} ceza sahasında yerde kaldı, hakem beyaz noktayı gösterdi.', 'VAR incelemesi sonrası penaltı! Elle oynama var.', 'Penaltı kararı! {f} ceza sahasında indirildi.'],
  penGoal: ['{p} penaltıda kaleciyi ters köşeye yatırdı, gol!', '{p} penaltıyı orta direğin üstüne çaktı, gol!', '{p} beyaz noktadan hata yapmadı!'],
  penMiss: ['{gk} uzandı ve {p} tarafından kullanılan penaltıyı kurtardı!', '{p} penaltıda topu dışarı gönderdi!', '{p} penaltıda direğe nişan aldı, top dışarıda!'],
  og: ['Talihsiz an! {p} topu kendi kalesine gönderdi.', 'Kendi kalesine gol! {p} uzaklaştırmak isterken topu ağlara yolladı.'],
  var: ['{p} golü attı ama VAR ofsayt gerekçesiyle golü iptal etti!', '{p} topu ağlara gönderdi, ancak öncesinde faul var: gol geçersiz!'],
  yellow: ['{p} sert müdahalesi nedeniyle sarı kart gördü.', '{p} itirazdan sarı kart gördü.', '{p} taktik faul yaptı, sarı kart.', 'Hakem sarı kartını {p} için çıkardı.'],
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
  let lH = base * Math.exp(.068 * (rH.A - rA.D)) * (opts.neutral ? 1 : 1.1) - .08;
  let lA = base * Math.exp(.068 * (rA.A - rH.D)) / (opts.neutral ? 1 : 1.05) - .08;
  lH = clamp(lH, .15, 4.3); lA = clamp(lA, .12, 4.0);
  const mk = (team, lam, r) => ({ team, on: xiPlayers(team).map(p => ({ ...p })), bench: benchPlayers(team).map(p => ({ ...p })), lam, reds: 0, yel: new Set(), subs: 0, cameOn: new Set(), r, apps: new Map() });
  const S = { h: mk(H, lH, rH), a: mk(A, lA, rA) };
  for (const s of ['h', 'a']) S[s].on.forEach(p => S[s].apps.set(p.id, p));
  const score = { h: 0, a: 0 };
  const events = [];
  const st = { h: { shots: 0, on: 0, corners: 0, yel: 0, red: 0, fouls: 0 }, a: { shots: 0, on: 0, corners: 0, yel: 0, red: 0, fouls: 0 } };
  const contrib = {};
  const addC = (p, v) => { if (p) contrib[p.id] = (contrib[p.id] || 0) + v; };
  const other = s => s === 'h' ? 'a' : 'h';
  const gkOf = s => S[s].on.find(p => p.line === 'GK') || S[s].on[0];
  const scorerW = p => ({ ST: 6, CF: 6, LW: 4.5, RW: 4.5, CAM: 3.5, LM: 3, RM: 3, CM: 1.8, CDM: 1.1, LB: .8, RB: .8, LWB: .9, RWB: .9, CB: .7, GK: .01 }[p.pos] || 1) * Math.pow(Math.max(1, p.ovr - 45), 1.3);
  const assistW = p => ({ CAM: 5, LM: 4.5, RM: 4.5, LW: 4.5, RW: 4.5, CM: 3.5, ST: 3, CF: 3, CDM: 1.5, LB: 2.5, RB: 2.5, LWB: 2.8, RWB: 2.8, CB: .8, GK: .1 }[p.pos] || 1) * Math.pow(Math.max(1, p.ovr - 45), 1.2);
  const cardW = p => ({ CB: 3, CDM: 3, LB: 2, RB: 2, CM: 2, GK: .3 }[p.pos] || 1);
  const outfield = s => S[s].on.filter(p => p.line !== 'GK');
  const ml = (m, extra) => extra ? `${m}+${extra}'` : `${m}'`;
  let tnow = 0;
  const push = (m, side, k, icon, text, x = {}) => events.push({ m, t: tnow, side, k, icon, text, score: [score.h, score.a], ...x });
  let fluff = 0; const usedTxt = new Set();

  function minute(m, label, factor = 1) {
    for (const s of ['h', 'a']) {
      const o = other(s), me = S[s];
      if (!outfield(s).length) continue;
      const redMul = Math.pow(.78, me.reds) * Math.pow(1.12, S[o].reds);
      const late = (m >= 80 && score[s] < score[o]) ? 1.18 : 1;
      if (R() < me.lam / 90 * redMul * late * factor) {
        st[s].shots++; st[s].on++;
        if (R() < .04) { const p = wpick(outfield(s), scorerW); push(label, s, 'var', '🖥️', fill(pick(T.var), { p: p.n })); continue; }
        if (R() < .03) {
          const defs = S[o].on.filter(x => x.line === 'DEF');
          const p = pick(defs.length ? defs : outfield(o));
          score[s]++;
          push(label, s, 'goal', '⚽', fill(pick(T.og), { p: p.n }), { scorer: p, og: true });
          addC(p, -1); continue;
        }
        const p = wpick(outfield(s), scorerW);
        let a = null;
        if (R() < .82) { const c = S[s].on.filter(x => x.id !== p.id && x.line !== 'GK'); if (c.length) a = wpick(c, assistW); }
        score[s]++;
        push(label, s, 'goal', '⚽', a ? fill(pick(T.goalA), { p: p.n, a: a.n }) : fill(pick(T.goal), { p: p.n }), { scorer: p, assist: a });
        addC(p, 3); addC(a, 2); addC(gkOf(o), -.6); continue;
      }
      if (R() < .0013 * factor * redMul) {
        const f = wpick(outfield(s), scorerW);
        st[s].shots++;
        push(label, s, 'pen', '🎯', fill(pick(T.penAward), { f: f.n }));
        const taker = [...outfield(s)].sort((x, y) => scorerW(y) - scorerW(x))[0];
        const gk = gkOf(o);
        if (R() < clamp(.76 + (taker.ovr - 75) * .006 - (gk.ovr - 75) * .005, .6, .9)) {
          score[s]++; st[s].on++;
          push(label, s, 'goal', '⚽', fill(pick(T.penGoal), { p: taker.n }) + ' <span class="muted">(P)</span>', { scorer: taker, pen: true });
          addC(taker, 3);
        } else { push(label, s, 'penmiss', '❌', fill(pick(T.penMiss), { p: taker.n, gk: gk.n })); addC(gk, 2.5); addC(taker, -1.2); }
        if (R() < .35 && outfield(o).length >= 8) card(label, o, wpick(outfield(o), cardW));
        continue;
      }
      if (outfield(s).length >= 8) {
        if (R() < .021 * factor) card(label, s, wpick(outfield(s), cardW));
        else if (R() < .0007 * factor) sendOff(label, s, wpick(outfield(s), cardW), pick(T.red), '🟥');
      }
      if (fluff < 9 && R() < .03 * factor * (me.lam / 1.4)) {
        st[s].shots++;
        const p = wpick(outfield(s), scorerW), gk = gkOf(o), kind = R();
        const k = kind < .45 ? 'save' : kind < .65 ? 'post' : 'miss';
        let txt = null;
        for (let tries = 0; tries < 4 && !txt; tries++) { const c = fill(pick(T[k]), { p: p.n, gk: gk.n }); if (!usedTxt.has(c)) txt = c; }
        if (txt) { usedTxt.add(txt); fluff++; if (k === 'save') { st[s].on++; addC(gk, .7); } else addC(p, -.2); push(label, s, k, k === 'save' ? '🧤' : k === 'post' ? '🥅' : '😱', txt); }
      } else if (R() < .12 * factor) { st[s].shots++; if (R() < .35) { st[s].on++; addC(gkOf(o), .15); } }
      if (R() < .055 * factor) st[s].corners++;
      if (R() < .14 * factor) st[s].fouls++;
      if (R() < .0016 * factor) { const p = pick(outfield(s)); const rep = subFor(s, p); if (rep) push(label, s, 'inj', '🚑', fill(pick(T.inj), { p: p.n, s: rep.n })); }
    }
  }
  function card(label, s, p) {
    st[s].fouls++;
    if (S[s].yel.has(p.id) && R() < .7) { const alt = outfield(s).filter(x => !S[s].yel.has(x.id)); if (alt.length) p = wpick(alt, cardW); }
    if (S[s].yel.has(p.id)) { sendOff(label, s, p, pick(T.red2), '🟨🟥'); return; }
    S[s].yel.add(p.id); st[s].yel++;
    push(label, s, 'yellow', '🟨', fill(pick(T.yellow), { p: p.n }), { player: p });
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
    me.subs++; me.cameOn.add(rep.id); me.apps.set(rep.id, rep);
    return rep;
  }
  function doSubs(label, s) {
    const me = S[s], o = other(s), n = 1 + Math.floor(R() * 2);
    for (let k = 0; k < n; k++) {
      let pool = outfield(s).filter(p => !me.cameOn.has(p.id));
      if (score[s] < score[o] && pool.some(p => p.line !== 'DEF')) pool = pool.filter(p => p.line !== 'DEF');
      const out = pool.sort((x, y) => x.ovr - y.ovr)[Math.floor(R() * Math.min(3, pool.length))];
      if (!out) return;
      const rep = subFor(s, out);
      if (rep) push(label, s, 'sub', '🔄', fill(pick(T.sub), { p: out.n, s: rep.n }));
    }
  }
  const s1 = 1 + Math.floor(R() * 4), s2 = 2 + Math.floor(R() * 6);
  for (let m = 1; m <= 45; m++) { tnow = m; minute(m, ml(m)); }
  for (let e = 1; e <= s1; e++) { tnow = 45 + e * .1; minute(45, ml(45, e)); }
  tnow = 45.9; push('İY', null, 'info', '⏸️', `İlk yarı sona erdi: ${esc(H.name)} ${score.h}-${score.a} ${esc(A.name)}`);
  for (let m = 46; m <= 90; m++) {
    tnow = m;
    if (m === 60 || m === 72) for (const s of ['h', 'a']) if (R() < .8) doSubs(ml(m), s);
    minute(m, ml(m));
  }
  for (let e = 1; e <= s2; e++) { tnow = 90 + e * .1; minute(90, ml(90, e)); }
  let et = false, pens = null;
  const regular = [score.h, score.a];
  if (opts.knockout && score.h === score.a) {
    et = true; tnow = 90.9;
    push("90'", null, 'info', '⏱️', `Normal süre ${score.h}-${score.a} bitti. Uzatmalara gidiliyor!`);
    for (let m = 91; m <= 120; m++) { tnow = m; if (m === 106) push("105'", null, 'info', '🔁', `Uzatmaların ilk yarısı bitti: ${score.h}-${score.a}`); minute(m, ml(m), .95); }
    if (score.h === score.a) { tnow = 120.5; push("120'", null, 'info', '🎯', 'Uzatmalarda da eşitlik bozulmadı. Seri penaltı atışları!'); pens = shootout(); }
  }
  function shootout() {
    const order = s => [...outfield(s)].sort((x, y) => (scorerW(y) + y.ovr) - (scorerW(x) + x.ovr));
    const oh = order('h'), oa = order('a'), gh = gkOf('h'), ga = gkOf('a');
    const res = { h: 0, a: 0, seq: [] };
    const kick = (s, i) => {
      const list = s === 'h' ? oh : oa, t = list[i % list.length], gk = s === 'h' ? ga : gh;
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
  const winner = pens ? (pens.h > pens.a ? 'h' : 'a') : score.h !== score.a ? (score.h > score.a ? 'h' : 'a') : null;
  const maxDef = { h: 0, a: 0 };
  for (const e of events) if (e.k === 'goal') { maxDef.h = Math.max(maxDef.h, e.score[1] - e.score[0]); maxDef.a = Math.max(maxDef.a, e.score[0] - e.score[1]); }
  for (const s of ['h', 'a']) if (score[other(s)] === 0) { addC(gkOf(s), 1.5); S[s].on.filter(p => p.line === 'DEF').forEach(p => addC(p, .6)); }
  const ratings = {}, apps = { h: [...S.h.apps.values()], a: [...S.a.apps.values()] };
  let motm = null, motmSide = null, best = -99;
  for (const s of ['h', 'a']) {
    const bonus = winner === s ? .35 : winner ? -.25 : 0;
    for (const p of apps[s]) {
      const v = clamp(6.3 + (contrib[p.id] || 0) * .55 + bonus + (p.ovr - 75) * .022 + (R() * .6 - .3) - (S[s].cameOn.has(p.id) ? .2 : 0), 3, 10);
      ratings[p.id] = Math.round(v * 10) / 10;
      if (v > best) { best = v; motm = p; motmSide = s; }
    }
  }
  if (motm) ratings[motm.id] = Math.max(ratings[motm.id], 7.5);
  const poss = clamp(Math.round(50 + (rH.mid - rA.mid) * 1.3 + (R() * 8 - 4) + (S.a.reds - S.h.reds) * 5), 26, 74);
  for (const s of ['h', 'a']) { st[s].on = Math.max(st[s].on, score[s]); st[s].shots = Math.max(st[s].shots, st[s].on + Math.floor(R() * 3)); }
  const res = { score: [score.h, score.a], regular, et, pens, winner, events, motm, motmSide, poss, st, comp: opts.comp || '', maxDef, rH, rA, ratings, apps };
  res.summary = summarize(res, H, A);
  return res;
}
function summarize(res, H, A) {
  const [sh, sa] = res.score;
  const W = res.winner === 'h' ? H : A;
  const ws = res.winner === 'h' ? sh : sa, ls = res.winner === 'h' ? sa : sh;
  const parts = [];
  const rW = res.winner === 'h' ? res.rH : res.rA, rL = res.winner === 'h' ? res.rA : res.rH;
  if (res.pens) parts.push(`${pick(['Nefes kesen maç', 'Gergin bir mücadele', 'Kader anı'])}: normal süre${res.et ? ' ve uzatmalar' : ''} <b>${sh}-${sa}</b> bitti, penaltılarda <b>${esc(W.name)}</b> ${res.winner === 'h' ? res.pens.h + '-' + res.pens.a : res.pens.a + '-' + res.pens.h} kazandı.`);
  else if (res.et) parts.push(`Normal süre ${res.regular[0]}-${res.regular[1]} bitti; uzatmalarda gelen golle <b>${esc(W.name)}</b> ${ws}-${ls} kazandı.`);
  else {
    const d = ws - ls;
    const v = d >= 4 ? pick(['farklı kazandı', 'rakibini darmadağın etti', 'gol yağdırdı']) : d >= 2 ? pick(['net bir galibiyet aldı', 'rahat kazandı', 'üstünlüğünü skora yansıttı']) : pick(['kıl payı kazandı', 'zorlu maçtan galip çıktı', 'tek golle güldü']);
    parts.push(`<b>${esc(W.name)}</b> ${ws}-${ls} ${v}.`);
  }
  if (rL.all - rW.all >= 4) parts.push(pick(['Büyük sürpriz! Kağıt üzerinde zayıf olan taraf kazandı.', 'Günün sürprizi: favori takım sahadan eli boş ayrıldı.']));
  const md = res.winner === 'h' ? res.maxDef.h : res.maxDef.a;
  if (md >= 2) parts.push(`${esc(W.name)} ${md} farklı geriden gelerek muhteşem bir geri dönüşe imza attı!`);
  else if (md === 1 && !res.pens) parts.push(`${esc(W.name)} geriye düştüğü maçta geri dönmeyi bildi.`);
  const goalsBy = side => res.events.filter(e => e.k === 'goal' && e.side === side).map(e => `${esc(e.og ? e.scorer.n + ' (k.k.)' : e.scorer.n)} ${e.m}${e.pen ? ' (P)' : ''}`);
  const gh = goalsBy('h'), ga = goalsBy('a');
  if (gh.length || ga.length) parts.push(`<br>⚽ ${gh.length ? `<b>${esc(H.name)}</b>: ${gh.join(', ')}` : ''}${gh.length && ga.length ? ' · ' : ''}${ga.length ? `<b>${esc(A.name)}</b>: ${ga.join(', ')}` : ''}`);
  else if (!res.pens) parts.push('Gol sesi çıkmadı.');
  const reds = res.events.filter(e => e.k === 'red').map(e => esc(e.player.n));
  if (reds.length) parts.push(`<br>🟥 Kırmızı kart: ${reds.join(', ')}.`);
  const pm = res.events.filter(e => e.k === 'penmiss').length;
  if (pm) parts.push(`<br>❌ Maç içinde ${pm} penaltı kaçtı.`);
  if (res.pens) { const m = res.pens.seq.filter(k => !k.ok).map(k => esc(k.n)); if (m.length) parts.push(`<br>🎯 Seride kaçıranlar: ${m.join(', ')}.`); }
  if (res.motm) parts.push(`<br>⭐ Maçın adamı: <b>${esc(res.motm.n)}</b> (${res.ratings[res.motm.id].toFixed(1)})`);
  return parts.join(' ');
}

// ================= maç penceresi =================
let skipFlag = false;
$('#m-skip').onclick = () => { skipFlag = true; };
function setScore(h, a, bump) {
  const H = $('#m-sh'), A = $('#m-sa');
  if (bump && +H.textContent !== h) { H.classList.remove('bump'); void H.offsetWidth; H.classList.add('bump'); }
  if (bump && +A.textContent !== a) { A.classList.remove('bump'); void A.offsetWidth; A.classList.add('bump'); }
  H.textContent = h; A.textContent = a;
}
async function goalFX(e, team, ms) {
  if (!ms) return;
  const fx = $('#goal-fx');
  fx.innerHTML = `<div class="rays"></div><div class="gf"><div class="gt">GOOOL!</div>${crestHTML(team, 'lg')}<div class="gn">${esc(e.og ? e.scorer.n + ' (kendi kalesine)' : e.scorer.n)} ${esc(e.m)}</div></div>`;
  fx.classList.remove('hidden');
  SND.goal();
  confetti([team.col || team.c1, team.c2, '#ffffff'], 90, 1600);
  await sleep(ms);
  fx.classList.add('hidden');
}
function playMatch(res, H, A, tr, elimTeam, lostCells, W, homeGame) {
  return new Promise(async resolve => {
    const sp = SPEED[G.speed];
    const modal = $('#match-modal');
    skipFlag = sp.match === 0;
    $('#m-comp').textContent = res.comp;
    const box = (t, r, home) => `${crestHTML(t, 'lg')}<div>${esc(t.name)}</div><div class="sb-r">İlk 11: ${r.all.toFixed(1)}${home ? ' · 🏟️ Ev sahibi' : ''}</div>`;
    $('#m-home').innerHTML = box(H, res.rH, homeGame);
    $('#m-away').innerHTML = box(A, res.rA, false);
    setScore(0, 0); $('#m-min').textContent = "0'";
    $('#m-pens').classList.add('hidden'); $('#m-pens').textContent = '';
    $('#m-feed').innerHTML = ''; $('#m-after').classList.add('hidden'); $('#m-after').innerHTML = '';
    $('#m-close').classList.add('hidden'); $('#m-skip').classList.remove('hidden');
    $('#goal-fx').classList.add('hidden');
    $('#m-progress').style.width = '0%';
    const ball = $('#m-ball'); ball.style.left = '50%';
    modal.classList.remove('hidden');
    if (!skipFlag) SND.whistle(1);
    const feed = $('#m-feed');
    const total = res.et ? 120 : 90;
    const addEv = e => {
      const d = document.createElement('div');
      const side = e.side ? (e.side === 'h' ? H : A) : null;
      d.className = 'ev ' + (e.side === 'a' ? 'a ' : '') + (e.k === 'goal' ? 'goal' : e.k === 'info' ? 'info' : e.k === 'red' ? 'red' : '');
      d.innerHTML = `<div class="em">${esc(e.m)}</div><div class="ei">${e.icon}</div><div class="et">${side ? crestHTML(side, 'xs') + ' ' : ''}${e.text}</div>`;
      feed.appendChild(d); feed.scrollTop = feed.scrollHeight;
      if (e.k === 'goal' || e.k === 'info') setScore(e.score[0], e.score[1], e.k === 'goal');
      if (e.side) ball.style.left = (e.side === 'h' ? 72 + R() * 18 : 10 + R() * 18) + '%';
    };
    if (!skipFlag) {
      const dur = sp.match * (res.et ? 1.25 : 1);
      let idx = 0, played = 0, last = performance.now();
      while (true) {
        const now = performance.now(); played += now - last; last = now;
        const t = skipFlag ? 1 : clamp(played / dur, 0, 1), cur = t * total;
        let goalEv = null;
        while (idx < res.events.length && (res.events[idx].t <= cur || t >= 1)) {
          const e = res.events[idx++]; addEv(e);
          if (e.k === 'goal' && !skipFlag) { goalEv = e; break; }
        }
        $('#m-min').textContent = Math.min(total, Math.floor(cur)) + "'";
        $('#m-progress').style.width = (t * 100) + '%';
        if (goalEv) { await goalFX(goalEv, goalEv.side === 'h' ? H : A, sp.goal); last = performance.now(); continue; }
        if (t >= 1) break;
        if (R() < .08) ball.style.left = clamp(50 + (res.poss - 50) * .6 + (R() * 60 - 30), 8, 92) + '%';
        await new Promise(r => requestAnimationFrame(r));
      }
      while (idx < res.events.length) addEv(res.events[idx++]);
    } else res.events.forEach(addEv);
    $('#m-min').textContent = res.et ? "120'" : 'MS';
    $('#m-progress').style.width = '100%';
    setScore(res.score[0], res.score[1]);
    if (res.pens) {
      const pe = $('#m-pens'); pe.classList.remove('hidden');
      let h = 0, a = 0;
      for (const k of res.pens.seq) {
        if (k.ok) k.s === 'h' ? h++ : a++;
        const d = document.createElement('div'); d.className = 'ev ' + (k.s === 'a' ? 'a' : '');
        d.innerHTML = `<div class="em">P</div><div class="ei">${k.ok ? '✅' : '❌'}</div><div class="et">${crestHTML(k.s === 'h' ? H : A, 'xs')} ${esc(k.n)} ${k.ok ? 'penaltıyı gole çevirdi' : pick(['penaltıyı kaçırdı', 'karşısında ' + esc(k.gk) + ' kurtardı', 'direğe nişanladı'])} <span class="muted">(${h}-${a})</span></div>`;
        feed.appendChild(d); feed.scrollTop = feed.scrollHeight;
        pe.textContent = `Penaltılar: ${h} - ${a}`;
        if (!skipFlag && sp.pen) { if (k.ok) SND.tone(660, .12, 'triangle', .06); await sleep(sp.pen); }
      }
    }
    if (!skipFlag) SND.whistle(3);
    const L = W === H ? A : H;
    const pct = (a, b) => (a + b) ? Math.round(a / (a + b) * 100) : 50;
    const colH = H.col || crestColors(H)[0];
    let colA = A.col || crestColors(A)[0];
    if (cdist(colH, colA) < 90) colA = '#94a3b8';
    const statRow = (lbl, a, b, an, bn) => `<div class="sl">${lbl}</div><div class="sv">${a}</div><div class="sbar"><i style="width:${pct(an ?? a, bn ?? b)}%;background:${colH}"></i><i style="width:${100 - pct(an ?? a, bn ?? b)}%;background:${colA}"></i></div><div class="sv">${b}</div>`;
    const sh = res.st.h, sa = res.st.a;
    const conquer = G.type === 'kupa' ? `<b>${esc(W.name)}</b> bir üst tura yükseldi${lostCells.length ? ' ve ' + esc(L.name) + ' topraklarını aldı' : ''}.` :
      `<b>${esc(W.name)}</b> ${lostCells.length > 1 ? lostCells.length + ' bölgeyi' : esc(regionName(lostCells[0])) + ' bölgesini'} ele geçirdi.`;
    const rateList = side => res.apps[side].map(p => ({ p, r: res.ratings[p.id] })).sort((x, y) => y.r - x.r).slice(0, 6)
      .map(x => `<div class="rt"><span class="rv ${rateClass(x.r)}">${x.r.toFixed(1)}</span>${esc(x.p.n)}${res.motm && res.motm.id === x.p.id ? ' ⭐' : ''}</div>`).join('');
    let after = `<div class="sum">${res.summary}</div><div class="sum">🗺️ ${conquer}</div>`;
    if (tr) after += `<div class="transfer"><div class="tr-arrow">${crestHTML(L, 'sm')}<i>➜</i>${crestHTML(W, 'sm')}</div><div><b>${esc(tr.name)}</b> <span class="muted">(${tr.pos}, ${tr.ovr})</span> kaybeden takımın en iyi oyuncusu olarak <b>${esc(W.name)}</b> kadrosuna katıldı.<br>
        ${tr.xi ? `✅ İlk 11'e girdi${tr.out ? ` · ${esc(tr.out)} (${tr.outOvr}) yedeğe çekildi` : ''}` : '🪑 İlk 11\'deki oyunculardan güçlü değil, yedek kulübesine geçti.'}</div></div>`;
    if (elimTeam) after += `<div class="elim">${crestHTML(elimTeam, 'sm')} 💥 ${esc(elimTeam.name)} ${G.type === 'kupa' ? 'kupadan elendi.' : 'haritadan silindi!'}</div>`;
    if (G.myTeam != null && (H.i === G.myTeam || A.i === G.myTeam))
      after += W.i === G.myTeam ? `<div class="sum" style="border-color:#166534">🎉 Takımın kazandı!</div>` : `<div class="sum" style="border-color:#7f1d1d">😞 Takımın kaybetti.${L.alive ? '' : ' Yolculuk burada bitti, istersen izlemeye devam edebilirsin.'}</div>`;
    after += `<div class="stats">${statRow('Topla oynama %', res.poss, 100 - res.poss)}${statRow('Şut', sh.shots, sa.shots)}${statRow('İsabetli şut', sh.on, sa.on)}${statRow('Korner', sh.corners, sa.corners)}${statRow('Faul', sh.fouls, sa.fouls)}${statRow('Sarı / kırmızı', sh.yel + ' / ' + sh.red, sa.yel + ' / ' + sa.red, sh.yel + sh.red * 2, sa.yel + sa.red * 2)}</div>
      <div class="opt-label">Oyuncu puanları</div><div class="rate-cols"><div>${rateList('h')}</div><div>${rateList('a')}</div></div>`;
    const af = $('#m-after'); af.innerHTML = after; af.classList.remove('hidden'); af.scrollTop = 0;
    $('#m-skip').classList.add('hidden');
    const close = () => { modal.classList.add('hidden'); resolve(); };
    $('#m-close').classList.remove('hidden');
    $('#m-close').onclick = close;
    if (G.auto) {
      await sleep(sp.match === 0 ? 700 : Math.max(1800, sp.pause * 2.4));
      if (!modal.classList.contains('hidden')) close();
    }
  });
}

// ================= panel =================
let curTab = 'durum', golMode = 'g';
$$('.tabs button').forEach(b => b.onclick = () => { curTab = b.dataset.tab; $$('.tabs button').forEach(x => x.classList.toggle('on', x === b)); renderTab(); });
function renderTab() {
  const body = $('#tab-body'); if (!G) return;
  if (curTab === 'durum') body.innerHTML = G.type === 'kupa' ? cupView() : territoryView();
  else if (curTab === 'puan') body.innerHTML = tableView();
  else if (curTab === 'gol') body.innerHTML = scorersView();
  else if (curTab === 'gecmis') body.innerHTML = logView();
  else body.innerHTML = G.myTeam != null ? squadHTML(G.teams[G.myTeam]) : `<p class="muted">Takım seçmeden izliyorsun. Haritada bir bölgeye ya da listelerdeki bir takıma tıklayarak kadrosunu görebilirsin.</p>`;
  $$('#tab-body [data-team]').forEach(r => r.onclick = () => showTeam(+r.dataset.team));
  $$('#tab-body [data-log]').forEach(r => r.onclick = () => showLog(+r.dataset.log));
  $$('#tab-body [data-gm]').forEach(b => b.onclick = () => { golMode = b.dataset.gm; renderTab(); });
}
function territoryView() {
  const n = DATA.map.cells.length;
  const cnt = {}; G.owner.forEach(o => cnt[o] = (cnt[o] || 0) + 1);
  const rows = [...G.teams].sort((a, b) => (cnt[b.i] || 0) - (cnt[a.i] || 0) || b.alive - a.alive || teamRatings(b).all - teamRatings(a).all);
  return rows.map(t => {
    const c = cnt[t.i] || 0;
    return `<div class="row ${t.alive ? '' : 'dead'} ${t.i === G.myTeam ? 'me' : ''}" data-team="${t.i}">${crestHTML(t, 'sm')}
      <div class="r-name">${esc(t.name)}${t.alive ? '' : ` <span class="muted small">· ${esc(G.teams[t.elimBy] ? G.teams[t.elimBy].short : '')} eledi</span>`}
      <div class="bar"><i style="width:${c ? Math.max(2, c / n * 100) : 0}%;background:${t.col || t.c1}"></i></div></div>
      <div class="r-val">${teamRatings(t).all.toFixed(1)}</div><div class="r-big">${c}</div></div>`;
  }).join('') + `<p class="muted small">Sağdaki sayı bölge sayısı, gri sayı ilk 11 ortalaması.</p>`;
}
function tableView() {
  const rows = [...G.teams].sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || b.w - a.w || a.name.localeCompare(b.name, 'tr'));
  const form = f => (f || []).map(x => `<span style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:1px;background:${x === 'G' ? '#22c55e' : x === 'B' ? '#a3a3a3' : '#ef4444'}"></span>`).join('');
  return `<table class="tbl"><thead><tr><th>#</th><th class="l">Takım</th><th>O</th><th>G</th><th>B</th><th>M</th><th>AV</th><th>P</th></tr></thead><tbody>${rows.map((t, k) => `
    <tr class="${t.i === G.myTeam ? 'me' : ''} ${t.alive ? '' : 'dead'} ${k < 4 && t.pl ? 'gold' : ''}" data-team="${t.i}"><td class="pos">${k + 1}</td>
    <td class="l"><div class="tn">${crestHTML(t, 'xs')}<span>${esc(t.name)}</span></div><div>${form(t.form)}</div></td>
    <td>${t.pl}</td><td>${t.w}</td><td>${t.d}</td><td>${t.l}</td><td>${t.gf - t.ga > 0 ? '+' : ''}${t.gf - t.ga}</td><td class="pts">${t.pts}</td></tr>`).join('')}</tbody></table>
    <p class="muted small">Galibiyet 3, beraberlik 1 puan. Penaltılarla biten maçlar beraberlik sayılır. Sıralama: puan, averaj, atılan gol.</p>`;
}
function scorersView() {
  const all = Object.entries(G.ps).map(([id, s]) => ({ id: +id, ...s, avg: s.m ? s.rs / s.m : 0 }));
  let rows;
  if (golMode === 'a') rows = all.filter(s => s.a > 0).sort((x, y) => y.a - x.a || y.g - x.g || x.m - y.m);
  else if (golMode === 'r') { const minM = clamp(Math.floor(G.matchNo / 25) + 2, 2, 5); rows = all.filter(s => s.m >= minM).sort((x, y) => y.avg - x.avg); }
  else rows = all.filter(s => s.g > 0).sort((x, y) => y.g - x.g || x.pg - y.pg || y.a - x.a || x.m - y.m);
  rows = rows.slice(0, 50);
  const tabs = `<div class="subtabs"><button data-gm="g" class="${golMode === 'g' ? 'on' : ''}">⚽ Gol</button><button data-gm="a" class="${golMode === 'a' ? 'on' : ''}">🅰️ Asist</button><button data-gm="r" class="${golMode === 'r' ? 'on' : ''}">⭐ Puan</button></div>`;
  if (!rows.length) return tabs + '<p class="muted">Henüz veri yok. Maçlar oynandıkça burası dolacak.</p>';
  const b = (k, v) => golMode === k ? `<td class="pts">${v}</td>` : `<td>${v}</td>`;
  return tabs + `<table class="tbl"><thead><tr><th>#</th><th class="l">Oyuncu</th><th>M</th><th>G</th><th>A</th><th>Ort</th></tr></thead><tbody>${rows.map((s, k) => {
    const t = G.teams[s.t];
    return `<tr data-team="${s.t}" class="${s.t === G.myTeam ? 'me' : ''}"><td class="pos">${k + 1}</td><td class="l"><div class="tn">${crestHTML(t, 'xs')}<span>${esc(s.n)}</span></div><div class="muted small">${esc(t.short)}${s.pg ? ` · ${s.pg} pen.` : ''}${s.motm ? ` · ${s.motm}⭐` : ''}</div></td>
      <td>${s.m}</td>${b('g', s.g)}${b('a', s.a)}${b('r', s.avg.toFixed(2))}</tr>`;
  }).join('')}</tbody></table><p class="muted small">Oyuncunun golleri transfer olsa da kendisiyle birlikte sayılır; logo şu an oynadığı takımı gösterir. M: maç, Ort: ortalama maç puanı.</p>`;
}
function cupView() {
  const T_ = i => G.teams[i];
  let h = `<div class="round-title">🏁 ${roundName(G.roundSize)} · ${G.pool.length} takım kurada bekliyor</div>`;
  for (const p of G.pairs) {
    const a = T_(p.a);
    if (p.b == null) { h += `<div class="pair"><div class="t">${crestHTML(a, 'xs')} ${esc(a.name)}</div><div class="s muted">bay</div><div></div></div>`; continue; }
    const b = T_(p.b);
    h += `<div class="pair"><div class="t ${p.w === a.i ? '' : 'lose'}">${crestHTML(a, 'xs')} ${esc(a.name)}</div><div class="s">${p.sa}-${p.sb}${p.pens ? `<span class="muted small"> (p ${p.pens[0]}-${p.pens[1]})</span>` : ''}</div><div class="t r ${p.w === b.i ? '' : 'lose'}">${esc(b.name)} ${crestHTML(b, 'xs')}</div></div>`;
  }
  const list = (title, arr) => arr.length ? `<div class="round-title">${title} (${arr.length})</div>` + arr.map(i => `<div class="row" data-team="${i}">${crestHTML(T_(i), 'sm')}<div class="r-name">${esc(T_(i).name)}</div><div class="r-val">${teamRatings(T_(i)).all.toFixed(1)}</div></div>`).join('') : '';
  return h + list('✅ Tur atlayanlar', G.next) + list('🎡 Kurada bekleyenler', G.pool);
}
function logView() {
  if (!G.log.length) return '<p class="muted">Henüz maç oynanmadı. Çarkı çevir!</p>';
  return G.log.slice(0, 120).map(l => {
    const H = G.teams[l.h], A = G.teams[l.a];
    return `<div class="log-item" data-log="${l.no}"><div class="muted small" style="margin-bottom:5px">#${l.no} · ${esc((l.comp || '').split(' · ').slice(-1)[0])}</div>
      <div class="li-score"><div class="t ${l.w === H.i ? 'w' : 'lz'}">${crestHTML(H, 'sm')}<span>${esc(H.name)}</span></div>
      <div class="sc">${l.sh}-${l.sa}</div><div class="t r ${l.w === A.i ? 'w' : 'lz'}"><span>${esc(A.name)}</span>${crestHTML(A, 'sm')}</div></div>
      <div class="li-sub">${l.pens ? `Penaltılar ${l.pens[0]}-${l.pens[1]} · ` : l.et ? 'Uzatmalarda · ' : ''}${l.motm ? '⭐ ' + esc(l.motm) : ''}${l.tr ? ` · 🔁 ${esc(l.tr.name)} → ${esc(G.teams[l.tr.to].short)} ${l.tr.xi ? '(ilk 11)' : '(yedek)'}` : ''}${l.elim ? ` · 💥 ${esc(G.teams[l.l].name)} ${G.type === 'kupa' ? 'elendi' : 'silindi'}` : ''}</div></div>`;
  }).join('');
}
function showLog(no) {
  const l = G.log.find(x => x.no === no); if (!l) return;
  const H = G.teams[l.h], A = G.teams[l.a];
  openInfo(`<div class="m-comp" style="padding:0 0 6px;color:var(--muted)">${esc(l.comp || '')}</div>
    <div class="scoreboard" style="padding:4px 0 10px"><div class="sb-team">${crestHTML(H, 'lg')}<div>${esc(H.name)}</div></div>
    <div class="sb-mid"><div class="sb-score"><span>${l.sh}</span><i>:</i><span>${l.sa}</span></div>${l.pens ? `<div class="sb-pens">Penaltılar ${l.pens[0]}-${l.pens[1]}</div>` : l.et ? '<div class="sb-pens">uzatmalarda</div>' : ''}</div>
    <div class="sb-team">${crestHTML(A, 'lg')}<div>${esc(A.name)}</div></div></div>
    ${l.ev.map(e => `<div class="ev ${e[3] === 'a' ? 'a' : ''} ${e[1] === '⚽' ? 'goal' : ''}"><div class="em">${esc(e[0])}</div><div class="ei">${e[1]}</div><div class="et">${e[2]}</div></div>`).join('')}
    <div class="sum" style="margin-top:10px">${l.sum}</div>
    ${l.tr ? `<div class="transfer"><div class="tr-arrow">${crestHTML(G.teams[l.tr.from], 'sm')}<i>➜</i>${crestHTML(G.teams[l.tr.to], 'sm')}</div><div><b>${esc(l.tr.name)}</b> (${l.tr.ovr}) → ${esc(G.teams[l.tr.to].name)} · ${l.tr.xi ? 'İlk 11' + (l.tr.out ? ', ' + esc(l.tr.out) + ' yedeğe' : '') : 'Yedek'}</div></div>` : ''}`);
}
function pitchHTML(t) {
  const lines = { GK: [], DEF: [], MID: [], FWD: [] };
  t.slots.forEach(s => { const p = P(t, s.pid); if (p) lines[s.line].push(p); });
  const Y = { GK: 89, DEF: 69, MID: 46, FWD: 21 };
  const col = t.col || t.c1;
  let h = `<div class="pitch"><div class="ctr"></div>`;
  for (const ln of ['GK', 'DEF', 'MID', 'FWD']) {
    const arr = lines[ln].sort((a, b) => (SIDE[a.pos] || 0) - (SIDE[b.pos] || 0));
    arr.forEach((p, k) => {
      const x = arr.length === 1 ? 50 : 12 + k * (76 / (arr.length - 1));
      const y = Y[ln] + (ln !== 'GK' && arr.length >= 3 && (k === 0 || k === arr.length - 1) ? -4 : 0);
      const st = G.ps[p.id];
      const nm = p.n.split(' '); const short = nm.length > 1 ? nm.slice(-1)[0] : p.n;
      h += `<div class="pp" style="left:${x}%;top:${y}%"><div class="ov" style="background:${col};color:${textOn(col)}">${p.est ? '~' : ''}${p.ovr}</div><div class="pn">${esc(short)}${st && st.g ? ' ⚽' + st.g : ''}</div>${p.from != null ? '<span class="nw">YENİ</span>' : ''}</div>`;
    });
  }
  return h + '</div>';
}
function squadHTML(t) {
  const r = teamRatings(t);
  const cells = G.owner.filter(o => o === t.i).length;
  const xiIds = new Set(t.slots.map(s => s.pid));
  const pl = p => {
    const s = G.ps[p.id];
    return `<div class="pl"><span class="ovr ${ovrClass(p.ovr)}">${p.est ? '~' : ''}${p.ovr}</span><span class="pos">${esc(p.pos)}</span>
    <span class="nm">${esc(p.n)}${p.from != null ? ` <span class="nw">↗ ${esc(G.teams[p.from].short)}</span>` : ''}<br><span class="muted small">${esc(p.info || '')}${p.age ? ' · ' + p.age + ' yaş' : ''}</span></span>
    <span class="st">${s ? `${s.m}M ${s.g}G ${s.a}A${s.m ? ' · ' + (s.rs / s.m).toFixed(1) : ''}` : ''}</span></div>`;
  };
  let h = `<div class="sq-head">${crestHTML(t, 'lg')}<div><div class="nm">${esc(t.name)}</div>
    <div class="muted small">${t.nation ? 'Milli takım' : esc(t.city) + (t.stadium ? ' · ' + esc(t.stadium) : '')}</div>
    <div class="small">${t.alive ? (G.type === 'kupa' ? '🏆 Kupada' : `🗺️ ${cells} bölge`) : '💥 Elendi'} · ${t.w}G ${t.d}B ${t.l}M · ${t.pts} puan · Gol ${t.gf}-${t.ga}</div></div></div>
    <div class="sq-meters"><div><b>${r.all.toFixed(1)}</b>İlk 11</div><div><b>${r.att.toFixed(0)}</b>Hücum</div><div><b>${r.mid.toFixed(0)}</b>Orta saha</div><div><b>${((r.def * 4 + r.gk) / 5).toFixed(0)}</b>Savunma</div></div>
    ${pitchHTML(t)}<div class="sq-line">İLK 11 (4-3-3)</div>`;
  for (const line of ['GK', 'DEF', 'MID', 'FWD']) t.slots.filter(s => s.line === line).map(s => P(t, s.pid)).filter(Boolean).sort((a, b) => b.ovr - a.ovr).forEach(p => h += pl(p));
  const bench = t.players.filter(p => !xiIds.has(p.id)).sort((a, b) => b.ovr - a.ovr);
  h += `<div class="sq-line">YEDEKLER (${bench.length})</div>` + bench.map(pl).join('');
  if (t.players.some(p => p.est)) h += `<p class="muted small">~ işaretli puanlar tahminidir (EA FC 27 verisinde bulunmayan oyuncular).</p>`;
  return h;
}
function showTeam(i) { if (!G || i == null) return; openInfo(squadHTML(G.teams[i])); }
function openInfo(html) { $('#info-body').innerHTML = html; $('#info-modal').classList.remove('hidden'); $('#info-modal .modal-card').scrollTop = 0; }
function closeInfo() { $('#info-modal').classList.add('hidden'); }
$('#info-x').onclick = closeInfo;
$('#info-modal').addEventListener('click', e => { if (e.target.id === 'info-modal') closeInfo(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeInfo();
  if ((e.key === ' ' || e.key === 'Enter') && $('#scr-game').classList.contains('active') && $('#info-modal').classList.contains('hidden')) {
    if (!$('#match-modal').classList.contains('hidden')) { if (!$('#m-close').classList.contains('hidden')) $('#m-close').click(); else skipFlag = true; e.preventDefault(); return; }
    if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!busy) step(); }
  }
});

// ================= konfeti =================
let confRun = 0;
function confetti(cols = ['#22c55e', '#fbbf24', '#ffffff', '#ef4444', '#3b82f6'], count = 200, dur = 5000) {
  const cv = $('#confetti'), ctx = cv.getContext('2d');
  cv.width = innerWidth; cv.height = innerHeight;
  const id = ++confRun;
  const ps = Array.from({ length: count }, () => ({ x: R() * cv.width, y: -20 - R() * cv.height * .4, vx: R() * 4 - 2, vy: 2 + R() * 4, r: 5 + R() * 7, c: pick(cols.filter(Boolean)), a: R() * 6, va: R() * .2 - .1 }));
  const t0 = performance.now();
  (function f(now) {
    if (id !== confRun) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += .03; p.a += p.va; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); }
    if (now - t0 < dur) requestAnimationFrame(f); else ctx.clearRect(0, 0, cv.width, cv.height);
  })(t0);
}

buildHome();
window.__FFC = { get G() { return G; }, open: (id, type) => openSetup(id, type), start: i => startGame(i), simulate: (a, b) => simulate(G.teams[a], G.teams[b], { knockout: true }), step: () => step() };
})();
