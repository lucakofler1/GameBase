// ===================== GameBase · Daily Puzzle · von Luca Kofler =====================
// Fotos: picsum.photos (Unsplash). Jeden Tag ein anderes Motiv, für alle dasselbe.
const PZ_IMG = [871, 419, 534, 1015, 976, 376, 28, 836, 867, 133, 19, 694, 1043, 292, 789, 1072, 558, 526, 34, 699, 437, 846, 953, 428, 167, 1036, 146, 531, 287, 955, 322, 1039, 53, 803, 134, 696, 17, 857, 490, 578, 1016, 984, 627, 204, 946, 575, 73, 110, 441, 923, 429, 1050, 217, 161, 396, 78, 309, 744, 635, 76, 883, 158, 369, 702, 1057, 553, 145, 182, 692, 509, 924, 324, 619, 937, 491, 289, 1012, 678, 90, 400, 757, 980, 528, 54, 478, 629, 136, 533, 737, 518, 323, 967, 690, 59, 511, 397, 960, 576, 219, 546, 519, 1067, 684, 916, 1026, 574, 20, 492].filter(i => ![146, 53, 578, 78].includes(i));
const PZ = { C: 14, R: 10, U: 100, RES: 1.5 };            // 14 × 10 = 140 Teile
PZ.W = PZ.C * PZ.U; PZ.H = PZ.R * PZ.U; PZ.N = PZ.C * PZ.R;
let pz = null;                                            // laufendes Puzzle

