/*! © 2027 Ali Efe Uçak. Tüm hakları saklıdır. Kopyalanması ve yeniden yayınlanması izne bağlıdır. https://aliefeucak.com.tr */
/*
  Uzay sahnesi: istasyonların yeri, her adımın kamerası ve aradaki uçuş.

  Her durak bir istasyondur, her adım o istasyona başka bir bakıştır.
  kam: { s, e, u, en, boy, h }
    s, e   bakış yönü (derece). s 0 iken +y'ye, 90 iken +x'e bakılır. e kameranın yüksekliği
    u      hedefe uzaklık
    en,boy ekrana sığacak alan (metre). Ekran boyu ne olursa olsun bu alan görünür
    h      istasyon merkezine göre hedef nokta
*/
const Uzay = (() => {
  const { carp, tasi, olcek, donX, donY, donZ, nokta, birimle, R } = Geo;
  const { S, D, RAY, ADIM, sinirla, rampa, yumusak, git, git3, robot, hucre } = Model;
  const { hat } = Motor;

  // ---------- Dünya ve yerleşim ----------
  const DUNYA = { merkez: [0, -40, -356], r: 319 };
  const yer = (x, y) => [x, y, Math.sqrt(356 * 356 - x * x - (y + 40) ** 2) - 356];
  const ekle = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const O = {
    baslangic: yer(-160, 0), universite: yer(-104, -3), robo: yer(-60, -15), simcotec: yer(-12, -30), toyotetsu: yer(40, -50),
    yetkinlikler: yer(92, -66), hakkimda: yer(128, -76), iletisim: yer(164, -84)
  };
  const MAVI = [0.36, 0.62, 1], YESIL = [0.2, 0.95, 0.45], KIRMIZI = [1, 0.25, 0.2], BEYAZ = [1, 0.95, 0.86], AMBER = [1, 0.72, 0.3];

  // Takımyıldızlar: [x, y, Türkçe, İngilizce]. Çizgiler yıldız sıralarıyla. Yazısı olmayanlar şekli tamamlar
  const TAKIM = [
    { // ladder satırları
      y: [[-7.5, 6, 'Siemens PLC'], [2, 6, 'Omron'], [12, 6, 'Mitsubishi'], [-12, -5, 'PLC yazılımları', 'PLC software'], [-3, -5, 'PLC dilleri', 'PLC languages'], [6, -5, 'HMI / SCADA'], [14, -5, 'Haberleşme', 'Networks'],
        [-18, 11], [-18, 6], [-18, -5], [-18, -10], [18, 11], [18, 6], [18, -5], [18, -10]],
      c: [[7, 8], [8, 9], [9, 10], [11, 12], [12, 13], [13, 14], [8, 0], [0, 1], [1, 2], [2, 12], [9, 3], [3, 4], [4, 5], [5, 6], [6, 13]]
    },
    { // yükselen grafik
      y: [[-15, -7, 'Sahadan veri', 'Shop floor data'], [-11.5, -1.5, 'KEPServerEX'], [-8, -4.5, 'OPC UA'], [-4, 1.5, 'MES'], [-0.5, -1, 'SQL'], [3.5, 4, 'Üretim takibi', 'Production tracking'], [7, 1.5, 'Python'], [10, 6, 'C'], [12.5, 4, 'C#'], [16, 10, 'Kameralı kontrol', 'Camera inspection'],
        [-18, 11], [-18, -11], [18, -11]],
      c: [[10, 11], [11, 12], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]]
    },
    { // robot kolu
      y: [[-13, -11, 'Kaizen'], [-3, -11, '5S'], [-8, -6, 'Siemens G120'], [-10, 2, 'SEW'], [-3, 8.5, 'KUKA'], [4, 6.5, 'EPLAN'], [10, 3.5, 'PCB'], [11, -2, 'Pilz'], [15.5, 1, 'İngilizce', 'English'], [14.5, -5, 'Türkçe', 'Turkish'],
        [-8, -11]],
      c: [[0, 10], [10, 1], [10, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [6, 8], [7, 9]]
    }
  ];
  const gozTakim = ekle(O.yetkinlikler, [0, 0, 4]);
  const yonu = (s, e) => [Math.sin(s * D) * Math.cos(e * D), Math.cos(s * D) * Math.cos(e * D), -Math.sin(e * D)];
  TAKIM.forEach((t, i) => {
    const s = [20, 66, 112][i], e = -27, d = yonu(s, e);
    t.s = s; t.e = e; t.h = [0, 1, 2].map(k => gozTakim[k] + d[k] * 80 - O.yetkinlikler[k]);
    const sag = [Math.cos(s * D), -Math.sin(s * D), 0], ust = [sag[1] * d[2] - sag[2] * d[1], sag[2] * d[0] - sag[0] * d[2], sag[0] * d[1] - sag[1] * d[0]];
    t.n = t.y.map(([x, y], j) => { const u = ((j * 37) % 11) - 5; return [0, 1, 2].map(k => gozTakim[k] + d[k] * (80 + u) + (sag[k] * x + ust[k] * y) * (80 + u) / 80); });
  });

  // ---------- Duraklar ----------
  // gun: güneşin yönü [yatay açı, yükseklik]. Rota boyunca gece yarısından sabaha gelir
  // arac: [x, y, z, yön (derece)] istasyona göre park yeri
  const DURAK = {
    baslangic: { gun: [118, 14], golge: 5, arac: [0, 0, 0, -4], kam: [{ s: 84, e: -6, u: 12, en: 9.4, boy: 6.4, h: [1.6, -0.9, 1.75] }] },
    universite: { gun: [-118, 24], golge: 8, arac: [9.4, 5.5, 0.6, -24], kam: [
      { s: 26, e: 14, u: 17, en: 11.5, boy: 8.2, h: [0.6, 0, -0.4] },
      { s: 20, e: 17, u: 11, en: 6.4, boy: 4.4, h: [11, -3, -2.2] }] },
    robo: { gun: [-105, 30], golge: 8, arac: [1.5, 10, 1.5, -30], kam: [{ s: -26, e: 21, u: 17, en: 10.5, boy: 7.6, h: [0, 0, 0.9] }] },
    simcotec: { gun: [-125, 36], golge: 11, arac: [-3, 8.5, 1.8, -20], kam: [
      { s: -36, e: 24, u: 24, en: 16.5, boy: 10.4, h: [1.6, 0, 0.6] },
      { s: 27, e: 27, u: 12, en: 8, boy: 5.8, h: [-0.2, -0.2, 1.0] },
      { s: -30, e: 17, u: 16, en: 9.6, boy: 6.6, h: [5.2, -2.2, 1.3] }, // hem pano hem hat görünür: HMI hattı yönetir
      { s: -30, e: 26, u: 27, en: 15, boy: 10, h: [1.2, 11, 0] }] },
    toyotetsu: { gun: [-130, 42], golge: 9, arac: [7.5, 2.1, -2.3, -26], kam: [
      { s: 24, e: 13, u: 27, en: 18, boy: 11.4, h: [6.2, 1.6, 2.0] },
      { s: -28, e: 25, u: 14, en: 8.6, boy: 6.2, h: [24.6, 2, 0.4] },
      { s: 52, e: 22, u: 42, en: 27, boy: 16, h: [8, 2, 0.8] }] },
    yetkinlikler: { gun: [-140, 34], golge: 5, arac: [-6, -10, -4, -8], kam: TAKIM.map(t => ({ s: t.s, e: t.e, u: 80, en: 47, boy: 31, h: t.h })) },
    hakkimda: { gun: [-112, 40], golge: 6, arac: [0, 0, 0, -150], kam: [{ s: 6, e: 15, u: 11, en: 8, boy: 5.6, h: [0.1, 0, 0.7] }] },
    iletisim: { gun: [-60, 2.5], golge: 5, arac: [0, 0, 0, 14], kam: [{ s: -64, e: 7, u: 12, en: 9.4, boy: 6.4, h: [-0.6, 0.6, 0.95] }] }
  };
  const gunYon = ([a, e]) => [Math.sin(a * D) * Math.cos(e * D), Math.cos(a * D) * Math.cos(e * D), Math.sin(e * D)];

  // ---------- Zaman ve etkinlik ----------
  const w = {}; // her adımın etkinliği, 0-1 arası yumuşak geçer
  const E = ad => w[ad] || 0;
  let t = 0;
  // Temsili HMI: sayfadaki ekran Simcotec hattını çalıştırır, durdurur ve emniyet kapısını açar
  const hmi = { calis: true, kapi: false, renk: 'yesil', akis: 1, aci: 0 };
  const sahte = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const salin = (h, g, f = 0) => Math.sin(t * h + f) * g;
  // Bir istasyonun parçalarını dünyadaki yerine taşır
  function kur(l, M, fn, ortak) {
    const i = l.length; fn(l);
    for (let k = i; k < l.length; k++) { l[k].m = l[k].m ? carp(M, l[k].m) : M; if (ortak) l[k] = { ...ortak, ...l[k] }; }
  }
  const lamba = (I, p, r, b, a = 1) => I.push({ p, r, b, a });
  const yanson = (a, h, f = 0) => Math.pow(Math.max(0, Math.sin(t * h + f)), 12) * a; // uyarı lambası

  // ---------- Araç ----------
  function aracKoy(l, I, M, isikli = 1) {
    l.push({ s: S.arac, m: M }, { s: S.far, m: M, parla: 1.6 * isikli }, { s: S.stop, m: M, parla: 1.8 });
    for (const y of [-0.62, 0.62]) {
      lamba(I, nokta(M, [2.2, y, 0.33]), BEYAZ, 0.5, 0.95 * isikli);
      lamba(I, nokta(M, [-2.18, y, 0.42]), KIRMIZI, 0.3, 0.8);
    }
  }

  // ---------- İstasyonlar ----------
  const kurucu = {
    universite(l, I) {
      const o = O.universite, M = carp(tasi(...o), donX(-14 * D), donY(-10 * D + salin(0.23, 0.03)), donZ(-16 * D + salin(0.17, 0.05)));
      // DC motor uydusu: gelince parçaları birleşir ve döner
      const ac = 1 - yumusak(E('universite-1'), 0.25, 1), B = olcek(2.3);
      kur(l, M, q => {
        const k = (s, x, d) => q.push({ s, m: carp(B, tasi(x, 0, 0), ...(d ? [d] : [])) });
        k(S.mGovde, 0); k(S.mMiknatis, 0); k(S.mRotor, 1.0 * ac, donX(rotor)); k(S.mKasnak, 2.0 * ac + 1.0, donX(rotor)); k(S.mKapak, 1.55 * ac + 0.55); k(S.mKapak, -0.75 * ac - 0.55, donZ(Math.PI));
        q.push({ s: S.kafes6, m: carp(tasi(0, 0, -1.9), donZ(Math.PI / 2), tasi(-3, 0, 0)) });
        for (const y of [-1, 1]) q.push({ s: S.kanat, m: carp(tasi(0, y * 3, -1.9), donZ(y * Math.PI / 2), donX(y * 24 * D)) });
        q.push({ s: S.canak, m: carp(tasi(-1.9, 2.2, -1.55), donX(-30 * D), donY(-35 * D), olcek(0.62)) });
      });
      lamba(I, nokta(M, [0, -9.4, -1.9]), KIRMIZI, 0.7, yanson(1, 2.1)); lamba(I, nokta(M, [0, 9.4, -1.9]), YESIL, 0.7, yanson(1, 2.1));

      // TÜBİTAK aracı: kabuğu hologram, içindeki parçalar gerçek
      const g = yumusak(E('universite-2'), 0.1, 0.9), P = carp(tasi(...ekle(o, [11, -3, -2.9 + salin(0.4, 0.06)])), donZ(-8 * D));
      const v = 0.45 + 0.55 * g;
      kur(l, P, q => {
        q.push({ s: S.ev, holo: 0.5 * v, saydam: true, kesik: 0, kal: 1.2 });
        for (const x of [-1.35, 1.25]) for (const y of [-0.62, 0.62]) q.push({ s: S.teker, m: carp(tasi(x, y, 0.31), donY(rotor * 0.2)) });
        q.push({ s: S.batarya }, { s: S.kucukKutu, m: tasi(-0.75, 0, 0.66), boya: [...R.mavi, 0.75 * g], parla: 0.5 * g }, { s: S.kucukKutu, m: tasi(0.95, 0, 0.56), boya: [...R.mavi, 0.75 * g], parla: 0.5 * g });
        const mm = carp(tasi(-1.35, 0, 0.42), donZ(-Math.PI / 2), olcek(0.36));
        q.push({ s: S.mGovde, m: mm }, { s: S.mRotor, m: carp(mm, donX(rotor)) });
      });
      if (g > 0.02) {
        const yol1 = [[-0.55, 0, 0.76], [-0.3, 0, 0.76], [-0.3, 0, 0.53]], yol2 = [[0.35, 0, 0.53], [0.35, 0, 0.68], [0.78, 0, 0.66]];
        for (const y of [yol1, yol2]) for (let i = 0; i < 2; i++) l.push(hat(nokta(P, y[i]), nokta(P, y[i + 1]), { renk: YESIL, kal: 3, a: g }));
        etiket.obc = [nokta(P, [-0.75, 0, 1.36]), g]; etiket.batarya = [nokta(P, [0, -0.7, -0.05]), g, 1]; etiket.izolasyon = [nokta(P, [1.05, 0, 1.3]), g];
        l.push(hat(nokta(P, [-0.75, 0, 0.88]), nokta(P, [-0.75, 0, 1.32]), { a: g, renk: [1, 1, 1] }), hat(nokta(P, [1.02, 0, 0.78]), nokta(P, [1.05, 0, 1.26]), { a: g, renk: [1, 1, 1] }));
      }
    },

    // Hiçbir şey gerçek değil: hücre projektörden çıkan bir hologram
    robo(l, I) {
      const o = O.robo, M = carp(tasi(...o), donZ(-6 * D)), g = 0.45 + 0.55 * E('robo-1');
      const p = (t / 9) % 1, yak = yumusak(p, 0.2, 0.34) * (1 - yumusak(p, 0.74, 0.88)), sup = rampa(p, 0.36, 0.72);
      kur(l, M, q => {
        hucre(q, 0, yak, sup);
        q.push({ s: S.kisaHat }, { s: S.govde, m: tasi(ADIM * (yumusak(p, 0.88, 1) - 1 + yumusak(p, 0, 0.18)) * 0.9, 0, RAY + 0.16) });
      }, { holo: 0.92 * g });
      const alt = -3.4;
      kur(l, M, q => q.push({ s: S.projektor, m: carp(tasi(0, 0, alt), olcek(1.3)) }, { s: S.kanat, m: carp(tasi(1, 0, alt - 0.3), donX(-20 * D)) }, { s: S.kanat, m: carp(tasi(-1, 0, alt - 0.3), donZ(Math.PI), donX(20 * D)) }));
      const uc = nokta(M, [0, 0, alt + 0.2]), k = [[-4.8, -3.4, 0], [4.8, -3.4, 0], [4.8, 3.4, 0], [-4.8, 3.4, 0]].map(q => nokta(M, q));
      k.forEach((q, i) => l.push(hat(uc, q, { a: 0.28 * g, kal: 1 }), hat(q, k[(i + 1) % 4], { a: 0.8 * g, kal: 1.6 })));
      lamba(I, uc, MAVI, 2.4, 0.8 * g); lamba(I, nokta(M, [0, 0, 0.2]), MAVI, 6.5, 0.07 * g);
    },

    simcotec(l, I) {
      const o = O.simcotec, M = tasi(...o), e1 = E('simcotec-1'), e2 = E('simcotec-2'), e3 = E('simcotec-3'), e4 = E('simcotec-4');
      // Gövdeler hücreden kesintisiz geçer. 2. adımda robotlar parça durmadan girer, çevrim %30 kısalır
      const n = Math.floor(cevrim), p = cevrim - n, on = yumusak(e2, 0.2, 1) * 0.13;
      const gecis = yumusak(p, 0, 0.3), yak = yumusak(p, 0.27 - on, 0.38 - on) * (1 - yumusak(p, 0.8 + on * 0.6, 0.93 + on * 0.4)), sup = rampa(p, 0.4 - on, 0.78);
      const kaynak = hmi.calis && yak > 0.96 && sup > 0 && sup < 1, durumR = { yesil: YESIL, sari: AMBER, kirmizi: KIRMIZI }[hmi.renk];
      kur(l, M, q => {
        q.push({ s: S.gHucre }, { s: S.kisaHat }, { s: S.portal, m: tasi(-4.2, 0, 0) }, { s: S.portal, m: tasi(4.2, 0, 0) });
        hucre(q, 0, yak, sup);
        for (let i = -2; i <= 2; i++) {
          const x = (i - 1 + gecis) * ADIM, kay = Math.abs(x) > 5 ? 1 : 0, s = i < 1 ? S.altGovde : S.govde;
          const T = carp(tasi(x, 0, RAY + 0.16 + kay * Math.sin(t * 0.7 + i + n) * 0.05 * Math.min(1, Math.abs(x) - 5)));
          q.push({ s: i === 1 && p > 0.4 - on ? S.govde : s, m: T });
        }
        // Panolar: aynı kalıp, aynı ekran
        q.push({ s: S.gPano, m: tasi(8.3, -3.0, 0) }, { s: S.kafes6, m: carp(tasi(4.2, -2.6, -0.5), olcek(0.5)) });
        for (let i = 0; i < 3; i++) {
          const T = tasi(6.85 + i * 1.45, -2.9, 0), y = yumusak(e3, 0.15 + i * 0.22, 0.4 + i * 0.22);
          q.push({ s: S.pano, m: T }, { s: S.hmi, m: T, parla: 0.25 + 1.3 * y, boya: [...R[hmi.renk], hmi.renk === 'yesil' ? 0 : 0.9] }, { s: S.hmiSatir, m: T, parla: 1.6 * y }, { s: S.lambaDirek, m: T }, { s: S.lambaBas, m: T, boya: [...R[hmi.renk], 1], parla: 0.9 });
        }
        // Emniyet kapısı
        q.push({ s: S.kapiCerceve, m: tasi(3.05, -3.48, 0) }, { s: S.kapiKanat, m: carp(tasi(3.05, -3.48, 0), donZ(-105 * D * hmi.aci)), boya: [...R.kirmizi, 0.75 * hmi.aci] });
        for (const x of [-1, 1]) q.push({ s: S.kanat, m: carp(tasi(x * 4.8, 2.4, -1.1), donZ(x > 0 ? 0 : Math.PI), donX(x * -16 * D)) });
        q.push({ s: S.modul, m: carp(tasi(0, 2.2, -1.9)) });
      });
      // Arkadaki eski hat: 4. adımda aynı standarda geçer
      const d = 15 * yumusak(e4, 0.2, 1) - 7, eski = x => 0.86 * (1 - yumusak(d, x - 0.8, x + 0.8)), gri = R.celik, B = carp(M, tasi(0, 16, -0.6));
      kur(l, B, q => {
        q.push({ s: S.gHucre }, { s: S.kisaHat }); const i = q.length;
        const donuk = 1 - yumusak(e4, 0.3, 1);
        hucre(q, 0, git(yak, 0.35, donuk), git(sup, 0.5, donuk));
        q.push({ s: S.portal, m: tasi(-4.2, 0, 0) }, { s: S.portal, m: tasi(4.2, 0, 0) }, { s: S.altGovde, m: tasi(0, 0, RAY + 0.16) });
        for (let k = i; k < q.length; k++) q[k].boya = [...gri, eski(k < i + 20 ? (k < i + 10 ? -1.7 : 1.7) : q[k].m[12])];
      });
      if (d > -6 && d < 6 && e4 > 0.02) { const c = [[d, -3.6, 0.02], [d, -3.6, 3.7], [d, 3.6, 3.7], [d, 3.6, 0.02]].map(q => nokta(B, q)); for (let i = 0; i < 4; i++) l.push(hat(c[i], c[(i + 1) % 4], { renk: YESIL, kal: 4 })); }
      // Kaynak kıvılcımları
      if (kaynak) {
        const uz = 0.35 + 0.65 * Math.max(e1, e2, e3, e4);
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          const c = nokta(M, [sx * (1.86 - 0.86 * sup), sy * 0.93, RAY + 0.66]), f = 0.55 + 0.45 * sahte(Math.floor(t * 24) + sx * 3 + sy);
          lamba(I, c, [0.75, 0.88, 1], 1.5 * f, uz); lamba(I, c, AMBER, 0.5, uz);
          for (let i = 0; i < 12; i++) {
            const h = i * 7.3 + sx * 31 + sy * 57, b = (t * 1.5 + sahte(h)) % 1, k = Math.floor(t * 1.5 + sahte(h)), a = 6.283 * sahte(h + k), z = sahte(h + k * 3) * 1.4 - 0.35, u = b * (0.7 + 1.5 * sahte(h + k * 5));
            const q = [c[0] + Math.cos(a) * u * 0.7, c[1] + (Math.sin(a) * 0.6 + sy * 0.7) * u, c[2] + z * u];
            lamba(I, q, [1, 0.62 + 0.3 * (1 - b), 0.25 + 0.4 * (1 - b)], 0.1, (1 - b) * uz);
          }
        }
        isikKaynagi = { p: nokta(M, [0, -1.3, RAY + 1.1]), r: [1.1, 1.5, 2.3].map(v => v * (0.6 + 0.4 * sahte(Math.floor(t * 24)))) };
      }
      for (const x of [-4.6, 4.9]) lamba(I, nokta(M, [x, -3.5, 0.08]), durumR, 0.45, 0.8);
      for (let i = 0; i < 3; i++) lamba(I, nokta(M, [7.19 + i * 1.45, -2.9, 2.42]), durumR, 0.55, hmi.renk === 'yesil' ? 0.6 : 0.65 + 0.35 * Math.sin(t * 7));
      lamba(I, nokta(M, [11.2, 2.4, -1.1]), KIRMIZI, 0.7, yanson(1, 2.4)); lamba(I, nokta(M, [-11.2, 2.4, -1.1]), KIRMIZI, 0.7, yanson(1, 2.4));
    },

    toyotetsu(l, I) {
      const o = O.toyotetsu, M = tasi(...o), e1 = E('toyotetsu-1'), e2 = E('toyotetsu-2'), genel = Math.max(e1, E('toyotetsu-3'));
      const RO = [6.2, 6.4, 5.0], ME = tasi(13, 3.4, 0), BA = tasi(24.6, 2, -0.6);
      const c = t / 1.7, v = c % 1, koc = yumusak(v, 0, 0.16) * (1 - yumusak(v, 0.24, 0.6));
      kur(l, M, q => {
        q.push({ s: S.gPres }, { s: S.presGovde, m: tasi(-0.6, 0, 0) }, { s: S.presKoc, m: tasi(-0.6, 0, -0.73 * koc) }, { s: S.pano, m: tasi(2.2, 0.5, 0) }, { s: S.hmi, m: tasi(2.2, 0.5, 0), parla: 1.2 }, { s: S.hmiSatir, m: tasi(2.2, 0.5, 0), parla: 1.4 });
        q.push({ s: S.kanat, m: carp(tasi(-1, 1.8, -0.5), donZ(Math.PI / 2), donX(20 * D)) });
        // OPC UA aktarma uydusu
        const U = carp(tasi(...RO), donZ(20 * D + salin(0.2, 0.06)), donY(-8 * D));
        q.push({ s: S.modul, m: carp(U, olcek(0.62)) }, { s: S.canak, m: carp(U, tasi(-0.6, 0, -0.95), donY(Math.PI + 0.5), olcek(0.7)) }, { s: S.canak, m: carp(U, tasi(0.8, 0, -0.95), donY(Math.PI - 0.5), olcek(0.7)) },
          { s: S.kanat, m: carp(U, tasi(0, 0.5, 0), donZ(Math.PI / 2), donX(28 * D), olcek(0.62)) }, { s: S.kanat, m: carp(U, tasi(0, -0.5, 0), donZ(-Math.PI / 2), donX(-28 * D), olcek(0.62)) });
        // MES ekranı
        q.push({ s: S.gMes, m: ME }, { s: S.mes, m: carp(ME, donZ(8 * D), olcek(1.35)), boya: [...R.koyu, 0.75] });
        for (let i = 0; i < 6; i++) { const b = 0.35 + 0.6 * sahte(i + 3) * (0.82 + 0.18 * Math.sin(t * 0.8 + i * 1.9)); q.push({ s: S.cubukBir, m: carp(ME, donZ(8 * D), olcek(1.35), tasi(-1.05 + i * 0.36, -0.09, 1.14), olcek(0.24, 1, b * 1.15)), parla: 1.1 }); }
        q.push({ s: S.modul, m: carp(ME, tasi(0, 0.6, -1.2), olcek(0.8)) });
      });
      // Veri paketleri: makine -> OPC UA -> MES
      const PR = nokta(M, [2.2, 0.5, 2.1]), RU = nokta(M, ekle(RO, [0, 0, -1.3])), MS = nokta(M, [13, 3.4, 3.6]);
      const kavis = (a, b, y) => u => { const k = git3(a, b, u); k[2] += Math.sin(Math.PI * u) * y; return k; };
      [kavis(PR, RU, 0.9), kavis(RU, MS, 1.1)].forEach((f, k) => {
        const N = 16;
        for (let i = 0; i < N; i++) l.push(hat(f(i / N), f((i + 1) / N), { a: 0.16 + 0.4 * genel, renk: YESIL, kal: 1.4 }));
        for (let i = 0; i < 2; i++) { const u = (c * 0.5 + i * 0.5 + k * 0.17) % 1, q = f(u); l.push({ s: S.paket, m: carp(tasi(...q), donZ(t + i), donX(t * 0.8), olcek(0.85)), parla: 1.3 }); lamba(I, q, YESIL, 1.1, 0.7); }
      });
      etiket.pres = [nokta(M, [-0.6, 0, 3.95]), e1]; etiket.opc = [nokta(M, ekle(RO, [0, 0, 1.0])), e1]; etiket.mes = [nokta(M, [13, 3.4, 4.0]), e1];
      lamba(I, nokta(M, [-0.6, -0.95, 3.2]), YESIL, 0.4, 0.9); lamba(I, nokta(M, ekle(RO, [0, 0, 0.8])), KIRMIZI, 0.6, yanson(1, 2.2));

      // Kameralı kontrol bandı. Hatalı parça banttan itilir ve boşlukta süzülür
      const X = carp(M, BA), tau = t / 1.9, tam = Math.floor(tau), k = yumusak(tau - tam, 0, 0.55), dur = tau - tam > 0.55, hata = j => sahte(j * 3 + 1) < 0.27;
      kur(l, X, q => {
        q.push({ s: S.gBant }, { s: S.bant, m: olcek(0.8, 1, 1) }, { s: S.kameraDirek }, { s: S.iticiGovde, m: tasi(4, 0, 0) });
        let it = 0;
        for (let i = -3; i <= 4; i++) {
          const j = tam - i, x = (i + k) * 4, yas = tau - (j + 1.55); // j. parça x = 4'e j + 1.55'te varır
          const kusur = hata(j), goruldu = i + k > 0.01 ? yumusak(tau - j, 0.7, 0.85) : 0;
          if (kusur && yas > 0) { it = Math.max(it, yumusak(yas, 0, 0.12) * (1 - yumusak(yas, 0.25, 0.42))); q.push({ s: S.sac, m: carp(tasi(4, -Math.max(0, yas - 0.05) * 2.6, 0.9 + yas * 0.25), donX(yas * 0.9), donZ(yas * 0.5)), boya: [...R.kirmizi, 0.6] }); continue; }
          if (Math.abs(x) > 6.2) continue;
          q.push({ s: S.sac, m: tasi(x, 0, 0.9), boya: goruldu > 0 ? [...(kusur ? R.kirmizi : R.yesil), 0.5 * goruldu] : undefined });
        }
        q.push({ s: S.itici, m: tasi(4, 0.55 - 1.2 * it, 1.1) });
      });
      const j = tam, kusur = hata(j), an = dur ? yumusak(tau - tam, 0.68, 0.74) * (1 - yumusak(tau - tam, 0.94, 1)) : 0, rk = an > 0.05 ? (kusur ? KIRMIZI : YESIL) : MAVI;
      const uc = nokta(X, [0, 0, 2.42]), kose = [[-0.95, -0.66, 0.92], [0.95, -0.66, 0.92], [0.95, 0.66, 0.92], [-0.95, 0.66, 0.92]].map(q => nokta(X, q)), ka = 0.3 + 0.6 * e2;
      kose.forEach((q, i) => l.push(hat(uc, q, { a: ka * 0.6, renk: rk, kal: 1.2 }), hat(q, kose[(i + 1) % 4], { a: ka, renk: rk, kal: 2 })));
      lamba(I, uc, rk, 0.7, 0.9);
      etiket.ok = [nokta(X, [0, 0, 3.75]), e2 * an * (kusur ? 0 : 1)]; etiket.nok = [nokta(X, [0, 0, 3.75]), e2 * an * (kusur ? 1 : 0)];
    },

    yetkinlikler(l, I) {
      TAKIM.forEach((k, i) => {
        const g = E('yetkinlikler-' + (i + 1)), her = Math.max(E('yetkinlikler-1'), E('yetkinlikler-2'), E('yetkinlikler-3'));
        const a = her * (0.16 + 0.84 * g);
        if (a < 0.01) return;
        // Çizgiler sırayla kendini çizer
        k.c.forEach(([x, y], j) => { const s = g > 0.98 ? 1 : sinirla(g * (k.c.length + 4) / 2 - j * 0.42 + (g < 0.02 ? 9 : 0)); if (s > 0) l.push(hat(k.n[x], k.n[y], { t: s, a: a * 0.75, kal: 1.4 })); });
        k.n.forEach((p, j) => { const ad = k.y[j][2]; lamba(I, p, ad ? [0.8, 0.9, 1] : MAVI, ad ? 2.6 : 1.5, a * (ad ? 1 : 0.7)); if (ad) etiket['t' + i + '-' + j] = [p, yumusak(g, 0.5, 0.95), 2]; });
      });
    },

    // Vardiya molası: kahve, tamir ve spor yer çekimsiz ortamda
    hakkimda(l) {
      const o = O.hakkimda, es = (s, p, b, f, h) => { const M = carp(tasi(...ekle(o, [p[0], p[1], p[2] + salin(0.5, 0.1, f)])), donZ(t * h + f), donX(t * h * 0.7 + f * 2), olcek(b)); l.push({ s, m: M }); };
      es(S.bardak, [-2.5, -0.8, 2.25], 0.85, 0.4, 0.13); es(S.anahtar, [2.3, -0.5, 2.35], 0.75, 1.3, 0.19); es(S.dambil, [1.9, -2.2, -0.75], 0.85, 2.2, -0.15);
    }
  };
  let rotor = 0, cevrim = 0.2, isikKaynagi = null, etiket = {};

  // Rota: istasyonları birleştiren ince kesikli çizgi
  const parkYeri = ad => { const d = DURAK[ad].arac; return ekle(O[ad], d); };
  const ROTA = (() => {
    const n = Object.keys(DURAK).map(parkYeri), l = [];
    for (let i = 0; i < n.length - 1; i++) {
      const p = [n[Math.max(0, i - 1)], n[i], n[i + 1], n[Math.min(n.length - 1, i + 2)]];
      for (let k = 0; k < 14; k++) { const f = u => [0, 1, 2].map(c => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * u + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * u * u + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * u ** 3)); l.push([f(k / 14), f((k + 1) / 14)]); }
    }
    return l;
  })();

  // ---------- Kamera ve uçuş ----------
  const DUR = Object.keys(DURAK);
  let cizer, ekran = { w: 1, h: 1, yer: { x: 0, y: 0, w: 1, h: 1 } };
  const bakis = { s: 0, e: 0, hs: 0, he: 0 }; // sürükleyerek etrafa bakma
  const fare = { x: 0, y: 0, hx: 0, hy: 0 };
  let konum = { d: 0, a: 0 }, ucus = null, acilis = 0, son = null;

  function kamera(d, a, bak = bakis) {
    const D0 = DURAK[DUR[d]], k = D0.kam[a], h = ekle(O[DUR[d]], k.h), y = ekran.yer;
    const takim = DUR[d] === 'yetkinlikler', s = (k.s + bak.s) * D, e = sinirla((k.e + bak.e + 80) / 160) * 160 - 80, er = e * D;
    const goz = takim ? null : [h[0] - Math.sin(s) * Math.cos(er) * k.u, h[1] - Math.cos(s) * Math.cos(er) * k.u, h[2] + Math.sin(er) * k.u];
    // Yetkinliklerde kamera yerinde durur, baş döner
    const g = goz || gozTakim, hd = goz ? h : [0, 1, 2].map(i => gozTakim[i] + yonu(k.s + bak.s, e)[i] * k.u);
    return { goz: g, hedef: hd, od: k.u * Math.min(y.w / k.en, y.h / k.boy), gun: gunYon(D0.gun), golge: D0.golge, u: k.u };
  }
  function aracDurusu(d) { const a = DURAK[DUR[d]].arac; return { p: parkYeri(DUR[d]), yon: a[3] * D }; }

  // Kübik Bezier
  const bez = (a, b, c, d, u) => a.map((v, i) => { const k = 1 - u; return k * k * k * v + 3 * k * k * u * b[i] + 3 * k * u * u * c[i] + u * u * u * d[i]; });
  const pur = u => u * u * u * (u * (u * 6 - 15) + 10);
  const aciFark = (a, b) => { let f = (b - a) % (2 * Math.PI); if (f > Math.PI) f -= 2 * Math.PI; if (f < -Math.PI) f += 2 * Math.PI; return f; };

  // Yeni durağa git. Uçuş ortasında yön değiştirilebilir: kamera bulunduğu yerden devam eder. Süreyi (ms) döndürür
  function gitDurak(d, a, aninda) {
    const ayni = d === konum.d && !(ucus && ucus.istasyon);
    const once = son || kamera(konum.d, konum.a), arac0 = son ? son.arac : aracDurusu(konum.d);
    konum = { d, a };
    if (aninda || !cizer) { ucus = null; bakis.s = bakis.e = bakis.hs = bakis.he = 0; for (const k in w) w[k] = 0; w[DUR[d] + '-' + (a + 1)] = 1; return 0; }
    const hedef = kamera(d, a, { s: 0, e: 0 }), mes = Math.hypot(...hedef.goz.map((v, i) => v - once.goz[i]));
    const sure = ayni ? 1500 : Math.min(3800, 2300 + mes * 9);
    ucus = { t: 0, sure, once, arac0, istasyon: !ayni, mes, bak: { s: bakis.s, e: bakis.e } };
    return sure;
  }

  function durum(dt) {
    let k, arac = aracDurusu(konum.d), hizli = 0;
    if (ucus) {
      ucus.t = Math.min(1, ucus.t + dt * 1000 / ucus.sure);
      const u = pur(ucus.t), A = ucus.once, B = kamera(konum.d, konum.a, { s: 0, e: 0 });
      if (ucus.istasyon) {
        const orta = Math.sin(Math.PI * u), yk = Math.min(14, ucus.mes * 0.12);
        // Araç kameradan önce kalkar, önce varır
        const ua = pur(sinirla(ucus.t * 1.12)), a0 = ucus.arac0, a1 = arac, f = (x, y, m) => [git(x[0], y[0], m), git(x[1], y[1], m), git(x[2], y[2], m) + yk * 0.4];
        const c1 = f(a0.p, a1.p, 0.3), c2 = f(a0.p, a1.p, 0.72), p = bez(a0.p, c1, c2, a1.p, ua), q = bez(a0.p, c1, c2, a1.p, Math.min(1, ua + 0.01)), r = bez(a0.p, c1, c2, a1.p, Math.max(0, ua - 0.01));
        const yolY = Math.atan2(q[1] - r[1], q[0] - r[0]), eg = Math.atan2(q[2] - r[2], Math.hypot(q[0] - r[0], q[1] - r[1])), ag = yumusak(ua, 0, 0.16) * (1 - yumusak(ua, 0.8, 1));
        const taban = a0.yon + aciFark(a0.yon, a1.yon) * ua, yon = taban + aciFark(taban, yolY) * ag;
        arac = { p, yon, egim: eg * ag, yat: aciFark(taban, yolY) * ag * 0.35 };
        const g1 = [git(A.goz[0], B.goz[0], 0.22), git(A.goz[1], B.goz[1], 0.22), git(A.goz[2], B.goz[2], 0.22) + yk], g2 = [git(A.goz[0], B.goz[0], 0.8), git(A.goz[1], B.goz[1], 0.8), git(A.goz[2], B.goz[2], 0.8) + yk * 0.8];
        const h = git3(A.hedef, B.hedef, yumusak(u, 0.08, 0.95)), pay = Math.pow(orta, 0.8) * 0.62;
        k = { goz: bez(A.goz, g1, g2, B.goz, u), hedef: git3(h, p, pay), od: Math.exp(git(Math.log(A.od), Math.log(B.od), u)) * (1 - 0.32 * orta) };
        hizli = orta;
      } else {
        // Aynı istasyonda: hedefin çevresinde dolan
        const h = git3(A.hedef, B.hedef, u), uz = git(A.u || B.u, B.u, u), y0 = birimle(A.goz.map((v, i) => v - A.hedef[i])), y1 = birimle(B.goz.map((v, i) => v - B.hedef[i]));
        const s0 = Math.atan2(y0[0], y0[1]), s1 = s0 + aciFark(s0, Math.atan2(y1[0], y1[1])) * u, e = git(Math.asin(y0[2]), Math.asin(y1[2]), u);
        k = { goz: [h[0] + Math.sin(s1) * Math.cos(e) * uz, h[1] + Math.cos(s1) * Math.cos(e) * uz, h[2] + Math.sin(e) * uz], hedef: h, od: Math.exp(git(Math.log(A.od), Math.log(B.od), u)) };
        if (DUR[konum.d] === 'yetkinlikler') { k.goz = gozTakim; k.hedef = gozTakim.map((v, i) => v - [Math.sin(s1) * Math.cos(e), Math.cos(s1) * Math.cos(e), Math.sin(e)][i] * 80); }
      }
      k.gun = birimle(git3(A.gun, B.gun, yumusak(u, 0.1, 0.9))); k.golge = u < 0.5 ? A.golge : B.golge; k.u = B.u;
      bakis.s = bakis.e = bakis.hs = bakis.he = 0;
      if (ucus.t >= 1) ucus = null;
    } else k = kamera(konum.d, konum.a);
    k.arac = arac; k.hizli = hizli;
    return k;
  }

  // ---------- Kare ----------
  let oncekiGoz = null;
  function kare(dt, oynat) {
    if (oynat) { t += dt; rotor += dt * (2.2 * E('universite-1') + 1.6 * E('universite-2') + 0.3); cevrim += hmi.akis * dt / (7 / (1 + 0.3 * E('simcotec-2'))); }
    hmi.akis = hmi.calis ? Math.min(1, hmi.akis + dt * 2) : Math.max(0, hmi.akis - dt * 5);
    hmi.aci = hmi.kapi ? Math.min(1, hmi.aci + dt * 2.5) : Math.max(0, hmi.aci - dt * 2.5);
    // Etkinlikler: seçili adım 1'e, diğerleri 0'a yaklaşır
    const secili = DUR[konum.d] + '-' + (konum.a + 1), hazir = !ucus || ucus.t > (ucus.istasyon ? 0.62 : 0.3);
    for (const d of DUR) for (let i = 1; i <= DURAK[d].kam.length; i++) { const ad = d + '-' + i, h = ad === secili && hazir ? 1 : ad === secili ? E(ad) : 0; w[ad] = E(ad) + (h - E(ad)) * (1 - Math.exp(-dt * (h ? 2.1 : 3.2))); if (Math.abs(h - w[ad]) < 0.002) w[ad] = h; }
    for (const e of ['s', 'e']) bakis[e] += (bakis['h' + e] - bakis[e]) * (1 - Math.exp(-dt * 9));
    for (const e of ['x', 'y']) fare[e] += (fare['h' + e] - fare[e]) * (1 - Math.exp(-dt * 4));
    acilis = Math.min(1, acilis + dt / 1.4);

    const k = durum(dt), a = k.arac;
    son = { ...k };
    // Fare ve boşlukta süzülme: küçük paralaks
    const kay = [fare.x * 0.028 + (oynat ? salin(0.21, 0.006) : 0), fare.y * 0.018 + (oynat ? salin(0.27, 0.005, 1) : 0)], uz = [0, 1, 2].map(i => k.goz[i] - k.hedef[i]);
    if (DUR[konum.d] !== 'yetkinlikler' || ucus) {
      const c = Math.cos(kay[0]), s = Math.sin(kay[0]), yt = Math.hypot(uz[0], uz[1]);
      k.goz = [k.hedef[0] + uz[0] * c - uz[1] * s, k.hedef[1] + uz[0] * s + uz[1] * c, k.hedef[2] + uz[2] + yt * kay[1]];
    } else k.hedef = [k.hedef[0] + fare.x * 1.4, k.hedef[1], k.hedef[2] - fare.y * 1.2];

    const l = [], I = []; etiket = {}; isikKaynagi = null;
    for (const d of DUR) if (kurucu[d] && Math.hypot(...O[d].map((v, i) => v - k.goz[i])) < 260) kurucu[d](l, I);
    const M = carp(tasi(...a.p.map((v, i) => i === 2 ? v + salin(0.6, 0.07) : v)), donZ(a.yon), donY(-(a.egim || 0) + salin(0.45, 0.012)), donX(-(a.yat || 0) + salin(0.37, 0.02, 1)));
    aracKoy(l, I, M);
    if (k.hizli > 0.05) for (const y of [-0.62, 0.62]) lamba(I, nokta(M, [-2.4, y, 0.42]), KIRMIZI, 1.1, 0.6 * k.hizli);
    if (DUR[konum.d] !== 'yetkinlikler' || ucus) for (const [p, q] of ROTA) l.push(hat(p, q, { a: 0.5, kal: 1.3, kesik: 7, uzak: 170 }));
    // Uzaktaki istasyonlar bir ışık olarak görünür
    if (konum.d === 0 || ucus) for (const d of DUR.slice(1, 5)) { const u = Math.hypot(...O[d].map((v, i) => v - k.goz[i])); if (u > 34) lamba(I, O[d], [0.8, 0.9, 1], u * 0.035, 0.5 * sinirla((u - 34) / 20)); }

    const hiz = oncekiGoz && dt > 0 ? k.goz.map((v, i) => (v - oncekiGoz[i]) / dt) : [0, 0, 0]; oncekiGoz = k.goz;
    const y = ekran.yer, ortaX = y.x + y.w / 2, ortaY = y.y + y.h / 2;
    cizer.boyutla(ekran.w, ekran.h);
    const izdus = cizer.ciz({ goz: k.goz, hedef: k.hedef, od: k.od, cx: ortaX, cy: ortaY }, l, I, {
      gun: k.gun, golge: k.golge, golgeYer: ucus ? a.p : k.hedef, merkez: DUNYA.merkez, yaricap: DUNYA.r, don: 0.35 + t * 0.0012, yansi: 0.55 + 0.45 * sinirla(k.gun[2] * 2.5),
      lamba: isikKaynagi, hiz, acik: yumusak(acilis, 0, 1)
    });
    if (konum.d === 0 && !ucus) for (const d of DUR.slice(1, 5)) etiket['d-' + d] = [ekle(O[d], [0, 0, 5]), acilis, 3];
    return { etiket, izdus, r: ilerleme() };
  }

  // Rota çubuğundaki işaretin yeri (0-7 arası)
  let oncekiR = 0, r0 = 0;
  function ilerleme() { if (!ucus) { r0 = oncekiR = konum.d; return konum.d; } if (ucus.r0 === undefined) ucus.r0 = oncekiR; const r = ucus.istasyon ? git(ucus.r0, konum.d, pur(sinirla(ucus.t * 1.12))) : konum.d; oncekiR = r; return r; }

  return {
    DUR, TAKIM, DURAK,
    baslat(el, mobil) { cizer = new Motor.Cizer(el, mobil); },
    boyut(e) { ekran = e; },
    git: gitDurak,
    bak(ds, de) { bakis.hs += ds; bakis.he = Math.max(-28, Math.min(50, bakis.he + de)); },
    fareYeri(x, y) { fare.hx = x; fare.hy = y; },
    // HMI ile hat arasındaki bağ. renk: yesil, sari, kirmizi
    hatDurumu(calis, kapi, renk) { Object.assign(hmi, { calis, kapi, renk }); },
    govdeSayisi: () => Math.floor(cevrim),
    kare, ucuyor: () => !!ucus,
    oturdu: () => hmi.aci === +hmi.kapi && Object.values(w).every(v => v === 0 || v === 1) && acilis === 1 && Math.abs(bakis.hs - bakis.s) + Math.abs(bakis.he - bakis.e) + Math.abs(fare.hx - fare.x) + Math.abs(fare.hy - fare.y) < 0.01,
    keskinlik(k) { if (!cizer) return 0; if (k) cizer.olcek = k; return cizer.olcek; }
  };
})();
