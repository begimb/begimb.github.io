// Simit Fırını çizimleri: bütün görseller burada kodla çizilir (dosya yok, internet yok). Oyun durumu bilmez.
(function (root) {
  const TAU = Math.PI * 2;
  const tuval = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const rr = (c, X, Y, w, h, r) => { c.beginPath(); c.roundRect(X, Y, w, h, r); };
  const dos = (c, r) => { c.fillStyle = r; c.fill(); };
  const daire = (c, X, Y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); };
  const oval = (c, X, Y, w, h, f, q = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(X, Y, w, h, q, 0, TAU); c.fill(); };
  const hex = r => [1, 3, 5].map(i => parseInt(r.slice(i, i + 2), 16));
  const kar = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const dik = (c, y0, y1, ...r) => { const g = c.createLinearGradient(0, y0, 0, y1); r.forEach((q, i) => g.addColorStop(i / (r.length - 1), q)); return g; };
  const isik = (c, X, Y, r, ...f) => { const g = c.createRadialGradient(X, Y, 0, X, Y, r); f.forEach((q, i) => g.addColorStop(i / (f.length - 1), q)); return g; };
  const tohumlu = t => () => { t = (t + 0x6D2B79F5) | 0; let x = Math.imul(t ^ t >>> 15, 1 | t); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };

  // [açık, orta, koyu] kâğıt renkleri
  const KAGIT = [0, ['#ffa27c', '#fb6f43', '#c9431c'], ['#c9a5f7', '#9b69dd', '#6c3fae'], ['#7fe3bb', '#37b98a', '#1d8560'], ['#86cdf8', '#3a9fe0', '#1c6eab'], ['#ffaccd', '#ee6b9f', '#b93d72']];
  // Kabuk renkleri: [gölge, kenar, orta, ışık]
  const KABUK = [['#c79c66', '#e8cb9c', '#fdf0d4', '#fffdf6'], ['#5a2205', '#9c410b', '#e2832a', '#ffc766'], ['#0a0606', '#1d1513', '#40332f', '#75635d']];
  KABUK[.5] = KABUK[0].map((q, i) => kar(q, KABUK[1][i], [.4, .42, .4, .3][i])); // yarı pişmiş

  // Hacimli hamur: aynı yol, kenardan ışığa doğru incelen katmanlarla çizilir
  function hacim(c, yol, w, K, a, dolu) {
    c.lineCap = c.lineJoin = 'round';
    c.save(); c.shadowColor = '#2a0f0090'; c.shadowBlur = a * .06; c.shadowOffsetY = a * .045; c.beginPath(); yol(); c.strokeStyle = K[0]; c.lineWidth = w; c.stroke(); if (dolu) dos(c, K[0]); c.restore();
    const n = 12; for (let i = 0; i < n; i++) {
      const q = i / (n - 1), r = q < .4 ? kar(K[1], K[2], q / .4) : kar(K[2], K[3], (q - .4) / .6 * .85);
      c.save(); c.translate(-a * .022 * q, -a * .04 * q); if (dolu) c.scale(1 - q * .42, 1 - q * .42); c.beginPath(); yol(); c.strokeStyle = r; c.lineWidth = w * (dolu ? .93 : .94 - q * .78); c.stroke(); if (dolu) dos(c, r); c.restore();
    }
  }
  const susam = (c, X, Y, b, q, p) => { c.save(); c.translate(X, Y); c.rotate(q); oval(c, b * .2, b * .34, b * 1.12, b * .7, p ? '#5a2205a8' : '#a8763c70'); oval(c, 0, 0, b, b * .56, p ? p === 1 ? '#fff0c4' : '#fdebc0' : '#f0cf92'); oval(c, -b * .25, -b * .16, b * .45, b * .2, '#ffffff'); c.restore(); };
  const yay = (c, X, Y, R, q0, q1, w, f) => { c.beginPath(); c.arc(X, Y, R, q0, q1); c.strokeStyle = f; c.lineWidth = w; c.stroke(); };
  // Ürün boyu: hamur küçük, pişince kabarır; kömür büzüşür
  const BOY = { 1: 1.15, 2: 1.23, 3: 1.24, 4: 1.17, 5: 1.25 }, KABAR = { 0: .93, .5: .98, 1: 1, 2: .95 };
  // Beş ürün: 1 simit, 2 poğaça, 3 çatal, 4 ay çöreği, 5 yıldız kurabiye. p: 0 çiğ, 0.5 yarı pişmiş, 1 pişmiş, 2 kömür
  // Dükkândan seçilen görünüm: simit çeşidi (susam, corek, seker). Oyun durumu değil, yalnız çizim ayarı
  const SEC = { simit: '' }, SEKER = ['#ff5d8f', '#4fc7c2', '#ffd75e', '#ffffff', '#9b69dd'];
  function tane(c, X, Y, b, q, p, i, tur) {
    if (tur === 'corek') { oval(c, X + b * .2, Y + b * .3, b * .95, b * .6, '#3a160670', q); oval(c, X, Y, b * .85, b * .52, p ? '#1c0d08' : '#4d3a2a', q); oval(c, X - b * .2, Y - b * .15, b * .3, b * .13, '#ffffff90', q); }
    else if (tur === 'seker') { c.save(); c.translate(X, Y); c.rotate(q); rr(c, -b * .95 + b * .15, -b * .3 + b * .25, b * 1.9, b * .62, b * .3); dos(c, '#5a220560'); rr(c, -b * .95, -b * .3, b * 1.9, b * .62, b * .3); dos(c, SEKER[i % 5]); oval(c, -b * .3, -b * .12, b * .4, b * .1, '#ffffffb0'); c.restore(); }
    else susam(c, X, Y, b, q, p);
  }
  function urun(c, t, a, p, tur = SEC.simit) {
    const k = tuval(a, a), g = k.getContext('2d'), o = BOY[t] * KABAR[p]; g.translate(a / 2, a / 2); g.scale(o, o); govde(g, t, a, p);
    // kabuk: önce fırın benekleri, sonra kenarda kızarma ve üstten gelen sıcak ışık; yalnız ürünün üstüne düşer
    g.globalCompositeOperation = 'source-atop'; const rnd = tohumlu(t * 131 + p * 10);
    if (p) { for (let i = 0; i < 90; i++) { const q = rnd() * TAU, r = Math.sqrt(rnd()) * a * .36; oval(g, Math.cos(q) * r, Math.sin(q) * r, a * (.006 + rnd() * .016), a * (.004 + rnd() * .01), p === 2 ? rnd() > .5 ? '#00000050' : '#a8938a28' : rnd() > .55 ? '#7a2c0626' : '#ffe2a030', rnd() * 3); }
      const e = g.createLinearGradient(-a * .2, -a * .3, a * .16, a * .34); (p === 2 ? ['#ffffff10', '#ffffff00', '#00000060'] : ['#fff2c03c', '#ffd98000', p === 1 ? '#6b1f0466' : '#8a3a1030']).forEach((q, i) => e.addColorStop(i / 2, q)); g.fillStyle = e; g.fillRect(-a, -a, 2 * a, 2 * a); }
    g.globalCompositeOperation = 'source-over'; ustu(g, t, a, p, tur);
    c.save(); c.shadowColor = p === 1 ? '#5a1c00a0' : '#2a0f0078'; c.shadowBlur = a * .05; c.shadowOffsetY = a * .035; c.drawImage(k, 0, 0, a, a); c.restore();
  }
  const YIVA = (R, w) => i => { const q = i * TAU / 11; return c => { c.beginPath(); c.moveTo(Math.cos(q) * (R - w * .5), Math.sin(q) * (R - w * .5)); c.bezierCurveTo(Math.cos(q + .1) * (R - w * .1), Math.sin(q + .1) * (R - w * .1), Math.cos(q + .42) * (R + w * .1), Math.sin(q + .42) * (R + w * .1), Math.cos(q + .5) * (R + w * .5), Math.sin(q + .5) * (R + w * .5)); }; };
  function govde(c, t, a, p) {
    const K = KABUK[p]; c.lineCap = c.lineJoin = 'round';
    if (t === 1) { // simit: burgulu halka, her boğumun kenarı koyu, sırtı parlak
      const R = a * .245, w = a * .2, y = YIVA(R, w); hacim(c, () => c.arc(0, 0, R, 0, TAU), w, K, a); c.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 11; i++) { const yol = y(i); c.save(); c.globalAlpha = .75; yol(c); c.strokeStyle = K[1]; c.lineWidth = a * .021; c.stroke(); c.rotate(.085); c.globalAlpha = .6; yol(c); c.strokeStyle = K[3]; c.lineWidth = a * .016; c.stroke(); c.restore(); }
    } else if (t === 2) hacim(c, () => c.arc(0, 0, a * .2, 0, TAU), a * .24, K, a, true); // poğaça
    else if (t === 3) { // çatal: çapraz örgü
      const kol = [[-1, -1, 1, 1], [1, -1, -1, 1]], u = a * .215; kol.forEach(([X, Y, Z, V]) => hacim(c, () => { c.moveTo(X * u, Y * u); c.lineTo(Z * u, V * u); }, a * .19, K, a)); c.globalCompositeOperation = 'source-atop';
      for (const k of [-.92, -.55, .55, .92]) for (const s of [1, -1]) { c.save(); c.translate(k * u * 1.05 * s, k * u * 1.05); c.rotate(s * Math.PI / 4); for (const [e, f, w, q] of [[0, K[1], .02, .7], [a * .018, K[3], .013, .6]]) { c.globalAlpha = q; c.strokeStyle = f; c.lineWidth = a * w; c.beginPath(); c.moveTo(e - a * .025, -a * .075); c.quadraticCurveTo(e + a * .03, 0, e - a * .025, a * .075); c.stroke(); } c.restore(); }
    } else if (t === 4) { // ay çöreği: uçları kıvrık, boğumlu
      const n = 9; for (const k of [0, 8, 1, 7, 2, 6, 3, 5, 4]) { const u = k / (n - 1), q = Math.PI * (.93 + u * 1.14), X = Math.cos(q) * a * .235, Y = Math.sin(q) * a * .23 + a * .085, b = a * (.082 + .092 * Math.sin((k + .4) / (n - .2) * Math.PI)); c.save(); c.translate(X, Y); c.rotate(q + Math.PI / 2); c.scale(.7, 1.12); hacim(c, () => c.arc(0, 0, b * .5, 0, TAU), b, K, a * .8, true); c.restore(); }
    } else { const yol = () => { for (let i = 0; i <= 10; i++) { const r = i % 2 ? a * .142 : a * .25, q = i * Math.PI / 5 - Math.PI / 2; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); }; hacim(c, yol, a * .13, K, a, true); }
  }
  // Kabuğun üstündekiler: susam, çörek otu, reçel, yağ parlağı
  function ustu(c, t, a, p, tur) {
    const rnd = tohumlu(t * 977), pis = p > 0, par = p === 2 ? '#ffffff16' : p === 1 ? '#fff6dcc0' : '#ffffffa8'; c.lineCap = c.lineJoin = 'round';
    if (t === 1) { const R = a * .245, w = a * .2; yay(c, 0, -a * .008, R + w * .2, 3.7, 4.55, a * .026, par); yay(c, 0, 0, R + w * .22, 4.75, 4.86, a * .022, par);
      if (p < 2) for (let i = 0; i < 44; i++) { const q = i * 2.399 + rnd() * .3, r = R + (rnd() - .5) * w * .74; tane(c, Math.cos(q) * r, Math.sin(q) * r - a * .01, a * .023, rnd() * 3, p, i, tur); }
    } else if (t === 2) { oval(c, -a * .1, -a * .16, a * .115, a * .05, par, -.6); oval(c, a * .015, -a * .23, a * .03, a * .018, par, .1);
      if (p < 2) for (let i = 0; i < 15; i++) { const q = i * 2.399, r = Math.sqrt(i / 15) * a * .2, X = Math.cos(q) * r + a * .02, Y = Math.sin(q) * r * .9 + a * .01; oval(c, X + a * .004, Y + a * .007, a * .021, a * .013, pis ? '#6b2a0680' : '#b98d5a70', q * 2); oval(c, X, Y, a * .019, a * .0115, pis ? '#22100a' : '#4d3a2a', q * 2); oval(c, X - a * .005, Y - a * .004, a * .006, a * .003, '#ffffff90', q * 2); }
    } else if (t === 3) { const u = a * .215; for (const [X, Y, s] of [[-.78, -1, 1], [.62, -1.02, -1], [-.1, -.32, 1]]) { c.save(); c.translate(X * u, Y * u + a * .005); c.rotate(s * Math.PI / 4); oval(c, 0, 0, a * .06, a * .017, par); c.restore(); }
      if (p < 2) for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, k = (rnd() - .5) * 2.3, e = (rnd() - .5) * a * .12; susam(c, k * u * s + e * .7, k * u - s * e * .7, a * .021, rnd() * 3, p); }
    } else if (t === 4) { for (let k = 1; k < 8; k++) { const q = Math.PI * (.93 + k / 8 * 1.14), m = Math.sin((k + .4) / 8.8 * Math.PI); c.save(); c.translate(Math.cos(q) * a * (.245 + m * .03) - a * .008, Math.sin(q) * a * (.24 + m * .04) + a * .08); c.rotate(q + Math.PI / 2); oval(c, 0, 0, a * .018, a * .034 * m, par); c.restore(); }
    } else { yay(c, 0, 0, a * .235, 3.8, 4.25, a * .02, par);
      if (p < 2) { daire(c, 0, a * .008, a * .1, pis ? '#6b2a06' : '#d9ac6c'); c.fillStyle = isik(c, -a * .03, -a * .03, a * .12, pis ? '#ff8a72' : '#ffa5aa', pis ? '#d3182e' : '#e8566a', pis ? '#860819' : '#c23350'); c.beginPath(); c.arc(0, 0, a * .086, 0, TAU); c.fill(); oval(c, -a * .028, -a * .035, a * .03, a * .017, '#ffffffe0', -.6); yay(c, 0, 0, a * .066, .5, 1.5, a * .01, '#ffffff50');
        for (let i = 0; i < 20; i++) { const q = i * 2.399, r = a * (.125 + rnd() * .11); daire(c, Math.cos(q) * r, Math.sin(q) * r, a * (.006 + rnd() * .007), '#ffffffd8'); } } }
  }
  // Yağlı kâğıt kare: kalın alt kenar, parlak üst, içe ışık. p 0.5: kâğıdı alttan sarıya dönen yarı pişmiş ürün
  function kare(a, t, p) {
    const c = tuval(a, a), g = c.getContext('2d'), m = a * .03, r = a * .21, w = a - 2 * m, h = w - a * .075, sari = ['#fff2b8', '#ffcf52', '#c8740c'], R = p === 2 ? ['#54443f', '#2e2320', '#0f0a09'] : p === 1 ? sari : KAGIT[t], ara = p === .5;
    rr(g, m, m, w, w, r); dos(g, dik(g, a * .5, a, R[2], ara ? '#a85a08' : kar(R[2], '#000000', .3)));
    rr(g, m, m, w, h, r); dos(g, ara ? dik(g, m, m + h, R[0], R[1], kar(R[1], '#ffcf52', .6), '#ffc23c', '#ffb52e') : dik(g, m, m + h, R[0], R[1], R[1], kar(R[1], R[2], .4)));
    g.save(); rr(g, m, m, w, h, r); g.clip();
    g.fillStyle = isik(g, a * .5, a * .47, a * .52, p === 2 ? '#00000050' : kar(R[1], R[2], .5) + '78', kar(R[1], R[2], .4) + '40', '#00000000'); g.fillRect(0, 0, a, a); // ürünün altı koyu: kabuk öne çıkar
    g.fillStyle = dik(g, m, a * .24, p === 2 ? '#ffffff28' : '#ffffff78', '#ffffff00'); g.beginPath(); g.ellipse(a * .5, m, a * .56, a * .17, 0, 0, TAU); g.fill();
    g.fillStyle = dik(g, m + h - a * .1, m + h, '#00000000', '#0000002e'); g.fillRect(0, m + h - a * .1, a, a * .1); g.restore();
    rr(g, m + a * .014, m + a * .014, w - a * .028, h - a * .028, r * .92); g.strokeStyle = p === 2 ? '#ffffff30' : '#ffffff68'; g.lineWidth = a * .018; g.stroke();
    g.save(); g.translate(0, -a * .026); urun(g, t, a, p); g.restore();
    if (p === 2) { g.lineCap = g.lineJoin = 'round'; for (const [b, f] of [[.06, '#ff3d0068'], [.022, '#ffa53a']]) { g.strokeStyle = f; g.lineWidth = a * b; g.beginPath(); g.moveTo(a * .15, a * .66); g.lineTo(a * .27, a * .59); g.lineTo(a * .36, a * .69); g.moveTo(a * .6, a * .17); g.lineTo(a * .68, a * .27); g.lineTo(a * .8, a * .29); g.moveTo(a * .66, a * .76); g.lineTo(a * .75, a * .66); g.stroke(); } }
    return c;
  }
  // Fırındaki ara hâl: kabarmış, yarı kızarmış
  const pisen = (a, t) => kare(a, t, .5);
  function altinKare(a) {
    const c = tuval(a, a), g = c.getContext('2d'), m = a * .03, w = a - 2 * m, h = w - a * .075, r = a * .21, gr = g.createLinearGradient(0, 0, a, a); ['#fffbe0', '#ffe04a', '#ffb300', '#fff0a0', '#e88a00'].forEach((q, i) => gr.addColorStop(i / 4, q));
    rr(g, m, m, w, w, r); dos(g, '#9a5600'); rr(g, m, m, w, h, r); dos(g, gr); g.save(); g.clip(); g.translate(a * .5, a * .46); for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.fillStyle = '#ffffff42'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-a * .07, -a); g.lineTo(a * .07, -a); g.fill(); } g.restore(); // ışın demeti
    rr(g, m + a * .02, m + a * .02, w - a * .04, h - a * .04, r * .9); g.strokeStyle = '#fffbe0'; g.lineWidth = a * .03; g.stroke();
    g.save(); g.translate(0, -a * .026); urun(g, 1, a, 1); g.restore(); for (const [X, Y, q] of [[.19, .2, .13], [.82, .7, .11], [.8, .17, .07]]) { yildizcik(g, X * a, Y * a, q * a * 1.35, '#b86a0070'); yildizcik(g, X * a, Y * a, q * a, '#fff'); } return c;
  }
  function yildizcik(c, X, Y, r, f, q = 0) { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 8; i++) { const k = i * Math.PI / 4 + q, b = i % 2 ? r * .26 : r; c.lineTo(X + Math.cos(k) * b, Y + Math.sin(k) * b); } c.fill(); }
  // Hamurun yere düşen gölgesi: bir kez hazırlanır. Chrome'da her karede shadowBlur ile çizmek karenin ~%95'ini yiyordu (ölçüm: kare_olc.mjs)
  function golge(a, b) { const c = tuval(a + 4 * b, a + 4 * b), g = c.getContext('2d'), m = a * .03; g.shadowColor = '#2a0f0070'; g.shadowBlur = b; g.shadowOffsetX = 2 * a + 8 * b; rr(g, m + 2 * b - 2 * a - 8 * b, m + 2 * b, a - 2 * m, a - 2 * m, a * .21); dos(g, '#000'); return c; }
  // Bulanık yumuşak leke: buhar, köz ışığı ve gölge için bir kez üretilir
  function leke(r, g, b) { const c = tuval(64, 64), x = c.getContext('2d'); x.fillStyle = isik(x, 32, 32, 32, `rgba(${r},${g},${b},1)`, `rgba(${r},${g},${b},.45)`, `rgba(${r},${g},${b},0)`); x.fillRect(0, 0, 64, 64); return c; }

  // Günün saati: 0 sabah turkuaz, 1 öğle kobalt, 2 akşam bordo, 3 gece lacivert.
  // c: çini [açık, orta, koyu, dal, yaprak, lale, göbek, derz], ort: üstüne çöken örtü, isi: [duvar ışığı, kenar gölgesi], tez: tezgâh, kos: köşe loşluğu, kor: fırın yansıması
  const TEMA = [
    { c: ['#1f9ea3', '#148289', '#0d6a71', '#7fd0c8', '#e9f7f2', '#d8434a', '#0b4f6c', '#084f55'], ort: '#0d6a7173', isi: ['#fff2c040', '#03282c90'], tez: ['#d99a5b', '#bf7a40', '#8f5026'], kos: '75', kor: '40' },
    { c: ['#3d7bd6', '#2459b4', '#173f8c', '#8fb9f0', '#fdf6dc', '#f2b01e', '#122f6b', '#0f2c66'], ort: '#1b4a9c66', isi: ['#ffe98a5c', '#06184290'], tez: ['#e3a865', '#c98646', '#98592a'], kos: '5c', kor: '34' },
    { c: ['#b2434a', '#8c2a38', '#671a2b', '#e79a6a', '#ffe6c4', '#f08a2c', '#4a1024', '#4a1220'], ort: '#6e1c2c70', isi: ['#ffae5270', '#2a0614a0'], tez: ['#cf8547', '#ad6433', '#7c3f1f'], kos: '80', kor: '4c' },
    { c: ['#2f4280', '#1f2c5e', '#141d44', '#7d90cc', '#dfe6fa', '#e8a83a', '#0d1433', '#0b1130'], ort: '#121a4080', isi: ['#ffd98a30', '#040820b0'], tez: ['#a66d42', '#86502e', '#5c341d'], kos: '8c', kor: '66' },
  ];
  // İznik çinisi: ortada rozet, dört yönde lale, köşelerde çeyrek rozet
  function cini(k, C) {
    const c = tuval(k, k), g = c.getContext('2d'), o = k / 2; g.fillStyle = isik(g, o * .7, o * .6, k * .85, C[0], C[1], C[2]); g.fillRect(0, 0, k, k);
    g.save(); g.translate(o, o); const A = C[4], M = C[6];
    for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2);
      g.strokeStyle = C[3]; g.lineWidth = k * .018; g.beginPath(); g.moveTo(0, -k * .1); g.quadraticCurveTo(k * .1, -k * .2, k * .2, -k * .19); g.moveTo(0, -k * .1); g.quadraticCurveTo(-k * .1, -k * .2, -k * .2, -k * .19); g.stroke();
      for (const s of [1, -1]) oval(g, s * k * .2, -k * .19, k * .05, k * .022, C[3], s * .5);
      g.fillStyle = A; g.beginPath(); g.moveTo(0, -k * .13); g.bezierCurveTo(k * .12, -k * .2, k * .06, -k * .31, k * .085, -k * .38); g.quadraticCurveTo(k * .03, -k * .35, 0, -k * .42); g.quadraticCurveTo(-k * .03, -k * .35, -k * .085, -k * .38); g.bezierCurveTo(-k * .06, -k * .31, -k * .12, -k * .2, 0, -k * .13); g.fill();
      g.fillStyle = C[5]; g.beginPath(); g.moveTo(0, -k * .17); g.quadraticCurveTo(k * .055, -k * .25, 0, -k * .345); g.quadraticCurveTo(-k * .055, -k * .25, 0, -k * .17); g.fill();
      g.restore(); }
    for (let i = 0; i < 8; i++) { const q = i * TAU / 8; oval(g, Math.cos(q) * k * .075, Math.sin(q) * k * .075, k * .042, k * .026, i % 2 ? A : C[3], q); } daire(g, 0, 0, k * .045, M); daire(g, 0, 0, k * .025, '#ffc83d'); g.restore();
    for (const [X, Y] of [[0, 0], [k, 0], [0, k], [k, k]]) { daire(g, X, Y, k * .15, M); daire(g, X, Y, k * .115, A); daire(g, X, Y, k * .06, C[5]); }
    // sır: üst kenar parlak, alt ve sağ kenar gölgeli, derz içeride
    g.fillStyle = dik(g, 0, k * .1, '#ffffff58', '#ffffff00'); g.fillRect(0, 0, k, k * .1); g.fillStyle = dik(g, k * .9, k, '#00000000', '#00000048'); g.fillRect(0, k * .9, k, k * .1); g.fillStyle = '#ffffff12'; g.beginPath(); g.moveTo(k * .08, 0); g.lineTo(k * .42, 0); g.lineTo(k * .1, k); g.lineTo(0, k); g.lineTo(0, k * .25); g.fill();
    g.strokeStyle = C[7]; g.lineWidth = Math.max(1, k * .04); g.strokeRect(0, 0, k, k); return c;
  }
  // Duvar feneri: gece ve akşam
  function fener(c, X, Y, b) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = isik(c, X, Y, b * 5, '#ffb84ac0', '#ff9a3048', '#ff9a3000'); c.fillRect(X - b * 5, Y - b * 5, b * 10, b * 10); c.restore();
    c.strokeStyle = '#1d0f0c'; c.lineWidth = b * .16; c.beginPath(); c.moveTo(X, Y - b * 1.9); c.lineTo(X, Y - b); c.stroke(); daire(c, X, Y - b * 1.9, b * .22, '#1d0f0c');
    c.fillStyle = dik(c, Y - b * .7, Y + b * .9, '#fff3c0', '#ffc24a', '#f08a1c'); c.beginPath(); c.moveTo(X - b * .72, Y - b * .7); c.lineTo(X + b * .72, Y - b * .7); c.lineTo(X + b * .5, Y + b * .9); c.lineTo(X - b * .5, Y + b * .9); c.closePath(); c.fill(); c.strokeStyle = '#2a1712'; c.lineWidth = b * .16; c.stroke(); c.beginPath(); c.moveTo(X, Y - b * .7); c.lineTo(X, Y + b * .9); c.stroke();
    c.fillStyle = '#2a1712'; c.beginPath(); c.moveTo(X - b * .95, Y - b * .62); c.quadraticCurveTo(X, Y - b * 1.7, X + b * .95, Y - b * .62); c.fill(); rr(c, X - b * .6, Y + b * .82, b * 1.2, b * .26, b * .1); dos(c, '#2a1712'); daire(c, X - b * .22, Y - b * .1, b * .2, '#ffffffc0');
  }
  // Durağan sahne. y: ölçüler (oyun.js hesaplar), y.tema: günün saati
  function sahne(y) {
    const { W, H, G, B, N, hc, bx, by, elY, sbx, dpr } = y, tm = (y.tema | 0) % 4, Q = TEMA[tm], arka = tuval(W * dpr, H * dpr), c = arka.getContext('2d'), rnd = tohumlu(7); c.scale(dpr, dpr);
    const k = 62, ci = cini(k * dpr, Q.c), ty = by + B * .5; for (let X = W / 2 % k - k; X < W; X += k) for (let Y = -10; Y < ty; Y += k) { c.drawImage(ci, X, Y, k, k); const q = rnd(); c.fillStyle = q > .5 ? `rgba(255,255,255,${(q - .5) * .1})` : `rgba(0,0,0,${(.5 - q) * .16})`; c.fillRect(X, Y, k, k); } // elde boyanmış: her karo biraz farklı ton
    c.fillStyle = Q.ort; c.fillRect(0, 0, W, ty); c.fillStyle = isik(c, W / 2, by * .55, Math.max(W, by) * .85, Q.isi[0], '#ffffff00', Q.isi[1]); c.fillRect(0, 0, W, ty);
    // pencereden düşen ışık (sabah, öğle) ya da fenerler (akşam, gece)
    if (tm < 2) { c.save(); c.globalCompositeOperation = 'lighter'; for (const [q, e] of [[-.05, .2], [.24, .12], [.62, .22]]) { c.fillStyle = dik(c, 0, by, tm ? '#ffe9902c' : '#fff6d020', '#ffe99000'); c.beginPath(); c.moveTo(W * q, 0); c.lineTo(W * (q + e), 0); c.lineTo(W * (q + e) + by * .5, by); c.lineTo(W * q + by * .5, by); c.fill(); } c.restore(); }
    else { const w = Math.min(G - 124, 330) / 2 + 33; for (const s of [-1, 1]) fener(c, W / 2 + s * w, by * .54, 10); }
    // ahşap tezgâh: tahta tahta ton farkı, damar, budak, ek yerleri
    c.fillStyle = dik(c, ty, H, ...Q.tez); c.fillRect(0, ty, W, H);
    for (let Y = ty, sr = 0; Y < H; Y += 58, sr++) {
      let X0 = -rnd() * 160; while (X0 < W) { const u = 190 + rnd() * 170, q = rnd(); c.fillStyle = q > .5 ? `rgba(255,214,150,${(q - .5) * .26})` : `rgba(60,22,4,${(.5 - q) * .3})`; c.fillRect(X0, Y, u, 58); c.fillStyle = '#3f1b0870'; c.fillRect(X0 + u - 1, Y, 1.8, 58); c.fillStyle = '#ffdca830'; c.fillRect(X0 + u + .8, Y, 1.2, 58); for (const V of [Y + 13, Y + 45]) { daire(c, X0 + u - 8, V, 2.2, '#4a210c90'); daire(c, X0 + u - 8.500, V - .6, .9, '#ffe0b060'); } X0 += u; }
      for (let i = 0; i < 26; i++) { const X = rnd() * W, V = Y + 5 + rnd() * 49, u = 40 + rnd() * 150; c.strokeStyle = rnd() > .45 ? '#6b34142c' : '#ffd29a2a'; c.lineWidth = .6 + rnd() * 1.5; c.beginPath(); c.moveTo(X, V); c.bezierCurveTo(X + u * .3, V - 4, X + u * .7, V + 5, X + u, V); c.stroke(); }
      const X = rnd() * W; for (let i = 4; i > 0; i--) { c.strokeStyle = '#5a2a1040'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(X, Y + 30, i * 6.500, i * 3.1, .1, 0, TAU); c.stroke(); } oval(c, X, Y + 30, 4, 2, '#4a210c80', .1);
      c.fillStyle = dik(c, Y - 5, Y, '#3a150000', '#3a150058'); c.fillRect(0, Y - 5, W, 5); c.fillStyle = '#4a210c90'; c.fillRect(0, Y, W, 2); c.fillStyle = '#ffdca83c'; c.fillRect(0, Y + 2, W, 1.6);
    }
    c.fillStyle = '#ffd9a0'; c.fillRect(0, ty, W, 3); c.fillStyle = dik(c, ty + 3, ty + 14, '#ffffff40', '#ffffff00'); c.fillRect(0, ty + 3, W, 11);
    // un serpintisi
    c.fillStyle = isik(c, W / 2, elY, G * .55, '#fff6e060', '#fff6e000'); c.fillRect(0, ty, W, H - ty);
    for (let i = 0; i < 260; i++) { const q = i * 2.4, r = Math.sqrt(i) * G * .034; daire(c, W / 2 + Math.cos(q) * r * 1.2 + rnd() * 9, elY + Math.sin(q) * r * .5 + rnd() * 9, .4 + rnd() * rnd() * 2.2, '#fffaf066'); }
    // taş fırın: tuğla, sac çerçeve, içeriden kor ışığı
    const p = 30, ox = bx - p - 6, oy = by - p - 8, ow = B + p + 26, oh = B + p + 26;
    c.save(); c.shadowColor = '#000000a8'; c.shadowBlur = 26; c.shadowOffsetY = 14; rr(c, ox, oy, ow, oh, 28); dos(c, '#6d2a18'); c.restore();
    c.save(); rr(c, ox, oy, ow, oh, 28); c.clip(); c.fillStyle = '#48190e'; c.fillRect(ox, oy, ow, oh);
    for (let r = 0; r * 17 < oh; r++) for (let i = -1; i * 42 < ow + 42; i++) {
      const X = ox + i * 42 + (r % 2 ? 21 : 0) + rnd() * .8, Y = oy + r * 17 + 1 + rnd() * .6, f = kar(['#c2572f', '#a8432a', '#d06c40', '#933622', '#b84c33'][Math.floor(rnd() * 5)], '#000000', rnd() * .14); rr(c, X, Y, 39, 14, 3.500); dos(c, dik(c, Y, Y + 14, kar(f, '#ffc79a', .16), f, kar(f, '#3a0f06', .42)));
      c.fillStyle = '#ffdcbc4a'; c.fillRect(X + 3, Y + .8, 33, 1.3); c.fillStyle = '#2a090450'; c.fillRect(X + 3, Y + 12.400, 34, 1.4);
      for (let q = 0; q < 5; q++) oval(c, X + 3 + rnd() * 33, Y + 3 + rnd() * 8, .6 + rnd() * 1.500, .5 + rnd() * .7, rnd() > .5 ? '#3f100660' : '#ffcfa638', rnd() * 3); }
    // ocak çevresinde is ve kor sıcaklığı
    for (const [g, f] of [[30, '#1a060026'], [20, '#1a060030'], [13, '#1a060040']]) { rr(c, bx - g, by - g, B + 2 * g, B + 2 * g, g + 9); dos(c, f); }
    c.fillStyle = dik(c, oy, oy + oh, '#ffe0b038', '#ffffff00', '#00000040'); c.fillRect(ox, oy, ow, oh); c.globalCompositeOperation = 'lighter'; c.fillStyle = isik(c, bx + B / 2, by + B + 6, B * .7, '#ff7a1e70', '#ff6a1420', '#ff6a1400'); c.fillRect(ox, by + B * .5, ow, oh); c.restore();
    rr(c, bx - 9, by - 9, B + 18, B + 18, 18); dos(c, dik(c, by - 9, by + B + 9, '#8d7a70', '#4a3a34', '#2a1f1c', '#5f4e46')); rr(c, bx - 8.200, by - 8.200, B + 16.400, B + 16.400, 17); c.strokeStyle = '#ffffff40'; c.lineWidth = 1.2; c.stroke(); for (const X of [bx - 2.500, bx + B + 2.500]) for (const Y of [by - 2.500, by + B + 2.500]) { daire(c, X, Y, 2.600, '#1d1412'); daire(c, X - .5, Y - .6, 1.500, '#b09a8e'); }
    rr(c, bx - 5, by - 5, B + 10, B + 10, 14); dos(c, '#130806'); c.save(); c.clip(); c.fillStyle = isik(c, bx + B / 2, by + B, B * .98, '#ff8a24c0', '#e0500f66', '#8a240a24', '#00000000'); c.fillRect(bx - 6, by - 6, B + 12, B + 12); c.fillStyle = dik(c, by - 5, by + 12, '#000000a0', '#00000000'); c.fillRect(bx - 6, by - 6, B + 12, 18); c.restore();
    for (let r = 0; r < N; r++) for (let i = 0; i < N; i++) { const X = bx + i * hc + 1.5, Y = by + r * hc + 1.5, u = hc - 3, f = (r + i) % 2 ? ['#331a14cc', '#5a332680'] : ['#2b1510cc', '#4c291e80']; rr(c, X, Y, u, u, hc * .2); dos(c, dik(c, Y, Y + u, ...f)); c.save(); c.clip(); c.fillStyle = dik(c, Y, Y + 8, '#00000088', '#00000000'); c.fillRect(X, Y, u, 8); const e = c.createLinearGradient(X, 0, X + 5, 0); e.addColorStop(0, '#00000050'); e.addColorStop(1, '#00000000'); c.fillStyle = e; c.fillRect(X, Y, 5, u); c.fillStyle = `rgba(255,170,100,${.1 + .16 * r / N})`; c.fillRect(X, Y + u - 1.5, u, 1.5); c.restore(); }
    // ışık fırından gelir: tezgâha sıcak yansıma düşer, köşeler loş kalır
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = isik(c, W / 2, by + B + 18, G * .6, '#ff9a3a' + Q.kor, '#ff7a2010', '#ff7a2000'); c.fillRect(0, by + B + 16, W, G * .6); c.restore();
    { const g = c.createRadialGradient(W / 2, H * .5, Math.min(W, H) * .42, W / 2, H * .5, Math.hypot(W, H) * .62); g.addColorStop(0, '#1a060000'); g.addColorStop(1, '#1a0600' + Q.kos); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    // hamur tahtaları: kalın gövde, oyuk iç yüzey, damar, un izi
    const tw = G / 3 - 10, th = Math.min(hc * 3.3, (y.alt - by - B) * .8, 2 * (y.alt - 8 - (elY + 8)));
    for (let i = 0; i < 3; i++) {
      const X = sbx + G * (i + .5) / 3 - tw / 2, Y = elY + 8 - th / 2; c.save(); c.shadowColor = '#2a0f00a0'; c.shadowBlur = 12; c.shadowOffsetY = 7; rr(c, X, Y, tw, th, 18); dos(c, dik(c, Y + th * .7, Y + th, '#a5682f', '#7a4518')); c.restore();
      rr(c, X, Y, tw, th - 5, 18); dos(c, dik(c, Y, Y + th, '#f8d9a8', '#e6b67a', '#cf9654')); c.save(); c.clip();
      for (let q = 0; q < 15; q++) { c.strokeStyle = rnd() > .4 ? '#a066302e' : '#fff0cc3a'; c.lineWidth = .8 + rnd() * 1.6; const V = Y + th * (q + rnd()) / 15; c.beginPath(); c.moveTo(X, V); c.bezierCurveTo(X + tw * .3, V + 5, X + tw * .7, V - 5, X + tw, V + 2); c.stroke(); } c.restore();
      rr(c, X + 6, Y + 6, tw - 12, th - 17, 13); dos(c, '#b9783818'); c.save(); c.clip(); c.fillStyle = dik(c, Y + 6, Y + 14, '#7a42163c', '#7a421600'); c.fillRect(X, Y + 6, tw, 8); c.fillStyle = isik(c, X + tw / 2, elY + 8, tw * .55, '#fffaf070', '#fffaf000'); c.fillRect(X, Y, tw, th); for (let q = 0; q < 34; q++) daire(c, X + tw * (.5 + (rnd() - .5) * .8), elY + 8 + (rnd() - .5) * th * .7, .4 + rnd() * 1.1, '#ffffff80'); c.restore();
      rr(c, X + 6, Y + 6, tw - 12, th - 17, 13); c.strokeStyle = '#fff4d880'; c.lineWidth = 1.3; c.stroke(); rr(c, X + 1, Y + 1, tw - 2, th - 7, 17); c.strokeStyle = '#fff6e0a0'; c.lineWidth = 1.4; c.stroke(); }
    return arka;
  }
  // Arabanın gövdesi: camın arkası (0) ve önü (1) ayrı tuvallerde; simitler arasına çizilir
  // Araba boyaları: [açık, orta, koyu, süs]
  const BOYA = { kirmizi: ['#f4505f', '#d3263a', '#8a0f20', '#ffd257'], altin: ['#ffe08a', '#eaa51e', '#9a5f08', '#fff6dc'], turkuaz: ['#4fd0c8', '#17868d', '#0a4f55', '#ffd257'], mor: ['#b78af0', '#7d4fc9', '#47278a', '#ffd257'] };
  function araba(w, h, dpr, boya) {
    const P = 20, R = Object.prototype.hasOwnProperty.call(BOYA, boya) ? BOYA[boya] : BOYA.kirmizi /* bilinmeyen ad (bozuk kayıt, 'constructor') kırmızıya düşer */, S = R[3], tn = h * .24, ch = h * .4, cy = tn, yap = f => { const t = tuval((w + 2 * P) * dpr, (h + P) * dpr), c = t.getContext('2d'); c.scale(dpr, dpr); c.translate(P, 4); f(c); return t; };
    const arka = yap(c => { rr(c, 8, cy - 4, w - 16, ch + 8, 6); dos(c, '#0b3d42'); rr(c, 14, cy, w - 28, ch, 4); dos(c, dik(c, cy, cy + ch, '#fff3cf', '#ffe2a6', '#f3c983')); c.fillStyle = isik(c, w / 2, cy, w * .5, '#ffffffc0', '#ffffff00'); c.fillRect(14, cy, w - 28, ch); 
      // camlı bölmenin içi: arka çıtalar, sıcak ampuller, dantel örtülü raf
      c.save(); rr(c, 14, cy, w - 28, ch, 4); c.clip();
      const iw = w - 28, m = Math.max(6, Math.round(iw / 26)); for (let i = 1; i < m; i++) { c.fillStyle = '#d9a25a38'; c.fillRect(14 + i * iw / m, cy, 1.4, ch); c.fillStyle = '#ffffff50'; c.fillRect(15.4 + i * iw / m, cy, 1, ch); }
      for (let i = 0; i < 5; i++) { const X = 14 + iw * (i + .5) / 5, Y = cy + ch * .26, r = ch * .07; c.fillStyle = isik(c, X, Y, ch * .5, '#fff6c0d0', '#ffdf8a50', '#ffdf8a00'); c.fillRect(X - ch * .5, cy, ch, ch); c.fillStyle = '#7a4a20'; c.fillRect(X - 1, cy, 2, Y - cy - r); rr(c, X - r * .55, Y - r * 1.5, r * 1.1, r * .8, 1.5); dos(c, '#8a5a2c'); daire(c, X, Y, r, '#ffc93c'); daire(c, X - r * .25, Y - r * .25, r * .55, '#fffbe0'); }
      const ry = cy + ch * .84; c.fillStyle = dik(c, ry - ch * .2, ry, '#8a4a1000', '#8a4a1040'); c.fillRect(14, ry - ch * .2, iw, ch * .2);
      c.fillStyle = dik(c, ry, cy + ch, '#d08a42', '#9a5a22'); c.fillRect(14, ry, iw, ch); const d = ch * .17, dn = Math.ceil(iw / d); for (let i = 0; i <= dn; i++) { const X = 14 + i * iw / dn; daire(c, X, ry + 1, d * .5, '#fffaf0'); daire(c, X, ry + d * .18, d * .13, '#e9b96a'); } c.fillStyle = '#fffaf0'; c.fillRect(14, ry - 1.5, iw, 3.5);
      c.restore(); });
    const on = yap(c => {
      c.save(); rr(c, 14, cy, w - 28, ch, 4); c.clip(); c.fillStyle = '#ffffff4a'; for (const [q, e] of [[.1, 26], [.21, 9], [.74, 18]]) { const X = w * q; c.beginPath(); c.moveTo(X + ch * .5, cy); c.lineTo(X + ch * .5 + e, cy); c.lineTo(X + e, cy + ch); c.lineTo(X, cy + ch); c.fill(); } c.restore();
      for (const X of [2, w - 10]) { rr(c, X, cy - 4, 8, ch + 10, 3); const g = c.createLinearGradient(X, 0, X + 8, 0); [R[2], R[0], R[1]].forEach((q, i) => g.addColorStop(i / 2, q)); dos(c, g); }
      const Y = cy + ch; rr(c, 0, Y + 3, w, h * .26, 11); dos(c, R[2]); rr(c, 0, Y, w, h * .245, 11); dos(c, dik(c, Y, Y + h * .245, R[0], R[1], kar(R[1], R[2], .4))); rr(c, 3, Y + 1.5, w - 6, h * .07, 7); dos(c, '#ffffff38');
      if (h >= 110) { rr(c, 6, Y + 5, w - 12, h * .24 - 9, 8); c.strokeStyle = S; c.lineWidth = 2; c.stroke(); for (const X of [15, w - 15]) yildizcik(c, X, Y + h * .122, 5, S, 0); }
      const n = 9, dw = (w + 20) / n; for (let i = 0; i < n; i++) { const b = i % 2, X = -10 + i * dw, U = 6 + i * (w - 12) / n, V = 6 + (i + 1) * (w - 12) / n, f = b ? ['#ffffff', '#f3dfb8'] : [R[0], R[1]]; c.save(); c.shadowColor = '#00000050'; c.shadowBlur = 5; c.shadowOffsetY = 3; c.fillStyle = dik(c, 0, cy + 6, f[1], f[0], f[1]); c.beginPath(); c.moveTo(U, 0); c.lineTo(V, 0); c.lineTo(X + dw, cy - 5); c.arc(X + dw / 2, cy - 5, dw / 2, 0, Math.PI); c.closePath(); c.fill(); c.restore(); c.strokeStyle = b ? '#d9b87a' : R[2]; c.lineWidth = 1.5; c.beginPath(); c.arc(X + dw / 2, cy - 6, dw / 2 - 3, .25, Math.PI - .25); c.stroke(); }
      rr(c, 2, -3, w - 4, 8, 4); dos(c, dik(c, -3, 5, S, '#c98d1a'));
    });
    return { arka, on, P };
  }
  function teker(r, dpr) { const c = tuval(r * 2 * dpr, r * 2 * dpr), g = c.getContext('2d'); g.scale(dpr, dpr); g.translate(r, r); daire(g, 0, 0, r, '#2a120d'); daire(g, 0, 0, r * .78, '#d99a1e'); daire(g, 0, 0, r * .62, '#5a2a1c'); g.strokeStyle = '#ffd257'; g.lineWidth = r * .16; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(-r * .68, 0); g.lineTo(r * .68, 0); g.stroke(); } daire(g, 0, 0, r * .24, '#fff0b8'); return c; }
  // Öğretici eli: işaret parmağı ucu (0, 0) noktasında
  function el(c, b) {
    c.save(); c.scale(b / 60, b / 60); c.rotate(-.32); c.lineJoin = c.lineCap = 'round';
    const yol = () => { c.beginPath(); c.moveTo(-6.5, 5); c.bezierCurveTo(-6.5, -2.5, 6.5, -2.5, 6.5, 5); c.lineTo(6.5, 22); c.bezierCurveTo(8, 18.5, 16, 19, 16.5, 24); c.bezierCurveTo(18.5, 21, 25.5, 22, 25.5, 27); c.bezierCurveTo(28, 25, 34, 26.5, 33.5, 32); c.lineTo(32.5, 44); c.bezierCurveTo(31.5, 54, 26, 58, 17, 58); c.lineTo(9, 58); c.bezierCurveTo(1, 58, -4, 54, -8, 47); c.lineTo(-17, 35); c.bezierCurveTo(-20, 30, -13.5, 26, -10, 30); c.lineTo(-6.5, 34); c.closePath(); };
    c.save(); c.shadowColor = '#00000080'; c.shadowBlur = 10; c.shadowOffsetY = 5; yol(); dos(c, '#fff'); c.restore();
    yol(); const g = c.createLinearGradient(-10, 0, 30, 55); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#fff1df'); g.addColorStop(1, '#f0cba6'); dos(c, g); c.strokeStyle = '#4a1d16'; c.lineWidth = 2.6; c.stroke();
    c.lineWidth = 1.8; c.strokeStyle = '#c08a66'; for (const [X, Y] of [[6.5, 23], [16.5, 25], [25.5, 28]]) { c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y + 9); c.stroke(); }
    c.save(); c.translate(11, 62); c.rotate(.05); rr(c, -17, -4, 34, 11, 4); dos(c, dik(c, -4, 7, '#f4505f', '#cf2036')); c.strokeStyle = '#4a1d16'; c.lineWidth = 2.4; c.stroke(); c.restore(); c.restore();
  }
  // ---- Karakterler: 60 birim boyunda çizilir, koyu konturlu. Yollar bir kez üretilir ----
  const KON = '#4a1d16', YOL = {};
  const sek = (c, m, f, k = 2, r = KON) => { const p = YOL[m] || (YOL[m] = new Path2D(m)); if (k) { c.strokeStyle = r; c.lineWidth = k * 2; c.stroke(p); } if (f) { c.fillStyle = f; c.fill(p); } };
  const cizgi = (c, m, r, k) => { const p = YOL[m] || (YOL[m] = new Path2D(m)); c.strokeStyle = r; c.lineWidth = k; c.stroke(p); };
  // Kol: omuzdan dirsek üstünden ele; önce kontur, sonra kumaş, ucunda el
  function kol(c, x0, y0, x1, y1, x2, y2, f, ten, k = 5.5) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.strokeStyle = KON; c.lineWidth = k + 3.6; c.stroke(); c.strokeStyle = f; c.lineWidth = k; c.stroke(); daire(c, x2, y2, k * .62 + 1.6, KON); daire(c, x2, y2, k * .62, ten); }
  function kucukSimit(c, X, Y, r) { for (const [k, f] of [[r * .95 + 3, KON], [r * .95, '#d98324'], [r * .5, '#f6bd62']]) { c.beginPath(); c.arc(X, Y, r, 0, TAU); c.strokeStyle = f; c.lineWidth = k; c.stroke(); } for (let i = 0; i < 9; i++) daire(c, X + Math.cos(i * .7) * r * (1 + (i % 3 - 1) * .2), Y + Math.sin(i * .7) * r * (1 + (i % 3 - 1) * .2), .75, '#fff3d0'); }
  // Yüz: ruh -1 kızgın … 0 sıkılmış … 1 mutlu. e: göz aralığı
  function yuz(c, X, Y, ruh, kapa, bak = 0, e = 4.6, agiz = true) {
    for (const q of [-1, 1]) {
      const gx = X + q * e + bak * 1.7;
      if (ruh > .85) { c.beginPath(); c.arc(gx, Y + 1, 2.3, Math.PI * 1.08, Math.PI * 1.92); c.strokeStyle = '#33201a'; c.lineWidth = 1.7; c.stroke(); } // gülen göz
      else { oval(c, gx, Y, 1.9, kapa ? .5 : ruh < .1 && ruh > -.45 ? 1.8 : 2.7, '#33201a'); if (!kapa) daire(c, gx + .6, Y - 1, .75, '#fff'); }
      const ic = ruh < 0 ? -ruh * 2.4 : 0, ky = Y - 5 - Math.max(0, ruh) * 1.1; c.beginPath(); c.moveTo(X + q * (e + 2.6) + bak, ky - ic * .5); c.lineTo(X + q * (e - 2.2) + bak, ky + ic); c.strokeStyle = '#4a2a1c'; c.lineWidth = 1.7; c.stroke();
      if (ruh > -.3) oval(c, X + q * (e + 2.8), Y + 4, 2.3, 1.5, '#ff6f5e66');
    }
    if (!agiz) return; const my = Y + 6.2;
    if (ruh > .7) { c.beginPath(); c.moveTo(X - 3.8 + bak, my - .8); c.quadraticCurveTo(X + bak, my + 6, X + 3.8 + bak, my - .8); c.closePath(); c.fillStyle = '#8a1f22'; c.fill(); c.strokeStyle = KON; c.lineWidth = 1.2; c.stroke(); }
    else { c.beginPath(); c.moveTo(X - 3 + bak, my - ruh); c.quadraticCurveTo(X + bak, my + ruh * 4.4, X + 3 + bak, my - ruh); c.strokeStyle = KON; c.lineWidth = 1.7; c.stroke(); }
  }
  const kirp = (z, q) => z && (z + q * 911) % (3100 + q * 270) < 140;
  // Fırıncı ustası, bel üstü. (0, 0) alt orta, b boy. d: { hal, bak }
  function usta(c, b, z = 0, d = {}) {
    const hal = d.hal || 'sakin', bak = d.bak || 0, mut = hal === 'mutlu', tel = hal === 'telas', uz = hal === 'uzgun', ne = z ? Math.sin(z / 520) : 0, tit = tel && z ? Math.sin(z / 45) * .5 : 0;
    c.save(); c.scale(b / 62, b / 62); c.lineCap = c.lineJoin = 'round'; c.translate(tit, mut && z ? -Math.abs(Math.sin(z / 190)) * 1.4 : 0);
    // gövde
    c.save(); c.scale(1 + ne * .008, 1 + ne * .018); const G = '#fffaf0', T = '#f6c69a';
    if (!mut) kol(c, 14, -15, 22, -9, tel ? 15 : 13, tel ? -13 : -4, G, T);
    kol(c, -14, -15, -22, -9, tel ? -15 : -13, tel ? -13 : -4, G, T);
    sek(c, 'M-17 1C-19 -14 -12 -21 0 -21S19 -14 17 1Z', G); sek(c, 'M9 -19.500C16 -16 17.500 -9 17 1H11Z', '#ead9bd', 0);
    sek(c, 'M-10 1V-10C-10 -13 10 -13 10 -10V1Z', '#d3263a', .8); cizgi(c, 'M-9.500 -11L-7 -19M9.500 -11L7 -19', '#d3263a', 2.4); sek(c, 'M5 -11.800C10 -11 10 -10 10 1H6Z', '#a81a2c', 0); cizgi(c, 'M-5 -3H5', '#ffd257', 1.6);
    if (tel) for (const q of [-1, 1]) { daire(c, q * 15, -13, 5, KON); daire(c, q * 15, -13, 3.6, T); }
    sek(c, 'M-7 -20C-3 -17 3 -17 7 -20L5 -16C2 -14.500 -2 -14.500 -5 -16Z', '#1b8f93', 1.2); c.restore();
    if (mut) { const q = z ? Math.sin(z / 120) * 3 : 0; kol(c, 14, -15, 25, -15, 22 + q, -31, G, T); }
    // baş
    c.save(); c.translate(bak * 1.4, ne * .5 + (uz ? 1.6 : 0)); c.rotate(bak * .05 + (uz ? .05 : 0) + (mut && z ? Math.sin(z / 190) * .05 : 0));
    for (const q of [-1, 1]) { daire(c, q * 11, -31, 4.4, KON); daire(c, q * 11, -31, 2.6, '#eeb283'); }
    sek(c, 'M-11 -33C-11 -44 11 -44 11 -33C11 -24 6 -20.500 0 -20.500S-11 -24 -11 -33Z', T); sek(c, 'M6 -40C11 -38 11 -26 4 -21C10 -22 11 -28 11 -33C11 -37 9 -39 6 -40Z', '#e0a070', 0);
    sek(c, 'M-11 -35L-11 -39H-8.500V-34ZM11 -35L11 -39H8.500V-34Z', '#6b3a22', 0);
    yuz(c, 0, -33, mut ? .8 : uz ? -.05 : tel ? .3 : .4, kirp(z, 1), bak, 4.4, false);
    if (uz || tel) { c.strokeStyle = '#4a2a1c'; c.lineWidth = 1.7; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(q * 7.4 + bak, -36.6); c.lineTo(q * 2.6 + bak, -39); c.stroke(); } }
    if (mut) { c.beginPath(); c.ellipse(bak, -25, 3.6, 3, 0, 0, Math.PI); c.fillStyle = '#8a1f22'; c.fill(); } else if (tel) oval(c, bak, -23.6, 2, 1.8, '#8a1f22'); else if (uz) cizgi(c, 'M-2.600 -21.800Q0 -24 2.600 -21.800', KON, 1.5);
    c.save(); c.translate(bak * 1.6, 0); sek(c, 'M0 -27C-3 -30.500 -9 -28.500 -11 -24.500C-7 -24 -2.500 -23.500 0 -26C2.500 -23.500 7 -24 11 -24.500C9 -28.500 3 -30.500 0 -27Z', '#5a2f1c', .7); oval(c, 0, -29.6, 2.9, 2.3, '#e8935f'); oval(c, -.8, -30.300, .9, .6, '#ffffff90'); c.restore();
    // kep
    c.save(); c.translate(0, -41); c.rotate(z ? Math.sin(z / 520 - .6) * .03 : 0); c.translate(0, 41);
    if (d.sapka === 'kasket') { sek(c, 'M-12.500 -37.500C-14 -49 10 -50.500 12.500 -40C18 -39.500 17.500 -35.500 13 -36C5 -39.500 -6 -39.500 -12.500 -36.500Z', '#3f6f9c'); sek(c, 'M-12.500 -39.500C-6 -43 6 -43 12.500 -40C18 -39.500 17.500 -35.500 13 -36C5 -39.500 -6 -39.500 -12.500 -36.500Z', '#2a4f75', 0); daire(c, 0, -47.500, 1.5, '#2a4f75'); cizgi(c, 'M-6 -46Q-8 -42 -8 -40M6 -46.500Q8 -43 8.500 -40.500', '#2a4f7580', 1.2); }
    else if (d.sapka === 'bandana') { sek(c, 'M10.500 -40L18 -44.500L16.500 -38.500ZM10.500 -39.500L16.500 -33.500L11.500 -35.500Z', '#b81c30', 1.3); sek(c, 'M-11.800 -36.500C-13 -48.500 13 -48.500 11.800 -36.500C5 -40.500 -5 -40.500 -11.800 -36.500Z', '#d3263a'); for (const [X, Y] of [[-7, -42], [-2, -44.500], [3.500, -42.500], [8, -41], [-4, -40.500]]) daire(c, X, Y, .95, '#fff3d9'); }
    else if (d.sapka === 'tac') { sek(c, 'M-10.500 -39.500L-13 -52L-5.500 -46L0 -56L5.500 -46L13 -52L10.500 -39.500Q0 -42 -10.500 -39.500Z', '#ffc83d'); sek(c, 'M4 -42L5.500 -46L13 -52L10.500 -39.500Z', '#e09a1c', 0); cizgi(c, 'M-10 -42.500Q0 -45 10 -42.500', '#fff3b0', 1.5); for (const [X, Y, f] of [[-13, -52, '#4fc7c2'], [0, -56, '#e2384a'], [13, -52, '#4fc7c2']]) { daire(c, X, Y, 2.3, KON); daire(c, X, Y, 1.4, f); } daire(c, 0, -43.500, 1.7, '#e2384a'); }
    else { sek(c, 'M-10 -43C-19 -46 -16 -57.500 -7.500 -55.500C-4 -61.500 5 -61.500 7.500 -55.500C16 -57.500 19 -46 10 -43Z', '#fffdf8'); sek(c, 'M4 -45C5 -50 7 -53 9 -54.500C15 -55 16.500 -46.500 9 -44Z', '#e6d8c2', 0); cizgi(c, 'M-4 -46Q-5 -50 -6.500 -52M1 -46.500Q1 -51 1.500 -53', '#d9c8ae', 1.3); sek(c, 'M-10.500 -44H10.500V-38.500Q0 -41 -10.500 -38.500Z', '#fffaf0', 1.4); }
    c.restore();
    if (tel) { const q = z ? (z / 900) % 1 : .3; c.globalAlpha = 1 - q * .7; c.save(); c.translate(13.500, -40 + q * 12); sek(c, 'M0 -4C3 0 3 3 0 3S-3 0 0 -4Z', '#6cc4f0', .9); c.restore(); c.globalAlpha = 1; }
    c.restore(); c.restore();
  }
  // Müşteriler: 0 teyze, 1 öğrenci, 2 dede, 3 genç kadın, 4 kurye, 5 martı. [ten, üst, üst gölge, pantolon, ayakkabı]
  const KISI = [['#f3bf93', '#8e5bb8', '#6f4197', '#4f7a5a', '#4a2a22'], ['#f7cda4', '#2f6fc4', '#2255a0', '#5b6472', '#c8322f'], ['#efb98d', '#8a6a45', '#6a4e30', '#5a5148', '#33241c'], ['#f8cfa8', '#ffc23c', '#e09a1c', '#2f6f8f', '#f4f0e6'], ['#d99c6c', '#f0702a', '#c94f12', '#33404f', '#22262c']];
  function musteri(c, b, z = 0, tip = 0, d = {}) {
    const sab = d.sabir ?? 1, mut = !!d.mutlu, yu = d.yuru || 0, ruh = mut ? 1 : Math.max(-1, sab * 1.45 - .85), faz = z / 105, zip = z ? (yu ? -Math.abs(Math.sin(faz)) * 2.4 * yu : mut ? -Math.abs(Math.sin(z / 170)) * 3.200 : 0) : 0, ne = z ? Math.sin(z / 560 + tip) : 0, kiz = !mut && sab < .3, kapa = kirp(z, tip + 2);
    c.save(); c.scale(b / 64, b / 64); c.lineCap = c.lineJoin = 'round'; oval(c, 0, -.5, 15 + zip, 2.2, '#2a0f0045'); if (tip === 5) { marti(c, z, { ruh, mut, yu, faz, zip, ne, kiz, kapa, sab }); c.restore(); return; }
    const [T, U, V, A, Y] = KISI[tip], ad = z ? Math.sin(faz) * yu : 0; if (tip === 1) c.scale(.93, .9);
    // bacaklar; sabırsızken ayak vurur
    const vur = !yu && !mut && sab < .45 && z ? Math.max(0, Math.sin(z / 110)) * 2 : 0;
    for (const q of [-1, 1]) { const k = q * ad * 4, l = Math.max(0, q * (z ? Math.cos(faz) : 0)) * yu * 2.500, X = q * 4.8 + k; c.beginPath(); c.moveTo(q * 4.2, -11 + zip); c.lineTo(X, -3 - l); c.strokeStyle = KON; c.lineWidth = 8.6; c.stroke(); c.strokeStyle = A; c.lineWidth = 5.200; c.stroke(); c.save(); c.translate(X + 1, -2.200 - l); if (q > 0) c.rotate(-vur * .14); oval(c, 0, 0, 5.4, 3.300, KON); oval(c, 0, -.4, 3.8, 1.9, Y); c.restore(); }
    c.translate(0, zip); c.rotate(ad * .04);
    // arkada kalanlar
    if (tip === 3) sek(c, 'M-12 -45C-20 -34 -17 -22 -13 -18C-8 -15 8 -15 13 -18C17 -22 20 -34 12 -45Z', '#7a3a1c'); if (tip === 1) sek(c, 'M-15 -25C-18 -24 -18 -12 -14 -11H14C18 -12 18 -24 15 -25Z', '#e2384a'); if (tip === 4) { sek(c, 'M-17 -35H-4V-10H-17Z', '#1d8560'); cizgi(c, 'M-17 -28H-8', '#7fe3bb', 2); }
    c.save(); c.scale(1 - ne * .006, 1 + ne * .014);
    const beli = !mut && sab < .5; // eli belinde
    beli ? kol(c, -10, -23, -20, -18, -11, -13, U, T) : kol(c, -10, -23, -15, -18, -14 - ad * 3, -12, U, T);
    if (tip === 0) sek(c, 'M-9 -27C-14 -20 -15 -10 -14 -6H14C15 -10 14 -20 9 -27Z', U); else sek(c, 'M-9 -27C-13 -22 -12.500 -14 -11.500 -9H11.500C12.500 -14 13 -22 9 -27Z', U);
    sek(c, tip === 0 ? 'M6 -26C12 -20 14.500 -12 14 -6H8Z' : 'M6 -26C12.500 -22 12 -14 11.500 -9H7Z', V, 0);
    if (tip === 0) { for (const [X, W] of [[-8, -12], [-3, -17], [2, -10], [7, -15], [-10, -8], [3, -20]]) { daire(c, X, W, 1.5, '#ffd7ec'); daire(c, X, W, .6, '#ffc83d'); } cizgi(c, 'M-13 -8H13', '#ffd75e', 1.6); }
    if (tip === 1) { sek(c, 'M-5 -27L0 -22L5 -27Z', '#fff', 1); cizgi(c, 'M-7.500 -26V-12M7.500 -26V-12', '#a81a2c', 2.6); sek(c, 'M-1.500 -22H1.500L2 -14L0 -12L-2 -14Z', '#d3263a', .6); }
    if (tip === 2) { sek(c, 'M-4 -27.500L0 -17L4 -27.500Z', '#fffaf0', 1); for (const W of [-15, -12]) daire(c, 0, W, .9, '#ffd257'); }
    if (tip === 3) { cizgi(c, 'M0 -21V-9', '#b87a16', 1.4); for (const W of [-19, -14.500]) daire(c, 2.600, W, 1, KON); sek(c, 'M-8 -28C-4 -23 4 -23 8 -28L7 -23C3 -20 -3 -20 -7 -23Z', '#1b8f93', 1.2); }
    if (tip === 4) { cizgi(c, 'M-11 -17.500H11', '#ffe9a0', 3); cizgi(c, 'M0 -26V-9', '#a8420c', 1.3); }
    c.restore();
    // ön kol: mutluysa simidi havaya kaldırır
    if (!mut) { if (tip === 2) { cizgi(c, 'M17 -1V-16C17 -20 11 -20 11 -16', KON, 4.400); cizgi(c, 'M17 -1V-16C17 -20 11 -20 11 -16', '#b8763a', 2); kol(c, 10, -23, 17, -21, 15.500, -17, U, T); }
    else if (tip === 0) { kol(c, 10, -23, 17, -19, 15.500, -14, U, T); sek(c, 'M10.500 -11H20.500L19.500 -3H11.500Z', '#e8b25c', 1.6); cizgi(c, 'M12.500 -11Q15.500 -17 18.500 -11', KON, 1.4); cizgi(c, 'M12.500 -8H18.800M12.500 -5.500H18.500', '#b87a2c', 1.1); }
    else if (beli) kol(c, 10, -23, 20, -18, 11, -13, U, T); else kol(c, 10, -23, 15, -18, 14 - ad * 3, -12, U, T); }
    // baş
    c.save(); c.translate(0, -26); c.rotate((mut && z ? Math.sin(z / 170) * .07 : 0) + (ruh > -.4 && ruh < .1 ? .06 : 0) + (kiz && z ? Math.sin(z / 50) * .015 : 0)); c.translate(0, 26 + ne * .4);
    if (tip !== 0 && tip !== 3) for (const q of [-1, 1]) { daire(c, q * 12, -37, 4.200, KON); daire(c, q * 12, -37, 2.400, T); }
    sek(c, 'M-12 -39C-12 -52 12 -52 12 -39C12 -29 7 -25.500 0 -25.500S-12 -29 -12 -39Z', T); sek(c, 'M7 -47C12 -44 12 -31 4 -26C11 -27 12 -33 12 -39C12 -43 10 -46 7 -47Z', '#8a3a1030', 0); if (kiz) { c.globalAlpha = Math.min(.42, (.3 - sab) * 1.6); sek(c, 'M-12 -39C-12 -52 12 -52 12 -39C12 -29 7 -25.500 0 -25.500S-12 -29 -12 -39Z', '#ff3d20', 0); c.globalAlpha = 1; }
    yuz(c, 0, -37, ruh, kapa, mut ? 0 : .5, 4.700, tip !== 2); 
    if (tip === 0) { sek(c, 'M0 -53C-14 -53 -17 -40 -13 -30C-11 -25.500 -6 -23 0 -22.500C6 -23 11 -25.500 13 -30C17 -40 14 -53 0 -53ZM0 -46.500C8 -46.500 10.500 -42 10 -36C9.500 -29.500 5 -26.500 0 -26.500S-9.500 -29.500 -10 -36C-10.500 -42 -8 -46.500 0 -46.500Z', null); c.fillStyle = '#e2384a'; c.fill(YOL['M0 -53C-14 -53 -17 -40 -13 -30C-11 -25.500 -6 -23 0 -22.500C6 -23 11 -25.500 13 -30C17 -40 14 -53 0 -53ZM0 -46.500C8 -46.500 10.500 -42 10 -36C9.500 -29.500 5 -26.500 0 -26.500S-9.500 -29.500 -10 -36C-10.500 -42 -8 -46.500 0 -46.500Z'], 'evenodd'); for (const [X, W] of [[-6, -49.500], [0, -50.500], [6, -49.500], [-12, -42], [12, -42], [-12, -34], [12, -34]]) { daire(c, X, W, 1.5, '#fff3d9'); daire(c, X, W, .6, '#ffc83d'); } }
    if (tip === 1) { sek(c, 'M-12 -40C-14 -53 -4 -55 1 -53C10 -55 14 -48 12 -40C10 -42 9 -45 8 -46.500C3 -43.500 -5 -44 -8 -46C-9 -44 -10.500 -42 -12 -40Z', '#3b2218', 1.6); cizgi(c, 'M-1 -54Q1 -58 4 -56', KON, 2.6); }
    if (tip === 2) { sek(c, 'M-13 -44C-14 -54 11 -55 13 -45C18 -44 17 -41 13 -41.500C5 -44 -6 -44 -13 -41Z', '#6b7480'); sek(c, 'M-13 -44C-6 -47 6 -47 13 -45C18 -44 17 -41 13 -41.500C5 -44 -6 -44 -13 -41Z', '#525a66', 0); cizgi(c, 'M-12 -38V-34M12 -38V-34', '#f2ede4', 2.6); sek(c, 'M0 -32C-3 -34 -8 -32.500 -9 -28.500C-5 -28 -2 -29 0 -30.500C2 -29 5 -28 9 -28.500C8 -32.500 3 -34 0 -32Z', '#f7f3ea', .8); c.strokeStyle = KON; c.lineWidth = 1.2; for (const q of [-1, 1]) { c.beginPath(); c.arc(q * 4.700 + .8, -37, 3.900, 0, TAU); c.stroke(); } if (mut) { c.beginPath(); c.ellipse(0, -28.500, 3, 2.400, 0, 0, Math.PI); c.fillStyle = '#8a1f22'; c.fill(); } else if (ruh < -.2) cizgi(c, 'M-2.500 -26.600Q0 -28.600 2.500 -26.600', KON, 1.4); }
    if (tip === 3) { sek(c, 'M-13 -33C-16 -50 -7 -55 1 -54C11 -54 16 -46 13 -33C11 -36 11 -41 8 -46C3 -42 -6 -42 -9 -45C-10 -41 -11 -36 -13 -33Z', '#8a4522', 1.6); cizgi(c, 'M-8 -50Q-2 -53 4 -51.500', '#c47a44', 1.8); for (const q of [-1, 1]) daire(c, q * 12.500, -31, 1.5, '#ffd257'); }
    if (tip === 4) { sek(c, 'M-14 -40C-15 -55 15 -55 14 -40C10 -43.500 -10 -43.500 -14 -40Z', '#d3263a'); sek(c, 'M8 -51.500C14 -49 14.500 -45 14 -40L8 -42.500Z', '#a81a2c', 0); cizgi(c, 'M-2 -51V-43.500', '#fff3d9', 3.200); cizgi(c, 'M-12.500 -38.500Q-12 -28 -4 -25.500M12.500 -38.500Q12 -28 4 -25.500', KON, 1.5); }
    c.restore();
    if (mut) { kol(c, 10, -22, 20, -20, 17.500, -29, U, T); kucukSimit(c, 17.500, -34, 4.600); } if (kiz) ofke(c, z, 13, -52); c.restore();
  }
  // Kızgınlık işareti: atan damar
  function ofke(c, z, X, Y) { const k = z ? 1 + Math.sin(z / 90) * .16 : 1; c.save(); c.translate(X, Y); c.scale(k, k); for (const [r, w] of [['#fff3d9', 4.200], ['#e2241a', 2.200]]) cizgi(c, 'M-4 -1.500Q-1.500 -1.500 -1.500 -4M1.500 -4Q1.500 -1.500 4 -1.500M4 1.500Q1.500 1.500 1.500 4M-1.500 4Q-1.500 1.500 -4 1.500', r, w); c.restore(); }
  function marti(c, z, { ruh, mut, yu, faz, zip, ne, kiz, kapa, sab }) {
    const ad = z ? Math.sin(faz) * yu : 0; for (const q of [-1, 1]) { const X = q * 4 + q * ad * 3; cizgi2(c, q * 4, -12 + zip, X, -2, KON, 4.4); cizgi2(c, q * 4, -12 + zip, X, -2, '#f59a23', 2); oval(c, X + 1.5, -1.5, 4.6, 2.500, KON); oval(c, X + 1.5, -1.700, 3.200, 1.200, '#f59a23'); }
    c.translate(0, zip); c.rotate(ad * .07); c.save(); c.scale(1 - ne * .008, 1 + ne * .016);
    sek(c, 'M-9 -14L-21 -9L-18 -14L-22 -16L-10 -21Z', '#3d4754', 1.6); sek(c, 'M-8 -34C-15 -26 -15 -11 -4 -9.500H4C14 -10 15 -22 9 -34Z', '#fffdf8'); sek(c, 'M5 -30C12 -22 11 -12 3 -9.500C13 -10 14.500 -22 9 -34Z', '#d9dfe6', 0);
    const ka = mut && z ? -1.1 + Math.sin(z / 85) * .5 : kiz && z ? -.25 + Math.sin(z / 60) * .12 : 0; c.save(); c.translate(-8, -27); c.rotate(-ka); sek(c, 'M0 0C-7 2 -9 9 -8 14C-3 13 2 9 3 3Z', '#aab6c4', 1.7); sek(c, 'M-8 14C-8.500 11 -8 9 -7 7.500L-2.500 11.500C-4 13 -6 13.600 -8 14Z', '#3d4754', 0); c.restore();
    c.save(); c.translate(9, -27); c.rotate(ka); sek(c, 'M0 0C6 2 7 9 6 14C1 13 -3 9 -3 3Z', '#aab6c4', 1.7); sek(c, 'M6 14C6.500 11 6 9 5 7.500L1 11.500C2.500 13 4.500 13.600 6 14Z', '#3d4754', 0); c.restore(); c.restore();
    c.save(); c.translate(0, -30); c.rotate(mut && z ? Math.sin(z / 170) * .08 : ruh < .1 && ruh > -.4 ? .1 : 0); c.translate(0, 30);
    sek(c, 'M-11 -42C-11 -56 11 -56 11 -42C11 -34 8 -30 0 -30S-11 -34 -11 -42Z', '#fffdf8'); if (kiz) { c.globalAlpha = Math.min(.35, (.3 - sab) * 1.4); sek(c, 'M-11 -42C-11 -56 11 -56 11 -42C11 -34 8 -30 0 -30S-11 -34 -11 -42Z', '#ff3d20', 0); c.globalAlpha = 1; }
    yuz(c, -1.500, -44, ruh, kapa, .4, 4.600, false);
    const ac = mut || kiz ? 2.400 : 0; if (ac) sek(c, 'M0 -38C6 -38 12 -36 14 -33C9 -32 3 -32 0 -34Z', '#d97a10', 1.5); sek(c, 'M-1 -41C6 -43 15 -41 18 -36C18.500 -33 16 -33 15.500 -35C10 -37 4 -36 -1 -36Z', '#ffb22e', 1.6); oval(c, 14.500, -36.500, 1.4, 1.700, '#d3263a');
    c.restore();
    if (mut) kucukSimit(c, 15, -29, 4.600); if (kiz) ofke(c, z, -12, -54);
  }
  const cizgi2 = (c, a, b, d, e, r, k) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.strokeStyle = r; c.lineWidth = k; c.stroke(); };

  // Ateş dilleri: birim kutuda çizilir, renk geçişi tuval başına bir kez üretilir. (X, Y) alt orta, guc 0..1
  const ALEV = new WeakMap(), KAT = [[1, 1, 0, ['#ff5a12', '#e8330ce0', '#b8140400']], [.8, .74, 2.1, ['#ffb52e', '#ff8a1c', '#ff5a1200']], [.56, .46, 4.4, ['#fffbe0', '#ffe27a', '#ffb52e00']]];
  function alev(c, X, Y, w, h, z = 0, guc = 1) {
    if (guc <= 0) return; let g = ALEV.get(c); if (!g) ALEV.set(c, g = KAT.map(q => dik(c, 0, -1, ...q[3])));
    const n = Math.max(3, Math.min(9, Math.round(w / h * 2.2))), t = z / 1000, boy = .35 + .65 * guc; c.save(); c.translate(X, Y); c.scale(w, h * boy); c.globalAlpha *= Math.min(1, .65 + guc);
    KAT.forEach(([en, yuk, f], k) => {
      const d = en / n; c.fillStyle = g[k]; c.beginPath(); c.moveTo(-en / 2, 0);
      for (let i = 0; i < n; i++) { const a = -en / 2 + i * d, orta = 1 - Math.abs((i + .5) / n - .5) * .9, s = Math.sin(t * 7.3 + i * 2.4 + f) * .5 + Math.sin(t * 11.900 + i * 4.100 + f) * .3, u = yuk * orta * (.78 + s * .28), e = d * (.5 + Math.sin(t * 5.200 + i * 1.900 + f) * .42), v = yuk * .16;
        c.bezierCurveTo(a - d * .12, -u * .5, a + e - d * .1, -u * .62, a + e, -u); c.bezierCurveTo(a + e + d * .16, -u * .6, a + d * 1.1, -u * .45, a + d, i < n - 1 ? -v : 0); }
      c.closePath(); c.fill();
    });
    // kopan alev parçaları
    c.fillStyle = '#ffb13c'; for (let i = 0; i < 3; i++) { const q = (t * (.9 + i * .23) + i * .37) % 1, r = .035 * (1 - q) * guc; c.beginPath(); c.ellipse((Math.sin(i * 5.1 + t * 2) * .3), -.55 - q * .5, r * Math.min(1, h / w), r * 1.9, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  // ---- Dükkân ürün resimleri: a kenarlı karede çizilir ----
  const PAKET = { cirak: ['#4fd0c8', '#17868d', '#0a4f55'], kalfa: ['#f4505f', '#d3263a', '#8a0f20'], bayram: ['#ffe08a', '#eaa51e', '#9a5f08'] };
  BOYA.altinA = BOYA.altin; // dükkânda 'altin' altın hamurun adıdır
  function para(c, r) { daire(c, 0, r * .12, r, '#b8720a'); daire(c, 0, 0, r, '#ffc83d'); c.beginPath(); c.arc(0, 0, r * .5, 0, TAU); c.strokeStyle = '#e08a12'; c.lineWidth = r * .32; c.stroke(); c.beginPath(); c.arc(0, 0, r * .8, 3.4, 4.5); c.strokeStyle = '#fff6c8'; c.lineWidth = r * .14; c.lineCap = 'round'; c.stroke(); }
  function esya(c, id, a) {
    c.save(); c.lineCap = c.lineJoin = 'round'; const u = a / 100;
    if (id === 'altin') c.drawImage(altinKare(a * .8), a * .1, a * .1, a * .8, a * .8);
    else if (Object.prototype.hasOwnProperty.call(BOYA, id)) { const w = a * .84, h = a * .62, { arka, on, P } = araba(w, h, 2, id), X = a * .08, Y = a * .16; for (const q of [.2, .8]) c.drawImage(teker(h * .13, 2), X + w * q - h * .13, Y + h - h * .26, h * .26, h * .26); c.drawImage(arka, X - P, Y - 4, w + 2 * P, h + P); for (let i = 0; i < 4; i++) { c.save(); c.translate(X + 16 + i * w * .15, Y + h * .3); urun(c, 1, h * .34, 1); c.restore(); } c.drawImage(on, X - P, Y - 4, w + 2 * P, h + P); }
    else if (id === 'susam' || id === 'corek' || id === 'seker') { c.translate(a * .04, a * .04); urun(c, 1, a * .92, 1, id); }
    else if (id === 'kep' || id === 'kasket' || id === 'bandana' || id === 'tac') { c.translate(a / 2, a * 1.5); usta(c, a * 1.45, 0, { sapka: id }); }
    else if (id === 'usta') { c.translate(a * .46, a * .98); usta(c, a * .95, 0, { hal: 'mutlu' }); }
    else if (id in PAKET) { // kurdeleli kutu
      const R = PAKET[id]; c.scale(u, u); oval(c, 50, 88, 34, 6, '#2a0f0040'); rr(c, 18, 44, 64, 42, 7); dos(c, KON); rr(c, 20, 46, 60, 38, 5); dos(c, dik(c, 46, 84, R[0], R[1])); rr(c, 13, 30, 74, 19, 7); dos(c, KON); rr(c, 15, 32, 70, 15, 5); dos(c, dik(c, 32, 47, R[0], R[1], R[2]));
      c.fillStyle = '#fff3d9'; c.fillRect(44, 32, 12, 52); c.fillStyle = '#00000018'; c.fillRect(20, 47, 60, 5);
      for (const q of [-1, 1]) { c.save(); c.translate(50, 31); c.scale(q, 1); sek(c, 'M0 0C6 -16 24 -18 24 -7C24 0 10 2 0 0Z', '#fff3d9', 1.4); sek(c, 'M4 -2C8 -10 17 -12 19 -8C16 -4 9 -1 4 -2Z', '#e9cf9c', 0); c.restore(); } daire(c, 50, 31, 6.5, KON); daire(c, 50, 31, 4.6, '#fff3d9');
      for (const [X, Y, r] of [[14, 20, 6], [88, 62, 5], [84, 16, 4]]) yildizcik(c, X, Y, r, '#ffe27a');
    } else if (id === 'supurge') { // süpürge
      c.scale(u, u); c.translate(50, 50); c.rotate(.62); cizgi2(c, 0, -44, 0, 6, KON, 9); cizgi2(c, 0, -44, 0, 6, '#b8763a', 5); cizgi2(c, -1.2, -42, -1.2, 4, '#e0a060', 1.4);
      sek(c, 'M-9 4H9L20 40Q0 46 -20 40Z', '#f2c14e'); sek(c, 'M4 6H9L20 40Q13 43 8 43Z', '#d99a1e', 0); for (const X of [-12, -6, 0, 6, 12]) cizgi2(c, X * .5, 12, X, 40, '#b87a1680', 1.3); sek(c, 'M-10 3H10L11.500 11H-11.500Z', '#d3263a', 1.6); cizgi2(c, -9, 7, 9, 7, '#fff3d9', 1.4);
      c.rotate(-.62); for (const [X, Y, r] of [[-30, 30, 7], [-18, 38, 5], [-36, 18, 4]]) { daire(c, X, Y, r, '#fffaf0c0'); } yildizcik(c, 30, -28, 8, '#fff6b0');
    } else if (id === 'eldiven') { // fırın eldiveni
      c.scale(u, u); c.translate(50, 52); c.rotate(-.18); sek(c, 'M-17 30V-6C-17 -34 19 -34 19 -6V-2C22 -10 34 -9 33 2C32 12 24 16 19 22V30Z', '#3a9fe0'); sek(c, 'M9 -26C17 -22 19 -14 19 -6V-2C22 -10 34 -9 33 2C32 12 24 16 19 22V30H10Z', '#1c6eab', 0);
      for (const [x0, y0, x1, y1] of [[-14, -8, 4, -26], [-16, 8, 14, -22], [-16, 24, 17, -9], [-4, 30, 18, 8]]) cizgi2(c, x0, y0, x1, y1, '#ffffff50', 1.4); sek(c, 'M-20 24H22V38H-20Z', '#fff3d9', 1.8); cizgi2(c, -17, 31, 19, 31, '#e2384a', 2.4);
      c.rotate(.18); for (const [X, Y, r] of [[-34, -26, 7], [34, -34, 5]]) yildizcik(c, X, Y, r, '#bfe9ff');
    } else if (id === 'geri') { // ek geri alma
      c.scale(u, u); daire(c, 50, 54, 37, '#063a3f60'); daire(c, 50, 50, 37, KON); c.fillStyle = dik(c, 14, 86, '#3fc4c0', '#0d6a71'); c.beginPath(); c.arc(50, 50, 34.5, 0, TAU); c.fill(); oval(c, 40, 30, 20, 9, '#ffffff38', -.5);
      c.translate(50 - 12 * 2.3, 50 - 12.5 * 2.3); c.scale(2.3, 2.3); cizgi(c, 'M8 4L3 9l5 5M4 9h10a6 6 0 010 12h-3', '#063a3f', 4.6); cizgi(c, 'M8 4L3 9l5 5M4 9h10a6 6 0 010 12h-3', '#fff', 2.9);
    }
    c.restore();
  }
  root.Cizim = { cini: k => cini(k, TEMA[0].c) /* tanıtım sayfasının duvarı: scripts/web_ekran.mjs */, esya, para, sec: o => Object.assign(SEC, o), BOYA, el, pisen, golge, alev, musteri, usta, tuval, rr, dos, daire, oval, dik, isik, urun, kare, altinKare, yildizcik, leke, sahne, araba, teker };
})(window);
