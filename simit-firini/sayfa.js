// Simit Fırını web sayfaları: eski dil bağlantıları ve destek formu. Hiçbir şey saklamaz.
// Her dilin kendi adresi var (scripts/web.mjs üretir); dil düğmesi öbür dilin sayfasına gider.
(() => {
  const kok = document.documentElement;
  // Eski bağlantılar (oyun menüsü: gizlilik.html#en) öbür dilin sayfasına çevrilir
  const eski = () => { const d = location.hash.slice(1); if ((d === 'tr' || d === 'en') && d !== kok.lang) location.replace(document.querySelector('.dil').href); };
  eski(); addEventListener('hashchange', eski);

  // Destek formu: Atlas Stüdyo'nun ortak destek ucuna yazar (okuma ucu yok). `web` gizli tuzak alandır.
  const f = document.querySelector('form[data-uc]'); if (!f) return;
  const b = f.querySelector('button'), d = f.querySelector('.durum'), m = f.querySelector('textarea');
  let surer = false, durum = '';
  const y = k => f.dataset[k + (kok.lang === 'en' ? 'En' : '')];
  const yaz = k => { durum = k; d.textContent = k ? y(k) : ''; };
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (surer) return;
    // Yalnız boşluktan oluşan mesaj gönderilmez
    if (m.value.trim().length < 5) { yaz('kisa'); m.focus(); return; }
    // Düğme disabled yapılmaz: klavye odağı yerinde kalsın
    surer = true; b.setAttribute('aria-disabled', 'true'); yaz('');
    try {
      const r = await fetch(f.dataset.uc, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000), body: JSON.stringify({ ...Object.fromEntries(new FormData(f)), oyun: 'simit', dil: kok.lang }) });
      yaz(r.ok ? 'tamam' : r.status === 429 ? 'cok' : r.status === 400 ? 'kisa' : 'olmadi'); if (r.ok) f.reset();
    } catch (h) { yaz('olmadi'); }
    surer = false; b.removeAttribute('aria-disabled');
  });
})();
