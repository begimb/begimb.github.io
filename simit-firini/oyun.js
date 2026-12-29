// Simit Fırını ekranı: tek tuval üstünde fırın sahnesi, sürükle-bırak, animasyon, ses, titreşim, pencereler.
{
  const M = window.Motor, { N, KOMUR, ALTIN, PISME, ATES } = M, $ = i => document.getElementById(i);
  const cv = $('c'), x = cv.getContext('2d'), az = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // ---- Kayıt ----
  const KEY = 'simit1'; let K = {};
  try { K = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  if (typeof K !== 'object' || Array.isArray(K)) K = {}; // bozuk kayıt (yarım yazılmış, elle değiştirilmiş) oyunu açılmaz yapmasın
  K = { gun: 1, seri: 0, rekor: 0, ses: true, vib: true, dil: (navigator.language || 'tr').startsWith('tr') ? 'tr' : 'en', sonsuz: false, ogren: 0, yil: null, gt: '', gs: 0, gy: {}, ist: {}, roz: {}, o: {}, env: {}, sahip: {}, tak: {}, rk: null, hediye: 0, ...K };
  for (const a of ['gy', 'ist', 'roz', 'o', 'env', 'sahip', 'tak']) if (!K[a] || typeof K[a] !== 'object' || Array.isArray(K[a])) K[a] = {};
  for (const a of ['gun', 'seri', 'rekor', 'gs']) if (!Number.isFinite(K[a]) || K[a] < 0) K[a] = 0; if (K.gun < 1) K.gun = 1; if (K.dil !== 'en') K.dil = 'tr';
  { const duz = v => !!v && typeof v === 'object' && !Array.isArray(v), g = K.gv; // görev ve ölçüm alanı da elle bozulmuş olabilir
    if (g !== undefined && !(duz(g) && duz(g.say) && duz(g.al) && g.g >= 1)) delete K.gv; if (!duz(K.ol)) K.ol = {}; }
  for (const a of ['yil', 'para']) if (!Number.isFinite(K[a]) || K[a] < 0) K[a] = null;
  if (K.yil == null) K.yil = (K.gun - 1) * 2;
  if (K.para == null) K.para = 50 + K.yil * 10; // dükkândan önceki kayıt: toplanan yıldızların karşılığı + hoş geldin parası
  // Uygulamada telefonun özelliklerine Capacitor köprüsüyle ulaşılır; tarayıcıda null döner.
  const yerel = (eklenti, is, veri) => { const C = window.Capacitor; return C?.isNativePlatform?.() && C.nativePromise ? C.nativePromise(eklenti, is, veri) : null; };
  // Uzaktan ayar (Motor.ayarla, www/ayar.json): açılışta saklı ayarla çalışılır; dosya arka planda bir SONRAKİ açılış için tazelenir, oyun ortasında kural değişmez
  const AYAR_K = 'simit_ayar', AYAR_ADRES = 'https://begimb.github.io/simit-firini/ayar.json'; let ayarT = 0;
  try { const q = JSON.parse(localStorage.getItem(AYAR_K)); if (q) { ayarT = +q.t || 0; M.ayarla(q.a); } } catch (e) {}
  function ayarTazele() {
    const uygulama = !!window.Capacitor?.isNativePlatform?.(), gecen = Date.now() - ayarT;
    if (!window.fetch || !uygulama && !/^https?:$/.test(location.protocol) || gecen >= 0 && gecen < 6 * 36e5) return; // 6 saatte bir
    fetch(uygulama ? AYAR_ADRES : 'ayar.json', { cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer' }).then(r => r.ok ? r.text() : '')
      .then(t => { const a = t && t.length < 4000 && M.ayarDogrula(JSON.parse(t)); if (a) { ayarT = Date.now(); localStorage.setItem(AYAR_K, JSON.stringify({ t: ayarT, a })); } }).catch(() => {});
  }
  // ---- Ödüllü reklam: yalnız uygulamada (reklam.js). Tarayıcıda REK null kalır, reklam düğmeleri hiç çizilmez. ----
  let REK = null;
  try { const C = window.Capacitor; if (C?.isNativePlatform?.() && C.nativePromise && window.Reklam) REK = Reklam.kur({ ...Reklam.kopru(C), platform: C.getPlatform?.(), canli: self.SIMIT_REKLAM_CANLI === true, debug: C.DEBUG === true, log: (...a) => console.warn('[reklam]', ...a) }); } catch (e) { console.warn('[reklam] kapalı:', e?.message); }
  const rekOlur = () => !!REK && !s.sinir && navigator.onLine !== false && REK.olur() && Reklam.teklif(K.rk, bugun(), s.gun > 0 && s.gun < K.gun ? s.gun : K.gun); // öğretici günlerde (o günlerin tepsisinde de), günlük sınır dolunca ve internet yokken teklif yok
  // Bağlantı gidince ya da gelince açık karttaki teklif yenilenir (video beklenirken değil: kart bekleme bitince yenilenir)
  function rekTaze() {
    if (!REK || s.sinir) return; geriYaz(); if ($('perde').classList.contains('bek')) return; const olur = rekOlur();
    if ($('tekrar')) kaybetti(false); else if ($('ileri') && !!$('hed') !== olur && K.hediye !== K.gun) kazandi(); else if ($('gvid') && !olur) perdeKapat();
  }
  addEventListener('online', rekTaze); addEventListener('offline', rekTaze);
  // Video düğmesi: ödül yalnız video sonuna kadar izlenip kapanınca gelir. Olmazsa düğme geri açılır, altında kısa bildirim çıkar.
  // Beklerken "Vazgeç" düğmesi, Android geri tuşu ve Esc bekleyişi bırakır (boşluğa dokunmak bırakmaz: çift dokunuş yanlışlıkla iptal etmesin).
  function izle(d, odul) {
    if (d.disabled) return; const kap = kapat, o = s, n = d.querySelector('small'), ilk = n?.textContent, yaz = m => { if (n) n.textContent = m; }, varV = $('vaz'), v = varV || document.createElement('button'), eski = v.onclick;
    if (!varV) { v.id = 'vaz'; v.className = 'yan'; v.textContent = L().vazgec; d.after(v); } v.onclick = () => REK.vazgec();
    d.disabled = true; kapat = REK.vazgec; $('perde').classList.add('bek'); yaz(L().rekBek);
    REK.odullu().then(son => {
      $('perde').classList.remove('bek'); if (!d.isConnected || s !== o) return;
      if (son === 'ok') { K.rk = Reklam.say(K.rk, bugun()); odul(); kaydet(); return; }
      if (varV) v.onclick = eski; else v.remove(); d.disabled = false; kapat = kap; if (son === 'vazgec') { if (varV) return kap(); yaz(ilk); } else { n?.setAttribute('role', 'status'); yaz(son === 'iptal' ? L().rekYarim : L().rekYok); }
      if (navigator.onLine === false) rekTaze();
    });
  }
  // İzin/izleme penceresi öğretici günlerde açılmaz: reklam ilk teklifin mümkün olduğu günde (4.) başlar, sonra her açılışta.
  let rekBasladi = false;
  function rekBasla() { if (!REK || rekBasladi || K.gun < Reklam.ILK_GUN) return; rekBasladi = true; const k = () => setTimeout(() => REK.basla().then(geriYaz), 1200); document.readyState === 'complete' ? k() : addEventListener('load', k, { once: true }); } // Capacitor sayfa açılırken dinleyicileri siler: yüklenme beklenir
  let yedekT = 0, tasinan = null; // tasinan: içe alınan kayıt; sayfa yenilenene dek eski kayıt onun üstüne yazmasın
  const kaydet = () => {
    const v = tasinan || JSON.stringify({ ...K, s }); try { localStorage.setItem(KEY, v); } catch (e) {}
    clearTimeout(yedekT); yedekT = setTimeout(() => { yerel('Preferences', 'set', { key: KEY, value: v })?.catch(() => {}); bildir(); }, 500);
  };
  // Kimliksiz ölçüm (www/olcum.js): yalnız uygulamada (geliştirme derlemesi değil) ve yayındaki sitede sayar
  const olcum = olcumKur.ortam() && !M.kapali('olcum') ? olcumKur({ oyun: 'simit', h: K.ol, sakla: () => kaydet(), gonder: olcumKur.gonder }) : null;
  if (olcum && !M.kapali('hata')) olcum.hataBagla(); // hata sayacı (www/olcum.js): ölçüm kapalıysa hiçbir şey sayılmaz
  const olcGun = () => s.gun > 0 ? Math.min(s.gun, 997) : s.gun ? 'g' : 's'; // 998 ve 999 hata sayacına ayrıldı
  // iPhone yer açmak için tarayıcı kaydını silebilir: kayıt yoksa telefondaki yedekten döner
  if (!localStorage.getItem(KEY)) yerel('Preferences', 'get', { key: KEY })?.then(q => { if (q?.value && !(s && s.hamle)) { localStorage.setItem(KEY, q.value); location.reload(); } }).catch(() => {});
  // ---- Diller ----
  const D = {
    tr: { sen: 'Sen', komsu: 'Komşu fırın', gecti: 'Komşu fırın öne geçti!', gectin: 'Komşuyu geçtin!', yarW: 'Komşu fırını geride bıraktın!', yarK: 'Komşu senden önce bitirdi', gun: g => g + '. gün', sonsuz: 'Sonsuz', hedef: 'Hedef', rekor: 'Rekor', o1: 'Hamuru boşluğa sürükle', o2: 'Sıra pişiyor! Diğer sırayı da doldur', o4: 'Pişti! Dokun, ikisi birden çıksın', yandi: 'Yandı! Pişen sırayı daha çabuk al', hazir: 'Pişti! Dokun ve al', komur: 'Kömür, sırası çıkınca temizlenir', zor: 'Yoğun gün!', bekle: 'Yer yok, önce pişen sırayı al',
      kaz: ['Hepsi satıldı!', 'Eline sağlık!', 'Mis gibi!'], sonra: g => g + '. güne geç', zin: n => 'En iyi zincir: ' + n + ' sıra', yil: (y, n) => y ? 'Üçüncü yıldız için hiç sıra yakma' : 'Üç yıldız için ' + n + ' sırayı birlikte al', kay: 'Tepsi doldu', kayN: 'Kalan hamurlar hiçbir yere sığmadı.', kalan: n => 'Hedefe ' + n + ' puan kaldı', usta: 'Usta yer açsın', ustaN: 'Bu tepside tek hakkın var', bastan: 'Baştan başla', seri: n => 'Seri ' + n, biter: n => n + ' günlük serin biter.', yeniR: 'Yeni rekor!',
      menu: 'Mola', devam: 'Devam et', sonsuzA: 'Sonsuz', gunA: 'Günlere dön', nasil: 'Nasıl oynanır?', ses: 'Ses', vib: 'Titreşim', ac: 'açık', kap: 'kapalı', dil: 'English', tamam: 'Tamam',
      sip: n => 'Sipariş tamam! +' + n, altin: 'Altın simit! Yakmadan al, +100', temiz: 'Tepsi tertemiz! +500', ov: ['Güzel!', 'Harika!', 'Efsane!'], gt: 'Günün tepsisi', gtO: 'Günün tepsisini oyna', gtB: 'Yarın yeni tepsi var', gtS: n => 'Üst üste ' + n + ' gün', yarin: 'Yarın yenisi var', sus: ['Nazar boncuğu', 'Sardunya', 'Fırın kedisi', 'Ampuller', 'Semaver', 'Altın araba'], yeniSus: 'Dükkâna yeni süs!', sonSus: 'Sıradaki süs', ister: 'Müşterinin siparişi', sipN: n => 'Sipariş: bu üründen ' + n + ' tane al', hizli: 'Fırın kızdı: artık 3 hamlede yanıyor!', kacti: 'Müşteri bekleyemedi, gitti', sabir: (n, h) => 'Müşteri bundan ' + n + ' tane istiyor, ' + h + ' hamle bekler', sabirK: n => n + ' hamle kaldı',
      geri: 'Geri al', geriN: 'Son hamle geri alındı', geriY: 'Geri alma hakkın bitti', vazgec: 'Vazgeç', eminB: 'Baştan başlansın mı?', eminN: 'Bu tepsideki puanın silinir.', gunler: 'Günler', gunlerN: 'Geçtiğin günü yeniden oyna, eksik yıldızı topla.', roz: 'Rozetler', yeniRoz: n => 'Yeni rozet: ' + n, bak: 'Tepsiye bak', paylas: 'Paylaş', meydan: 'Beni geçebilir misin?', destek: 'Ustan yardım etti: az kömür, kolay hamur', payN: 'Görseli kaydetmek için basılı tut', puan: n => n + ' puan', dik: 'Telefonu dik tut', sikis: 'Yer kalmadı, pişen sıraya dokun',
      rozet: ['Çırak', 'Kalfa', 'Fırın ustası', 'Üçlü zincir', 'Beşli zincir', 'Dikkatli el', 'Hiç kaçırmaz', 'Güler yüz', 'Mahallenin gözdesi', 'Altın avcısı', 'Her gün taze', 'Tertemiz'], rozetN: [n => n + ' sıra al', n => n + ' sıra al', n => n + ' sıra al', n => n + ' sırayı birden al', n => n + ' sırayı birden al', () => 'Yakmadan gün bitir', n => 'Yakmadan ' + n + ' gün', n => n + ' sipariş', n => n + ' sipariş', n => n + ' altın simit', n => n + ' günün tepsisi', () => 'Tepsiyi boşalt'],
      dk: 'Dükkân', para: n => n + ' para', sekme: ['Güçler', 'Görünüm', 'Paketler', 'Süsler'], bolum: { araba: 'Simit arabası', simit: 'Simit', sapka: 'Ustanın şapkası' }, et: { yeni: 'Yeni', pop: 'Sevilen' }, firsat: 'Günün fırsatı', firsatY: 'Bugünün fırsatını aldın. Yarın yenisi var.', sec: 'Seç', secili: 'Seçili', kullan: 'Kullan', eksik: n => n + ' para eksik. Gün bitir, görev yap.', alindi: n => 'Alındı: ' + n, acik: 'Açıldı', yildizla: n => n + ' yıldızla açılır', yolla: 'Ödül yolundan çıkar',
      urun: { geri: ['Ek geri alma', 'Geri al düğmesinde bekler'], altin: ['Altın hamur', 'Sıradaki hamur altın olur, +100'], eldiven: ['Fırın eldiveni', 'Hazır sıralar yanmadan bekler'], supurge: ['Kömür süpürgesi', 'Tepsideki kömürü temizler'], usta: ['Usta çağır', 'Tepsi dolunca yer açar'], kirmizi: ['Kırmızı araba'], turkuaz: ['Turkuaz araba'], mor: ['Mor araba'], altinA: ['Altın araba'], susam: ['Susamlı'], corek: ['Çörek otlu'], seker: ['Renkli şekerli'], kep: ['Usta kepi'], kasket: ['Kasket'], bandana: ['Bandana'], tac: ['Altın taç'], cirak: ['Çırak paketi', '2 geri alma, süpürge, eldiven'], kalfa: ['Kalfa paketi', 'Usta, 2 süpürge, 2 altın hamur'], bayram: ['Bayram paketi', 'Her güçten 2, bir de usta'] },
      kullanY: { supurge: 'Tepside kömür yok', eldiven: 'Bekleyen hazır sıra yok', altin: 'Altın hamur zaten elinde' }, kullanT: { supurge: 'Kömürler süpürüldü', eldiven: 'Eldiven takıldı, sıralar bekliyor', altin: 'Altın hamur geldi! Yakmadan al' }, stokta: n => 'Sende ' + n + ' tane var', ustaAl: 'Usta çağır',
      gorev: 'Görevler', gorevN: 'Her gün üç yeni görev.', gorevT: 'Görev tamam! Ödülünü al', al: 'Al', alindiG: 'Alındı', gv: { sat: n => n + ' sıra al', cok: n => n + ' kez sıraları birlikte al', sip: n => n + ' sipariş tamamla', alt: n => n + ' altın simit al', gun: n => n + ' tepsi bitir', yanmaz: () => 'Yakmadan tepsi bitir', ates: () => 'Ateşi ×1,2 yap' },
      dnB: 'Seni özledik!', dnS: n => n + ' günlük serin korundu. Bugünün tepsisini kaçırma.',
      tasi: 'İlerlemeyi taşı', tasiN: 'Eski telefonda kodu kopyala, yeni telefonda yapıştır.', tasiK: 'Kodu kopyala', tasiY: 'Kod yapıştır', tasiOk: 'Kod kopyalandı', tasiSec: 'Kodu seçip kopyala', tasiU: 'Bu telefondaki ilerlemenin yerine geçer.', tasiYuk: 'Yükle', tasiKotu: 'Kod geçersiz. Tamamını yapıştır.', tasiYok: 'Kod üretilemedi. Oyunu kapatıp yeniden aç.', pencere: 'Pencere', tasiE: 'Kod',
      olc: 'Anonim ölçüm', bil: 'Bildirim', bilB: 'Haber verelim mi?', bilN: 'Görevlerin hazır olunca haber verelim mi? Günde en çok bir bildirim.', evet: 'Evet', simdiD: 'Şimdi değil', bilY: 'Telefon ayarından izin ver', bm: { gorev: () => 'Fırın sıcak! Bugünün üç görevi hazır.', seri: n => n + ' günlük serin bitmesin. Günün tepsisi hazır.', ozledik: () => 'Simitler seni özledi. Yeni görevler hazır.' },
      yol: 'Ödül yolu', yolN: n => 'Yıldızın: ' + n + '. Topladıkça ödül açılır.', yildiz: n => n + ' yıldız', artT: n => 'Artanlar paraya döndü: +' + n, seriK: ['Bir gün daha kazan: altın hamur', 'Seri ödülü: altın hamur', 'Altın hamur, 2 geri alma', 'Altın hamur, 2 geri alma, az kömür'],
      mo: { ad: 'Meydan Okuma', acik: h => 'Herkes aynı tepside ' + h + ' hamle oynar. Tepsi dolarsa oyun biter, puanın kalır.', tek: 'Tek başına', tekN: 'Ortalama oyuncuyla ve sıralamayla kıyaslan', tekE: p => 'Bugünkü en iyin: ' + p + ' puan. Geçmeyi dene.', rak: 'Rakibe karşı', rakN: (g, m) => 'Sana denk bir rakip seçilir · ' + g + ' galibiyet, ' + m + ' mağlubiyet', giz: 'Puanın sunucuda rastgele bir numarayla durur.', sil: 'Puan kaydımı sil', silT: 'Puan kaydın silindi.', silK: 'Silinemedi. İnternetini kontrol et.', kapa: 'Kapat',
        ara: 'Rakip aranıyor', adim: ['Gününe yakın oyunculara bakılıyor…', 'Puanlar karşılaştırılıyor…', 'Rakibin seçiliyor…'], hazir: 'Rakibin hazır', bot: 'Bilgisayar rakip: şu an sana denk oyuncu yok', ger: 'Gerçek oyuncu', gec: 'Geçmen gereken puan', kosul: 'Aynı tepsiyi oynarsınız ve tek denemen var. Bırakırsan ya da oyunu kapatırsan maç rakibin olur.', basla: 'Başla', hamle: n => n + ' hamle', gecP: p => 'Hedef ' + p, bitti: 'Bitti! Puanın hesaplanıyor…',
        birak: 'Meydanı bırak', birS: 'Maç bırakılsın mı?', birN: 'Tek denemen vardı: maç rakibin olur.', birE: 'Maçı bırak', yarim: 'Maç yarıda kaldı.', kaz: 'Maçı aldın!', ber: 'Berabere', kay: n => n + ' kazandı', odul: 'Ödül', odulY: 'Bugünkü maç ödüllerini topladın; maçlar sayılmaya devam eder.', yeni: 'Yeni rakip',
        son: 'Sonucun', enIyi: p => 'bugünkü en iyin ' + p, puan: 'puan', ort: 'Ortalama', ortO: 'Ortalama oyuncu', ortT: 'Tahmini ortalama oyuncu', sira: 'Sıran', siraT: 'Tahmini yerin', ilk: y => 'ilk %' + y, say: n => 'Bugün bu tepsiyi ' + n + ' oyuncu oynadı.', tah: n => 'Tahmin: bugün bu tepsiyi henüz ' + (n ? n + ' oyuncu oynadı' : 'yeterli oyuncu oynamadı') + '. Oyuncu arttıkça gerçek sıralama görünür.', gunO: 'Günün ödülü', tekrar: 'Tekrar dene' },
      ustaV: 'Usta bir daha gelsin', vidN: 'Kısa bir video izle', vidIzle: 'Video izle', rekBek: 'Video açılıyor…', rekYok: 'Reklam şu an yok', rekYarim: 'Ödül için videoyu sonuna kadar izle', hed: g => g + '. güne hediye', hedN: 'Video izle: +' + M.HEDIYE_GERI + ' geri al', hedHazir: g => 'Hediyen ' + g + '. günde seni bekliyor', hedGeldi: 'Hediyen: +' + M.HEDIYE_GERI + ' geri al', geriV: 'Geri al: video izle', geriOd: '+1 geri al', rekG: 'Reklam gizliliği',
      kural: ['Hamurları koy. Dolan satır ya da sütun 1 hamlede pişer.', 'Pişince dokun ve al. Çok beklersen yanar.', 'Yan yana sıralar birlikte çıkar, puan katlanır. Ara vermeden alırsan ateş büyür.', 'Yanan sıradan kömür kalır, yer kaplar.', 'Müşterinin sabrı sınırlı. Siparişi yetişmezse gider, ateşin söner.'] },
    en: { sen: 'You', komsu: 'Next-door bakery', gecti: 'Next door is ahead!', gectin: 'You passed them!', yarW: 'You beat next door!', yarK: 'Next door finished before you', gun: g => 'Day ' + g, sonsuz: 'Endless', hedef: 'Goal', rekor: 'Best', o1: 'Drag the dough into the gap', o2: 'It’s baking! Fill the other row too', o4: 'Baked! Tap to take both out', yandi: 'Burnt! Take baked rows out sooner', hazir: 'Baked! Tap to take it out', komur: 'Coal clears when its row is taken out', zor: 'Busy day!', bekle: 'No room, take out the baked row first',
      kaz: ['Sold out!', 'Well done!', 'Smells great!'], sonra: g => 'Go to day ' + g, zin: n => 'Best chain: ' + n + (n === 1 ? ' row' : ' rows'), yil: (y, n) => y ? 'Burn nothing to earn another star' : 'Take ' + n + ' rows together for another star', kay: 'Tray is full', kayN: 'The remaining dough didn’t fit anywhere.', kalan: n => n + ' points short of the goal', usta: 'Call the baker', ustaN: 'Clears space, once per tray', bastan: 'Start over', seri: n => 'Streak ' + n, biter: n => 'This ends your ' + n + '-day streak.', yeniR: 'New best!',
      menu: 'Paused', devam: 'Continue', sonsuzA: 'Endless', gunA: 'Back to days', nasil: 'How to play', ses: 'Sound', vib: 'Vibration', ac: 'on', kap: 'off', dil: 'Türkçe', tamam: 'Got it',
      sip: n => 'Order done! +' + n, altin: 'Golden simit! Don’t let it burn, +100', temiz: 'Spotless tray! +500', ov: ['Nice!', 'Great!', 'Legendary!'], gt: 'Daily tray', gtO: 'Play the daily tray', gtB: 'New tray tomorrow', gtS: n => n + (n === 1 ? ' day' : ' days') + ' in a row', yarin: 'A new one comes tomorrow', sus: ['Lucky charm', 'Geranium', 'Bakery cat', 'String lights', 'Samovar', 'Golden cart'], yeniSus: 'New shop decoration!', sonSus: 'Next decoration', ister: 'Customer order', sipN: n => 'Order: take ' + n + ' of these', hizli: 'Hotter oven: rows now burn in 3 moves!', kacti: 'The customer got tired and left', sabir: (n, h) => 'The customer wants ' + n + ' of these within ' + h + ' moves', sabirK: n => n + (n === 1 ? ' move left' : ' moves left'),
      geri: 'Undo', geriN: 'Last move undone', geriY: 'No undo left on this tray', vazgec: 'Cancel', eminB: 'Start over?', eminN: 'You lose the points on this tray.', gunler: 'Days', gunlerN: 'Replay a finished day to collect missing stars.', roz: 'Badges', yeniRoz: n => 'New badge: ' + n, bak: 'See the tray', paylas: 'Share', meydan: 'Can you beat me?', destek: 'The baker helped: less coal, easier dough', payN: 'Press and hold the picture to save it', puan: n => n + ' points', dik: 'Turn your phone upright', sikis: 'No room left, tap the baked row',
      rozet: ['Apprentice', 'Journeyman', 'Master baker', 'Triple chain', 'Five chain', 'Careful hands', 'Never misses', 'Good service', 'Local favourite', 'Gold hunter', 'Fresh daily', 'Spotless'], rozetN: [n => 'Take ' + n + ' rows', n => 'Take ' + n + ' rows', n => 'Take ' + n + ' rows', n => n + ' rows at once', n => n + ' rows at once', () => 'A day with no burns', n => n + ' days, no burns', n => n + ' orders', n => n + ' orders', n => n + ' golden simits', n => n + ' daily trays', () => 'Empty the tray'],
      dk: 'Shop', para: n => n + (n === 1 ? ' coin' : ' coins'), sekme: ['Boosts', 'Looks', 'Bundles', 'Decor'], bolum: { araba: 'Simit cart', simit: 'Simit', sapka: 'Baker’s hat' }, et: { yeni: 'New', pop: 'Loved' }, firsat: 'Today’s deal', firsatY: 'You took today’s deal. A new one comes tomorrow.', sec: 'Select', secili: 'Selected', kullan: 'Use', eksik: n => n + (n === 1 ? ' coin' : ' coins') + ' short. Finish days and tasks.', alindi: n => 'Bought: ' + n, acik: 'Unlocked', yildizla: n => 'Opens at ' + n + ' stars', yolla: 'From the reward path',
      urun: { geri: ['Extra undo', 'Waits on the undo button'], altin: ['Golden dough', 'Next dough turns golden, +100'], eldiven: ['Oven mitt', 'Baked rows wait longer'], supurge: ['Coal broom', 'Sweeps coal off the tray'], usta: ['Call the baker', 'Clears a full tray'], kirmizi: ['Red cart'], turkuaz: ['Turquoise cart'], mor: ['Purple cart'], altinA: ['Golden cart'], susam: ['Sesame'], corek: ['Nigella seed'], seker: ['Sprinkles'], kep: ['Baker’s cap'], kasket: ['Flat cap'], bandana: ['Bandana'], tac: ['Golden crown'], cirak: ['Apprentice bundle', '2 undos, broom, mitt'], kalfa: ['Journeyman bundle', 'Baker, 2 brooms, 2 golden doughs'], bayram: ['Festival bundle', '2 of each boost, plus a baker'] },
      kullanY: { supurge: 'No coal on the tray', eldiven: 'No baked row is waiting', altin: 'You already hold a golden dough' }, kullanT: { supurge: 'Coal swept away', eldiven: 'Mitt on, rows will wait', altin: 'Golden dough! Don’t let it burn' }, stokta: n => 'You have ' + n, ustaAl: 'Call the baker',
      gorev: 'Tasks', gorevN: 'Three new tasks every day.', gorevT: 'Task done! Claim your reward', al: 'Claim', alindiG: 'Claimed', gv: { sat: n => 'Take ' + n + ' rows', cok: n => 'Take rows together ' + n + ' times', sip: n => 'Complete ' + n + ' orders', alt: n => 'Take ' + n + ' golden simits', gun: n => 'Finish ' + n + (n === 1 ? ' tray' : ' trays'), yanmaz: () => 'Finish a tray with no burns', ates: () => 'Grow the fire to ×1.2' },
      dnB: 'We missed you!', dnS: n => 'Your ' + n + '-day streak is safe. Don’t miss today’s tray.',
      tasi: 'Move progress', tasiN: 'Copy the code on your old phone, paste it on the new one.', tasiK: 'Copy code', tasiY: 'Paste code', tasiOk: 'Code copied', tasiSec: 'Select and copy the code', tasiU: 'This replaces the progress on this phone.', tasiYuk: 'Load', tasiKotu: 'Code not valid. Paste all of it.', tasiYok: 'Couldn’t make the code. Close the game and open it again.', pencere: 'Dialog', tasiE: 'Code',
      olc: 'Anonymous stats', bil: 'Alerts', bilB: 'Remind you?', bilN: 'Want a reminder when your tasks are ready? One a day at most.', evet: 'Yes', simdiD: 'Not now', bilY: 'Allow it in phone settings', bm: { gorev: () => 'The oven is hot! Today’s three tasks are ready.', seri: n => 'Keep your ' + n + '-day streak. Today’s tray is ready.', ozledik: () => 'The bakery misses you. New tasks are ready.' },
      yol: 'Reward path', yolN: n => 'Your stars: ' + n + '. Collect more to unlock rewards.', yildiz: n => n + (n === 1 ? ' star' : ' stars'), artT: n => 'Leftovers turned into coins: +' + n, seriK: ['Win one more day: golden dough', 'Streak reward: golden dough', 'Golden dough, 2 undos', 'Golden dough, 2 undos, less coal'],
      mo: { ad: 'Challenge', acik: h => 'Everyone plays the same tray for ' + h + ' moves. If it fills up the game ends and your points count.', tek: 'Solo', tekN: 'Compare with the average player and the ranking', tekE: p => 'Today’s best: ' + p + ' points. Try to beat it.', rak: 'Versus', rakN: (g, m) => 'We pick a rival at your level · ' + g + (g === 1 ? ' win, ' : ' wins, ') + m + (m === 1 ? ' loss' : ' losses'), giz: 'Your score is kept on our server under a random number.', sil: 'Delete my scores', silT: 'Your scores were deleted.', silK: 'Couldn’t delete. Check your connection.', kapa: 'Close',
        ara: 'Finding a rival', adim: ['Looking at players near your day…', 'Comparing scores…', 'Picking your rival…'], hazir: 'Your rival', bot: 'Computer rival: no player at your level right now', ger: 'Real player', gec: 'Score to beat', kosul: 'You both play the same tray and you get one try. Leave or close the game and the match goes to your rival.', basla: 'Start', hamle: n => n + (n === 1 ? ' move' : ' moves'), gecP: p => 'Beat ' + p, bitti: 'Done! Adding up your score…',
        birak: 'Leave challenge', birS: 'Leave the match?', birN: 'You had one try: the match goes to your rival.', birE: 'Leave the match', yarim: 'The match was left unfinished.', kaz: 'You won the match!', ber: 'Draw', kay: n => n + ' won', odul: 'Reward', odulY: 'You’ve collected today’s match rewards; matches still count.', yeni: 'New rival',
        son: 'Your result', enIyi: p => 'today’s best ' + p, puan: 'points', ort: 'Average', ortO: 'Average player', ortT: 'Estimated average player', sira: 'Your rank', siraT: 'Estimated place', ilk: y => 'top ' + y + '%', say: n => n + ' players played this tray today.', tah: n => 'Estimate: ' + (n ? 'only ' + n + (n === 1 ? ' player has' : ' players have') : 'not enough players have') + ' played this tray today. The real ranking shows as more play.', gunO: 'Daily reward', tekrar: 'Try again' },
      ustaV: 'Call the baker again', vidN: 'Watch a short video', vidIzle: 'Watch video', rekBek: 'Loading video…', rekYok: 'No ad right now', rekYarim: 'Watch to the end for the reward', hed: g => 'Gift for day ' + g, hedN: 'Watch a video: +' + M.HEDIYE_GERI + ' undos', hedHazir: g => 'Your gift is waiting on day ' + g, hedGeldi: 'Your gift: +' + M.HEDIYE_GERI + ' undos', geriV: 'Undo: watch a video', geriOd: '+1 undo', rekG: 'Ad privacy',
      kural: ['Place dough. A full row or column bakes in 1 move.', 'Tap it once baked. Wait too long and it burns.', 'Touching rows come out together and multiply points. Keep taking rows to grow the fire.', 'A burnt row leaves coal that takes up space.', 'Customers only wait so long. Miss an order and your fire goes out.'] }
  };
  const L = () => D[K.dil], bin = n => Math.round(n).toLocaleString(K.dil === 'tr' ? 'tr-TR' : 'en-US');
  // ---- Bildirimle geri çağırma: yalnız uygulamada, yalnız telefonda zamanlanır (sunucu yok). Kural: Motor.bildirimPlan ----
  // Plan değişmişse önce bizim üç kimliğimiz iptal edilir, sonra yenisi kurulur. Tam zamanlı alarm istenmez: yaklaşık saat yeter.
  const uyg = () => !!(window.Capacitor?.isNativePlatform?.() && window.Capacitor.nativePromise); let bilImza = null, bilRed = false;
  function bildir() {
    if (K.bil == null || !window.Capacitor?.isNativePlatform?.()) return; const p = M.bildirimPlan(K, Date.now()), imza = K.dil + JSON.stringify(p); if (imza === bilImza) return; bilImza = imza;
    // Android kanalı: iPhone'daki gibi sessiz; ayarlarda "Default" yerine adı görünür. Kanal kurulamazsa eklentinin kendi kanalı kullanılır
    const kanal = async () => { if (window.Capacitor.getPlatform?.() !== 'android') return {}; try { await yerel('LocalNotifications', 'createChannel', { id: 'hatirlatma', name: L().bil, importance: 2 }); return { channelId: 'hatirlatma' }; } catch (e) { return {}; } };
    const kur = async () => { if (!p.length) return; const m = await kanal(); yerel('LocalNotifications', 'schedule', { notifications: p.map(q => ({ id: q.id, title: 'Simit Fırını', body: L().bm[q.tur](q.n), schedule: { at: new Date(q.at) }, isExactNotification: false, ...m })) })?.catch(() => {}); };
    yerel('LocalNotifications', 'cancel', { notifications: [101, 102, 103].map(id => ({ id })) })?.then(kur, kur);
  }
  // İzin: sistem penceresi yalnız oyuncu "Evet" deyince ya da menüden açınca çıkar
  const bilIzin = () => yerel('LocalNotifications', 'requestPermissions', {})?.then(q => q?.display === 'granted', () => false).then(v => { K.bil = v ? 1 : 0; bilRed = !v; kaydet(); bildir(); return v; });
  // Gün kazanılınca bir kez sorulur; "şimdi değil" denirse 7 gün sonra bir kez daha (Motor.bildirimSor)
  function bilSor(sonra) {
    if (!uyg() || !M.bildirimSor(K, Date.now())) return sonra(); const T = L(), gec_ = () => { K.bilS = (K.bilS || 0) + 1; K.bilT = Date.now(); kaydet(); sonra(); };
    perde(`<h2>${T.bilB}</h2><p>${T.bilN}</p><div class="d"><button id="bilE" class="ana">${T.evet}</button><button id="bilH" class="yan">${T.simdiD}</button></div>`, { bilE: () => { bilIzin(); gec_(); }, bilH: gec_ }, gec_);
  }
  // ---- Mağaza puanı: yalnız uygulamada, kendi kartımız yok; sistemin puan penceresi istenir (gösterip göstermemeye sistem karar verir). Kural: Motor.puanSor ----
  // Bildirim izin kartı o an çıkacaksa istenmez: ikisi aynı anda çıkmaz
  function puanBak() {
    const z = Date.now(); if (!uyg() || M.bildirimSor(K, z) || !M.puanSor(K, z, s)) return;
    M.puanSoruldu(K, z); kaydet(); yerel('InAppReview', 'requestReview', {})?.catch(() => {});
  }
  // ---- Ses ve titreşim ----
  let ac;
  const ton = (f, t, d, tip = 'triangle', v = .1, f2) => { const o = ac.createOscillator(), g = ac.createGain(), z = ac.currentTime + t; o.type = tip; o.frequency.setValueAtTime(f, z); if (f2) o.frequency.exponentialRampToValueAtTime(f2, z + d); g.gain.setValueAtTime(0, z); g.gain.linearRampToValueAtTime(v, z + .01); g.gain.exponentialRampToValueAtTime(.0001, z + d); o.connect(g).connect(ac.destination); o.start(z); o.stop(z + d + .02); };
  const SES = { tut: () => ton(420, 0, .05), koy: () => ton(240, 0, .09, 'sine', .2, 150), olmaz: () => ton(170, 0, .12, 'square', .04), kacti: () => [440, 330].forEach((f, i) => ton(f, i * .14, .2, 'triangle', .09, f * .8)), doldu: () => [523, 659].forEach((f, i) => ton(f, i * .07, .12)), hazir: () => [1319, 1319].forEach((f, i) => ton(f, i * .13, .2, 'sine', .1)),
    al: n => [523, 659, 784, 1047, 1319].slice(0, 2 + n).forEach((f, i) => ton(f * (1 + n * .03), i * .06, .18)), yandi: () => ton(300, 0, .5, 'sawtooth', .06, 60), kazan: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => ton(f, i * .11, .22)), kaybet: () => [392, 330, 262].forEach((f, i) => ton(f, i * .17, .28, 'sawtooth', .04)),
    kasa: () => [1319, 1568, 2093].forEach((f, i) => ton(f, i * .07, .22, 'sine', .11)), para: () => ton(1760 + Math.random() * 300, 0, .07, 'sine', .07), tik: () => [0, .16].forEach(t => ton(120, t, .1, 'sine', .22, 70)), supur: () => ton(1400, 0, .32, 'sawtooth', .025, 260) };
  const TIT = { kasa: [20, 30, 40], supur: [15, 30, 15], tut: 8, koy: 14, olmaz: [30, 40, 30], kacti: [40, 60, 40], doldu: 20, hazir: [15, 40, 15], al: [30, 30, 50], yandi: [120, 50, 120], kazan: [40, 60, 40, 60, 140], kaybet: [200, 80, 200] };
  // Uygulamada titreşim telefonun dokunsal motorundan gelir (Capacitor Haptics), tarayıcıda Vibration API'den.
  const HAP = { kasa: ['notification', { type: 'SUCCESS' }], supur: ['impact', { style: 'MEDIUM' }], kazan: ['notification', { type: 'SUCCESS' }], kaybet: ['notification', { type: 'ERROR' }], yandi: ['notification', { type: 'WARNING' }], al: ['impact', { style: 'HEAVY' }], kacti: ['notification', { type: 'WARNING' }], olmaz: ['impact', { style: 'HEAVY' }], doldu: ['impact', { style: 'MEDIUM' }], hazir: ['impact', { style: 'MEDIUM' }], koy: ['impact', { style: 'MEDIUM' }], tut: ['impact', { style: 'LIGHT' }] };
  function dokun(k) { const C = window.Capacitor; if (!HAP[k]) return true; if (!C?.isNativePlatform?.() || !C.nativePromise) return false; C.nativePromise('Haptics', ...HAP[k]).catch(() => {}); return true; }
  // iPhone tarayıcısında Vibration API yok: iOS 18+ gizli "switch" kutusuna her tık hafif bir dokunuş verir (Püskül ve Dolmuş'taki gibi)
  let dokLbl;
  function webTit(p) {
    if (navigator.vibrate) { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(p); return; }
    if (!dokLbl) {
      dokLbl = document.createElement('label'); dokLbl.setAttribute('aria-hidden', 'true');
      dokLbl.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden';
      dokLbl.innerHTML = '<input type="checkbox" switch tabindex="-1">'; dokLbl.addEventListener('click', e => e.stopPropagation());
      document.body.appendChild(dokLbl);
    }
    const tik = () => { try { dokLbl.click(); } catch (e) {} };
    tik(); if (Array.isArray(p)) for (let i = 1; i < Math.ceil(p.length / 2); i++) setTimeout(tik, i * 120);
  }
  function cal(k, n = 1) {
    if (K.vib && !dokun(k)) try { webTit(TIT[k]); } catch (e) {}
    if (K.ses) try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); /* iPhone arama ya da başka sesten sonra 'interrupted' der */ SES[k](n); } catch (e) {}
  }
  // ---- Durum ----
  let s = K.s; delete K.s; const moDon = s?.mo?.don;
  s = M.guncelle(s); if (s && (s.sinir || s.gun === M.MEYDAN.GUN) && (!M.meydanGecerli(s) || M.kapali('meydan'))) s = null; for (const k in K.o) if (!M.guncelle(K.o[k])) delete K.o[k];
  for (const q of [s, ...Object.values(K.o)]) if (q && q.hedef == null) q.hedef = Infinity; // JSON sonsuzu null yazar; başlanmış tepsi kendi hedefiyle biter
  const tohum = () => (Math.random() * 2 ** 31) | 0;
  let W, H, G, B, hc, bx, by, elY, sbx, arY, arH, dpr, sur = null, parca = [], ucan = [], yazi = [], sars = 0, gosP = 0, dolum = 0, ipT = 0, kilit = false, tb = [];
  // Hareket durumu: gelen hamurlar, geri dönenler, patlayan kareler, parıltı, buhar, araba
  let elT = [0, 0, 0], donen = [], pop = [], parilti = [], buhar = [], halka = [], arX = 0, arHiz = 0, arHedef = 0, arZ = 0, arZh = 0, flas = 0, ambT = 0, bekT = 0;
  // Canlı sahne: kare ısısı, iniş kayması, gelen giden müşteriler, yanan sıra alevi, ışık huzmesi, sahne vuruşu, ustanın sevinci
  let isi = Array(64).fill(0), inis = null, mus = [], yanik = [], huzme = [], vur = 0, sevinc = 0, tema = 0;
  const temaBul = g => g > 0 ? Math.floor((g - 1) / 5) % 4 : g ? 1 : 2; // her 5 günde günün saati değişir
  let kay = 0, dondur = 0, gercek = 0; // kısa duraklama (hit-stop): oyun saati durur, gerçek saat akar
  const simdi = () => performance.now() - kay, dur = ms => { if (!az) dondur = Math.max(dondur, ms); }, yay = q => q >= 1 ? 1 : 1 - Math.pow(2, -9 * q) * Math.cos(q * 11);
  // Yavaş telefon iki yerde anlaşılır: (1) açılışta ilk 17 hamur görselinin hazırlanması YAVAS_MS'ten uzun sürerse oyun en çok 2 piksel oranıyla başlar: ilk saniyeler takılmaz,
  // sonradan çözünürlük değişip ekran donmaz (ölçüm, 4x yavaş işlemci: hızlıda ~35 ms, 2x ~70, 3x ~108, 4x ~140). (2) Oyun sırasında 45 karenin ortalaması 27 ms'yi geçerse 2'ye, orada da 33 ms'yi (saniyede 30 kare altı) geçerse 1,5'e düşer; görseller yalnız çözünürlük gerçekten değişiyorsa yeniden hazırlanır (oranı 2 olan telefonda ilk adım bir şey değiştirmez).
  // Açılışın ilk 1,5 saniyesi (giriş hareketi, ısınma) kare ölçümüne katılmaz; açılışta düşürüldüyse 4 saniyesi. Ölçüm: node scripts/kare_olc.mjs
  const YAVAS_MS = 90; let olcBas = performance.now() + 1500;
  let ilkBoy = true, yavas = 0, kareS = 0, kareN = 0, amb = false; // telefon yetişemezse çözünürlük düşer
  let sprite = {}, arka, cen = 0, guv = 0; // cen, guv: üst ve alt güvenli alan

  // ---- Çizim yardımcıları ----
  const { rr, dos, tuval, urun, yildizcik } = Cizim;
  function boyutla() {
    dpr = Math.min([3, 2, 1.5][yavas], devicePixelRatio || 1); W = innerWidth; H = innerHeight; cen = $('cen').offsetHeight; guv = $('alt').offsetHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const ust = 58 + cen;
    G = Math.min(W, 700, (H - ust) * .66); sbx = (W - G) / 2;
    hc = Math.floor((G - 46) / N); B = hc * N;
    const alan = H - ust; arH = Math.max(84, Math.min(170, alan - B - 46 - hc * 3.1)); arY = ust;
    bx = sbx + 30 + (G - 46 - B) / 2; by = arY + arH + 34;
    elY = by + B + 14 + (H - guv - by - B - 14) / 2;
    $('ust').style.width = G + 'px';
    const kisa = arH < 110; $('puan').style.fontSize = kisa ? '16px' : ''; $('puan').style.top = arY + arH * .757 - (kisa ? 10 : 13) + 'px';
    $('yaris').style.top = arY - 2 + 'px'; $('yaris').style.width = arabaW() + 'px'; $('ipucu').classList.toggle('k', kisa); $('ipucu').style.top = arY + Math.max(arH * .5, 60) + 'px'; $('ipucu').style.maxWidth = (kisa ? G - 16 : arabaW() - 12) + 'px'; // balon arabanın üstünde kalır: altındaki şerit sütun saatleri ve kalan hamle alevinindir
    const t0 = performance.now(), a = Math.round(hc * dpr), al = takili('araba'); Cizim.sec({ simit: takili('simit') }); sprite = {}; for (let t = 1; t < 6; t++) for (let p = 0; p < 2; p++) sprite[t + '' + p] = Cizim.kare(a, t, p); for (let t = 1; t < 6; t++) sprite[t + 'y'] = Cizim.pisen(a, t); sprite.k = Cizim.kare(a, 1, 2); sprite.a = Cizim.altinKare(a);
    if (ilkBoy) { ilkBoy = false; if (performance.now() - t0 > YAVAS_MS) { yavas = 1; olcBas += 2500; if (dpr > 2) return boyutla(); } } // yavaş telefon: sahne çizilmeden 2'den büyük piksel oranı 2'ye iner
    sprite.golY = Cizim.golge(a, 4 * dpr); sprite.golS = Cizim.golge(a, 10 * dpr); sprite.sm = simit(); sprite.araba = Cizim.araba(arabaW(), arH, dpr, al); sprite.boya = al + takili('simit'); { const t = sprite.teh = tuval(64, 64), g = t.getContext('2d'); g.fillStyle = Cizim.isik(g, 32, 32, 45, '#ff200000', '#ff200000', '#ff2000d0'); g.fillRect(0, 0, 64, 64); } sprite.teker = Cizim.teker(arH * .13, dpr); sprite.buhar = Cizim.leke(255, 255, 255); sprite.kor = Cizim.leke(255, 130, 30); sprite.duman = Cizim.leke(50, 40, 38); sprite.golge = Cizim.leke(0, 0, 0);
    arka = Cizim.sahne({ W, H, G, B, N, hc, bx, by, elY, sbx, dpr, alt: H - guv, tema }); ciz();
  }
  // Kırmızı simit arabası: camlı bölme hedefe yaklaştıkça simitle dolar. arX: gün başında gelir, gün bitince gider
  function araba(c, z) {
    const w = arabaW(), h = arH, X = W / 2 - w / 2 + arX, cy = arY + h * .24, ch = h * .4, wr = h * .13, iw = (w - 28) * .72, zip = az ? 0 : arZ;
    c.globalAlpha = .55; c.drawImage(sprite.golge, X - 12, arY + h - 9, w + 24, 18); c.globalAlpha = 1;
    for (const q of [.2, .8]) { c.save(); c.translate(X + w * q, arY + h - wr); c.rotate(arX / wr); c.drawImage(sprite.teker, -wr, -wr, wr * 2, wr * 2); c.restore(); }
    c.save(); c.translate(X + w / 2, arY + h - zip); c.rotate(az ? 0 : Math.sin(z / 90) * Math.min(.02, Math.abs(arHiz) / 20000)); c.scale(1 + zip * .0016, 1 - zip * .0016); c.translate(-w / 2, -h);
    const { arka: A, on: O, P } = sprite.araba, ww = w + 2 * P, hh = h + P, yer = -4; c.drawImage(A, -P, yer, ww, hh);
    c.save(); c.beginPath(); c.rect(14, cy - arY, w - 28, ch); c.clip();
    const a = ch * .62, sut = Math.floor(iw / (a * .7)), top = sut * 3, n = Math.round(top * Math.min(1, dolum)), bo = (iw - (sut - 1) * a * .7) / 2;
    c.save(); c.translate(14 + (w - 28) * .855, h * .24 + ch + 2); Cizim.usta(c, ch * .9, az ? 0 : z, { sapka: K.tak.sapka, hal: ustaHal(z), bak: sur ? Math.max(-1, Math.min(1, (sur.x - X - w * .85) / 120)) : 0 }); c.restore();
    for (let i = 0; i < n; i++) { const st = Math.floor(i / sut), kk = i % sut; c.drawImage(sprite.sm, 14 + bo + kk * a * .7 - a / 2 + (st % 2 ? a * .2 : 0), h * .24 + ch - a * .88 - st * a * .32, a, a); }
    c.restore(); c.drawImage(O, -P, yer, ww, hh);
    // Tabela ilerleme çubuğudur: hedefe kalan kısım loş, dolan kısım parlak
    const d = Math.max(0, Math.min(1, dolum)), ty = cy - arY + ch, th = h * .245; if (d < 1) { c.save(); rr(c, 0, ty, w, th, 11); c.clip(); c.fillStyle = '#3d0510'; c.globalAlpha = .36; c.fillRect(w * d, ty, w * (1 - d), th); c.restore(); }
    c.restore();
  }
  // Usta oyunu izler: alışta sevinir, sıra yanmak üzereyken telaşlanır, tepsi dolunca üzülür
  const tehlike = () => !kilit && !$('perde').classList.contains('a') && Object.keys(s.pis).some(id => s.pis[id] >= PISME && M.kalan(s, id) === 1);
  let tikT = 0;
  const ustaHal = z => z < sevinc ? 'mutlu' : kilit && !s.sinir && M.bitti(s) !== 'kazandi' ? 'uzgun' : kilit ? 'mutlu' : Object.keys(s.pis).some(id => s.pis[id] >= PISME && M.kalan(s, id) === 1) ? 'telas' : 'sakin';
  // Müşteri: siparişle gelir, sabrı azaldıkça yüzü asılır; alınca sevinerek, yetişmezse kızgın gider
  const musX = () => W / 2 - arabaW() / 2 - 33, musTip = () => (Math.abs(s.gun) + Math.floor(Math.abs(s.gun) / 6) + (s.sipBit || 0) + (s.kacan || 0)) % 6;
  function musGel(hemen) { if (hemen) mus = []; if (s.sip) mus.push({ tip: musTip(), x: hemen && az ? musX() : -45, git: false, mutlu: false, t: simdi() + (hemen ? 500 : 350) }); }
  function musGit(mutlu) { const m = mus.find(q => !q.git); if (m) { m.git = true; m.mutlu = mutlu; m.t = simdi() + (mutlu ? 700 : 250); } }
  const musSabir = () => s.sip?.sabir == null ? 1 : Math.max(0, s.sip.sabir / (s.sip.sabirMax || s.sip.sabir || 1));
  function musCiz(c, z) {
    const b = Math.min(82, arH * .54), zem = arY + arH; for (const m of mus) { const yol = Math.abs((m.git && z > m.t ? -60 : musX()) - m.x) > 2; c.save(); c.translate(m.x, zem - (yol && !az ? Math.abs(Math.sin(z / 95)) * 3 : m.mutlu && !az ? Math.abs(Math.sin(z / 120)) * 7 : 0));
      if (!az && !m.git && musSabir() < .35) c.rotate(Math.sin(z / 60) * .025); Cizim.musteri(c, b, az ? 0 : z + m.tip * 700, m.tip, { sabir: m.git ? 0 : musSabir(), mutlu: m.mutlu, yuru: yol && !az ? .5 + Math.sin(z / 95) * .5 : 0 }); c.restore(); }
  }
  const huy = i => [bx + (i % N) * hc, by + (i >> 3) * hc];
  // q: hazır gölge görseli, y: gölgenin aşağı kayması (px)
  function golgeCiz(p, X, Y, o, q, y) { const a = hc * o, k = a * q.width / Math.round(hc * dpr), e = (k - a) / 2; M.SEKIL[p][0].forEach(([dy, dx]) => x.drawImage(q, X + dx * a - e, Y + dy * a - e + y, k, k)); }
  function parcaCiz(p, X, Y, o, alfa = 1, alt = false) { const [h, , r] = M.SEKIL[p], a = hc * o; x.globalAlpha = alfa; h.forEach(([dy, dx], i) => x.drawImage(alt && !i ? sprite.a : sprite[r + '0'], X + dx * a, Y + dy * a, a, a)); x.globalAlpha = 1; }
  const boy = p => { const h = M.SEKIL[p][0]; return [1 + Math.max(...h.map(q => q[1])), 1 + Math.max(...h.map(q => q[0]))]; };
  const elOran = p => Math.min(.8, (G / 3 - 30) / (boy(p)[0] * hc), (H - guv - by - B - 56) / (boy(p)[1] * hc), 3 / boy(p)[1]); // tahtadan taşmaz
  const elX = k => sbx + G * (k + .5) / 3;
  // Öğreticide sırası gelen hamleler: [el, satır, sütun]
  const ogrYer = () => { if (K.ogren || s.gun !== 1 || s.hamle > 1) return []; const k = s.el.indexOf(3); return k < 0 ? [] : [[k, 4, 3], [k, 5, 2]].filter(([, r, c]) => M.sigar(s, 3, r, c)); };
  function hedefYer() { if (!sur) return null; const p = s.el[sur.k], [w, h] = boy(p), X = sur.x - w * hc / 2, Y = sur.y - h * hc - 46, c = Math.round((X - bx) / hc), r = Math.round((Y - by) / hc); return { p, X, Y, r, c, ok: M.sigar(s, p, r, c) }; }

  function ciz(z = simdi()) {
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.drawImage(arka, 0, 0, W, H); susler(x, z); araba(x, z); musCiz(x, z); atesCiz(x, z);
    x.save(); if (sars > 0 && !az) x.translate(Math.sin(z / 18) * sars, Math.cos(z / 23) * sars * .6); if (vur > 0 && !az) { const k = 1 + vur * .035; x.translate(bx + B / 2, by + B / 2); x.scale(k, k); x.translate(-bx - B / 2, -by - B / 2); }
    const pis = Object.keys(s.pis).map(Number), hu = new Map();
    pis.forEach(id => M.huc(id).forEach(i => hu.set(i, Math.max(hu.get(i) || 0, s.pis[id] + 1))));
    const at = sur && hedefYer(), dolar = new Set();
    if (at && at.ok) { const e = s.t.slice(); M.SEKIL[at.p][0].forEach(([y, q]) => e[(at.r + y) * N + at.c + q] = 1); for (let id = 0; id < 16; id++) if (!(id in s.pis) && M.huc(id).every(i => e[i])) M.huc(id).forEach(i => dolar.add(i)); }
    // Fırının ateşi: tepsinin dibinde hep yanar, pişen sıra ve seri alış arttıkça büyür
    { const g = Math.min(1, .35 + pis.length * .13 + s.ates * .06); x.save(); rr(x, bx - 5, by - 5, B + 10, B + 10, 14); x.clip(); x.globalAlpha = .8; Cizim.alev(x, bx + B / 2, by + B + 6, B + 12, hc * (.9 + g * 1.1), az ? 0 : z, g); x.restore(); }
    if (pis.length) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(.3, .09 * pis.length) + (az ? 0 : Math.sin(z / 400) * .02); x.drawImage(sprite.kor, bx - B * .15, by + B * .25, B * 1.3, B * 1.1); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; } // fırın, pişen sıra sayısı kadar ısınır
    for (let i = 0; i < N * N; i++) if (s.t[i]) {
      const [X, Y] = huy(i), t = s.t[i], sv = hu.get(i); let sc = 1;
      let bas = 0; if (tb[i]) { const q = (z - tb[i]) / 320; if (q < 0) sc = 1; else if (q < 1) { sc = 1 + Math.sin(q * Math.PI * 2) * .13 * (1 - q); bas = sc - 1; } else tb[i] = 0; }
      const hz = sv > PISME; if (hz && !az) sc *= 1 + Math.sin(z / 150 + (i % N + (i >> 3)) * .5) * .035;
      const ka = isi[i], [ix, iy] = inis && inis.h.has(i) ? [inis.x, inis.y].map(q => q * Math.pow(1 - Math.min(1, (z - inis.t) / 110), 2)) : [0, 0]; if (sv && !hz) sc *= 1 + Math.sin(ka * Math.PI) * .05 + (az ? 0 : Math.sin(z / 210 + i) * .012);
      const a = hc * sc, o = (hc - a) / 2; if (ix || iy) x.translate(ix, iy); if (bas) { x.save(); x.translate(X + hc / 2, Y + hc); x.scale(1 + bas, 1 - bas); x.translate(-X - hc / 2, -Y - hc); }
      if (t === KOMUR || t === ALTIN) x.drawImage(t === KOMUR ? sprite.k : sprite.a, X + o, Y + o, a, a);
      else { // çiğ, kabaran, pişmiş: renk yumuşak geçer
        const kat = (q, g) => { if (g <= 0) return; x.globalAlpha = Math.min(1, g); x.drawImage(sprite[t + q], X + o, Y + o, a, a); };
        if (ka < .5) { kat('0', 1); kat('y', ka * 2); } else { if (ka < .99) kat('y', 1); kat('1', ka * 2 - 1); } x.globalAlpha = 1;
      }
      if (dolar.has(i)) { x.fillStyle = `rgba(255,255,255,${az ? .4 : .34 + Math.sin(z / 110) * .14})`; rr(x, X + 2, Y + 2, hc - 4, hc - 4, hc * .18); x.fill(); }
      if (bas) x.restore(); if (ix || iy) x.translate(-ix, -iy);
    }
    // Pişen sıranın altında kor ışığı, dolan sırada geçen parıltı, alınan karelerin sırayla patlaması
    x.globalCompositeOperation = 'lighter'; for (const id of pis) if (s.pis[id] < PISME) { const st = id < N; x.globalAlpha = .2 + (az ? 0 : Math.sin(z / 170 + id) * .09); x.drawImage(sprite.kor, ...(st ? [bx - hc, by + (id - .3) * hc, B + 2 * hc, hc * 1.6] : [bx + (id - N - .3) * hc, by - hc, hc * 1.6, B + 2 * hc])); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    for (const q of parilti) { const u = (z - q.t) / 520; if (u < 0) continue; const st = q.id < N, m = (u * 1.5 - .25) * B; x.save(); x.beginPath(); st ? x.rect(bx, by + q.id * hc, B, hc) : x.rect(bx + (q.id - N) * hc, by, hc, B); x.clip(); x.globalAlpha = .75; const g = st ? x.createLinearGradient(bx + m - 60, 0, bx + m + 60, 0) : x.createLinearGradient(0, by + m - 60, 0, by + m + 60); g.addColorStop(0, '#ffffff00'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(bx, by, B, B); x.restore(); }
    for (const q of yanik) { const u = (z - q.t) / 750, st = q.id < N, g = Math.sin(Math.min(1, u) * Math.PI); x.save(); x.globalAlpha = g; if (st) { rr(x, bx, by + (q.id - 1) * hc, B, hc * 2 - 1, hc * .22); x.clip(); Cizim.alev(x, bx + B / 2, by + (q.id + 1) * hc + 5, B + 16, hc * 1.8, z, 1); } else for (let r = 1; r < 5; r++) Cizim.alev(x, bx + (q.id - N + .5) * hc, by + r * 2 * hc, hc * 1.1, hc * 2.2, z + r * 90, 1); x.restore(); }
    for (const q of huzme) { const u = (z - q.t) / 850, R = B * (.35 + u * .5); x.save(); x.beginPath(); x.rect(bx - 5, by - 5, B + 10, B + 10); x.clip(); x.translate(q.x, q.y); x.rotate(u * .9); x.globalAlpha = (1 - u) * (1 - u) * .5; x.globalCompositeOperation = 'lighter'; x.fillStyle = '#ffc247'; x.beginPath(); for (let i = 0; i < 12; i++) { const k = i * Math.PI / 6; x.moveTo(0, 0); x.lineTo(Math.cos(k) * R, Math.sin(k) * R); x.lineTo(Math.cos(k + .24) * R, Math.sin(k + .24) * R); } x.fill(); x.restore(); }
    for (const q of pop) { const u = (z - q.t) / 300; if (u >= 1) continue; const [X, Y] = huy(q.i), e = Math.max(0, u), k = e < .35 ? 1 + e * .9 : 1.31 * (1 - (e - .35) / .65); x.save(); x.translate(X + hc / 2, Y + hc / 2); x.rotate(e * e * q.d); x.scale(k, k); x.globalAlpha = 1; x.drawImage(q.r === KOMUR ? sprite.k : q.r === ALTIN ? sprite.a : sprite[q.r + '1'], -hc / 2, -hc / 2, hc, hc); if (e > 0) { x.globalAlpha = (1 - e) * .7; rr(x, -hc / 2, -hc / 2, hc, hc, hc * .2); dos(x, '#fff'); } x.restore(); }
    for (const q of halka) { const u = (z - q.t) / 420; x.globalAlpha = (1 - u) * .7; x.strokeStyle = q.r; x.lineWidth = 5 * (1 - u) + .5; x.beginPath(); x.ellipse(q.x, q.y, q.b * (.6 + u * .7), q.c * (.6 + u * .7), 0, 0, 7); x.stroke(); } x.globalAlpha = 1;
    if (at && at.ok) { parcaCiz(at.p, bx + at.c * hc, by + at.r * hc, 1, .55, s.alt === sur.k); x.strokeStyle = '#fffaf0'; x.lineWidth = 2.5; M.SEKIL[at.p][0].forEach(([dy, dx]) => { rr(x, bx + (at.c + dx) * hc + 2.5, by + (at.r + dy) * hc + 2.5, hc - 5, hc - 5, hc * .2); x.stroke(); }); } // ineceği yer: yarı saydam hamur + açık çerçeve
    // Gerilim: yanmak üzere olan sıra varken fırın kızarır; seri alışta fırın ağzı parlar
    if (tehlike()) { x.save(); rr(x, bx - 5, by - 5, B + 10, B + 10, 14); x.clip(); x.globalAlpha = az ? .45 : .42 + Math.sin(z / 130) * .28; x.drawImage(sprite.teh, bx - 5, by - 5, B + 10, B + 10); x.restore(); }
    if (s.ates >= 2 && s.hamle - s.sonAl <= ATES) { x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#ffae3c'; x.globalAlpha = Math.min(.7, .13 * s.ates) * (az ? 1 : .8 + Math.sin(z / 90) * .2); x.lineWidth = 2 + s.ates * 1.2; rr(x, bx - 7, by - 7, B + 14, B + 14, 16); x.stroke(); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    // Sıra saatleri: pişerken dolan saat, hazırken alev içinde kalan hamle; son hamlede kırmızı ve titrek
    const cer = (id, k) => id < N ? rr(x, bx - k, by + id * hc - k, B + 2 * k, hc + 2 * k, 9) : rr(x, bx + (id - N) * hc - k, by - k, hc + 2 * k, B + 2 * k, 9);
    const sikisik = pis.length && !s.el.some(p => p != null && M.yerler(s, p).length), gorulen = new Set();
    for (const id of pis) if (s.pis[id] >= PISME && !gorulen.has(id)) { // birlikte çıkacak sıralar tek renkle çevrilir, kaç kat olduğu yazar
      const g = M.grup(s, id), son = g.some(q => s.pis[q] >= PISME && M.kalan(s, q) === 1); g.forEach(q => gorulen.add(q));
      x.strokeStyle = son ? '#ff4530' : '#fff'; x.lineWidth = sikisik && !az ? 5 + Math.sin(z / 95) * 2 : 3; g.forEach(q => { cer(q, 1); x.stroke(); });
      if (g.length > 1) { const q = Math.min(...g), X = q < N ? bx + B - 16 : bx + (q - N + .5) * hc, Y = q < N ? by + q * hc : by + B - 8; rr(x, X - 17, Y - 12, 34, 24, 12); dos(x, '#4a1d16'); x.fillStyle = '#ffd75e'; x.font = '800 17px "Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('×' + g.length, X, Y + 1.5); }
    }
    x.strokeStyle = '#ffd75e'; x.lineWidth = 2.5; x.setLineDash([7, 6]); x.lineDashOffset = az ? 0 : -z / 70; for (const id of pis) if (!gorulen.has(id)) { cer(id, 0); x.stroke(); } x.setLineDash([]); // pişen sıra: yürüyen kesik çerçeve (hazır sıra düz çerçeve)
    for (const id of pis) {
      const satir = id < N, t = s.pis[id], hz = t >= PISME, son = hz && M.kalan(s, id) === 1, sal = son && !az ? Math.sin(z / 40) * 1.5 : 0, X = (satir ? bx - 16 : bx + (id - N + .5) * hc) + sal, Y = satir ? by + (id + .5) * hc : by - 15;
      x.lineWidth = 2; x.strokeStyle = '#4a1d16'; if (!hz) { x.beginPath(); x.arc(X, Y, 12, 0, 7); dos(x, '#fff3d9'); x.stroke(); x.beginPath(); x.moveTo(X, Y); x.arc(X, Y, 8.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (t + 1) / (PISME + 1)); dos(x, '#c96a06'); continue; }
      x.beginPath(); x.moveTo(X + 2, Y - 21); x.bezierCurveTo(X + 6, Y - 14, X + 14, Y - 9, X + 14, Y + 1); x.arc(X, Y + 1, 14, 0, Math.PI); x.bezierCurveTo(X - 14, Y - 7, X - 7, Y - 9, X + 2, Y - 21); dos(x, son ? '#c81e10' : '#ffc83d'); x.stroke();
      x.fillStyle = son ? '#fff' : '#4a1d16'; x.font = '800 17px "Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(M.kalan(s, id) + (son ? '!' : ''), X, Y + 2.5);
    }
    x.restore();
    // El
    s.el.forEach((p, k) => { if (p == null || (sur && sur.k === k)) return; const ge = az ? 1 : yay((z - elT[k]) / 620), var_ = M.yerler(s, p).length; if (z < elT[k] || donen.some(q => q.k === k)) return; const o = elOran(p) * Math.max(.01, ge), [w, h] = boy(p), sal = az || !var_ ? 0 : Math.sin(z / 620 + k * 2.1) * 2.2;
      x.save(); x.translate(elX(k), elY + 6 + sal); if (!az) x.rotate(Math.sin(z / 900 + k * 1.7) * (var_ ? .018 : 0)); x.globalAlpha = 1; if (var_) golgeCiz(p, -w * hc * o / 2, -h * hc * o / 2, o, sprite.golY, 5); parcaCiz(p, -w * hc * o / 2, -h * hc * o / 2, o, var_ ? 1 : .38, s.alt === k); x.restore(); });
    for (const q of donen) { const u = Math.min(1, (z - q.t) / 260), e = 1 - Math.pow(1 - u, 3), o0 = elOran(q.p), o = 1 + (o0 - 1) * e, [w, h] = boy(q.p), X1 = elX(q.k) - w * hc * o0 / 2, Y1 = elY + 6 - h * hc * o0 / 2; parcaCiz(q.p, q.X + (X1 - q.X) * e, q.Y + (Y1 - q.Y) * e, o, 1, q.alt); }
    if (at) { const [w, h] = boy(at.p), q = az ? 1 : Math.min(1, (z - sur.t) / 140), o = elOran(at.p) + (1.04 - elOran(at.p)) * (1 - (1 - q) * (1 - q)); x.save(); x.translate(at.X + w * hc / 2, at.Y + h * hc / 2); if (!az) x.rotate(sur.egim); golgeCiz(at.p, -w * hc * o / 2, -h * hc * o / 2, o, sprite.golS, 16); parcaCiz(at.p, -w * hc * o / 2, -h * hc * o / 2, o, 1, s.alt === sur.k); x.restore(); }
    else if (ogrYer().length && !kilit) { // el işareti
      const [ek, er, ec] = ogrYer()[0];
      const q = az ? .6 : (z / 1500) % 1, e = Math.min(1, q * 1.4), u = e * e * (3 - 2 * e), X = elX(ek), hx = bx + (ec + 1.5) * hc, hy = by + (er + 1) * hc, px = X + (hx - X) * u, py = elY + 8 + (hy - elY - 8) * u;
      parcaCiz(s.el[ek], px - 1.5 * hc * .9, py - hc, .9, .75); x.save(); x.translate(px, py - 4); Cizim.el(x, Math.max(52, hc * 1.35)); x.restore();
    }
    for (const q of buhar) { const u = q.t, b = q.b * (.5 + u); x.globalAlpha = q.o * Math.sin(Math.min(1, u) * Math.PI); if (q.k === 'kor') x.globalCompositeOperation = 'lighter'; x.drawImage(sprite[q.k], q.x - b / 2, q.y - b / 2, b, b); x.globalCompositeOperation = 'source-over'; } x.globalAlpha = 1;
    if (flas > 0) { x.globalAlpha = flas; x.globalCompositeOperation = 'lighter'; x.drawImage(sprite.kor, bx - B * .4, by - B * .4, B * 1.8, B * 1.8); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
    parca.forEach(p => { x.globalAlpha = Math.max(0, p.o); x.fillStyle = p.r; if (p.y4) return yildizcik(x, p.x, p.y, p.b * Math.sin(Math.max(0, p.o) * Math.PI), p.r, p.o); if (p.w) { x.save(); x.translate(p.x, p.y); x.rotate(p.o * p.w); x.fillRect(-p.b, -p.b * .5, p.b * 2, p.b * Math.cos(p.o * 14)); x.restore(); return; } x.beginPath(); x.arc(p.x, p.y, p.b, 0, 7); x.fill(); }); x.globalAlpha = 1;
    ucan.forEach(u => { if (u.t < 0) return; const q = u.t, e = q * q * (3 - 2 * q), a = hc * (1 - q * .35), X = u.x + (u.X - u.x) * e, Y = u.y + (u.Y - u.y) * e - Math.sin(q * Math.PI) * 50; x.save(); x.translate(X, Y); x.rotate(q * u.d); x.drawImage(u.r === ALTIN ? sprite.a : sprite[u.r + '1'], -a / 2, -a / 2, a, a); x.restore(); });
    yazi.forEach(y => { if (y.t < -.3) return; const e = Math.min(1, Math.max(0, (y.t - (y.bas || 0)) * 6)); x.globalAlpha = Math.min(1, (1 - y.t) * 3); x.font = `800 ${y.b * (1 + (1 - e) * .6)}px "Baloo 2",sans-serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 8; x.strokeStyle = '#4a1d16'; x.fillStyle = y.r; x.strokeText(y.m, y.x, y.y - Math.max(0, y.t) * 40); x.fillText(y.m, y.x, y.y - Math.max(0, y.t) * 40); x.globalAlpha = 1; });
  }
  // ---- Dükkân süsleri: toplanan yıldızla sırayla açılır, sahnede kalır ----
  const SUS = M.YOL.filter(q => q.sus != null).map(q => q.y), susVar = i => K.yil >= SUS[i];
  // Takılı görünüm: seçilmemişse varsayılan (42 yıldızdan sonra araba kendiliğinden altın)
  const takili = k => M.gorunumVar(k, K.tak[k]) ? K.tak[k] : { araba: susVar(5) ? 'altinA' : 'kirmizi', simit: 'susam', sapka: 'kep' }[k]; // bilinmeyen ad (bozuk kayıt) varsayılana düşer
  function susCiz(c, i, X, Y, b, z = 0) { // (X, Y) alt orta nokta, b boy, z zaman (0: durur)
    c.save(); c.translate(X, Y); c.scale(b / 60, b / 60); const sal = z ? Math.sin(z / 700 + i) : 0;
    if (i === 0) { c.translate(0, -60); c.rotate(sal * .16); c.translate(0, 60); } if (i === 1) c.transform(1, 0, -sal * .05, 1, 0, 0);
    const D = (px, py, q, f) => { c.fillStyle = f; c.beginPath(); c.arc(px, py, q, 0, 7); c.fill(); }, E = (px, py, w, h, f, q = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(px, py, w, h, q, 0, 7); c.fill(); };
    if (i === 0) { // nazar boncuğu
      c.strokeStyle = '#fff3d9'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -60); c.lineTo(0, -42); c.stroke();
      D(0, -23, 20, '#123f8f'); D(0, -24, 19, '#1f5fc4'); D(0, -24, 12.5, '#fff'); D(0, -24, 8, '#6cc4f0'); D(0, -24, 4, '#14213d'); E(-9, -36, 5, 2.5, '#ffffff90', -.6);
    } else if (i === 1) { // sardunya
      for (const [a, d] of [[-12, -30], [12, -31], [0, -40], [-6, -25], [8, -24]]) E(a, d, 9, 7, '#2f8f4e', a / 20);
      for (const [a, d] of [[-13, -38], [11, -41], [0, -49], [-3, -34]]) { for (let q = 0; q < 5; q++) D(a + Math.cos(q * 1.26) * 4.5, d + Math.sin(q * 1.26) * 4.5, 3.6, '#ff4f6d'); D(a, d, 2.4, '#ffd75e'); }
      c.fillStyle = '#c4562c'; c.beginPath(); c.moveTo(-16, -20); c.lineTo(16, -20); c.lineTo(11, 0); c.lineTo(-11, 0); c.fill(); rr(c, -18, -25, 36, 8, 3); dos(c, '#e0703f');
    } else if (i === 2) { // fırın kedisi
      c.strokeStyle = '#e88b3a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(12, -5); c.quadraticCurveTo(29 + sal * 3, -7, 22 + sal * 7, -24 - sal * 2); c.stroke(); if (z) c.scale(1 - Math.sin(z / 480) * .012, 1 + Math.sin(z / 480) * .018);
      E(0, -13, 15, 14, '#f29a45'); E(0, -9, 8, 9, '#fff0d8'); c.fillStyle = '#f29a45';
      for (const q of [-1, 1]) { c.beginPath(); c.moveTo(q * 15, -34); c.lineTo(q * 13, -54); c.lineTo(q * 3, -44); c.fill(); }
      E(0, -34, 16, 13.5, '#f29a45'); c.strokeStyle = '#c96f22'; c.lineWidth = 2.5; for (const q of [-5, 0, 5]) { c.beginPath(); c.moveTo(q, -46); c.lineTo(q * .8, -41); c.stroke(); }
      E(0, -29, 7, 5, '#fff0d8'); const kapa = z && z % 3400 < 150; for (const q of [-1, 1]) { E(q * 7, -35, 2.6, kapa ? .6 : 3.6, '#33201a'); if (!kapa) D(q * 7 + 1, -36.5, 1, '#fff'); E(q * 7, -1.5, 5, 3, '#fff0d8'); } E(0, -31, 2, 1.5, '#e0607a');
    } else if (i === 3) { // ampuller
      c.strokeStyle = '#3a1a14'; c.lineWidth = 2; c.beginPath(); c.moveTo(-28, -50); c.quadraticCurveTo(0, -28, 28, -50); c.stroke();
      [-20, -7, 7, 20].forEach((q, k) => D(q, -34 - Math.abs(q) * .3, 6, ['#ffd75e', '#ff7a4d', '#4fc79a', '#f27fae'][k]));
    } else if (i === 4) { // semaver
      rr(c, -11, -4, 22, 4, 2); dos(c, '#8a5a12'); c.fillStyle = '#e3a52a'; c.beginPath(); c.moveTo(-8, -4); c.quadraticCurveTo(-22, -26, -10, -38); c.lineTo(10, -38); c.quadraticCurveTo(22, -26, 8, -4); c.fill();
      c.fillStyle = '#ffd75e'; c.beginPath(); c.moveTo(-6, -7); c.quadraticCurveTo(-15, -26, -7, -36); c.lineTo(-3, -36); c.quadraticCurveTo(-9, -24, -2, -7); c.fill();
      rr(c, -12, -41, 24, 4, 2); dos(c, '#b87a16'); E(0, -47, 10, 8, '#1b8f93'); E(0, -47, 8, 6, '#4fc7c2'); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-7, -47); c.lineTo(7, -47); c.stroke(); D(0, -56, 2.5, '#d3263a'); rr(c, 14, -20, 9, 4, 2); dos(c, '#b87a16');
    } else { // altın araba
      for (const q of [-15, 15]) { D(q, -5, 6, '#3a1a14'); D(q, -5, 2.5, '#ffd75e'); }
      c.fillStyle = '#cfeff0'; c.fillRect(-24, -42, 48, 16); rr(c, -26, -26, 52, 17, 6); dos(c, '#b87a16'); rr(c, -26, -28, 52, 16, 6); dos(c, '#ffc83d');
      for (let k = 0; k < 5; k++) { const f = k % 2 ? '#fff3d9' : '#e3a52a'; c.fillStyle = f; c.fillRect(-28 + k * 11.2, -54, 11.3, 12); D(-22.4 + k * 11.2, -42, 5.6, f); }
    }
    c.restore();
  }
  const arabaW = () => Math.min(G - 124, 330);
  function susler(c, z) {
    if (az) z = 0;
    const w = arabaW(), sol = W / 2 - w / 2 - 33, sag = W / 2 + w / 2 + 33, b = Math.min(54, arH * .43), zem = arY + arH - 2;
    if (susVar(0)) susCiz(c, 0, sol, arY + b * .95, b * .85, z);
    if (susVar(1)) s.sip ? susCiz(c, 1, sag + (susVar(2) ? 8 : 0), zem, b * (susVar(2) ? 1.3 : 1), z) : susCiz(c, 1, sol, zem, b, z); if (susVar(2)) susCiz(c, 2, sag, zem, b, z); if (susVar(4)) susCiz(c, 4, sag, arY + b, b * .9);
    if (susVar(3)) for (let k = 0; k < 6; k++) { const a = sbx + G * k / 6, d = G / 6, y0 = by - 30; c.strokeStyle = '#3a1a14'; c.lineWidth = 2; c.beginPath(); c.moveTo(a, y0); c.quadraticCurveTo(a + d / 2, y0 + 14, a + d, y0); c.stroke(); c.globalAlpha = az ? 1 : .75 + Math.sin(z / 400 + k * 2) * .25; c.fillStyle = ['#ffd75e', '#ff7a4d', '#4fc79a'][k % 3]; c.beginPath(); c.arc(a + d / 2, y0 + 9, 5, 0, 7); c.fill(); c.globalAlpha = 1; }
  }
  // Arabanın tabelasında ateş kademesi ve sönmesine kalan hamle
  function atesCiz(c, z) {
    const kal = ATES - (s.hamle - s.sonAl); if (s.ates < 2 || kal < 0 || Math.abs(arX) > 2) return;
    const w = arabaW(), X = W / 2 - w / 2 + 22, Y = arY + arH * .757, k = az ? 1 : 1 + Math.sin(z / 110) * .06, h = Math.min(13, arH * .1);
    const alev = (b, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(X, Y - b * 1.25 * k); c.bezierCurveTo(X + b * 1.3, Y - b * .2, X + b * .9, Y + b, X, Y + b); c.bezierCurveTo(X - b * .9, Y + b, X - b * 1.3, Y - b * .1, X - b * .35, Y - b * .45); c.fill(); };
    alev(h, '#ff9d2e'); alev(h * .6, '#fff0a8'); c.fillStyle = '#fff'; c.font = '800 15px "Baloo 2",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('×1' + (K.dil === 'tr' ? ',' : '.') + (s.ates - 1), X + h + 2, Y + 1);
    for (let i = 0; i < ATES; i++) { c.beginPath(); c.arc(W / 2 + w / 2 - 19 - i * 11, Y, 3.6, 0, 7); c.fillStyle = i < kal ? '#ffe27a' : '#5a0a14'; c.fill(); if (i >= kal) { c.strokeStyle = '#ffb9a0'; c.lineWidth = 1.2; c.stroke(); } } // kalan hamle: dolu nokta; biten: içi boş halka
  }
  // ---- Döngü: yalnız hareket varken çizer ----
  let son = 0, uyan = 0, donuyor = false;
  const kipir = (ms = 400) => { uyan = Math.max(uyan, simdi() + ms); if (ambT) { clearTimeout(ambT); ambT = 0; donuyor = false; } if (!donuyor) { donuyor = true; son = simdi(); gercek = performance.now(); requestAnimationFrame(dong); } };
  const bug = (k, X, Y, b, o, vx, vy, h) => buhar.length < 90 && buhar.push({ k, x: X, y: Y, b, o, vx, vy, h, t: 0 });
  // Sahnenin kendi kendine yaşayan kısmı: hazır sıradan buhar, pişen sıradan kıvılcım, semaver buğusu
  function yasat(dt) {
    if (az) return; const ol = n => Math.random() < n * dt, R = Math.random;
    for (const id of Object.keys(s.pis)) { const h = M.huc(+id), hz = s.pis[id] >= PISME; if (ol(hz ? 9 : 5)) { const [X, Y] = huy(h[Math.floor(R() * N)]); if (hz) bug('buhar', X + hc * R(), Y + hc * .3, hc * (.6 + R() * .5), .5, (R() - .5) * 12, -26 - R() * 16, .8); else parca.push({ x: X + hc * R(), y: Y + hc * .8, vx: (R() - .5) * 20, vy: -30 - R() * 40, g: -20, o: 1, s: 1.3, b: 1 + R() * 1.8, r: R() > .5 ? '#ffb347' : '#ff7b2e' }); } }
    if (ol(3)) parca.push({ x: bx + B * R(), y: by + B - 4, vx: (R() - .5) * 26, vy: -45 - R() * 60, g: -12, o: 1, s: .6 + R() * .4, b: .8 + R() * 1.6, r: R() > .5 ? '#ffb347' : '#ff7b2e', am: 1 });
    if (sur && Math.abs(sur.egim) > .03 && ol(26)) parca.push({ x: sur.x + (R() - .5) * hc * 2, y: sur.y - 46 - R() * hc, vx: (R() - .5) * 20, vy: 20, g: 90, o: .8, s: 1.6, b: 1 + R() * 2, r: '#fffaf0' });
    if (susVar(4) && ol(2.5)) bug('buhar', W / 2 + arabaW() / 2 + 33 + (R() - .5) * 5, arY + 2, 15, .45, 3, -13, .6);
    if (dolum > .15 && Math.abs(arX) < 2 && ol(1.6)) bug('buhar', W / 2 + (R() - .5) * arabaW() * .7, arY + arH * .45, 24, .4, 4, -14, .6);
    if (ol(1.3)) parca.push({ x: W * R(), y: arY + (by - arY) * R(), vx: 4 + R() * 7, vy: 2 + R() * 5, g: 0, o: 1, s: .3, b: 2 + R() * 2.5, r: '#fff6d0a0', y4: 1 }); // ışıkta uçuşan un
    if (Math.abs(arX) < 2 && ol(.6)) yildizlar(W / 2 + (R() - .5) * arabaW() * .9, arY + arH * (.66 + R() * .2)); // tabelada pırıltı
    if (s.alt != null && s.el[s.alt] != null && ol(3)) yildizlar(elX(s.alt) + (R() - .5) * 60, elY + (R() - .5) * 50);
  }
  const konfeti = (X, Y, n, v = 320) => { for (let i = 0; i < (az ? 0 : n); i++) { const q = -Math.PI / 2 + (Math.random() - .5) * 2.2, h = v * (.4 + Math.random()); parca.push({ x: X, y: Y, vx: Math.cos(q) * h, vy: Math.sin(q) * h, g: 420, o: 1, s: .5 + Math.random() * .3, b: 3 + Math.random() * 3, r: ['#ffc83d', '#d3263a', '#fff3d9', '#37b98a', '#3a9fe0', '#ee6b9f'][i % 6], w: 5 + Math.random() * 9 }); } };
  const yildizlar = (X, Y) => parca.push({ x: X, y: Y, vx: 0, vy: -8, g: 0, o: 1, s: 1.5, b: 5 + Math.random() * 4, r: '#fff6b0', y4: 1 });
  function dong(z) {
    { const g = performance.now(); if (dondur > 0) { const d = Math.min(dondur, Math.max(0, g - gercek)); dondur -= d; kay += d; } gercek = g; z = simdi(); }
    if (z > tikT && tehlike()) { tikT = z + 640; cal('tik'); }
    if (!amb && z - son < 250 && z > olcBas) { kareS += z - son; if (++kareN === 45) { if (kareS / 45 > (yavas ? 33 : 27) && yavas < 2) { if ([3, 2, 1.5][++yavas] < dpr) boyutla(); } kareS = kareN = 0; } } amb = false;
    const dt = Math.min(.05, Math.max(0, (z - son) / 1000)); son = z; sars = Math.max(0, sars - dt * 22); flas = Math.max(0, flas - dt * 1.6); vur = Math.max(0, vur - dt * 4);
    const arO = arX; arX += (arHedef - arX) * Math.min(1, dt * (arHedef ? 3 : 5)); if (Math.abs(arHedef - arX) < .5) arX = arHedef; arHiz = dt ? (arX - arO) / dt : 0; arZh -= (arZ * 260 + arZh * 14) * dt; arZ = Math.max(-6, Math.min(16, arZ + arZh * dt)); if (Math.abs(arZ) + Math.abs(arZh) < .3) arZ = arZh = 0;
    $('puan').style.transform = `translate(calc(-50% + ${arX.toFixed(1)}px), ${-arZ.toFixed(1)}px)`;
    if (sur) { const h = Math.max(-1, Math.min(1, (sur.x - (sur.px ?? sur.x)) / 14)); sur.px = sur.x; sur.egim += (h * .16 - sur.egim) * Math.min(1, dt * 12); }
    // Kareler yavaş yavaş kızarır
    { const hd = Array(64).fill(0); for (const id in s.pis) { const v = s.pis[id] >= PISME ? 1 : (s.pis[id] + 1) / (PISME + 1.4); M.huc(+id).forEach(i => hd[i] = Math.max(hd[i], v)); } for (let i = 0; i < 64; i++) isi[i] = !hd[i] || az ? hd[i] : hd[i] - isi[i] < .012 ? hd[i] : isi[i] + (hd[i] - isi[i]) * Math.min(1, dt * 10); }
    mus = mus.filter(m => { if (z < m.t) return true; const X = m.git ? -60 : musX(), y = X - m.x, h = 150 * dt; m.x = az || Math.abs(y) <= h ? X : m.x + Math.sign(y) * h; return !(m.git && m.x <= -59); });
    yanik = yanik.filter(q => z - q.t < 750); huzme = huzme.filter(q => z - q.t < 850); if (inis && z - inis.t > 110) inis = null;
    yasat(dt); buhar = buhar.filter(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.t += dt * q.h; return q.t < 1; });
    pop = pop.filter(q => z - q.t < 300); parilti = parilti.filter(q => z - q.t < 520); halka = halka.filter(q => z - q.t < 420); donen = donen.filter(q => z - q.t < 260);
    gosP += (s.puan - gosP) * Math.min(1, dt * 7); if (s.puan - gosP < 1) gosP = s.puan;
    const hd = s.sinir ? M.meydanPuan(s) / (s.mo.rakip?.p || 1000) : s.gun ? s.puan / s.hedef : s.puan / Math.max(1000, K.rekor); dolum += (hd - dolum) * Math.min(1, dt * 4);
    parca = parca.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.o -= dt * p.s; return p.o > 0; });
    ucan = ucan.filter(u => { u.t += dt * 1.7; if (u.t < 1) { if (u.t > 0 && !yavas && Math.random() < dt * 22) { const q = u.t, e = q * q * (3 - 2 * q); yildizlar(u.x + (u.X - u.x) * e, u.y + (u.Y - u.y) * e - Math.sin(q * Math.PI) * 50); } return true; } arZh += 26; sac(u.X, u.Y, 2, ['#ffe27a', '#fff'], 70); return false; }); yazi = yazi.filter(y => (y.t += dt * .8) < 1);
    yaz(); ciz(z);
    const el = ogrYer().length;
    if (sur || el && !az || parca.some(p => !p.y4 && !p.am) || yanik.length || huzme.length || vur || z < sevinc || mus.some(m => m.git || m.x !== musX()) || ucan.length || yazi.length || pop.length || parilti.length || halka.length || donen.length || flas || arX !== arHedef || arZ || Object.keys(s.pis).length || z < uyan || gosP !== s.puan) requestAnimationFrame(dong);
    else if (az || document.hidden || $('perde').classList.contains('a')) donuyor = false;
    else ambT = setTimeout(() => { ambT = 0; amb = true; gercek = performance.now(); requestAnimationFrame(dong); }, 45); // yalnız kedi, nazar, hamur salınımı: pil için saniyede ~20 kare
  }
  const sac = (X, Y, n, r, v = 160, g = 300) => { for (let i = 0; i < (az ? 0 : n); i++) { const q = Math.random() * 7, h = v * (.3 + Math.random()); parca.push({ x: X, y: Y, vx: Math.cos(q) * h, vy: Math.sin(q) * h - 40, g, o: 1, s: 1.2 + Math.random(), b: 1.5 + Math.random() * 3.5, r: r[i % r.length] }); } };
  // ---- Yazılar ----
  let yz = '';
  function yaz() {
    const mp = s.sinir && M.meydanPuan({ puan: gosP }), m = s.sinir ? s.mo.rakip ? `${mp} / ${s.mo.rakip.p}` : L().puan(mp) : s.gun ? `${bin(gosP)} / ${bin(s.hedef)}` : `${bin(gosP)}  ·  ${L().rekor} ${bin(Math.max(K.rekor, s.puan))}`;
    if (m !== yz) $('puan').textContent = yz = m;
  }
  function baslik() { $('gun').textContent = s.sinir ? L().mo.hamle(s.sinir - s.hamle) : s.gun > 0 ? L().gun(s.gun) : s.gun ? L().gt : L().sonsuz; $('seri').textContent = s.gun > 0 && K.seri > 1 ? L().seri(K.seri) : ''; sonSip = ''; sipYaz(); onde = 1; yarisYaz(); document.documentElement.lang = K.dil; $('menuB').setAttribute('aria-label', L().menu); $('gun').classList.toggle('k', s.gun === -1); $('dik').textContent = L().dik; yz = ''; yaz(); rozetYaz(); }
  let sonSip = '';
  function sipYaz() {
    const e = $('sip'), q = s.sip; e.hidden = !q; if (!q) return; const S = $('sipS'), son = q.sabir != null && q.sabir <= 3; S.hidden = q.sabir == null; S.firstChild.style.width = musSabir() * 100 + '%'; e.classList.toggle('son', son);
    e.setAttribute('aria-label', L().ister + ': ' + q.kalan + (q.sabir == null ? '' : ', ' + L().sabirK(q.sabir))); const m = q.r + ':' + q.kalan; if (m === sonSip) return; sonSip = m;
    const g = $('sipC').getContext('2d'); g.clearRect(0, 0, 96, 96); g.drawImage(sprite[q.r + '1'], 0, 0, 96, 96); $('sipN').textContent = q.kalan;
    e.classList.remove('t'); void e.offsetWidth; e.classList.add('t');
    if (!K.sipO2 && !s.hamle) setTimeout(sipAnlat, 1100);
  }
  // Komşu fırınla yarış: iki şerit; komşu öne geçince ya da sen geçince büyük uyarı
  let onde = 1;
  function yarisYaz(duyur) {
    const e = $('yaris'), y = M.komsu_yarisi(s); e.hidden = !y; if (!y) return; const ben = Math.min(1, s.puan / s.hedef), [a, , b] = e.children, T = L();
    a.textContent = T.sen; b.textContent = T.komsu; e.children[1].style.setProperty('--o', ben * 100 + '%'); e.children[3].style.setProperty('--o', y.oran * 100 + '%');
    e.setAttribute('aria-label', T.sen + ' %' + Math.round(ben * 100) + ', ' + T.komsu + ' %' + Math.round(y.oran * 100));
    const simdiOnde = y.oran < .25 ? 1 : y.oran > ben + .1 ? 0 : ben > y.oran + .03 ? 1 : onde;
    if (duyur && simdiOnde !== onde && !M.bitti(s)) { ipucu(simdiOnde ? T.gectin : T.gecti, 2400, !simdiOnde, simdiOnde ? EMO.kol : EMO.uyari); ipKilit = simdi() + 2400; }
    onde = simdiOnde;
  }
  let ipKilit = 0;
  // İlk siparişte bir kez: sayının ve sabrın ne olduğunu söyler; başka ipucu açıksa onun kapanmasını bekler
  function sipAnlat() {
    if (K.sipO2 || !s.sip || kilit || $('perde').classList.contains('a')) return; if ($('ipucu').classList.contains('a')) { setTimeout(sipAnlat, 600); return; }
    K.sipO2 = 1; ipucu(s.sip.sabir == null ? L().sipN(s.sip.kalan) : L().sabir(s.sip.kalan, s.sip.sabir), 4200); kaydet(); const e = $('sip'); e.classList.remove('t'); void e.offsetWidth; e.classList.add('t');
  }
  // Sistem emojisi iPhone ve Android'de başka görünür: oyunun içindeki simgeler çizimdir (paylaşılan yazıda emoji kalır, onu alan uygulama çizer)
  const EMO = Object.fromEntries(Object.entries({
    uyari: '<path d="M12 2.500L22.500 21h-21z" fill="#ffc83d" stroke="#7a4a00" stroke-width="1.600" stroke-linejoin="round"/><path d="M12 9v5.500M12 17.800h.01" stroke="#4a1d16" stroke-width="2.400" stroke-linecap="round"/>',
    kol: '<path d="M4 20.500c-1.500-5-1-11 2.200-15.500.8-1.600 2.200-2.500 3.900-2.300l2 .4c1.100.3 1.500 1.300 1 2.200-.5 1-1.500 1.400-2.700 1.300l-.9 4.700c2-2 5.200-2.700 8-1.600 3.400 1.300 4.800 4.600 3.700 7.600-1 2.800-4 4.400-7.700 4.500-3.500.1-6.500-.3-9.500-1.300z" fill="#ffc48a" stroke="#4a1d16" stroke-width="1.600" stroke-linejoin="round"/><path d="M9.500 11.300c-.8 1-1.100 2-1 3.200M13 14.500c1.500-1.300 3.700-1.500 5.300-.5" fill="none" stroke="#4a1d16" stroke-width="1.500" stroke-linecap="round"/>',
    bayrak: '<path d="M4 2.500v19.500" stroke="#7a4a1c" stroke-width="2.200" stroke-linecap="round"/><path d="M5 3.500h16v11H5z" fill="#fff" stroke="#4a1d16" stroke-width="1.200"/><path d="M5 3.500h4v3.700H5zM13 3.500h4v3.700h-4zM9 7.200h4v3.600H9zM17 7.200h4v3.600h-4zM5 10.800h4v3.700H5zM13 10.800h4v3.700h-4z" fill="#33201a"/>',
  }).map(([k, v]) => [k, `<svg class="sim" viewBox="0 0 24 24" aria-hidden="true">${v}</svg>`]));
  function ipucu(m, ms = 2200, uy, sim = '') { clearTimeout(ipT); const e = $('ipucu'); e.textContent = m; e.insertAdjacentHTML('afterbegin', sim); e.classList.toggle('uy', !!uy); e.classList.remove('a'); void e.offsetWidth; e.classList.add('a'); if (ms) ipT = setTimeout(() => e.classList.remove('a'), ms); }
  const ipKapat = () => { clearTimeout(ipT); $('ipucu').classList.remove('a'); };
  function ogret() {
    if (K.ogren || s.gun !== 1 || simdi() < ipKilit) return; const hz = Object.values(s.pis).some(t => t >= PISME);
    if (hz) ipucu(L().o4, 0); else if (s.hamle < 2) ipucu([L().o1, L().o2][s.hamle], 0); else { ipKapat(); }
  }
  // ---- Hamle ----
  function isle(olay) {
    let v = 0, kacti = false;
    for (const o of olay) {
      if (o.tur === 'dagit') elT = [0, 1, 2].map(k => simdi() + k * 90);
      if (o.tur === 'hazir') { parilti.push({ id: o.id, t: simdi() }); M.huc(o.id).forEach((i, k) => tb[i] = simdi() + k * 22); }
      if (o.tur === 'doldu') { v = Math.max(v, 1); parilti.push({ id: o.id, t: simdi() + 60 }); M.huc(o.id).forEach((i, k) => { tb[i] = simdi() + k * 25; const [X, Y] = huy(i); sac(X + hc / 2, Y + hc / 2, 2, ['#fff3d9', '#ffc83d'], 60, 0); }); }
      if (o.tur === 'hazir' && !az) M.huc(o.id).forEach((i, k) => { const [X, Y] = huy(i); bug('buhar', X + hc / 2, Y + hc * .4, hc * 1.1, .6, (Math.random() - .5) * 14, -34 - Math.random() * 20, 1.1); if (k % 2) yildizlar(X + hc * Math.random(), Y + hc * Math.random()); });
      if (o.tur === 'hazir') { v = Math.max(v, 2); if (K.ogren && (K.ogrenH = (K.ogrenH || 0) + 1) < 4) ipucu(L().hazir); }
      if (o.tur === 'yandi') { v = 3; sars = 9; dur(90); o.h.forEach(i => { const [X, Y] = huy(i); sac(X + hc / 2, Y + hc / 2, 4, ['#3a3130', '#6a5a55', '#ff7b2e'], 90, -160); if (!az) for (let q = 0; q < 2; q++) { bug('kor', X + hc * Math.random(), Y + hc / 2, hc * 1.5, .8, 0, -60, 1.6); bug('duman', X + hc * Math.random(), Y, hc * 1.4, .55, (Math.random() - .5) * 20, -50, .7); } }); flas = .5; ipucu(L().yandi, 2800); ipKilit = simdi() + 2800; setTimeout(ogret, 2850); }
      if (o.tur === 'kacti') { kacti = true; musGit(false); musGel(); ipucu(L().kacti, 2600, 1); ipKilit = simdi() + 2600; }
      if (o.tur === 'kizdi') { ipucu(L().hizli, 3000, 1); ipKilit = simdi() + 3000; }
      if (o.tur === 'yandi' && !az) yanik.push({ id: o.id, t: simdi() });
      if (o.tur === 'bekle') { ipucu(L().bekle); ipKilit = simdi() + 2200; }
    }
    if (kacti && v < 3) cal('kacti'); else if (v) cal([0, 'doldu', 'hazir', 'yandi'][v]);
    sipYaz(); return v || kacti;
  }
  function birak() {
    const at = hedefYer(), k = sur.k; sur = null;
    if (!at || !at.ok) { if (at) donen.push({ k, p: at.p, X: at.X, Y: at.Y, alt: s.alt === k, t: simdi() }); if (at && at.Y < by + B - hc) cal('olmaz'); kipir(); return; }
    if (ogrYer().length && !ogrYer().some(([, r, c]) => at.p === 3 && r === at.r && c === at.c)) { donen.push({ k, p: at.p, X: at.X, Y: at.Y, t: simdi() }); cal('olmaz'); kipir(); return; }
    onceki = JSON.stringify(s); const once = s.alt, olay = M.koy(s, k, at.r, at.c);
    if (!az) inis = { h: new Set(M.SEKIL[at.p][0].map(([y, q]) => (at.r + y) * N + at.c + q)), x: at.X - bx - at.c * hc, y: at.Y - by - at.r * hc, t: simdi() }; if (s.alt != null && once == null && (K.altO = (K.altO || 0) + 1) < 4) ipucu(L().altin.replace('100', moP(100)));
    M.SEKIL[at.p][0].forEach(([y, q]) => tb[(at.r + y) * N + at.c + q] = simdi());
    { const [w, h] = boy(at.p), X = bx + (at.c + w / 2) * hc, Y = by + (at.r + h / 2) * hc; halka.push({ x: X, y: Y, b: w * hc * .62, c: h * hc * .62, r: '#fff6e0', t: simdi() }); sac(X, Y + h * hc * .4, 9, ['#fffaf0', '#f6e3bf'], 90, 120); }
    if (!isle(olay)) cal('koy');
    sonrasi();
  }
  function al(i) {
    const ad = Object.keys(s.pis).map(Number).filter(id => s.pis[id] >= PISME && M.huc(id).includes(i));
    if (!ad.length) { if (s.t[i] === KOMUR) ipucu(L().komur); return false; }
    const olay = M.al(s, ad[0]), o = olay[0], cx = W / 2, cy = arY + arH * .45, uz = q => Math.hypot(q % N - i % N, (q >> 3) - (i >> 3));
    if (!az) o.h.forEach((q, k) => pop.push({ i: q, r: o.renk[k], t: simdi() + uz(q) * 38, d: (Math.random() - .5) * 3 })); sevinc = simdi() + 900 + o.kat * 250; if (o.kat > 1) { flas = .25 + o.kat * .12; if (!az) { vur = Math.min(1, .3 + o.kat * .15); huzme.push({ x: bx + (i % N + .5) * hc, y: by + ((i >> 3) + .5) * hc, t: simdi() }); } } halka.push({ x: bx + (i % N + .5) * hc, y: by + ((i >> 3) + .5) * hc, b: hc * 2, c: hc * 2, r: '#ffe27a', t: simdi() });
    o.h.forEach((q, k) => { const [X, Y] = huy(q), r = o.renk[k]; sac(X + hc / 2, Y + hc / 2, 3, ['#ffd75e', '#fff3d9', '#e88b1a'], 130); if (r !== KOMUR && k % Math.ceil(o.h.length / 16) === 0) ucan.push({ x: X + hc / 2, y: Y + hc / 2, X: cx + (Math.random() - .5) * 160, Y: cy, t: az ? .95 : -uz(q) * .065 - .12, r, d: (Math.random() - .5) * 8 }); });
    onceki = null; if (olay.some(q => q.tur === 'siparis')) { musGit(true); musGel(); sac(musX(), arY + arH * .6, 16, ['#ff6b8a', '#ffd75e', '#fff'], 150); } say('sat', o.kat); if (!s.sinir) K.ist.zin = Math.max(K.ist.zin || 0, o.kat); say('alt', o.altin); say('sip', olay.filter(q => q.tur === 'siparis').length); say('temiz', olay.filter(q => q.tur === 'temiz').length); rozBak();
    const [mx, my] = huy(o.h[o.h.length >> 1]); yazi.push({ m: '+' + bin(moP(o.puan)), x: Math.min(W - 70, Math.max(70, mx)), y: my, t: 0, b: 30 + o.kat * 5, r: '#ffd75e' });
    olay.filter(q => q.tur === 'siparis' || q.tur === 'temiz').forEach((q, k) => setTimeout(() => { const Y = by + B * .28; yazi.push({ m: q.tur === 'temiz' ? L().temiz.replace('500', moP(500)) : L().sip(moP(q.puan)), x: W / 2, y: Y, t: 0, b: 27, r: '#8ff0c8' }); sac(W / 2, Y, 26, ['#8ff0c8', '#ffd75e', '#fff'], 260); cal('hazir'); kipir(900); }, 350 + k * 500));
    const ov = o.kat >= 3 || o.ates >= 5 ? 2 : o.kat === 2 ? 1 : o.ates >= 3 ? 0 : -1; if (ov >= 0) yazi.push({ m: L().ov[ov], x: W / 2, y: by + B * .8, t: 0, b: 30 + ov * 7, r: '#ffd75e' });
    sipYaz(); if (!az) { const e = $('puan'); e.classList.remove('v'); void e.offsetWidth; e.classList.add('v'); } if (o.kat > 1) { yazi.push({ m: '×' + o.kat, x: W / 2, y: by + B / 2, t: 0, b: 70 + o.kat * 8, r: '#fff' }); sars = 3 + o.kat * 2; }
    if (o.kat > 1) dur(Math.min(130, 30 + o.kat * 30)); if (o.kat >= 3) konfeti(W / 2, by + B * .6, 14 + o.kat * 8); if (o.ates >= 3) for (let q = 0; q < o.ates * 3; q++) parca.push({ x: bx + B * Math.random(), y: by + B, vx: (Math.random() - .5) * 40, vy: -90 - Math.random() * 120, g: -30, o: 1, s: .9, b: 1.5 + Math.random() * 2.5, r: q % 2 ? '#ffb347' : '#ffe27a' });
    gSay('sat', o.kat); if (o.kat > 1) gSay('cok'); gSay('alt', o.altin); gSay('sip', olay.filter(q => q.tur === 'siparis').length); if (o.ates >= 3) gSay('ates');
    cal('al', Math.max(o.kat, o.ates)); if (!K.ogren) { K.ogren = 2; ipKapat(); }
    isle(olay); sonrasi(); return true;
  }
  // ---- Geri al: tepsi başına bir kez, yalnız son koyulan hamur ----
  let onceki = null, sikti = false;
  const geriVar = () => (s.geri ?? 1) > 0, geriStok = () => K.env.geri > 0; // tepsinin kendi hakkı biterse dükkândan alınan ek geri alma kullanılır
  // İkisi de yoksa, uygulamada, tepsi başına bir kez: ödüllü videoyla bir geri alma daha
  const geriVid = () => !geriVar() && !geriStok() && !!onceki && s.geriV !== 0 && rekOlur();
  function geriYaz() { const e = $('geriB'), v = geriVar() || geriStok(), vid = geriVid(); e.hidden = !!s.sinir; /* meydanda geri alma yok */ e.disabled = !onceki || !(v || vid) || kilit; e.classList.toggle('bos', !v && !vid); e.classList.toggle('vid', vid); e.setAttribute('aria-label', v ? L().geri : vid ? L().geriV : L().geriY); e.dataset.n = geriVar() ? s.geri > 1 ? s.geri : '' : geriStok() ? '+' + K.env.geri : ''; }
  function geriSor() { if (kilit || sur) return; const T = L(); perde(`<h2>${T.geri}</h2><p>${T.geriY}</p><div class="d"><button id="gvid" class="ana">${SIM.vid}${T.vidIzle}<small>${T.geriOd}</small></button><button id="vaz" class="yan">${T.vazgec}</button></div>`, { gvid: () => izle($('gvid'), () => { perdeKapat(); geriAl(true); }), vaz: perdeKapat }, perdeKapat); }
  function geriAl(video) { if (!onceki || kilit || sur || (video === true ? geriVar() || s.geriV === 0 : !geriVar() && !M.kullan(K, s, 'geri'))) return; const od = s.odenen; s = JSON.parse(onceki); if (od) s.odenen = od; s.hedef = s.hedef ?? Infinity; if (video === true) s.geriV = 0; else s.geri = Math.max(0, (s.geri ?? 1) - 1); onceki = null; tb = []; elT = [0, 0, 0]; ipKilit = 0; sikti = false; sipYaz(); ipucu(L().geriN); cal('koy'); geriYaz(); musGel(true); kaydet(); kipir(600); }
  // ---- Rozetler: [sayaç, hedef, görsel] ----
  const ROZ = [['sat', 10, '11'], ['sat', 100, '21'], ['sat', 500, '41'], ['zin', 3, '31'], ['zin', 5, '51'], ['yanmaz', 1, '10'], ['yanmaz', 10, '40'], ['sip', 10, '20'], ['sip', 50, '50'], ['alt', 10, 'a'], ['gt', 5, '30'], ['temiz', 1, '11']];
  const say = (k, n = 1) => { if (!s.sinir) K.ist[k] = (K.ist[k] || 0) + n; }; // meydan okuma rozet ve görev saymaz
  function rozBak(sessiz) { if (s.sinir) return []; const y = ROZ.map((_, i) => i).filter(i => !K.roz[i] && (K.ist[ROZ[i][0]] || 0) >= ROZ[i][1]).map(i => { K.roz[i] = 1; return L().rozet[i]; }); if (y.length && !sessiz) setTimeout(() => { if (!kilit) ipucu(L().yeniRoz(y.join(', ')), 2600); }, 700); return y; }
  function sonrasi() {
    if (s.sinir) return moSonrasi();
    ogret(); kipir(700); const b = M.bitti(s), sk = !b && !s.el.some(p => p != null && M.yerler(s, p).length);
    if (sk) ipucu(L().sikis, 0, 1); else if (sikti && simdi() > ipKilit) ipKapat(); sikti = sk; geriYaz(); yarisYaz(!sk);
    let ek = 0; if (b === 'kazandi' && !s.art && !(s.gun > 0 && s.gun < K.gun)) { // büyük an: kısa duraklama, konfeti; fırında kalan sıralar tek tek paraya döner
      const a = s.art = M.artan(s), sira = Object.keys(s.pis).map(Number); ek = az ? 0 : sira.length * 190 + (a.ates || a.geri ? 300 : 0); dur(110); flas = Math.max(flas, .45); konfeti(W / 2, by + B * .5, 40, 420);
      const artYaz = (m, X, Y) => { yazi.push({ m, x: X, y: Y, t: 0, b: 26, r: '#ffd75e' }); cal('para'); kipir(900); };
      sira.forEach((id, k) => setTimeout(() => { if (!(id in s.pis)) return; const h = M.huc(id).filter(i => s.t[i]); h.forEach((i, n) => { pop.push({ i, r: s.t[i], t: simdi() + n * 18, d: (Math.random() - .5) * 3 }); const [X, Y] = huy(i); sac(X + hc / 2, Y + hc / 2, 3, ['#ffd75e', '#fff3d9'], 110); s.t[i] = 0; }); for (const d of Object.keys(s.pis)) if (M.huc(+d).some(i => !s.t[i])) delete s.pis[d]; const [X, Y] = huy(h[h.length >> 1]); artYaz('+4', id < N ? bx + B - hc * .7 : X + hc / 2, id < N ? Y + hc * .7 : by + hc * .7); kaydet(); }, az ? 0 : 280 + k * 190));
      if (a.ates || a.geri) setTimeout(() => artYaz('+' + (a.ates * 2 + a.geri * 5), W / 2, by + B * .3), az ? 0 : 280 + sira.length * 190);
    }
    if (b === 'kazandi' && !az) setTimeout(() => { arHedef = W * 1.2; kipir(1200); }, 700 + ek);
    if (b) { kilit = true; setTimeout(() => b === 'kazandi' ? kazandi() : kaybetti(), b === 'kazandi' ? 1500 + ek : 700); }
    kaydet();
  }
  const bugun = (d = 0) => { const t = new Date(); t.setDate(t.getDate() + d); return String(t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate()); };
  // Her modun yarım kalan tepsisi ayrı saklanır: g sıradaki gün, r eski bir gün, t günün tepsisi, s sonsuz
  const mod = g => g === M.MEYDAN.GUN ? 'm' : g < 0 ? 't' : !g ? 's' : g < K.gun ? 'r' : 'g';
  function sakla() { if (s && !s.sinir && !M.bitti(s)) K.o[mod(s.gun)] = s; }
  function gec(gun) { sakla(); const q = K.o[mod(gun)]; if (q && (gun < 0 ? q.tarih === bugun() : q.gun === gun) && !M.bitti(q)) basla(gun, q); else basla(gun); }
  function basla(gun, kayitli) { if (s && !s.gun) K.rekor = Math.max(K.rekor, s.puan); s = kayitli || M.yeni(gun, gun < 0 ? +bugun() : tohum()); delete K.o[mod(gun)]; if (gun < 0 && !kayitli) s.tarih = bugun(); const sk = gun > 1 && !kayitli ? M.seriBasla(s, K.seri) : 0, dk = sk || kayitli || gun < 1 ? 0 : M.destek(s, kayip(gun)), hed = gun > 1 && gun === K.gun && K.hediye === gun && !kayitli; if (hed) M.hediye(s); /* seri ödülünden sonra: onun verdiği geri almanın üstüne eklenir */ K.sonsuz = !gun; kilit = false; onceki = null; sikti = false; ipKilit = 0; gosP = kayitli ? s.puan : 0; dolum = 0; elT = [0, 1, 2].map(k => simdi() + 250 + k * 110); donen = []; pop = []; buhar = []; if (!az) { arX = -W; arHedef = 0; } if (sprite.boya !== takili('araba') + takili('simit') || tema !== temaBul(gun)) { tema = temaBul(gun); boyutla(); } isi.fill(0); inis = null; yanik = []; huzme = []; vur = sevinc = 0; musGel(true); tb = []; parca = []; ucan = []; yazi = []; perdeKapat(); baslik(); ipKapat(); ogret(); geriYaz(); if (!kayitli && gun !== 1) { const Y = by + B * .42; yazi.push({ m: gun > 0 ? L().gun(gun) : gun ? L().gt : L().sonsuz, x: W / 2, y: Y, t: -.35, bas: -.3, b: gun < 0 ? 40 : 58, r: s.zor ? '#ff8a6b' : '#ffd75e' }); if (gun) yazi.push({ m: L().hedef + ' ' + bin(s.hedef), x: W / 2, y: Y + 46, t: -.42, bas: -.3, b: 26, r: '#fff' }); if (sk || dk) { yazi.push({ m: sk ? L().seriK[sk] : L().destek, x: W / 2, y: Y + 84, t: -.5, bas: -.3, b: Math.min(21, W / 20), r: '#8ff0c8' }); for (let q = 0; q < 8; q++) yildizlar(elX(0) + (Math.random() - .5) * 70, elY + (Math.random() - .5) * 60); } }
    if (gun && s.alma < 4 && !K.hizli) { K.hizli = 1; ipucu(L().hizli, 3500); } else if (hed) ipucu(L().hedGeldi, 3000); else if (s.zor) ipucu(L().zor); rekBasla(); kaydet(); kipir(600); }
  // ---- Pencereler ----
  let kapat = null; // Esc, geri tuşu ve boşluğa dokunma bunu çalıştırır; zorunlu pencerelerde boş
  const perde = (h, bag, kap = null) => { const p = $('perde'); kapat = kap; p.innerHTML = `<div class="kart">${h}</div>`; p.classList.add('a'); { const b = p.querySelector('h2'); if (b) { b.id = 'perdeB'; p.removeAttribute('aria-label'); p.setAttribute('aria-labelledby', 'perdeB'); } else { p.removeAttribute('aria-labelledby'); p.setAttribute('aria-label', L().pencere); } } /* pencerenin adı: kartın başlığı */ for (const i in bag) $(i).onclick = bag[i]; const f = p.querySelector('.ana'); f && f.focus({ preventScroll: true }); };
  const perdeKapat = () => { kipir(); kapat = null; $('perde').classList.remove('a', 'cam', 'bek'); $('perde').innerHTML = ''; };
  const YIL = v => `<svg class="${v ? 'v' : ''}" viewBox="0 0 24 24"><path d="M12 2l3 6.6 7 .8-5.200 4.900 1.400 7L12 17.800 5.800 21.300l1.400-7L2 9.400l7-.8z" fill="${v ? '#ffc83d' : '#ead2a2'}" stroke="${v ? '#dd9a10' : '#d9bd86'}" stroke-width="1.200" stroke-linejoin="round"/></svg>`;
  function kazandi() {
    const y = M.yildiz(s), T = L(), once = K.yil, gunluk = s.gun < 0, bg = s.gun; geriYaz();
    if (!s.odendi) { s.odendi = 1; olcum?.say('k' + olcGun()); if (gunluk) K.yil += y; else { K.yil += Math.max(0, y - (K.gy[bg] || 0)); K.gy[bg] = Math.max(y, K.gy[bg] || 0); } if (!s.yanan) say('yanmaz'); if (gunluk) say('gt'); s.yeniRoz = rozBak(1); { const tk = !gunluk && s.gun < K.gun; s.kz = M.kazanc(s, K.yil - once, tk) + (tk ? 0 : s.art?.para || 0); if (tk) s.art = null; } K.para += s.kz; gSay('gun'); if (!s.yanan) gSay('yanmaz'); if (gunluk) { K.gs = K.gt === bugun(-1) ? K.gs + 1 : 1; K.gt = s.tarih; } else if (s.gun >= K.gun) { K.gun = s.gun + 1; K.seri++; K.kay = null; } } K.ogren = 2;
    const yeniS = SUS.findIndex(v => once < v && K.yil >= v), sira = SUS.findIndex(v => K.yil < v), i = yeniS >= 0 ? yeniS : sira, bas = sira > 0 ? SUS[sira - 1] : 0, gtVar = !gunluk && K.gt !== bugun() && K.gun > 3;
    // Video hediyesi: sıradaki günün her yeni tepsisinde geçerli, gün geçilince biter. O günün yarım tepsisi saklıyken teklif yok: hediye yeni tepside verilir
    const hedVar = K.hediye === K.gun, hedSakli = K.o.g?.gun === K.gun && !M.bitti(K.o.g), hedOlur = !hedVar && !hedSakli && rekOlur();
    const sus = i < 0 ? '' : yeniS >= 0 ? `<div class="sus"><canvas id="susC" width="330" height="330"></canvas><p><b>${T.yeniSus}</b><br>${T.sus[i]}</p></div>` : `<div class="sus k"><canvas id="susC" width="330" height="330"></canvas><div><span>${T.sonSus}: ${T.sus[i]}</span><div class="cub"><i style="width:${Math.round(100 * (K.yil - bas) / (SUS[i] - bas))}%"></i></div></div></div>`; if (!s.kutlandi) { s.kutlandi = 1; cal('kazan'); } baslik(); kaydet();
    const kon = az ? '' : `<div class="kon">${Array.from({ length: 42 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#ffc83d', '#d3263a', '#fff3d9', '#37b98a', '#3a9fe0', '#ee6b9f'][i % 6]};animation-delay:${Math.random() * 1.6}s;animation-duration:${2.2 + Math.random() * 1.8}s;--k:${Math.random() * 160 - 80}px"></i>`).join('')}</div>`;
    perde(`${kon}<div class="yil isin">${[1, 2, 3].map(i => YIL(i <= y)).join('')}</div><h2>${T.kaz[Math.abs(s.gun) % 3]}</h2>${M.komsu_yarisi(s) ? `<p><b>${EMO.bayrak}${M.komsu_yarisi(s).bitti ? T.yarK : T.yarW}</b></p>` : ''}<p class="pn"><span id="sayan">${T.puan(bin(s.puan))}</span> <span class="kasa" id="kasa" aria-label="${T.para(s.kz || 0)}">${PARA}<b>+${bin(s.kz || 0)}</b></span></p>${s.art?.para ? `<p class="kc">${T.artT(s.art.para)}</p>` : ''}${gunluk || K.seri < 2 ? '' : `<p class="ser"><b>${T.seri(K.seri)}</b>${[2, 4, 6].map(n => `<i class="${K.seri >= n ? 'on' : ''}"></i>`).join('')}<span>${T.seriK[M.seriKat(K.seri)]}</span></p>`}${gunluk ? `<p>${T.gtS(K.gs)}. ${T.yarin}</p>` : y < 3 ? `<p>${T.yil(s.zincir >= M.zincirHedef(s.gun), M.zincirHedef(s.gun))}</p>` : ''}${s.yeniRoz?.length ? `<p><b>${T.yeniRoz(s.yeniRoz.join(', '))}</b></p>` : ''}${sus}<div class="d"><button id="ileri" class="ana">${T.sonra(K.gun)}</button>${hedVar ? `<p class="hedN">${T.hedHazir(K.gun)}</p>` : hedOlur ? `<button id="hed" class="yan">${SIM.vid}<span>${T.hed(K.gun)}<small>${T.hedN}</small></span></button>` : ''}${gtVar ? `<button id="gunl" class="yan">${T.gtO}</button>` : ''}<div class="iki"><button id="dkB" class="yan">${SIM.dkB}<span>${T.dk}</span></button><button id="pay" class="yan">${T.paylas}</button></div></div>`, { ileri: () => { puanBak(); bilSor(() => gec(K.gun)); }, pay: () => paylas(kazandi), dkB: () => dukkan(kazandi), ...(hedOlur ? { hed: () => izle($('hed'), () => { K.hediye = K.gun; kazandi(); }) } : {}), ...(gtVar ? { gunl: () => gec(-1) } : {}) });
    if (!az) { const t0 = simdi(), e = $('sayan'), n = s.puan, say_ = () => { if (!e.isConnected) return; const q = Math.min(1, (simdi() - t0) / 900); e.textContent = T.puan(bin(n * (1 - Math.pow(1 - q, 3)))); if (q < 1) requestAnimationFrame(say_); }; say_(); if (s.kz && !s.kzG) { s.kzG = 1; const k = $('kasa').lastChild; k.textContent = '+0'; setTimeout(() => { if (!k.isConnected) return; ucur($('perde').querySelector('.yil'), $('kasa'), Math.min(10, 3 + (s.kz >> 4))); sayac(k, 0, s.kz, 800, n => '+' + bin(n)); tetik($('kasa'), 't'); }, 950); } }
    if (i >= 0) susCiz($('susC').getContext('2d'), i, 165, 312, 290);
    for (let i = 0; i < 6; i++) sac(W * (.1 + i * .16), arY + arH, 14, ['#ffc83d', '#d3263a', '#fff', '#4fc79a'], 260); kipir(1500);
  }
  const kayip = g => K.kay?.g === g ? K.kay.n : 0;
  function kaybetti(ses = true) {
    if (ses) cal('kaybet'); geriYaz(); const T = L(), rek = !s.gun && (s.rek || s.puan > K.rekor); if (rek) { s.rek = 1; K.rekor = Math.max(K.rekor, s.puan); }
    const kz = M.kazanc(s) - (s.odenen || 0), uf = M.fiyat('usta', bugun(), K), stok = K.env.usta || 0, ustaVar = s.usta || stok || K.para >= uf, paral = !s.usta && !stok; // paralı usta ikincil düğmedir: tek dokunuşla yanlışlıkla para harcanmasın
    const vu = !s.usta && !stok && M.ustaVideo(s) && rekOlur(); // bedava ve alınmış usta varken video teklif edilmez
    const ustaGel = video => { const h = M.usta(s, video); if (!h) return; h.forEach(i => { const [X, Y] = huy(i); sac(X + hc / 2, Y + hc / 2, 5, ['#fff3d9', '#ffc83d']); }); onceki = null; geriYaz(); kilit = false; perdeKapat(); cal('al', 2); kaydet(); kipir(900); }; // usta geldikten sonra geri alınmaz: kazanç ve usta hakkı ikinci kez doğmasın
    if (!s.olX) { s.olX = 1; olcum?.say('x' + olcGun()); }
    if (s.gun > 0 && s.gun === K.gun && !s.kayS) { s.kayS = 1; K.kay = { g: s.gun, n: kayip(s.gun) + 1 }; } // bir tepsi bir kayıp sayılır: usta gelip yine dolarsa artmaz
    if (kz > 0) { K.para += kz; s.odenen = (s.odenen || 0) + kz; } kaydet(); // sonsuz mod: puanın karşılığı, usta yer açıp sürdürürse yalnız farkı
    const or = Math.min(100, Math.round(100 * s.puan / (s.gun ? s.hedef : Math.max(1, K.rekor))));
    perde(`<h2>${rek ? T.yeniR : T.kay}</h2><p>${T.kayN}</p><div class="cub"><i style="width:${or}%"></i></div><p>${s.gun ? T.kalan(bin(s.hedef - s.puan)) : bin(s.puan) + ' · ' + T.rekor + ' ' + bin(K.rekor)}</p>${kz > 0 ? `<p class="pn"><span class="kasa">${PARA}<b>+${bin(kz)}</b></span></p>` : ''}<div class="d">${vu ? `<button id="rusta" class="ana">${SIM.vid}${T.ustaV}<small>${T.vidN}</small></button>` : ''}${[ustaVar ? `<button id="usta" class="${paral ? 'yan' : 'ana'}">${s.usta ? T.usta : T.ustaAl}<small>${s.usta ? T.ustaN : stok ? T.stokta(stok) : PARA + ' ' + uf}</small></button>` : '', `<button id="tekrar" class="${vu || ustaVar && !paral ? 'yan' : 'ana'}">${T.bastan}${seriBiter() ? `<small>${T.biter(K.seri)}</small>` : ''}</button>`][paral ? 'reverse' : 'slice']().join('')}${rek ? `<div class="iki"><button id="bak" class="yan">${T.bak}</button><button id="pay" class="yan">${T.paylas}</button></div>` : `<button id="bak" class="yan">${T.bak}</button>`}</div>`, {
      ...(rek ? { pay: () => paylas(() => kaybetti(false)) } : {}),
      tekrar: () => { if (seriGun()) K.seri = 0; basla(s.gun); }, bak: () => { perdeKapat(); $('perde').classList.add('a', 'cam'); kapat = () => kaybetti(false); },
      ...(vu ? { rusta: () => izle($('rusta'), () => ustaGel(true)) } : {}),
      ...(ustaVar ? { usta: () => { if (!s.usta && !stok) M.satinAl(K, 'usta', bugun()); if (!s.usta && !M.kullan(K, s, 'usta')) return; ustaGel(); } } : {}) });
  }
  const seriGun = () => s.gun > 0 && s.gun === K.gun, seriBiter = () => seriGun() && K.seri > 1;
  function emin() {
    const T = L(), yap = () => { if (seriGun() && s.hamle) K.seri = 0; basla(s.gun); }; if (!s.hamle) return yap();
    perde(`<h2>${T.eminB}</h2><p>${T.eminN}${seriBiter() ? ' ' + T.biter(K.seri) : ''}</p><div class="d"><button id="vaz" class="ana">${T.vazgec}</button><button id="evet" class="yan">${T.bastan}</button></div>`, { vaz: menu, evet: yap }, menu);
  }
  const KY = v => `<svg viewBox="0 0 24 24"><path d="M12 2l3 6.6 7 .8-5.200 4.900 1.400 7L12 17.800 5.800 21.300l1.400-7L2 9.400l7-.8z" fill="${v ? '#e88b1a' : '#d9c193'}"/></svg>`;
  function gunler() {
    const T = L(); let h = ''; for (let g = 1; g <= K.gun + 3; g++) { const y = K.gy[g] || 0; h += `<button data-g="${g}" class="${g === K.gun ? 'simdi' : ''}" ${g > K.gun ? 'disabled' : ''} aria-label="${T.gun(g)}, ${y}/3"><b>${g}</b><span>${g < K.gun ? [1, 2, 3].map(i => KY(i <= y)).join('') : ''}</span></button>`; }
    perde(`<h2>${T.gunler}</h2><p>${T.gunlerN}</p><div class="izgara gn">${h}</div><div class="d"><button id="tam" class="ana">${T.tamam}</button></div>`, { tam: menu }, menu);
    $('perde').querySelectorAll('[data-g]').forEach(b => b.onclick = () => gec(+b.dataset.g)); $('perde').querySelector('.simdi').scrollIntoView({ block: 'center' });
  }
  function rozetler() {
    const T = L(), h = ROZ.map(([k, n], i) => { const v = Math.min(n, K.ist[k] || 0), var_ = K.roz[i]; return `<div class="${var_ ? 'var' : ''}"><canvas width="132" height="132"></canvas><b>${T.rozet[i]}</b><small>${T.rozetN[i](n)}${var_ ? '' : `<span class="cub"><i style="width:${Math.round(100 * v / n)}%"></i></span>${v}/${n}`}</small></div>`; }).join('');
    perde(`<h2>${T.roz}</h2><div class="izgara rz" tabindex="0" role="group" aria-labelledby="perdeB">${h}</div><div class="d"><button id="tam" class="ana">${T.tamam}</button></div>`, { tam: menu }, menu);
    $('perde').querySelectorAll('.rz canvas').forEach((c, i) => c.getContext('2d').drawImage(sprite[ROZ[i][2]], 0, 0, 132, 132));
  }
  // ---- Paylaşma görseli: telefonda çizilir, sunucuya gitmez ----
  function kartCiz() {
    const T = L(), c = tuval(1080, 1080), g = c.getContext('2d'), yz = (m, X, Y, b, f) => { g.font = `800 ${b}px "Baloo 2",sans-serif`; g.textAlign = 'center'; g.fillStyle = f; g.fillText(m, X, Y); };
    g.fillStyle = '#148289'; g.fillRect(0, 0, 1080, 1080); g.fillStyle = '#2b9ba0';
    for (let X = 90; X < 1080; X += 180) for (let Y = 90; Y < 1080; Y += 180) { g.save(); g.translate(X, Y); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(30, -28, 0, -66); g.quadraticCurveTo(-30, -28, 0, 0); g.fill(); } g.restore(); }
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#fff3d9' : '#d3263a'; g.fillRect(i * 120, 0, 120, 120); g.beginPath(); g.arc(i * 120 + 60, 120, 60, 0, 7); g.fill(); }
    rr(g, 110, 250, 860, 700, 70); dos(g, '#00000030'); rr(g, 110, 235, 860, 700, 70); dos(g, '#fff3d9');
    yz('Simit Fırını', 540, 370, 104, '#d3263a'); yz(s.gun > 0 ? T.gun(s.gun) : s.gun ? T.gt : T.sonsuz, 540, 455, 60, '#4a1d16');
    const yol = new Path2D('M12 2l3 6.6 7 .8-5.2 4.9 1.4 7L12 17.8 5.8 21.3l1.4-7L2 9.4l7-.8z'), y = M.yildiz(s); for (let i = 0; s.gun && i < 3; i++) { g.save(); g.translate(300 + i * 165, i === 1 ? 480 : 500); g.scale(6.5, 6.5); g.fillStyle = i < y ? '#ffc83d' : '#ead2a2'; g.fill(yol); g.restore(); }
    yz(T.puan(bin(s.puan)), 540, 760, 92, '#4a1d16'); for (let i = 0; i < 5; i++) { g.save(); g.translate(215 + i * 130, 790); urun(g, i + 1, 130, 1); g.restore(); }
    yz(T.meydan, 540, 1032, 58, '#fff3d9'); return c;
  }
  // Paylaşılan yazı: günün tepsisi herkeste aynı olduğu için tarihiyle meydan okumaya dönüşür
  function payYazi() {
    const T = L(), y = s.gun ? M.yildiz(s) : 0, tr = s.gun < 0 ? ' ' + s.tarih.slice(6) + '.' + s.tarih.slice(4, 6) : '';
    return `🥯 Simit Fırını · ${s.gun > 0 ? T.gun(s.gun) : s.gun ? T.gt + tr : T.sonsuz}\n${s.gun ? '⭐'.repeat(y) + '▫️'.repeat(3 - y) + ' ' : '🏆 '}${T.puan(bin(s.puan))}${s.zincir > 1 ? ' · ' + T.zin(s.zincir) : ''}\n${T.meydan}`;
  }
  async function paylas(don) {
    olcum?.say('pay');
    const T = L(), c = kartCiz(), url = c.toDataURL('image/png'), m = payYazi();
    try {
      const d = yerel('Filesystem', 'writeFile', { path: 'simit-firini.png', data: url.split(',')[1], directory: 'CACHE' });
      if (d) { const { uri } = await d; await yerel('Share', 'share', { title: 'Simit Fırını', text: m, files: [uri] }); return; }
      const f = new File([Uint8Array.from(atob(url.split(',')[1]), q => q.charCodeAt(0))], 'simit-firini.png', { type: 'image/png' });
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], text: m }); return; }
    } catch (e) { if (e?.name === 'AbortError' || /cancel/i.test(e?.message || '')) return; }
    perde(`<img class="pay" src="${url}" alt="${m}"><p>${T.payN}</p><div class="d"><button id="tam" class="ana">${T.tamam}</button></div>`, { tam: don }, don);
  }
  // Menü simgeleri: 24'lük kare, koyu çizgi + sıcak dolgu
  const SIM = Object.fromEntries(Object.entries({
    moB: '<path d="M5.500 5.500l13 13M18.500 5.500l-13 13" stroke-width="6.500"/><path d="M5.500 5.500l13 13" stroke="#e2384a" stroke-width="3.200"/><path d="M18.500 5.500l-13 13" stroke="#ffc83d" stroke-width="3.200"/><path d="M3 3l1.500 1.500M21 3l-1.500 1.500M3 21l1.500-1.500M21 21l-1.500-1.500" stroke-width="2.600"/>',
    moT: '<circle cx="12" cy="12" r="9.500" fill="#e2384a"/><circle cx="12" cy="12" r="6" fill="#fff"/><circle cx="12" cy="12" r="2.500" fill="#e2384a"/>',
    gnl: '<rect x="3" y="5" width="18" height="16" rx="3" fill="#fff"/><path d="M3 10V8a3 3 0 013-3h12a3 3 0 013 3v2z" fill="#e2384a"/><path d="M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>',
    rozB: '<path d="M8 13l-2 8 6-3 6 3-2-8z" fill="#e2384a"/><circle cx="12" cy="9" r="6.5" fill="#ffc83d"/><path d="M12 6l1 2 2.2.3-1.6 1.6.4 2.1-2-1-2 1 .4-2.1-1.6-1.6L11 8z" fill="#fff" stroke="none"/>',
    gtB: '<rect x="2.5" y="7" width="19" height="12" rx="3.5" fill="#b9c4cf"/><circle cx="8.5" cy="13" r="3" fill="#e8a042"/><circle cx="15.5" cy="13" r="3" fill="#e8a042"/>',
    mod: '<path d="M12 12c-2.5-3.5-4.2-4.5-6-4.5a4.5 4.5 0 000 9c1.8 0 3.5-1 6-4.5s4.2-4.5 6-4.5a4.5 4.5 0 010 9c-1.8 0-3.5-1-6-4.5z" stroke="#17868d" stroke-width="3"/>',
    gunA: '<circle cx="12" cy="12" r="4.5" fill="#ffc83d"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    bas: '<path d="M19.5 12a7.5 7.5 0 11-2.3-5.4M19.5 3v4.5H15" stroke="#cf2036" stroke-width="2.8"/>',
    nas: '<circle cx="12" cy="12" r="9" fill="#3a9fe0"/><path d="M9.3 9.5a2.7 2.7 0 115.2 1c0 1.6-2.5 2-2.5 3.5M12 17h.01" stroke="#fff" stroke-width="2.4"/>',
    sesB: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="#37b98a"/><path d="M15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/>',
    vibB: '<rect x="7.5" y="3.5" width="9" height="17" rx="2.5" fill="#9b69dd"/><path d="M3.5 9v6M20.5 9v6M11.5 17.5h1"/>',
    dkB: '<path d="M4.500 10v9.500h15V10" fill="#fff3d9"/><path d="M3.500 4.500h17l1.500 5a3 3 0 01-5 0 3 3 0 01-5 0 3 3 0 01-5 0 3 3 0 01-5 0z" fill="#e2384a"/><path d="M10 19.500v-5h4v5"/>',
    gvB: '<rect x="5" y="4" width="14" height="17" rx="2.500" fill="#fff"/><path d="M9 5h6V3H9z" fill="#ffc83d"/><path d="M8.500 10.500l1.500 1.500 3-3M8.500 16l1.500 1.500 3-3" stroke="#1d8560" stroke-width="2.200"/>',
    ylB: '<path d="M5 19c4-1 2-5 6-6s4-2 5-5" stroke-dasharray="1 3.500"/><circle cx="5" cy="19" r="2.200" fill="#e2384a"/><path d="M17.500 1.500l1.400 3 3.300.4-2.400 2.300.6 3.300-2.900-1.600-2.900 1.600.6-3.300-2.400-2.300 3.300-.4z" fill="#ffc83d"/>',
    bilB: '<path d="M6 16.500V11a6 6 0 0112 0v5.500l1.500 2h-15z" fill="#ffc83d"/><path d="M10 21a2 2 0 004 0M12 3v2"/>',
    vid: '<rect x="2.5" y="5" width="19" height="14" rx="4.5" fill="#e2384a"/><path d="M10 9v6l5.5-3z" fill="#fff" stroke="#fff"/>',
    rekG: '<path d="M12 3l7.5 3v5.500c0 4.500-3 8-7.500 9.500-4.500-1.500-7.500-5-7.500-9.500V6z" fill="#37b98a"/><path d="M9 12l2.200 2.200L15.500 10" stroke="#fff" stroke-width="2.4"/>',
    dilB: '<circle cx="12" cy="12" r="9" fill="#86cdf8"/><path d="M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18"/>',
    tasiB: '<rect x="6.500" y="2.500" width="11" height="19" rx="2.500" fill="#86cdf8"/><path d="M9.500 12h5M12.500 9.500l2.500 2.500-2.500 2.500"/>',
  }).map(([k, v]) => [k, `<svg viewBox="0 0 24 24" aria-hidden="true">${v}</svg>`]));
  function menu() {
    if (s.sinir) return moMola(); const T = L();
    const B = (id, m, k = '') => `<button id="${id}" class="yan" ${k}>${SIM[id] || ''}<span>${m}</span></button>`, gtBit = K.gt === bugun(), guc = KUL.filter(id => K.env[id] > 0), gb = M.gorevBak(K, bugun()).filter(q => q.v >= q.n && !q.al).length, fv = K.fg !== bugun() && K.para >= M.fiyat(M.firsat(bugun(), K), bugun(), K);
    perde(`<h2>${T.menu}</h2><div class="d"><button id="devam" class="ana">${T.devam}</button>${moVar() || moAg.var() ? B('moB', T.mo.ad) : ''}</div>${guc.length ? `<div class="gucler">${guc.map(id => `<button class="yan" data-kul="${id}" ${gucOlur(id) ? '' : 'disabled'}><canvas width="88" height="88"></canvas><span>${T.urun[id][0]}<small>×${K.env[id]}</small><span class="gz">, ${T.kullan}</span></span></button>`).join('')}</div>` : ''}<div class="uclu">${B('dkB', T.dk + `<small>${bin(K.para)}</small>`, fv ? 'data-n="%"' : '')}${B('gvB', T.gorev, `data-n="${gb || ''}"`)}${B('ylB', T.yol, `data-n="${M.yolBekleyen(K) || ''}"`)}</div><div class="ayar">${B('gnl', T.gunler)}${B('rozB', `${T.roz} ${Object.keys(K.roz).length}/${ROZ.length}`)}${s.gun < 0 ? B('gunA', T.gunA) : B('gtB', gtBit ? T.gtB : T.gt, gtBit ? 'disabled' : '')}${s.gun ? B('mod', T.sonsuzA) : B('gunA', T.gunA)}${B('bas', T.bastan)}${B('nas', T.nasil)}${B('sesB', `${T.ses}: ${K.ses ? T.ac : T.kap}`)}${B('vibB', `${T.vib}: ${K.vib ? T.ac : T.kap}`)}</div><div class="ayar">${uyg() ? B('bilB', `${T.bil}: ${K.bil === 1 ? T.ac : T.kap}${bilRed ? `<small>${T.bilY}</small>` : ''}`, `aria-pressed="${K.bil === 1}"`) : ''}${B('dilB', T.dil)}${olcum ? B('olB', `${T.olc}: ${olcum.acik ? T.ac : T.kap}`, `aria-pressed="${olcum.acik}"`) : ''}${M.kapali('tasi') ? '' : B('tasiB', T.tasi)}${REK?.gizlilikGerekli() ? B('rekG', T.rekG) : ''}</div><p class="giz"><a href="https://begimb.github.io/simit-firini/gizlilik.html${K.dil === 'tr' ? '#tr' : '#en'}" target="_blank" rel="noopener">${K.dil === 'tr' ? 'Gizlilik' : 'Privacy'}</a> · <a href="https://begimb.github.io/simit-firini/destek.html${K.dil === 'tr' ? '#tr' : '#en'}" target="_blank" rel="noopener">${K.dil === 'tr' ? 'Destek' : 'Support'}</a></p>`, {
      devam: perdeKapat, ...(moVar() || moAg.var() ? { moB: () => moEkr() } : {}), dkB: () => dukkan(), gvB: gorevEkr, ylB: yolEkr, gnl: gunler, rozB: rozetler, ...(s.gun < 0 ? {} : { gtB: () => gec(-1) }), ...(s.gun ? { mod: () => gec(0) } : {}), ...(s.gun > 0 ? {} : { gunA: () => gec(K.gun) }), bas: emin, nas: nasil,
      sesB: () => { K.ses = !K.ses; kaydet(); cal('tut'); menu(); }, vibB: () => { K.vib = !K.vib; kaydet(); cal('koy'); menu(); }, dilB: () => { K.dil = K.dil === 'tr' ? 'en' : 'tr'; baslik(); geriYaz(); kaydet(); menu(); ogret(); },
      ...(olcum ? { olB: () => { olcum.cevir(); cal('tut'); menu(); } } : {}), ...(M.kapali('tasi') ? {} : { tasiB: () => tasi() }), ...(REK?.gizlilikGerekli() ? { rekG: () => REK.gizlilik().then(geriYaz) } : {}),
      ...(uyg() ? { bilB: () => { const ac = () => { cal('tut'); if ($('bilB')) menu(); }; if (K.bil === 1) { K.bil = 0; bilRed = false; kaydet(); bildir(); ac(); } else bilIzin().then(ac); } } : {})
    }, perdeKapat);
    $('perde').querySelectorAll('[data-kul]').forEach(b => { Cizim.esya(b.firstChild.getContext('2d'), b.dataset.kul, 88); b.onclick = () => gucKullan(b.dataset.kul); });
  }
  // ---- Meydan Okuma: tek başına (ortalama oyuncu ve sıralamayla kıyas) ya da rakibe karşı (ikisi aynı tepsiyi oynar) ----
  // Kurallar Motor.MEYDAN ve www/meydan.js. Ana ilerlemeye dokunmaz: gün, seri, yıldız, görev, rozet, rekor, ölçüm sayacı değişmez; geri alma, güç ve usta yok. Yarım kalan ana tepsi K.o'da bekler.
  // Yarım meydan tepsisi s ile saklanır: tek başına tur açılışta kaldığı yerden sürer; başlamış rakipli maç açılışta kaybedilmiş sayılır (bir kez) ve sonuç kartı çıkar. s.mo.r: sonuç { p: puan ya da null (bırakıldı), son, odul }
  const Y = window.Meydan, MD = M.MEYDAN, moAg = Y.ag('simit', olcumKur.ortam() && !M.kapali('meydan')), moVar = () => K.gun > 5 && !M.kapali('meydan'), moP = n => s.sinir ? Math.round(n * MD.PAY) : n;
  const esc = m => String(m).replace(/[&<>"']/g, k => `&#${k.charCodeAt(0)};`), moEn = (pr, ms) => Promise.race([pr, new Promise(r => setTimeout(r, ms, null))]);
  const MO_AD = ['Elif', 'Mert', 'Zeynep', 'Emre', 'Defne', 'Kerem', 'Aslı', 'Burak', 'Ece', 'Onur', 'Selin', 'Tolga', 'Derya', 'Cem', 'Nazlı', 'Ufuk'].map((a, i) => a + ' ' + 'KATSBYDM'[i % 8] + '.'); // bilgisayar rakip: uydurma adlar
  let moCevap = null;
  function moEkr(not = '') {
    const T = L().mo, k = Y.temiz(K.mo), tek = k.tek?.gun === Y.gunNo(new Date()) && k.tek; if (!K.moAd) { K.moAd = 'Fırıncı ' + (10 + Math.floor(Math.random() * 990)); kaydet(); } // sunucuya giden ad: kişisel değil, bir kez üretilir
    perde(`<h2>${T.ad}</h2>${!moVar() ? '' : `<p>${T.acik(MD.HAMLE)}</p><button id="moT" class="yan mosec">${SIM.moT}<b>${T.tek}</b><small>${tek ? T.tekE(tek.p) : `${T.tekN} · <nobr>+${Y.MO.TEK} ${PARA}</nobr>`}</small></button><button id="moR" class="yan mosec">${SIM.moB}<b>${T.rak}</b><small>${T.rakN(k.g, k.m)}</small></button>`}<p class="monot" role="status">${not || T.giz}</p>${moAg.var() ? `<button id="moS" class="mosil">${T.sil}</button>` : ''}<div class="d"><button id="tam" class="ana">${T.kapa}</button></div>`, {
      /* uzaktan kapatılınca yalnız puan silme kalır */ ...(moVar() ? { moT: () => moBasla('tek', Y.gunNo(new Date())), moR: moAra } : {}), tam: menu, ...(moAg.var() ? { moS: async () => { $('moS').disabled = true; const v = await moAg.sil(); if ($('moS')) moEkr(v ? T.silT : T.silK); } } : {})
    }, menu);
  }
  // Rakip arama: önce sunucudan günü yakın gerçek bir oyuncu; yoksa ya da ağ yoksa bilgisayar rakip, öyle yazılır
  async function moAra() {
    if (M.kapali('meydan')) return moEkr();
    const T = L().mo, k = Y.temiz(K.mo), bg = Y.gunNo(new Date()); perde(`<div class="moara">${SIM.moB}</div><h2>${T.ara}</h2><p id="moA" role="status">${T.adim[0]}</p><div class="d"><button id="vaz" class="yan">${L().vazgec}</button></div>`, { vaz: () => moEkr() }, () => moEkr());
    const e = $('moA'); [1, 2].forEach(i => setTimeout(() => { e.textContent = T.adim[i]; }, i * 600));
    let [r] = await Promise.all([moEn(moAg.rakip(K.gun, [bg, ...k.oyn]), 4000), new Promise(c => setTimeout(c, 1800))]); if (!e.isConnected) return; // vazgeçildi
    r = Y.rakipSuz(r, bg); if (!r) { r = Y.bot(k.bot + bg % 100000 * 7, K.gun, MO_AD, MD.MODEL); k.bot++; K.mo = k; kaydet(); }
    perde(`<h2>${T.hazir}</h2><div class="motag">${r.bot ? T.bot : T.ger}</div><div class="movs"><div><b>${esc(K.moAd)}</b><small>${L().sen} · ${L().gun(K.gun)}</small></div><i>VS</i><div><b>${esc(r.n)}</b><small>${L().gun(r.lv)}</small></div></div><div class="mosat"><span>${T.gec}</span><b>${r.p}</b></div><p class="monot">${T.kosul}</p><div class="d"><button id="moG" class="ana">${T.basla}</button><button id="vaz" class="yan">${L().vazgec}</button></div>`, { moG: () => moBasla('rakip', r.b, r), vaz: () => moEkr() }, () => moEkr());
  }
  function moBasla(tur, b, rakip) {
    const don = s.sinir ? s.mo.don : s.gun, T = L().mo, Y0 = by + B * .42; K.mo = Y.basla(K.mo, b); sakla(); basla(MD.GUN, Object.assign(M.meydanYeni(b), { mo: { tur, b, rakip, don } })); moCevap = null;
    yazi.push({ m: T.ad, x: W / 2, y: Y0, t: -.35, bas: -.3, b: Math.min(40, W / 10), r: '#ffd75e' }, { m: rakip ? T.gecP(rakip.p) : T.hamle(MD.HAMLE), x: W / 2, y: Y0 + 46, t: -.42, bas: -.3, b: 26, r: '#fff' });
  }
  const moCik = () => gec(s.mo.don);
  function moMola() {
    const T = L(), tek = s.mo.tur === 'tek', B = (id, m) => `<button id="${id}" class="yan">${SIM[id] || ''}<span>${m}</span></button>`;
    perde(`<h2>${T.menu}</h2><div class="d"><button id="devam" class="ana">${T.devam}</button></div><div class="ayar">${tek ? B('bas', T.bastan) : ''}${B('nas', T.nasil)}${B('sesB', `${T.ses}: ${K.ses ? T.ac : T.kap}`)}${B('vibB', `${T.vib}: ${K.vib ? T.ac : T.kap}`)}</div><div class="d" style="margin-top:10px"><button id="moC" class="yan">${T.mo.birak}</button></div>`, {
      devam: perdeKapat, ...(tek ? { bas: () => moBasla('tek', s.mo.b) } : {}), nas: nasil, sesB: () => { K.ses = !K.ses; kaydet(); cal('tut'); menu(); }, vibB: () => { K.vib = !K.vib; kaydet(); cal('koy'); menu(); },
      moC: () => { if (tek || !s.hamle) return moCik(); perde(`<h2>${T.mo.birS}</h2><p>${T.mo.birN}</p><div class="d"><button id="vaz" class="ana">${T.vazgec}</button><button id="evet" class="yan">${T.mo.birE}</button></div>`, { vaz: menu, evet: () => { kilit = true; moBitir(null); moSonuc(); } }, menu); }
    }, perdeKapat);
  }
  function moSonrasi() {
    kipir(700); $('gun').textContent = L().mo.hamle(s.sinir - s.hamle); const id = M.meydanTopla(s), b = M.bitti(s), sk = id == null && !b && !s.el.some(p => p != null && M.yerler(s, p).length);
    if (sk) ipucu(L().sikis, 0, 1); else if (sikti && simdi() > ipKilit) ipKapat(); sikti = sk; geriYaz();
    if (id != null) { kilit = true; setTimeout(() => al(M.huc(id)[3]), az ? 200 : 650); } // hamleler bitti: fırındaki sıralar pişip tek tek toplanır
    else if (b) { kilit = true; moBitir(M.meydanPuan(s)); ipucu(L().mo.bitti, 0); setTimeout(moSonuc, 1100); }
    kaydet();
  }
  function moBitir(p) { // p null: yarıda bırakıldı
    const m = s.mo, son = m.rakip ? Y.sonuc(p, m.rakip.p) : null, r = Y.isle(K.mo, { tur: m.tur, gun: m.rakip ? Y.gunNo(new Date()) : m.b, b: m.b, p, sonuc: son }); // tek başına tahta kendi gününe yazılır: gece yarısını geçen oyun yarının ödülünü yemez
    K.mo = r.kayit; K.para += r.odul; m.r = { p, son, odul: r.odul }; kaydet(); if (p != null) moCevap = moAg.yaz(m.b, p, K.gun, K.moAd);
  }
  async function moSonuc() {
    const T = L().mo, m = s.mo, r = m.r, od = r.odul ? `<div class="mosat"><span>${m.rakip ? T.odul : T.gunO}</span><span class="kasa">${PARA}<b>+${r.odul}</b></span></div>` : '';
    if (m.rakip) {
      const R = m.rakip, kz = r.son === 'kazandi', kart = (b, k, p) => `<div class="${k ? 'kzn' : ''}"><b>${esc(b)}</b><em>${p ?? '–'}</em></div>`; ipKapat(); cal(kz ? 'kazan' : 'kaybet'); if (kz) konfeti(W / 2, H * .3, 60, 420);
      return perde(`<h2>${kz ? T.kaz : r.son === 'berabere' ? T.ber : esc(T.kay(R.n))}</h2><div class="movs">${kart(L().sen, kz, r.p)}<i>VS</i>${kart(R.n, r.son === 'kaybetti', R.p)}</div>${r.p == null ? `<p class="monot">${T.yarim}</p>` : ''}${od || (kz ? `<p class="monot">${T.odulY}</p>` : '')}<div class="d"><button id="tam" class="ana">${L().tamam}</button><button id="moR" class="yan">${T.yeni}</button></div>`, { tam: moCik, moR: () => { moCik(); moAra(); } }, moCik);
    }
    const p = Math.max(r.p, K.mo?.tek?.gun === m.b ? K.mo.tek.p : 0), k = Y.kiyas(p, await moEn(moCevap || moAg.yaz(m.b, p, K.gun, K.moAd), 4000), MD.MODEL), yer = v => Math.max(2, Math.min(98, (v - 200) / 8)); if (s.mo !== m) return; // çubuk 200-1000 puan
    ipKapat(); cal(k.ustte ? 'kazan' : 'hazir'); if (k.ustte) konfeti(W / 2, H * .3, 60, 420);
    perde(`<h2>${T.son}</h2><div class="mopuan">${r.p}</div><div>${T.puan}${p > r.p ? ' · ' + T.enIyi(p) : ''}</div><div class="mobar" aria-hidden="true"><i style="left:${yer(k.ort)}%" data-ad="${T.ort} ${k.ort}"></i><i class="ben" style="left:${yer(p)}%" data-ad="${L().sen} ${p}"></i></div><div class="mosat"><span>${k.tahmini ? T.ortT : T.ortO}</span><b>${k.ort}</b></div><div class="mosat"><span>${k.tahmini ? T.siraT : T.sira}</span><b>${k.tahmini ? '' : `${bin(k.sira)} / ${bin(k.say)} · `}${T.ilk(k.yuzde)}</b></div>${od}<p class="monot">${k.tahmini ? T.tah(k.say) : T.say(bin(k.say))}</p><div class="iki d"><button id="moT" class="yan">${T.tekrar}</button><button id="tam" class="ana">${L().tamam}</button></div>`, { tam: moCik, moT: () => moBasla('tek', m.b) }, moCik);
  }
  // ---- İlerlemeyi taşı: kayıt metin koduna döner, yeni telefonda yapıştırılır (Motor.kayitKod / kayitCoz). Sunucu yok; kod panoya ya da ekrana yazılır ----
  const tasiAlan = (deger, salt) => `<textarea id="tsA" rows="4" aria-label="${L().tasiE}" autocapitalize="off" autocomplete="off" spellcheck="false" ${salt ? 'readonly' : ''}>${deger}</textarea>`; // deger yalnız kayitKod çıktısıdır: [A-Za-z0-9._-]
  function tasi(not = '') {
    const T = L(), kod = M.kayitKod(K); if (!kod && !not) not = T.tasiYok; // kayıt koda dönmüyorsa kopyalanacak bir şey yok
    perde(`<h2>${T.tasi}</h2><p>${T.tasiN}</p><p id="tsN" role="status" class="kc">${not}</p><div class="d"><button id="tsK" class="ana" ${kod ? '' : 'disabled'}>${T.tasiK}</button><button id="tsY" class="yan">${T.tasiY}</button><button id="tam" class="yan">${T.tamam}</button></div>`, {
      tsK: () => { if (!kod) return; cal('tut'); (navigator.clipboard?.writeText ? navigator.clipboard.writeText(kod) : Promise.reject()).then(() => tasi(T.tasiOk), () => { perde(`<h2>${T.tasi}</h2><p>${T.tasiSec}</p>${tasiAlan(kod, 1)}<div class="d"><button id="tam" class="ana">${T.tamam}</button></div>`, { tam: () => tasi() }, tasi); $('tsA').select(); }); },
      tsY: () => { perde(`<h2>${T.tasiY}</h2><p>${T.tasiU}</p>${tasiAlan('')}<p id="tsN" role="status" class="kc"></p><div class="d"><button id="tsU" class="ana">${T.tasiYuk}</button><button id="vaz" class="yan">${T.vazgec}</button></div>`, { tsU: () => { const k = M.kayitCoz($('tsA').value); if (k) tasiYukle(k); else { cal('olmaz'); $('tsN').textContent = T.tasiKotu; } }, vaz: () => tasi() }, tasi); $('tsA').focus(); },
      tam: menu
    }, menu);
  }
  // İçe alınan kayıt bu telefonun kaydının yerine geçer; bildirim izni, ölçüm durumu, meydan okuma kaydı ve günlük reklam sayacı telefona aittir, kalır. Yarım tepsi taşınmaz: gün baştan başlar.
  function tasiYukle(k) {
    tasinan = JSON.stringify({ ...k, ol: K.ol, mo: K.mo, moAd: K.moAd, rk: K.rk, bil: K.bil, bilS: K.bilS, bilT: K.bilT, son: Date.now() }); try { localStorage.setItem(KEY, tasinan); } catch (e) {}
    (yerel('Preferences', 'set', { key: KEY, value: tasinan }) || Promise.resolve()).catch(() => {}).then(() => location.reload());
  }
  // ---- Dükkân: oyun içi parayla güç, görünüm, paket. Gerçek para yok ----
  const PARA = '<svg class="pr" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12.800" r="10" fill="#b8720a"/><circle cx="12" cy="11.400" r="10" fill="#ffc83d"/><circle cx="12" cy="11.400" r="5" fill="none" stroke="#e08a12" stroke-width="3.200"/><path d="M5.500 7.500a8 8 0 016-4" stroke="#fff6c8" stroke-width="1.600" fill="none" stroke-linecap="round"/></svg>';
  const KUL = ['supurge', 'eldiven', 'altin'], GOR = M.GORUNUM; // KUL: elle kullanılan güçler; geri alma ve usta kendi düğmesinde bekler
  const tetik = (e, c) => { if (!e) return; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  const kasaH = () => `<span class="kasa" id="kasa" aria-label="${L().para(K.para)}">${PARA}<b>${bin(K.para)}</b></span>`;
  function sayac(e, a, b, ms, f = bin) { const t0 = performance.now(), k = () => { if (!e.isConnected) return; const q = az ? 1 : Math.min(1, (performance.now() - t0) / ms); e.textContent = f(a + (b - a) * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(k); }; k(); }
  // Para uçuşu: a öğesinden b öğesine yay çizerek giden paralar
  function ucur(a, b, n = 6) {
    if (az || !a || !b) return; const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(), x0 = A.left + A.width / 2, y0 = A.top + A.height / 2, R = Math.random;
    for (let i = 0; i < n; i++) { const e = document.createElement('i'), x1 = B.left + B.width / 2 + (R() - .5) * 24, y1 = B.top + B.height / 2 + (R() - .5) * 18; e.className = 'uc'; e.innerHTML = PARA; document.body.append(e);
      e.animate([{ transform: `translate(${x0}px,${y0}px) scale(.5)`, opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(${(x0 + x1) / 2 + (R() - .5) * 90}px,${Math.min(y0, y1) - 30 - R() * 50}px) scale(1.2)`, offset: .5 }, { transform: `translate(${x1}px,${y1}px) scale(.7)`, opacity: 1 }], { duration: 520, delay: i * 55, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'backwards' }).onfinish = () => { e.remove(); if (i % 2 === 0) cal('para'); }; }
  }
  // Menü düğmesindeki sayı: alınmayı bekleyen görev ve yol ödülü
  function rozetYaz() { $('menuB').dataset.n = s.sinir ? '' : M.gorevBak(K, bugun()).filter(q => q.v >= q.n && !q.al).length + M.yolBekleyen(K) || ''; }
  function gSay(k, n = 1) { if (!s.sinir && M.gorevSay(K, bugun(), k, n).length) { rozetYaz(); setTimeout(() => { if (!kilit) ipucu(L().gorevT, 2600); }, 1100); } }
  const gucOlur = id => !kilit && !!M.guc(JSON.parse(JSON.stringify(s)), id);
  function gucKullan(id) {
    const o = M.kullan(K, s, id); if (!o) { cal('olmaz'); return false; } perdeKapat(); onceki = null;
    if (o.tur === 'supur') o.h.forEach((i, k) => { pop.push({ i, r: KOMUR, t: simdi() + k * 45, d: (Math.random() - .5) * 3 }); const [X, Y] = huy(i); sac(X + hc / 2, Y + hc / 2, 7, ['#fffaf0', '#8a7a75', '#f2c14e'], 130, -40); });
    if (o.tur === 'eldiven') o.g.forEach(id => { parilti.push({ id, t: simdi() }); M.huc(id).forEach((i, k) => { tb[i] = simdi() + k * 22; const [X, Y] = huy(i); sac(X + hc / 2, Y + hc / 2, 2, ['#bfe9ff', '#fff'], 70, -30); }); });
    if (o.tur === 'altinHamur') { for (let q = 0; q < 12; q++) yildizlar(elX(o.k) + (Math.random() - .5) * 80, elY + (Math.random() - .5) * 70); elT[o.k] = simdi(); }
    cal(o.tur === 'supur' ? 'supur' : 'kasa'); ipucu(L().kullanT[id], 2400); ipKilit = simdi() + 2400; sonrasi(); return true;
  }
  let dkSek = 0, dkKilit = false;
  function urunKart(id, k) {
    const T = L(), u = M.URUN[id], [ad, ac = ''] = T.urun[id], f = u?.f && M.fiyat(id, bugun(), K), ind = f && f < u.f, stok = K.env[id] || 0, var_ = !u || K.sahip[id];
    const dug = k === 'guc' || k === 'paket' || !var_ && u.f ? `${stok && KUL.includes(id) && !kilit ? `<button class="yan" data-kul="${id}">${T.kullan}</button>` : ''}<button class="al${K.para < f ? ' yok' : ''}" data-al="${id}"><span class="gz">${ad}: </span>${PARA}${ind ? `<s>${u.f}</s>` : ''}${f}</button>`
      : id === 'altinA' && !susVar(5) ? `<span class="kl">${T.yildizla(SUS[5])}</span>` : !var_ ? `<span class="kl">${T.yolla}</span>` : takili(k) === id ? `<span class="kl on">${T.secili}</span>` : `<button class="yan" data-tak="${id}" data-k="${k}">${T.sec}</button>`;
    return `<div class="u${takili(k) === id ? ' on' : ''}" data-id="${id}">${ind ? '<i class="et ind">%30</i>' : u?.e ? `<i class="et ${u.e}">${T.et[u.e]}</i>` : ''}<canvas width="176" height="176"></canvas>${stok ? `<em>×${stok}</em>` : ''}<b>${ad}</b>${ac ? `<small>${ac}</small>` : ''}<div class="dg">${dug}</div></div>`;
  }
  function dukkan(don = menu, not) {
    const T = L(), t = bugun(), fid = K.fg !== t && M.firsat(t, K), ids = k => Object.keys(M.URUN).filter(id => M.URUN[id].k === k), eski = $('perde').querySelector('.ur')?.scrollTop;
    const ic = dkSek === 0 ? ids('guc').map(id => urunKart(id, 'guc')).join('') : dkSek === 2 ? ids('paket').map(id => urunKart(id, 'paket')).join('')
      : dkSek === 1 ? Object.keys(GOR).map(k => `<h3>${T.bolum[k]}</h3>` + GOR[k].map(id => urunKart(id, k)).join('')).join('')
      : SUS.map((n, i) => `<div class="u${susVar(i) ? ' on' : ' kilitli'}" data-sus="${i}"><canvas width="176" height="176"></canvas><b>${T.sus[i]}</b><div class="dg"><span class="kl${susVar(i) ? ' on' : ''}">${susVar(i) ? T.acik : T.yildizla(n)}</span></div></div>`).join('');
    perde(`<div class="dkb"><h2>${T.dk}</h2>${kasaH()}</div><p id="dkN" role="status" class="${not?.[1] ? 'kotu' : ''}">${not?.[0] || ''}</p>${fid ? `<div class="firsat"><span>${T.firsat}</span>${urunKart(fid, M.URUN[fid].k)}</div>` : M.kapali('firsat') ? '' : `<p class="fy">${T.firsatY}</p>`}<div class="sek" role="tablist">${T.sekme.map((m, i) => `<button role="tab" aria-selected="${i === dkSek}" data-sek="${i}">${m}</button>`).join('')}</div><div class="izgara ur" tabindex="0" role="group" aria-labelledby="perdeB">${ic}</div><div class="d"><button id="tam" class="ana">${T.tamam}</button></div>`, { tam: don }, don);
    const k = $('perde').firstChild; k.classList.add('dk'); if (eski != null) { k.style.animation = 'none'; k.querySelector('.ur').scrollTop = eski; }
    k.querySelectorAll('.u canvas').forEach(c => { const g = c.getContext('2d'), e = c.parentNode.dataset; e.id ? Cizim.esya(g, e.id, 176) : susCiz(g, +e.sus, 88, 160, 140); });
    k.onclick = e => {
      const b = e.target.closest('button'); if (!b || dkKilit) return; const d = b.dataset;
      if (d.sek) { dkSek = +d.sek; cal('tut'); k.querySelector('.ur').scrollTop = 0; dukkan(don); }
      else if (d.tak) { if (M.URUN[d.tak]) M.tak(K, d.tak); else K.tak[d.k] = d.tak; cal('doldu'); kaydet(); boyutla(); dukkan(don, [T.urun[d.tak][0] + ': ' + T.secili]); tetik($('perde').querySelector(`[data-id="${d.tak}"]`), 'alindi'); }
      else if (d.kul) { if (!gucKullan(d.kul)) { $('dkN').textContent = T.kullanY[d.kul]; $('dkN').className = 'kotu'; tetik(b, 'salla'); } }
      else if (d.al) {
        const f = M.fiyat(d.al, t, K), once = K.para, kart = b.closest('.u');
        if (!M.satinAl(K, d.al, t)) { cal('olmaz'); $('dkN').textContent = T.eksik(f - K.para); $('dkN').className = 'kotu'; tetik($('dkN'), 'salla'); tetik(b, 'salla'); tetik($('kasa'), 'salla'); return; }
        cal('kasa'); kaydet(); geriYaz(); dkKilit = true; kart.classList.add('alindi'); ucur($('kasa'), kart.querySelector('canvas'), 6); sayac($('kasa').lastChild, once, K.para, 500); if (M.URUN[d.al].k !== 'guc' && M.URUN[d.al].k !== 'paket') boyutla();
        setTimeout(() => { dkKilit = false; if (k.isConnected) dukkan(don, [T.alindi(T.urun[d.al][0])]); }, az ? 0 : 700);
      }
    };
  }
  // ---- Günlük görevler ve ödül yolu ----
  function gorevEkr() {
    const T = L(), g = M.gorevBak(K, bugun());
    perde(`<div class="dkb"><h2>${T.gorev}</h2>${kasaH()}</div><p>${T.gorevN}</p><div class="gv">${g.map((q, i) => { const tm = q.v >= q.n; return `<div class="${q.al ? 'bitti' : tm ? 'tamam' : ''}"><b>${T.gv[q.k](q.n)}</b><span class="cub"><i style="width:${Math.round(100 * q.v / q.n)}%"></i></span><small>${q.v}/${q.n}</small>${q.al ? `<span class="kl on">${T.alindiG}</span>` : `<button class="al${tm ? '' : ' yok'}" data-g="${i}" ${tm ? '' : 'disabled'} aria-label="${tm ? T.al + ': ' : ''}${T.para(q.odul)}">${PARA}${q.odul}</button>`}</div>`; }).join('')}</div><div class="d"><button id="tam" class="ana">${T.tamam}</button></div>`, { tam: menu }, menu);
    $('perde').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const once = K.para; if (!M.gorevAl(K, +b.dataset.g)) return; cal('kasa'); kaydet(); rozetYaz(); b.disabled = true; ucur(b, $('kasa'), 6); sayac($('kasa').lastChild, once, K.para, 600); tetik($('kasa'), 't'); setTimeout(() => { if (b.isConnected) { gorevEkr(); $('perde').firstChild.style.animation = 'none'; } }, az ? 0 : 800); });
  }
  function yolEkr() {
    const T = L(), sira = M.YOL.findIndex((q, i) => K.yil < q.y || q.sus == null && !K.yolA?.[i]);
    const ad = q => q.sus != null ? T.sus[q.sus] : q.para ? T.para(q.para) : q.tak ? T.urun[q.tak][0] : Object.entries(q.env).map(([k, n]) => (n > 1 ? n + '× ' : '') + T.urun[k][0]).join(', ');
    perde(`<div class="dkb"><h2>${T.yol}</h2>${kasaH()}</div><p>${T.yolN(K.yil)}</p><div class="izgara yl">${M.YOL.map((q, i) => { const ac = K.yil >= q.y, alin = q.sus != null ? ac : K.yolA?.[i]; return `<div class="${alin ? 'bitti' : ac ? 'tamam' : ''}${i === sira ? ' sira' : ''}" data-i="${i}"><span class="ys">${KY(ac)}${q.y}</span><canvas width="112" height="112"></canvas><b>${ad(q)}</b>${alin ? `<span class="kl on">${q.sus != null ? T.acik : T.alindiG}</span>` : ac ? `<button class="al" data-y="${i}">${T.al}</button>` : `<span class="cub"><i style="width:${Math.round(100 * K.yil / q.y)}%"></i></span>`}</div>`; }).join('')}</div><div class="d"><button id="tam" class="ana">${T.tamam}</button></div>`, { tam: menu }, menu);
    const k = $('perde').firstChild; k.classList.add('dk');
    k.querySelectorAll('.yl canvas').forEach((c, i) => { const g = c.getContext('2d'), q = M.YOL[i]; if (q.sus != null) susCiz(g, q.sus, 56, 104, 92); else if (q.para) { g.translate(56, 56); Cizim.para(g, 40); } else Cizim.esya(g, q.tak || Object.keys(q.env)[0], 112); });
    k.querySelector('.sira, .yl>:last-child').scrollIntoView({ block: 'center' });
    k.querySelectorAll('[data-y]').forEach(b => b.onclick = () => { const once = K.para, q = M.yolAl(K, +b.dataset.y); if (!q) return; cal('kasa'); kaydet(); rozetYaz(); geriYaz(); b.disabled = true; tetik(b.parentNode, 'alindi'); if (q.para) { ucur(b, $('kasa'), 8); sayac($('kasa').lastChild, once, K.para, 600); } if (q.tak) boyutla(); const y = k.querySelector('.yl').scrollTop; setTimeout(() => { if (b.isConnected) { yolEkr(); const n = $('perde').firstChild; n.style.animation = 'none'; n.querySelector('.yl').scrollTop = y; } }, az ? 0 : 800); });
  }
  function nasil() {
    perde(`<h2>${L().nasil}</h2><ul class="kural">${L().kural.map(k => `<li><canvas width="132" height="132"></canvas><span>${k}</span></li>`).join('')}</ul><div class="d"><button id="tam" class="ana">${L().tamam}</button></div>`, { tam: menu }, menu);
    [...$('perde').querySelectorAll('.kural canvas')].forEach((c, i) => { const g = c.getContext('2d'); if (i === 2) { g.drawImage(sprite['11'], 0, 0, 84, 84); g.drawImage(sprite['31'], 48, 48, 84, 84); } else if (i === 4) { g.translate(66, 128); Cizim.musteri(g, 120, 0, 0, { sabir: .4, mutlu: false, yuru: 0 }); } else g.drawImage(sprite[['30', '11', '', 'k'][i]], 0, 0, 132, 132); });
  }
  // ---- Dokunma ----
  cv.addEventListener('pointerdown', e => {
    if (kilit || sur) return; const X = e.clientX, Y = e.clientY;
    if (Y > by + B + 8) { const k = Math.min(2, Math.max(0, Math.floor((X - sbx) / (G / 3)))); if (s.el[k] == null) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} sur = { k, x: X, y: Y, id: e.pointerId, t: simdi(), egim: 0 }; cal('tut'); kipir(); }
    else if (X > bx - 30 && Y > by - 30 && X < bx + B && Y < by + B) {
      const c = Math.floor((X - bx) / hc), r = Math.floor((Y - by) / hc);
      if (c < 0 && r >= 0) al(r * N); else if (r < 0 && c >= 0) al(c); else if (c >= 0 && r >= 0) al(r * N + c);
    }
  });
  cv.addEventListener('pointermove', e => { if (sur && sur.id === e.pointerId) { sur.x = e.clientX; sur.y = e.clientY; } });
  cv.addEventListener('pointerup', e => { if (sur && sur.id === e.pointerId) { sur.x = e.clientX; sur.y = e.clientY; birak(); } });
  cv.addEventListener('pointercancel', () => { sur = null; kipir(); });
  $('geriB').onclick = () => geriVid() ? geriSor() : geriAl();
  $('perde').addEventListener('click', e => { if (e.target === $('perde') && kapat && !$('perde').classList.contains('bek')) { const k = kapat; $('perde').classList.remove('cam'); k(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && kapat) { $('perde').classList.remove('cam'); kapat(); } });
  // Android geri tuşu: açık pencereyi kapatır, yoksa menüyü açar, menüdeyken uygulamayı arkaya alır
  // Capacitor sayfa açılırken dinleyicileri bir kez siler: yüklendikten sonra kaydolunur (Püskül ve Dolmuş gibi)
  const dinle = (ad, f) => { const k = () => setTimeout(() => window.Capacitor.addListener?.('App', ad, f), 600); document.readyState === 'complete' ? k() : addEventListener('load', k, { once: true }); };
  if (window.Capacitor?.isNativePlatform?.()) dinle('backButton', () => { if ($('devam')) yerel('App', 'minimizeApp', {})?.catch(() => {}); else if (kapat) { $('perde').classList.remove('cam'); kapat(); } else if (!kilit && !$('perde').classList.contains('a')) menu(); else yerel('App', 'minimizeApp', {})?.catch(() => {}); });
  $('menuB').onclick = () => { if (!kilit) menu(); };
  const yenile = () => { sur = null; boyutla(); kipir(); };
  addEventListener('resize', yenile);
  // iPhone güvenli alanı sayfa açıldıktan sonra bildirir, pencere boyu değişmediği için resize gelmez
  const ga = new ResizeObserver(() => { if ($('cen').offsetHeight !== cen || $('alt').offsetHeight !== guv) yenile(); }); ga.observe($('cen')); ga.observe($('alt'));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { son = simdi(); kipir(); } bildir(); });
  if (window.Capacitor?.isNativePlatform?.()) dinle('pause', bildir); // arka plana geçerken: hatırlatmalar bu ana göre kurulur
  const simit = () => { const a = 128, c = tuval(a, a); urun(c.getContext('2d'), 1, a, 1); return c; };
  // ---- Açılış: doğrudan oyun, ara ekran yok ----
  if (!s) { const uy = g => { const q = K.o[mod(g)]; return q && q.gun === g && !M.bitti(q) && (g >= 0 || q.tarih === bugun()); }, g = uy(moDon) ? moDon : K.sonsuz ? 0 : K.gun, q = K.o[mod(g)]; if (uy(g)) { s = q; delete K.o[mod(g)]; K.sonsuz = !g; } else s = M.yeni(g, tohum()); } // meydan tepsisi atıldıysa yarım kalan ana tepsiye dönülür
  gosP = s.puan; elT = [0, 1, 2].map(k => simdi() + 350 + k * 120); if (!az) arX = -innerWidth; tema = temaBul(s.gun); boyutla(); musGel(true); baslik(); ogret(); geriYaz(); kipir(800); document.fonts?.ready.then(() => kipir());
  bildir(); rekBasla();
  if (!uyg() && K.gun > 1 && !/Firefox/.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {}); // web: tarayıcı yer açarken kaydı silmesin (uygulamada yedek var); Firefox izin penceresi açar, orada istenmez
  // Geri dönüş ödülü: uzun aradan sonra ilk açılışta (ya da öne gelişte) bir kez
  function donusBak() { if (kilit || $('perde').classList.contains('a')) return; /* başka kart açıkken ödül sessizce verilmez: sonraki açılışa kalır */ const d = M.donus(K, Date.now()); kaydet(); if (!d) return; const T = L(); cal('tut'); perde(`<h2>${T.dnB}</h2><p class="pn"><span class="kasa">${PARA}<b>+${bin(d.para)}</b></span></p>${d.seri ? `<p>${T.dnS(d.seri)}</p>` : ''}<div class="d"><button id="tm" class="ana">${T.tamam}</button></div>`, { tm: () => { cal('tut'); perdeKapat(); } }); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { M.oynaGun(K, Date.now()); donusBak(); } });
  ayarTazele(); document.addEventListener('visibilitychange', () => { if (!document.hidden) ayarTazele(); });
  if (olcum) { olcum.ac(); document.addEventListener('visibilitychange', () => document.hidden ? olcum.kapan() : olcum.ac()); }
  if (s.sinir) { if (s.mo.rakip && !s.mo.r && s.hamle && s.hamle < s.sinir && !M.bitti(s)) moBitir(null); /* maç ortasında kapatmak bırakmaktır; hamleler bittiyse yalnız toplama sürer */ if (s.mo.r) { kilit = true; moSonuc(); } else moSonrasi(); } else { const b = M.bitti(s); if (b) { kilit = true; b === 'kazandi' ? kazandi() : kaybetti(); } }
  M.oynaGun(K, Date.now()); donusBak(); // oynanan takvim günü: açılışta ve öne gelişte sayılır, donusBak kaydeder
  window.__sf = { get s() { return s; }, get K() { return K; }, yer: () => ({ bx, by, hc, elY, elX: [0, 1, 2].map(elX), boy: s.el.map(p => p == null ? null : boy(p)) }), get dondur() { return dondur; }, basla, gec, ogrYer, dukkan, gorevEkr, yolEkr, menu, kazandi, kaybetti, payYazi, tasi, moEkr };
}
