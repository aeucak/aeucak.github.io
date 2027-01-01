/*! © 2027 Ali Efe Uçak. Tüm hakları saklıdır. Kopyalanması ve yeniden yayınlanması izne bağlıdır. https://aliefeucak.com.tr */
/*
  Katı cisim geometrisi: kutu, silindir, prizma, torna... Kütüphane yok.
  Eksenler: x ileri, y sola, z yukarı. Birim yaklaşık 1 metre.
*/
const Geo = (() => {
  // ---------- 4x4 matris (sütun öncelikli) ----------
  const carp2 = (a, b) => {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  };
  const carp = (...m) => m.reduce(carp2);
  const tasi = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const olcek = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const donX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const donY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const donZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const nokta = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
  const yon = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
  const fark = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const boy = a => Math.hypot(a[0], a[1], a[2]);
  const birimle = a => { const l = boy(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const renk = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);

  // ---------- Katı cisim kurucular ----------
  function normal(n) {
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < n.length; i++) {
      const a = n[i], b = n[(i + 1) % n.length];
      x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]);
    }
    return birimle([x, y, z]);
  }
  // İçbükey çokgeni üçgenlere böl (kulak kesme). Saat yönünün tersine 2B noktalar.
  function ucgenle(p) {
    const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const s = p.map((_, i) => i), o = [];
    let guvenlik = 5000;
    while (s.length > 3 && guvenlik--) {
      for (let i = 0; i < s.length; i++) {
        const a = s[(i + s.length - 1) % s.length], b = s[i], c = s[(i + 1) % s.length];
        if (d(p[a], p[b], p[c]) <= 1e-12) continue;
        if (s.some(k => k !== a && k !== b && k !== c && d(p[a], p[b], p[k]) >= 0 && d(p[b], p[c], p[k]) >= 0 && d(p[c], p[a], p[k]) >= 0)) continue;
        o.push([a, b, c]); s.splice(i, 1); break;
      }
    }
    if (s.length === 3) o.push(s);
    return o;
  }

  class Sekil {
    constructor() { this.yuz = []; this.kenar = []; }
    // yuzler: [{n: noktalar, u: üçgenler (yoksa yelpaze), k: false ise kenarı çizilmez}]
    static yap(yuzler, r, acik = 0.9) {
      const s = new Sekil(), h = new Map();
      const ad = p => p.map(v => Math.round(v * 5000)).join();
      for (const f of yuzler) {
        const n = normal(f.n);
        const u = f.u || f.n.slice(2).map((_, i) => [0, i + 1, i + 2]);
        s.yuz.push({ u: u.map(t => t.map(i => f.n[i])), n, r: f.r || r });
        f.n.forEach((a, i) => {
          const b = f.n[(i + 1) % f.n.length], ka = ad(a), kb = ad(b);
          if (ka === kb) return;
          const k = ka < kb ? ka + '|' + kb : kb + '|' + ka;
          if (h.has(k)) h.get(k).n.push(n); else h.set(k, { a, b, n: [n] });
        });
      }
      for (const { a, b, n } of h.values()) {
        const ic = n.length > 1 ? n[0][0] * n[1][0] + n[0][1] * n[1][1] + n[0][2] * n[1][2] : -1;
        s.kenar.push({ a, b, n1: n[0], n2: n[1] || n[0], keskin: n.length < 2 || ic < acik });
      }
      return s;
    }
    ekle(d, m) {
      if (!m) { this.yuz.push(...d.yuz); this.kenar.push(...d.kenar); return this; }
      for (const f of d.yuz) this.yuz.push({ u: f.u.map(t => t.map(p => nokta(m, p))), n: birimle(yon(m, f.n)), r: f.r });
      for (const e of d.kenar) this.kenar.push({ a: nokta(m, e.a), b: nokta(m, e.b), n1: birimle(yon(m, e.n1)), n2: birimle(yon(m, e.n2)), keskin: e.keskin });
      return this;
    }
    kenarsiz() { this.kenar = []; return this; }
  }
  const topla = (...l) => l.reduce((s, [d, m]) => s.ekle(d, m), new Sekil());

  // 2B profili (x,y düzlemi, saat yönünün tersine) z boyunca h kadar uzat
  function prizma(p, h, r) {
    const u = ucgenle(p), n = p.length;
    const ust = p.map(q => [q[0], q[1], h]), alt = p.map(q => [q[0], q[1], 0]);
    const y = [{ n: ust, u }, { n: [...alt].reverse(), u: u.map(t => t.map(i => n - 1 - i).reverse()) }];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; y.push({ n: [alt[i], alt[j], ust[j], ust[i]] }); }
    return Sekil.yap(y, r);
  }
  const kutu = (x0, y0, z0, x1, y1, z1, r) => new Sekil().ekle(prizma([[0, 0], [x1 - x0, 0], [x1 - x0, y1 - y0], [0, y1 - y0]], z1 - z0, r), tasi(x0, y0, z0));
  const cember = (r, n = 28, a0 = 0, a1 = 2 * Math.PI) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [r * Math.cos(a), r * Math.sin(a)]; });
  const silindir = (r, h, c, n = 28) => prizma(cember(r, n), h, c);
  // Ekseni y olan silindir, y0'dan y1'e
  const silindirY = (r, y0, y1, c, n) => new Sekil().ekle(silindir(r, y1 - y0, c, n), carp(tasi(0, y1, 0), donX(Math.PI / 2)));
  const silindirX = (r, x0, x1, c, n) => new Sekil().ekle(silindir(r, x1 - x0, c, n), carp(tasi(x0, 0, 0), donY(Math.PI / 2)));
  // x,z düzlemindeki profili y boyunca y0'dan y1'e uzat (profil [x,z])
  const profil = (p, y0, y1, c) => new Sekil().ekle(prizma(p, y1 - y0, c), carp(tasi(0, y1, 0), donX(Math.PI / 2)));
  // Robot kolu: iki çemberin dış teğeti, x boyunca L, kalınlık y'de w
  function kol(L, r1, r2, w, c) {
    const a = Math.acos((r1 - r2) / L), p = [], n = 14;
    for (let i = 0; i <= n; i++) { const t = a + (2 * Math.PI - 2 * a) * i / n; p.push([r1 * Math.cos(t), r1 * Math.sin(t)]); }
    for (let i = 0; i <= n; i++) { const t = -a + 2 * a * i / n; p.push([L + r2 * Math.cos(t), r2 * Math.sin(t)]); }
    return profil(p, -w / 2, w / 2, c);
  }
  // Boru parçası: a0-a1 açıları arası (kesit görünüşü için), eksen x
  function boru(r1, r2, L, c, ic, a0 = 0, a1 = 2 * Math.PI, n = 36) {
    const tam = a1 - a0 > 6.28, y = [];
    const q = (r, i, x) => { const a = a0 + (a1 - a0) * i / n; return [x, r * Math.cos(a), r * Math.sin(a)]; };
    for (let i = 0; i < n; i++) {
      y.push({ n: [q(r2, i, 0), q(r2, i + 1, 0), q(r2, i + 1, L), q(r2, i, L)] });
      y.push({ n: [q(r1, i, 0), q(r1, i + 1, 0), q(r1, i + 1, L), q(r1, i, L)].reverse(), r: ic });
    }
    const uclar = x => { const o = [], b = []; for (let i = 0; i <= n; i++) { o.push(q(r2, i, x)); b.push(q(r1, i, x)); } return [o, b]; };
    for (const x of [0, L]) {
      const [o, b] = uclar(x);
      const p = [...o, ...[...b].reverse()], u = [];
      for (let i = 0; i < n; i++) { u.push([i, i + 1, 2 * n + 1 - i]); u.push([i + 1, 2 * n - i, 2 * n + 1 - i]); }
      y.push(x ? { n: p, u } : { n: [...p].reverse(), u: u.map(t => t.map(k => p.length - 1 - k)) });
    }
    if (!tam) for (const i of [0, n]) y.push({ n: [q(r1, i, 0), q(r2, i, 0), q(r2, i, L), q(r1, i, L)] });
    return Sekil.yap(y, c);
  }
  // Kesit halkalarından gövde. halka: her biri aynı sayıda [x,y,z]; ciz: kenarı çizilecek halka sıraları
  function gecis(halka, ciz, c) {
    const y = [], n = halka[0].length;
    for (let k = 0; k < halka.length - 1; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      y.push({ n: [halka[k][i], halka[k][j], halka[k + 1][j], halka[k + 1][i]] });
    }
    const s = Sekil.yap(y, c, -2);
    for (const k of ciz) for (let i = 0; i < n; i++) s.kenar.push({ a: halka[k][i], b: halka[k][(i + 1) % n], n1: birimle([0, halka[k][i][1], halka[k][i][2] - 0.6]), n2: birimle([0, halka[k][i][1], halka[k][i][2] - 0.6]), keskin: true });
    return s;
  }
  const cizgiler = l => { const s = new Sekil(); for (const [a, b] of l) s.kenar.push({ a, b, n1: [0, 0, 1], n2: [0, 0, 1], keskin: true }); return s; };

  // Eksen z çevresinde dönel cisim. p: [[yarıçap, z], ...]
  function torna(p, c, n = 32) {
    const y = [], q = (k, i) => { const a = 2 * Math.PI * i / n; return [p[k][0] * Math.cos(a), p[k][0] * Math.sin(a), p[k][1]]; };
    for (let k = 0; k < p.length - 1; k++) for (let i = 0; i < n; i++) {
      const f = [q(k, i), q(k, i + 1), q(k + 1, i + 1), q(k + 1, i)].filter((a, j, l) => boy(fark(a, l[(j + 1) % l.length])) > 1e-5);
      if (f.length > 2) y.push({ n: f });
    }
    return Sekil.yap(y, c, 0.8);
  }
  // a'dan b'ye ince çubuk
  function cubuk(a, b, r, c, n = 6) {
    const z = birimle(fark(b, a)), u = Math.abs(z[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const x = birimle([u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return new Sekil().ekle(silindir(r, boy(fark(b, a)), c, n), [...x, 0, ...y, 0, ...z, 0, ...a, 1]);
  }
  const R = {
    beyaz: renk('#E9EDF3'), acik: renk('#C3CAD6'), celik: renk('#8B95A7'), ikincil: renk('#4B5568'), koyu: renk('#252C3B'), cam: renk('#101828'),
    sari: renk('#F2B705'), yesil: renk('#22C55E'), kirmizi: renk('#EF4444'), mavi: renk('#3B82F6'), hucre: renk('#17295C'), kahve: renk('#4A2C17')
  };
  return { carp, tasi, olcek, donX, donY, donZ, nokta, yon, fark, boy, birimle, renk, Sekil, topla, prizma, kutu, cember, silindir, silindirX, silindirY, profil, kol, boru, gecis, cizgiler, torna, cubuk, R };
})();
