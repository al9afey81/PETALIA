/* Petalia — original SVG illustrations: flowers, vases, ribbons, envelopes, doodles. */
(function () {
  const r1 = (n) => Math.round(n * 10) / 10;
  let uid = 0;
  const nid = (p) => p + (++uid);

  // ---------- primitives ----------
  function ring(n, fn, off = 0) {
    let s = '';
    for (let i = 0; i < n; i++) s += fn((360 / n) * i + off, i);
    return s;
  }
  const ell = (cx, cy, rx, ry, fill, rot = 0, extra = '') =>
    `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${fill}" transform="rotate(${r1(rot)})" ${extra}/>`;
  const petal = (len, wid, fill, rot, dist = 0, stroke = '') =>
    `<path d="M0 ${-dist} C ${wid} ${-dist - len * 0.25}, ${wid * 0.9} ${-dist - len * 0.85}, 0 ${-dist - len} C ${-wid * 0.9} ${-dist - len * 0.85}, ${-wid} ${-dist - len * 0.25}, 0 ${-dist}Z" fill="${fill}" transform="rotate(${r1(rot)})" ${stroke}/>`;
  const leaf = (x, y, len, rot, c = '#5E7E55') =>
    `<path d="M0 0 C ${len * 0.35} ${-len * 0.25}, ${len * 0.75} ${-len * 0.2}, ${len} 0 C ${len * 0.75} ${len * 0.2}, ${len * 0.35} ${len * 0.25}, 0 0Z" fill="${c}" transform="translate(${x} ${y}) rotate(${rot})"/><path d="M2 0 L ${len * 0.9} 0" stroke="#43603D" stroke-width="0.8" transform="translate(${x} ${y}) rotate(${rot})" opacity=".6"/>`;
  const shade = '<circle r="46" fill="url(#pShade)" pointer-events="none"/>';
  const dots = (n, rad, col, r = 1.6, seed = 1) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + seed, d = Math.sqrt((i + 0.5) / n) * rad;
      s += `<circle cx="${r1(Math.cos(a) * d)}" cy="${r1(Math.sin(a) * d)}" r="${r}" fill="${col}"/>`;
    }
    return s;
  };

  // ---------- flower archetypes (head centred at 0,0, ~radius 45) ----------
  const A = {
    rose(p) {
      return leaf(-30, 22, 30, 150) + leaf(28, 26, 28, 25) +
        ring(6, (a) => ell(0, -24, 22, 20, p[0], a), 15) +
        ring(5, (a) => ell(0, -15, 17, 15, p[1], a), 50) +
        `<circle r="17" fill="${p[0]}"/>` +
        ring(4, (a) => `<path d="M-12 0 A12 12 0 0 1 12 0" fill="none" stroke="${p[2]}" stroke-width="2.2" transform="rotate(${a}) scale(${0.55 + a / 900})" opacity=".8"/>`) +
        `<path d="M-6 -2 C -6 -9, 6 -9, 6 -2 C 6 4, -3 5, -3 0" fill="none" stroke="${p[2]}" stroke-width="2"/>` + shade;
    },
    peony(p) {
      let s = leaf(-34, 26, 30, 155) + leaf(30, 28, 28, 20);
      for (let k = 0; k < 4; k++) {
        const n = 11 - k * 2, d = 30 - k * 8, r = 15 - k * 2;
        s += ring(n, (a) => `<circle cx="0" cy="${-d}" r="${r}" fill="${k % 2 ? p[1] : p[0]}" stroke="${p[2]}" stroke-width=".6" transform="rotate(${a})"/>`, k * 17);
      }
      return s + `<circle r="7" fill="${p[2]}" opacity=".5"/>` + shade;
    },
    ranunculus(p) {
      let s = `<circle r="40" fill="${p[0]}"/>`;
      for (let k = 0; k < 7; k++) s += `<circle r="${36 - k * 5}" fill="${k % 2 ? p[1] : p[0]}" stroke="${p[2]}" stroke-width="1"/>`;
      return s + `<circle r="4" fill="${p[2]}"/>` + shade;
    },
    tulip(p) {
      return `<path d="M-20 -8 C -26 18, -8 30, 0 30 C 8 30, 26 18, 20 -8 C 14 -2, 8 -14, 0 -26 C -8 -14, -14 -2, -20 -8Z" fill="${p[0]}"/>` +
        `<path d="M-20 -8 C -22 -26, -10 -34, -6 -30 C -4 -10, -2 10, 0 30 C -10 28, -24 16, -20 -8Z" fill="${p[1]}"/>` +
        `<path d="M20 -8 C 22 -26, 10 -34, 6 -30 C 4 -10, 2 10, 0 30 C 10 28, 24 16, 20 -8Z" fill="${p[1]}" opacity=".85"/>` +
        `<path d="M0 30 C -2 10, 0 -10, 0 -26" stroke="${p[2]}" stroke-width="1" fill="none" opacity=".5"/>` +
        leaf(-2, 42, 30, 230, '#7FA05A') + leaf(2, 46, 32, -50, '#88A862');
    },
    cup(p) {
      return leaf(-26, 28, 26, 160) +
        `<path d="M-30 -6 C -34 22, -14 34, 0 34 C 14 34, 34 22, 30 -6 Z" fill="${p[0]}" stroke="${p[2]}" stroke-width="1"/>` +
        `<path d="M-30 -6 C -24 -16, -16 -4, -10 -14 C -4 -22, 4 -4, 10 -14 C 16 -22, 24 -16, 30 -6 C 18 4, -18 4, -30 -6Z" fill="${p[1]}" stroke="${p[2]}" stroke-width="1"/>` +
        `<ellipse cx="0" cy="-4" rx="12" ry="4" fill="${p[2]}" opacity=".35"/>` +
        `<g transform="translate(26 -26) scale(.5)"><path d="M-14 -6 C -16 18, 16 18, 14 -6 C 8 -24, -8 -24, -14 -6Z" fill="${p[0]}" stroke="${p[2]}"/></g>`;
    },
    poppy(p) {
      return ring(5, (a) => ell(0, -20, 22, 24, p[0], a), 10) +
        ring(5, (a) => ell(0, -14, 15, 15, p[1], a), 46) +
        `<circle r="11" fill="${p[2]}"/>` + ring(14, (a) => `<line x1="0" y1="-10" x2="0" y2="-17" stroke="${p[2]}" stroke-width="1.4" transform="rotate(${a})"/><circle cx="0" cy="-17" r="1.6" fill="${p[2]}" transform="rotate(${a})"/>`) +
        `<circle r="5" fill="#8DA36A"/>` + shade;
    },
    daisy(p) {
      return leaf(-30, 30, 26, 150) + ring(20, (a) => petal(36, 6, p[0], a, 6, `stroke="#CFC8B6" stroke-width=".6"`)) +
        `<circle r="11" fill="${p[2]}"/>` + dots(30, 9, '#B07A12', 1.1);
    },
    gerbera(p) {
      return ring(22, (a) => petal(38, 5.5, p[0], a, 8)) + ring(22, (a) => petal(24, 4.5, p[1], a, 8), 8) +
        `<circle r="13" fill="${p[2]}"/>` + `<circle r="9" fill="#6E8A3A"/>` + dots(18, 7, '#3E4A1A', 1);
    },
    cluster(p) {
      let s = leaf(-34, 30, 30, 150) + leaf(32, 30, 30, 30);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 26) * 34;
        const x = Math.cos(a) * d, y = Math.sin(a) * d, c = i % 3 === 0 ? p[1] : i % 3 === 1 ? p[0] : p[2];
        s += `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${i * 23})">` + ring(4, (b) => ell(0, -4.5, 4.2, 5, c, b)) + `<circle r="1.4" fill="#F3EED8"/></g>`;
      }
      return s + shade;
    },
    orchid(p) {
      return ring(3, (a) => petal(40, 10, p[1], a), 0) +
        petal(34, 18, p[0], 60) + petal(34, 18, p[0], -60) +
        `<path d="M-12 6 C -16 30, 16 30, 12 6 C 6 0, -6 0, -12 6Z" fill="${p[2]}"/>` +
        `<circle cy="2" r="4" fill="#F6E7A0"/>`;
    },
    calla(p) {
      return `<path d="M-6 40 C -20 20, -30 -10, -16 -34 C -4 -44, 22 -40, 24 -26 C 14 -24, 6 -10, 8 10 C 10 24, 6 34, 6 40Z" fill="${p[0]}" stroke="#D6D0C2" stroke-width="1"/>` +
        `<path d="M24 -26 C 16 -18, 10 -4, 10 12" fill="none" stroke="#D6D0C2" stroke-width="1.2"/>` +
        `<path d="M0 6 C 0 -6, 2 -16, 4 -22" stroke="${p[2]}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
    },
    lily(p) {
      return leaf(-24, 34, 30, 140) + ring(6, (a) => petal(44, 11, p[0], a, 0, `stroke="#D9D2C2" stroke-width=".8"`), 30) +
        ring(6, (a) => `<path d="M0 -4 L 0 -26" stroke="#9DB56A" stroke-width="1.3" transform="rotate(${a})"/><ellipse cx="0" cy="-27" rx="1.8" ry="3.5" fill="${p[2]}" transform="rotate(${a})"/>`, 0) +
        `<circle r="5" fill="#C9D9A0"/>`;
    },
    spike(p) {
      let s = `<path d="M0 46 L 0 -44" stroke="#6E8F5A" stroke-width="2"/>`;
      for (let i = 0; i < 14; i++) {
        const y = 40 - i * 6.2, w = 8 - i * 0.35;
        s += ell(-w * 0.6, y, w * 0.6, 4.2, i % 2 ? p[0] : p[1], -25) + ell(w * 0.6, y - 3, w * 0.6, 4.2, i % 2 ? p[1] : p[0], 25);
      }
      return s + ell(0, -46, 2.5, 4, p[2]);
    },
    sunflower(p) {
      return ring(24, (a) => petal(42, 7, p[0], a, 10)) + ring(24, (a) => petal(32, 6, p[1], a, 10), 7.5) +
        `<circle r="20" fill="${p[2]}"/>` + dots(70, 18, '#2E1D0C', 1.2) + `<circle r="20" fill="none" stroke="#7A5A1E" stroke-width="2"/>`;
    },
    carnation(p) {
      let s = '';
      for (let k = 0; k < 4; k++) {
        const r = 38 - k * 8;
        let d = '';
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2, rr = r + (i % 2 ? 3 : -2);
          d += (i ? 'L' : 'M') + r1(Math.cos(a) * rr) + ' ' + r1(Math.sin(a) * rr);
        }
        s += `<path d="${d}Z" fill="${k % 2 ? p[1] : p[0]}" stroke="${p[2]}" stroke-width="1.4"/>`;
      }
      return leaf(-30, 30, 26, 150) + s + shade;
    },
    freesia(p) {
      let s = `<path d="M-10 46 C -8 10, 4 -20, 28 -38" stroke="#6E8F5A" stroke-width="2" fill="none"/>`;
      const pts = [[-8, 26, 1], [-4, 6, 1], [4, -12, .9], [16, -28, .7], [26, -38, .5]];
      pts.forEach(([x, y, k], i) => {
        s += `<g transform="translate(${x} ${y}) rotate(${-50 + i * 5}) scale(${k})">` + petal(22, 9, p[i % 2], 0) + petal(18, 7, p[1], 30) + petal(18, 7, p[0], -30) + `</g>`;
      });
      return s;
    },
    dahlia(p) {
      let s = '';
      for (let k = 0; k < 5; k++) s += ring(16 - k * 2, (a) => petal(40 - k * 7, 7 - k * 0.6, k % 2 ? p[1] : p[0], a, 0, `stroke="${p[2]}" stroke-width=".5"`), k * 9);
      return leaf(-32, 30, 28, 150) + s + `<circle r="5" fill="${p[2]}"/>`;
    },
    iris(p) {
      return leaf(-6, 44, 36, 250, '#6E9A5E') +
        petal(40, 13, p[0], 0, 0) + petal(34, 12, p[1], -55) + petal(34, 12, p[1], 55) +
        `<path d="M-20 4 C -30 26, -10 40, -4 18Z" fill="${p[0]}"/><path d="M20 4 C 30 26, 10 40, 4 18Z" fill="${p[0]}"/>` +
        `<path d="M-2 -6 L 0 -24 L 2 -6Z" fill="${p[2]}"/>`;
    },
    star(p) {
      let s = `<path d="M0 46 L 0 10 M0 20 L -18 -6 M0 14 L 20 -14 M0 30 L 22 8" stroke="#6E8F5A" stroke-width="1.6" fill="none"/>`;
      [[0, -18, 1], [-20, -8, .85], [20, -16, .9], [22, 6, .7], [-8, 8, .6]].forEach(([x, y, k]) => {
        s += `<g transform="translate(${x} ${y}) scale(${k})">` + ring(5, (a) => petal(16, 6, p[0], a, 1, `stroke="#D8D4C6" stroke-width=".6"`)) + `<circle r="2.4" fill="${p[2]}"/></g>`;
      });
      return s + leaf(-4, 34, 18, 200) + leaf(4, 38, 18, -20);
    },
    gardenia(p) {
      return leaf(-36, 24, 34, 160, '#3F6A45') + leaf(34, 26, 34, 20, '#3F6A45') + leaf(0, 36, 30, 95, '#3F6A45') +
        ring(7, (a) => ell(0, -22, 16, 22, p[0], a, `stroke="${p[2]}" stroke-width="1"`)) +
        ring(5, (a) => ell(0, -12, 11, 14, p[1], a, `stroke="${p[2]}" stroke-width="1"`), 30) +
        `<circle r="7" fill="${p[1]}" stroke="${p[2]}"/>`;
    },
    blossom(p) {
      let s = `<path d="M-6 46 C -4 20, 6 0, 20 -30 M2 14 C -10 0, -18 -16, -24 -30" stroke="#6B4A3A" stroke-width="2.4" fill="none"/>`;
      [[18, -30, 1], [-22, -28, .9], [-4, -10, .9], [10, 6, .7], [-16, 12, .6]].forEach(([x, y, k]) => {
        s += `<g transform="translate(${x} ${y}) scale(${k})">` + ring(5, (a) => ell(0, -8, 7, 9, p[0], a, `stroke="${p[2]}" stroke-width=".5"`)) + `<circle r="3" fill="${p[2]}"/></g>`;
      });
      return s;
    },
    narcissus(p) {
      return ring(6, (a) => petal(38, 13, p[0], a, 0, `stroke="#D8C9B4" stroke-width=".7"`), 30) +
        `<circle r="13" fill="${p[2]}"/><circle r="10" fill="none" stroke="#C9952A" stroke-width="2"/><circle r="4" fill="#E9D27A"/>`;
    },
    hellebore(p) {
      return leaf(-30, 30, 28, 150) + ring(5, (a) => ell(0, -20, 18, 21, p[0], a, `stroke="${p[2]}" stroke-width=".6"`)) +
        ring(5, (a) => `<path d="M0 -6 L 0 -16" stroke="${p[2]}" stroke-width="5" opacity=".25" transform="rotate(${a})"/>`) +
        `<circle r="9" fill="#C9D79A"/>` + dots(16, 8, '#E8D16A', 1.2);
    },
    alstro(p) {
      let s = '';
      [[-14, -6, 1, -10], [16, -12, .9, 12], [0, 18, .8, 0]].forEach(([x, y, k, r]) => {
        s += `<g transform="translate(${x} ${y}) scale(${k}) rotate(${r})">` + ring(6, (a) => petal(22, 8, a % 120 ? p[0] : p[1], a, 0)) +
          ring(3, (a) => `<path d="M-2 -6 L -1 -14 M2 -6 L 1 -13" stroke="${p[2]}" stroke-width="1" transform="rotate(${a})"/>`) + `<circle r="2.5" fill="#E2C24A"/></g>`;
      });
      return leaf(-26, 34, 22, 160) + s;
    },
    mum(p) {
      let s = '';
      for (let k = 0; k < 5; k++) s += ring(28 - k * 4, (a) => petal(40 - k * 7, 3.2, k % 2 ? p[1] : p[0], a, 3), k * 5);
      return leaf(-30, 30, 26, 150) + s + `<circle r="5" fill="${p[2]}"/>`;
    },
    lotus(p) {
      return petal(42, 14, p[1], -70, 0) + petal(42, 14, p[1], 70, 0) + petal(44, 14, p[0], -38) + petal(44, 14, p[0], 38) +
        petal(46, 15, p[0], 0) + petal(30, 11, p[1], -18) + petal(30, 11, p[1], 18) +
        `<ellipse cx="0" cy="-6" rx="9" ry="5" fill="${p[2]}"/>` + `<path d="M-40 26 C -20 40, 20 40, 40 26 C 20 32, -20 32, -40 26Z" fill="#5E8C5A"/>`;
    },
    azalea(p) {
      let s = '';
      [[-16, -10, 1], [16, -14, .95], [0, 14, .9], [-20, 18, .6]].forEach(([x, y, k]) => {
        s += `<g transform="translate(${x} ${y}) scale(${k})">` + ring(5, (a) => ell(0, -10, 9, 12, p[a < 80 ? 2 : 0] === p[2] ? p[1] : p[0], a)) +
          ring(5, (a) => `<path d="M0 0 L 0 -16" stroke="${p[2]}" stroke-width="1" transform="rotate(${a + 20})"/>`) + `<circle r="2.5" fill="${p[2]}"/></g>`;
      });
      return leaf(-30, 30, 26, 150) + leaf(28, 32, 26, 30) + s;
    },
    hibiscus(p) {
      return leaf(-34, 26, 30, 155) + ring(5, (a) => ell(0, -22, 20, 24, p[0], a, `stroke="${p[2]}" stroke-width=".8"`)) +
        `<circle r="10" fill="${p[2]}"/>` + `<path d="M0 0 L 14 -30" stroke="#F3D7A0" stroke-width="2.4"/>` + dots(8, 4, '#F2C94C', 1.4, 3).replace(/<circle /g, '<circle transform="translate(14 -32)" ');
    },
    eucalyptus(p) {
      let s = `<path d="M-6 46 C -4 10, -2 -20, 2 -46 M4 46 C 8 10, 12 -14, 18 -40" stroke="#6E7F6A" stroke-width="1.6" fill="none"/>`;
      for (let i = 0; i < 9; i++) {
        const y = 38 - i * 9.5, k = 1 - i * 0.06;
        s += `<circle cx="${-11 * k}" cy="${y}" r="${7 * k}" fill="${i % 2 ? p[0] : p[1]}" stroke="${p[2]}" stroke-width=".6"/><circle cx="${7 * k}" cy="${y - 4}" r="${7 * k}" fill="${i % 2 ? p[1] : p[0]}" stroke="${p[2]}" stroke-width=".6"/>`;
      }
      return s;
    },
    breath(p) {
      let s = `<path d="M0 46 L 0 10 M0 10 L -20 -20 M0 10 L 22 -24 M0 22 L -26 4 M0 18 L 26 0 M-10 -4 L -6 -36 M10 -8 L 6 -38" stroke="#8FA58A" stroke-width="1.1" fill="none"/>`;
      for (let i = 0; i < 70; i++) {
        const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 70) * 38;
        s += `<circle cx="${r1(Math.cos(a) * d)}" cy="${r1(Math.sin(a) * d * 0.8 - 12)}" r="${i % 3 ? 2.6 : 2}" fill="${i % 5 ? p[0] : p[1]}" stroke="#C9CDBE" stroke-width=".5"/>`;
      }
      return s;
    }
  };

  // heads that grow along the stem (tall) — the stem joins at their base
  const TALL = { spike: 44, eucalyptus: 44, freesia: 44, breath: 44, blossom: 44, star: 44, calla: 38, tulip: 46, iris: 40 };

  function headSVG(f, palette) {
    const fn = A[f.art] || A.daisy;
    return fn(palette || f.p);
  }
  function stemJoin(f) { return TALL[f.art] != null ? TALL[f.art] : 26; }

  // standalone flower (for cards, lists): head + short stem, on optional disc
  function flowerSVG(f, opts = {}) {
    const disc = opts.disc ? `<circle cx="60" cy="62" r="44" fill="${f.disc}"/>` : '';
    const stem = opts.stem === false ? '' : `<path d="M60 ${60 + stemJoin(f) * 0.9} C 58 100, 62 112, 60 ${opts.disc ? 118 : 120}" stroke="#5F7F4C" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 120 ${opts.disc ? 124 : 124}" class="fl-svg" aria-hidden="true">${disc}${stem}<g transform="translate(60 52) scale(.9)" filter="url(#sticker)">${headSVG(f)}</g></svg>`;
  }

  // ---------- vases ----------
  const CX = 300, BASE = 660;
  const SHAPES = {
    cylinder: { mouthY: 430, mouthW: 116, d: 'M242 430 L242 646 Q242 660 256 660 L344 660 Q358 660 358 646 L358 430 Z' },
    flask: { mouthY: 452, mouthW: 56, d: 'M272 452 L272 520 C 220 540, 214 590, 222 630 Q228 660 262 660 L338 660 Q372 660 378 630 C 386 590, 380 540, 328 520 L328 452 Z' },
    bubble: { mouthY: 462, mouthW: 70, d: 'M266 462 L268 488 C 200 506, 196 610, 236 646 Q252 660 300 660 Q348 660 364 646 C 404 610, 400 506, 332 488 L334 462 Z' },
    tall: { mouthY: 372, mouthW: 64, d: 'M268 372 L276 640 Q277 660 292 660 L308 660 Q323 660 324 640 L332 372 Z' },
    jar: { mouthY: 446, mouthW: 112, d: 'M244 446 L246 462 C 222 480, 218 560, 226 620 Q232 660 268 660 L332 660 Q368 660 374 620 C 382 560, 378 480, 354 462 L356 446 Z' }
  };
  const MATERIALS = {
    clear: { op: 0.28, glass: true }, tinted: { op: 0.55, glass: true }, smoked: { op: 0.62, glass: true, tint: '#4B4650' },
    glossy: { op: 1, gloss: true }, matte: { op: 1 }, terracotta: { op: 1, tint: '#B5663E' }
  };

  function vaseSVG(shape, material, color) {
    const s = SHAPES[shape] || SHAPES.cylinder, m = MATERIALS[material] || MATERIALS.clear;
    const fill = m.tint && material !== 'smoked' ? m.tint : (material === 'smoked' ? m.tint : color);
    const cid = nid('vc'), gid = nid('vg');
    let out = `<defs><clipPath id="${cid}"><path d="${s.d}"/></clipPath>` +
      `<linearGradient id="${gid}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".3" stop-color="#fff" stop-opacity="${m.gloss ? .55 : m.glass ? .35 : .12}"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity="${m.glass ? .05 : .16}"/><stop offset="1" stop-color="#000" stop-opacity="${m.glass ? .12 : .28}"/></linearGradient></defs>`;
    out += `<ellipse cx="${CX}" cy="${BASE + 4}" rx="110" ry="12" fill="#2B1F2A" opacity=".10"/>`;
    out += `<path d="${s.d}" fill="${fill}" fill-opacity="${m.op}"/>`;
    if (m.glass) {
      out += `<g clip-path="url(#${cid})"><rect x="150" y="${s.mouthY + (BASE - s.mouthY) * 0.38}" width="300" height="400" fill="#E9F2F2" opacity=".45"/><line x1="150" x2="450" y1="${s.mouthY + (BASE - s.mouthY) * 0.38}" y2="${s.mouthY + (BASE - s.mouthY) * 0.38}" stroke="#fff" stroke-width="2" opacity=".8"/></g>`;
    }
    out += `<path d="${s.d}" fill="url(#${gid})"/>`;
    out += `<path d="${s.d}" fill="none" stroke="${m.glass ? '#FFFFFF' : '#2B1F2A'}" stroke-opacity="${m.glass ? .9 : .12}" stroke-width="${m.glass ? 2.5 : 1.5}"/>`;
    out += `<ellipse cx="${CX}" cy="${s.mouthY}" rx="${s.mouthW / 2}" ry="5" fill="${m.glass ? '#FFFFFF' : '#000'}" fill-opacity="${m.glass ? .5 : .22}" stroke="${m.glass ? '#fff' : 'none'}"/>`;
    if (material === 'matte') out += `<path d="${s.d}" fill="#fff" opacity=".05"/>`;
    return out;
  }

  // ---------- ribbons ----------
  function ribbonSVG(r, x, y, w, i) {
    const c = r.color, dark = 'rgba(0,0,0,.18)';
    y += i * 16;
    let s = `<rect x="${x - w / 2 - 3}" y="${y - 5}" width="${w + 6}" height="10" rx="3" fill="${c}"/><rect x="${x - w / 2 - 3}" y="${y + 2}" width="${w + 6}" height="3" fill="${dark}"/>`;
    if (r.style === 'wrap') s += `<rect x="${x - w / 2 - 3}" y="${y + 7}" width="${w + 6}" height="7" rx="3" fill="${c}" opacity=".85"/>`;
    const bx = x + w * 0.22;
    if (r.style === 'bow') {
      s += `<path d="M${bx} ${y} C ${bx - 30} ${y - 26}, ${bx - 34} ${y + 10}, ${bx} ${y}Z" fill="${c}" stroke="${dark}"/><path d="M${bx} ${y} C ${bx + 30} ${y - 26}, ${bx + 34} ${y + 10}, ${bx} ${y}Z" fill="${c}" stroke="${dark}"/>` +
        `<path d="M${bx} ${y} L ${bx - 12} ${y + 40} L ${bx - 6} ${y + 36} L ${bx - 2} ${y + 42}Z" fill="${c}"/><path d="M${bx} ${y} L ${bx + 16} ${y + 38} L ${bx + 10} ${y + 36} L ${bx + 7} ${y + 42}Z" fill="${c}"/>` +
        `<circle cx="${bx}" cy="${y}" r="5" fill="${c}" stroke="${dark}"/>`;
    }
    if (r.style === 'tail') {
      s += `<path d="M${bx} ${y} C ${bx - 8} ${y + 30}, ${bx + 10} ${y + 50}, ${bx - 4} ${y + 90}" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M${bx + 4} ${y} C ${bx + 16} ${y + 26}, ${bx + 2} ${y + 50}, ${bx + 14} ${y + 80}" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="${bx + 2}" cy="${y}" r="5" fill="${c}"/>`;
    }
    return s;
  }

  // ---------- bouquet scene ----------
  // state: {stems:[{id,f,x,y,rot,scale}], design:{display,shape,material,vaseColor,ribbons}}
  function geometry(design) {
    if (design.display === 'wrap') return { gx: CX, gy: 560, bottom: 650, mouthY: 380, mouthW: 150 };
    if (design.display === 'ribbon') return { gx: CX, gy: 540, bottom: 660, mouthY: 540, mouthW: 40 };
    const s = SHAPES[design.shape] || SHAPES.cylinder;
    return { gx: CX, gy: s.mouthY + 30, bottom: BASE - 14, mouthY: s.mouthY, mouthW: s.mouthW };
  }
  function stemPath(st, f, g, i, n) {
    const join = stemJoin(f) * (st.scale || 1);
    const rad = ((st.rot || 0) * Math.PI) / 180;
    const sx = st.x - Math.sin(rad) * join, sy = st.y + Math.cos(rad) * join;
    const spread = Math.min(g.mouthW * 0.38, 4 + n * 2.2);
    const off = n > 1 ? ((i / (n - 1)) - 0.5) * 2 * spread : 0;
    const mx = g.gx + off * 0.5, my = g.mouthY + 8;
    const bx = g.gx + off * (g.mouthW > 80 ? 0.9 : 0.4) * 0.7, by = g.bottom;
    const cx1 = sx + (mx - sx) * 0.15, cy1 = sy + (my - sy) * 0.6;
    return `M${r1(sx)} ${r1(sy)} Q ${r1(cx1)} ${r1(cy1)} ${r1(mx)} ${r1(my)} L ${r1(bx)} ${r1(by)}`;
  }
  function wrapSVG(color, back) {
    if (back) return `<path d="M190 370 L410 370 L330 640 L270 640Z" fill="${color}" opacity=".9"/><path d="M190 370 L300 330 L410 370Z" fill="${color}" opacity=".7"/>`;
    return `<path d="M170 400 L300 650 L430 400 L380 420 L300 610 L220 420Z" fill="${color}"/><path d="M170 400 L300 650 L300 610 L220 420Z" fill="#000" opacity=".08"/><path d="M220 420 L300 610 L380 420" fill="none" stroke="#fff" stroke-opacity=".5"/>`;
  }

  function sceneSVG(state, opts = {}) {
    const { stems, design } = state, g = geometry(design), FL = window.PDATA.byId;
    const order = stems.map((s, i) => ({ s, i })).sort((a, b) => (a.s.z || 0) - (b.s.z || 0));
    let stemsS = '', heads = '';
    order.forEach(({ s, i }) => {
      const f = FL[s.f]; if (!f) return;
      stemsS += `<path class="stem" data-stem="${s.id}" d="${stemPath(s, f, g, i, stems.length)}" stroke="#5F7F4C" stroke-width="${3 * (s.scale || 1)}" fill="none" stroke-linecap="round"/>`;
      const sel = opts.selected === s.id;
      heads += `<g class="head${sel ? ' is-sel' : ''}" data-stem="${s.id}" data-f="${s.f}" transform="translate(${r1(s.x)} ${r1(s.y)}) rotate(${r1(s.rot || 0)}) scale(${s.scale || 1})">` +
        (sel ? `<circle r="56" fill="none" stroke="#B7412C" stroke-width="2" stroke-dasharray="4 5" class="sel-ring"/>` : '') +
        `<g filter="url(#sticker)">${headSVG(f, s.p)}</g></g>`;
    });
    let back = '', front = '';
    if (design.display === 'wrap') { back = wrapSVG(shadeCol(design.vaseColor, -12), true); front = wrapSVG(design.vaseColor); }
    else if (design.display === 'vase') front = vaseSVG(design.shape, design.material, design.vaseColor);
    else front = `<ellipse cx="${CX}" cy="${BASE + 2}" rx="70" ry="8" fill="#2B1F2A" opacity=".1"/>`;
    const neckY = design.display === 'wrap' ? 560 : design.display === 'ribbon' ? 540 : g.mouthY + 16;
    const neckW = design.display === 'wrap' ? 70 : design.display === 'ribbon' ? 34 : g.mouthW + 4;
    const ribs = (design.ribbons || []).map((r, i) => ribbonSVG(r, CX, neckY, neckW, i)).join('');
    const glassFront = design.display === 'vase' && MATERIALS[design.material] && MATERIALS[design.material].glass;
    // stems sit behind glass (visible through it) but in front of ceramic they are hidden
    const body = glassFront ? back + stemsS + front : back + stemsS + front;
    return `<svg viewBox="${opts.vb || '0 0 600 700'}" class="scene" xmlns="http://www.w3.org/2000/svg">${opts.defs ? DEFS : ''}${opts.bg ? `<rect width="600" height="700" fill="${opts.bg}"/>` : ''}<g class="scene-body">${body}</g><g class="heads">${heads}</g><g class="ribbons">${ribs}</g></svg>`;
  }

  function shadeCol(hex, amt) {
    const n = parseInt((hex || '#cccccc').slice(1), 16);
    const c = (v) => Math.max(0, Math.min(255, v + amt));
    return '#' + ((1 << 24) + (c(n >> 16) << 16) + (c((n >> 8) & 255) << 8) + c(n & 255)).toString(16).slice(1);
  }

  // Smart dome layout: focal blooms in the middle, accents around, greens at the rim
  function smartLayout(stems, design) {
    const g = geometry(design), n = stems.length;
    if (!n) return [];
    const FL = window.PDATA.byId;
    const rank = (f) => (f.type === 'focal' ? 0 : f.type === 'accent' ? 1 : 2);
    const order = stems.map((s, i) => ({ i, f: FL[s.f] })).sort((a, b) => rank(a.f) - rank(b.f) || a.i - b.i);
    const R = 40 + Math.sqrt(n) * 27, Rv = R * 0.8;
    const cx = CX, cy = g.mouthY - 30 - Rv * 0.62;
    const out = stems.map((s) => ({ ...s }));
    order.forEach((it, k) => {
      const t = n === 1 ? 0 : (k + 0.5) / n, r = Math.sqrt(t), a = k * 2.39996 + 0.6;
      let dx = Math.cos(a) * r * R, dy = Math.sin(a) * r * Rv;
      if (dy > 0) dy *= 0.5; // flatter underside, like a hand-tied dome
      const o = out[it.i], f = it.f;
      o.x = cx + dx; o.y = cy + dy;
      const big = f.type === 'focal' ? 1.22 : f.type === 'accent' ? 1.08 : 1.15;
      o.scale = +(big * (1.05 - r * 0.15)).toFixed(2);
      o.rot = Math.max(-40, Math.min(40, dx * 0.22 + (TALL[f.art] != null ? dx * 0.12 : 0)));
      o.z = Math.round(100 - r * 60 - (f.type === 'green' ? 30 : 0));
    });
    return out;
  }

  // ---------- envelope & card art ----------
  // occasion marks: fine gold line icons (stroke = currentColor)
  const DOODLES = {
    love: '<path d="M16 26C6 19 5 11 10 8c3-2 5 0 6 2 1-2 3-4 6-2 5 3 4 11-6 18z"/>',
    birthday: '<path d="M7 27h18M9 27V17h14v10M9 21c2 1.5 3 1.5 4.5 0s3-1.5 4.5 0 3 1.5 5 0M16 17v-4M16 9.5c-1-1 0-2.5 0-3.5 1 1 1 2.5 0 3.5z"/>',
    thanks: '<path d="M8 24c4-1 7-4 8-8M16 16c1 4 4 7 8 8M16 16V6M12 9l4-3 4 3"/><circle cx="16" cy="26" r="1.2"/>',
    congrats: '<path d="M16 5l2.6 6.4 6.9.5-5.3 4.4 1.7 6.7L16 19.4 10.1 23l1.7-6.7-5.3-4.4 6.9-.5z"/><path d="M6 27h20"/>',
    sorry: '<path d="M9 21a5 5 0 01.6-10A7 7 0 0123 12a4.5 4.5 0 010 9z"/><path d="M12 25l-1 2M17 25l-1 2M22 25l-1 2"/>',
    baby: '<circle cx="16" cy="11" r="5"/><path d="M8 27c1-5 4-8 8-8s7 3 8 8"/><path d="M14 10.5h.01M18 10.5h.01"/>',
    grad: '<path d="M3 13l13-6 13 6-13 6z"/><path d="M9 16v6c4 3 10 3 14 0v-6M27 14v7"/>',
    miss: '<rect x="5" y="9" width="22" height="15" rx="2"/><path d="M5 11l11 7 11-7"/>',
    wedding: '<circle cx="12.5" cy="19" r="6.5"/><circle cx="19.5" cy="19" r="6.5"/><path d="M14 8l2-3 2 3-2 2z"/>',
    getwell: '<circle cx="16" cy="16" r="5"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2 2M22.5 22.5l2 2M24.5 7.5l-2 2M9.5 22.5l-2 2"/>',
    work: '<rect x="5" y="11" width="22" height="14" rx="2"/><path d="M12 11V8a2 2 0 012-2h4a2 2 0 012 2v3M5 17h22"/>'
  };
  const doodle = (id, size = 32) => `<svg viewBox="0 0 32 32" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DOODLES[id] || DOODLES.love}</svg>`;

  function envelopeSVG(style, color, open) {
    const c = style === 'soft' ? shadeCol(color, 30) : style === 'velvet' ? shadeCol(color, -40) : color;
    const gid = nid('eg');
    const flap = open
      ? `<path d="M10 70 L160 -20 L310 70Z" fill="${shadeCol(c, -18)}"/>`
      : `<path d="M10 70 L160 170 L310 70Z" fill="${shadeCol(c, -14)}" stroke="rgba(0,0,0,.2)"/>`;
    const gold = `url(#${gid})`;
    let deco = `<rect x="18" y="78" width="284" height="134" rx="3" fill="none" stroke="${gold}" stroke-width="1" opacity=".75"/>`;
    if (!open && style !== 'soft') deco += `<path d="M18 74 L160 166 L302 74" stroke="${gold}" stroke-width="1.2" fill="none"/>`;
    if (!open) deco += `<g transform="translate(160 166)"><circle r="17" fill="${style === 'velvet' ? '#2B1F2A' : shadeCol(c, -30)}" stroke="${gold}" stroke-width="2"/><path d="M0-9c3 3 3 7 0 10-3-3-3-7 0-10zM-9 0c3-3 7-3 10 0-3 3-7 3-10 0zm18 0c-3-3-7-3-10 0 3 3 7 3 10 0zM0 9c3-3 3-7 0-10-3 3-3 7 0 10z" fill="none" stroke="${gold}" stroke-width="1.2"/></g>`;
    return `<svg viewBox="0 -24 320 254" class="env-svg" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#F7E7B0"/><stop offset=".45" stop-color="#E2C27A"/><stop offset="1" stop-color="#A97F3C"/></linearGradient></defs>` +
      `<rect x="10" y="70" width="300" height="150" rx="6" fill="${c}"/>` +
      `<path d="M10 220 L160 130 L310 220Z" fill="${shadeCol(c, -10)}"/><path d="M10 70 L130 150 L10 220Z" fill="${shadeCol(c, 6)}"/><path d="M310 70 L190 150 L310 220Z" fill="${shadeCol(c, 6)}"/>` +
      flap + deco + `</svg>`;
  }

  const LOGO = `<svg viewBox="0 0 40 40" class="logo-mark" aria-hidden="true"><defs><linearGradient id="lgG" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#F7E7B0"/><stop offset=".5" stop-color="#E2C27A"/><stop offset="1" stop-color="#A97F3C"/></linearGradient></defs>` +
    `<circle cx="20" cy="20" r="18.5" fill="rgba(255,255,255,.04)" stroke="url(#lgG)" stroke-width="1"/>` +
    `<path d="M20 9c4.2 4 4.2 9 0 13-4.2-4-4.2-9 0-13zM9 20c4-4.2 9-4.2 13 0-4 4.2-9 4.2-13 0zm22 0c-4-4.2-9-4.2-13 0 4 4.2 9 4.2 13 0zM20 31c4.2-4 4.2-9 0-13-4.2 4-4.2 9 0 13z" fill="none" stroke="url(#lgG)" stroke-width="1.3"/><circle cx="20" cy="20" r="1.6" fill="url(#lgG)"/></svg>`;

  const DEFS = `<defs>
    <filter id="sticker" x="-30%" y="-30%" width="160%" height="160%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="2.6" result="d"/>
      <feFlood flood-color="#FFFFFF"/><feComposite in2="d" operator="in" result="outline"/>
      <feGaussianBlur in="d" stdDeviation="3" result="b"/><feOffset in="b" dx="0" dy="3" result="ob"/>
      <feFlood flood-color="#2B1F2A" flood-opacity=".22"/><feComposite in2="ob" operator="in" result="sh"/>
      <feMerge><feMergeNode in="sh"/><feMergeNode in="outline"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <radialGradient id="pShade" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient>
  </defs>`;

  window.PART = { headSVG, flowerSVG, sceneSVG, vaseSVG, envelopeSVG, doodle, smartLayout, geometry, stemPath, stemJoin, shadeCol, SHAPES, MATERIALS, DEFS, LOGO, TALL };
})();
