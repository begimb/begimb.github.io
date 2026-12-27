'use strict';
const $ = id => document.getElementById(id);
const sec = a => a[Math.floor(Math.random() * a.length)];
const rast = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const sade = s => s.toLocaleLowerCase('tr-TR').replace(/[âîû]/g, c => ({ â: 'a', î: 'i', û: 'u' })[c])
  .replace(/[^a-zçğıöşü0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
// Kelime sınırıyla: "on" cevabı "son" içinde sayılmasın.
const gecer = (metin, ...cevaplar) => cevaplar.some(c => ` ${metin} `.includes(` ${c} `));

const BIR = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const ON = ['on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
// "kırk iki" ya da "42" -> 42; sayı yoksa null.
function sayi(metin) {
  const rakam = metin.match(/\d+/);
  if (rakam) return Number(rakam[0]);
  let toplam = null;
  for (const k of metin.split(' ')) {
    if (k === 'yüz') toplam = (toplam || 1) * 100;
    else if (BIR.includes(k)) toplam = (toplam || 0) + BIR.indexOf(k);
    else if (ON.includes(k)) toplam = (toplam || 0) + (ON.indexOf(k) + 1) * 10;
  }
  return toplam;
}

// Soru-cevap oyunlarının ortak kalıbı: [soru, kabul edilen cevaplar]
const soruCevap = (ad, liste, secenek) => ({
  ad,
  kur(o) {
    let kalan = [], s;
    const sor = () => {
      if (!kalan.length) kalan = [...liste];
      s = kalan.splice(rast(0, kalan.length - 1), 1)[0];
      return s[0];
    };
    o.sor(sor(), secenek);
    return t => {
      if (!t.includes('pas') && !gecer(t, ...s[1])) return o.yanlis('Olmadı. Bir daha dene ya da pas de.');
      const on = t.includes('pas') ? `Cevap: ${s[1][0]}.` : (o.puan(), 'Doğru!');
      o.sor(`${on}\n${sor()}`, secenek);
    };
  },
});

const KELIMELER = ('elma armut kalem masa ayna araba aslan ağaç balık bardak bulut cadde ceviz çanta çiçek defter deniz ' +
  'dolap ekmek erik eşek fare fındık fırın gemi güneş gözlük halı havuç ırmak ıspanak inek incir iğne jilet kapı kedi kitap ' +
  'kuzu lamba limon leylek makas muz nar nehir nane okul orman otobüs ördek örtü palto pencere perde radyo roket ' +
  'saat salkım sandalye şapka şeker tabak tavşan tren uçak uçurtma ütü üzüm vapur vazo yaprak yastık yıldız zeytin zil zürafa').split(' ');

const OYUNLAR = [
  { ad: 'Sayı tahmini', kur(o) {
    let h = rast(1, 100), n = 0;
    o.sor('1 ile 100 arasında bir sayı tuttum. Tahmin et.');
    return t => {
      const x = sayi(t);
      if (x === null) return o.yanlis('Bir sayı söyle.');
      n++;
      if (x !== h) return o.sor(x < h ? `${x}: daha büyük.` : `${x}: daha küçük.`);
      o.puan(); h = rast(1, 100);
      o.sor(`Bildin, ${n} tahminde! Yeni sayı tuttum.`); n = 0;
    };
  } },
  { ad: 'Zihinden işlem', kur(o) {
    let c;
    const sor = () => {
      const i = sec(['artı', 'eksi', 'çarpı']);
      let a = rast(2, i === 'çarpı' ? 9 : 50), b = rast(2, i === 'çarpı' ? 9 : 50);
      if (i === 'eksi' && b > a) [a, b] = [b, a];
      c = i === 'artı' ? a + b : i === 'eksi' ? a - b : a * b;
      return `${a} ${i} ${b} kaç eder?`;
    };
    o.sor(sor());
    return t => {
      if (sayi(t) !== c) return o.yanlis('Olmadı, bir daha.');
      o.puan(); o.sor(`Doğru!\n${sor()}`);
    };
  } },
  { ad: 'Kelime zinciri', kur(o) {
    const kullanilan = new Set(['elma']);
    let harf = 'a';
    o.sor('Kelimenin son harfiyle yeni kelime söyle.\nBen başlıyorum: elma.');
    return t => {
      const k = t.split(' ').pop();
      if (k.length < 2 || k[0] !== harf) return o.yanlis(`"${harf}" harfiyle başlayan bir kelime söyle.`);
      if (kullanilan.has(k)) return o.yanlis('O kelime söylendi, başka bul.');
      kullanilan.add(k); o.puan();
      let son = k.slice(-1);
      if (son === 'ğ') son = k.slice(-2, -1); // ğ ile kelime başlamaz
      const benim = KELIMELER.find(w => w[0] === son && !kullanilan.has(w));
      if (!benim) { kullanilan.clear(); harf = 'a'; return o.sor(`"${son}" ile kelime bulamadım, sen kazandın!\nYeni tur: a harfiyle başla.`); }
      kullanilan.add(benim);
      harf = benim.slice(-1) === 'ğ' ? benim.slice(-2, -1) : benim.slice(-1);
      o.sor(`${benim}. Sıra sende: ${harf.toLocaleUpperCase('tr-TR')}`);
    };
  } },
  soruCevap('Başkentler', [['Japonya', 'tokyo'], ['Fransa', 'paris'], ['İtalya', 'roma'], ['İspanya', 'madrid'], ['Mısır', 'kahire'],
    ['Kanada', 'ottawa'], ['Avustralya', 'canberra', 'kanberra'], ['Türkiye', 'ankara'], ['Almanya', 'berlin'], ['Rusya', 'moskova'],
    ['Yunanistan', 'atina'], ['Portekiz', 'lizbon'], ['Güney Kore', 'seul'], ['Arjantin', 'buenos aires'], ['Norveç', 'oslo'],
  ].map(([u, ...c]) => [`${u} ülkesinin başkenti neresi?`, c])),
  soruCevap('Bilmeceler', [
    ['Ben giderim o gider, arkamdan tin tin eder.', ['gölge', 'gölgem']],
    ['Dağdan gelir taştan gelir, bir kükremiş aslan gelir.', ['sel']],
    ['Çarşıdan aldım bir tane, eve geldim bin tane.', ['nar']],
    ['Yer altında sakallı dede.', ['pırasa', 'soğan']],
    ['Akşam baktım çok idi, sabah baktım yok idi.', ['yıldız', 'yıldızlar']],
    ['Kanadı var uçamaz, suda yaşar kaçamaz.', ['balık']],
    ['Uzun uzun kamışlar, ucunu boyamışlar.', ['kirpik', 'kirpikler']],
    ['Sarıdır sarkar, düşerim diye korkar.', ['ayva', 'armut']],
  ]),
  soruCevap('Doğru mu, yanlış mı?', [
    ['Ay kendi ışığını üretir.', ['yanlış']], ['Balina bir memelidir.', ['doğru']], ['Ahtapotun üç kalbi vardır.', ['doğru']],
    ['Penguenler Kuzey Kutbu’nda yaşar.', ['yanlış']], ['Işık sesten hızlıdır.', ['doğru']], ['Yarasalar kördür.', ['yanlış']],
    ['Van Gölü Türkiye’nin en büyük gölüdür.', ['doğru']], ['İstanbul Türkiye’nin başkentidir.', ['yanlış']],
  ], ['Doğru', 'Yanlış']),
  soruCevap('Hangi hayvan?', [
    ['Boynum çok uzun, yaprak yerim.', ['zürafa']], ['Hortumum var, kulaklarım kocaman.', ['fil']],
    ['Siyah beyaz çizgiliyim, ata benzerim.', ['zebra']], ['Kesemde yavrumu taşır, zıplarım.', ['kanguru']],
    ['Evimi sırtımda taşırım, yavaşım.', ['kaplumbağa', 'salyangoz']], ['Gece öterim, başımı çok çevirebilirim.', ['baykuş']],
    ['Bal yaparım, vızıldarım.', ['arı', 'bal arısı']], ['Yeleliyim, kükrerim.', ['aslan']],
  ]),
  { ad: 'Sayı hafızası', kur(o) {
    let n = 3, d;
    const sor = () => {
      d = Array.from({ length: n }, () => rast(0, 9));
      return `Dinle ve tekrar et: ${d.join(', ')}`;
    };
    o.sor(sor(), [], true);
    return t => {
      const soylenen = t.split(' ').map(k => BIR.includes(k) ? BIR.indexOf(k) : k).join('').replace(/\D/g, '');
      const dogru = soylenen === d.join('');
      if (dogru) { o.puan(); n++; } else n = 3;
      o.sor(`${dogru ? 'Doğru!' : `Olmadı, ${d.join(' ')} idi.`}\n${sor()}`, [], true);
    };
  } },
  { ad: 'Taş, kâğıt, makas', kur(o) {
    const S = ['taş', 'kağıt', 'makas'], secenek = ['Taş', 'Kağıt', 'Makas'];
    o.sor('Taş mı, kâğıt mı, makas mı?', secenek);
    return t => {
      const sen = S.findIndex(s => gecer(t, s));
      if (sen < 0) return o.yanlis('Taş, kâğıt ya da makas de.');
      const ben = rast(0, 2), fark = (sen - ben + 3) % 3;
      if (fark === 1) o.puan();
      o.sor(`Ben ${S[ben]} dedim. ${['Berabere.', 'Sen kazandın!', 'Ben kazandım.'][fark]}\nYine?`, secenek);
    };
  } },
  soruCevap('Zıt anlamlısı', [['sıcak', 'soğuk'], ['uzun', 'kısa'], ['açık', 'kapalı'], ['hızlı', 'yavaş'], ['ağır', 'hafif'],
    ['yeni', 'eski'], ['dolu', 'boş'], ['kolay', 'zor'], ['gece', 'gündüz'], ['ileri', 'geri'], ['ıslak', 'kuru'], ['erken', 'geç'],
  ].map(([k, ...c]) => [`"${k}" kelimesinin zıttı ne?`, c])),
];

const Tanima = window.SpeechRecognition || window.webkitSpeechRecognition;
let cevapla, skor = 0, metin = '', tanima;

function oku(yazi) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const s = new SpeechSynthesisUtterance(yazi);
  s.lang = 'tr-TR';
  speechSynthesis.speak(s);
}

const o = {
  sor(yazi, secenek = [], gizle = false) {
    metin = yazi;
    // Hafıza oyununda sayılar ekranda kalmaz, yalnız okunur (ses yoksa gösterilir).
    $('soru').textContent = gizle && window.speechSynthesis ? yazi.replace(/:[^\n]*$/, ' (sesten)') : yazi;
    $('secenek').replaceChildren(...secenek.map(s => {
      const b = document.createElement('button');
      b.textContent = s;
      b.onclick = () => al(s);
      return b;
    }));
    oku(yazi);
  },
  yanlis(yazi) { $('soru').textContent = `${metin}\n${yazi}`; oku(yazi); },
  puan() { $('skor').textContent = `Puan: ${++skor}`; },
};

function al(ham) {
  const t = sade(ham);
  if (!t || !cevapla) return;
  $('duyulan').textContent = `Sen: ${ham}`;
  cevapla(t);
}

function dur() {
  tanima?.abort();
  window.speechSynthesis?.cancel();
}

function ac(oyun) {
  dur();
  skor = 0;
  $('skor').textContent = 'Puan: 0';
  $('duyulan').textContent = '';
  $('baslik').textContent = oyun ? oyun.ad : 'Sesli Oyunlar';
  $('liste').hidden = !!oyun;
  $('oyun').hidden = !oyun;
  cevapla = oyun ? oyun.kur(o) : null;
}

$('liste').replaceChildren(...OYUNLAR.map(oyun => {
  const b = document.createElement('button');
  b.textContent = oyun.ad;
  b.onclick = () => ac(oyun);
  return b;
}));
$('geri').onclick = () => ac(null);
$('tekrar').onclick = () => oku(metin);
$('form').onsubmit = e => { e.preventDefault(); al($('yazi').value); $('yazi').value = ''; };
$('mik').hidden = !Tanima;
$('mik').onclick = () => {
  dur();
  tanima = new Tanima();
  tanima.lang = 'tr-TR';
  tanima.onresult = e => al(e.results[0][0].transcript);
  tanima.onerror = e => { if (e.error !== 'aborted') $('duyulan').textContent = 'Duyamadım. Tekrar dene ya da yaz.'; };
  tanima.onend = () => { $('mik').textContent = '🎤 Konuş'; };
  $('mik').textContent = '👂 Dinliyorum…';
  tanima.start();
};
