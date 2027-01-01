/*! © 2027 Ali Efe Uçak. Tüm hakları saklıdır. Kopyalanması ve yeniden yayınlanması izne bağlıdır. https://aliefeucak.com.tr */
/*
  Makine modelleri: robot, araç gövdesi, pres, motor, bant ve uzay istasyonu parçaları.
  Hepsi geometri.js ile kurulur, hiçbiri gerçek bir markanın modeli değildir.
*/
const Model = (() => {
  const { carp, tasi, olcek, donX, donY, donZ, topla, kutu, silindir, silindirX, silindirY, profil, prizma, kol, boru, gecis, cizgiler, torna, cubuk, R } = Geo;
  const D = Math.PI / 180;
  const sinirla = x => Math.min(1, Math.max(0, x));
  const rampa = (p, a, b) => sinirla((p - a) / (b - a));
  const yumusak = (p, a, b) => { const t = rampa(p, a, b); return t * t * (3 - 2 * t); };
  const git = (a, b, t) => a + (b - a) * t;
  const git3 = (a, b, t) => a.map((v, i) => git(v, b[i], t));
  const S = {};

  // --- 6 eksenli robot ---
  const RB = { a1: 0.28, h: 0.98, L1: 1.12, L2: 1.2, G: 0.52 };
  S.rTaban = topla([kutu(-0.36, -0.36, 0, 0.36, 0.36, 0.1, R.celik)], [silindir(0.3, 0.34, R.sari), tasi(0, 0, 0.1)]);
  S.rGovde = topla(
    [silindir(0.31, 0.16, R.sari), tasi(0, 0, 0.46)],
    [profil([[-0.3, 0.62], [0.42, 0.62], [0.5, 0.95], [0.34, 1.14], [0.12, 1.1], [-0.3, 0.86]], -0.13, 0.13, R.sari)],
    [silindirY(0.17, 0.13, 0.36, R.celik, 20), tasi(RB.a1, 0, RB.h)],
    [silindirY(0.19, -0.2, -0.13, R.sari, 24), tasi(RB.a1, 0, RB.h)]);
  S.rKol1 = topla([kol(RB.L1, 0.19, 0.14, 0.2, R.sari), tasi(0, -0.24, 0)], [silindirY(0.15, -0.16, 0.16, R.sari, 24), tasi(RB.L1, 0, 0)]);
  S.rKol2 = topla(
    [kutu(-0.34, -0.12, -0.12, 0.08, 0.12, 0.15, R.sari)],
    [silindirX(0.07, -0.5, -0.34, R.celik, 16), tasi(0, 0.05, 0.03)],
    [kol(RB.L2, 0.14, 0.085, 0.19, R.sari)],
    [silindirY(0.09, -0.14, 0.14, R.celik, 18), tasi(RB.L2, 0, 0)]);
  // Punta kaynak tabancası
  S.rTabanca = topla(
    [silindirX(0.075, 0.02, 0.1, R.celik, 16)],
    [kutu(0.1, -0.09, -0.13, 0.27, 0.09, 0.09, R.beyaz)],
    [silindirX(0.025, 0.27, RB.G, R.celik, 10), tasi(0, 0, 0.0)],
    [profil([[0.14, -0.13], [0.14, -0.36], [0.6, -0.36], [0.6, -0.1], [0.55, -0.1], [0.55, -0.31], [0.2, -0.31], [0.2, -0.13]], -0.03, 0.03, R.beyaz)]);

  // hedef: tabanca ucunun gideceği dünya noktası. aci: tabancanın yataydan aşağı eğimi. Eklem açıları ters kinematikle bulunur.
  function robot(l, x, y, z, bak, hedef, aci, o = {}) {
    const dx = hedef[0] - x, dy = hedef[1] - y, taban = carp(tasi(x, y, z), donZ(bak));
    const lx = dx * Math.cos(bak) + dy * Math.sin(bak), ly = -dx * Math.sin(bak) + dy * Math.cos(bak);
    const sapma = Math.atan2(ly, lx), r = Math.hypot(lx, ly);
    const wr = r - RB.G * Math.cos(aci) - RB.a1, wz = hedef[2] - z + RB.G * Math.sin(aci) - RB.h;
    const d = Math.min(Math.hypot(wr, wz), RB.L1 + RB.L2 - 0.001);
    const alfa = Math.atan2(wz, wr) + Math.acos(sinirla((RB.L1 ** 2 + d * d - RB.L2 ** 2) / (2 * RB.L1 * d)));
    const beta = Math.atan2(wz - RB.L1 * Math.sin(alfa), wr - RB.L1 * Math.cos(alfa));
    const g = carp(taban, donZ(sapma)), k1 = carp(g, tasi(RB.a1, 0, RB.h), donY(-alfa));
    const dirsek = carp(g, tasi(RB.a1 + RB.L1 * Math.cos(alfa), 0, RB.h + RB.L1 * Math.sin(alfa)), donY(-beta));
    const bilek = carp(dirsek, tasi(RB.L2, 0, 0), donY(beta + aci));
    l.push({ s: S.rTaban, m: taban, ...o }, { s: S.rGovde, m: g, ...o }, { s: S.rKol1, m: k1, ...o }, { s: S.rKol2, m: dirsek, ...o }, { s: S.rTabanca, m: bilek, ...o });
  }

  // --- Gövde: hiçbir gerçek modele benzemeyen genel form ---
  const kavis = (cx, cz, r, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - Math.PI * i / n; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
  const altProfil = ust => [[-2.1, 0.06], ...kavis(-1.3, 0.05, 0.4), ...kavis(1.3, 0.05, 0.4), [2.1, 0.08], ...ust];
  const yan = (s, u, v) => { const g = 0.86 - 0.18 * v + 0.006, on = 1.12 - 0.7 * v, arka = -1.4 + 0.45 * v; return [git(arka, on, u), s * g, 0.62 + 0.58 * v]; };
  const cam = (s, u0, u1, k0 = 0, k1 = 0) => { const n = [yan(s, u0, 0.12), yan(s, u1, 0.12), yan(s, u1 - k1, 0.86), yan(s, u0 + k0, 0.86)]; return Geo.Sekil.yap([{ n: s < 0 ? n : n.reverse() }], R.cam); };
  const onCam = (x0, x1, ters) => { const e = ters ? -0.008 : 0.008, n = [[git(x0, x1, 0.12) + e, -0.72, 0.62 + 0.58 * 0.12 + 0.006], [git(x0, x1, 0.12) + e, 0.72, 0.62 + 0.58 * 0.12 + 0.006], [git(x0, x1, 0.86) + e, 0.6, 0.62 + 0.58 * 0.86 + 0.006], [git(x0, x1, 0.86) + e, -0.6, 0.62 + 0.58 * 0.86 + 0.006]]; return Geo.Sekil.yap([{ n: ters ? n.reverse() : n }], R.cam); };
  const kabin = (() => {
    const a = [[-1.4, -0.86, 0.62], [1.12, -0.86, 0.62], [1.12, 0.86, 0.62], [-1.4, 0.86, 0.62]], u = [[-0.95, -0.68, 1.2], [0.42, -0.68, 1.2], [0.42, 0.68, 1.2], [-0.95, 0.68, 1.2]];
    const y = [{ n: u }]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; y.push({ n: [a[i], a[j], u[j], u[i]] }); }
    return Geo.Sekil.yap(y, R.beyaz);
  })();
  const kizak = topla([kutu(-1.95, -0.5, -0.16, 1.95, -0.38, -0.06, R.celik)], [kutu(-1.95, 0.38, -0.16, 1.95, 0.5, -0.06, R.celik)], [kutu(-1.5, -0.5, -0.06, -1.38, 0.5, 0.06, R.celik)], [kutu(0.8, -0.5, -0.06, 0.92, 0.5, 0.06, R.celik)]);
  S.kabuk = topla(
    [profil(altProfil([[2.14, 0.44], [1.95, 0.5], [1.12, 0.62], [-1.4, 0.62], [-2.05, 0.56]]), -0.9, 0.9, R.beyaz)], [kabin],
    [cam(-1, 0.06, 0.47)], [cam(-1, 0.52, 0.95, 0, 0.12)], [cam(1, 0.06, 0.47)], [cam(1, 0.52, 0.95, 0, 0.12)], [onCam(1.12, 0.42, false)], [onCam(-1.4, -0.95, true)],
    [cizgiler([-0.905, 0.905].flatMap(y => [[[-0.1, y, 0.06], [-0.1, y, 0.62]], [[0.78, y, 0.06], [1.02, y, 0.6]], [[-0.82, y, 0.24], [0.84, y, 0.24]], [[1.72, y, 0.34], [2.1, y, 0.34]], [[-2.05, y, 0.36], [-1.72, y, 0.36]]]))]);
  S.govde = topla([S.kabuk], [kizak]);
  S.altGovde = topla(
    [profil(altProfil([[2.1, 0.28], [1.75, 0.34], [-1.75, 0.34], [-2.1, 0.3]]).filter(q => q[1] < 0.5), -0.88, -0.76, R.beyaz)],
    [profil(altProfil([[2.1, 0.28], [1.75, 0.34], [-1.75, 0.34], [-2.1, 0.3]]).filter(q => q[1] < 0.5), 0.76, 0.88, R.beyaz)],
    [kutu(-0.86, -0.76, 0.08, 0.86, 0.76, 0.13, R.acik)], [kutu(-0.86, -0.14, 0.13, 0.86, 0.14, 0.28, R.beyaz)],
    [kutu(-0.45, -0.76, 0.13, -0.3, 0.76, 0.24, R.beyaz)], [kutu(0.3, -0.76, 0.13, 0.45, 0.76, 0.24, R.beyaz)],
    [kutu(0.86, -0.5, 0.12, 2.05, -0.36, 0.26, R.beyaz)], [kutu(0.86, 0.36, 0.12, 2.05, 0.5, 0.26, R.beyaz)], [kutu(1.95, -0.76, 0.1, 2.08, 0.76, 0.3, R.beyaz)],
    [kutu(-2.05, -0.76, 0.14, -0.86, 0.76, 0.22, R.acik)], [kizak]);
  S.punta = silindirY(0.05, -0.015, 0.015, R.yesil, 12).kenarsiz();

  // --- Transfer hattı ---
  const RAY = 0.5;
  function hatYap(x0, x1, adim) {
    const s = topla([kutu(x0, -0.52, RAY - 0.14, x1, -0.36, RAY, R.celik)], [kutu(x0, 0.36, RAY - 0.14, x1, 0.52, RAY, R.celik)]);
    for (let x = x0 + adim / 2; x < x1; x += adim) {
      s.ekle(kutu(x - 0.06, -0.52, 0, x + 0.06, -0.38, RAY - 0.14, R.acik)); s.ekle(kutu(x - 0.06, 0.38, 0, x + 0.06, 0.52, RAY - 0.14, R.acik));
      s.ekle(kutu(x - 0.05, -0.38, 0.08, x + 0.05, 0.38, 0.16, R.acik));
    }
    return s;
  }
  S.hat = hatYap(-39, 39, 1.625);
  // İstasyon portalı
  S.portal = topla([kutu(-0.1, 3.3, 0, 0.1, 3.5, 3.4, R.acik)], [kutu(-0.11, -0.9, 3.4, 0.11, 3.6, 3.6, R.acik)], [kutu(-0.03, -0.7, 3.1, 0.03, 0.7, 3.4, R.celik)]);
  S.pano = topla([kutu(-0.5, -0.3, 0.1, 0.5, 0.3, 2.0, R.beyaz)], [kutu(-0.5, -0.27, 0, 0.5, 0.27, 0.1, R.celik)], [kutu(-0.3, -0.32, 1.2, 0.12, -0.3, 1.55, R.acik)],
    [cizgiler([[[0, -0.302, 0.1], [0, -0.302, 1.2]], [[0, -0.302, 1.55], [0, -0.302, 2.0]], [[0.3, -0.302, 1.0], [0.3, -0.302, 1.16]]])]);

  // --- Robot hücresi ---
  const ADIM = 6.5;
  // Kaynak hareketi: yak 0-1 parçaya yaklaşma, sup 0-1 dikiş boyunca
  function hucre(l, x, yak, sup, o = {}) {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const ev = [x + sx * 1.75, sy * 1.28, 2.42], is = [x + sx * (1.86 - 0.86 * sup), sy * 0.93, RAY + 0.16 + 0.5];
      const h = git3(ev, is, yak); h[2] += Math.sin(Math.PI * yak) * 0.12;
      robot(l, x + sx * 1.7, sy * 2.45, 0.12, sy < 0 ? Math.PI / 2 : -Math.PI / 2, h, git(70 * D, 14 * D, yak), o);
    }
  }

  // --- Pres, sunucu, MES ekranı ---
  S.presGovde = topla(
    [kutu(-1.15, -0.85, 0, 1.15, 0.85, 0.75, R.beyaz)], [kutu(-0.75, -0.55, 0.75, 0.75, 0.55, 0.98, R.celik)],
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [kutu(a * 1.0 - 0.13, b * 0.7 - 0.13, 0.75, a * 1.0 + 0.13, b * 0.7 + 0.13, 2.7, R.acik)]),
    [kutu(-1.25, -0.95, 2.7, 1.25, 0.95, 3.45, R.beyaz)], [kutu(-0.5, -0.6, 3.45, 0.5, 0.6, 3.62, R.celik)],
    [cizgiler([[[-1.25, -0.955, 2.95], [1.25, -0.955, 2.95]]])]);
  S.presKoc = topla([kutu(-0.86, -0.86, 1.95, 0.86, 0.86, 2.3, R.celik)], [kutu(-0.7, -0.5, 1.72, 0.7, 0.5, 1.95, R.acik)], [silindir(0.14, 0.9, R.celik, 18), tasi(-0.45, 0, 2.3)], [silindir(0.14, 0.9, R.celik, 18), tasi(0.45, 0, 2.3)]);
  S.sunucu = topla([kutu(-0.5, -0.45, 0.06, 0.5, 0.45, 2.2, R.beyaz)], [kutu(-0.46, -0.4, 0, 0.46, 0.4, 0.06, R.celik)],
    ...Array.from({ length: 7 }, (_, i) => [kutu(-0.42, -0.47, 0.2 + i * 0.28, 0.42, -0.45, 0.4 + i * 0.28, R.acik)]));
  S.mes = topla([kutu(-1.35, -0.06, 0.95, 1.35, 0.06, 2.5, R.beyaz)], [kutu(-0.12, -0.02, 0.5, 0.12, 0.1, 0.95, R.celik)], [kutu(-1.0, -0.6, 0.42, 1.0, 0.3, 0.5, R.beyaz)], [kutu(-0.9, -0.5, 0, -0.8, 0.2, 0.42, R.celik)], [kutu(0.8, -0.5, 0, 0.9, 0.2, 0.42, R.celik)],
    [cizgiler([[[-1.25, -0.065, 1.05], [1.25, -0.065, 1.05]], [[1.25, -0.065, 1.05], [1.25, -0.065, 2.4]], [[1.25, -0.065, 2.4], [-1.25, -0.065, 2.4]], [[-1.25, -0.065, 2.4], [-1.25, -0.065, 1.05]]])]);
  S.cubukBir = kutu(0, 0, 0, 1, 0.02, 1, R.yesil);
  S.paket = kutu(-0.15, -0.15, -0.15, 0.15, 0.15, 0.15, R.yesil);

  // --- Kameralı kontrol bandı ---
  const omega = [[-0.62, 0], [-0.32, 0], [-0.24, 0.32], [0.24, 0.32], [0.32, 0], [0.62, 0], [0.62, 0.07], [0.38, 0.07], [0.29, 0.39], [-0.29, 0.39], [-0.38, 0.07], [-0.62, 0.07]];
  S.sac = topla([profil(omega, -0.45, 0.45, R.beyaz)], [silindir(0.09, 0.006, R.ikincil, 18), tasi(0, -0.22, 0.39)], [silindir(0.05, 0.006, R.ikincil, 14), tasi(-0.5, 0, 0.07)], [silindir(0.05, 0.006, R.ikincil, 14), tasi(0.5, 0, 0.07)]);
  S.sacDelik = topla([silindir(0.09, 0.006, R.ikincil, 18), tasi(0, 0.22, 0.39)]);
  S.bant = topla([kutu(-8, -0.7, 0.72, 8, 0.7, 0.9, R.acik)], ...[-7.4, -4.4, -1.6, 1.6, 4.4, 7.4].flatMap(x => [[kutu(x - 0.07, -0.66, 0, x + 0.07, -0.54, 0.72, R.celik)], [kutu(x - 0.07, 0.54, 0, x + 0.07, 0.66, 0.72, R.celik)]]), [cizgiler([[[-8, -0.705, 0.81], [8, -0.705, 0.81]]])]);
  S.kameraDirek = topla([kutu(-0.08, 1.0, 0, 0.08, 1.16, 3.1, R.acik)], [kutu(-0.09, -0.3, 3.1, 0.09, 1.2, 3.26, R.acik)], [kutu(-0.2, -0.24, 2.62, 0.2, 0.24, 3.1, R.beyaz)], [silindir(0.13, 0.2, R.ikincil, 20), tasi(0, 0, 2.42)]);
  S.kasa = topla([kutu(-0.85, -0.65, 0, 0.85, -0.6, 0.6, R.acik)], [kutu(-0.85, 0.6, 0, 0.85, 0.65, 0.6, R.acik)], [kutu(-0.85, -0.6, 0, -0.8, 0.6, 0.6, R.acik)], [kutu(0.8, -0.6, 0, 0.85, 0.6, 0.6, R.acik)], [kutu(-0.8, -0.6, 0, 0.8, 0.6, 0.05, R.acik)]);
  S.itici = topla([kutu(-0.4, 0, -0.12, 0.4, 0.08, 0.3, R.celik)], [silindirY(0.05, 0.08, 1.4, R.acik, 12)]);
  S.iticiGovde = kutu(-0.2, 1.0, 0.9, 0.2, 1.9, 1.3, R.beyaz);


  // --- DC motor ve yarış aracı ---
  const dilim = (r0, r1, a0, a1, n = 8) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([r1 * Math.cos(a), r1 * Math.sin(a)]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; p.push([r0 * Math.cos(a), r0 * Math.sin(a)]); } return p; };
  const xe = donY(Math.PI / 2); // z ekseni -> x ekseni
  S.mGovde = topla([boru(0.5, 0.58, 1.1, R.celik, R.acik, 1.06 * Math.PI, 2.5 * Math.PI), tasi(-0.55, 0, 0)], [kutu(-0.35, -0.42, -0.72, 0.35, 0.42, -0.6, R.celik)], [kutu(-0.3, -0.34, -0.6, 0.3, 0.34, -0.5, R.celik)]);
  S.mMiknatis = topla([prizma(dilim(0.42, 0.5, 0.3 * Math.PI, 0.7 * Math.PI, 12), 0.9, R.ikincil), carp(tasi(-0.45, 0, 0), xe, donZ(Math.PI / 2))], [prizma(dilim(0.42, 0.5, 1.3 * Math.PI, 1.7 * Math.PI, 12), 0.9, R.ikincil), carp(tasi(-0.45, 0, 0), xe, donZ(Math.PI / 2))]);
  S.mRotor = topla([silindirX(0.055, -1.0, 1.15, R.celik, 18)], [silindirX(0.17, -0.38, 0.38, R.acik, 24)],
    ...[0, 1, 2].flatMap(i => { const a = i * 2 * Math.PI / 3; return [[prizma(dilim(0.3, 0.385, a - 0.62, a + 0.62, 10), 0.76, R.beyaz), carp(tasi(-0.38, 0, 0), xe)], [kutu(0.15, -0.08, 0, 0.31, 0.08, 0.76, R.sari), carp(tasi(-0.38, 0, 0), xe, donZ(a))]]; }),
    [silindirX(0.11, -0.62, -0.44, R.sari, 20)]);
  S.mKapak = topla([silindirX(0.58, 0, 0.09, R.beyaz, 36)], [silindirX(0.18, 0.09, 0.2, R.celik, 24)], ...[0, 1, 2, 3].map(i => [silindirX(0.045, 0.09, 0.13, R.ikincil, 10), carp(donX(Math.PI / 4 + i * Math.PI / 2), tasi(0, 0.46, 0))]));
  S.mKasnak = topla([silindirX(0.24, 0, 0.1, R.yesil, 28)], [kutu(0.1, -0.03, 0.05, 0.115, 0.03, 0.24, R.beyaz)]);

  // Verimlilik yarışı aracı: damla formlu ince kabuk
  const evHalka = (() => {
    const X = [-2.35, -2.1, -1.7, -1.2, -0.7, -0.2, 0.3, 0.8, 1.25, 1.6, 1.85, 1.98], n = 24;
    return X.map(x => {
      const t = (x + 2.35) / 4.33, en = 0.66 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.55) + 0.03, ust = 0.36 + 0.84 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.86)), 0.9), alt = 0.24 + 0.1 * Math.pow(Math.abs(2 * t - 1), 3);
      return Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n, c = Math.cos(a), s = Math.sin(a), g = v => Math.sign(v) * Math.pow(Math.abs(v), 0.72); return [x, en * g(c), (ust + alt) / 2 + (ust - alt) / 2 * g(s)]; });
    });
  })();
  S.ev = gecis(evHalka, [0, 2, 4, 6, 8, 10, 11], R.beyaz);
  S.teker = topla([silindirY(0.31, -0.06, 0.06, R.acik, 32)], [silindirY(0.2, -0.065, 0.065, R.beyaz, 28)], [silindirY(0.05, -0.09, 0.09, R.celik, 14)], ...[0, 1, 2, 3, 4].map(i => [kutu(-0.02, -0.068, 0.05, 0.02, 0.068, 0.2, R.celik), donY(i * 2 * Math.PI / 5)]));
  S.batarya = topla([kutu(-0.55, -0.34, 0.3, 0.5, 0.34, 0.52, R.beyaz)], [cizgiler([-0.29, -0.03, 0.24].map(x => [[x, -0.345, 0.3], [x, -0.345, 0.52]]).concat([-0.29, -0.03, 0.24].map(x => [[x, -0.34, 0.525], [x, 0.34, 0.525]])))]);
  S.kucukKutu = topla([kutu(-0.2, -0.16, 0, 0.2, 0.16, 0.2, R.beyaz)], [cizgiler([[[-0.12, -0.165, 0.06], [0.12, -0.165, 0.06]], [[-0.12, -0.165, 0.12], [0.12, -0.165, 0.12]]])]);


  // --- Uzay aracı: gövde + tekerlek + far ---
  const jant = topla([silindirY(0.36, -0.1, 0.1, R.koyu, 30)], [silindirY(0.22, -0.11, 0.11, R.acik, 24)], [silindirY(0.06, -0.13, 0.13, R.ikincil, 12)]);
  S.arac = topla([S.kabuk], ...[-1.3, 1.3].flatMap(x => [-0.78, 0.78].map(y => [jant, tasi(x, y, 0.05)])),
    [kutu(-2.0, -0.7, -0.08, 2.0, 0.7, 0.08, R.koyu)]);
  S.far = topla(...[-0.62, 0.62].map(y => [kutu(2.06, y - 0.2, 0.26, 2.145, y + 0.2, 0.4, R.beyaz)]));
  S.stop = topla(...[-0.62, 0.62].map(y => [kutu(-2.12, y - 0.2, 0.36, -2.04, y + 0.2, 0.48, R.kirmizi)]));

  // --- İstasyon parçaları ---
  // Güneş paneli kanadı: +x yönünde uzar, yüzü +z'ye bakar
  S.kanat = (() => {
    const s = topla([kutu(0, -0.05, -0.05, 6.4, 0.05, 0.05, R.celik)], [kutu(0.5, -1.05, -0.03, 6.4, 1.05, 0.0, R.ikincil)]);
    for (let i = 0; i < 9; i++) for (const y of [-1.0, 0.04]) s.ekle(kutu(0.55 + i * 0.65, y, 0, 0.55 + i * 0.65 + 0.6, y + 0.96, 0.015, R.hucre));
    return s;
  })();
  // Kafes kiriş, x boyunca L
  function kafes(L, w = 0.5, adim = 1) {
    const s = new Geo.Sekil(), h = w / 2, k = [[-h, -h], [h, -h], [h, h], [-h, h]];
    for (const [y, z] of k) s.ekle(cubuk([0, y, z], [L, y, z], 0.035, R.acik));
    for (let x = 0; x < L - 1e-6; x += adim) for (let i = 0; i < 4; i++) {
      const a = k[i], b = k[(i + 1) % 4];
      s.ekle(cubuk([x, ...a], [Math.min(L, x + adim), ...b], 0.02, R.celik)); s.ekle(cubuk([x, ...a], [x, ...b], 0.02, R.celik));
    }
    return s;
  }
  S.kafes6 = kafes(6); S.kafes10 = kafes(10, 0.6, 1.25);
  // Basınçlı modül: ekseni x, ortası sıfırda
  S.modul = topla([torna([[0, -2.1], [0.45, -2.1], [0.45, -1.9], [0.95, -1.5], [0.95, 1.5], [0.45, 1.9], [0.45, 2.1], [0, 2.1]], R.beyaz, 36), donY(Math.PI / 2)],
    ...[-1.2, 0, 1.2].map(x => [silindirX(0.985, x - 0.05, x + 0.05, R.celik, 36)]),
    ...[-0.75, -0.35, 0.45, 0.85].map(x => [kutu(x - 0.12, -0.99, 0.02, x + 0.12, -0.9, 0.26, R.cam)]));
  // Çanak anten: +z'ye bakar
  S.canak = topla([torna([[0, 0], [0.5, 0.08], [0.95, 0.3], [1.25, 0.62], [1.29, 0.62], [0.98, 0.25], [0.5, 0.02], [0, -0.06]].reverse(), R.beyaz, 36)],
    ...[0, 1, 2].map(i => { const a = i * 2 * Math.PI / 3; return [cubuk([1.1 * Math.cos(a), 1.1 * Math.sin(a), 0.47], [0, 0, 1.15], 0.02, R.celik)]; }), [silindir(0.09, 0.14, R.ikincil, 14), tasi(0, 0, 1.08)], [silindir(0.12, 0.5, R.celik, 14), tasi(0, 0, -0.54)]);
  // Güverte: üstü z = 0
  function guverte(x0, x1, y0, y1) {
    const s = topla([kutu(x0, y0, -0.28, x1, y1, 0, R.celik)], [kutu(x0 + 0.4, y0 + 0.4, -0.75, x1 - 0.4, y1 - 0.4, -0.28, R.ikincil)]), l = [];
    for (let x = x0 + 1.6; x < x1 - 0.2; x += 1.6) l.push([[x, y0, 0.004], [x, y1, 0.004]]);
    for (let y = y0 + 1.6; y < y1 - 0.2; y += 1.6) l.push([[x0, y, 0.004], [x1, y, 0.004]]);
    return s.ekle(cizgiler(l));
  }
  S.gHucre = guverte(-4.8, 4.8, -3.6, 3.6); S.gPano = guverte(-2.4, 2.4, -1, 1);
  S.gPres = guverte(-2.4, 3.2, -1.8, 1.8); S.gMes = guverte(-2, 2, -1.4, 1.4); S.gBant = guverte(-6.8, 6.8, -1.6, 2.4);
  S.kisaHat = hatYap(-4.8, 4.8, 1.6);
  S.projektor = topla([torna([[0, -0.5], [0.7, -0.5], [0.9, -0.2], [0.9, 0], [0.55, 0.12], [0, 0.12]], R.beyaz, 32)], [torna([[0, 0.12], [0.5, 0.12], [0.5, 0.15], [0, 0.15]], R.mavi, 32)]);
  // HMI ekranı: panonun önüne oturur
  S.hmi = topla([kutu(-0.27, -0.335, 1.23, 0.09, -0.32, 1.52, R.mavi)]);
  S.hmiSatir = topla(...[0, 1, 2].map(i => [kutu(-0.24, -0.342, 1.27 + i * 0.08, -0.24 + [0.28, 0.2, 0.12][i], -0.335, 1.31 + i * 0.08, R.beyaz)]));

  // Uyarı lambası direği ve emniyet kapısı. Kapı kanadı x = 0'daki menteşeden açılır
  S.lambaDirek = topla([silindir(0.03, 0.3, R.celik, 10), tasi(0.34, 0, 2.0)]); S.lambaBas = topla([silindir(0.075, 0.24, R.yesil, 16), tasi(0.34, 0, 2.3)]);
  S.kapiCerceve = topla([kutu(-0.1, -0.05, 0, 0, 0.05, 2.15, R.sari)], [kutu(1.4, -0.05, 0, 1.5, 0.05, 2.15, R.sari)], [kutu(-0.1, -0.05, 2.05, 1.5, 0.05, 2.15, R.sari)], [kutu(1.36, -0.12, 1.05, 1.52, -0.05, 1.3, R.ikincil)]);
  S.kapiKanat = topla([kutu(0.02, -0.03, 0.1, 0.09, 0.03, 2.0, R.acik)], [kutu(1.31, -0.03, 0.1, 1.38, 0.03, 2.0, R.acik)], [kutu(0.09, -0.03, 0.1, 1.31, 0.03, 0.17, R.acik)], [kutu(0.09, -0.03, 1.93, 1.31, 0.03, 2.0, R.acik)], [kutu(0.09, -0.03, 1.0, 1.31, 0.03, 1.07, R.acik)],
    ...Array.from({ length: 6 }, (_, i) => [kutu(0.25 + i * 0.18, -0.012, 0.17, 0.274 + i * 0.18, 0.012, 1.93, R.celik)]));

  // --- Vardiya molası: bardak, anahtar, dambıl ---
  S.bardak = topla([torna([[0, 0], [0.26, 0], [0.32, 0.72], [0.28, 0.72], [0.24, 0.1], [0, 0.1]], R.beyaz, 32)], [silindir(0.272, 0.02, R.kahve, 32), tasi(0, 0, 0.6)],
    ...Array.from({ length: 7 }, (_, i) => { const f = j => { const a = -0.42 * Math.PI + 0.84 * Math.PI * j / 7; return [0.27 + 0.24 * Math.cos(a), 0, 0.37 + 0.23 * Math.sin(a)]; }; return [cubuk(f(i), f(i + 1), 0.035, R.beyaz, 8)]; }));
  S.anahtar = (() => {
    const p = [[-0.75, -0.08], [0.55, -0.1], [0.72, -0.24], [0.98, -0.2], [0.8, -0.07], [0.8, 0.07], [0.98, 0.2], [0.72, 0.24], [0.55, 0.1], [-0.75, 0.08], [-0.9, 0.17], [-1.06, 0.1], [-1.1, 0], [-1.06, -0.1], [-0.9, -0.17]];
    return new Geo.Sekil().ekle(prizma(p, 0.1, R.acik), tasi(0, 0, -0.05));
  })();
  S.dambil = topla([silindirX(0.05, -0.62, 0.62, R.acik, 16)], ...[-1, 1].flatMap(k => [[0.42, 0.34], [0.56, 0.28]].map(([x, r]) => [silindirX(r, k * x - 0.06, k * x + 0.06, R.ikincil, 32)])));

  return { S, D, RAY, ADIM, sinirla, rampa, yumusak, git, git3, robot, hucre };
})();