const pzImg = (n, w, h) => `https://picsum.photos/id/${PZ_IMG[((n - 1) % PZ_IMG.length + PZ_IMG.length) % PZ_IMG.length]}/${w}/${h}`;
const pzTime = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), p = x => String(x).padStart(2, '0'); return (h ? h + ':' + p(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + p(s % 60); };
const pzDay = d => new Date(d + 'T12:00:00').toLocaleDateString('de-AT', { weekday: 'short', day: '2-digit', month: '2-digit' });
const pzPct = p => Math.floor(p / PZ.N * 100);
const pzMine = () => (S.pz?.today || []).find(t => t.u === S.me.id);
async function loadPuzzle() { const { data, error } = await sb.rpc('puzzle_info'); if (!error && data) S.pz = data; }

// ---------- Seite ----------
function pzPromo() {
  const P = S.pz; if (!P) return '';
  const m = pzMine(), done = P.today.filter(t => t.done);
  const lead = done[0];
  return `<div class="card pzpromo" id="pz-go"><img src="${pzImg(P.n, 42, 30)}" alt=""><div class="t"><span class="tag">Täglich neu</span><b>Daily Puzzle #${P.n}</b><small>${m?.done ? `Deine Zeit: ${pzTime(m.ms)}` : lead ? `${esc(user(lead.u).display_name)} führt mit ${pzTime(lead.ms)}` : 'Heute hat es noch niemand gelöst'}</small></div><button class="btn">${m?.done ? 'Zeiten' : m ? 'Weiter' : 'Los'}</button></div>`;
}
function viewPuzzle() {
  const P = S.pz;
  if (!P) return { html: '<div class="h1">Daily Puzzle</div><div class="empty">Lade …</div>', bind() { loadPuzzle().then(() => { if (S.pz) render(); }); } };
  const m = pzMine(), medal = ['🥇', '🥈', '🥉'];
  let place = 0;
  const rows = P.today.map(t => `<div class="lrow"><span class="pzpl">${t.done ? (medal[place++] || place + '.') : '·'}</span>${av(t.u)}<div style="flex:1;min-width:0"><b>${esc(user(t.u).display_name)}${t.u === S.me.id ? ' (du)' : ''}</b><div class="meta">${t.done ? 'Gelöst' : t.live ? '<span class="live">● puzzelt gerade</span>' : 'Pause'}</div>${t.done ? '' : `<div class="prog"><div style="width:${pzPct(t.placed)}%;background:var(--acc)"></div></div>`}</div><div style="text-align:right"><div class="big">${pzTime(t.ms)}</div>${t.done ? '' : `<div class="meta">${pzPct(t.placed)} %</div>`}</div></div>`).join('');
  const past = P.past.map(d => `<details class="pzday"><summary><img src="${pzImg(d.n, 42, 30)}" alt="" loading="lazy"><span class="n"><b>#${d.n} · ${pzDay(d.day)}</b><small>🥇 ${esc(user(d.times[0].u).display_name)}</small></span><span class="big">${pzTime(d.times[0].ms)}</span></summary>${d.times.map((t, i) => `<div class="prow"><span class="pzpl">${i + 1}.</span>${av(t.u)}<span class="n">${esc(user(t.u).display_name)}</span><b>${pzTime(t.ms)}</b></div>`).join('')}</details>`).join('');
  const stats = P.stats.map(s => `<tr${s.u === S.me.id ? ' class="mine"' : ''}><td><div class="row" style="gap:8px;flex-wrap:nowrap">${av(s.u)}${esc(user(s.u).display_name)}</div></td><td class="num">${s.wins}</td><td class="num">${s.solved}</td><td class="num">${pzTime(s.best)}</td><td class="num">${pzTime(s.avg)}</td></tr>`).join('');
  return {
    html: `<div class="h1">Daily Puzzle</div><div class="sub">Jeden Tag ein neues Bild, für alle dasselbe. Wer ist am schnellsten?</div>
    <div class="pzgrid"><div class="card pzhero"><div class="pic ${m?.done ? 'done' : ''}"><img src="${m?.done ? pzImg(P.n, 1050, 750) : pzImg(P.n, 42, 30)}" alt="${m?.done ? 'Das fertige Puzzle von heute' : 'Grobe Vorschau des heutigen Bildes'}"><span class="tag">#${P.n} · ${pzDay(P.day)}</span></div>
      ${m?.done ? `<div class="pzres"><span>Deine Zeit</span><b>${pzTime(m.ms)}</b><small>Das nächste Puzzle kommt um Mitternacht.</small></div>`
        : `<button class="btn pzstart" id="pz-start">▼ ${m ? `Weiterpuzzeln · ${pzPct(m.placed)} %` : 'Puzzle starten'} ▼</button><p class="pzhint">${PZ.N} Teile, ungefähr 30 Minuten. Die Uhr läuft nur, solange das Puzzle offen ist.</p>`}</div>
    <div class="card"><h3>Zeiten heute</h3>${rows || '<p class="pzhint">Noch niemand gestartet. Hol dir die erste Zeit!</p>'}</div></div>
    ${past ? `<div class="sec-t">Letzte 7 Tage</div><div class="pzpast">${past}</div>` : ''}
    ${stats ? `<div class="sec-t">Puzzle-Bestenliste</div><div class="card" style="padding:8px 16px;overflow-x:auto"><table><thead><tr><th>Spieler</th><th class="num">Tagessiege</th><th class="num">Gelöst</th><th class="num">Bestzeit</th><th class="num">Schnitt</th></tr></thead><tbody>${stats}</tbody></table></div>` : ''}`,
    bind() { const b = $('#pz-start'); if (b) b.onclick = () => { b.disabled = true; pzOpen({ day: P.day }, P.n); }; }
  };
}

// ---------- Teile schneiden ----------
function pzRng(seed) { let a = seed * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Kante von (0,0) nach (1,0) mit Nase; Punkte: Start, dann je 3 pro Bézierkurve
function pzEdge(rnd) {
  const t = .1, j = () => (rnd() - .5) * .07, a = j(), b = j(), c = j(), d = j(), e = j(), f = rnd() < .5 ? 1 : -1;
  return [[0, 0], [.2, a], [.5 + b + d, -t + c], [.5 - t + b, t + c], [.5 - 2 * t + b - d, 3 * t + c], [.5 + 2 * t + b - d, 3 * t + c], [.5 + t + b, t + c], [.5 + b + d, -t + c], [.8, e], [1, 0]].map(([x, y]) => [x, y * f]);
}
function pzPaths(rnd) {
  const { C, R, U } = PZ, h = {}, v = {};
  for (let r = 1; r < R; r++) for (let c = 0; c < C; c++) h[r + ',' + c] = pzEdge(rnd);
  for (let r = 0; r < R; r++) for (let c = 1; c < C; c++) v[r + ',' + c] = pzEdge(rnd);
  const line = [[0, 0], [1, 0]], out = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const H = (k, y) => (h[k] || line).map(([x, d]) => [x * U, y * U + d * U]), V = (k, x) => (v[k] || line).map(([y, d]) => [x * U + d * U, y * U]);
    const p = new Path2D(); p.moveTo(0, 0);
    for (const s of [H(r + ',' + c, 0), V(r + ',' + (c + 1), 1), H((r + 1) + ',' + c, 1).reverse(), V(r + ',' + c, 0).reverse()])
      if (s.length === 2) p.lineTo(...s[1]); else for (let i = 1; i < s.length; i += 3) p.bezierCurveTo(...s[i], ...s[i + 1], ...s[i + 2]);
    p.closePath(); out.push(p);
  }
  return out;
}
function pzCut(img, paths) {
  const { C, U, RES, W, H } = PZ, M = 34, sz = Math.ceil((U + 2 * M) * RES);
  return paths.map((p, i) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = sz; const g = cv.getContext('2d');
    g.scale(RES, RES); g.translate(M, M); g.save(); g.clip(p);
    g.drawImage(img, -(i % C) * U, -Math.floor(i / C) * U, W, H); g.restore();
    g.lineJoin = 'round'; g.save(); g.clip(p);
    g.strokeStyle = 'rgba(255,255,255,.38)'; g.lineWidth = 2.4; g.translate(.8, .8); g.stroke(p); g.translate(-1.6, -1.6);
    g.strokeStyle = 'rgba(0,0,0,.42)'; g.stroke(p); g.restore();
    return cv;
  });
}
// Startplätze rund um den Rahmen, passend zum Bildschirmformat
function pzSlots(asp) {
  const { W, H, N } = PZ, S0 = 134;
  for (let k = 1; ; k *= 1.03) {
    const hh = Math.max(H + 40, Math.sqrt(3.1e6 * k / asp)), ww = Math.max(W + 40, hh * asp), x0 = W / 2 - ww / 2, y0 = H / 2 - hh / 2, out = [];
    const nx = Math.floor(ww / S0), ny = Math.floor(hh / S0), dx = ww / nx, dy = hh / ny;
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const px = x0 + x * dx + (dx - 100) / 2, py = y0 + y * dy + (dy - 100) / 2;
      if (px + 116 < 0 || px - 16 > W || py + 116 < 0 || py - 16 > H) out.push([px, py]);
    }
    if (out.length >= N) return out;
  }
}
const pzLoad = src => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('Bild konnte nicht geladen werden')); i.src = src; });

