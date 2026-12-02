/* Petalia — realistic 3D flowers, vases and bouquets (three.js, physically based).
   Every petal is modelled: cupped, curled, ruffled, with a colour gradient and a satin sheen. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const D = window.PDATA;
const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion;
const col = (h) => new THREE.Color(h);
const mix = (a, b, t) => col(a).lerp(col(b), t);
const lighten = (h, t) => mix(h, '#ffffff', t);
const darken = (h, t) => mix(h, '#000000', t);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LEAF = ['#2F4A2A', '#5E7E4E'];
const STEM = '#4F6B3A';

// ---------------------------------------------------------------- geometry helpers
function petalGeo(o) {
  const segL = o.segL || 9, segW = o.segW || 7;
  const pos = [], colr = [], idx = [];
  const c0 = col(o.c0), c1 = col(o.c1), ce = o.edge ? col(o.edge) : null, tmp = new THREE.Color();
  for (let i = 0; i <= segL; i++) {
    const u = i / segL;
    let w;
    if (o.round) { // broad, rounded petal (rose, peony, ranunculus…): narrow claw, wide shoulder, soft round top
      const sh = Math.sin(Math.PI * (0.06 + u * 0.6));
      w = o.wid * (0.22 + 0.78 * sh);
      if (u > 0.78) { const t = (u - 0.78) / 0.22; w *= Math.sqrt(Math.max(0, 1 - t * t * 0.92)); }
    } else {
      const s = Math.sin(Math.PI * Math.pow(u, o.belly || 0.8));
      w = o.wid * (0.14 + 0.86 * Math.pow(Math.max(s, 0), 0.7));
      if (o.point) w *= 1 - o.point * Math.pow(u, 2.4) * 0.9;
    }
    for (let j = 0; j <= segW; j++) {
      const v = (j / segW) * 2 - 1;
      const x = v * w;
      let y = u * o.len;
      let z = (o.cup || 0) * v * v * w * 0.9;
      z -= (o.curl || 0) * o.len * u * u * u;
      if (o.flare) z -= o.flare * o.wid * Math.pow(Math.abs(v), 3) * Math.pow(u, 1.5); // edges roll outward
      if (o.round) z -= (o.cup || 0) * w * 0.35 * Math.pow(u, 4); // soft lip at the top
      if (o.ruffle) {
        const r = o.ruffle * o.wid * 0.22 * Math.sin(v * 9 + u * 6 + (o.seed || 0)) * Math.pow(Math.abs(v), 1.4) * Math.pow(u, 0.8);
        z += r; y += r * 0.3;
      }
      z += (o.vein != null ? o.vein : (o.round ? 0.004 : 0.012)) * o.wid * Math.cos(v * 14) * u; // fine vein ridges
      pos.push(x, y, z);
      tmp.copy(c0).lerp(c1, Math.pow(u, o.grad || 0.7));
      if (ce) tmp.lerp(ce, clamp((Math.abs(v) - 0.55) * 2.2, 0, 1) * clamp((u - 0.45) * 2, 0, 1));
      if (u < 0.12) tmp.multiplyScalar(0.82 + u * 1.5);
      tmp.offsetHSL(0, 0, (o.edgeLight || 0.05) * Math.pow(Math.abs(v), 3));
      colr.push(tmp.r, tmp.g, tmp.b);
    }
  }
  const row = segW + 1;
  for (let i = 0; i < segL; i++) for (let j = 0; j < segW; j++) {
    const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function colorize(g, c) {
  g = g.index ? g : g;
  g.deleteAttribute('uv');
  const n = g.attributes.position.count, cc = col(c), arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = cc.r; arr[i * 3 + 1] = cc.g; arr[i * 3 + 2] = cc.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (!g.index) { const ix = []; for (let i = 0; i < n; i++) ix.push(i); g.setIndex(ix); }
  return g;
}
const mRot = (ax, a) => new M4().makeRotationAxis(ax, a);
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
// place a petal: radiate at `angle` around +Z, tilt by openness (0 = upright along +Z, 1 = flat, >1 = reflexed)
function place(angle, open, r = 0, z = 0) {
  return new M4().multiply(mRot(Z, angle)).multiply(new M4().makeTranslation(0, r, z)).multiply(mRot(X, (Math.PI / 2) * (1 - open)));
}
class Parts {
  constructor() { this.list = []; }
  add(g, m) { if (m) g.applyMatrix4(m); this.list.push(g); return this; }
  petal(o, angle, open, r, z, extra) { const m = place(angle, open, r, z); if (extra) m.premultiply(extra); return this.add(petalGeo(o), m); }
  sphere(rad, c, p = [0, 0, 0], s = [1, 1, 1], seg = 10, extra) {
    const g = colorize(new THREE.SphereGeometry(rad, seg, Math.max(6, seg - 2)), c);
    const m = new M4().compose(new V3(...p), new Q(), new V3(...s)); if (extra) m.premultiply(extra);
    return this.add(g, m);
  }
  cyl(r0, r1, h, c, from, to, seg = 6) {
    const g = colorize(new THREE.CylinderGeometry(r1, r0, h, seg, 1), c);
    const a = new V3(...from), b = new V3(...to), dir = b.clone().sub(a), len = dir.length();
    g.scale(1, len / h, 1);
    const q = new Q().setFromUnitVectors(Y, dir.normalize());
    return this.add(g, new M4().compose(a.clone().add(b).multiplyScalar(0.5), q, new V3(1, 1, 1)));
  }
  tube(points, r, c, seg = 12) {
    const g = colorize(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new V3(...p))), seg, r, 5, false), c);
    return this.add(g);
  }
  leaves(n = 2, size = 1, z = -0.1, start = 0.6) {
    for (let i = 0; i < n; i++) this.petal({ len: 0.42 * size, wid: 0.12 * size, cup: 0.35, curl: 0.18, point: 0.85, c0: LEAF[0], c1: LEAF[1], vein: 0.03, segL: 8, segW: 5 }, start + i * (Math.PI * 2 / n) + 0.4, 1.35, 0.02, z);
    return this;
  }
  sepals(n = 5, c = '#4E6B3C', len = 0.16) { for (let i = 0; i < n; i++) this.petal({ len, wid: 0.045, point: 0.9, curl: 0.1, c0: c, c1: lighten(c, 0.1).getStyle(), segL: 5, segW: 3 }, i * 1.256, 1.25, 0.03, -0.05); return this; }
  merge() { const g = mergeGeometries(this.list, false); this.list.forEach((x) => x.dispose()); g.computeBoundingSphere(); return g; }
}
function onSphere(n, rad, cap = 1.2) { // fibonacci points on a cap around +Z
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, th = Math.acos(1 - t * (1 - Math.cos(cap))), ph = i * 2.39996;
    const nrm = new V3(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th));
    out.push({ p: nrm.clone().multiplyScalar(rad), n: nrm });
  }
  return out;
}
const orientTo = (n, p) => new M4().lookAt(new V3(0, 0, 0), n.clone().negate(), Math.abs(n.y) > 0.9 ? X : Y).setPosition(p);

// ---------------------------------------------------------------- flower builders (head axis = +Z)
const layered = (P, p, N, f) => { for (let i = 0; i < N; i++) { const k = i / (N - 1); const o = f(k, i); P.petal(o.geo, i * 2.39996 + (o.rot || 0), o.open, o.r || 0, o.z || 0); } };
// petals in concentric rings; each ring offset so petals overlap like a real bloom
const ringed = (P, rings, f) => { const R = rings.length; let off = 0; rings.forEach((n, ri) => { const k = R > 1 ? ri / (R - 1) : 0; for (let j = 0; j < n; j++) { const o = f(k, j, n, ri); P.petal(o.geo, (j / n) * Math.PI * 2 + off + (o.rot || 0), o.open, o.r || 0, o.z || 0); } off += Math.PI / n + 0.37; }); };
// spiral bloom: petal i at radius R, cupped to that radius (sagitta = x^2 / 2R) so petals nest instead of crossing
const spiral = (P, N, f) => { for (let i = 0; i < N; i++) { const k = N > 1 ? i / (N - 1) : 0; const o = f(k, i); const cup = Math.min(3.2, Math.max(0.35, (o.geo.wid / (1.8 * o.R)) * (1 - 0.55 * o.open))); P.petal({ ...o.geo, cup }, i * 2.39996, o.open, o.R, o.z || 0); } };
const B = {
  rose(P, p) {
    // a true rose spiral: each petal sits a little further out and is curved to hug the circle it lies on
    spiral(P, 30, (k) => ({ R: 0.018 + 0.15 * Math.pow(k, 0.85), open: 0.02 + 0.74 * Math.pow(k, 2.1), z: -0.1 * k,
      geo: { round: true, len: 0.15 + 0.25 * k, wid: 0.13 + 0.21 * k, flare: k > 0.6 ? (k - 0.6) * 1.1 : 0,
        c0: darken(p[2], 0.25).getStyle(), c1: k < 0.3 ? mix(p[2], p[0], 0.4).getStyle() : mix(p[0], p[1], (k - 0.3) * 0.6).getStyle(),
        grad: 0.55, edgeLight: 0.1, segL: 12, segW: 12 } }));
    P.sepals().leaves(3, 1.1);
    return { join: 0.14 };
  },
  peony(P, p) {
    spiral(P, 54, (k, j) => ({ R: 0.02 + 0.18 * Math.pow(k, 0.85), open: 0.1 + 0.8 * Math.pow(k, 1.3), z: -0.08 * k,
      geo: { round: true, len: 0.13 + 0.25 * k, wid: 0.17 + 0.16 * k, cup: 0.85, ruffle: 0.9, flare: k > 0.7 ? 0.4 : 0, c0: darken(p[2], 0.15).getStyle(), c1: mix(p[0], p[1], ((k * 7.3 + j * 0.37) % 1) * 0.6).getStyle(), seed: k * 31 + j, segL: 10, segW: 10 } }));
    P.sepals(5).leaves(3, 1.1);
    return { join: 0.16 };
  },
  ranunculus(P, p) {
    spiral(P, 64, (k) => ({ R: 0.012 + 0.2 * Math.pow(k, 0.9), open: 0.03 + 0.6 * Math.pow(k, 1.5), z: -0.07 * k,
      geo: { round: true, len: 0.08 + 0.22 * k, wid: 0.1 + 0.2 * k, c0: k < 0.08 ? '#8FA65A' : darken(p[2], 0.15).getStyle(), c1: k < 0.08 ? '#B8C27A' : mix(p[0], p[1], k * 0.5).getStyle(), segL: 8, segW: 9 } }));
    P.sepals(5);
    return { join: 0.13 };
  },
  carnation(P, p) {
    spiral(P, 42, (k, j) => ({ R: 0.025 + 0.13 * Math.pow(k, 0.85), open: 0.28 + 0.62 * k, z: -0.06 * k,
      geo: { round: true, len: 0.15 + 0.17 * k, wid: 0.17 + 0.1 * k, cup: 0.45, ruffle: 2.2, c0: p[1], c1: p[0], edge: p[2], seed: k * 50 + j, segL: 9, segW: 12 } }));
    P.sepals(5, '#6D8B5A', 0.2).leaves(2, 0.8);
    return { join: 0.15 };
  },
  gardenia(P, p) {
    layered(P, p, 17, (k) => ({ open: 0.2 + 0.76 * k, r: 0.02 + 0.05 * k, z: -0.05 * k,
      geo: { round: true, len: 0.2 + 0.2 * k, wid: 0.17 + 0.14 * k, cup: 0.5, flare: k > 0.5 ? 0.5 : 0, c0: '#E3DCBF', c1: p[0], edgeLight: 0.06, segL: 11, segW: 9 } }));
    P.leaves(3, 1.3);
    return { join: 0.12 };
  },
  dahlia(P, p) {
    layered(P, p, 70, (k) => ({ open: 0.06 + 0.86 * k, r: 0.01 + 0.04 * k, z: -0.06 * k,
      geo: { len: 0.1 + 0.28 * k, wid: 0.05 + 0.08 * k, cup: 1.6, point: 0.75, c0: darken(p[2], 0.1).getStyle(), c1: mix(p[0], p[1], 0.3 + k * 0.3).getStyle(), segW: 6 } }));
    P.sepals(6).leaves(2);
    return { join: 0.14 };
  },
  mum(P, p) {
    layered(P, p, 110, (k) => ({ open: 0.08 + 0.88 * k, r: 0.01 + 0.03 * k, z: -0.05 * k,
      geo: { len: 0.1 + 0.28 * k, wid: 0.025 + 0.03 * k, cup: 1.8, point: 0.3, c0: p[2], c1: mix(p[0], p[1], k).getStyle(), segL: 7, segW: 4 } }));
    P.leaves(2);
    return { join: 0.13 };
  },
  daisy(P, p) {
    for (let i = 0; i < 24; i++) P.petal({ len: 0.36, wid: 0.055, cup: 0.25, curl: 0.06, c0: lighten(p[0], 0).getStyle(), c1: p[0], segL: 7, segW: 4, seed: i }, i * 0.2618 + (i % 2) * 0.05, 0.96 + (i % 3) * 0.02, 0.06, -0.01);
    P.sphere(0.11, p[2], [0, 0, 0.02], [1, 1, 0.45], 14);
    onSphere(60, 0.1, 1.1).forEach(({ p: q }) => P.sphere(0.011, darken(p[2], 0.2).getStyle(), [q.x, q.y, q.z * 0.45 + 0.03], [1, 1, 1], 5));
    P.leaves(2, 0.8);
    return { join: 0.08 };
  },
  gerbera(P, p) {
    for (let i = 0; i < 28; i++) P.petal({ len: 0.4, wid: 0.05, cup: 0.3, c0: p[1], c1: p[0], segL: 7, segW: 4 }, i * 0.2244, 0.98, 0.1, -0.01);
    for (let i = 0; i < 28; i++) P.petal({ len: 0.28, wid: 0.04, cup: 0.4, c0: p[1], c1: lighten(p[0], 0.1).getStyle(), segL: 6, segW: 4 }, i * 0.2244 + 0.11, 0.85, 0.09, 0.01);
    P.sphere(0.12, p[2], [0, 0, 0.02], [1, 1, 0.35], 16);
    P.sphere(0.07, '#5F7A2E', [0, 0, 0.05], [1, 1, 0.4], 12);
    return { join: 0.08 };
  },
  sunflower(P, p) {
    for (let i = 0; i < 34; i++) P.petal({ len: 0.36, wid: 0.085, cup: 0.5, point: 0.6, curl: 0.05, c0: darken(p[0], 0.15).getStyle(), c1: p[1], segL: 7, segW: 4, seed: i }, i * 0.1848, 0.96, 0.17, -0.02);
    for (let i = 0; i < 30; i++) P.petal({ len: 0.3, wid: 0.08, cup: 0.6, point: 0.6, c0: darken(p[0], 0.2).getStyle(), c1: p[0], segL: 6, segW: 4 }, i * 0.2094 + 0.1, 0.8, 0.16, -0.01);
    P.sphere(0.2, p[2], [0, 0, 0], [1, 1, 0.32], 18);
    onSphere(160, 0.19, 1.2).forEach(({ p: q }, i) => P.sphere(0.012, i % 3 ? '#2A1A0C' : '#5A3A18', [q.x, q.y, q.z * 0.32 + 0.012], [1, 1, 1], 4));
    P.sepals(10, '#4A6A32', 0.2).leaves(2, 1.3);
    return { join: 0.08 };
  },
  poppy(P, p) {
    for (let i = 0; i < 6; i++) P.petal({ len: 0.36, wid: 0.3, cup: 0.55, ruffle: 0.5, c0: p[2], c1: p[0], grad: 0.25, seed: i * 2, segW: 9 }, i * 1.047 + (i % 2) * 0.3, 0.52 + (i % 2) * 0.12, 0.02, (i % 2) * -0.02);
    P.sphere(0.07, i2c(p), [0, 0, 0.06], [1, 1, 1.1], 12);
    onSphere(40, 0.09, 1.4).forEach(({ p: q }) => { P.cyl(0.004, 0.004, 0.1, '#201418', [q.x * 0.4, q.y * 0.4, 0.04], [q.x, q.y, q.z * 0.6 + 0.07]); P.sphere(0.012, '#120C10', [q.x, q.y, q.z * 0.6 + 0.07], [1, 1, 1], 4); });
    return { join: 0.06 };
  },
  tulip(P, p) {
    for (let i = 0; i < 3; i++) P.petal({ len: 0.56, wid: 0.25, cup: 1.35, belly: 0.7, c0: lighten(p[2], 0.05).getStyle(), c1: p[0], grad: 0.5, edgeLight: 0.1 }, i * 2.094, 0.04, 0.05, 0);
    for (let i = 0; i < 3; i++) P.petal({ len: 0.52, wid: 0.24, cup: 1.4, belly: 0.7, c0: p[2], c1: p[1], grad: 0.5 }, i * 2.094 + 1.047, 0.1, 0.06, 0.01);
    P.leaves(2, 1.6, -0.3, 0.2);
    return { join: 0.04, closed: true };
  },
  lily(P, p) {
    for (let i = 0; i < 6; i++) P.petal({ len: 0.56, wid: 0.14, cup: 0.7, curl: 0.42, point: 0.85, c0: '#C9D48A', c1: p[0], grad: 0.45, seed: i, edgeLight: 0.04 }, i * 1.047 + (i % 2) * 0.1, 0.62 + (i % 2) * 0.08, 0.02, 0);
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.4, x = Math.cos(a) * 0.12, y = Math.sin(a) * 0.12; P.cyl(0.005, 0.005, 0.35, '#B8C77E', [0, 0, 0], [x, y, 0.33]); P.sphere(0.022, '#B5541E', [x, y, 0.34], [1, 0.45, 0.45], 6); }
    P.cyl(0.008, 0.008, 0.38, '#A9BC6A', [0, 0, 0], [0, 0.02, 0.38]);
    P.leaves(2, 1.2);
    return { join: 0.06 };
  },
  narcissus(P, p) {
    for (let i = 0; i < 6; i++) P.petal({ len: 0.3, wid: 0.15, cup: 0.3, point: 0.5, c0: '#E8E0C4', c1: p[0], seed: i }, i * 1.047 + (i % 2) * 0.08, 0.92, 0.01, 0);
    const prof = []; for (let i = 0; i <= 8; i++) { const t = i / 8; prof.push(new THREE.Vector2(0.05 + 0.06 * t + (i === 8 ? 0.02 : 0), t * 0.16)); }
    const g = colorize(new THREE.LatheGeometry(prof, 24), p[2]); g.rotateX(Math.PI / 2); P.add(g);
    return { join: 0.05 };
  },
  orchid(P, p) {
    [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6].forEach((a) => P.petal({ len: 0.34, wid: 0.1, cup: 0.4, point: 0.4, c0: p[1], c1: p[0] }, a - Math.PI / 2, 0.98, 0.02, 0));
    [Math.PI / 6, Math.PI * 5 / 6].forEach((a) => P.petal({ len: 0.3, wid: 0.2, cup: 0.3, c0: p[1], c1: p[0], ruffle: 0.2 }, a - Math.PI / 2, 0.97, 0.02, 0.01));
    P.petal({ len: 0.2, wid: 0.15, cup: 1.4, ruffle: 0.6, c0: '#F2DE8C', c1: p[2] }, Math.PI, 0.75, 0.03, 0.02);
    P.sphere(0.035, '#F6EFD8', [0, 0.04, 0.05], [1, 1.4, 1], 8);
    return { join: 0.05 };
  },
  calla(P, p) {
    P.petal({ len: 0.7, wid: 0.3, cup: 2.4, curl: 0.25, point: 0.55, belly: 0.65, c0: '#C7D19C', c1: p[0], grad: 0.35, edgeLight: 0.05, segW: 10 }, 0, 0.03, -0.05, 0);
    P.cyl(0.03, 0.025, 0.36, p[2], [0, 0.02, 0], [0, 0.03, 0.36]);
    return { join: 0.02, closed: true };
  },
  iris(P, p) {
    for (let i = 0; i < 3; i++) P.petal({ len: 0.42, wid: 0.18, cup: 0.5, curl: 0.35, ruffle: 0.4, c0: '#F2D35A', c1: p[0], grad: 0.4, seed: i }, i * 2.094, 1.2, 0.03, 0);
    for (let i = 0; i < 3; i++) P.petal({ len: 0.38, wid: 0.16, cup: 0.9, ruffle: 0.5, c0: p[2] === '#E9C23C' ? p[1] : p[1], c1: p[1], seed: i + 3 }, i * 2.094 + 1.047, 0.18, 0.02, 0.02);
    P.leaves(1, 1.8, -0.3, 0.2);
    return { join: 0.05, closed: true };
  },
  hellebore(P, p) {
    for (let i = 0; i < 5; i++) P.petal({ len: 0.28, wid: 0.25, cup: 0.6, c0: lighten(p[2], 0.2).getStyle(), c1: p[0], edge: p[2], seed: i }, i * 1.2566, 0.62, 0.01, 0);
    onSphere(28, 0.06, 1.2).forEach(({ p: q }) => { P.cyl(0.003, 0.003, 0.08, '#D9D7A0', [0, 0, 0.02], [q.x * 1.3, q.y * 1.3, q.z + 0.06]); P.sphere(0.01, '#EAD66A', [q.x * 1.3, q.y * 1.3, q.z + 0.07], [1, 1, 1], 4); });
    P.sphere(0.05, '#9DB766', [0, 0, 0.02], [1, 1, 0.6], 10).leaves(2);
    return { join: 0.06 };
  },
  alstro(P, p) {
    [[0, 0, 1], [0.2, 0.12, 0.85], [-0.18, 0.15, 0.8]].forEach(([x, y, s], k) => {
      const m = new M4().compose(new V3(x, y, -0.05 * k), new Q().setFromAxisAngle(X, -0.2 * k), new V3(s, s, s));
      for (let i = 0; i < 6; i++) P.petal({ len: 0.22, wid: 0.09, cup: 0.6, curl: 0.12, c0: i % 3 ? p[1] : '#F2D35A', c1: p[0], seed: i }, i * 1.047, 0.55, 0.01, 0, m);
    });
    P.leaves(2, 0.9);
    return { join: 0.1 };
  },
  lotus(P, p) {
    for (let i = 0; i < 9; i++) P.petal({ len: 0.46, wid: 0.2, cup: 1, point: 0.7, c0: lighten(p[1], 0.3).getStyle(), c1: p[0], grad: 0.5 }, i * 0.698, 0.5, 0.02, -0.02);
    for (let i = 0; i < 7; i++) P.petal({ len: 0.38, wid: 0.18, cup: 1.1, point: 0.7, c0: lighten(p[1], 0.4).getStyle(), c1: p[1] }, i * 0.9 + 0.3, 0.22, 0.02, 0.01);
    P.cyl(0.07, 0.09, 0.1, '#D8C552', [0, 0, 0.02], [0, 0, 0.12]);
    return { join: 0.06 };
  },
  hibiscus(P, p) {
    for (let i = 0; i < 5; i++) P.petal({ len: 0.42, wid: 0.34, cup: 0.35, ruffle: 0.7, c0: p[2], c1: p[0], grad: 0.35, seed: i * 3, segW: 9 }, i * 1.2566, 0.82, 0.01, 0);
    P.cyl(0.01, 0.008, 0.5, '#F2D9A8', [0, 0, 0], [0.02, 0.08, 0.48]);
    onSphere(14, 0.04, 1.6).forEach(({ p: q }) => P.sphere(0.012, '#F2C94C', [0.02 + q.x, 0.08 + q.y, 0.42 + q.z], [1, 1, 1], 4));
    P.leaves(2, 1.1);
    return { join: 0.06 };
  },
  cluster(P, p) {
    onSphere(46, 0.32, 1.25).forEach(({ p: q, n }, i) => {
      const m = orientTo(n, q), c = i % 3 === 0 ? p[1] : i % 3 === 1 ? p[0] : mix(p[0], p[2], 0.5).getStyle();
      for (let j = 0; j < 4; j++) P.petal({ len: 0.075, wid: 0.065, cup: 0.4, c0: lighten(c, 0.15).getStyle(), c1: c, segL: 4, segW: 4 }, j * 1.5708 + i, 0.92, 0.005, 0, m);
    });
    P.sphere(0.27, darken(p[2], 0.3).getStyle(), [0, 0, 0], [1, 1, 0.7], 10).leaves(3, 1.2, -0.15);
    return { join: 0.2 };
  },
  azalea(P, p) {
    [[0, 0, 1], [0.17, 0.12, 0.9], [-0.17, 0.1, 0.9], [0.05, -0.18, 0.85]].forEach(([x, y, s], k) => {
      const m = new M4().compose(new V3(x, y, -0.03 * k), new Q().setFromAxisAngle(new V3(y, -x, 0).normalize().lengthSq() ? new V3(y, -x, 0).normalize() : X, k ? 0.5 : 0), new V3(s, s, s));
      for (let i = 0; i < 5; i++) P.petal({ len: 0.2, wid: 0.13, cup: 0.5, ruffle: 0.4, c0: lighten(p[2], 0.1).getStyle(), c1: i ? p[0] : p[1], seed: i }, i * 1.2566, 0.6, 0.005, 0, m);
    });
    P.leaves(3, 0.9);
    return { join: 0.1 };
  },
  star(P, p) {
    [[0, 0.1, 0.05, 1], [-0.15, 0, 0, 0.85], [0.14, 0.04, 0.01, 0.9], [0.05, -0.14, -0.02, 0.75], [-0.06, 0.24, -0.03, 0.6]].forEach(([x, y, z, s], k) => {
      const m = new M4().compose(new V3(x, y, z), new Q(), new V3(s, s, s));
      for (let i = 0; i < 5; i++) P.petal({ len: 0.11, wid: 0.06, cup: 0.25, point: 0.4, c0: '#F4EED8', c1: p[0], segL: 5, segW: 4 }, i * 1.2566 + k, 0.95, 0.01, 0, m);
      P.cyl(0.004, 0.004, 0.2, '#6E8A55', [x * 0.3, y * 0.3 - 0.15, -0.12], [x, y, z]);
    });
    return { join: 0.15 };
  },
  blossom(P, p) {
    P.tube([[0, -0.35, -0.1], [0.02, -0.1, -0.03], [-0.05, 0.15, 0], [0.04, 0.38, 0.02]], 0.012, '#4A3328');
    [[0.04, 0.36, 0.05, 1], [-0.07, 0.18, 0.04, 0.9], [0.06, 0.02, 0.04, 0.9], [-0.04, -0.14, 0.02, 0.8], [0.1, 0.22, 0, 0.7], [-0.1, 0.32, -0.02, 0.7]].forEach(([x, y, z, s], k) => {
      const m = new M4().compose(new V3(x, y, z), new Q().setFromAxisAngle(Y, (k % 2 ? 0.3 : -0.3)), new V3(s, s, s));
      for (let i = 0; i < 5; i++) P.petal({ len: 0.1, wid: 0.085, cup: 0.35, c0: p[2], c1: p[0], grad: 0.4, segL: 5, segW: 4 }, i * 1.2566 + k, 0.88, 0.005, 0, m);
      P.sphere(0.012, '#E9C96A', [x, y, z + 0.02], [1, 1, 1], 4);
    });
    return { join: 0.35, closed: true, along: 'y' };
  },
  freesia(P, p) {
    P.tube([[0, -0.3, 0], [0.02, -0.05, 0.02], [0.1, 0.18, 0.05], [0.24, 0.3, 0.06]], 0.01, STEM);
    [[0, -0.18, 1], [0.03, 0.0, 0.95], [0.09, 0.15, 0.85], [0.17, 0.25, 0.7], [0.24, 0.3, 0.5]].forEach(([x, y, s], k) => {
      const m = new M4().compose(new V3(x, y, 0.06), new Q().setFromAxisAngle(X, -0.6).multiply(new Q().setFromAxisAngle(Y, 0.6)), new V3(s, s, s));
      for (let i = 0; i < 6; i++) P.petal({ len: 0.15, wid: 0.07, cup: 0.7, c0: darken(p[0], 0.1).getStyle(), c1: k > 3 ? '#9FB45A' : p[1], segL: 5, segW: 4 }, i * 1.047, k > 3 ? 0.08 : 0.5, 0.01, 0, m);
    });
    return { join: 0.3, closed: true, along: 'y' };
  },
  spike(P, p) {
    const lav = p[0] === '#8A6FC4';
    for (let i = 0; i < (lav ? 26 : 12); i++) {
      const t = i / (lav ? 26 : 12), zz = t * 0.85, s = 1 - t * 0.55;
      if (lav) for (let j = 0; j < 5; j++) { const a = j * 1.2566 + i; P.sphere(0.03 * s, j % 2 ? p[0] : p[1], [Math.cos(a) * 0.035 * s, Math.sin(a) * 0.035 * s, zz], [1, 1, 1.4], 6); }
      else { const m = new M4().compose(new V3(Math.cos(i * 2.4) * 0.05, Math.sin(i * 2.4) * 0.05, zz), new Q().setFromAxisAngle(new V3(Math.sin(i * 2.4), -Math.cos(i * 2.4), 0), -1.0), new V3(s, s, s)); for (let j = 0; j < 4; j++) P.petal({ len: 0.09, wid: 0.075, cup: 0.4, ruffle: 0.5, c0: p[2], c1: p[0], segL: 4, segW: 4 }, j * 1.5708, 0.85, 0.005, 0, m); }
    }
    P.cyl(0.012, 0.008, 0.9, STEM, [0, 0, -0.05], [0, 0, 0.88]);
    return { join: 0.05, closed: true };
  },
  eucalyptus(P, p) {
    P.cyl(0.01, 0.006, 1, '#6B5C55', [0, 0, -0.1], [0, 0.02, 0.92]);
    for (let i = 0; i < 16; i++) {
      const t = i / 16, a = i * Math.PI + (i % 4) * 0.4, s = 1 - t * 0.45;
      const m = new M4().compose(new V3(0, 0, t * 0.9), new Q().setFromAxisAngle(Z, a), new V3(s, s, s));
      P.petal({ len: 0.17, wid: 0.11, cup: 0.25, belly: 1, c0: p[2], c1: i % 2 ? p[0] : p[1], segL: 6, segW: 5, edgeLight: 0.1 }, 0, 0.95, 0.01, 0, m);
    }
    return { join: 0.05, closed: true };
  },
  breath(P, p) {
    const tips = [];
    for (let i = 0; i < 9; i++) { const a = i * 2.39996, r = 0.12 + (i % 3) * 0.08; const t = [Math.cos(a) * r, Math.sin(a) * r, 0.14 + (i % 4) * 0.05]; P.cyl(0.003, 0.004, 0.2, '#8FA083', [0, 0, -0.15], t); tips.push(t); }
    tips.forEach((t, k) => { for (let j = 0; j < 14; j++) { const a = j * 2.39996 + k, d = Math.sqrt(j / 14) * 0.09; P.sphere(0.017, j % 5 ? p[0] : p[1], [t[0] + Math.cos(a) * d, t[1] + Math.sin(a) * d, t[2] + (j % 3) * 0.012], [1, 1, 0.8], 5); } });
    return { join: 0.15 };
  },
  star5: null
};
function i2c(p) { return p[0] === '#D3322E' || p[0] === '#D93A26' ? '#5B6E3C' : '#2A2025'; }
B.cup = B.rose; B.dahlia = B.dahlia;

// ---------------------------------------------------------------- materials & caches
const geoCache = new Map();
let MAT = null;
function mats() {
  if (MAT) return MAT;
  MAT = {
    petal: new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.52, metalness: 0, sheen: 0.9, sheenRoughness: 0.35, sheenColor: new THREE.Color('#6a5a60'), clearcoat: 0.05, clearcoatRoughness: 0.7 }),
    stem: new THREE.MeshStandardMaterial({ color: STEM, roughness: 0.55 }),
    gold: new THREE.MeshPhysicalMaterial({ color: '#D9B66A', metalness: 1, roughness: 0.25, clearcoat: 0.6 })
  };
  return MAT;
}
function headGeometry(f, palette) {
  const p = palette || f.p, key = f.art + '|' + p.join(',');
  if (geoCache.has(key)) return geoCache.get(key);
  const P = new Parts(); const meta = (B[f.art] || B.daisy)(P, p) || {};
  const v = { geo: P.merge(), meta: { join: 0.1, closed: false, ...meta } };
  geoCache.set(key, v);
  return v;
}

// ---------------------------------------------------------------- vases, wraps, ribbons
const SHAPES = { // lathe profile, world units (1 = 100 canvas units), base at y=0
  cylinder: { mouth: 2.3, outer: [[0.5, 0], [0.57, 0.04], [0.58, 0.2], [0.58, 2.3]] },
  flask: { mouth: 2.08, outer: [[0.4, 0], [0.62, 0.08], [0.8, 0.5], [0.76, 0.95], [0.5, 1.3], [0.3, 1.45], [0.28, 2.0], [0.31, 2.08]] },
  bubble: { mouth: 1.98, outer: [[0.38, 0], [0.75, 0.15], [0.95, 0.65], [0.86, 1.25], [0.5, 1.62], [0.36, 1.72], [0.34, 1.92], [0.37, 1.98]] },
  tall: { mouth: 2.88, outer: [[0.2, 0], [0.24, 0.03], [0.25, 0.4], [0.3, 2.6], [0.33, 2.88]] },
  jar: { mouth: 2.14, outer: [[0.42, 0], [0.62, 0.06], [0.74, 0.6], [0.74, 1.4], [0.6, 1.9], [0.54, 2.02], [0.58, 2.14]] }
};
function smoothProfile(outer, n = 48) {
  const c = new THREE.CatmullRomCurve3(outer.map(([r, y]) => new V3(r, y, 0)), false, 'centripetal');
  return c.getPoints(n).map((v) => [Math.max(0.001, v.x), v.y]);
}
function latheFrom(outer, thick = 0.035) {
  const sm = smoothProfile(outer);
  const pts = sm.map(([r, y]) => new THREE.Vector2(r, y));
  const inner = sm.slice().reverse().map(([r, y]) => new THREE.Vector2(Math.max(0.01, r - thick), Math.max(thick * 1.6, y)));
  const top = sm[sm.length - 1];
  const all = [new THREE.Vector2(0.001, 0), ...pts, new THREE.Vector2(top[0] - thick * 0.5, top[1] + 0.008), ...inner, new THREE.Vector2(0.001, thick * 1.6)];
  const g = new THREE.LatheGeometry(all, 96); g.computeVertexNormals(); return g;
}
function radiusAt(shape, y) {
  const o = SHAPES[shape].outer;
  for (let i = 1; i < o.length; i++) if (y <= o[i][1]) { const t = (y - o[i - 1][1]) / (o[i][1] - o[i - 1][1] || 1); return o[i - 1][0] + (o[i][0] - o[i - 1][0]) * t; }
  return o[o.length - 1][0];
}
function glass(color, opacity) {
  return new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02,
    specularIntensity: 1, envMapIntensity: 2.2, ior: 1.5, depthWrite: false, side: THREE.DoubleSide });
}
function vaseMaterial(material, color) {
  const c = col(color);
  switch (material) {
    case 'tinted': return glass(lighten(color, 0.15), 0.42);
    case 'smoked': return glass('#3A3446', 0.62);
    case 'glossy': return new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
    case 'matte': return new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.88, sheen: 0.3, sheenColor: new THREE.Color('#ffffff') });
    case 'terracotta': return new THREE.MeshStandardMaterial({ color: '#A65A34', roughness: 0.95 });
    default: return glass(lighten(color, 0.55), 0.2);
  }
}
const isGlass = (m) => m === 'clear' || m === 'tinted' || m === 'smoked' || !m;
function satin(color) { return new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, sheen: 1, sheenRoughness: 0.3, sheenColor: lighten(color, 0.4), side: THREE.DoubleSide }); }
function ribbonGroup(r, y, rad, i) {
  const g = new THREE.Group(), m = satin(r.color);
  y -= i * 0.11;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.012, rad + 0.012, 0.075, 64, 1, true), m); band.position.y = y; g.add(band);
  if (r.style === 'wrap') { const b2 = band.clone(); b2.position.y = y - 0.1; g.add(b2); }
  const front = new V3(0.25 * rad, y, rad + 0.02);
  if (r.style === 'bow') {
    [-1, 1].forEach((s) => {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 24), m);
      loop.scale.set(1.3, 0.75, 0.35); loop.position.copy(front).add(new V3(s * 0.085, 0.02, 0.01)); loop.rotation.z = s * 0.35; g.add(loop);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.24, 0.006), m);
      tail.position.copy(front).add(new V3(s * 0.05, -0.12, 0.02)); tail.rotation.z = s * 0.35; g.add(tail);
    });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), m); knot.position.copy(front).add(new V3(0, 0, 0.015)); knot.scale.set(1, 1, 0.6); g.add(knot);
  }
  if (r.style === 'tail') {
    [-1, 1].forEach((s) => {
      const pts = [front.clone(), front.clone().add(new V3(s * 0.05, -0.3, 0.05)), front.clone().add(new V3(s * 0.02, -0.65, 0.02)), front.clone().add(new V3(s * 0.08, -0.95, 0.06))];
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.016, 5, false), m); tube.scale.z = 1; g.add(tube);
    });
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------------------------------------------------------------- bouquet assembly
const toWorld = (x, y) => [(x - 300) / 100, (660 - y) / 100];
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0); }
function geometryOf(design) {
  if (design.display === 'wrap') return { gather: new V3(0, 1.25, 0), bottom: 0.55, neckY: 1.25, neckR: 0.14 };
  if (design.display === 'ribbon') return { gather: new V3(0, 1.3, 0), bottom: 0.02, neckY: 1.3, neckR: 0.1 };
  const s = SHAPES[design.shape] || SHAPES.cylinder;
  const neckY = s.mouth - 0.18;
  return { gather: new V3(0, s.mouth - 0.25, 0), bottom: 0.1, neckY, neckR: radiusAt(design.shape, neckY), mouth: s.mouth, mouthR: radiusAt(design.shape, s.mouth) };
}
function headTransform(st, f, meta, G, n, i) {
  const [x, y] = toWorld(st.x, st.y);
  const z = ((hash(st.id) % 1000) / 1000 - 0.5) * 0.7 + ((st.z || 0) % 50) * 0.004;
  const pos = new V3(x, y, z);
  const out = pos.clone().sub(G.gather).normalize();
  let dir = meta.closed ? out : out.clone().multiplyScalar(0.55).add(new V3(0, 0.25, 0.85)).normalize();
  const q = new Q().setFromUnitVectors(Z, dir);
  const roll = new Q().setFromAxisAngle(new V3(0, 0, 1), -((st.rot || 0) * Math.PI) / 180 * 0.6);
  q.premultiply(roll);
  const s = (st.scale || 1) * 1.22;
  return { pos, q, s, dir: new V3(0, 0, -1).applyQuaternion(q) };
}
function stemCurve(st, f, meta, G, n, i, T) {
  const base = T.pos.clone().add(T.dir.clone().multiplyScalar(meta.join * T.s));
  const spread = n > 1 ? ((i / (n - 1)) - 0.5) : 0;
  const mid = G.gather.clone().add(new V3(spread * 0.12, 0, (hash(st.id + 'z') % 100) / 100 * 0.1 - 0.05));
  const bot = new V3(spread * (G.mouthR ? G.mouthR * 0.9 : 0.2), G.bottom, (hash(st.id) % 7) * 0.02 - 0.06);
  const c1 = base.clone().lerp(mid, 0.5).add(T.dir.clone().multiplyScalar(0.25));
  return new THREE.CatmullRomCurve3([base, c1, mid, bot]);
}

function buildBouquet(state, opts = {}) {
  const { stems, design } = state; const M = mats(); const G = geometryOf(design);
  const root = new THREE.Group(); const heads = new THREE.Group(); root.add(heads);
  const byId = {};
  stems.forEach((st, i) => {
    const f = D.byId[st.f]; if (!f) return;
    const { geo, meta } = headGeometry(f, st.p);
    const T = headTransform(st, f, meta, G, stems.length, i);
    const head = new THREE.Mesh(geo, M.petal); head.castShadow = true; head.receiveShadow = true;
    head.position.copy(T.pos); head.quaternion.copy(T.q); head.scale.setScalar(T.s);
    head.userData = { stemId: st.id, fid: st.f };
    heads.add(head);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(stemCurve(st, f, meta, G, stems.length, i, T), 24, 0.017 * T.s, 6, false), M.stem);
    tube.castShadow = true; root.add(tube);
    byId[st.id] = { head, tube, st, f, meta, i };
  });
  if (design.display === 'vase') {
    const shape = SHAPES[design.shape] ? design.shape : 'cylinder';
    const vase = new THREE.Mesh(latheFrom(SHAPES[shape].outer), vaseMaterial(design.material, design.vaseColor));
    vase.castShadow = !isGlass(design.material); vase.receiveShadow = !isGlass(design.material); vase.renderOrder = 5; root.add(vase);
    if (isGlass(design.material)) {
      const wl = SHAPES[shape].mouth * 0.5, prof = SHAPES[shape].outer.filter(([, y]) => y <= wl).map(([r, y]) => new THREE.Vector2(Math.max(0.01, r - 0.05), Math.max(0.06, y)));
      prof.push(new THREE.Vector2(Math.max(0.01, radiusAt(shape, wl) - 0.05), wl)); prof.push(new THREE.Vector2(0.001, wl));
      const water = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.001, 0.06), ...prof], 64), new THREE.MeshPhysicalMaterial({ color: '#BFD9E6', transparent: true, opacity: 0.18, roughness: 0.02, clearcoat: 1, depthWrite: false }));
      water.renderOrder = 4;
      root.add(water);
    }
  } else if (design.display === 'wrap') {
    const prof = []; for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push(new THREE.Vector2(0.12 + t * t * 0.95 + t * 0.15, 0.5 + t * 2.7)); }
    const g = new THREE.LatheGeometry(prof, 64, -Math.PI * 0.15, Math.PI * 1.65);
    const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), a = Math.atan2(z, x), r = 1 + 0.06 * Math.sin(a * 9); p.setX(k, x * r); p.setZ(k, z * r); }
    g.computeVertexNormals();
    const paper = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: design.vaseColor, roughness: 0.75, sheen: 0.4, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide }));
    paper.rotation.y = Math.PI * 0.6; paper.castShadow = true; paper.receiveShadow = true; root.add(paper);
  }
  (design.ribbons || []).forEach((r, i) => root.add(ribbonGroup(r, G.neckY, G.neckR, i)));
  root.userData = { heads, byId, G };
  return root;
}
function updateStemMesh(root, st) {
  const e = root.userData.byId[st.id]; if (!e) return;
  const G = root.userData.G, n = Object.keys(root.userData.byId).length;
  const T = headTransform(st, e.f, e.meta, G, n, e.i);
  e.head.position.copy(T.pos); e.head.quaternion.copy(T.q); e.head.scale.setScalar(T.s);
  e.tube.geometry.dispose(); e.tube.geometry = new THREE.TubeGeometry(stemCurve(st, e.f, e.meta, G, n, e.i, T), 24, 0.017 * T.s, 6, false);
}
function buildSingle(f) {
  const { geo, meta } = headGeometry(f); const M = mats();
  const root = new THREE.Group();
  const head = new THREE.Mesh(geo, M.petal); head.castShadow = true; head.userData = { fid: f.id };
  const along = meta.closed;
  const dir = along ? new V3(0.15, 1, 0.35).normalize() : new V3(0, 0.45, 1).normalize();
  head.quaternion.setFromUnitVectors(Z, dir);
  root.add(head);
  const base = dir.clone().multiplyScalar(-meta.join);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([base, base.clone().add(new V3(0.02, -0.35, -0.1)), new V3(-0.03, -0.9, -0.15)]), 20, 0.018, 6, false), M.stem);
  tube.castShadow = true; root.add(tube);
  root.userData = { heads: root, byId: {} };
  return root;
}

// ---------------------------------------------------------------- scene / lights
function makeScene(renderer, { ground = true, pedestal = false } = {}) {
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  scene.environmentIntensity = 0.42;
  const key = new THREE.DirectionalLight('#FFE6C8', 3.1); key.position.set(3, 7, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -0.0006;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 10, bottom: -4, near: 0.5, far: 30 }); key.shadow.camera.updateProjectionMatrix();
  scene.add(key);
  const rim = new THREE.DirectionalLight('#A8D8F5', 1.4); rim.position.set(-5, 4, -4); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#E8C88A', 0.6); rim2.position.set(5, 2, -3); scene.add(rim2);
  scene.add(new THREE.HemisphereLight('#F6EEF2', '#C9D2DC', 0.45));
  if (ground) {
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.ShadowMaterial({ color: '#7C7090', opacity: 0.22 }));
    gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; scene.add(gnd); scene.userData.ground = gnd;
  }
  if (pedestal) {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.55, 0.28, 72), new THREE.MeshPhysicalMaterial({ color: '#F2ECEF', roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05 }));
    ped.position.y = -0.14; ped.receiveShadow = true; scene.add(ped);
    const rimg = new THREE.Mesh(new THREE.TorusGeometry(1.53, 0.012, 8, 96), mats().gold); rimg.rotation.x = Math.PI / 2; scene.add(rimg);
  }
  return scene;
}
function newRenderer(canvas, preserve = false) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve, powerPreference: 'high-performance' });
  r.setClearColor(0x000000, 0);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}
function fitCamera(camera, obj, aspect, pad = 1.12, look = null) {
  let top = obj; while (top.parent) top = top.parent; top.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj); const size = box.getSize(new V3()), center = box.getCenter(new V3());
  const fov = (camera.fov * Math.PI) / 180;
  const hDist = (size.y * pad) / 2 / Math.tan(fov / 2);
  const wDist = (size.x * pad) / 2 / Math.tan(fov / 2) / aspect;
  const dist = Math.max(hDist, wDist) + size.z / 2;
  const target = look || center;
  camera.position.set(target.x, target.y + dist * 0.07, target.z + dist);
  camera.lookAt(target);
  camera.near = 0.05; camera.far = dist * 6; camera.updateProjectionMatrix();
  return target;
}
function disposeTree(o) { o.traverse((m) => { if (m.isMesh) { if (!m.geometry.__cached && ![...geoCache.values()].some((v) => v.geo === m.geometry)) m.geometry.dispose(); if (m.material && !Object.values(MAT || {}).includes(m.material)) m.material.dispose(); } }); }

// ---------------------------------------------------------------- live stage
class Stage {
  constructor(el, opts = {}) {
    this.el = el; this.opts = opts;
    this.canvas = document.createElement('canvas'); this.canvas.className = 'stage3d' + (opts.static ? ' static' : ''); el.appendChild(this.canvas);
    this.renderer = newRenderer(this.canvas);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.dpr || 2));
    this.scene = makeScene(this.renderer, { pedestal: opts.pedestal, ground: opts.ground !== false });
    this.camera = new THREE.PerspectiveCamera(opts.fov || 30, 1, 0.05, 100);
    this.group = null; this.dirty = true; this.alive = true; this.visible = true;
    if (opts.orbit) {
      const c = this.controls = new OrbitControls(this.camera, this.canvas);
      c.enableDamping = true; c.dampingFactor = 0.08; c.enablePan = false; c.enableZoom = !!opts.zoom; c.rotateSpeed = 0.7;
      c.minPolarAngle = Math.PI * 0.22; c.maxPolarAngle = Math.PI * 0.56;
      if (opts.limitAzimuth) { c.minAzimuthAngle = -opts.limitAzimuth; c.maxAzimuthAngle = opts.limitAzimuth; }
      c.autoRotate = !!opts.autoRotate; c.autoRotateSpeed = opts.autoRotateSpeed || 0.9;
      c.addEventListener('change', () => { this.dirty = true; });
      c.addEventListener('start', () => { this.interacting = true; });
      c.addEventListener('end', () => { this.interacting = false; });
    }
    this.selRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.012, 8, 72), new THREE.MeshBasicMaterial({ color: '#E2C27A', transparent: true, opacity: 0.9 }));
    this.selRing.visible = false; this.scene.add(this.selRing);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el);
    this.io = new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; }); this.io.observe(el);
    this.resize();
    const loop = (t) => {
      if (!this.alive) return;
      requestAnimationFrame(loop);
      if (!this.visible || document.hidden) return;
      if (this.controls) this.controls.update();
      if (this.opts.float && this.group) { this.group.position.y = Math.sin(t / 1400) * 0.03; this.dirty = true; }
      if (this.opts.spin && this.group) { this.group.rotation.y += this.opts.spin; this.dirty = true; }
      if (this.anim && this.group) {
        const k = Math.min(1, (t - (this.anim.t0 || (this.anim.t0 = t))) / 1800), e = 1 - Math.pow(1 - k, 3);
        this.group.scale.setScalar(0.72 + 0.28 * e); this.group.rotation.y = this.anim.r0 + (1 - e) * -1.6;
        if (k >= 1) this.anim = null; this.dirty = true;
      }
      if (this.selRing.visible) { this.selRing.lookAt(this.camera.position); }
      if (this.dirty || (this.controls && (this.controls.autoRotate || this.interacting))) { this.renderer.render(this.scene, this.camera); this.dirty = false; }
    };
    requestAnimationFrame(loop);
  }
  resize() {
    const w = this.el.clientWidth || 300, h = this.el.clientHeight || 300;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.group && this.opts.refitOnResize !== false) this.fit();
    this.dirty = true;
  }
  fit() {
    if (!this.group) return;
    const sc = this.group.scale.x, ry = this.group.rotation.y, py = this.group.position.y;
    this.group.scale.setScalar(1); this.group.rotation.y = 0; this.group.position.y = this.opts.float ? 0 : py;
    const target = this.opts.fixedFrame ? this.fixedFrame() : null;
    const t = fitCamera(this.camera, target || this.group, this.camera.aspect, this.opts.pad || 1.1);
    this.group.scale.setScalar(sc); this.group.rotation.y = ry; this.group.position.y = py;
    if (this.controls) { this.controls.target.copy(t); this.controls.update(); }
  }
  fixedFrame() { // studio: a stable frame so dragging feels anchored
    const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(5.4, 6.6, 0.5)); b.position.set(0, 3.2, 0); g.add(b); g.updateMatrixWorld(true); return g;
  }
  setBouquet(state, { refit = true, selected = null } = {}) {
    if (this.group) { this.scene.remove(this.group); disposeTree(this.group); }
    this.group = buildBouquet(state); this.scene.add(this.group);
    if (refit || !this.fitted) { this.fit(); this.fitted = true; }
    this.setSelected(selected); this.dirty = true;
  }
  setFlower(f) {
    if (this.group) { this.scene.remove(this.group); disposeTree(this.group); }
    this.group = buildSingle(f); this.group.position.y = 1.0; this.scene.add(this.group); this.fit(); this.dirty = true;
  }
  setSelected(id) {
    const e = id && this.group && this.group.userData.byId[id];
    this.selRing.visible = !!e;
    if (e) { this.selRing.position.copy(e.head.position); this.selRing.scale.setScalar(e.head.scale.x * 0.95); }
    this.dirty = true;
  }
  replay() { if (!this.group) return; this.anim = { t0: 0, r0: this.group.rotation.y }; this.dirty = true; }
  updateStem(st) { if (!this.group) return; updateStemMesh(this.group, st); if (this.selRing.visible) this.setSelected(st.id); this.dirty = true; }
  ndc(cx, cy) { const r = this.canvas.getBoundingClientRect(); return new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); }
  pick(cx, cy) {
    if (!this.group) return null;
    const rc = new THREE.Raycaster(); rc.setFromCamera(this.ndc(cx, cy), this.camera);
    const hit = rc.intersectObjects(this.group.userData.heads.children, false)[0];
    return hit ? hit.object.userData : null;
  }
  canvasPoint(cx, cy, stemId) { // pointer → canvas units on the plane of that flower
    const e = this.group && this.group.userData.byId[stemId]; const z = e ? e.head.position.z : 0;
    const rc = new THREE.Raycaster(); rc.setFromCamera(this.ndc(cx, cy), this.camera);
    const p = new V3(); rc.ray.intersectPlane(new THREE.Plane(new V3(0, 0, 1), -z), p);
    return { x: p.x * 100 + 300, y: 660 - p.y * 100 };
  }
  screenOf(stemId) {
    const e = this.group && this.group.userData.byId[stemId]; if (!e) return null;
    const v = e.head.position.clone().project(this.camera), r = this.canvas.getBoundingClientRect();
    return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height };
  }
  dispose() {
    this.alive = false; this.ro.disconnect(); this.io.disconnect();
    if (this.controls) this.controls.dispose();
    if (this.group) disposeTree(this.group);
    this.renderer.dispose(); this.renderer.forceContextLoss && this.renderer.forceContextLoss(); this.canvas.remove();
  }
}

// ---------------------------------------------------------------- snapshots (one hidden renderer, queued)
let snapR = null, snapScene = null, snapCam = null;
const cache = new Map(), registry = new Map(), pending = new Map(); let queue = [], busy = false;
function snapEnv() {
  if (snapR) return;
  const c = document.createElement('canvas'); snapR = newRenderer(c, true); snapR.setPixelRatio(1);
  snapScene = makeScene(snapR); snapCam = new THREE.PerspectiveCamera(28, 1, 0.05, 100);
}
function renderSnap(key, w, h) {
  snapEnv();
  const [kind, id] = [key.slice(0, 1), key.slice(2)];
  let obj;
  if (kind === 'f') { obj = buildSingle(D.byId[id]); obj.position.y = 1; }
  else obj = buildBouquet(registry.get(id));
  if (snapScene.userData.ground) snapScene.userData.ground.visible = kind !== 'f';
  snapScene.add(obj);
  snapR.setSize(w, h, false); snapCam.aspect = w / h;
  if (kind === 'f') {
    const head = obj.children[0]; fitCamera(snapCam, head, w / h, 1.22);
    const b = new THREE.Box3().setFromObject(head), c = b.getCenter(new V3()), sz = b.getSize(new V3());
    snapCam.position.y -= sz.y * 0.12; snapCam.lookAt(c.x, c.y - sz.y * 0.16, c.z);
  } else fitCamera(snapCam, obj, w / h, 1.06);
  snapR.render(snapScene, snapCam);
  snapScene.remove(obj); disposeTree(obj);
  return new Promise((res) => snapR.domElement.toBlob((b) => res(URL.createObjectURL(b)), 'image/png'));
}
function pump() {
  if (busy || !queue.length) return; busy = true;
  const job = queue.shift();
  const go = () => renderSnap(job.key, job.w, job.h).then((url) => {
    cache.set(job.ck, url); (pending.get(job.ck) || []).forEach((img) => { img.src = url; img.classList.add('in'); }); pending.delete(job.ck);
    busy = false; setTimeout(pump, 0);
  }).catch((e) => { console.warn('snapshot failed', e); busy = false; setTimeout(pump, 0); });
  (window.requestIdleCallback || ((f) => setTimeout(f, 1)))(go, { timeout: 120 });
}
function hydrate(root = document) {
  root.querySelectorAll('img[data-snap]:not([data-hydrated])').forEach((img) => {
    img.dataset.hydrated = '1';
    const key = img.dataset.snap, w = +(img.dataset.w || 360), h = +(img.dataset.h || w), ck = key + '@' + w + 'x' + h;
    if (cache.has(ck)) { img.src = cache.get(ck); img.classList.add('in'); return; }
    if (!pending.has(ck)) { pending.set(ck, []); queue.push({ key, w, h, ck }); }
    pending.get(ck).push(img);
  });
  // flowers first (small), then bouquets
  queue.sort((a, b) => (a.key[0] === 'f' ? 0 : 1) - (b.key[0] === 'f' ? 0 : 1));
  pump();
}
function bouquetKey(state) {
  const s = { stems: state.stems.map((x) => [x.id, x.f, Math.round(x.x), Math.round(x.y), Math.round(x.rot || 0), x.scale, x.z, x.p]), design: state.design };
  const id = hash(JSON.stringify(s)).toString(36);
  if (!registry.has(id)) registry.set(id, { stems: state.stems.map((x) => ({ ...x })), design: JSON.parse(JSON.stringify(state.design)) });
  return 'b:' + id;
}
async function exportPNG(state, w = 1200, h = 1500) {
  const key = bouquetKey(state);
  const url = await renderSnap(key, w, h);
  return url;
}

window.FLORA = { Stage, hydrate, bouquetKey, flowerKey: (id) => 'f:' + id, exportPNG, ready: true };
window.dispatchEvent(new Event('flora-ready'));
