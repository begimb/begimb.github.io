// Simit Fırını ödüllü reklamları (AdMob, @capacitor-community/admob). Yalnız uygulamada çalışır; tarayıcıda hiç kurulmaz.
// Kurallar (test/reklam.test.js):
//  - Ödül YALNIZ eklentinin "Reward" olayı geldikten ve reklam kapandıktan sonra verilir.
//  - Depodaki kod her zaman Google'ın test birimini ister. Gerçek birim: derlemede SIMIT_ADS_LIVE=1
//    (scripts/reklam_ayar.mjs, www/reklam-ayar.js'i yazar) VE çalışırken Capacitor.DEBUG !== true.
//  - İzin (UMP) alınamazsa ya da reklam istenemiyorsa o oturumda SDK hiç başlamaz.
//  - Açılış hatayla biterse (ör. internetsiz) düğmeye her basışta bir kez yeniden denenir; izin verilmediyse yeniden sorulmaz.
//  - Basınca en çok 8 sn beklenir (izin formu açıkken süre durur); oyuncu beklerken vazgeçebilir. Süre dolunca ya da vazgeçince gelen reklam gösterilmez.
//  - Yalnız ödüllü video. Geçiş ya da afiş reklamı yok.
(function (root) {
  // Google'ın herkese açık örnek ödüllü birimleri: her cihazda test reklamı döner.
  const TEST = { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' };
  // GERÇEK ödüllü birimler (AdMob > Simit Fırını). Yalnız canlı derlemede ve debug değilken istenir (README "Reklamlar").
  const BIRIM = {
    android: 'ca-app-pub-2412456517134353/4717255888',
    ios: 'ca-app-pub-2412456517134353/7343419220'
  };
  // Eklentinin olay adları (RewardAdPluginEvents)
  const EV = { odul: 'onRewardedVideoAdReward', kapandi: 'onRewardedVideoAdDismissed', gosterilemedi: 'onRewardedVideoAdFailedToShow' };
  const GUNLUK = 6, ILK_GUN = 4; // günde en çok 6 ödüllü video; ilk 3 gün (öğretici) teklif yok, izin penceresi de açılmaz
  const TAKILI = 10 * 60000; // kapanma olayı hiç gelmezse oturum ancak bu kadar sonra temizlenir (hiçbir video bu kadar sürmez)

  const OMUR = 50 * 60000; // yüklenen reklam 1 saatte eskir (Google): 50 dakikadan eskisi gösterilmez, yenisi yüklenir

  const gercek = id => /^ca-app-pub-\d{16}\/\d{10}$/.test(id || '') && !/pub-(0{16}|3940256099942544)\//.test(id);
  function birim({ canli, debug, platform, birimler = BIRIM }) {
    const p = platform === 'ios' ? 'ios' : 'android';
    if (canli !== true || debug === true) return { id: TEST[p], test: true };
    if (!gercek(birimler[p])) throw new Error('canlı reklam istendi ama ' + p + ' birim kimliği geçersiz');
    return { id: birimler[p], test: false };
  }
  // Günlük sayaç k = { t: 'YYYYAAGG', n }. gun: oyuncunun açtığı en ileri gün (K.gun).
  // Saat geri alınırsa (bugun < k.t) eski sayaç sürer: sınır sıfırlanmaz (Motor.oynaGun ile aynı kural).
  const bugunku = (k, bugun) => k && k.t >= bugun ? k.n : 0;
  const teklif = (k, bugun, gun) => gun >= ILK_GUN && bugunku(k, bugun) < GUNLUK;
  const say = (k, bugun) => ({ t: k && k.t > bugun ? k.t : bugun, n: bugunku(k, bugun) + 1 });
  const kopru = C => ({ cagir: (m, v) => C.nativePromise('AdMob', m, v || {}), dinle: (o, f) => C.addListener('AdMob', o, f) });

  function kur({ cagir, dinle, platform, canli = false, debug = false, yukBekle = 8000, takili = TAKILI, omur = OMUR, simdi = Date.now, log = () => {} }) {
    const b = birim({ canli, debug, platform });
    let gizGerek = false, durum = null /* null: açılıyor, true: açık, false: kapalı */, yuklu = false, yukT = 0, yukleniyor = null, oturum = null, aciliyor = false, hata = false, hazir = Promise.resolve(false);
    // Basıştan sonraki toplam bekleme: açılış, yeniden deneme ve yükleme tek süreyi paylaşır. İzin formu ya da izleme penceresi açıkken süre durur.
    let form = false;
    const isle = o => { o.bas = performance.now(); o.t = setTimeout(() => o.bitir('yok'), o.kalan); };
    async function formda(m) {
      form = true; if (oturum && !oturum.gosterildi) { clearTimeout(oturum.t); oturum.kalan -= performance.now() - oturum.bas; }
      try { return await cagir(m); } finally { form = false; if (oturum && !oturum.gosterildi) isle(oturum); }
    }
    const dinlenen = new Set(), dinleBir = (o, f) => { if (!dinlenen.has(o)) { dinlenen.add(o); return dinle(o, f); } }; // açılış yeniden denenirse olaylar ikinci kez kaydolmaz
    function yukle() {
      if (yuklu && simdi() - yukT > omur) yuklu = false;
      if (yuklu) return Promise.resolve(true);
      return yukleniyor = yukleniyor || cagir('prepareRewardVideoAd', { adId: b.id, isTesting: b.test })
        .then(() => { yukT = simdi(); return yuklu = true; }, e => { log('reklam yüklenemedi', e && e.message); return false; }).finally(() => { yukleniyor = null; });
    }
    async function ac() {
      // 1) UMP izin akışı (her açılışta). İzin alınamazsa ya da reklam istenemiyorsa bu oturumda reklam yok:
      //    SDK başlamaz, izleme izni sorulmaz. Kişiselleştirme tercihini (izin var ama ret) SDK kendi uygular.
      //    İzin bilgisi hatayla gelmezse (ağ yok) açılış hata sayılır: SDK yine başlamaz, düğmeye basınca yeniden sorulur.
      let izin = await cagir('requestConsentInfo'); if (izin && izin.isConsentFormAvailable && izin.status === 'REQUIRED') izin = await formda('showConsentForm');
      gizGerek = !!izin && izin.privacyOptionsRequirementStatus === 'REQUIRED';
      if (!izin || izin.canRequestAds !== true) return false;
      // 2) iPhone: izleme izni (ATT) hiç sorulmadıysa sor
      if (platform === 'ios') try { if ((await cagir('trackingAuthorizationStatus')).status === 'notDetermined') await formda('requestTrackingAuthorization'); } catch (e) { log('ATT', e && e.message); }
      // 3) SDK, olaylar, ilk reklamı önceden yükle
      await cagir('initialize', { maxAdContentRating: 'General' });
      await dinleBir(EV.odul, () => { if (oturum && oturum.gosterildi) oturum.odul = true; });
      await dinleBir(EV.kapandi, () => { yuklu = false; if (oturum) oturum.bitir(oturum.odul ? 'ok' : 'iptal'); yukle(); });
      await dinleBir(EV.gosterilemedi, () => { yuklu = false; if (oturum) oturum.bitir('yok'); yukle(); });
      yukle();
      return true;
    }
    function basla() {
      if (aciliyor || durum) return hazir; // sürüyor ya da açık: ikinci kez başlatılmaz
      aciliyor = true; hata = false;
      return hazir = ac().catch(e => { hata = true; log('reklam başlatılamadı', e && e.message); return false; }).then(v => { aciliyor = false; return durum = v; });
    }
    // Açılış hatayla bitmişse bu basışta bir kez yeniden denenir; bu arada vazgeçildiyse ya da süre dolduysa denenmez.
    const hazirla = async o => await hazir || !o.bitti && hata && basla();
    // 'ok' (ödül ver) | 'iptal' (yarıda kapatıldı) | 'vazgec' (beklerken bırakıldı) | 'yok' (yüklenemedi, gösterilemedi, zaman aşımı) | 'mesgul'
    function odullu() {
      if (oturum) return Promise.resolve('mesgul');
      return new Promise(coz => {
        const o = oturum = { odul: false, gosterildi: false, bitti: false, t: 0, kalan: yukBekle, bas: 0 };
        o.bitir = s => { if (o.bitti) return; o.bitti = true; clearTimeout(o.t); if (oturum === o) oturum = null; coz(s === 'ok' && !o.odul ? 'iptal' : s); };
        if (!form) isle(o);
        (async () => {
          if (!(await hazirla(o) && !o.bitti && await yukle())) return o.bitir('yok');
          if (o.bitti) return; // süre doldu ya da vazgeçildi: gelen reklam sonraki basışa kalır
          clearTimeout(o.t); o.gosterildi = true;
          // Ödül yalnız "kapandı" olayında verilir. Bu süre yalnız o olay hiç gelmezse oturumu temizler:
          // reklam açıkken ödül vermemek ve geç gelen ödülü düşürmemek için gerçek bir videodan çok uzundur.
          // Zamanlayıcı gösterimden önce kurulur: gösterme sözü hiç dönmeyebilir. Gösterilmiş sayılan reklam bir daha kullanılmaz.
          o.t = setTimeout(() => { yuklu = false; o.bitir(o.odul ? 'ok' : 'yok'); yukle(); }, takili);
          try { await cagir('showRewardVideoAd'); }
          catch (e) { yuklu = false; yukle(); o.bitir(e && e.code === 'REWARDED_AD_CANCELLED' ? 'iptal' : 'yok'); }
        })();
      });
    }
    // Beklerken vazgeçme. Gösterilen reklamdan vazgeçilmez: onu olaylar bitirir.
    const vazgec = () => !!oturum && !oturum.gosterildi && (oturum.bitir('vazgec'), true);
    // Gizlilik formu kapanınca izin yeniden okunur: açıldıysa reklam bu oturumda başlar, geri çekildiyse kapanır.
    async function gizlilik() {
      try { await cagir('showPrivacyOptionsForm'); } catch (e) { log('gizlilik formu açılamadı', e && e.message); return false; }
      if (!durum) { await basla(); return true; }
      try { if ((await cagir('requestConsentInfo')).canRequestAds !== true) { durum = yuklu = false; hazir = Promise.resolve(false); } } catch (e) { log('izin bilgisi alınamadı', e && e.message); }
      return true;
    }
    // olur: düğme gösterilsin mi (açılıyor, açık ya da hatadan sonra yeniden denenebilir). İzin verilmediyse false.
    return { basla, odullu, vazgec, gizlilik, acik: () => durum, olur: () => durum !== false || hata, gizlilikGerekli: () => gizGerek };
  }
  const api = { TEST, BIRIM, EV, GUNLUK, ILK_GUN, TAKILI, OMUR, gercek, birim, teklif, say, kopru, kur };
  if (typeof module !== 'undefined') module.exports = api; else root.Reklam = api;
})(this);