// ---------- Spiel ----------
// ref: { day } fürs Daily Puzzle oder { duel } fürs Puzzle-Duell
async function pzOpen(ref, n) {
  if (pz) return;
  const { day, duel } = ref, key = duel ? { p_duel: duel } : { p_day: day }, fn = duel ? 'pzd_' : 'puzzle_';
  const el = document.createElement('div'); el.id = 'pz';
  el.innerHTML = `<div class="pzbar"><button data-a="close" title="Speichern und schließen">✕<span> Schließen</span></button><div class="clock" id="pzclock">0:00</div><div class="pzp"><div class="prog"><div id="pzprog"></div></div><span id="pzcount"></span></div>
    <button data-a="edge" title="Nur Randteile zeigen">▣<span> Rand</span></button><button data-a="peek" title="Fertiges Bild zeigen">◉<span> Vorlage</span></button><button data-a="fit" title="Alles zeigen">⤢<span> Alles</span></button><button data-a="pause" title="Pause">❚❚</button></div>
    <div class="pzlive" id="pzlive"></div>
    <div class="pzstage"><canvas></canvas><img class="peek" alt="Vorlage" hidden><div class="pzov" id="pzov"><b>Teile werden geschnitten …</b></div></div>`;
  document.body.appendChild(el); document.body.classList.add('pzopen');
  const G = pz = { day, duel, call: (a, x) => sb.rpc(fn + a, { ...key, ...x }), n, el, cv: el.querySelector('canvas'), ov: el.querySelector('#pzov'), ms: 0, sync: null, view: { s: 1, x: 0, y: 0 }, edge: false, ptr: new Map(), flash: [], dead: false };
  G.g = G.cv.getContext('2d');
  el.querySelector('.pzbar').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) pzAct(G, a); };
  try {
    const img = await pzLoad(pzImg(n, PZ.W * PZ.RES, PZ.H * PZ.RES));
    if (G.dead) return;
    el.querySelector('.peek').src = img.src;
    const rnd = pzRng(n + 77); G.paths = pzPaths(rnd); G.img = pzCut(img, G.paths);
    const { data, error } = await G.call('start'); if (error) throw error;
    if (G.dead) { G.call('beat', { p_state: null, p_placed: 0, p_pause: true }); return; }
    G.ms = data.ms; G.sync = performance.now();
    pzSize(G); pzRestore(G, data.state, rnd); pzFit(G); pzBind(G);
    G.ov.hidden = true; G.beat = setInterval(() => pzBeat(G), 5000); G.livet = setInterval(() => pzLive(G), 4000); G.tick = setInterval(() => { pzClock(G); pzLiveTick(G); }, 250); pzClock(G); pzProgress(G);
    pzBeat(G).then(() => pzLive(G));
  } catch (e) {
    G.ov.innerHTML = `<b>Das hat nicht geklappt</b><p>${esc(errMsg(e))}</p><button class="btn">Zurück</button>`; G.ov.querySelector('button').onclick = () => pzClose(G);
  }
}
function pzRestore(G, st, rnd) {
  const { C, N, U } = PZ; const ok = st && Array.isArray(st.g) && st.g.length === N && st.o;
  G.gid = ok ? [...st.g] : Array.from({ length: N }, (_, i) => i);
  G.off = {};
  if (ok) for (const k in st.o) G.off[k] = [...st.o[k]];
  else {
    const slots = pzSlots(G.w / G.h); for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    for (let i = 0; i < N; i++) G.off[i] = [Math.round(slots[i][0] - (i % C) * U), Math.round(slots[i][1] - Math.floor(i / C) * U)];
  }
  G.mem = {}; G.gid.forEach((g, i) => (G.mem[g] = G.mem[g] || []).push(i));
  G.z = Object.keys(G.mem).map(Number).sort((a, b) => G.mem[b].length - G.mem[a].length);
}
const pzLocked = (G, g) => !G.off[g][0] && !G.off[g][1];
const pzState = G => ({ g: G.gid, o: Object.fromEntries(G.z.map(g => [g, G.off[g].map(Math.round)])) });
const pzPlaced = G => { const k = G.z.length; return k === 1 && pzLocked(G, G.z[0]) ? PZ.N : Math.min(PZ.N - 1, G.z.reduce((s, g) => s + (pzLocked(G, g) ? G.mem[g].length : G.mem[g].length - 1), 0)); };
const pzNow = G => G.ms + (G.sync == null ? 0 : performance.now() - G.sync);
const pzRim = i => i % PZ.C === 0 || i % PZ.C === PZ.C - 1 || i < PZ.C || i >= PZ.N - PZ.C;
const pzShown = (G, g) => !G.edge || G.mem[g].length > 1 || pzLocked(G, g) || pzRim(G.mem[g][0]);
function pzClock(G) { const e = G.el.querySelector('#pzclock'); if (e) e.textContent = pzTime(pzNow(G)); }
function pzProgress(G) { const p = pzPlaced(G); G.el.querySelector('#pzprog').style.width = p / PZ.N * 100 + '%'; G.el.querySelector('#pzcount').textContent = `${p} / ${PZ.N}`; }

