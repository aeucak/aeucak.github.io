/*! © 2027 Ali Efe Uçak. Tüm hakları saklıdır. Kopyalanması ve yeniden yayınlanması izne bağlıdır. https://aliefeucak.com.tr */
/*
  Gezinme: ok tuşları, fare tekerleği, rota çubuğu, geri/ileri düğmeleri ve parmakla kaydırma aynı yere bağlanır: git(durak, adım).
  Adres her durakta değişir (#simcotec, #simcotec-2), tarayıcının geri tuşu çalışır.
*/
(() => {
  // Başka bir site bu sayfayı kendi içinde gösterirse içerik yerine sitenin asıl adresi çıkar
  if (window.top !== window.self) {
    const a = document.createElement('a');
    a.className = 'buton'; a.target = '_top'; a.href = document.querySelector('link[rel=canonical]').href; a.textContent = new URL(a.href).host;
    document.body.replaceChildren(a); return;
  }
  const kok = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const az = matchMedia('(prefers-reduced-motion: reduce)');
  const tuval = $('#uzay'), duraklar = $$('.durak'), baglar = $$('.rota li a'), simdi = $('#simdi'), kap = $('#etiketler');
  const adimlar = duraklar.map(d => [...d.querySelectorAll('.adim')]);
  const say = duraklar.map((d, i) => Math.max(1, adimlar[i].length));
  let konum = { d: 0, a: 0 }, dil = 'tr', oynat = !az.matches, zaman = 0;

  // ---------- Dil: Türkçe metin HTML'de, İngilizcesi data-en içinde ----------
  const metinler = $$('[data-en]').map(el => ({ el, tr: el.textContent, en: el.dataset.en }));
  const etiketli = $$('[data-en-label]').map(el => ({ el, tr: el.getAttribute('aria-label'), en: el.dataset.enLabel }));
  function dilSec(yeni) {
    dil = yeni; kok.lang = yeni;
    metinler.forEach(m => { m.el.textContent = m[yeni]; });
    etiketli.forEach(e => e.el.setAttribute('aria-label', e[yeni]));
    $('#dil').textContent = yeni === 'tr' ? 'EN' : 'TR';
    $('#dil').setAttribute('aria-label', yeni === 'tr' ? 'Switch to English' : 'Türkçeye geç');
    try { localStorage.setItem('dil', yeni); } catch (hata) { /* gizli sekmede olabilir */ }
    for (const e of Object.values(etiketler)) e.yaz();
    dugmeler(); yaz(); hmiYaz();
  }

  // ---------- 3B noktaların etiketleri ----------
  const etiketler = {};
  function etiketKur(ad, tr, en, sinif = '', ek) {
    const el = document.createElement(ek ? 'button' : 'span'), yazi = document.createElement('span');
    el.className = ('etiket ' + sinif).trim(); el.append(yazi);
    if (ek) {
      const yil = document.createElement('small'); yil.textContent = ek.yil; el.append(yil);
      el.type = 'button'; el.addEventListener('click', ek.git);
    } else el.setAttribute('aria-hidden', 'true');
    kap.append(el);
    etiketler[ad] = { el, gorunur: false, yaz() { yazi.textContent = dil === 'en' && en ? en : tr; this.en = 0; } };
  }
  etiketKur('obc', 'OBC'); etiketKur('batarya', 'Batarya', 'Battery'); etiketKur('izolasyon', 'İzolasyon izleme', 'Insulation monitoring');
  etiketKur('pres', 'Pres ve PLC', 'Press and PLC'); etiketKur('opc', 'OPC UA'); etiketKur('mes', 'MES');
  etiketKur('ok', 'OK', null, 'karar iyi'); etiketKur('nok', 'NOK', null, 'karar kotu');

  let yer = { x: 0, y: 0, w: 1, h: 1 }, W = 1, H = 1, dar = false;
  const kis = x => Math.min(1, Math.max(0, x));
  // etiket: { ad: [dünya noktası, görünürlük, yer] }. yer 0 noktanın üstü, 1 altı, 2 yıldız adı, 3 durak
  function etiketCiz({ etiket, izdus }) {
    for (const [ad, e] of Object.entries(etiketler)) {
      const t = etiket[ad]; let a = t ? t[1] : 0;
      if (t && ((dar && t[2] === 2) || (W < 1000 && t[2] === 3))) a = 0; // küçük ekranda yıldız ve durak adları yerine liste ve rota çubuğu okunur
      if (a > 0.01) {
        const q = izdus(t[0]), g = (e.en = e.en || e.el.offsetWidth) / 2, sol = dar ? 6 : yer.x - 10;
        a *= kis((q.x - g - sol) / 24) * kis((W - 6 - q.x - g) / 24) * kis((q.y - 44) / 24) * (q.w > 0 ? 1 : 0);
        e.el.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,${t[2] === 1 ? '6px' : t[2] === 2 ? '12px' : '-100%'})`;
      }
      const gor = a > 0.01;
      if (gor || e.gorunur) e.el.style.opacity = a.toFixed(3);
      if (gor !== e.gorunur) { e.el.style.visibility = gor ? 'visible' : 'hidden'; e.gorunur = gor; }
    }
  }

  // ---------- Gezinme ----------
  const ad = d => { const v = duraklar[d].dataset; return dil === 'en' && v.adEn ? v.adEn : v.ad; };
  function yaz() {
    const { d, a } = konum;
    simdi.replaceChildren(ad(d));
    if (say[d] > 1) { const s = document.createElement('small'); s.textContent = ` ${a + 1} / ${say[d]}`; simdi.append(s); }
    $('#geri').setAttribute('aria-disabled', d === 0);
    $('#ileri').setAttribute('aria-disabled', d === duraklar.length - 1);
  }
  function git(d, a = 0, { aninda = az.matches, gecmis = true } = {}) {
    d = Math.max(0, Math.min(duraklar.length - 1, d)); a = Math.max(0, Math.min(say[d] - 1, a));
    const degisti = d !== konum.d, sure = Uzay.git(d, a, aninda);
    konum = { d, a };
    kok.dataset.durak = d;
    adimlar[d].forEach((e, i) => { e.classList.toggle('acik', i === a); e.querySelector('button').setAttribute('aria-expanded', i === a); });
    baglar.forEach((b, i) => { if (i === d) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.parentElement.classList.toggle('gecti', i < d); });
    if (degisti || aninda) {
      clearTimeout(zaman);
      duraklar.forEach(e => e.classList.remove('acik', 'yolda'));
      duraklar[d].scrollTop = 0;
      const goster = () => { duraklar[d].classList.add('acik'); duraklar[d].classList.remove('yolda'); };
      // Uçarken durağın ilk cümlesi okunur, varınca altına anlatının kalanı gelir
      if (sure) { duraklar[d].classList.add('yolda'); zaman = setTimeout(goster, sure * 0.62); } else goster();
    } else if (adimlar[d][a]) {
      // Aynı durakta: açılan adım görünür alanda kalsın
      clearTimeout(zaman);
      zaman = setTimeout(() => {
        const p = duraklar[d], k = p.getBoundingClientRect(), e = adimlar[d][a].getBoundingClientRect(), alt = e.bottom + 30 - k.bottom, ust = e.top - 8 - k.top;
        if (alt > 0 || ust < 0) p.scrollBy({ top: ust < 0 ? ust : Math.min(alt, ust), behavior: 'smooth' });
      }, 430);
    }
    const adres = '#' + duraklar[d].id + (a ? '-' + (a + 1) : '');
    if (gecmis && location.hash !== adres) { try { history[degisti ? 'pushState' : 'replaceState'](null, '', adres); } catch (hata) { /* dosyadan açılınca adres değişmeyebilir */ } }
    if (duraklar[d].id !== 'simcotec' || a !== 2) hmiSifirla();
    yaz(); uyandir();
  }
  const ileri = () => { const { d, a } = konum; if (a < say[d] - 1) git(d, a + 1); else if (d < duraklar.length - 1) git(d + 1, 0); };
  const geri = () => { const { d, a } = konum; if (a > 0) git(d, a - 1); else if (d > 0) git(d - 1, say[d - 1] - 1); };
  function adrestenGit(sec) {
    const [, id, n] = location.hash.match(/^#([a-z]+)(?:-(\d))?$/) || [], d = duraklar.findIndex(e => e.id === id);
    git(d < 0 ? 0 : d, n ? n - 1 : 0, { gecmis: false, ...sec });
  }

  // ---------- Temsili HMI: Simcotec'in 3. adımındaki ekran sahnedeki hattı yönetir ----------
  const HMI = {
    durum: { calisiyor: ['Çalışıyor', 'Running', 'yesil'], durdu: ['Durdu', 'Stopped', 'sari'], hazir: ['Hazır', 'Ready', 'sari'], ariza: ['Arıza', 'Fault', 'kirmizi'] },
    mesaj: {
      ilk: ['Bu ekran sahnedeki hatta bağlı. Kapıyı açın, sonra hattı yeniden çalıştırmayı deneyin.', 'This screen runs the line in the scene. Open the door, then try to get the line going again.'],
      calisiyor: ['Hat otomatikte çalışıyor.', 'The line is running in automatic.'],
      durdu: ['Hat durdu. Devam etmek için Başlat’a basın.', 'The line is stopped. Press Start to continue.'],
      kapi: ['Kapı 1 açık. Hat güvenlik için durdu.', 'Door 1 is open. The line stopped for safety.'],
      kapat: ['Kapı hâlâ açık. Önce kapıyı kapatın.', 'The door is still open. Close it first.'],
      resetle: ['Kapı kapalı. Arızayı silmek için Reset’e basın.', 'The door is closed. Press Reset to clear the fault.'],
      hazir: ['Arıza silindi. Hat Başlat’ı bekliyor.', 'Fault cleared. The line is waiting for Start.'],
      bos: ['Silinecek arıza yok.', 'There is no fault to clear.'],
      tamam: ['Hat yeniden çalışıyor. Her hatta aynı sıra: kapı, Reset, Başlat.', 'The line is running again. Same order on every line: door, Reset, Start.']
    }
  };
  let hmi = { durum: 'calisiyor', mesaj: 'ilk', kapi: false }, sayi = -1;
  function hmiYaz() {
    const i = dil === 'en' ? 1 : 0, { durum, mesaj, kapi } = hmi, sira = durum === 'ariza' ? (kapi ? 'kapi' : 'reset') : durum === 'calisiyor' ? '' : 'baslat';
    $('#hmi').dataset.renk = HMI.durum[durum][2];
    $('#hmi-durum').textContent = HMI.durum[durum][i];
    $('#hmi-mesaj').textContent = HMI.mesaj[mesaj][i];
    $('#hmi-kapi').textContent = [['Kapıyı aç', 'Open door'], ['Kapıyı kapat', 'Close door']][+kapi][i];
    for (const b of ['kapi', 'reset', 'baslat']) $('#hmi-' + b).classList.toggle('sirada', b === sira); // sıradaki düğme yanar
  }
  function hmiKur(yeni) { Object.assign(hmi, yeni); Uzay.hatDurumu(hmi.durum === 'calisiyor', hmi.kapi, HMI.durum[hmi.durum][2]); hmiYaz(); uyandir(); }
  function hmiSifirla() { if (hmi.mesaj !== 'ilk') hmiKur({ durum: 'calisiyor', mesaj: 'ilk', kapi: false }); }
  $('#hmi-kapi').addEventListener('click', () => hmiKur(hmi.kapi ? { kapi: false, mesaj: 'resetle' } : { kapi: true, durum: 'ariza', mesaj: 'kapi' }));
  $('#hmi-reset').addEventListener('click', () => hmiKur(hmi.kapi ? { mesaj: 'kapat' } : hmi.durum === 'ariza' ? { durum: 'hazir', mesaj: 'hazir' } : { mesaj: 'bos' }));
  $('#hmi-baslat').addEventListener('click', () => hmiKur(hmi.durum === 'ariza' ? { mesaj: hmi.kapi ? 'kapat' : 'resetle' } : { durum: 'calisiyor', mesaj: hmi.durum === 'hazir' ? 'tamam' : 'calisiyor' }));
  $('#hmi-durdur').addEventListener('click', () => { if (hmi.durum === 'calisiyor') hmiKur({ durum: 'durdu', mesaj: 'durdu' }); });

  // ---------- Çizim döngüsü ----------
  let once = 0, dongude = false, sonDokunus = 0, yavas = [], tur = 0, net = [1, 1];
  function dongu(an) {
    if (document.hidden) { dongude = false; return; }
    const bos = !Uzay.ucuyor() && Uzay.oturdu();
    // Boşta süzülürken saniyede 30 kare yeter
    if (bos && oynat && an - once < 30) { requestAnimationFrame(dongu); return; }
    const ara = an - once, dt = Math.min(Uzay.ucuyor() ? 0.25 : 0.05, Math.max(0, ara / 1000)); once = an; // uçuş yavaş ekranda da vaktinde biter
    // Akıcı değilse çözünürlüğü düşür. Uçuş ve durak ayrı tutulur: uçarken düşse de durakta görüntü netleşir
    const u = Uzay.ucuyor() ? 1 : 0;
    if (u !== tur) { tur = u; yavas = []; }
    if (ara < 400 && yavas.push(ara) === 14) { if (yavas.sort((x, y) => x - y)[7] > (u ? 27 : 60)) net[u] = Math.max(0.7, net[u] * 0.8); yavas = []; }
    Uzay.keskinlik(net[u]);
    const s = Uzay.kare(dt, oynat);
    if (sayi !== Uzay.govdeSayisi()) $('#hmi-sayi').textContent = sayi = Uzay.govdeSayisi();
    etiketCiz(s); kok.style.setProperty('--r', s.r.toFixed(3));
    // Hareket kapalıysa ya da 90 saniyedir dokunulmadıysa çizmeyi bırak
    if (bos && (!oynat || an - sonDokunus > 90000)) { dongude = false; return; }
    requestAnimationFrame(dongu);
  }
  function uyandir() {
    sonDokunus = performance.now();
    if (!dongude) { dongude = true; once = performance.now() - 16; requestAnimationFrame(dongu); }
  }

  function olc() {
    W = innerWidth; H = innerHeight;
    const st = getComputedStyle(kok), ust = parseFloat(st.getPropertyValue('--ust')), rota = parseFloat(st.getPropertyValue('--rota')), k = duraklar[2].getBoundingClientRect();
    dar = W < 900 && !matchMedia('(max-width:950px) and (max-height:700px) and (min-aspect-ratio:1/1)').matches;
    yer = dar ? { x: 10, y: ust - 4, w: W - 20, h: H * 0.4 - ust - 4 } : { x: k.right + 20, y: ust, w: W - k.right - 44, h: H - ust - rota - 6 };
    for (const e of Object.values(etiketler)) e.en = 0;
    Uzay.boyut({ w: W, h: H, yer }); uyandir();
  }

  function dugmeler() {
    kok.classList.toggle('duruk', !oynat);
    $('#oynat').setAttribute('aria-label', oynat ? (dil === 'en' ? 'Pause motion' : 'Hareketi durdur') : (dil === 'en' ? 'Resume motion' : 'Hareketi başlat'));
  }

  // ---------- Başlat ----------
  $('#dil').addEventListener('click', () => { dilSec(dil === 'tr' ? 'en' : 'tr'); if (kok.classList.contains('js')) uyandir(); });
  let ilk = new URLSearchParams(location.search).get('dil');
  if (!ilk) { try { ilk = localStorage.getItem('dil'); } catch (hata) { /* yok say */ } }

  // 3B açılamazsa ya da sonradan koparsa sayfa düz haliyle okunur
  const duzSayfa = () => { kok.classList.remove('js'); dongude = true; adimlar.flat().forEach(e => e.querySelector('button').setAttribute('aria-expanded', true)); };
  try { Uzay.baslat(tuval, Math.min(screen.width, screen.height) < 600); }
  catch (hata) { console.warn('3B sahne açılamadı, düz sayfa gösteriliyor.', hata); duzSayfa(); dilSec(ilk === 'en' ? 'en' : 'tr'); return; }
  net = [Uzay.keskinlik(), Uzay.keskinlik()];
  tuval.addEventListener('webglcontextlost', duzSayfa);

  const yillar = { universite: '2019', robo: '2022', simcotec: '2023', toyotetsu: '2025' };
  duraklar.forEach((e, d) => { if (yillar[e.id]) etiketKur('d-' + e.id, e.dataset.ad, e.dataset.adEn, 'hedef', { yil: yillar[e.id], git: () => git(d) }); });
  Uzay.TAKIM.forEach((k, i) => k.y.forEach(([, , tr, en], j) => { if (tr) etiketKur('t' + i + '-' + j, tr, en); }));

  adimlar.forEach((l, d) => l.forEach((e, a) => e.querySelector('button').addEventListener('click', () => git(d, a))));
  $('#yola').addEventListener('click', ileri); $('#ileri').addEventListener('click', ileri); $('#geri').addEventListener('click', geri);
  $('#oynat').addEventListener('click', () => { oynat = !oynat; dugmeler(); uyandir(); });
  addEventListener('click', o => {
    const b = o.target.closest('a[href^="#"]');
    if (!b || o.ctrlKey || o.metaKey || o.shiftKey) return;
    const d = duraklar.findIndex(e => '#' + e.id === b.getAttribute('href'));
    if (d >= 0) { o.preventDefault(); git(d); }
  });
  addEventListener('popstate', () => adrestenGit());

  // Metin ekrana sığmıyorsa aşağı ok önce metni kaydırır, sonuna gelince ilerler
  const kaydir = y => {
    const p = duraklar[konum.d], kalan = y > 0 ? p.scrollHeight - p.clientHeight - p.scrollTop : p.scrollTop;
    if (kalan < 3) return false;
    p.scrollBy({ top: y * p.clientHeight * 0.6, behavior: az.matches ? 'auto' : 'smooth' }); return true;
  };
  addEventListener('keydown', o => {
    if (o.ctrlKey || o.metaKey || o.altKey) return;
    const k = o.key;
    if (k === 'ArrowRight') ileri();
    else if (k === 'ArrowLeft') geri();
    else if (k === 'ArrowDown' || k === 'PageDown') { if (!kaydir(1)) ileri(); }
    else if (k === 'ArrowUp' || k === 'PageUp') { if (!kaydir(-1)) geri(); }
    else if (k === 'Home') git(0);
    else if (k === 'End') git(duraklar.length - 1);
    else return;
    o.preventDefault();
  });

  // Tekerlek: bir itiş bir adım. Uzun metnin üstündeyken önce metin kayar
  let birikim = 0, sonTeker = 0, kilit = 0;
  addEventListener('wheel', o => {
    if (o.ctrlKey) return;
    const an = performance.now(), p = o.target.closest && o.target.closest('.durak');
    if (p && p.scrollHeight > p.clientHeight + 2 && (o.deltaY > 0 ? p.scrollTop + p.clientHeight < p.scrollHeight - 2 : p.scrollTop > 2)) { kilit = an + 300; return; }
    if (an < kilit || Uzay.ucuyor()) { kilit = Math.max(kilit, an + 160); birikim = 0; return; }
    if (an - sonTeker > 400) birikim = 0;
    sonTeker = an; birikim += Math.abs(o.deltaY) > Math.abs(o.deltaX) ? o.deltaY : o.deltaX;
    if (Math.abs(birikim) > 45) { (birikim > 0 ? ileri : geri)(); birikim = 0; kilit = an + 500; }
  }, { passive: true });

  // Sürükle: etrafa bak. Dokunmatikte hızlı yatay kaydırma: ilerle ya da geri dön
  let tut = null;
  const birak = o => {
    if (!tut || tut.id !== o.pointerId) return;
    const dx = o.clientX - tut.x0, dy = o.clientY - tut.y0;
    if (o.type === 'pointerup' && o.pointerType !== 'mouse' && performance.now() - tut.t < 450 && Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6) (dx < 0 ? ileri : geri)();
    tut = null; tuval.classList.remove('tutuldu');
  };
  addEventListener('pointerdown', o => {
    if (o.button) return;
    tut = { id: o.pointerId, x: o.clientX, y: o.clientY, x0: o.clientX, y0: o.clientY, t: performance.now(), tuval: o.target === tuval };
    if (tut.tuval) { tuval.setPointerCapture(o.pointerId); tuval.classList.add('tutuldu'); }
  });
  addEventListener('pointerup', birak); addEventListener('pointercancel', birak);
  addEventListener('pointermove', o => {
    if (tut && tut.tuval && tut.id === o.pointerId) {
      if (!Uzay.ucuyor()) Uzay.bak(-(o.clientX - tut.x) * 0.22, (o.clientY - tut.y) * 0.16);
      tut.x = o.clientX; tut.y = o.clientY; uyandir();
    } else if (o.pointerType === 'mouse' && oynat) { Uzay.fareYeri(o.clientX / W * 2 - 1, o.clientY / H * 2 - 1); uyandir(); }
  }, { passive: true });

  addEventListener('resize', olc);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) uyandir(); });
  az.addEventListener('change', () => { oynat = !az.matches; dugmeler(); uyandir(); });

  dilSec(ilk === 'en' ? 'en' : 'tr');
  olc(); adrestenGit({ aninda: true });
  document.fonts.ready.then(olc);
})();
