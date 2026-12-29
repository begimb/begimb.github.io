// Simit Fırını oyun motoru: ekrandan bağımsız kurallar. Hem sayfa hem testler aynı dosyayı kullanır.
// Tepsi 8x8. Dolan sıra PISME hamle pişer, sonra s.alma hamle boyunca alınabilir; alınmazsa yanar ve s.komurAdet kadar kömür bırakır.
// Yan yana ya da kesişen dolu sıralar birlikte alınır: puan = hücre x 10 x sıra sayısı x ateş.
// Ateş: son alıştan en çok ATES hamle sonra yeniden alırsan büyür (en çok 5), her kademe +%10 puan.
// Altın simit (7. gün): alınırsa +100, yanarsa gider. Boş tepsi: +500.
// Sipariş (3. gün): istenen üründen yeterince alınca bonus. Müşteri sip.sabir hamle bekler; giderse ateş söner.
// Ödüllü video (yalnız uygulamada, www/reklam.js): ustayı bir kez daha çağırır, yeni tepsiye hediye (+2 geri alma) verir, bir geri alma daha verir.
// Dükkân: yalnız oyun içi para. Gün bitince, görevden, ödül yolundan ve artanlardan kazanılır; güç, görünüm ve pakete harcanır (dosyanın sonu).
(function (root) {
  const N = 8, PISME = 1, ALMA = 4, ATES = 4, ALTIN = 8, KOMUR = 9, BUYUK = 24;
  // [hücreler, ağırlık, ürün rengi]
  const SEKIL = [
    [[[0, 0]], 2, 1], [[[0, 0], [0, 1]], 4, 2], [[[0, 0], [1, 0]], 4, 2],
    [[[0, 0], [0, 1], [0, 2]], 6, 3], [[[0, 0], [1, 0], [2, 0]], 6, 3],
    [[[0, 0], [0, 1], [0, 2], [0, 3]], 5, 4], [[[0, 0], [1, 0], [2, 0], [3, 0]], 5, 4],
    [[[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], 2, 5], [[[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], 2, 5],
    [[[0, 0], [0, 1], [1, 0], [1, 1]], 6, 1], [[[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], 3, 5], [[[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]], 3, 5],
    [[[0, 0], [1, 0], [1, 1]], 4, 2], [[[0, 0], [0, 1], [1, 0]], 4, 2], [[[0, 0], [0, 1], [1, 1]], 4, 2], [[[0, 1], [1, 0], [1, 1]], 4, 2],
    [[[0, 0], [1, 0], [2, 0], [2, 1]], 3, 3], [[[0, 1], [1, 1], [2, 0], [2, 1]], 3, 3], [[[0, 0], [0, 1], [0, 2], [1, 0]], 3, 3], [[[0, 0], [1, 0], [1, 1], [1, 2]], 3, 3],
    [[[0, 0], [0, 1], [0, 2], [1, 1]], 3, 4], [[[0, 1], [1, 0], [1, 1], [1, 2]], 3, 4], [[[0, 1], [0, 2], [1, 0], [1, 1]], 2, 1], [[[0, 0], [0, 1], [1, 1], [1, 2]], 2, 1],
    // BUYUK'ten sonrası yalnız s.buyuk > 0 iken dağıtılır (s.buyuk: ağırlık çarpanı, 0-1). Sıra kayıtlarda saklandığı için yeni şekil hep sona eklenir.
    [[[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], 3, 1], [[[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]], 2, 5],
    [[[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], 2, 3], [[[0, 2], [1, 2], [2, 0], [2, 1], [2, 2]], 2, 3], [[[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]], 2, 4], [[[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], 2, 4]
  ];
  const rast = s => { s.tohum = (s.tohum + 0x6D2B79F5) | 0; let t = Math.imul(s.tohum ^ s.tohum >>> 15, 1 | s.tohum); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const huc = id => Array.from({ length: N }, (_, i) => id < N ? id * N + i : i * N + id - N); // 0-7 satır, 8-15 sütun
  const komsu = (a, b) => (a < N) !== (b < N) || Math.abs(a - b) === 1;

  function sigar(s, p, r, c) { return SEKIL[p][0].every(([y, x]) => { const Y = r + y, X = c + x; return Y >= 0 && X >= 0 && Y < N && X < N && !s.t[Y * N + X]; }); }
  function yerler(s, p) { const o = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (sigar(s, p, r, c)) o.push([r, c]); return o; }
  function sec(s, liste) { const ag = i => SEKIL[i][1] * (i < BUYUK ? 1 : s.buyuk); let top = 0; for (const i of liste) top += ag(i); let k = rast(s) * top; for (const i of liste) if ((k -= ag(i)) < 0) return i; return liste[0]; }
  // Parça bir sırayı tamamlıyor mu?
  function tamamlar(s, p) {
    return yerler(s, p).some(([r, c]) => { const e = new Set(SEKIL[p][0].map(([y, x]) => (r + y) * N + c + x)); for (let id = 0; id < 2 * N; id++) if (!(id in s.pis) && huc(id).every(i => s.t[i] || e.has(i))) return true; return false; });
  }
  // Üç parça bir sırayla tepsiye sığıyor mu? Yolda bir sıra dolarsa o da olur: pişen sıra yer açacak.
  function sirayla(s, el) {
    let butce = 600;
    const dene = (t, kalanlar) => kalanlar.some((p, k) => {
      const dolular = [...Array(2 * N).keys()].filter(id => huc(id).every(i => t[i])).length;
      return yerler({ t }, p).some(([r, c]) => {
        if (kalanlar.length === 1) return true; if (--butce < 0) return false;
        const y = t.slice(); SEKIL[p][0].forEach(([a, b]) => y[(r + a) * N + c + b] = 1);
        return [...Array(2 * N).keys()].filter(id => huc(id).every(i => y[i])).length > dolular || dene(y, kalanlar.filter((_, i) => i !== k));
      });
    });
    return dene(s.t, el);
  }
  // Akıllı hamur: uzun süre boş geçmesin diye bir parça çoğu zaman bir sırayı tamamlar; tepsi dolunca küçük parçalar artar.
  function dagit(s) {
    const hepsi = SEKIL.map((_, i) => i).filter(i => s.buyuk || i < BUYUK), dolu = s.t.filter(Boolean).length / (N * N), kucuk = hepsi.filter(i => SEKIL[i][0].length <= 3);
    for (let d = 0; d < 6; d++) { // üçü birden sığmayan el haksızlık: yeniden çekilir
      s.el = [0, 1, 2].map(() => sec(s, dolu > .6 && rast(s) < .4 ? kucuk : hepsi));
      if (rast(s) < s.yardim) { const u = hepsi.filter(p => tamamlar(s, p)); if (u.length) s.el[Math.floor(rast(s) * 3)] = sec(s, u); }
      if (sirayla(s, s.el)) break;
    }
    s.alt = s.altin && ++s.altSay % 4 === 0 ? Math.floor(rast(s) * 3) : null;
    if (!s.el.some(p => yerler(s, p).length)) { const u = hepsi.filter(p => yerler(s, p).length); if (u.length) s.el[Math.floor(rast(s) * 3)] = sec(s, u); }
  }

  // Gün ayarı: her 5. gün yoğun, ertesi gün rahat. gun=0 sonsuz mod. sabirK: müşteri istediği ürün başına kaç hamle bekler.
  const Z = { hedef: 100, komur: 0, yardim: 0 }, KAPALI = new Set(), kapali = ad => KAPALI.has(ad);
  function gunAyar(g) {
    if (!g) return { hedef: Infinity, komur: 0, zor: false, siparis: true, altin: true, komurAdet: 3, ...sonsuzAyar(0) };
    if (g < 0) return { hedef: 4900, komur: 10, zor: false, alma: 3, siparis: true, altin: true, yardim: .25, buyuk: 0, komurAdet: 3, sabirK: 2.2 }; // günün tepsisi
    const zor = g % 5 === 0, nefes = g > 5 && g % 5 === 1;
    let h = Z.hedef / 100 * (g < 3 ? 800 * g - 400 : 2400 + 650 * Math.min(g - 3, 3) + 10 * Math.max(0, Math.min(g, 30) - 6)); // 30. günden sonra hedef sabit. Z: uzaktan ayar (dosyanın sonu), varsayılanı hiçbir şeyi değiştirmez
    if (zor) h *= 1.5;
    return { hedef: Math.round(h / 50) * 50, komur: g < 3 ? 0 : Math.max(0, Math.min(8, g + 2) + (zor ? 4 : 0) + Z.komur), zor, alma: g < 4 ? 4 : 3, siparis: g >= 3, altin: g >= 7, yardim: g < 3 ? .8 : (zor ? .2 : .25) + Z.yardim / 100, buyuk: g < 8 || nefes ? 0 : Math.min(1, (g - 5) / 12), komurAdet: g < 12 ? 3 : 4, sabirK: Math.max(1.6, 3.2 - g * .08) };
  }
  // Sonsuz modda fırın puanla kızışır
  const sonsuzAyar = p => ({ alma: p < 3000 ? 4 : 3, buyuk: p < 2000 ? 0 : Math.min(1, p / 6000), yardim: .4 - .35 * Math.min(1, p / 10000), sabirK: 2 - .8 * Math.min(1, p / 10000) });
  function kizis(s, olay) {
    if (s.gun) return; const { alma, ...a } = sonsuzAyar(s.puan); Object.assign(s, a);
    if (alma < s.alma && !Object.values(s.pis).some(t => t >= PISME)) { s.alma = alma; olay.push({ tur: 'kizdi' }); } // hazır sıra varken süre kısalmaz: göz önünde aniden yanmasın
  }
  function yeni(gun, tohum, a = gunAyar(gun)) {
    const s = { t: Array(N * N).fill(0), pis: {}, el: [], tohum: tohum | 0, puan: 0, hamle: 0, gun, hedef: a.hedef, zor: a.zor, zincir: 0, sira: 0, yanan: 0, usta: 1, geri: 1, v: 3, alma: a.alma, yardim: a.yardim, altin: a.altin, altSay: 0, alt: null, ates: 0, sonAl: -99, sip: null, sipBit: 0, kacan: 0, buyuk: a.buyuk, komurAdet: a.komurAdet, sabirK: a.sabirK };
    if (a.siparis) siparis(s);
    for (let k = 0; k < a.komur;) { const i = Math.floor(rast(s) * N * N); if (!s.t[i]) { s.t[i] = KOMUR; k++; } }
    if (gun === 1) { // öğretici: ilk parça tam boşluğa oturur
      [0, 1, 2, 6, 7].forEach((c, i) => s.t[4 * N + c] = [3, 3, 3, 2, 2][i]);
      [0, 1, 5, 6, 7].forEach((c, i) => s.t[5 * N + c] = [2, 2, 3, 3, 3][i]);
      s.t[7 * N + 3] = s.t[7 * N + 4] = 1; // çift sıra çıkınca tepsi boşalıp gün iki hamlede bitmesin
      s.el = [3, 3, 9];
    } else dagit(s);
    return s;
  }
  function siparis(s) { const n = Math.min(14, 6 + 2 * s.sipBit), sabir = Math.round(n * (s.sabirK ?? 2)); s.sip = { r: 1 + Math.floor(rast(s) * 5), n, kalan: n, sabir, sabirMax: sabir }; }
  const durum = t => t < PISME ? 'pisiyor' : 'hazir';
  const kalan = (s, id) => s.pis[id] < PISME ? PISME - s.pis[id] : PISME + s.alma - s.pis[id];

  function ilerlet(s, olay) {
    for (const id of Object.keys(s.pis)) if (!(id in s.pis)) continue; // bu turda yanan sırayla birlikte bozuldu
    else if (++s.pis[id] >= PISME + s.alma) {
      const h = huc(+id), kom = s.komurAdet === 4 ? [1, 3, 4, 6] : [1, 4, 6]; delete s.pis[id]; s.yanan++;
      h.forEach((i, k) => s.t[i] = kom.includes(k) ? KOMUR : 0);
      olay.push({ tur: 'yandi', id: +id, h });
      for (const d of Object.keys(s.pis)) if (huc(+d).some(i => !s.t[i])) delete s.pis[d];
    } else if (s.pis[id] === PISME) olay.push({ tur: 'hazir', id: +id });
  }
  function doluBul(s, olay) { for (let id = 0; id < 2 * N; id++) if (!(id in s.pis) && huc(id).every(i => s.t[i])) { s.pis[id] = 0; olay.push({ tur: 'doldu', id }); } }
  // Hiçbir parça sığmıyor ama fırında sıra varsa beklenir: pişen sıra kendiliğinden hazır olur, oyuncu haksız yere kaybetmez.
  function bekle(s, olay) {
    while (!s.el.some(p => p != null && yerler(s, p).length) && Object.keys(s.pis).length && !Object.values(s.pis).some(t => t >= PISME)) { olay.push({ tur: 'bekle' }); ilerlet(s, olay); }
  }
  function koy(s, k, r, c) {
    const p = s.el[k]; if (p == null || s.hamle >= s.sinir || !sigar(s, p, r, c)) return null; // sinir yalnız meydan okumada var
    const olay = [], [h, , renk] = SEKIL[p];
    h.forEach(([y, x]) => s.t[(r + y) * N + c + x] = renk);
    if (s.alt === k) { s.t[(r + h[0][0]) * N + c + h[0][1]] = ALTIN; s.alt = null; }
    s.el[k] = null; s.hamle++; s.puan += h.length;
    ilerlet(s, olay); doluBul(s, olay);
    if (s.sip?.sabir && !--s.sip.sabir) { olay.push({ tur: 'kacti', r: s.sip.r }); s.kacan = (s.kacan || 0) + 1; s.ates = 0; s.sonAl = -99; siparis(s); }
    kizis(s, olay);
    if (s.el.every(x => x == null)) { dagit(s); olay.push({ tur: 'dagit' }); }
    bekle(s, olay);
    return olay;
  }
  function grup(s, id) {
    const g = new Set([id]), q = [id], hep = Object.keys(s.pis).map(Number);
    while (q.length) { const a = q.pop(); for (const b of hep) if (!g.has(b) && komsu(a, b)) { g.add(b); q.push(b); } }
    return [...g];
  }
  function al(s, id) {
    if (!(id in s.pis) || s.pis[id] < PISME) return null;
    const g = grup(s, id), h = [...new Set(g.flatMap(huc))], altin = h.filter(i => s.t[i] === ALTIN).length;
    s.ates = s.hamle - s.sonAl <= ATES ? Math.min(5, s.ates + 1) : 1; s.sonAl = s.hamle;
    const puan = Math.round(h.length * g.length * (9 + s.ates)) + altin * 100;
    g.forEach(i => delete s.pis[i]);
    const renk = h.map(i => s.t[i]); h.forEach(i => s.t[i] = 0);
    s.puan += puan; s.sira += g.length; s.zincir = Math.max(s.zincir, g.length);
    const olay = [{ tur: 'alindi', g, h, renk, puan, altin, kat: g.length, ates: s.ates }];
    if (s.sip && (s.sip.kalan -= renk.filter(r => r === s.sip.r || r === ALTIN).length) <= 0) { const odul = 100 + 25 * s.sip.n; s.puan += odul; s.sipBit++; olay.push({ tur: 'siparis', puan: odul, r: s.sip.r }); siparis(s); }
    if (s.t.every(v => !v)) { s.puan += 500; olay.push({ tur: 'temiz', puan: 500 }); }
    kizis(s, olay);
    bekle(s, olay);
    return olay;
  }
  // 4. günden beri komşu fırınla yarış (Püskül'deki gibi): komşu her hamlede 90 puanlık yol alır. Yalnız yarıştır; günün kazanılıp kaybedilmesini değiştirmez.
  const komsu_yarisi = s => { if (!(s.gun > 3)) return null; const P = Math.round(s.hedef / 90); return { oran: Math.min(1, s.hamle / P), bitti: s.hamle >= P }; };
  const bitti = s => s.sinir ? !Object.keys(s.pis).length && (s.hamle >= s.sinir || !s.el.some(p => p != null && yerler(s, p).length)) ? 'meydan' : null : s.puan >= s.hedef ? 'kazandi' : !Object.keys(s.pis).length && !s.el.some(p => p != null && yerler(s, p).length) ? 'kaybetti' : null;
  // 1 yıldız: gün bitti. +1: hiç yakmadın. +1: büyük zincir (ilk günler 3, sonra 4 sıra birden).
  const zincirHedef = g => g > 0 && g < 4 ? 3 : 4, yildiz = s => 1 + !s.yanan + (s.zincir >= zincirHedef(s.gun));
  // Tepside bir kez (dükkândan alınan usta hakkı tazeler): kömürler ve en dolu 3 satır temizlenir, yeni parçalar gelir.
  // Hak bitince ödüllü videoyla (video = true) tepsi başına bir kez daha gelir; meydan okumada gelmez.
  const ustaVideo = s => !s.sinir && !s.usta && s.ustaV !== 0;
  function usta(s, video) {
    if (video ? !ustaVideo(s) : !s.usta) return null; if (video) s.ustaV = 0; else s.usta = 0;
    const dolu = [...Array(N).keys()].sort((a, b) => huc(b).filter(i => s.t[i]).length - huc(a).filter(i => s.t[i]).length).slice(0, 3);
    const h = [...new Set([...dolu.flatMap(huc), ...s.t.keys()].filter((i, k) => s.t[i] && (k < 3 * N || s.t[i] === KOMUR)))];
    const alt = s.alt; h.forEach(i => s.t[i] = 0); s.pis = {}; dagit(s); if (alt != null) s.alt = alt; // eldeki altın hamur usta gelince kaybolmaz
    return h;
  }
  // Video hediyesi (yeni tepside): HEDIYE_GERI kadar geri alma hakkı daha. Seri ödülünün üstüne eklenir, altın simide dokunmaz.
  const HEDIYE_GERI = 2;
  function hediye(s) { s.geri = (s.geri ?? 1) + HEDIYE_GERI; }
  // ---- Dükkân: yalnız oyun içi para (gerçek para yok). m: kayıt { para, env: güç stoğu, sahip: alınan görünümler, tak: takılı görünüm, fg: fırsatın alındığı gün } ----
  // k: guc (harcanır), araba / simit / sapka (bir kez alınır), paket (ic: içindeki güçler). f: fiyat. e: yeni | pop etiketi
  const URUN = {
    geri: { k: 'guc', f: 40 }, altin: { k: 'guc', f: 45 }, eldiven: { k: 'guc', f: 50, e: 'pop' }, supurge: { k: 'guc', f: 60 }, usta: { k: 'guc', f: 120 },
    turkuaz: { k: 'araba', f: 150, e: 'pop' }, mor: { k: 'araba', f: 220, e: 'yeni' }, corek: { k: 'simit', f: 120 }, seker: { k: 'simit', f: 200, e: 'yeni' },
    kasket: { k: 'sapka', f: 100 }, bandana: { k: 'sapka', f: 160, e: 'yeni' }, tac: { k: 'sapka', yol: 36 }, // taç satılmaz: ödül yolundan çıkar
    cirak: { k: 'paket', f: 150, ic: { geri: 2, supurge: 1, eldiven: 1 } }, kalfa: { k: 'paket', f: 260, e: 'pop', ic: { usta: 1, supurge: 2, altin: 2 } }, bayram: { k: 'paket', f: 390, ic: { geri: 2, altin: 2, eldiven: 2, supurge: 2, usta: 1 } }
  };
  // Kazanç: biten gün puan/100 + yeni yıldız başına 10; sonsuz mod puan/200; bitmeyen gün ödemez. tekrar: geçilmiş gün yeniden oynanıyorsa yalnız yeni yıldız öder (kolay günle para kasılmasın)
  const kazanc = (s, yy = 0, tekrar = false) => bitti(s) === 'kazandi' ? (tekrar ? 0 : Math.round(s.puan / 100)) + 10 * yy : s.gun ? 0 : Math.round(s.puan / 200);
  // Günün fırsatı: tarihe göre herkese aynı ürün, %30 indirimli, günde bir kez. Paket ve alınmış görünüm fırsat olmaz.
  function firsat(tarih, m) { if (kapali('firsat')) return; const a = Object.keys(URUN).filter(id => URUN[id].f && URUN[id].k !== 'paket'), b = (Math.imul(+tarih | 0, 0x9E3779B1) >>> 8) % a.length; for (let k = 0; k < a.length; k++) { const id = a[(b + k) % a.length]; if (!m.sahip?.[id]) return id; } } // tam listeden seçilir: başka görünüm alınınca günün fırsatı değişmez
  const fiyat = (id, tarih, m) => !URUN[id] ? Infinity : m.fg !== tarih && firsat(tarih, m) === id ? Math.round(URUN[id].f * .7 / 5) * 5 : URUN[id].f; // ürün yoksa (fırsat kapalıyken sorulan fırsat fiyatı) hiçbir para yetmez
  function satinAl(m, id, tarih) {
    const u = URUN[id]; m.env = m.env || {}; m.sahip = m.sahip || {}; m.tak = m.tak || {}; if (!u || !u.f || m.sahip[id]) return null;
    const f = fiyat(id, tarih, m); if (!(m.para >= f)) return null; m.para -= f; if (f < u.f) m.fg = tarih;
    if (u.k === 'guc' || u.k === 'paket') for (const [q, n] of Object.entries(u.ic || { [id]: 1 })) m.env[q] = (m.env[q] || 0) + n; else { m.sahip[id] = 1; m.tak[u.k] = id; }
    return { f };
  }
  const tak = (m, id) => m.sahip?.[id] ? (m.tak[URUN[id].k] = id, true) : false;
  // Güçler: işe yaramayacaksa null döner, stok harcanmaz
  function guc(s, id) {
    if (id === 'supurge') { const h = [...s.t.keys()].filter(i => s.t[i] === KOMUR); if (!h.length) return null; h.forEach(i => s.t[i] = 0); for (const d of Object.keys(s.pis)) if (huc(+d).some(i => !s.t[i])) delete s.pis[d]; return { tur: 'supur', h }; }
    if (id === 'eldiven') { const g = Object.keys(s.pis).map(Number).filter(d => s.pis[d] > PISME); if (!g.length) return null; g.forEach(d => s.pis[d] = PISME); return { tur: 'eldiven', g }; } // yanma süresi başa döner
    if (id === 'altin') { const k = s.el.findIndex(p => p != null); if (s.alt != null || k < 0) return null; s.alt = k; return { tur: 'altinHamur', k }; }
    if (id === 'geri' || id === 'usta') { if (s[id] ?? 1) return null; s[id] = 1; return { tur: id }; }
    return null;
  }
  function kullan(m, s, id) { if (!(m.env?.[id] > 0)) return null; const o = guc(s, id); if (o) m.env[id]--; return o; }
  // ---- Günlük görevler: her gün 3 görev, tarihe göre herkese aynı. [sayaç, hedef, ödül, en erken gün] ----
  // sat: alınan sıra, cok: birden çok sırayı birlikte alma, sip: sipariş, alt: altın simit, gun: biten tepsi, yanmaz: yakmadan biten tepsi, ates: ateşi 3. kademeye çıkarma
  const GOREV = [['sat', 12, 30, 1], ['sat', 20, 45, 4], ['cok', 2, 25, 1], ['cok', 4, 40, 4], ['sip', 3, 35, 3], ['sip', 5, 50, 6], ['alt', 2, 30, 7], ['gun', 1, 25, 1], ['gun', 2, 45, 1], ['yanmaz', 1, 40, 1], ['ates', 1, 35, 3]];
  function gorevler(tarih, gun) {
    const r = { tohum: +tarih | 0 }, a = GOREV.filter(q => gun >= q[3]), o = [];
    while (o.length < 3) { const [k, n, odul] = a[Math.floor(rast(r) * a.length)]; if (!o.some(q => q.k === k)) o.push({ k, n, odul }); }
    return o;
  }
  // m.gv: { t: tarih, g: o günkü gün (görevler gün içinde değişmesin), say: sayaçlar, al: alınan ödüller }
  function gorevBak(m, tarih) { if (m.gv?.t !== tarih) m.gv = { t: tarih, g: m.gun || 1, say: {}, al: {} }; return gorevler(tarih, m.gv.g).map((q, i) => ({ ...q, v: Math.min(q.n, m.gv.say[q.k] || 0), al: !!m.gv.al[i] })); }
  // Sayaç artar; bu artışla tamamlanan görevlerin sırası döner
  function gorevSay(m, tarih, k, n = 1) { const once = gorevBak(m, tarih); if (n > 0) m.gv.say[k] = (m.gv.say[k] || 0) + n; return gorevBak(m, tarih).flatMap((q, i) => q.v >= q.n && once[i].v < q.n ? [i] : []); }
  function gorevAl(m, i) { const q = m.gv && gorevBak(m, m.gv.t)[i]; if (!q || q.al || q.v < q.n) return 0; m.gv.al[i] = 1; m.para = (m.para || 0) + q.odul; return q.odul; }
  // ---- Seri ödülü: üst üste biten günler tepsiye bedava güçle başlatır. 2: altın hamur, 4: iki geri alma, 6: kömürün yarısı süpürülmüş ----
  const SERI = [2, 4, 6], seriKat = seri => SERI.filter(n => seri >= n).length;
  const yariSupur = s => [...s.t.keys()].filter(i => s.t[i] === KOMUR).forEach((i, n) => { if (n % 2 === 0) s.t[i] = 0; });
  function seriBasla(s, seri) {
    const k = seriKat(seri); if (k >= 1) s.alt = 0; if (k >= 2) s.geri = 2;
    if (k >= 3) yariSupur(s);
    return k;
  }
  // ---- Kaybedene yardım: aynı günü üst üste iki kez kaybedene kömürün yarısı süpürülür ve sıra tamamlayan hamur daha sık gelir; üçüncüden sonra büyük hamur da gelmez. Hedef ve kurallar değişmez.
  // Ölçüm (bot, sabırlı/dalgın kayıp %): 10. gün 44/74, yardımla 24/57 ve 23/42; 20. gün 66/85, yardımla 42/74 ve 16/48 ----
  const destekKat = kayip => kayip >= 3 ? 2 : kayip >= 2 ? 1 : 0;
  function destek(s, kayip) { const k = destekKat(kayip); if (k) { yariSupur(s); s.yardim = Math.max(s.yardim, k > 1 ? .8 : .5); s.buyuk = k > 1 ? 0 : s.buyuk / 2; } return k; }
  // ---- Ödül yolu: toplanan yıldızla açılan basamaklar. sus: dükkân süsü (kendiliğinden açılır), para / env / tak: bir kez alınır ----
  const YOL = [{ y: 3, sus: 0 }, { y: 5, para: 40 }, { y: 8, sus: 1 }, { y: 11, env: { supurge: 1 } }, { y: 14, sus: 2 }, { y: 17, para: 80 }, { y: 21, sus: 3 }, { y: 25, env: { usta: 1, altin: 1 } }, { y: 30, sus: 4 }, { y: 36, tak: 'tac' }, { y: 42, sus: 5 }, { y: 50, para: 300 }];
  const yolVar = (m, i) => YOL[i] && YOL[i].sus == null && (m.yil || 0) >= YOL[i].y && !m.yolA?.[i];
  function yolAl(m, i) {
    if (!yolVar(m, i)) return null; const q = YOL[i]; (m.yolA = m.yolA || {})[i] = 1; m.env = m.env || {}; m.sahip = m.sahip || {}; m.tak = m.tak || {};
    if (q.para) m.para = (m.para || 0) + q.para; for (const [k, n] of Object.entries(q.env || {})) m.env[k] = (m.env[k] || 0) + n; if (q.tak) { m.sahip[q.tak] = 1; m.tak[URUN[q.tak].k] = q.tak; }
    return q;
  }
  const yolBekleyen = m => YOL.filter((_, i) => yolVar(m, i)).length;
  // ---- Artanlar: gün bitince fırında kalan sıra (4), canlı ateş kademesi (2) ve kullanılmayan geri alma (5) paraya döner ----
  function artan(s) {
    if (bitti(s) !== 'kazandi') return { sira: 0, ates: 0, geri: 0, para: 0 };
    const sira = Object.keys(s.pis).length, ates = s.ates >= 2 && s.hamle - s.sonAl <= ATES ? s.ates : 0, geri = s.geri ?? 1;
    return { sira, ates, geri, para: sira * 4 + ates * 2 + geri * 5 };
  }
  // Eski kayıt (v2): sıra 2 hamlede pişip bir hamle az beklerdi. Toplam süre aynı kaldığı için sayaçlar geçerli, yalnız bekleme payı uzar.
  function guncelle(s) { if (s && s.v === 2) { s.v = 3; s.alma++; } return s && s.v === 3 ? s : null; }
  // ---- Meydan Okuma: herkes aynı tepside HAMLE hamle oynar, en çok puanı toplayan önde. Ortak kurallar (kıyas, rakip, ödül): www/meydan.js ----
  // Hedef ve yıldız yok. Tepsi dolarsa oyun erken biter, puan kalır. Son hamleden sonra fırındaki sıralar pişer ve kendiliğinden toplanır. AYAR sabittir: uzaktan ayar ve oyuncunun günü etkilemez.
  // Puan 200-1000: 200 + fırın puanı x PAY. MODEL (gerçek oyuncu azken gösterilen tahmin, bilgisayar rakibin puanı) `node scripts/bot.js 300 meydan` ölçümünden:
  // dalgın bot (%25 rastgele hamle, sipariş kovalamaz) ortalama 550, sapma 108; gerçek oyuncu biraz altında sayıldı. Sabırlı bot 582, kusursuz 617, zincir planlayan güçlü bot ~750 (tavana %5'i değer).
  const MEYDAN = { GUN: -2, HAMLE: 30, PAY: .16, KAY: 40000000, MODEL: { ort: 530, ss: 100 }, AYAR: { hedef: Infinity, komur: 4, zor: false, alma: 3, siparis: true, altin: true, yardim: .35, buyuk: 0, komurAdet: 3, sabirK: 2.2 } };
  const meydanYeni = b => Object.assign(yeni(MEYDAN.GUN, b + MEYDAN.KAY, MEYDAN.AYAR), { sinir: MEYDAN.HAMLE, usta: 0, geri: 0 });
  const meydanPuan = s => Math.min(1000, 200 + Math.round(s.puan * MEYDAN.PAY));
  // Hamleler bittiyse toplanacak sıradaki sıra, kalmadıysa ya da hamle varsa null
  function meydanTopla(s) { if (!(s.hamle >= s.sinir)) return null; s.el = [null, null, null]; for (const id in s.pis) s.pis[id] = PISME; const id = Object.keys(s.pis)[0]; return id == null ? null : +id; }
  // Kayıttan gelen yarım meydan tepsisi: s.mo { tur: 'tek' | 'rakip', b: tahta no, don: dönülecek gün, rakip }
  const meydanGecerli = s => { const m = s.mo; return s.gun === MEYDAN.GUN && s.sinir === MEYDAN.HAMLE && !!m && Number.isInteger(m.b) && Number.isInteger(m.don) && (m.tur === 'tek' || m.tur === 'rakip' && !!m.rakip && Number.isInteger(m.rakip.p)); };
  // ---- Bildirimle geri çağırma: sunucu yok, yalnız telefonda zamanlanan hatırlatma. m.bil: 1 açık, 0 kapalı, yoksa henüz sorulmadı ----
  // Yarın 19:00 görev hatırlatması; günün tepsisi serisi (m.gs) 2+ ve bugün oynandıysa (m.gt) onun yerine 20:30 seri hatırlatması; 3. gün 19:00 tek "özledik". Günde en çok bir, 22:00-09:00 arası hiç.
  const BILDIRIM = { gorev: [19, 0], seri: [20, 30], ozledik: [19, 0] }, tarihNo = ms => { const d = new Date(ms); return String(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()); };
  function bildirimPlan(m, simdi) {
    if (m.bil !== 1 || kapali('bildirim')) return [];
    const an = (gun, tur) => { const d = new Date(simdi); d.setDate(d.getDate() + gun); d.setHours(...BILDIRIM[tur], 0, 0); return d.getTime(); }, seri = m.gs >= 2 && m.gt === tarihNo(simdi);
    return [seri ? { id: 102, at: an(1, 'seri'), tur: 'seri', n: m.gs } : { id: 101, at: an(1, 'gorev'), tur: 'gorev' }, { id: 103, at: an(3, 'ozledik'), tur: 'ozledik' }]
      .filter(q => { const h = new Date(q.at).getHours(); return q.at > simdi && h >= 9 && h < 22; });
  }
  // İzin kartı: ilk kez, "şimdi değil" denirse 7 gün sonra bir kez daha. m.bilS: kaç kez soruldu, m.bilT: son sorulduğu an
  const bildirimSor = (m, simdi) => m.bil == null && (!m.bilS || m.bilS === 1 && simdi - m.bilT >= 7 * 864e5);
  // ---- Geri dönüş: 3 gün ve daha uzun ara verip dönene para; 14 günde en çok bir kez. m.son: son açılış anı (saat geri alınsa da geri gitmez), m.dnT: son ödül anı ----
  // Ayrılırken canlı olan günün tepsisi serisi (son tepsi, son açılış günü ya da bir önceki gün) kopmasın diye son tepsi dün sayılır.
  const DONUS = { gun: 3, para: 150, ara: 14 };
  function donus(m, simdi) {
    const eski = m.son || 0; m.son = Math.max(eski, simdi); if (kapali('donus') || !eski || simdi - eski < DONUS.gun * 864e5 || m.dnT && simdi - m.dnT < DONUS.ara * 864e5) return null;
    m.dnT = simdi; m.para = (m.para || 0) + DONUS.para; const dun = ms => { const d = new Date(ms); d.setDate(d.getDate() - 1); return tarihNo(d.getTime()); };
    const seri = m.gs > 0 && (m.gt === tarihNo(eski) || m.gt === dun(eski)) ? m.gs : 0; if (seri) m.gt = dun(simdi);
    return { para: DONUS.para, seri };
  }
  // ---- Mağaza puanı: sistemin kendi puan penceresi yalnız iyi bir andan sonra istenir. m.og: oynanan ayrı takvim günü, m.ogT: son sayılan gün, m.puS: kaç kez istendi, m.puT: son istendiği an ----
  // İyi an: yildiz yıldızla kazanılan gün; gun. gün geçilmiş, takvim ayrı günde oynanmış. En çok kez kere, aralarında en az ara gün. Kaybedilen ya da bitmemiş günde asla.
  const PUAN = { yildiz: 3, gun: 5, takvim: 3, kez: 3, ara: 30 };
  function oynaGun(m, simdi) { const t = tarihNo(simdi); if (!(m.ogT >= t)) { m.ogT = t; m.og = (m.og || 0) + 1; } } // saat geri alınırsa sayı artmaz
  const puanSor = (m, simdi, s) => !kapali('puan') && !!s && bitti(s) === 'kazandi' && yildiz(s) >= PUAN.yildiz && m.gun > PUAN.gun && (m.og || 0) >= PUAN.takvim && (m.puS || 0) < PUAN.kez && (!m.puT || simdi - m.puT >= PUAN.ara * 864e5);
  function puanSoruldu(m, simdi) { m.puS = (m.puS || 0) + 1; m.puT = simdi; }
  // ---- Uzaktan ayar: sitedeki ayar.json sürüm çıkarmadan zorluğu, fiyatı, ödülü, puan isteme eşiğini değiştirir ve bir özelliği acilen kapatır ----
  // Dosya güvensiz girdidir: yalnız bilinen alanlar, yalnız sınır içindeki tam sayılar alınır; sınır dışı ya da bozuk değer yok sayılır (koddaki değer kalır).
  // zorluk.hedef: hedef puan yüzdesi; komur: başlangıç kömürüne ek; yardim: sıra tamamlayan hamur olasılığına ek (yüzde puan). gorev: görev ödülü yüzdesi. seri: seri ödülü eşikleri.
  const AYAR_V = 1, AYAR_KAPALI = ['puan', 'donus', 'firsat', 'bildirim', 'olcum', 'hata', 'tasi', 'meydan'];
  const AYAR_SINIR = { zorluk: { hedef: [60, 130], komur: [-4, 2], yardim: [-10, 30] }, donus: { gun: [2, 14], para: [0, 500], ara: [7, 60] }, puan: { yildiz: [2, 3], gun: [2, 30], takvim: [1, 14] } };
  const AYAR_HEDEF = { zorluk: Z, donus: DONUS, puan: PUAN }, sayi = (v, [a, b]) => Number.isSafeInteger(v) && v >= a && v <= b, kendi = (o, k) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.prototype.hasOwnProperty.call(o, k);
  const AYAR_0 = { fiyat: Object.fromEntries(Object.entries(URUN).filter(q => q[1].f).map(([id, u]) => [id, u.f])), gorev: GOREV.map(q => q[2]), seri: [...SERI], ...Object.fromEntries(Object.entries(AYAR_HEDEF).map(([k, o]) => [k, { ...o }])) };
  // Temiz ayarı döndürür; dosya nesne değilse ya da sürümü tanınmıyorsa null (eski ayar kalır)
  function ayarDogrula(ham) {
    if (!kendi(ham, 'v') || !sayi(ham.v, [1, AYAR_V])) return null;
    const a = { v: ham.v };
    for (const [grup, sinir] of Object.entries(AYAR_SINIR)) for (const [k, s] of Object.entries(sinir)) if (kendi(ham[grup], k) && sayi(ham[grup][k], s)) (a[grup] = a[grup] || {})[k] = ham[grup][k];
    for (const [id, f] of Object.entries(AYAR_0.fiyat)) if (kendi(ham.fiyat, id) && sayi(ham.fiyat[id], [Math.ceil(f / 2), f * 2])) (a.fiyat = a.fiyat || {})[id] = ham.fiyat[id];
    if (sayi(ham.gorev, [50, 200])) a.gorev = ham.gorev;
    if (Array.isArray(ham.seri) && ham.seri.length === 3 && ham.seri.every((n, i) => sayi(n, [1, 14]) && (!i || n > ham.seri[i - 1]))) a.seri = [...ham.seri];
    a.kapali = Array.isArray(ham.kapali) ? AYAR_KAPALI.filter(k => ham.kapali.includes(k)) : [];
    return a;
  }
  // Önce koddaki değerlere döner, sonra temiz ayarı uygular: iki kez çağırmak birikmez. Geçersiz dosyada koddaki değerler kalır.
  function ayarla(ham) {
    const a = ayarDogrula(ham) || { v: AYAR_V, kapali: [] };
    for (const [k, o] of Object.entries(AYAR_HEDEF)) Object.assign(o, AYAR_0[k], a[k]);
    for (const [id, f] of Object.entries(AYAR_0.fiyat)) URUN[id].f = a.fiyat && a.fiyat[id] || f;
    GOREV.forEach((q, i) => q[2] = Math.round(AYAR_0.gorev[i] * (a.gorev || 100) / 500) * 5);
    SERI.splice(0, 3, ...(a.seri || AYAR_0.seri)); KAPALI.clear(); a.kapali.forEach(k => KAPALI.add(k));
    return a;
  }
  // ---- İlerlemeyi taşıma: sunucu yok. Kayıt bir metin koduna döner (SF1.<kayıt>.<özet>), yeni telefonda yapıştırılır ----
  // Kod güvensiz girdidir: yalnız bilinen alanlar, yalnız sınır içindeki değerler alınır; özeti tutmayan, sürümü tanınmayan ya da bozuk kod reddedilir (null).
  // Taşınmayan: yarım tepsiler, o günün görevleri, bildirim izni ve ölçüm durumu (bunlar telefona aittir). Özet yanlış yazımı yakalar, gizlilik sağlamaz.
  const TASI_ON = 'SF1', TASI_BOY = 40000;
  // Görünümler: her türün ilki bedava varsayılandır; altinA dükkân süsüyle açılır, öbürleri satın alınır ya da ödül yolundan çıkar. Kayıttan ve koddan gelen ad yalnız bu listedeyse geçerlidir.
  const GORUNUM = { araba: ['kirmizi', 'turkuaz', 'mor', 'altinA'], simit: ['susam', 'corek', 'seker'], sapka: ['kep', 'kasket', 'bandana', 'tac'] }, GORUNUM_TUR = Object.keys(GORUNUM);
  const gorunumVar = (k, ad) => kendi(GORUNUM, k) && typeof ad === 'string' && GORUNUM[k].includes(ad);
  const TASI_SAYI = { gun: [1, 9999], seri: [0, 9999], rekor: [0, 1e8], yil: [0, 3e4], para: [0, 1e7], gs: [0, 9999], ogren: [0, 2], og: [0, 1e5], puS: [0, 9], puT: [0, 1e14], dnT: [0, 1e14], sipO2: [0, 1], hizli: [0, 1], altO: [0, 1], ogrenH: [0, 1] };
  const tasiOzet = t => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36); };
  // harita: yalnız kendi alanları, anahtar desene ve değer sınıra uyanlar; en çok `en` alan
  const harita = (o, anahtar, deger, en) => { const c = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o).slice(0, en)) if (anahtar(k) && deger(o[k])) c[k] = o[k]; return c; };
  function kayitTemizle(h) {
    if (!kendi(h, 'gun') || !sayi(h.gun, TASI_SAYI.gun)) return null;
    const k = {}, no = en => q => /^(0|[1-9]\d{0,3})$/.test(q) && +q <= en, bir = v => v === 1;
    for (const [a, s] of Object.entries(TASI_SAYI)) if (kendi(h, a) && sayi(h[a], s)) k[a] = h[a];
    for (const a of ['ses', 'vib', 'sonsuz']) if (kendi(h, a) && typeof h[a] === 'boolean') k[a] = h[a];
    if (h.dil === 'tr' || h.dil === 'en') k.dil = h.dil;
    for (const a of ['gt', 'ogT']) if (typeof h[a] === 'string' && /^\d{8}$/.test(h[a])) k[a] = h[a];
    k.gy = harita(h.gy, q => no(9999)(q) && +q > 0, v => sayi(v, [1, 3]), 9999); k.ist = harita(h.ist, q => /^[a-z]{1,8}$/.test(q), v => sayi(v, [0, 1e8]), 40);
    k.roz = harita(h.roz, no(63), bir, 64); k.yolA = harita(h.yolA, no(YOL.length - 1), bir, YOL.length);
    k.env = harita(h.env, q => kendi(URUN, q) && URUN[q].k === 'guc', v => sayi(v, [0, 9999]), 20);
    k.sahip = harita(h.sahip, q => kendi(URUN, q) && GORUNUM_TUR.includes(URUN[q].k), bir, 40);
    k.tak = {}; if (h.tak && typeof h.tak === 'object') for (const a of GORUNUM_TUR) if (kendi(h.tak, a) && gorunumVar(a, h.tak[a]) && (!kendi(URUN, h.tak[a]) || k.sahip[h.tak[a]] === 1)) k.tak[a] = h.tak[a];
    return k;
  }
  function kayitKod(h) { const k = kayitTemizle(h); if (!k) return null; const g = btoa(JSON.stringify(k)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `${TASI_ON}.${g}.${tasiOzet(g)}`; }
  function kayitCoz(kod) {
    if (typeof kod !== 'string' || kod.length > TASI_BOY) return null;
    const m = /^SF1\.([A-Za-z0-9_-]+)\.([0-9a-z]{1,7})$/.exec(kod.replace(/\s+/g, '')); if (!m || tasiOzet(m[1]) !== m[2]) return null;
    try { return kayitTemizle(JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')))); } catch (e) { return null; }
  }
  const api = { N, PISME, ALMA, ATES, ALTIN, KOMUR, BUYUK, SEKIL, huc, sigar, yerler, gunAyar, yeni, koy, al, grup, komsu_yarisi, bitti, yildiz, zincirHedef, sirayla, usta, ustaVideo, HEDIYE_GERI, hediye, durum, kalan, guncelle, URUN, kazanc, firsat, fiyat, satinAl, tak, guc, kullan, GOREV, gorevler, gorevBak, gorevSay, gorevAl, seriKat, seriBasla, destek, YOL, yolAl, yolBekleyen, artan, MEYDAN, meydanYeni, meydanPuan, meydanTopla, meydanGecerli, BILDIRIM, bildirimPlan, bildirimSor, DONUS, donus, PUAN, oynaGun, puanSor, puanSoruldu, AYAR_V, AYAR_KAPALI, ayarDogrula, ayarla, kapali, kayitKod, kayitCoz, GORUNUM, gorunumVar };
  if (typeof module !== 'undefined') module.exports = api; else root.Motor = api;
})(this);