async function pzBeat(G, pause) {
  if (G.sync == null && !pause) return;
  const { data, error } = await G.call('beat', { p_state: pzState(G), p_placed: pzPlaced(G), p_pause: !!pause });
  if (error && /Kein laufendes/.test(errMsg(error))) { if (!G.dead && !G.finishing) { G.done = true; toast('Dieses Puzzle wurde beendet', 1); pzClose(G); } return error; }
  if (error) { if (!G.warned) toast('Keine Verbindung – dein Stand wird gerade nicht gespeichert', 1); G.warned = true; return error; }
  G.warned = false; G.ms = Number(data); if (G.sync != null) G.sync = performance.now();
}
// ---------- Live-Stand der anderen ----------
async function pzLive(G) {
  const { data, error } = await sb.rpc('puzzle_live', { p_duel: G.duel || null, p_day: G.day || null });
  if (error || !data) return;
  if (G.live) data.filter(x => x.done && x.u !== S.me.id && G.live.some(o => o.u === x.u && !o.done)).forEach(x => toast(`🏁 ${user(x.u).display_name} ist fertig: ${pzTime(x.ms)}`));
  G.live = data; G.liveAt = performance.now();
  const box = G.el.querySelector('#pzlive'), others = data.filter(x => x.u !== S.me.id);
  box.innerHTML = others.length ? others.map(x => `<div class="pzopp ${x.done ? 'done' : x.live ? '' : 'idle'}">${av(x.u)}<div class="i"><div class="r"><span class="nm">${esc(user(x.u).display_name)}</span><span class="tm" data-u="${x.u}"></span><span class="pc2">${x.done ? '🏁' : pzPct(x.placed) + ' %'}</span></div><div class="prog"><div style="width:${x.done ? 100 : pzPct(x.placed)}%"></div></div></div></div>`).join('') : `<span class="none">${G.duel ? 'Noch keine Gegner dabei' : 'Heute puzzelt sonst noch niemand'}</span>`;
  pzLiveTick(G);
}
function pzLiveTick(G) {
  if (!G.live) return; const d = performance.now() - G.liveAt;
  G.el.querySelectorAll('.tm').forEach(e => { const x = G.live.find(o => o.u === e.dataset.u); if (x) e.textContent = pzTime(x.ms + (x.live ? d : 0)); });
}
// ---------- Puzzle-Duell ----------
function pzDuelHtml(d, me) {
  const n = d.state?.img || 1, playing = d.status === 'open' && me?.status === 'playing', full = d.status === 'finished' || me?.status === 'solved';
  return `<div class="pzhero"><div class="pic ${full ? 'done' : ''}"><img src="${full ? pzImg(n, 1050, 750) : pzImg(n, 42, 30)}" alt="${full ? 'Das fertige Puzzle' : 'Grobe Vorschau des Bildes'}"></div>
    ${playing ? `<button class="btn pzstart" id="pzd-start">▼ ${me.attempts ? `Weiterpuzzeln · ${me.best_rank || 0} %` : 'Puzzle starten'} ▼</button><p class="pzhint">Alle bekommen dasselbe Bild mit ${PZ.N} Teilen. Beim Puzzeln siehst du oben live die Uhr und den Fortschritt der anderen. Die kürzeste Zeit gewinnt.</p>`
      : me?.status === 'solved' ? `<div class="pzres"><span>Deine Zeit</span><b>${pzTime(me.attempts * 1000)}</b>${d.status === 'open' ? '<small>Die anderen puzzeln noch.</small>' : ''}</div>` : ''}</div>`;
}
function bindPzDuel(d) { const b = $('#pzd-start'); if (b) b.onclick = () => { b.disabled = true; pzOpen({ duel: d.id }, d.state?.img || 1); }; }

