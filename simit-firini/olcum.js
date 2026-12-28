(function (root) {
  // Kimliksiz oyuncu ölçümü (begim, 27.12.2026). Kimlik, ad, cihaz ya da reklam numarası gönderilmez: yalnız sayaç artar.
  // Kaç oyuncunun geri döndüğünü telefon hesaplar: ilk açtığı günü ve o günden beri geçen gün sayısını yollar. Oyuncu kapatabilir.
  // h: { k: ilk gün (YYYYAAGG), g: sayılan son gün, b: bekleyen sayaçlar, x: 1 ise kapalı }. Sunucu ve anahtarlar: dolmus-dolsun/bulut/worker.js
  // Hata raporu: yalnız iki sayaç artar. x999: yakalanmayan hata, x998: yakalanmayan söz (promise) reddi. Mesaj, yığın, dosya adı ve adres okunmaz, gönderilmez.
  // Sunucu yalnız k/x + 1-999 anahtarını kabul eder: günlerin kullanmadığı son iki numara hataya ayrıldı (gün sayaçları 997'de durur). Açılışta en çok HATA_EN sayılır.
  const HATA = { error: 'x999', unhandledrejection: 'x998' }, HATA_EN = 5;
  function hataDinle(hedef, say) { let n = 0; for (const olay of Object.keys(HATA)) hedef.addEventListener(olay, () => { if (n++ < HATA_EN) say(HATA[olay]); }); }
  let alici = null; const erken = []; // ölçüm kurulmadan önceki hatalar bekler; ölçümü oyun kuramazsa (açılışın başında çöktü) 1,5 sn sonra yedek yoldan gider
  function olcumKur({ oyun, h, sakla: kayda, gonder, simdi = () => new Date() }) {
    const no = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), gun = n => Date.UTC(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100) / 864e5;
    if (!h.b || typeof h.b !== 'object' || Array.isArray(h.b)) h.b = {}; if (!Number.isInteger(h.k)) delete h.k; let bas = 0, yolda = false, hataT = 0;
    const sakla = () => { try { kayda(); } catch (e) {} }; // oyun açılışta yarıda kaldıysa kayıt yazılamayabilir: sayaç yine de gider, yeni hata doğmaz
    const say = (k, n = 1) => { if (h.x) return; if (!(k in h.b) && Object.keys(h.b).length >= 60) return; h.b[k] = Math.min(50, (h.b[k] || 0) + n); sakla(); };
    function yolla() {
      const p = Object.entries(h.b).slice(0, 12); if (h.x || yolda || !p.length) return null; yolda = true; h.k = h.k || no(simdi()); // açılışta çöken oyunda ac() hiç çalışmaz: ilk gün burada da dolar
      for (const [k] of p) delete h.b[k]; sakla(); // yanıt gelmeden uygulama kapanırsa iki kez sayılmasın
      return gonder({ oyun, k: h.k, o: Object.fromEntries(p) }).then(ok => { if (!ok) throw 0; yolda = false; }).catch(() => { yolda = false; for (const [k, n] of p) say(k, n); });
    }
    return {
      say, yolla,
      // Hata sayılınca kısa gecikmeyle kendiliğinden yollanır (açılışta çöken oyun ac()'a hiç varmaz). hedef verilmezse sayfanın kendi dinleyicisine bağlanır, bekleyenler de sayılır.
      hataBagla(hedef, gecikme = 1000) { const al = k => { say(k); clearTimeout(hataT); hataT = setTimeout(yolla, gecikme); }; if (hedef) hataDinle(hedef, al); else { alici = al; erken.splice(0).forEach(al); } },
      ac() { const b = no(simdi()); bas = +simdi(); if (h.x) return; h.k = h.k || b; if (h.g !== b) { h.g = b; const y = gun(b) - gun(h.k); if (y >= 0 && y <= 90) say('a' + y); sakla(); } yolla(); },
      // Oturum süresi yalnız beş aralıktan biri olarak sayılır: 1, 3, 5, 10 dakika
      kapan() { if (bas) { const dk = (simdi() - bas) / 6e4; bas = 0; say('d' + [1, 3, 5, 10].filter(s => dk >= s).length); } yolla(); },
      get acik() { return !h.x; }, cevir() { h.x = h.x ? 0 : 1; if (h.x) h.b = {}; sakla(); return !h.x; },
    };
  }
  olcumKur.hataDinle = hataDinle;
  // Yedek yol: oyun ölçümü kuramadan çökerse (oyun.js'in ilk satırları) bekleyen hata sayaçları buradan gider. kayit ve ayar: saklı ham metinler.
  // Oyuncu ölçümü kapattıysa ya da ölçüm / hata sayacı uzaktan kapatıldıysa null döner. İlk gün kayıttan, yoksa bugünden.
  olcumKur.yedek = (oyun, sayilan, kayit, ayar, bugun) => {
    const oku = m => { try { const v = JSON.parse(m); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }, h = oku(kayit).ol || {}, kap = (oku(ayar).a || {}).kapali;
    if (!sayilan.length || h.x || Array.isArray(kap) && (kap.includes('olcum') || kap.includes('hata'))) return null;
    const o = {}; for (const k of sayilan) o[k] = (o[k] || 0) + 1; return { oyun, k: Number.isInteger(h.k) ? h.k : bugun, o };
  };
  if (typeof module !== 'undefined') module.exports = olcumKur; else {
    // Ölçüm yalnız uygulamada (geliştirme derlemesi değil) ve yayındaki sitede sayar
    const ortam = olcumKur.ortam = () => { const C = root.Capacitor; return !!root.fetch && (C && C.isNativePlatform && C.isNativePlatform() ? C.DEBUG !== true : location.hostname === 'begimb.github.io'); };
    const gonder = olcumKur.gonder = v => fetch('https://dolmus-bulut.nivo-web.workers.dev/v1/olcum', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }).then(r => r.ok || r.status === 400);
    let t = 0; const acil = () => {
      if (alici) return; const d = new Date(); let v = null;
      try { v = ortam() && olcumKur.yedek('simit', erken.splice(0), localStorage.getItem('simit1'), localStorage.getItem('simit_ayar'), d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()); } catch (e) {}
      if (v) gonder(v).catch(() => {});
    };
    root.olcumKur = olcumKur; hataDinle(root, k => { if (alici) return alici(k); erken.push(k); clearTimeout(t); t = setTimeout(acil, 1500); });
  }
})(this);
