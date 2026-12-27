(function (root) {
  // Kimliksiz oyuncu ölçümü (begim, 27.12.2026). Kimlik, ad, cihaz ya da reklam numarası gönderilmez: yalnız sayaç artar.
  // Kaç oyuncunun geri döndüğünü telefon hesaplar: ilk açtığı günü ve o günden beri geçen gün sayısını yollar. Oyuncu kapatabilir.
  // h: { k: ilk gün (YYYYAAGG), g: sayılan son gün, b: bekleyen sayaçlar, x: 1 ise kapalı }. Sunucu ve anahtarlar: dolmus-dolsun/bulut/worker.js
  function olcumKur({ oyun, h, sakla, gonder, simdi = () => new Date() }) {
    const no = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), gun = n => Date.UTC(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100) / 864e5;
    h.b = h.b || {}; let bas = 0, yolda = false;
    const say = (k, n = 1) => { if (h.x) return; if (!(k in h.b) && Object.keys(h.b).length >= 60) return; h.b[k] = Math.min(50, (h.b[k] || 0) + n); sakla(); };
    function yolla() {
      const p = Object.entries(h.b).slice(0, 12); if (h.x || yolda || !p.length) return null; yolda = true;
      for (const [k] of p) delete h.b[k]; sakla(); // yanıt gelmeden uygulama kapanırsa iki kez sayılmasın
      return gonder({ oyun, k: h.k, o: Object.fromEntries(p) }).then(ok => { if (!ok) throw 0; yolda = false; }).catch(() => { yolda = false; for (const [k, n] of p) say(k, n); });
    }
    return {
      say, yolla,
      ac() { const b = no(simdi()); bas = +simdi(); if (h.x) return; h.k = h.k || b; if (h.g !== b) { h.g = b; const y = gun(b) - gun(h.k); if (y >= 0 && y <= 90) say('a' + y); sakla(); } yolla(); },
      // Oturum süresi yalnız beş aralıktan biri olarak sayılır: 1, 3, 5, 10 dakika
      kapan() { if (bas) { const dk = (simdi() - bas) / 6e4; bas = 0; say('d' + [1, 3, 5, 10].filter(s => dk >= s).length); } yolla(); },
      get acik() { return !h.x; }, cevir() { h.x = h.x ? 0 : 1; if (h.x) h.b = {}; sakla(); return !h.x; },
    };
  }
  if (typeof module !== 'undefined') module.exports = olcumKur; else root.olcumKur = olcumKur;
})(this);