function pzPause(G) {
  if (G.sync == null || G.finishing) return;
  G.ms = pzNow(G); G.sync = null; G.drag = null; G.ptr.clear(); pzBeat(G, true);
  G.ov.hidden = false; G.ov.innerHTML = '<b>Pause</b><p>Die Uhr steht. Dein Stand ist gespeichert.</p><button class="btn">Weiterpuzzeln</button>';
  G.ov.querySelector('button').onclick = async e => { e.target.disabled = true; const { data, error } = await G.call('start'); if (error) { e.target.disabled = false; return toast(errMsg(error), 1); } G.ms = data.ms; G.sync = performance.now(); G.ov.hidden = true; pzDraw(G); };
}
async function pzClose(G) {
  if (G.dead) return; G.dead = true;
  clearInterval(G.beat); clearInterval(G.tick); clearInterval(G.livet); G.unbind?.();
  const save = G.sync != null && !G.done ? pzBeat(G, true) : null; G.sync = null;
  G.el.remove(); document.body.classList.remove('pzopen'); pz = null;
  await save; if (G.duel) await loadAll(); else await loadPuzzle(); render();
}
function pzAct(G, a) {
  if (a === 'close') return pzClose(G);
  if (G.sync == null) return;
  if (a === 'pause') pzPause(G);
  if (a === 'fit') { pzFit(G); pzDraw(G); }
  if (a === 'edge') { G.edge = !G.edge; G.el.querySelector('[data-a=edge]').classList.toggle('on', G.edge); pzDraw(G); }
  if (a === 'peek') { const p = G.el.querySelector('.peek'); p.hidden = !p.hidden; G.el.querySelector('[data-a=peek]').classList.toggle('on', !p.hidden); }
}

