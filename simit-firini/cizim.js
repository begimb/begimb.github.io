// Simit Fırını çizimleri: bütün görseller burada kodla çizilir (dosya yok, internet yok). Oyun durumu bilmez.
(function (root) {
  const TAU = Math.PI * 2;
  const tuval = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const rr = (c, X, Y, w, h, r) => { c.beginPath(); c.roundRect(X, Y, w, h, r); };
  const dos = (c, r) => { c.fillStyle = r; c.fill(); };
  const daire = (c, X, Y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); };
  const oval = (c, X, Y, w, h, f, q = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(X, Y, w, h, q, 0, TAU); c.fill(); };
  const hex = r => [1, 3, 5].map(i => parseInt(r.slice(i, i + 2), 16));
  const kar = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k))})`; };
  const dik = (c, y0, y1, ...r) => { const g = c.createLinearGradient(0, y0, 0, y1); r.forEach((q, i) => g.addColorStop(i / (r.length - 1), q)); return g; };
  const isik = (c, X, Y, r, ...f) => { const g = c.createRadialGradient(X, Y, 0, X, Y, r); f.forEach((q, i) => g.addColorStop(i / (f.length - 1), q)); return g; };
  const tohumlu = t => () => { t = (t + 0x6D2B79F5) | 0; let x = Math.imul(t ^ t >>> 15, 1 | t); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };

  // [açık, orta, koyu] kâğıt renkleri
  const KAGIT = [0, ['#ffa27c', '#fb6f43', '#c9431c'], ['#c9a5f7', '#9b69dd', '#6c3fae'], ['#7fe3bb', '#37b98a', '#1d8560'], ['#86cdf8', '#3a9fe0', '#1c6eab'], ['#ffaccd', '#ee6b9f', '#b93d72']];
  // Kabuk renkleri: [gölge, kenar, orta, ışık]
  const KABUK = [['#c99a62', '#e6c08a', '#fbe6bf', '#fffaf0'], ['#7a3a0c', '#b4621a', '#e8a042', '#ffdc92'], ['#0d0808', '#241a18', '#4a3b37', '#7d6a64']];

  // Hacimli hamur: aynı yol, kenardan ışığa doğru incelen katmanlarla çizilir
  function hacim(c, yol, w, K, a, dolu) {
    c.lineCap = c.lineJoin = 'round';
    c.save(); c.shadowColor = '#2a0f0090'; c.shadowBlur = a * .06; c.shadowOffsetY = a * .045; c.beginPath(); yol(); c.strokeStyle = K[0]; c.lineWidth = w; c.stroke(); if (dolu) dos(c, K[0]); c.restore();
    const n = 12; for (let i = 0; i < n; i++) {
      const q = i / (n - 1), r = q < .4 ? kar(K[1], K[2], q / .4) : kar(K[2], K[3], (q - .4) / .6 * .85);
      c.save(); c.translate(-a * .022 * q, -a * .04 * q); if (dolu) c.scale(1 - q * .42, 1 - q * .42); c.beginPath(); yol(); c.strokeStyle = r; c.lineWidth = w * (dolu ? .93 : .94 - q * .78); c.stroke(); if (dolu) dos(c, r); c.restore();
    }
  }
  const susam = (c, X, Y, b, q, p) => { c.save(); c.translate(X, Y); c.rotate(q); oval(c, b * .15, b * .3, b * 1.05, b * .62, p ? '#6b300a90' : '#a8763c80'); oval(c, 0, 0, b, b * .56, p ? '#ffe9b8' : '#e9bd78'); oval(c, -b * .25, -b * .15, b * .4, b * .18, '#fffdf0'); c.restore(); };
  // Beş ürün: 1 simit, 2 poğaça, 3 çatal, 4 ay çöreği, 5 yıldız kurabiye. p: 0 çiğ, 1 pişmiş, 2 kömür
  function urun(c, t, a, p) {
    const K = KABUK[p], rnd = tohumlu(t * 977 + p); c.save(); c.translate(a / 2, a / 2); c.lineCap = c.lineJoin = 'round';
    if (t === 1) { // simit: iki örgülü halka
      const R = a * .245, w = a * .2; hacim(c, () => c.arc(0, 0, R, 0, TAU), w, K, a);
      c.globalAlpha = p === 2 ? .5 : .55; for (let i = 0; i < 9; i++) { const q = i * TAU / 9; c.beginPath(); c.moveTo(Math.cos(q) * (R - w * .44), Math.sin(q) * (R - w * .44)); c.quadraticCurveTo(Math.cos(q + .34) * R, Math.sin(q + .34) * R, Math.cos(q + .42) * (R + w * .43), Math.sin(q + .42) * (R + w * .43)); c.strokeStyle = K[1]; c.lineWidth = a * .018; c.stroke(); } c.globalAlpha = 1;
      if (p < 2) for (let i = 0; i < 30; i++) { const q = i * 2.399, r = R + (rnd() - .5) * w * .72; susam(c, Math.cos(q) * r, Math.sin(q) * r - a * .012, a * .023, rnd() * 3, p); }
    } else if (t === 2) { // poğaça: yumurta parlağı, çörek otu
      hacim(c, () => c.arc(0, 0, a * .2, 0, TAU), a * .24, K, a, true);
      oval(c, -a * .1, -a * .15, a * .11, a * .055, p === 2 ? '#ffffff20' : '#ffffffa0', -.6);
      if (p < 2) for (let i = 0; i < 15; i++) { const q = i * 2.399, r = Math.sqrt(i / 15) * a * .2; oval(c, Math.cos(q) * r + a * .01, Math.sin(q) * r * .9 - a * .01, a * .017, a * .01, p ? '#2b1405' : '#4d3a2a', q * 2); }
    } else if (t === 3) { // çatal: çapraz örgü
      const kol = [[-1, -1, 1, 1], [1, -1, -1, 1]], u = a * .215; kol.forEach(([X, Y, Z, V]) => hacim(c, () => { c.moveTo(X * u, Y * u); c.lineTo(Z * u, V * u); }, a * .185, K, a));
      c.globalAlpha = .5; c.strokeStyle = K[1]; c.lineWidth = a * .018; for (const k of [-.72, -.42, .42, .72]) for (const s of [1, -1]) { c.save(); c.translate(k * u * 1.05 * s, k * u * 1.05); c.rotate(s * Math.PI / 4); c.beginPath(); c.moveTo(-a * .02, -a * .075); c.quadraticCurveTo(a * .03, 0, -a * .02, a * .075); c.stroke(); c.restore(); } c.globalAlpha = 1;
      if (p < 2) for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, k = (rnd() - .5) * 2.2, e = (rnd() - .5) * a * .1; susam(c, k * u * s + e * .7, k * u - s * e * .7, a * .021, rnd() * 3, p); }
    } else if (t === 4) { // ay çöreği: boğumlu
      const R = a * .2, n = 7; for (const k of [0, 6, 1, 5, 2, 4, 3]) { const q = Math.PI * (1.04 + k * .92 / (n - 1)), X = Math.cos(q) * a * .235, Y = Math.sin(q) * a * .25 + a * .115, b = a * (.075 + .068 * Math.sin((k + .55) / (n + .1) * Math.PI)); c.save(); c.translate(X, Y); c.rotate(q + Math.PI / 2); c.scale(.82, 1.15); hacim(c, () => c.arc(0, 0, b * .5, 0, TAU), b, K, a * .7, true); c.restore(); }
      if (p < 2) for (let i = 0; i < 9; i++) { const q = Math.PI * (1.12 + i * .095); oval(c, Math.cos(q) * a * .25, Math.sin(q) * a * .28 + a * .09, a * .013, a * .009, '#ffffffb0', q); }
    } else { // yıldız kurabiye: ortası reçelli
      const yol = () => { for (let i = 0; i <= 10; i++) { const r = i % 2 ? a * .135 : a * .25, q = i * Math.PI / 5 - Math.PI / 2; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); };
      hacim(c, yol, a * .13, K, a, true);
      if (p < 2) { daire(c, 0, a * .008, a * .098, p ? '#8a4310' : '#d9ac6c'); c.fillStyle = isik(c, -a * .03, -a * .03, a * .12, p ? '#ff7a6b' : '#ff9aa0', p ? '#d3182e' : '#e8566a', p ? '#8f0a1d' : '#c23350'); c.beginPath(); c.arc(0, 0, a * .084, 0, TAU); c.fill(); oval(c, -a * .028, -a * .035, a * .028, a * .016, '#ffffffd0', -.6);
        for (let i = 0; i < 10; i++) { const q = i * TAU / 10 + .3, r = a * (i % 2 ? .165 : .15); daire(c, Math.cos(q) * r, Math.sin(q) * r, a * .011, '#ffffffd0'); } }
    }
    c.restore();
  }
  // Yağlı kâğıt kare: kalın alt kenar, parlak üst, içe ışık
  function kare(a, t, p) {
    const c = tuval(a, a), g = c.getContext('2d'), m = a * .03, r = a * .21, w = a - 2 * m, h = w - a * .075, R = p === 2 ? ['#6d5a55', '#403330', '#191211'] : p ? ['#ffe9a0', '#ffc23c', '#cf7a0c'] : KAGIT[t];
    rr(g, m, m, w, w, r); dos(g, dik(g, a * .5, a, R[2], kar(R[2], '#000000', .25)));
    rr(g, m, m, w, h, r); dos(g, dik(g, m, m + h, R[0], R[1], R[1], kar(R[1], R[2], .35)));
    g.save(); rr(g, m, m, w, h, r); g.clip(); g.fillStyle = isik(g, a * .5, a * .46, a * .5, p === 2 ? '#00000000' : '#ffffff55', '#ffffff00'); g.fillRect(0, 0, a, a);
    g.fillStyle = dik(g, m, a * .3, '#ffffff70', '#ffffff00'); g.beginPath(); g.ellipse(a * .5, m, a * .52, a * .22, 0, 0, TAU); g.fill(); g.restore();
    rr(g, m + a * .014, m + a * .014, w - a * .028, h - a * .028, r * .92); g.strokeStyle = '#ffffff60'; g.lineWidth = a * .018; g.stroke();
    urun(g, t, a * 1.0, p);
    if (p === 2) { g.lineCap = 'round'; for (const [b, f] of [[.05, '#ff3d0070'], [.02, '#ffb347']]) { g.strokeStyle = f; g.lineWidth = a * b; g.beginPath(); g.moveTo(a * .2, a * .66); g.lineTo(a * .3, a * .6); g.lineTo(a * .37, a * .69); g.moveTo(a * .62, a * .24); g.lineTo(a * .69, a * .33); g.lineTo(a * .78, a * .34); g.moveTo(a * .66, a * .74); g.lineTo(a * .74, a * .67); g.stroke(); } }
    return c;
  }
  function altinKare(a) {
    const c = tuval(a, a), g = c.getContext('2d'), m = a * .03, w = a - 2 * m, h = w - a * .075, r = a * .21, gr = g.createLinearGradient(0, 0, a, a); ['#fffbe0', '#ffe04a', '#ffb300', '#fff0a0', '#e88a00'].forEach((q, i) => gr.addColorStop(i / 4, q));
    rr(g, m, m, w, w, r); dos(g, '#9a5600'); rr(g, m, m, w, h, r); dos(g, gr); rr(g, m + a * .02, m + a * .02, w - a * .04, h - a * .04, r * .9); g.strokeStyle = '#fffbe0'; g.lineWidth = a * .025; g.stroke();
    urun(g, 1, a, 1); for (const [X, Y, q] of [[.22, .22, .13], [.8, .68, .1], [.76, .2, .06]]) yildizcik(g, X * a, Y * a, q * a, '#fff'); return c;
  }
  function yildizcik(c, X, Y, r, f, q = 0) { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 8; i++) { const k = i * Math.PI / 4 + q, b = i % 2 ? r * .26 : r; c.lineTo(X + Math.cos(k) * b, Y + Math.sin(k) * b); } c.fill(); }
  // Bulanık yumuşak leke: buhar, köz ışığı ve gölge için bir kez üretilir
  function leke(r, g, b) { const c = tuval(64, 64), x = c.getContext('2d'); x.fillStyle = isik(x, 32, 32, 32, `rgba(${r},${g},${b},1)`, `rgba(${r},${g},${b},.45)`, `rgba(${r},${g},${b},0)`); x.fillRect(0, 0, 64, 64); return c; }

  // İznik çinisi: ortada rozet, dört yönde lale, köşelerde çeyrek rozet
  function cini(k) {
    const c = tuval(k, k), g = c.getContext('2d'), o = k / 2; g.fillStyle = isik(g, o * .7, o * .6, k * .85, '#1f9ea3', '#148289', '#0d6a71'); g.fillRect(0, 0, k, k);
    g.save(); g.translate(o, o); const A = '#e9f7f2', M = '#0b4f6c';
    for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2);
      g.strokeStyle = '#7fd0c8'; g.lineWidth = k * .018; g.beginPath(); g.moveTo(0, -k * .1); g.quadraticCurveTo(k * .1, -k * .2, k * .2, -k * .19); g.moveTo(0, -k * .1); g.quadraticCurveTo(-k * .1, -k * .2, -k * .2, -k * .19); g.stroke();
      for (const s of [1, -1]) oval(g, s * k * .2, -k * .19, k * .05, k * .022, '#7fd0c8', s * .5);
      g.fillStyle = A; g.beginPath(); g.moveTo(0, -k * .13); g.bezierCurveTo(k * .12, -k * .2, k * .06, -k * .31, k * .085, -k * .38); g.quadraticCurveTo(k * .03, -k * .35, 0, -k * .42); g.quadraticCurveTo(-k * .03, -k * .35, -k * .085, -k * .38); g.bezierCurveTo(-k * .06, -k * .31, -k * .12, -k * .2, 0, -k * .13); g.fill();
      g.fillStyle = '#d8434a'; g.beginPath(); g.moveTo(0, -k * .17); g.quadraticCurveTo(k * .055, -k * .25, 0, -k * .345); g.quadraticCurveTo(-k * .055, -k * .25, 0, -k * .17); g.fill();
      g.restore(); }
    for (let i = 0; i < 8; i++) { const q = i * TAU / 8; oval(g, Math.cos(q) * k * .075, Math.sin(q) * k * .075, k * .042, k * .026, i % 2 ? A : '#9fdcd6', q); } daire(g, 0, 0, k * .045, M); daire(g, 0, 0, k * .025, '#ffc83d'); g.restore();
    for (const [X, Y] of [[0, 0], [k, 0], [0, k], [k, k]]) { daire(g, X, Y, k * .15, M); daire(g, X, Y, k * .115, A); daire(g, X, Y, k * .06, '#d8434a'); }
    g.fillStyle = dik(g, 0, k * .1, '#ffffff50', '#ffffff00'); g.fillRect(0, 0, k, k * .1); g.strokeStyle = '#084f55'; g.lineWidth = Math.max(1, k * .035); g.strokeRect(0, 0, k, k); return c;
  }
  // Durağan sahne. y: ölçüler (oyun.js hesaplar)
  function sahne(y) {
    const { W, H, G, B, N, hc, bx, by, elY, sbx, dpr } = y, arka = tuval(W * dpr, H * dpr), c = arka.getContext('2d'), rnd = tohumlu(7); c.scale(dpr, dpr);
    const k = 62, ci = cini(k * dpr), ty = by + B * .5; for (let X = W / 2 % k - k; X < W; X += k) for (let Y = -10; Y < ty; Y += k) c.drawImage(ci, X, Y, k, k);
    c.fillStyle = '#0d6a7173'; c.fillRect(0, 0, W, ty); c.fillStyle = isik(c, W / 2, by * .55, Math.max(W, by) * .85, '#fff2c040', '#ffffff00', '#03282c90'); c.fillRect(0, 0, W, ty);
    // ahşap tezgâh
    c.fillStyle = dik(c, ty, H, '#d99a5b', '#bf7a40', '#8f5026'); c.fillRect(0, ty, W, H);
    for (let Y = ty; Y < H; Y += 58) { c.fillStyle = '#5a2c1050'; c.fillRect(0, Y, W, 2.5); c.fillStyle = '#ffdca82e'; c.fillRect(0, Y + 2.5, W, 2); for (let i = 0; i < 9; i++) { const X = rnd() * W, V = Y + 8 + rnd() * 44, u = 40 + rnd() * 130; c.strokeStyle = rnd() > .5 ? '#7a421c30' : '#f0bd8230'; c.lineWidth = 1 + rnd() * 1.6; c.beginPath(); c.moveTo(X, V); c.bezierCurveTo(X + u * .3, V - 5, X + u * .7, V + 6, X + u, V); c.stroke(); } const X = rnd() * W; for (let i = 3; i > 0; i--) { c.strokeStyle = '#6b381838'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(X, Y + 30, i * 7, i * 3.4, .1, 0, TAU); c.stroke(); } }
    c.fillStyle = '#ffd9a0'; c.fillRect(0, ty, W, 3); c.fillStyle = dik(c, ty + 3, ty + 14, '#ffffff40', '#ffffff00'); c.fillRect(0, ty + 3, W, 11);
    // un serpintisi
    c.fillStyle = isik(c, W / 2, elY, G * .55, '#fff6e060', '#fff6e000'); c.fillRect(0, ty, W, H - ty);
    for (let i = 0; i < 150; i++) { const q = i * 2.4, r = Math.sqrt(i) * G * .042; daire(c, W / 2 + Math.cos(q) * r * 1.2, elY + Math.sin(q) * r * .5, .6 + rnd() * 2.2, '#fffaf070'); }
    // taş fırın: tuğla, sac çerçeve, içeriden kor ışığı
    const p = 30, ox = bx - p - 6, oy = by - p - 8, ow = B + p + 26, oh = B + p + 26;
    c.save(); c.shadowColor = '#00000090'; c.shadowBlur = 22; c.shadowOffsetY = 12; rr(c, ox, oy, ow, oh, 28); dos(c, '#6d2a18'); c.restore();
    c.save(); rr(c, ox, oy, ow, oh, 28); c.clip(); c.fillStyle = '#5c2415'; c.fillRect(ox, oy, ow, oh);
    for (let r = 0; r * 17 < oh; r++) for (let i = -1; i * 42 < ow + 42; i++) { const X = ox + i * 42 + (r % 2 ? 21 : 0), Y = oy + r * 17 + 1, f = kar(['#b9502f', '#a8432a', '#c8623b', '#9a3b25'][Math.floor(rnd() * 4)], '#000000', rnd() * .1); rr(c, X, Y, 39.5, 14.5, 3.5); dos(c, dik(c, Y, Y + 14, f, kar('#8a3520', '#5c2012', rnd() * .4))); c.fillStyle = '#ffd2b038'; c.fillRect(X + 3, Y + 1, 33, 1.6); }
    c.fillStyle = dik(c, oy, oy + oh, '#ffe0b030', '#ffffff00', '#00000040'); c.fillRect(ox, oy, ow, oh); c.restore();
    rr(c, bx - 9, by - 9, B + 18, B + 18, 18); dos(c, dik(c, by, by + B, '#6b5a52', '#2e2320', '#4d3f39')); rr(c, bx - 9, by - 9, B + 18, B + 18, 18); c.strokeStyle = '#ffffff30'; c.lineWidth = 1.2; c.stroke();
    rr(c, bx - 5, by - 5, B + 10, B + 10, 14); dos(c, '#150a08'); c.save(); c.clip(); c.fillStyle = isik(c, bx + B / 2, by + B, B * .95, '#ff8a24b0', '#e0500f5c', '#8a240a1c', '#00000000'); c.fillRect(bx - 6, by - 6, B + 12, B + 12); c.restore();
    for (let r = 0; r < N; r++) for (let i = 0; i < N; i++) { const X = bx + i * hc + 1.5, Y = by + r * hc + 1.5, u = hc - 3, f = (r + i) % 2 ? ['#331a14cc', '#5a332680'] : ['#2b1510cc', '#4c291e80']; rr(c, X, Y, u, u, hc * .2); dos(c, dik(c, Y, Y + u, ...f)); c.save(); c.clip(); c.fillStyle = dik(c, Y, Y + 7, '#00000070', '#00000000'); c.fillRect(X, Y, u, 7); c.fillStyle = '#ffb98022'; c.fillRect(X, Y + u - 1.5, u, 1.5); c.restore(); }
    // ışık fırından gelir: tezgâha sıcak yansıma düşer, köşeler loş kalır
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = isik(c, W / 2, by + B + 18, G * .6, '#ff9a3a40', '#ff7a2010', '#ff7a2000'); c.fillRect(0, by + B + 16, W, G * .6); c.restore();
    { const g = c.createRadialGradient(W / 2, H * .5, Math.min(W, H) * .42, W / 2, H * .5, Math.hypot(W, H) * .62); g.addColorStop(0, '#1a060000'); g.addColorStop(1, '#1a060075'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    // hamur tahtaları
    const tw = G / 3 - 10, th = Math.min(hc * 3.3, (y.alt - by - B) * .8, 2 * (y.alt - 8 - (elY + 8))); for (let i = 0; i < 3; i++) { const X = sbx + G * (i + .5) / 3 - tw / 2, Y = elY + 8 - th / 2; c.save(); c.shadowColor = '#3a180080'; c.shadowBlur = 9; c.shadowOffsetY = 5; rr(c, X, Y, tw, th, 18); dos(c, '#a5682f'); c.restore(); rr(c, X, Y, tw, th - 4, 18); dos(c, dik(c, Y, Y + th, '#f2cd98', '#e0ae72', '#d09a5c')); rr(c, X + 3, Y + 3, tw - 6, th - 10, 15); c.strokeStyle = '#fff1d070'; c.lineWidth = 1.5; c.stroke(); c.save(); rr(c, X, Y, tw, th - 4, 18); c.clip(); for (let q = 0; q < 6; q++) { c.strokeStyle = '#a8703a2e'; c.lineWidth = 1.5; const V = Y + th * (q + .5) / 6; c.beginPath(); c.moveTo(X, V); c.bezierCurveTo(X + tw * .3, V + 5, X + tw * .7, V - 5, X + tw, V + 2); c.stroke(); } c.restore(); }
    return arka;
  }
  // Arabanın gövdesi: camın arkası (0) ve önü (1) ayrı tuvallerde; simitler arasına çizilir
  function araba(w, h, dpr, altin) {
    const P = 20, R = altin ? ['#ffe08a', '#eaa51e', '#9a5f08'] : ['#f4505f', '#d3263a', '#8a0f20'], S = altin ? '#fff6dc' : '#ffd257', tn = h * .24, ch = h * .4, cy = tn, yap = f => { const t = tuval((w + 2 * P) * dpr, (h + P) * dpr), c = t.getContext('2d'); c.scale(dpr, dpr); c.translate(P, 4); f(c); return t; };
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
      rr(c, 2, -3, w - 4, 8, 4); dos(c, dik(c, -3, 5, S, altin ? '#c98d1a' : '#c98d1a'));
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
  root.Cizim = { el, tuval, rr, dos, daire, oval, dik, isik, urun, kare, altinKare, yildizcik, leke, sahne, araba, teker };
})(window);
