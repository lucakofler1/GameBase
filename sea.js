// GameBase · Tiefsee-Hintergrund (Pixel-Grafiken aus Text gezeichnet) · von Luca Kofler
(() => {
  const spr = (rows, pal, px, style, cls = '') => { let r = ''; rows.forEach((l, y) => { for (let x = 0; x < l.length;) { const c = l[x]; let n = 1; while (l[x + n] === c) n++; if (pal[c]) r += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${pal[c]}"/>`; x += n; } }); const w = Math.max(...rows.map(l => l.length)); return `<svg class="${cls}" style="${style}" width="${w * px}" height="${rows.length * px}" viewBox="0 0 ${w} ${rows.length}" aria-hidden="true">${r}</svg>`; };
  const cloud = ['      ####        ', '    ########  ##  ', '  ############### ', ' #################', '##################', ' oooooooooooooooo '], cp = { '#': '#fff', o: '#d3ecf6' };
  const sub = ['          r         ', '          rrr       ', '          y         ', '        yyyyy       ', '        ydddy       ', 'o    yyyyyyyyyyyy   ', 'oo  yyyyyyyyyyyyyy  ', ' ooyybbyyybbyyybbyy ', 'oo yyybbyyybbyyybbyy', 'o  oyyyyyyyyyyyyyyo ', '    oooooooooooooo  '], sp = { y: '#ffd25e', o: '#e39b2e', b: '#bdf4ff', d: '#0b2447', r: '#ff6f7d' };
  const fish = ['a   aaaa  ', 'aa aaaaaa ', ' aaaaaawka', 'aa aaaaaa ', 'a   aaaa  '];
  const wave = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="28" shape-rendering="crispEdges"><path fill="#4ccdf0" d="M0 12h16V8h16V4h32v4h16v4h16v16H0z"/><path fill="#0b1f3d" d="M0 18h16v-4h16v-4h32v4h16v4h16v10H0z"/></svg>');
  const el = document.createElement('div'); el.id = 'sea'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="surface"><div class="sky">${spr(cloud, cp, 9, 'left:4%;top:84px', 'cl')}${spr(cloud, cp, 6, 'left:74%;top:92px', 'cl')}${spr(cloud, cp, 5, 'left:27%;top:62px;opacity:.8', 'cl')}</div><div class="wave" style="background-image:url('${wave}')"></div></div>
    ${spr(sub, sp, 5, 'right:4%;top:250px', 'sub')}
    ${[[430, 4, '#ff8a6b', 0], [760, 3, '#5ee6a0', -19], [1080, 4, '#6aa7ff', -33]].map(([y, p, c, d]) => spr(fish, { a: c, w: '#fff', k: '#071021' }, p, `left:0;top:${y}px;opacity:.55;animation-delay:${d}s`, 'fish')).join('')}
    ${[6, 19, 38, 57, 72, 91].map((x, i) => `<i class="gbb" style="left:${x}%;top:${700 + i * 90}px;animation-delay:${-i * 2.3}s"></i>`).join('')}`;
  document.body.prepend(el);
})();