// ---------- Ansicht ----------
function pzSize(G) { const b = G.cv.parentElement; G.w = b.clientWidth; G.h = b.clientHeight; G.dpr = Math.min(2, devicePixelRatio || 1); G.cv.width = G.w * G.dpr; G.cv.height = G.h * G.dpr; }
function pzFit(G) {
  let x0 = 0, y0 = 0, x1 = PZ.W, y1 = PZ.H;
  for (const g of G.z) for (const i of G.mem[g]) { const x = i % PZ.C * PZ.U + G.off[g][0], y = Math.floor(i / PZ.C) * PZ.U + G.off[g][1]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 100); y1 = Math.max(y1, y + 100); }
  const m = 24, s = Math.min(G.w / (x1 - x0 + 2 * m), G.h / (y1 - y0 + 2 * m));
  G.view = { s, x: G.w / 2 - (x0 + x1) / 2 * s, y: G.h / 2 - (y0 + y1) / 2 * s }; G.min = s * .7;
}
function pzZoom(G, f, cx, cy) { const v = G.view, s = Math.max(G.min, Math.min(2.5, v.s * f)); v.x = cx - (cx - v.x) * s / v.s; v.y = cy - (cy - v.y) * s / v.s; v.s = s; pzDraw(G); }
function pzDraw(G) { if (G.raf || G.dead) return; G.raf = requestAnimationFrame(() => { G.raf = 0; pzPaint(G); }); }
function pzPaint(G) {
  const { g, view: v, dpr } = G, { W, H, U, C } = PZ, M = 34;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, G.cv.width, G.cv.height);
  g.setTransform(v.s * dpr, 0, 0, v.s * dpr, v.x * dpr, v.y * dpr);
  g.fillStyle = 'rgba(232,241,255,.06)'; g.fillRect(0, 0, W, H); g.strokeStyle = '#4de3ff'; g.lineWidth = 2 / v.s; g.strokeRect(-1 / v.s, -1 / v.s, W + 2 / v.s, H + 2 / v.s);
  const now = performance.now(); G.flash = G.flash.filter(f => f.t > now);
  for (const id of G.z) {
    const o = G.off[id], drag = G.drag?.id === id;
    if (!pzShown(G, id)) continue;
    if (drag) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 16 * dpr * v.s; g.shadowOffsetY = 8 * dpr * v.s; }
    for (const i of G.mem[id]) g.drawImage(G.img[i], i % C * U + o[0] - M, Math.floor(i / C) * U + o[1] - M, U + 2 * M, U + 2 * M);
    g.shadowColor = 'transparent';
    const f = G.flash.find(f => f.id === id);
    if (f) { g.globalAlpha = (f.t - now) / 350 * .45; g.fillStyle = '#fff'; for (const i of G.mem[id]) { g.save(); g.translate(i % C * U + o[0], Math.floor(i / C) * U + o[1]); g.fill(G.paths[i]); g.restore(); } g.globalAlpha = 1; }
  }
  if (G.flash.length) pzDraw(G);
}

// ---------- Bedienung ----------
function pzHit(G, sx, sy, slop) {
  const v = G.view, wx = (sx - v.x) / v.s, wy = (sy - v.y) / v.s, { C, U } = PZ;
  G.g.setTransform(1, 0, 0, 1, 0, 0);
  for (let k = G.z.length - 1; k >= 0; k--) {
    const id = G.z[k]; if (pzLocked(G, id) || !pzShown(G, id)) continue;
    for (const i of G.mem[id]) { const x = wx - i % C * U - G.off[id][0], y = wy - Math.floor(i / C) * U - G.off[id][1]; if (x > -34 && y > -34 && x < 134 && y < 134 && G.g.isPointInPath(G.paths[i], x, y)) return id; }
  }
  if (slop) for (const [dx, dy] of [[-slop, 0], [slop, 0], [0, -slop], [0, slop]]) { const h = pzHit(G, sx + dx, sy + dy); if (h != null) return h; }
  return null;
}
function pzBind(G) {
  const cv = G.cv, pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = e => {
    if (G.sync == null || G.finishing || e.button > 0) return; e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (x) { }
    const p = pos(e); G.ptr.set(e.pointerId, p);
    if (G.ptr.size === 2) { if (G.drag) { pzDrop(G); } G.pan = null; return; }
    if (G.ptr.size > 2) return;
    const id = pzHit(G, ...p, e.pointerType === 'touch' ? 9 : 0);
    if (id == null) { G.pan = true; return; }
    G.z.splice(G.z.indexOf(id), 1); G.z.push(id); G.drag = { id }; pzDraw(G);
  };
  cv.onpointermove = e => {
    const old = G.ptr.get(e.pointerId), p = pos(e);
    if (!old) { if (e.pointerType === 'mouse' && G.sync != null) cv.style.cursor = pzHit(G, ...p) != null ? 'grab' : 'default'; return; }
    if (G.ptr.size >= 2) {
      const [a, b] = [...G.ptr.values()], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]), m0 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      G.ptr.set(e.pointerId, p);
      const [c, d] = [...G.ptr.values()], d1 = Math.hypot(c[0] - d[0], c[1] - d[1]), m1 = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
      G.view.x += m1[0] - m0[0]; G.view.y += m1[1] - m0[1]; pzZoom(G, d1 / Math.max(1, d0), ...m1); return;
    }
    G.ptr.set(e.pointerId, p); const dx = p[0] - old[0], dy = p[1] - old[1];
    if (G.drag) { cv.style.cursor = 'grabbing'; const o = G.off[G.drag.id]; o[0] += dx / G.view.s; o[1] += dy / G.view.s; pzDraw(G); }
    else if (G.pan) { G.view.x += dx; G.view.y += dy; pzDraw(G); }
  };
  cv.onpointerup = cv.onpointercancel = e => { if (!G.ptr.delete(e.pointerId)) return; if (G.drag) pzDrop(G); G.pan = G.ptr.size === 1; };
  cv.onwheel = e => { e.preventDefault(); if (G.sync == null) return; const p = pos(e); pzZoom(G, Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), ...p); };
  const vis = () => { if (document.hidden) pzPause(G); }, rs = () => { pzSize(G); pzFit(G); pzPaint(G); };
  document.addEventListener('visibilitychange', vis); window.addEventListener('pagehide', vis); window.addEventListener('resize', rs);
  G.unbind = () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('pagehide', vis); window.removeEventListener('resize', rs); };
  pzDraw(G);
}
function pzDrop(G) {
  let id = G.drag.id; G.drag = null;
  const { C, N } = PZ, tol = Math.max(15, Math.min(28, 11 / G.view.s)); let hit = false;
  const near = (a, b) => Math.abs(a[0] - b[0]) < tol && Math.abs(a[1] - b[1]) < tol;
  if (near(G.off[id], [0, 0])) { G.off[id] = [0, 0]; hit = true; }
  for (let again = true; again;) {
    again = false;
    for (const i of G.mem[id]) {
      const c = i % C, nb = [c > 0 ? i - 1 : -1, c < C - 1 ? i + 1 : -1, i - C, i + C < N ? i + C : -1].filter(x => x >= 0);
      const o = nb.map(x => G.gid[x]).find(x => x !== id && pzShown(G, x) && near(G.off[x], G.off[id]));
      if (o == null) continue;
      G.off[id] = [...G.off[o]]; if (near(G.off[id], [0, 0])) G.off[id] = [0, 0];
      G.mem[o].forEach(x => G.gid[x] = id); G.mem[id] = G.mem[id].concat(G.mem[o]); delete G.mem[o]; delete G.off[o]; G.z.splice(G.z.indexOf(o), 1);
      hit = again = true; break;
    }
  }
  if (hit) { G.flash.push({ id, t: performance.now() + 350 }); pzTick(); navigator.vibrate?.(12); }
  if (pzLocked(G, id)) { G.z.splice(G.z.indexOf(id), 1); G.z.unshift(id); }          // Fertiges nach unten
  if (G.z.length === 1) G.off[G.z[0]] = [0, 0];
  pzProgress(G); pzDraw(G);
  if (G.z.length === 1) pzFinish(G);
}
function pzTick() { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(520, t); o.frequency.setValueAtTime(780, t + .04); g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + .13); } catch (e) { } }
async function pzFinish(G) {
  if (G.finishing) return; G.finishing = true; G.ms = pzNow(G); G.sync = null; clearInterval(G.beat); pzFit(G); pzDraw(G);
  const send = async () => {
    const b = await G.call('beat', { p_state: pzState(G), p_placed: PZ.N, p_pause: false });
    return b.error ? b : G.call('finish');
  };
  const { data, error } = await send();
  G.ov.hidden = false;
  if (error) { G.ov.innerHTML = `<b>Geschafft!</b><p>Deine Zeit konnte noch nicht gespeichert werden: ${esc(errMsg(error))}</p><button class="btn">Nochmal speichern</button>`; G.ov.querySelector('button').onclick = () => { G.ov.hidden = true; G.finishing = false; pzFinish(G); }; return; }
  G.done = true; G.ms = Number(data); pzClock(G); sfx('win'); await pzLive(G);
  const all = G.live || [], list = all.filter(x => x.done), pl = list.findIndex(x => x.u === S.me.id) + 1, open = all.length - list.length;
  const txt = !pl ? '' : G.duel ? (all.length < 2 ? '' : open ? `${pl === 1 ? 'Du liegst vorne' : `Platz ${pl}`}, ${open === 1 ? 'einer puzzelt' : open + ' puzzeln'} noch` : pl === 1 ? 'Du hast gewonnen!' : `Platz ${pl} von ${list.length}`) : pl === 1 ? 'Bestzeit für dieses Puzzle' : `Platz ${pl} von ${list.length}`;
  G.ov.classList.add('win'); G.ov.innerHTML = `<b>Geschafft!</b><div class="t">${pzTime(G.ms)}</div>${txt ? `<p>${txt}</p>` : ''}<button class="btn">${G.duel ? 'Zum Duell' : 'Zu den Zeiten'}</button>`;
  G.ov.querySelector('button').onclick = () => { if (!G.duel) { S.tab = 'puzzle'; S.openDuel = null; } pzClose(G); };
}
