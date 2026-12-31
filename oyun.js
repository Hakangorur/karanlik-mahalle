// Karanlık mahalle, canlı konumlu sürüm. Harita koşucunun bulunduğu yerdir (semt.js); konum telefondan çıkmaz.
// Ekrandaki kişi yürüyen oyuncunun kendisidir; parmakla yönetilmez, parmak yalnızca haritaya bakmaya yarar. x doğu, z güney, birim metre.
(async () => {
const $ = (id) => document.getElementById(id), T = THREE, SESSIZ = 1e6;
document.addEventListener('touchstart', () => {}, { passive: true }); // iPhone düğmenin basılı hâlini ancak böyle gösterir
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), sikis = (v, a, b) => Math.max(a, Math.min(b, v)), acFark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const GEN = { 3: 13, 4: 11, 5: 9.5, 6: 7.5, 7: 5.5, 8: 3.2 };
const sureYaz = (s) => s < 60 ? s + ' sn' : (s / 60).toLocaleString('tr', { maximumFractionDigits: 1 }) + ' dk', yolYaz = (m) => m < 995 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toLocaleString('tr', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' km';
let H = null, kom = [], kenar = [], ada = [], X = 0, Z = 0, basladi = false;
function yer(k, s) { // kenarın s. metresindeki nokta ve yön
  s = sikis(s, 0, k.boy); let i = 1; while (i < k.s.length - 1 && k.s[i] < s) i++;
  const a = k.p[i - 1], b = k.p[i], L = k.s[i] - k.s[i - 1] || 1, t = (s - k.s[i - 1]) / L; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / L, (b[1] - a[1]) / L];
}
const cikis = (k, d) => { const u = Math.min(12, k.boy), o = H.dugum[d], q = yer(k, k.a === d ? u : k.boy - u); return Math.atan2(q[1] - o[1], q[0] - o[0]); };
const otekiUc = (k, d) => k.a === d ? k.b : k.a;

/* ---------- Sahne ---------- */
let ciz; try { ciz = new T.WebGLRenderer({ canvas: $('sahne'), antialias: true, powerPreference: 'high-performance' }); } catch { $('basla').textContent = 'Bu cihaz 3B çizimi açamadı'; return; }
ciz.outputColorSpace = T.LinearSRGBColorSpace; // o: piksel yoğunluğu, m: kenar yumuşatma, k: köşe karanlığı, y: yol yansıması, g: güneş/ay gölgesi, f: fener gölgesi
const KALITE = [{ o: 2.25, m: 4, k: 1, y: 1, g: 1, f: 1 }, { o: 1.9, m: 4, k: 1, y: 1, g: 1, f: 1 }, { o: 1.7, m: 2, k: 0, y: 1, g: 1, f: 1 }, { o: 1.5, m: 2, k: 0, y: 0, g: 1, f: 0 }, { o: 1.3, m: 0, k: 0, y: 0, g: 0, f: 0 }]; let kalite = 0; const piksel = () => ciz.setPixelRatio(Math.min(devicePixelRatio, KALITE[kalite].o)); piksel();
const sahne = new T.Scene(), kam = new T.PerspectiveCamera(56, 1, .25, 1400), { U, M } = Gorsel, golgeCiz = Gorsel.golgeci(1024), gunCiz = Gorsel.gunesci(2048);
// Kişi seçimi: ilk girişte sorulur, telefonda saklanır, giriş ekranından ve harita ekranından değişir
let kisi = null; try { kisi = localStorage.getItem('kisi-1'); } catch {} if (kisi !== 'kadin' && kisi !== 'erkek') kisi = null;
const kisiCiz = () => { $('giris').classList.toggle('ilk', !kisi); for (const e of document.querySelectorAll('[data-kisi]')) e.setAttribute('aria-pressed', e.dataset.kisi === kisi); };
for (const e of document.querySelectorAll('[data-kisi]')) e.onclick = () => { kisi = e.dataset.kisi; try { localStorage.setItem('kisi-1', kisi); } catch {} kisiCiz(); }; kisiCiz();
const dokuY = Gorsel.dokular(), insan = await Iskelet.yukle('iskelet.bin');
await Promise.all([dokuY, Gorsel.tabelaResmi()]);
const gok = new T.Mesh(new T.SphereGeometry(1, 24, 16), M.gok()); gok.frustumCulled = false; gok.renderOrder = 5; sahne.add(gok);
const toz = new T.Points(new T.BufferGeometry(), M.toz()); { const n = 420, r = new Float32Array(n * 3).map(() => Math.random()); toz.geometry.setAttribute('position', new T.BufferAttribute(r, 3)); toz.geometry.setAttribute('r', new T.BufferAttribute(r, 3)); toz.frustumCulled = false; toz.renderOrder = 7; sahne.add(toz); }
const arabaL = [], KASA = [[0, 0, .50], [0, 0, .20], [0, 0, .045], [.62, .55, .16], [.0, .85, .30], [.45, .25, .22], [.93, .35, .40]]; let arabaY = [];
const esya = { direk: Gorsel.esya(Gorsel.bicim.direk(), 22), balkon: Gorsel.esya(Gorsel.bicim.balkon(), 60), agac: Gorsel.esya(Gorsel.bicim.agac(), 14), canak: Gorsel.esya(Gorsel.bicim.canak(), 40), depo: Gorsel.esya(Gorsel.bicim.depo(), 16), baca: Gorsel.esya(Gorsel.bicim.baca(), 26), tente: Gorsel.esya(Gorsel.bicim.tente(), 16), tabela: Gorsel.esya(Gorsel.bicim.tabela(), 26) }; { const m = await Gorsel.modeller(); for (const [k, n] of [['ortulu', 34], ['klima', 40], ['pano', 10], ['beton', 12]]) { esya[k] = Gorsel.esya(m[k], n); } esya.olay = Gorsel.esya(m.pano, 1); const ar = await Gorsel.araclar(); for (const [k, n] of [['araba', 8], ['araba_u', 26], ['taksi', 5], ['simit', 3]]) esya[k] = Gorsel.esya(ar[k], n); for (const [k, n] of [['torba', 46], ['cop', 20], ['koli', 30], ['kasa', 20], ['sandalye', 16], ['varil', 12]]) esya[k] = Gorsel.fizEsya(m[k], n); esya.hac = Gorsel.esya(Gorsel.bicim.hac(), 6); esya.neon = Gorsel.esya(Gorsel.bicim.neon(), 6); }
const fizik = Fizik.kur(esya), alev = Gorsel.alevler(6), duman = Gorsel.dumanlar(6), pus = Gorsel.puslar(26); sahne.add(alev.e, duman.e, duman.k, pus.e); const sicra = Gorsel.sicramalar(); sahne.add(sicra.e); let adimE = 0, bulanS = 0;
// Rüzgâr: hafif eser, arada kuvvetlenir (m/sn², kumaşa etkisi)
const camasir = Fizik.camasir(M.kumas(), (x, z, t) => { const g = 2.2 + 3.4 * Math.max(0, Math.sin(t * .37 + x * .03)) + 1.4 * Math.sin(t * 1.7 + z * .11); return [g * .86, g * .5]; }); sahne.add(camasir.e); let isiklar = [], atesler = [];
for (const k in esya) sahne.add(esya[k].e);
const krJ = (x, y) => { const f = (v) => v - Math.floor(v); let a = f(x * .1031), b = f(y * .1031), c = f(x * .1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return f((a + b) * c); }; // gölgelendiricideki kr ile aynı
let telE = null, binaT = null, dunya = null, adaE, yolE, binaE, lamE, yolT, adaA, binaA, lamA, binaAda = [], zeminE = [];
function govde(o, m) { const g = new T.BufferGeometry(); for (const k in o) g.setAttribute(k, new T.Float32BufferAttribute(o[k][0], o[k][1])); const e = new T.Mesh(g, m); e.frustumCulled = false; dunya.add(e); return e; }
const ucgen = (d) => { const p = d.map((q) => new T.Vector2(q[0], q[1])); if (T.ShapeUtils.area(p) < 0) p.reverse(); return [p, T.ShapeUtils.triangulateShape(p, [])]; };


// Bir çevreyi sahneye kurar; önceki çevreyi kaldırır
function kur(h) {
if (dunya) { sahne.remove(dunya); dunya.traverse((q) => q.geometry?.dispose()); } dunya = new T.Group(); sahne.add(dunya); H = h;
kom = H.dugum.map(() => []); kenar = H.kenar.map((q, no) => { const s = [0]; for (let i = 1; i < q.p.length; i++) s.push(s[i - 1] + Math.hypot(q.p[i][0] - q.p[i - 1][0], q.p[i][1] - q.p[i - 1][1])); const boy = s.at(-1), n = Math.max(1, Math.round(boy / 5)); kom[q.a].push(no); if (q.b !== q.a) kom[q.b].push(no); return { ...q, no, s, boy, n, yanik: new Uint8Array(n), acik: 0, temiz: false, bas: 0 }; });
ada = H.ada.map((f) => ({ ...f, temiz: false, k: [] })); for (const k of kenar) for (const f of k.ada) ada[f].k.push(k);
{ const e = govde({ position: [[-900, -.3, -900, -900, -.3, 900, 900, -.3, 900, -900, -.3, -900, 900, -.3, 900, 900, -.3, -900], 3], t: [Array(6).fill(SESSIZ), 1] }, M.bos()); e.renderOrder = 4; zeminE = [e]; }
const adaP = [], adaT = [];
for (const f of ada) { f.i = adaT.length; const [p, u] = ucgen(f.d); f.m = [f.d.reduce((t, q) => t + q[0], 0) / f.d.length, f.d.reduce((t, q) => t + q[1], 0) / f.d.length]; for (const q of u) for (const i of [q[0], q[2], q[1]]) { adaP.push(p[i].x, 0, p[i].y); adaT.push(SESSIZ); } f.n = adaT.length - f.i; }
adaE = govde({ position: [adaP, 3], t: [adaT, 1] }, M.ada()); adaE.renderOrder = 3;

for (const [liste, y, m] of [[H.park, .05, M.park], [H.su, .08, M.su]]) { const p = []; for (const d of liste) { const [q, u] = ucgen(d); for (const z of u) for (const i of z) p.push(q[i].x, y, q[i].y); } if (p.length) { const e = govde({ position: [p, 3], t: [Array(p.length / 3).fill(SESSIZ), 1] }, m()); zeminE.push(e); e.renderOrder = 2; } }
// Yollar: 5 metrelik dilimler. t.x geçildiği an, t.y temizlendiği an, t.z hedef mi
const yP = [], yT = [], yU = [];
for (const k of kenar) { k.bas = yT.length / 3; const g = GEN[k.tur] / 2; for (let j = 0; j < k.n; j++) { const q = [0, 1].map((o) => { const r = yer(k, (j + o) * k.boy / k.n), y0 = yer(k, (j + o) * k.boy / k.n - 1), y1 = yer(k, (j + o) * k.boy / k.n + 1), a = Math.atan2(y1[1] - y0[1], y1[0] - y0[0]); return [r[0] - Math.sin(a) * g, r[1] + Math.cos(a) * g, r[0] + Math.sin(a) * g, r[1] - Math.cos(a) * g, (j + o) * k.boy / k.n]; });
  const [a, b] = q; for (const [x, z, e, s] of [[a[0], a[1], -1, a[4]], [a[2], a[3], 1, a[4]], [b[0], b[1], -1, b[4]], [b[0], b[1], -1, b[4]], [a[2], a[3], 1, a[4]], [b[2], b[3], 1, b[4]]]) { yP.push(x, .12, z); yT.push(SESSIZ, SESSIZ, 0); yU.push(e, s, Math.min(s, k.boy - s), g * 2); } } }
yolE = govde({ position: [yP, 3], t: [yT, 3], u: [yU, 4] }, M.yol()); yolE.renderOrder = 1;

// Binalar: ada temizlenince pencereler yanar
const bP = [], bN = [], bU = [], bT = [], bI = [], sik = new Set(), balkonlar = [], klimalar = [], esik = [], canaklar = [], depolar = [], bacalar = [], tenteler = [], tabelalar = [];
// Düz duvar parçası; L panelin boyu (1: penceresiz), s0 panelin başlangıcı
const duvar = (ax, az, bx, bz, y0, y1, h, r, s0 = 0, L = 1) => { const u = Math.hypot(bx - ax, bz - az) || 1, n = [(bz - az) / u, 0, -(bx - ax) / u]; const k = bT.length / 2; bI.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); for (const [x, z, y, s] of [[ax, az, y0, 0], [ax, az, y1, 0], [bx, bz, y0, u], [bx, bz, y1, u]]) { bP.push(x, y, z); bN.push(...n); bU.push(s0 + s, y, r, L); bT.push(SESSIZ, h); } };
const yatay4 = (d, n, h, r) => { const k = bT.length / 2; bI.push(k, k + 1, k + 2); if (d[3]) bI.push(k, k + 2, k + 3); for (let i = 0; i < (d[3] ? 4 : 3); i++) { bP.push(...d[i]); bN.push(...n); bU.push(0, d[i][1], r, 0); bT.push(SESSIZ, h); } };
// Çıkma, silme ve oluk: duvardan dis kadar taşan kutu
const cikma = (a, b, nx, nz, dis, y0, y1, h, r, s0, L, ust = true) => { const A = [a[0] + nx * dis, a[1] + nz * dis], B = [b[0] + nx * dis, b[1] + nz * dis]; duvar(a[0], a[1], A[0], A[1], y0, y1, h, r); duvar(A[0], A[1], B[0], B[1], y0, y1, h, r, s0, L); duvar(B[0], B[1], b[0], b[1], y0, y1, h, r); yatay4([[a[0], y0, a[1]], [A[0], y0, A[1]], [B[0], y0, B[1]], [b[0], y0, b[1]]], [0, -1, 0], h, r); if (ust) yatay4([[a[0], y1, a[1]], [b[0], y1, b[1]], [B[0], y1, B[1]], [A[0], y1, A[1]]], [0, 1, 0], h, r); }; binaAda = ada.map(() => []);
for (const k of kenar) for (let j = 0; j <= k.n; j++) { const q = yer(k, j * k.boy / k.n), x = Math.round(q[0] / 7), z = Math.round(q[1] / 7); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) sik.add((x + a) * 4096 + z + b); }
for (const { f, d } of H.bina) { const m0 = Math.round(d[0][0] + H.cx) * 7.31 + Math.round(d[0][1] + H.cy) * 3.17, [p, u] = ucgen(d), r = Math.abs(m0 * 1.7) % 1, al = Math.abs(T.ShapeUtils.area(p)), kat = al < 45 ? 0 : 2 + (Math.abs(m0) % 1 * 4 | 0), h = 3.6 + 2.95 * kat + (kat ? .55 : 0), b0 = bT.length / 2, kim = Math.floor(r * 997 + .5), bal = krJ(kim, 6) < .62, en = 2.3 + krJ(kim, 4);
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = a.distanceTo(b) || 1, n = [(b.y - a.y) / L, 0, -(b.x - a.x) / L]; duvar(a.x, a.y, b.x, b.y, 0, h, h, r, 0, L);
    const sokakta = sik.has(Math.round((a.x + b.x) / 14 + n[0] * .4) * 4096 + Math.round((a.y + b.y) / 14 + n[2] * .4)), tx = (b.x - a.x) / L, tz = (b.y - a.y) / L, sa0 = Math.max(1, Math.floor(L / en)), ee0 = L / sa0, cum = sokakta && kat > 1 && L > 4.6 && L < 19 && krJ(kim, 21 + i) < .5; let cu0 = 0, cu1 = 0;
    if (sokakta && kat) { const q = (s) => [a.x + tx * s, a.y + tz * s]; cikma(q(0), q(L), n[0], n[2], .10, 3.42, 3.62, h, r); cikma(q(0), q(L), n[0], n[2], .30, h - .16, h + .04, h, r); if (L > 5) cikma(q(.18), q(.29), n[0], n[2], .11, .1, h - .16, h, r, 0, 1, false);
      if (cum) { cu0 = sa0 > 2 ? 1 : 0; cu1 = sa0 > 3 && krJ(kim, 33) < .5 ? sa0 - 1 : sa0 > 2 && !cu0 ? sa0 - 1 : sa0; const pay = cu0 || cu1 < sa0 ? 0 : .35; cikma(q(cu0 * ee0 + pay), q(cu1 * ee0 - pay), n[0], n[2], .62 + .4 * krJ(kim, 35), 3.6, h - .16, h, r, cu0 * ee0 + pay, L, false); }
      // Dükkânlar: kepenkli bölümde tente ya da tabela
      if (L > 3.4) { const e2 = 3 + .9 * krJ(kim, 3), sz = Math.max(1, Math.floor(L / e2)), ez = L / sz, yon = Math.atan2(n[0], n[2]); if (krJ(kim, 2) >= .42) for (let c = 0; c < sz; c++) { const t = krJ(c, kim + 9), w = krJ(kim * 5 + c, 13), o = (c + .5) * ez, [x, z] = q(o); if (c === Math.floor(sz * .5) || t > .74) continue; if (w < .42) tenteler.push([x + n[0] * .12, 3.02, z + n[2] * .12, yon, ez * .94 / 3, [.93, .97, .6, .86, .36][w * 97 % 5 | 0], .75, .42]); if (w > .25) tabelalar.push([x + n[0] * .1, 3.25 + (w < .42 ? .12 : 0), z + n[2] * .1, yon, Math.min(1.25, ez * .9 / 2.8), Math.floor(w * 991) % 16, krJ(c + 3, kim) < .35 ? 1 : 0, 0]); } }
      if (krJ(kim, 41 + i) < .6) for (let c = 0; c < sa0; c++) if (krJ(kim + c * 9, 43) < .22) { const kt2 = krJ(c, kim + 4) * (kat - .01) | 0, [x, z] = q((c + .06) * ee0), dd = cum && c >= cu0 && c < cu1 ? 1 : 0; canaklar.push([x + n[0] * dd, 4.7 + kt2 * 2.95, z + n[2] * dd, Math.atan2(n[0], n[2]) + (krJ(c, kim) - .5) * .5, 1, 0, 0, 0]); } }
    if (bal && !cum && kat > 1 && L > 5 && sik.has(Math.round((a.x + b.x) / 14 + n[0] * .4) * 4096 + Math.round((a.y + b.y) / 14 + n[2] * .4))) { const sa = Math.max(1, Math.floor(L / en)), ee = L / sa, ks = Math.max(1, Math.floor((h - 3.6) / 2.95 + .25)), ka = (h - 3.6) / ks, tek = kim % 2; for (let c = tek; c < sa; c += 2) for (let q = 0; q < ks; q++) { const t = (c + .5) / sa; balkonlar.push([a.x + (b.x - a.x) * t, 3.68 + q * ka, a.y + (b.y - a.y) * t, Math.atan2(n[0], n[2]), Math.min(1.15, ee * .92 / 2.3), 0, 0, .3 + .12 * r]); } }
    if (L > 4 && sik.has(Math.round((a.x + b.x) / 14 + n[0] * .4) * 4096 + Math.round((a.y + b.y) / 14 + n[2] * .4))) { const sa = Math.max(1, Math.floor(L / en)), ks = Math.max(1, Math.floor((h - 3.6) / 2.95 + .25)), ka = (h - 3.6) / ks, yon = Math.atan2(n[0], n[2]); if (kat && !cum) for (let c = 1; c < sa; c++) for (let q = 0; q < ks; q++) if (krJ(kim * 3 + c, q + i * 7) < .2) { const t = c / sa; klimalar.push([a.x + (b.x - a.x) * t + n[0] * .2, 3.6 + (q + .16) * ka, a.y + (b.y - a.y) * t + n[2] * .2, yon, .92, 0, 0, 0]); } esik.push([a.x, a.y, b.x, b.y, n[0], n[2], L, kim + i]); } }
  for (const q of u) for (const i of [q[0], q[2], q[1]]) { bI.push(bT.length / 2); bP.push(p[i].x, h, p[i].y); bN.push(0, 1, 0); bU.push(0, 0, r, 0); bT.push(SESSIZ, h); }
  // Çatı: dört köşeli binada kiremit kırma çatı, ötekilerde düz teras; üstünde baca, su deposu, çanak
  { const kr1 = krJ(kim, 1), cx = p.reduce((t, q) => t + q.x, 0) / p.length, cz = p.reduce((t, q) => t + q.y, 0) / p.length; if (p.length === 4 && kr1 < .6 && kat && al < 420) { const g = p.map((q) => { const u = Math.hypot(q.x - cx, q.y - cz) || 1; return [q.x + (q.x - cx) / u * .42, h + .05, q.y + (q.y - cz) / u * .42]; }), k01 = p[0].distanceTo(p[1]), k12 = p[1].distanceTo(p[2]), t = k01 > k12 ? 0 : 1, uzun = Math.max(k01, k12), kisa = Math.min(k01, k12), yk = h + .05 + kisa * .24, G = (i) => g[(i + t) % 4], or = (a, b, f) => [a[0] + (b[0] - a[0]) * f, yk, a[2] + (b[2] - a[2]) * f], f = Math.min(.49, kisa / uzun / 2), o1 = or(G(0), G(3), .5), o2 = or(G(1), G(2), .5), m1 = or(o1, o2, f), m2 = or(o1, o2, 1 - f); for (const d of [[G(0), G(1), m2, m1], [G(1), G(2), m2], [G(2), G(3), m1, m2], [G(3), G(0), m1]]) { const A = new T.Vector3(...d[0]), nn = new T.Vector3(...d[1]).sub(A).cross(new T.Vector3(...d[2]).sub(A)).normalize(); if (nn.y < 0) { nn.negate(); d.reverse(); } yatay4(d, [nn.x, nn.y, nn.z], h, r); } if (krJ(kim, 51) < .7) bacalar.push([m1[0], yk - .5, m1[2], kr1 * 9, 1, 0, 0, 0]); }
    else if (kat && al > 60) { const q = u[0], x = (p[q[0]].x + p[q[1]].x + p[q[2]].x) / 3, z = (p[q[0]].y + p[q[1]].y + p[q[2]].y) / 3; if (krJ(kim, 53) < .6) depolar.push([x, h, z, kr1 * 20, 1, 0, 0, 0]); if (krJ(kim, 55) < .6) bacalar.push([(x + p[0].x) / 2, h, (z + p[0].y) / 2, kr1 * 9, 1, 0, 0, 0]); canaklar.push([(x + p[1].x * 3) / 4, h + .5, (z + p[1].y * 3) / 4, 2.6, 1.3, 0, 0, 0]); } }
  if (f >= 0) binaAda[f].push([b0, bT.length / 2, p[0].x, p[0].y]); }
// Yapılar 80 metrelik karelere bölünür: ekranda ve gölgede yalnız görünen kareler çizilir
{ const o = { position: new T.Float32BufferAttribute(bP, 3), yon: new T.BufferAttribute(new Int8Array(bT.length / 2 * 4).map((_, i) => i % 4 < 3 ? Math.round(bN[(i >> 2) * 3 + i % 4] * 127) : 0), 4, true), u: new T.Float32BufferAttribute(bU, 4), t: new T.Float32BufferAttribute(bT, 2) }, kar = new Map(); for (let i = 0; i < bI.length; i += 3) { const a = bI[i] * 3, k = Math.floor(bP[a] / 80) * 1000 + Math.floor(bP[a + 2] / 80); let l = kar.get(k); if (!l) kar.set(k, l = []); l.push(bI[i], bI[i + 1], bI[i + 2]); }
  binaE = new T.Group(); binaT = o.t; for (const l of kar.values()) { const g = new T.BufferGeometry(), kt = new T.Box3(), v = new T.Vector3(); for (const k in o) g.setAttribute(k, o[k]); g.setIndex(new T.Uint32BufferAttribute(l, 1)); for (const i of l) kt.expandByPoint(v.set(bP[i * 3], bP[i * 3 + 1], bP[i * 3 + 2])); g.boundingBox = kt; g.boundingSphere = kt.getBoundingSphere(new T.Sphere()); binaE.add(new T.Mesh(g, M.bina())); } dunya.add(binaE); }
esya.balkon.ver(balkonlar); for (const [k, l] of [['canak', canaklar], ['depo', depolar], ['baca', bacalar], ['tente', tenteler], ['tabela', tabelalar]]) esya[k].ver(l);
// Sokak telleri: karşılıklı binalar arasında sarkar, yerleri uydurmadır
{ const P = []; for (const k of kenar) { if (k.tur < 4 || k.tur === 8) continue; for (let s = 6; s < k.boy - 4; s += 9) { if (krJ(k.no * 7, s) > .72) continue; const [x, z, dx, dz] = yer(k, s), g = GEN[k.tur] / 2 + 1.4, y = 6.6 + krJ(s, k.no * 3) * 2.6, ka = (krJ(k.no, s * 3) - .5) * 9; for (let m = 0; m < 2; m++) { let o = null; for (let i = 0; i <= 8; i++) { const t = i / 8, e = (t * 2 - 1) * g, l = (t - .5) * ka, v = [x - dz * e + dx * l, y + m * .22 - (.5 + m * .12) * 4 * t * (1 - t), z + dx * e + dz * l]; if (o) P.push(...o, ...v); o = v; } } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); telE = new T.LineSegments(g, M.tel()); telE.frustumCulled = false; dunya.add(telE); } esya.klima.ver(klimalar);
// Duvar dibi: çöp torbası, konteyner, elektrik panosu; yerleri uydurmadır, yolun ortasına konmaz
{ const L0 = [], pano = [], hac = [], neon = []; isiklar = []; let isS = new Map(); const uzak = (x, z, u) => !isiklar.some((q) => Math.hypot(q.x - x, q.z - z) < u);
  // Yanan variller: zombilerden kalan mahallede tek sıcak ışık
  const ates = []; for (const k of kenar) { if (k.tur < 5 || k.tur === 8) continue; const g = GEN[k.tur] / 2; for (let s = 15; s < k.boy - 8; s += 23) { if (krJ(k.no * 5, s) > .75) continue; const yan = k.no % 2 ? 1 : -1, [x, z, dx, dz] = yer(k, s), o = (g - Math.max(.75, g * .27) - .1) * yan; if (!uzak(x - dz * o, z + dx * o, 30)) continue; ates.push(L0.length); L0.push(['varil', x - dz * o, .125, z + dx * o, s, 1, 0, 0]); isiklar.push({ x: x - dz * o, y: 1.55, z: z + dx * o, w: 16, r: 7.5, g: 2.9, b: .75, t: 2, id: s, no: ates.length - 1 }); } }
  for (const [ax, az, bx, bz, nx, nz, L, no] of esik) { const y = Math.atan2(nx, nz), tx = (bx - ax) / L, tz = (bz - az) / L;
    for (let s = 1.2; s < L - 1; s += 3.1) { const q = krJ(no, s * 3), x = ax + tx * s, z = az + tz * s, koy = (ad, dis, r, b = 1, yk = 0, re = 0, mi = 0) => L0.push([ad, x + nx * dis + tx * r, .125 + yk, z + nz * dis + tz * r, y + (q * 90 + r * 3) * (ad === 'cop' ? .1 : 1), b, re, mi]);
      if (q < .09) { koy('torba', .42, 0, 1.05); koy('torba', .38, .58, .9); if (q < .05) koy('torba', .92, .3, .8); } else if (q < .15) { koy('cop', .5, 0); if (q < .13) koy('torba', .5, .8); } else if (q < .175) pano.push([x + nx * .3, .12, z + nz * .3, y, 1, 0, 0, 0]); else if (q < .215) { koy('kasa', .45, 0, 1, 0, q * 40, .8); koy('kasa', .45, 0, 1, .255, q * 70, .8); if (q < .20) koy('kasa', .46, .03, 1, .51, q * 90, .8); koy('koli', .45, .6); } else if (q < .25) { koy('koli', .4, 0, 1.2); koy('koli', .42, .02, 1, .41); koy('koli', .95, .35); } else if (q < .285) { koy('sandalye', .6, 0, 1, 0, 0, 0); koy('sandalye', .7, .9, 1, 0, 0, 0); } }
    const h = krJ(no * 1.7, 11), mx = (ax + bx) / 2, mz = (az + bz) / 2; if (L > 4.5 && h < .34 && uzak(mx, mz, 34)) { const e = h < .17, py = e ? 3.75 : 4.5; (e ? hac : neon).push([mx, py, mz, y, 1, 0, 0, 0]); isiklar.push({ x: mx + nx * 1.15, y: py - (e ? 0 : .2), z: mz + nz * 1.15, w: 17, r: e ? .22 : 4.6, g: e ? 2.3 : .85, b: e ? 1.0 : .30, t: e ? 0 : 1, id: h * 99 }); } }
  // Sokağa dağılmış eşya: koşarken çarpınca savrulur
  for (const k of kenar) { if (k.tur === 3 || k.tur === 8) continue; for (let s = 11; s < k.boy - 6; s += 7) { const q = krJ(k.no + 3, s); if (q > .5) continue; const [x, z, dx, dz] = yer(k, s + q * 5), o = (krJ(s, k.no) - .5) * 3.2; L0.push([q < .2 ? 'koli' : q < .32 ? 'kasa' : q < .42 ? 'cop' : 'sandalye', x - dz * o, .125, z + dx * o, q * 60, 1, q * 30, q < .32 && q > .2 ? .8 : 0]); if (q < .12) L0.push(['koli', x - dz * o, .465, z + dx * o, q * 80, .85, 0, 0]); } }
  fizik.carpan = (q, i) => { const z = i > 0 && fizKisi[i]; if (z && !z.rag) Zombi.sars(z, z.x - q.x, z.z - q.z, .5); }; fizik.ver(L0); atesler = ates.map((i) => fizik.liste()[i]); esya.pano.ver(pano); esya.hac.ver(hac); esya.neon.ver(neon);
  // Çamaşır ipleri: dar sokakta karşılıklı iki bina arasına
  const ip = []; for (const k of kenar) { if (k.tur < 5 || k.tur === 8 || k.boy < 24) continue; for (let s = 13; s < k.boy - 6; s += 17) { if (krJ(k.no * 2 + 1, s) > .6) continue; const [x, z, dx, dz] = yer(k, s), u = [1, -1].map((t) => { const nx = -dz * t, nz = dx * t; let en = 9; for (const [ax, az, bx, bz] of esik) { if (Math.abs(ax - x) > 30 || Math.abs(az - z) > 30) continue; const ex = bx - ax, ez = bz - az, D = nx * ez - nz * ex; if (Math.abs(D) < 1e-6) continue; const a = ((ax - x) * ez - (az - z) * ex) / D, b = ((ax - x) * nz - (az - z) * nx) / D; if (a > 1 && a < en && b > 0 && b < 1) en = a; } return en; }); if (u[0] > 8.9 || u[1] > 8.9) continue; ip.push({ a: [x - dz * u[0], z + dx * u[0]], b: [x + dz * u[1], z - dx * u[1]], y: 5.7 + krJ(s, k.no) * 1.2, L: u[0] + u[1], kac: 3 + (krJ(s, 4) > .4), no: Math.floor(s + k.no) }); } } camasir.ver(ip); }

// Park etmiş arabalar (yarısı kaldırımda) ve park ağaçları; yerleri uydurmadır
arabaL.length = 0; { const ort = [], bet = [], tak = [], sim = []; for (const k of kenar) { const g = GEN[k.tur] / 2; if (g < 3.3) continue; const ic = g - Math.max(.75, g * .27); for (const yan of g > 4.6 ? [-1, 1] : [k.no % 2 ? 1 : -1]) for (let s = 9; s < k.boy - 9; s += 5.4) { const a = krJ(k.no * 3 + yan, s); if (a < .42) continue; const [x, z, dx, dz] = yer(k, s + a), o = (ic - .45) * yan; const y = Math.atan2(dx, dz) + (yan > 0 ? 0 : Math.PI) + (a - .7) * .08, q = krJ(k.no + 7, s * 5); if (q > .42) { const r = KASA[krJ(s * 3, k.no + 1) * KASA.length | 0], t = krJ(k.no + 11, s * 7), ters = krJ(s, k.no + 5) > .85 ? Math.PI : 0, p = [x - dz * o, .12, z + dx * o, y + ters]; if (t < .10) sim.push([p[0], .12, p[2], p[3], 1, 0, 0, 0]); else if (t < .22) tak.push([...p, 1, .90, 1, .46]); else arabaL.push([...p, 1, ...r]); } else if (q < .05) bet.push([x - dz * o, .12, z + dx * o, y + Math.PI / 2, 1, 0, 0, 0]); else ort.push([x - dz * o, .12, z + dx * o, y, .95 + q * .08, [.04, .08, .56, .1][krJ(s, k.no) * 4 | 0], q > .5 ? .2 : .03, 0]); } } esya.ortulu.ver(ort); esya.taksi.ver(tak); esya.simit.ver(sim); esya.beton.ver(bet);
  const t = []; for (const d of H.park) { const xs = d.map((q) => q[0]), zs = d.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); for (let x = x0; x < x1; x += 9) for (let z = z0; z < z1; z += 9) { const px = x + krJ(x - x0, z - z0) * 6, pz = z + krJ(z - z0 + 5, x - x0) * 6; let ic = false; for (let i = 0, j = d.length - 1; i < d.length; j = i++) if ((d[i][1] > pz) !== (d[j][1] > pz) && px < (d[j][0] - d[i][0]) * (pz - d[i][1]) / (d[j][1] - d[i][1]) + d[i][0]) ic = !ic; if (ic) t.push([px, 0, pz, px * 2, 1, -1, 0, 0]); } } esya.agac.ver(t); }

// Lambalar
const lP = [], lT = [], dr = []; for (const k of kenar) { k.lam = lT.length; for (let s = 13; s < k.boy; s += 26) { const [x, z, dx, dz] = yer(k, s), g = GEN[k.tur] / 2; const e = g - .3; dr.push([x - dz * e, .1, z + dx * e, Math.atan2(dx, dz), 1, -1, 0, 0]); isiklar.push({ x: x - dz * (e - 1.5), y: 6.1, z: z + dx * (e - 1.5), w: 21, r: 15, g: 8.2, b: 3.3, t: 3, j: lT.length, id: s }); lP.push(x - dz * (e - 1.5), 6.36, z + dx * (e - 1.5)); lT.push(SESSIZ); } k.lamN = lT.length - k.lam; }
esya.direk.ver(dr); esyaS = 0;
lamE = new T.Points(new T.BufferGeometry(), M.lamba()); lamE.renderOrder = 6;
lamE.geometry.setAttribute('position', new T.Float32BufferAttribute(lP, 3)); lamE.geometry.setAttribute('t', new T.Float32BufferAttribute(lT, 1)); lamE.frustumCulled = false; dunya.add(lamE);

yolT = yolE.geometry.attributes.t; adaA = adaE.geometry.attributes.t; binaA = binaT; lamA = lamE.geometry.attributes.t;
hedef = null; hatirla(); kapat(true); zom.forEach((z) => { z.var = false; dogur(z, true); }); olaySur(); hedefSec(); kucukCiz(); etiketS = 0;
}
const N = 60, KISI = insan.map((b, i) => Iskelet.suru(b, i % 4 ? N / 3 : 1, Gorsel.beden(i % 4 > 0))); KISI.forEach((k) => sahne.add(k.e)); // 0 erkek koşucu, 1-3 zombi bedenleri, 4 kadın koşucu
const ben = () => KISI[kisi === 'kadin' ? 4 : 0], oteki = () => KISI[kisi === 'kadin' ? 0 : 4];
const lekeC = document.createElement('canvas'); lekeC.width = lekeC.height = 64; { const c = lekeC.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
const golgeler = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0, map: new T.CanvasTexture(lekeC), transparent: true, opacity: .8, depthWrite: false }), N + 1); golgeler.frustumCulled = false; sahne.add(golgeler);
/* ---------- Durum ---------- */
const sen = { k: null, s: 0, y: 1, yon: 0, evre: 0, hiz: 0 };
let hedef = null, adimNo = 0, sure = 0, kamAci = null, esyaS = 0, kutla = 0, kM = [0, 0], etiketS = 0;
/* ---------- Yürü/koş planı: 12 hafta, haftada 3 koşu. Kaçırılan gün sayılmaz, plan kaldığı yerde bekler ---------- */
const PLAN = [[30, 120, 8], [60, 90, 8], [90, 120, 6], [120, 120, 5], [180, 90, 5], [240, 120, 4], [360, 120, 3], [480, 120, 2], [600, 120, 2], [1200, 0, 1], [1500, 0, 1], [1800, 0, 1]]; // koş sn, yürü sn, kaç kez
const PLANK = 'antrenman-1'; let prog = { h: 0, g: 0, yuru: false, kosu: 0, yol: 0, tur: 0, oturum: null }; try { Object.assign(prog, JSON.parse(localStorage.getItem(PLANK) || '{}')); } catch {}
const planKaydet = () => { try { localStorage.setItem(PLANK, JSON.stringify(prog)); } catch {} };
const diz = () => { if (prog.yuru) return [['Rahat yürü', 300], ['Yürü', 900], ['Soğu, yürü', 300]]; const [k, y, n] = PLAN[prog.h], d = [['Isın, yürü', 300]]; for (let i = 0; i < n; i++) { if (i) d.push(['Yürü', y]); d.push(['Hafif koş', k]); } return [...d, ['Soğu, yürü', 300]]; };
const planYazi = () => { if (prog.yuru) return '25 dakika yürüyüş'; const [k, y, n] = PLAN[prog.h]; return n > 1 ? `${n} kez ${sureYaz(k)} hafif koş, arada ${sureYaz(y)} yürü` : `${sureYaz(k)} hafif koş`; };
const planAdi = () => prog.yuru ? 'Yalnız yürüyüş' : `${prog.h + 1}. hafta, ${prog.g + 1}. koşu`;
let mola = false, dizi = diz(), serbest = false, gun = { yol: 0, sn: 0, kos: 0, yeni: 0, tur: 0, sokak: [] };
const SIRA = () => serbest ? ['Serbest', Infinity] : dizi[adimNo];
const Z0 = Zombi.kur(N, { kenar: () => kenar, kom: () => kom, mesafe: () => mesafe, sen: () => sen, konum: () => [X, Z], basladi: () => basladi, yer, gen: (k) => GEN[k.tur], engel: () => arabaY, adimBoyu: (z) => { const [A, B] = KISI[1 + zom.indexOf(z) % 3].klip; return A.yol + (B.yol - A.yol) * z.kar; },
  yig: (z) => { const u = Math.hypot(z.x - X, z.z - Z) || 1, g = z.sonuyor ? 1.1 : .5; if (u > 60) return; KISI[1 + zom.indexOf(z) % 3].yig(z, [(z.x - X) / u * g, -.2, (z.z - Z) / u * g], U.uZ.value); },
  bolum: () => serbest || prog.yuru ? ['serbest', gun.sn] : SIRA()[0] === 'Hafif koş' ? ['kos', sure] : ['sakin', sure] }), zom = Z0.zom, dogur = Z0.dogur;
const uzaklik = (x, z) => Math.hypot(x - X, z - Z);


/* ---------- Kayıt: açılan yerler yalnızca bu telefonda durur ---------- */
const KAYIT = 'bolge-acik-1'; let acik = { p: new Set(), f: new Set(), y: new Set() }; try { const v = JSON.parse(localStorage.getItem(KAYIT) || '{}'); acik = { p: new Set(v.p), f: new Set(v.f), y: new Set(v.y) }; } catch {}
const anahtar = (x, z) => Math.round((x + H.cx) / 2) + ',' + Math.round((z + H.cy) / 2), orta = (k, j) => { const p = yer(k, (j + .5) * k.boy / k.n); return anahtar(p[0], p[1]); };
let kayitS = 0; const kaydet = () => { if (kayitS) return; kayitS = setTimeout(() => { kayitS = 0; try { localStorage.setItem(KAYIT, JSON.stringify({ p: [...acik.p], f: [...acik.f], y: [...acik.y] })); } catch {} }, 1500); };
function hatirla() { // yeniden kurulan çevrede daha önce açılanlar
  for (const k of kenar) for (let j = 0; j < k.n; j++) if (acik.p.has(orta(k, j))) { k.yanik[j] = 1; k.acik++; isaretle(yolT, k.bas + j * 6, 6, 0, 0); }
  for (const k of kenar) if (acik.y.has(anahtar(...yer(k, k.boy / 2)))) isikYak(k, 0);
  const yeni = ada.filter((f) => acik.f.has(anahtar(...f.m))); if (yeni.length) temizle(yeni, true);
}
/* ---------- Kurallar ---------- */
const isaretle = (attr, i, n, c, v) => { for (let j = i; j < i + n; j++) attr.array[j * attr.itemSize + c] = v; attr.needsUpdate = true; };
const kalanBoy = (f) => f.k.reduce((t, k) => t + (k.temiz ? 0 : (k.n - k.acik) * k.boy / k.n), 0);
// Koşucudan bütün düğümlere en kolay yol; büyük caddeler uzak sayılır ki sakin sokaklar önce gelsin
const ZOR = { 3: 4, 4: 1.6 };
function kolayYol() {
  const d = new Map(), gel = new Map(), c = ZOR[sen.k.tur] || 1, y = [[sen.s * c, sen.k.a, null, null], [(sen.k.boy - sen.s) * c, sen.k.b, null, null]];
  while (y.length) { let e = 0; for (let i = 1; i < y.length; i++) if (y[i][0] < y[e][0]) e = i; const [u, n, o, k] = y[e]; y[e] = y.at(-1); y.pop(); if (d.has(n)) continue; d.set(n, u); gel.set(n, [o, k]); for (const j of kom[n]) { const q = kenar[j], m = otekiUc(q, n); if (!d.has(m)) y.push([u + q.boy * (ZOR[q.tur] || 1), m, n, q]); } } return { d, gel };
}
const hedefUc = (f, d) => f.k.includes(sen.k) ? 0 : Math.min(...f.k.flatMap((k) => [d.get(k.a) ?? 1e9, d.get(k.b) ?? 1e9]));
// Tur olmayan yerde (sahil, park) hedef düz bir yol parçasıdır: en yakın karanlık yoldan başlar, 300 metreye kadar düz sürer
function yolSec(d) {
  const uy = (k) => k.tur !== 3 && !k.temiz && k.acik < k.n; let b = null, bu = 1e9; for (const k of kenar) if (uy(k) && k.boy > 25) { const u = k === sen.k ? 0 : Math.min(d.get(k.a) ?? 1e9, d.get(k.b) ?? 1e9); if (u - Math.min(k.boy, 150) * .3 < bu) { bu = u - Math.min(k.boy, 150) * .3; b = k; } } if (!b || bu > 900) return null;
  const l = [b], uzat = (n, k) => { let L = l.reduce((t, q) => t + q.boy, 0); while (L < 300) { const a = cikis(k, n) + Math.PI; let en = null, ef = 1.1; for (const j of kom[n]) { const q = kenar[j]; if (l.includes(q) || !uy(q)) continue; const f = Math.abs(acFark(cikis(q, n), a)); if (f < ef) { ef = f; en = q; } } if (!en) return; l.push(en); L += en.boy; n = otekiUc(en, n); k = en; } };
  const [n0, n1] = b === sen.k ? (sen.y > 0 ? [b.b, b.a] : [b.a, b.b]) : (d.get(b.a) ?? 1e9) < (d.get(b.b) ?? 1e9) ? [b.b, b.a] : [b.a, b.b]; uzat(n0, b); uzat(n1, b); return { yol: true, k: l, dg: Math.max(0, bu) };
}
function hedefSec(sec) {
  if (hedef) for (const k of hedef.k) isaretle(yolT, k.bas, k.n * 6, 2, 0); rotaSil();
  hedef = null; if (!sen.k) return; let en = 1e9; const uc = sen.y > 0 ? sen.k.b : sen.k.a, { d } = kolayYol();
  for (const f of ada) if (!f.temiz && f.alan > 1300 && f.alan < 16000 && !f.k.some((k) => k.tur === 3)) { const dg = hedefUc(f, d); if (dg > 1200) continue; const komsu = f.k.some((k) => k.a === uc || k.b === uc), cad = f.k.reduce((t, k) => t + (k.tur === 4 ? k.boy : 0), 0), p = kalanBoy(f) + dg * 1.6 + cad * .8 - (komsu ? 120 : 0); if (p < en) { en = p; hedef = f; } }
  if (sen.k.tur === 8 || en > 700) { const y = yolSec(d); if (y && y.dg * 1.6 + 340 < en) hedef = y; }
  if (sec) hedef = sec;
  if (hedef) for (const k of hedef.k) isaretle(yolT, k.bas, k.n * 6, 2, 1); rotaYaz();
}
// Hedefe giden yol kesik beyaz çizgiyle gösterilir; rota.u hedefe kalan metre, rota.yon ilk gidilecek yön
let rota = { k: [], u: 0, yon: 0 }; const rotaSil = () => { for (const k of rota.k) isaretle(yolT, k.bas, k.n * 6, 2, hedef?.k.includes(k) ? 1 : 0); rota = { k: [], u: 0, yon: 0 }; };
function rotaYaz() {
  rotaSil(); if (!hedef || !sen.k || K.yolsuz || hedef.k.includes(sen.k)) return; const { d, gel } = kolayYol(); let n = null; for (const k of hedef.k) for (const m of [k.a, k.b]) if (d.has(m) && (n === null || d.get(m) < d.get(n))) n = m; if (n === null) return;
  const l = []; for (;;) { const [o, k] = gel.get(n); if (!k) break; l.unshift([k, n]); rota.u += k.boy; n = o; } const son = sen.k.a === n && (sen.k.b !== n || sen.s < sen.k.boy - sen.s) ? 0 : sen.k.boy; rota.u += Math.abs(son - sen.s); rota.k = [sen.k, ...l.map((q) => q[0])];
  const j = Math.min(sen.k.n - 1, sen.s / sen.k.boy * sen.k.n | 0), [b, m] = son ? [j, sen.k.n - j] : [0, j + 1]; isaretle(yolT, sen.k.bas + b * 6, m * 6, 2, 2); for (const [k] of l) isaretle(yolT, k.bas, k.n * 6, 2, 2);
  let kal = 18 - Math.abs(son - sen.s), p = kal <= 0 ? yer(sen.k, sen.s + Math.sign(son - sen.s) * 18) : H.dugum[n]; for (const [k, v] of l) { if (kal <= 0) break; p = yer(k, k.b === v ? kal : k.boy - kal); kal -= k.boy; } rota.yon = Math.atan2(p[1] - Z, p[0] - X);
}
const isikYak = (k, an) => { k.temiz = true; k.yanik.fill(1); k.acik = k.n; isaretle(yolT, k.bas, k.n * 6, 1, an); if (k.lamN) isaretle(lamA, k.lam, k.lamN, 0, an); };
// Baştan sona geçilen yaya yolu ile hedef gösterilen düz yol tur istemeden aydınlanır
function yolYak(k) { if (k.temiz) return; acik.y.add(anahtar(...yer(k, k.boy / 2))); isikYak(k, U.uZ.value + .1); for (const z of zom) if (z.var && z.k === k) z.sonuyor = true; kaydet(); }
function yolBitti() { const f = hedef; for (const k of f.k) yolYak(k); haber(`${yolYaz(f.k.reduce((t, k) => t + k.boy, 0))} yol aydınlandı`, 3200); Ses.aydinlik(); Ses.komut('yol'); Cihaz.titre(60); oranYaz(); hedefSec(); kucukCiz(); }
const neredeyse = (f) => { const u = kalanBoy(f); return u > 0 && u <= 12 && f.alan > 600 && f.k.reduce((t, k) => t + k.boy, 0) > 120; };
function kapat(sessiz) { // Aydınlanmış sokakların çevirdiği adaları bulur: dışarıdan karanlık sokaktan geçerek ulaşılamayanlar
  // Köşede kalan birkaç metre (GPS köşeyi keser, kesişmede minik kenarlar olur) turu açık bırakmasın
  for (const f of ada) if (!f.temiz && neredeyse(f)) for (const k of f.k) if (k.acik < k.n) { for (let j = 0; j < k.n; j++) if (!k.yanik[j]) isaretle(yolT, k.bas + j * 6, 6, 0, sessiz ? 0 : U.uZ.value); k.yanik.fill(1); k.acik = k.n; }
  const gor = new Set(), y = [], gec = ada.map(() => []);
  for (const k of kenar) if (k.acik < k.n && !k.temiz) { if (k.ada.length === 1) y.push(k.ada[0]); else if (k.ada.length === 2) { gec[k.ada[0]].push(k.ada[1]); gec[k.ada[1]].push(k.ada[0]); } }
  while (y.length) { const f = y.pop(); if (gor.has(f)) continue; gor.add(f); y.push(...gec[f]); }
  const yeni = ada.filter((f, i) => !f.temiz && !gor.has(i)); if (!yeni.length) return;
  temizle(yeni, sessiz);
}
function temizle(yeni, sessiz) {
  const an = (x, z) => sessiz ? 0 : U.uZ.value + .15 + uzaklik(x, z) / 55; let ev = 0;
  for (const f of yeni) { f.temiz = true; acik.f.add(anahtar(...f.m)); isaretle(adaA, f.i, f.n, 0, an(...f.m)); for (const [a, b, x, z] of binaAda[ada.indexOf(f)]) { ev++; isaretle(binaA, a, b - a, 0, an(x, z) + rnd(.7)); } }
  for (const k of kenar) if (!k.temiz && (k.ada.some((i) => ada[i].temiz) || (k.ic >= 0 && ada[k.ic].temiz))) { isikYak(k, an(...yer(k, k.boy / 2))); }
  kaydet(); if (sessiz) { oranYaz(); return; }
  gun.tur += yeni.length; prog.tur += yeni.length; planKaydet();
  let gitti = 0; for (const z of zom) if (z.var && z.k.temiz && !z.sonuyor) { z.sonuyor = true; gitti++; }
  { const b = yeni.reduce((a, f) => f.alan > a.alan ? f : a); kM = b.m; kutla = 3.6; }
  haber(`${ev} bina aydınlandı` + (gitti ? `, ${gitti} zombi dağıldı` : ''), 3200); Ses.aydinlik(); Ses.komut('tur'); Cihaz.titre(60);
  oranYaz(); hedefSec(); kucukCiz();
}
function oranYaz() { // hiç düşmeyen sayılar; harita kişiyle kaydığı için yüzde düşüyordu
  $('oran').textContent = acik.p.size ? `${prog.tur ? prog.tur + ' tur, ' : ''}${yolYaz(acik.p.size * 5)} sokak aydınlık` : 'Çevren karanlıkta';
}
let haberZ; const haber = (m, ms = 2600) => { $('haber').textContent = m; $('haber').classList.add('var'); clearTimeout(haberZ); haberZ = setTimeout(() => $('haber').classList.remove('var'), ms); };

// Zombiler için sokaklardan uzaklık (temiz sokağa giremezler)
let mesafe = []; function olc() { mesafe = kom.map(() => 1e9); if (!sen.k) return; const y = [[sen.s, sen.k.a], [sen.k.boy - sen.s, sen.k.b]]; while (y.length) { let e = 0; for (let i = 1; i < y.length; i++) if (y[i][0] < y[e][0]) e = i; const [d, n] = y.splice(e, 1)[0]; if (d >= mesafe[n] || d > 320) continue; mesafe[n] = d; for (const j of kom[n]) { const k = kenar[j]; if (!k.temiz) y.push([d + k.boy, otekiUc(k, n)]); } } }
function gec(k, s) { // koşucunun bastığı dilimi açar
  const j = Math.min(k.n - 1, Math.max(0, s / k.boy * k.n | 0)); if (k.yanik[j]) return; k.yanik[j] = 1; k.acik++; { const o = orta(k, j); if (!acik.p.has(o)) { acik.p.add(o); gun.yeni++; oranYaz(); } } kaydet(); isaretle(yolT, k.bas + j * 6, 6, 0, U.uZ.value); if (k.acik < k.n) { if (k.ada.some((i) => !ada[i].temiz && neredeyse(ada[i]))) kapat(); return; } if (k.tur === 8) yolYak(k); kapat(); if (hedef?.yol && hedef.k.every((q) => q.acik === q.n)) yolBitti();
}
function bakYon(dt, hareket) { if (!hareket) return; const p = yer(sen.k, sen.s), ileri = yer(sen.k, sen.s + sen.y * 6), h = Math.hypot(ileri[0] - p[0], ileri[1] - p[1]) > 1 ? Math.atan2(ileri[1] - p[1], ileri[0] - p[0]) : Math.atan2(p[3] * sen.y, p[2] * sen.y); sen.yon += acFark(h, sen.yon) * Math.min(1, dt * 8); }
function sayac(dt) { { const [A, B] = ben().klip; sen.kar = sikis((sen.hiz - 1.8) / .8, 0, 1); sen.evre += dt * sen.hiz / (A.yol + (B.yol - A.yol) * sen.kar); } if (sen.hiz < .4) return; ilerlet(dt); }
function ilerlet(dt) { // dt, ekran kapalıyken geçen dakikalar da olabilir
  if (mola) return; gun.sn += dt; if (serbest) return; const once = adimNo; sure += dt; if (SIRA()[0] === 'Hafif koş') gun.kos += Math.min(dt, SIRA()[1] - sure + dt);
  while (sure >= dizi[adimNo][1]) { sure -= dizi[adimNo][1]; if (adimNo === dizi.length - 1) { sure = 0; return bitir(); } adimNo++; if (dizi[adimNo][0] === 'Hafif koş') gun.kos += Math.min(sure, dizi[adimNo][1]); }
  if (adimNo === once) { const kl = SIRA()[1] - sure, sr = dizi[adimNo + 1]; if (kl <= 10 && kl + dt > 10 && sr?.[0] === 'Hafif koş') haber('10 saniye sonra hafif koş', 3500); return; } Cihaz.titre(120); const [ad] = SIRA(), k = ad === 'Hafif koş'; haber(k ? 'Şimdi hafif koş' : adimNo === dizi.length - 1 ? 'Son bölüm: yavaşça yürü' : prog.yuru ? 'Rahat temponda yürü' : 'Şimdi yürü, soluklan', 4000); Ses.ton(k); Ses.komut(k ? 'kos' : adimNo === dizi.length - 1 ? 'sogu' : prog.yuru ? 'rahat' : 'yuru');
}
/* ---------- Bitiş ---------- */
const oturumYaz = () => { prog.oturum = serbest ? null : { an: Date.now(), adimNo, sure, gun: { ...gun, sokak: [...new Set(gun.sokak)] } }; planKaydet(); };
function bitir() {
  const son = adimNo === dizi.length - 1, plan = !prog.yuru && son, [bh, bg] = [prog.h, prog.g]; serbest = true; prog.oturum = null; if (son) prog.kosu++;
  if (plan && ++prog.g > 2) { prog.g = 0; prog.h = Math.min(prog.h + 1, PLAN.length - 1); } planKaydet(); const dk = (s) => Math.max(1, Math.round(s / 60));
  $('bBas').textContent = plan && bh === PLAN.length - 1 && bg === 2 ? 'Yarım saat aralıksız. Plan tamam.' : plan && bg === 2 ? `${bh + 1}. hafta tamam` : 'Bugünlük bu kadar';
  $('bYol').textContent = yolYaz(gun.yol); $('bSn').textContent = dk(gun.sn) + ' dk'; $('bKos').textContent = gun.kos >= 30 ? dk(gun.kos) + ' dk' : '-'; $('bKosK').hidden = prog.yuru || gun.kos < 30;
  $('bAcik').textContent = [gun.tur && `${gun.tur} tur kapattın`, gun.yeni && `${yolYaz(Math.min(gun.yeni * 5, Math.max(gun.yol, 5)))} yeni yol aydınlattın`, olay.ozet()].filter(Boolean).join(', ') || 'Aydınlık sokaklarında yürüdün';
  $('bTop').textContent = `Şimdiye kadar: ${prog.tur ? prog.tur + ' tur, ' : ''}${yolYaz(prog.yol)} yürüyüş ve koşu`;
  $('bSira').textContent = `Sıradaki: ${planAdi()}. ${planYazi()}.`; $('bDin').hidden = prog.yuru; if (!prog.yuru && !son) $('bSira').textContent = `Bu koşu plana sayılmadı, sıradaki yine ${planAdi()}. ${planYazi()}.`;
  $('buyuk').hidden = true; $('bitis').hidden = false; $('bitis').scrollTop = 0; $('bBas').focus({ preventScroll: true }); duraklat = true; haritaTazele(); Ses.aydinlik(); Ses.komut('bitti');
}

/* ---------- Canlı konum: her ölçüm en olası sokağa oturtulur, koşucu oraya sokaktan gider ---------- */
const K = { rota: [], sonFix: null, dogruluk: null, durum: 'kapali', yolsuz: false, ham: null, hizlar: [], hizO: 0, hizS: 0, sonAn: 0, git: null, kuruyor: false, enlem: 41.01, boylam: 28.97, izle: null, pusula: null, arac: false };
function agUzaklik(sinir) { // koşucudan düğümlere en kısa yol; gelen: hangi kenardan
  const d = new Map(), gel = new Map(), y = [[sen.s, sen.k.a, null, null], [sen.k.boy - sen.s, sen.k.b, null, null]];
  while (y.length) { let e = 0; for (let i = 1; i < y.length; i++) if (y[i][0] < y[e][0]) e = i; const [u, n, o, k] = y.splice(e, 1)[0]; if (d.has(n) || u > sinir) continue; d.set(n, u); gel.set(n, [o, k]); for (const j of kom[n]) { const q = kenar[j], m = otekiUc(q, n); if (!d.has(m)) y.push([u + q.boy, m, n, q]); } } return { d, gel };
}
function enYakinYol(x, z, pay, ag, git) {
  let en = null; for (const k of kenar) { let e = null; for (let i = 1; i < k.p.length; i++) { const a = k.p[i - 1], b = k.p[i], dx = b[0] - a[0], dz = b[1] - a[1], t = sikis(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), u = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (!e || u < e.u) e = { u, s: k.s[i - 1] + (k.s[i] - k.s[i - 1]) * t }; }
    if (e.u > pay) continue; let ek = 0, net = 0, uc = null;
    if (ag) { if (k === sen.k) net = Math.abs(e.s - sen.s); else { const a = (ag.d.get(k.a) ?? 1e9) + e.s, b = (ag.d.get(k.b) ?? 1e9) + k.boy - e.s; net = Math.min(a, b); uc = a < b ? k.a : k.b; } ek = net > 1e8 ? 60 : Math.max(0, net - git) * .3; }
    if (!en || e.u + ek < en.p) en = { p: e.u + ek, u: e.u, k, s: e.s, net, uc }; } return en;
}
// Ekran kapalıyken (uygulama kabuğunda) çizim durur ama konum gelir: kişi, süre ve aydınlanan sokaklar her ölçümde ilerletilir
let arkaAn = 0; function konumGeldi(...a) { const an = a[4] ?? performance.now(), ara = arkaAn ? Math.min(15, (an - arkaAn) / 1000) : 0; konumIsle(...a); arkaAn = an; if (document.hidden && Cihaz.kabuk && basladi && sen.k) for (let t = 0; t < ara; t += .25) { U.uZ.value += .25; kos(.25); olay.adim(.25, sen.hiz > .4); } }
function konumIsle(en, boy, dog, hizC, an = performance.now()) {
  K.dogruluk = dog; K.enlem = en; K.boylam = boy; const m = Semt.metre(harita, en, boy);
  if (!H || Math.hypot(m[0] - H.cx, m[1] - H.cy) > 380) { cevreKur(m); if (!H) return; if (Math.hypot(m[0] - H.cx, m[1] - H.cy) > 600) return; }
  if (dog > 50) { K.durum = 'zayif'; return; } K.durum = 'var';
  { const o = K.hizlar.at(-1), ara = o ? (an - o[0]) / 1000 : 0; if (basladi && K.kapali && ara > 15) { const v = Math.hypot(m[0] - o[1], m[1] - o[2]) / ara; if (!mola && v > .5 && v < 5) { ilerlet(Math.min(ara, 2700)); haber('Ekran kapalıyken geçen süre eklendi', 3500); } } if (!document.hidden) K.kapali = false; }
  const x = m[0] - H.cx, z = m[1] - H.cy; K.hizlar.push([an, m[0], m[1]]); while (K.hizlar.length > 2 && K.hizlar[1][0] < an - 12000) K.hizlar.shift();
  const h0 = K.hizlar[0], gs = (an - h0[0]) / 1000, hizO = gs > 5 ? Math.hypot(m[0] - h0[1], m[1] - h0[2]) / gs : hizC || 0; const arac = gs > 5 && hizO > 7.5; if (arac && !K.arac) haber('Araçta gibisin, sokak açılmıyor', 4000); K.arac = arac;
  // Durma: son 12 saniyenin başı ile sonu arasındaki yer farkı titremeden küçükse kişi duruyordur
  { const l = K.hizlar, o = (a) => [1, 2].map((i) => a.reduce((t, q) => t + q[i], 0) / a.length); if (gs > 5 && l.length > 5) { const a = o(l.slice(0, 3)), b = o(l.slice(-3)); K.duruyor = Math.hypot(a[0] - b[0], a[1] - b[1]) < sikis(dog * .5, 3.5, 6); } }
  K.hizO = arac || K.duruyor || hizO < .5 ? 0 : hizO; K.hizS = 0;
  // Yürünen mesafe: 20 saniyede bir, son ölçümlerin ortalaması arasındaki düz uzaklık. Her ölçümü toplamak GPS titremesi yüzünden yolu yarı yarıya şişiriyordu
  if (basladi) { const l = K.hizlar.slice(-5), o = [an, ...[1, 2].map((i) => l.reduce((t, q) => t + q[i], 0) / l.length)]; if (!K.yolN) K.yolN = o; else if (an - K.yolN[0] >= 20000) { const u = Math.hypot(o[1] - K.yolN[1], o[2] - K.yolN[2]), v = u / (an - K.yolN[0]) * 1000; if (u > 8 && v < 7.5) { gun.yol += u; prog.yol += u; } if (u > 8) K.yolN = o; else K.yolN[0] = an; } }
  E.hiz = K.arac || K.duruyor ? 0 : Math.max(.5, hizC > .3 && hizC < 7 ? hizC * .65 + Math.min(hizO, 7) * .35 : Math.min(hizO, 7)) * (gs > 5 ? 1 : .6);
  K.ham = [x, z]; const uzak = Math.hypot(x - X, z - Z); if (!sen.k || K.arac || (uzak > 220 && !E.var_())) { E.sil(); return isinla(x, z, dog); }
  E.olc(x, z, dog, K.sonOlc ? sikis((an - K.sonOlc) / 1000, .2, 5) : 1); K.sonOlc = an;
  if (E.serbest) { K.git = E.yum; if (!K.yolsuz) { K.yolsuz = true; K.rota.length = 0; rotaSil(); } } else if (K.yolsuz) { K.yolsuz = false; const e = enYakinYol(X, Z, 1e9); sen.k = e.k; sen.s = e.s; if (e.u > 4) gecis(); }
}
// Saniyede bir: olası yürüyenler ilerler, en kalabalık yer hedef olur, karakter oraya sokaktan yürür
function esleAdim() {
  if (!E.var_() || K.yolsuz) return; E.adim(1); const h = E.sec(); if (!h) return; K.rota.length = 0;
  const ag = agUzaklik(120), a = (ag.d.get(h.k.a) ?? 1e9) + h.s, b = (ag.d.get(h.k.b) ?? 1e9) + h.k.boy - h.s, ayni = h.k === sen.k, net = ayni ? Math.abs(h.s - sen.s) : Math.min(a, b), duz = Math.hypot(h.x - X, h.z - Z);
  const ilkUc = () => { let n = a < b ? h.k.a : h.k.b; for (;;) { const [q] = ag.gel.get(n); if (q === null) return n; n = q; } }, yonu = ayni ? Math.sign(h.s - sen.s) : net > 1e8 ? 0 : ilkUc() === sen.k.b && !(sen.k.a === sen.k.b && sen.s < sen.k.boy / 2) ? 1 : -1, geri = yonu && yonu !== sen.y;
  // Hedef biraz geride kaldıysa dönülmez, beklenir; gerçekten geri dönüldüyse kalabalığın yönü de dönmüştür
  if (geri && net < 14 && !(ayni && h.yon * sen.y < -.4 && E.hiz > .3)) return;
  // Kavşakta hangi sokağa girildiği henüz belli değilse köşede yavaşlanır, yanlış sokağa dalınmaz
  if (!ayni && !geri && net < 40 && h.dal < .62 && (K.bek = (K.bek || 0) + 1) < 6) { K.rota.push([sen.k, yonu > 0 ? sen.k.boy : 0]); return; } K.bek = 0;
  if (net > 90 || (net > 1e8 && duz > 5) || (geri && !ayni && net > 9) || net > duz * 3 + 30) { sen.k = h.k; sen.s = h.s; if (h.yon) sen.y = Math.sign(h.yon); const p = yer(h.k, h.s); if (duz > 4) gecis(); X = p[0]; Z = p[1]; return; }
  if (ayni) K.rota.push([sen.k, h.s]); else { const y = []; let n = a < b ? h.k.a : h.k.b; const uc = n; for (;;) { const [q, k] = ag.gel.get(n); if (!k) break; y.unshift([k, k.a === q ? 0 : k.boy, k.a === q ? k.boy : 0]); n = q; } K.rota.push([sen.k, yonu > 0 ? sen.k.boy : 0], ...y.map(([k, c, e]) => [k, e, c]), [h.k, h.s, h.k.a === uc ? 0 : h.k.boy]); }
}
// Yer düzeltmesi: karakter yanlış sokaktaysa ekran kısa bir an kararır, bina içinden geçirilmez
let gecS = 0; const gecis = () => { if (basladi) gecS = .5; kamAci = null; };
function isinla(x, z, dog = 10, yon = null) { K.rota.length = 0; if (H) E.bas(x, z, dog, yon); const e = enYakinYol(x, z, 45); if (!e) { K.yolsuz = E.serbest = true; const u = enYakinYol(x, z, 1e9); if (u) { sen.k = u.k; sen.s = u.s; } K.git = [x, z]; if (Math.hypot(x - X, z - Z) > 60) { X = x; Z = z; } rotaSil(); return; } K.yolsuz = false; sen.k = e.k; sen.s = e.s; const p = yer(e.k, e.s); X = p[0]; Z = p[1]; if (!hedef) hedefSec(); else rotaYaz(); }
function kos(dt) {
  K.hizS += dt; if ((K.esS = (K.esS || 0) + dt) >= 1) { K.esS -= 1; if (K.hizS > 7) E.hiz = 0; esleAdim(); } if (!sen.k || K.yolsuz) { // yakında yol yok: kişi ölçülen konuma doğru süzülür, süre ve mesafe işlemeye devam eder
    const h = K.hizS < 8 ? K.hizO : 0; sen.hiz += (h - sen.hiz) * Math.min(1, dt * 2); if (K.git) { const dx = K.git[0] - X, dz = K.git[1] - Z, q = Math.min(1, dt * .9); if (h && Math.hypot(dx, dz) > 2) sen.yon += acFark(Math.atan2(dz, dx), sen.yon) * Math.min(1, dt * 3); X += dx * q; Z += dz * q; }  sayac(dt); return; }
  let kalan = 0, s = sen.s; K.rota.forEach(([, hs, bs], i) => { kalan += Math.abs(hs - (i ? bs : s)); });
  const vt = E.hiz, v = kalan > .05 ? sikis(vt + (kalan - vt * 1.1) * .55, vt * .45 + .1, 14) : 0; sen.hiz += (Math.max(Math.min(v, 6), K.hizS < 5 ? Math.min(vt, 6) * .9 : 0) - sen.hiz) * Math.min(1, dt * 2); let yol = Math.min(kalan, v * dt); 
  while (K.rota.length && (yol > 0 || Math.abs(K.rota[0][1] - sen.s) < .01)) { const [k, hs] = K.rota[0], f = hs - sen.s, a = Math.min(Math.abs(f), yol, 2); if (Math.abs(f) > .01) sen.y = f > 0 ? 1 : -1; if (sen.k !== k) break; sen.s += a * Math.sign(f); yol -= a;  if (basladi && !K.arac && a > 0) gec(k, sen.s);
    if (Math.abs(hs - sen.s) < .011) { sen.s = hs; K.rota.shift(); const q = K.rota[0]; if (q) { sen.k = q[0]; sen.s = q[2]; if (q[1] !== q[2]) sen.y = q[1] > q[2] ? 1 : -1; } } }
  if (sen.k !== K.k0) { K.k0 = sen.k; if (hedef && !hedef.k.includes(sen.k) && !hedef.k.some((q) => [q.a, q.b].includes(sen.k.a) || [q.a, q.b].includes(sen.k.b))) hedefSec(); else rotaYaz(); if (basladi) gun.sokak.push(sen.k.ad || (sen.k.tur === 8 ? 'Yaya yolu' : '')); }
  const p = yer(sen.k, sen.s); X = p[0]; Z = p[1]; bakYon(dt, v > 0); if (v === 0 && K.pusula !== null) sen.yon += acFark(K.pusula, sen.yon) * Math.min(1, dt * 3); sayac(dt);
}
const E = Esle.kur({ kenar: () => kenar, kom: () => kom, yer, cikis, istek: (k) => (hedef?.k.includes(k) && !k.temiz) || rota.k.includes(k), parkta: (x, z) => H.park.some((d) => Semt.icinde([x, z], d)), icinde: (x, z) => H.bina.some((b) => Semt.icinde([x, z], b.d)) });
let harita = null; async function cevreKur(m) { // 380 metrede bir çevreyi yeniden kurar
  if (K.kuruyor) return; K.kuruyor = true; try { const h = await Semt.cevre(harita, m[0], m[1]); const eski = H, px = X, pz = Z; if (!h.kenar.length) { K.durum = 'disarda'; return; }
    sen.k = null; K.rota.length = 0; E.sil(); K.yolsuz = false; kur(h); if (eski) { X = px + eski.cx - h.cx; Z = pz + eski.cy - h.cy; } isinla(eski ? X : 0, eski ? Z : 0, eski ? 5 : K.dogruluk || 10, eski ? sen.yon : null); hedefSec(); kamera.x = kamera.z = 0; } finally { K.kuruyor = false; } }
const konumAc = () => Cihaz.konum((en, boy, dog, hiz) => konumGeldi(en, boy, dog, hiz), () => { K.durum = 'zayif'; });
const pusulaOl = (e) => { const d = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null); if (d !== null && d !== undefined && !Number.isNaN(d)) K.pusula = d * Math.PI / 180 - Math.PI / 2; };
async function pusulaAc() { try { await window.DeviceOrientationEvent?.requestPermission?.(); } catch {} addEventListener('deviceorientation', pusulaOl); addEventListener('deviceorientationabsolute', pusulaOl); }
const duzen = () => { const s = document.documentElement.style, b = document.body.classList; b.toggle('iri', $('olcu').offsetHeight > 24); if (!basladi) return; s.setProperty('--alt', document.querySelector('footer').offsetHeight + 'px'); s.setProperty('--ust', document.querySelector('header').offsetHeight + 'px'); }; addEventListener('resize', () => duzen());
const uyanik = () => Cihaz.uyanik(basladi);


/* ---------- Olaylar: yer işareti, haritadaki nokta ve bitişteki ödül ---------- */
const isaret = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3)), M.isaret()); isaret.frustumCulled = false; isaret.renderOrder = 8; isaret.visible = false; sahne.add(isaret);
const olay = Olay.kur({ kenar: () => kenar, sen: () => sen, konum: () => [X, Z], ag: agUzaklik, yer, gen: (k) => GEN[k.tur],
  basla(q, t) { olayM = [q.x + H.cx, q.z + H.cy]; isaret.position.set(q.x, t.yuk, q.z); isaret.geometry.attributes.position.setXYZ(0, q.x, t.yuk, q.z); isaret.geometry.attributes.position.needsUpdate = true; isaret.position.set(0, 0, 0); U.uIr.value.setRGB(...t.renk); isaret.visible = true; haber(t.ad, 4500); Ses.haber(); esya.olay.ver(q.tur === 'pano' ? [[q.x, .12, q.z, Math.atan2(q.dz * q.yan, -q.dx * q.yan) + Math.PI / 2, 1.15, 0, 0, 0]] : []); esyaS = 0;
    if (q.tur === 'konuk') { const z = zom.find((o) => o.var && !o.av && uzaklik(o.x, o.z) > 80) || zom[0]; Object.assign(z, { k: q.k, s: q.s, var: true, konuk: true, av: false, sonuyor: false, yok: 0, ser: .55 * q.yan, x: q.x, z: q.z, git: 0, dur: 0, boy: 1, hiz: 1, kar: 0, evre: 0, aci: 0, y: 1 }); q.z0 = z; } },
  bitir(q, t, n) { isaret.visible = false; haber(t.bitti(n), 4500); Ses.aydinlik(); Cihaz.titre(60); if (q.z0) { q.z0.konuk = false; q.z0.sonuyor = true; }
    if (q.tur === 'pano') for (const l of binaAda) for (const [a, b, x, z] of l) if (Math.hypot(x - q.x, z - q.z) < 45) for (let j = a; j < b; j++) if (binaA.array[j * 2] > U.uZ.value) { binaA.array[j * 2] = U.uZ.value + Math.hypot(x - q.x, z - q.z) / 30; binaA.needsUpdate = true; }
    if (q.tur === 'pano') esya.olay.ver([]); oranYaz(); } });
// Harita kayınca etkin olay kaybolmaz: aynı yer yeni haritada bulunur
let yakS = 40, olayM = null; function olaySur() { const q = olay.su, e = olayM; olay.su = null; olayM = null; if (!q || !e) return; const x = e[0] - H.cx, z = e[1] - H.cy, y = enYakinYol(x, z, 14); if (!y) return; Object.assign(q, { x, z, k: y.k, s: y.s, u: 0 }); olay.su = q; isaret.geometry.attributes.position.setXYZ(0, x, Olay.TUR[q.tur].yuk, z); isaret.geometry.attributes.position.needsUpdate = true; olayM = e; if (q.tur === 'pano') esya.olay.ver([[x, .12, z, 0, 1.15, 0, 0, 0]]); if (q.tur === 'konuk') { const o = zom[0]; Object.assign(o, { k: y.k, s: y.s, var: true, konuk: true, av: false, sonuyor: false, x, z, dur: 0 }); q.z0 = o; } }
const isaretci = () => { if (isaret.visible && !olay.su) isaret.visible = false; };

const Ses = SesKur({ basladi: () => basladi, kos: () => SIRA()[0] === 'Hafif koş' });

/* ---------- Mahalle haritası ---------- */
const altlik = document.createElement('canvas');
function haritaCiz(c, boy, tam) {
  const r = H.R + 10, m = boy / 2 / r, P = (x) => (x + r) * m; c.fillStyle = '#0d1413'; c.fillRect(0, 0, boy, boy);
  const yol = (d) => { for (let i = 0; i < d.length; i++) c[i ? 'lineTo' : 'moveTo'](P(d[i][0]), P(d[i][1])); };
  for (const f of ada) if (f.temiz) { c.beginPath(); yol(f.d); c.fillStyle = '#c98440'; c.fill(); }
  c.lineCap = 'round'; for (const k of kenar) { c.beginPath(); yol(k.p); c.strokeStyle = k.temiz ? '#ffd9a6' : k.acik ? '#e59a4e' : '#4d5a57'; c.lineWidth = (k.temiz || k.acik ? 7 : 5) * m * (tam ? 1.2 : 2.2); c.stroke(); }
  if (hedef) { c.strokeStyle = '#fff'; c.lineWidth = (tam ? 7 : 10) * m; for (const k of hedef.k) { c.beginPath(); yol(k.p); c.stroke(); } c.setLineDash([14 * m, 16 * m]); for (const k of rota.k) if (!hedef.k.includes(k)) { c.beginPath(); yol(k.p); c.stroke(); } c.setLineDash([]); }
  if (tam && olay.su) { c.beginPath(); c.arc(P(olay.su.x), P(olay.su.z), 9 * m, 0, 7); c.fillStyle = '#9fdcff'; c.fill(); }
  if (tam) { c.save(); c.translate(P(X), P(Z)); c.rotate(sen.yon + Math.PI / 2); c.scale(boy / 340, boy / 340); c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.fillStyle = '#5fc9e8'; c.strokeStyle = '#0d1413'; c.lineWidth = 3; c.stroke(); c.fill(); c.restore(); }
}
function kucukCiz() { altlik.width = altlik.height = 640; haritaCiz(altlik.getContext('2d'), 640); }
function kucuk() { if (!H) return; const c = $('kucuk').getContext('2d'), m = 320 / (H.R + 10), b = 150 * m; c.save(); c.fillStyle = '#0d1413'; c.fillRect(0, 0, 192, 192); c.translate(96, 96); c.rotate(-sen.yon - Math.PI / 2); c.scale(96 / b, 96 / b); c.drawImage(altlik, -(X + H.R + 10) * m, -(Z + H.R + 10) * m); if (olay.su) { let a = (olay.su.x - X) * m, e = (olay.su.z - Z) * m, u = Math.hypot(a, e), s = Math.min(1, b * .84 / (u || 1)); c.beginPath(); c.arc(a * s, e * s, b * .1, 0, 7); c.fillStyle = '#9fdcff'; c.fill(); } c.restore(); c.fillStyle = '#5fc9e8'; c.beginPath(); c.moveTo(96, 80); c.lineTo(107, 108); c.lineTo(96, 101); c.lineTo(85, 108); c.fill(); }

/* ---------- Dokunma: bir parmak haritayı kaydırır, iki parmak yakınlaştırıp döndürür ---------- */
const sah = $('sahne'), v3 = new T.Vector3(), kamera = { x: 0, z: 0, y: 1, a: 0, son: -1e9, hedef: 0 }, par = new Map(); let cift = null, bas0 = null;
const zemine = (px, py) => { v3.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, .5).unproject(kam).sub(kam.position); const t = -kam.position.y / v3.y; return t > 0 && t < 1500 ? [kam.position.x + v3.x * t, kam.position.z + v3.z * t] : null; };
const ikili = () => { const [a, b] = [...par.values()]; return { u: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; };
sah.addEventListener('pointerdown', (e) => { if (!basladi) return; try { sah.setPointerCapture(e.pointerId); } catch {} par.set(e.pointerId, { x: e.clientX, y: e.clientY }); kamera.hedef = 0; bas0 = par.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; if (par.size === 2) { cift = { ...ikili(), y0: kamera.y, a0: kamera.a }; } });
sah.addEventListener('pointermove', (e) => { const p = par.get(e.pointerId); if (!p) return; const o = { ...p }; p.x = e.clientX; p.y = e.clientY;
  if (par.size === 2 && cift) { const i = ikili(); kamera.y = sikis(cift.y0 * cift.u / Math.max(20, i.u), .7, 6); kamera.a = cift.a0 - acFark(i.a, cift.a); kamera.son = performance.now(); return; }
  if (par.size > 1) return;   if (bas0 && Math.hypot(p.x - bas0.x, p.y - bas0.y) < 9) return; bas0 = null; const a = zemine(o.x, o.y), b = zemine(p.x, p.y); if (a && b) { kamera.x = sikis(kamera.x + a[0] - b[0], -450, 450); kamera.z = sikis(kamera.z + a[1] - b[1], -450, 450); kamera.son = performance.now(); } });
const birak = (e) => { if (!par.delete(e.pointerId)) return; if (par.size < 2) cift = null; if (!par.size) bas0 = null; };
sah.addEventListener('pointerup', birak); sah.addEventListener('pointercancel', birak); addEventListener('contextmenu', (e) => e.preventDefault());
sah.addEventListener('wheel', (e) => { e.preventDefault(); kamera.y = sikis(kamera.y * Math.exp(e.deltaY * .001), .7, 6); kamera.son = performance.now(); }, { passive: false });
const donBana = () => { kamera.x = kamera.z = kamera.a = 0; kamera.hedef = 1; kamera.son = -1e9; }; $('bana').onclick = donBana; $('kus').onclick = () => { kamera.hedef = kamera.y > 1.6 ? 1 : 3; };
const SES_K = 'ses-1'; const sesSec = (n) => { for (let i = 0; i < 3 && Ses.kip() !== n; i++) Ses.degis(); try { localStorage.setItem(SES_K, n); } catch {} for (const e of document.querySelectorAll('[data-ses]')) e.setAttribute('aria-pressed', +e.dataset.ses === n); }; for (const e of document.querySelectorAll('[data-ses]')) e.onclick = () => sesSec(+e.dataset.ses); { let n = 0; try { n = +localStorage.getItem(SES_K) || 0; } catch {} sesSec(n % 3); }
let duraklat = false; // harita ya da bitiş ekranı açıkken yalnız çizim durur, konum ve süre işler
function haritaTazele() { if (!H) return; const c = $('bitis').hidden ? $('tam') : $('bTam'), b = Math.round(c.clientWidth * Math.min(2, devicePixelRatio)); if (c.width !== b) c.width = c.height = b; haritaCiz(c.getContext('2d'), b, true); }
$('mini').onclick = () => { if (!H) return; duraklat = true; $('buyuk').hidden = false; haritaTazele(); $('ozet').textContent = $('oran').textContent; $('rSira').hidden = !hedef; $('rOlay').hidden = !olay.su; $('kapat').focus({ preventScroll: true }); };
/* ---------- Alttan açılan menü: duraklat, bitirme onayı, plan, ayarlar. Aynı anda tek yaprak açıktır ---------- */
const PARCA = { mola: ['yMola', 'yAyar', 'bit'], onay: ['yOnay'], bastan: ['yBastan'], plan: ['yPlan', 'yKapat'], ayar: ['yAyar', 'yNasil', 'yKapat'] }; let yaprak = null, geriOdak = null;
const kalanDk = () => Math.max(1, Math.round((dizi.slice(adimNo).reduce((t, q) => t + q[1], 0) - sure) / 60));
const yaprakAc = (ad) => { if (!yaprak) geriOdak = document.activeElement; yaprak = ad; for (const i of ['yMola', 'yPlan', 'yAyar', 'yNasil', 'bit', 'yOnay', 'yBastan', 'yKapat']) $(i).hidden = !PARCA[ad].includes(i); if (serbest) $('bit').hidden = true;
  const dkS = Math.round(gun.sn / 60); $('yBas').textContent = { mola: 'Mola', onay: 'Koşuyu bitireyim mi?', bastan: 'Baştan başlatayım mı?', plan: prog.yuru ? 'Yalnız yürüyüş' : planAdi(), ayar: 'Ayarlar' }[ad];
  $('yYazi').textContent = { mola: 'Süre durdu, zombiler bekliyor. İstediğin kadar dinlen.', onay: `${dkS ? dkS + ' dakikadır yoldasın. ' : ''}Aydınlattığın sokaklar kalır, ama bu koşu plana sayılmaz. Sonra baştan başlarsın.`, bastan: `Yarım kalan koşunun ${kalanDk()} dakikası duruyor. Baştan başlarsan bu silinir, aydınlattığın sokaklar kalır.`, plan: planOzet(), ayar: '' }[ad]; $('yYazi').hidden = !$('yYazi').textContent; $('yaprak').hidden = false; $('yaprak').scrollTop = 0; $('yBas').focus({ preventScroll: true }); };
const yaprakKapat = () => { yaprak = null; $('yaprak').hidden = true; if (mola) { mola = false; duraklat = false; } geriOdak?.focus?.({ preventScroll: true }); };
const molaVer = () => { if (!basladi || mola) return; mola = true; duraklat = true; oturumYaz(); yaprakAc('mola'); };
$('mola').onclick = molaVer; $('devam').onclick = $('yKapat').onclick = $('vazgec').onclick = yaprakKapat; $('bit').onclick = () => yaprakAc('onay'); $('bitEvet').onclick = () => { yaprakKapat(); bitir(); }; $('planAc').onclick = () => yaprakAc('plan'); $('ayarAc').onclick = () => yaprakAc('ayar');
// Geri tuşu ya da kenardan kaydırma koşuyu kapatmaz: açık ekranı kapatır, yoksa mola verir
const geriKur = () => { try { history.pushState({ oyun: 1 }, ''); } catch {} }; addEventListener('popstate', () => { if (!basladi) { if (yaprak) yaprakKapat(); return; } geriKur(); if (yaprak) yaprakKapat(); else if (!$('buyuk').hidden) $('kapat').onclick(); else if ($('bitis').hidden) molaVer(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (yaprak) yaprakKapat(); else if (!$('buyuk').hidden) $('kapat').onclick(); } if (e.key === 'Tab' && !yaprak && !$('buyuk').hidden) { e.preventDefault(); $('kapat').focus(); } if (e.key === 'Tab' && yaprak) { const l = [...$('yaprak').querySelectorAll('button:not(:disabled),a')].filter((q) => q.offsetParent), i = l.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === l.length - 1) { e.preventDefault(); l.at(e.shiftKey ? -1 : 0).focus(); } } });
$('surdur').onclick = () => { $('bitis').hidden = true; duraklat = false; hedefSec(); };
$('anaya').onclick = () => { basladi = false; serbest = false; surer = false; adimNo = 0; sure = 0; gun = { yol: 0, sn: 0, kos: 0, yeni: 0, tur: 0, sokak: [] }; olay.sifirla(); prog.oturum = null; planKaydet(); planCiz(); $('bitis').hidden = true; duraklat = false; donBana(); document.body.classList.remove('oyunda'); $('giris').hidden = false; $('giris').scrollTop = 0; $('gBas').textContent = 'Mahallen seni bekliyor.'; $('gYazi').textContent = $('oran').textContent + '.'; $('basla').disabled = false; $('basla').textContent = 'Başla'; uyanik(); };
$('kapat').onclick = () => { $('buyuk').hidden = true; duraklat = false; $('mini').focus({ preventScroll: true }); };
document.addEventListener('visibilitychange', () => { Ses.dur(document.hidden && !Cihaz.kabuk); if (document.hidden) { K.kapali = true; if (basladi) oturumYaz(); } uyanik(); });
const soyle = (m) => { $('uyari').textContent = m; $('uyari').hidden = !m; };
let konumVar = false; async function basla() {
  soyle(''); $('basla').disabled = true; Ses.ac(); const pu = pusulaAc(); $('basla').textContent = 'Konumun aranıyor'; const t = setTimeout(() => soyle('Konum gecikiyor. Açık havada ya da pencere önünde bekle.'), 9000);
  try { if (!konumVar) await konumAc(); konumVar = true; await pu; for (let i = 0; i < 100 && (!H || K.kuruyor); i++) await new Promise((r) => setTimeout(r, 100));
    if (!H || !sen.k) throw new Error(K.durum === 'disarda' ? 'Oyun şimdilik yalnız İstanbul sokaklarında oynanıyor. Bulunduğun yer haritada yok. İstanbul’daysan bir sokağa yaklaşıp yeniden dene.' : 'Çevren hazırlanamadı, yeniden dene.');
    soyle(''); basladi = true; geriKur(); $('giris').hidden = true; document.body.classList.add('oyunda'); duzen(); uyanik(); if (!surer) { prog.oturum = null; planKaydet(); } $('kus').hidden = false; haber(hedef ? 'Yürümeye başla, beyaz çizgiyi izle' : 'Yürümeye başla', 4500); if (hedef) Ses.komut('basla'); yakS = 40; sen.yon = Math.atan2(...yer(sen.k, sen.s).slice(2).reverse());
  } catch (e) { soyle(e.message); $('basla').disabled = false; $('basla').textContent = 'Yeniden dene'; } finally { clearTimeout(t); }
}
$('basla').onclick = basla; if (Cihaz.kabuk) $('ekranN').textContent = 'Ekranı kilitleyebilirsin, koşun sürer.';
// Giriş ekranındaki plan satırı. Yarım kalan koşu üç saat içinde kaldığı yerden sürer
let surer = false; const seritCiz = (e) => { e.replaceChildren(...dizi.map(([ad, sn]) => { const q = document.createElement('i'); q.style.flexGrow = sn; if (ad === 'Hafif koş') q.className = 'k'; q.appendChild(document.createElement('u')); return q; })); };
const topDk = () => Math.round(dizi.reduce((t, d) => t + d[1], 0) / 60), planOzet = () => `${planYazi()}. Isınma ve soğumayla ${topDk()} dakika.`;
const planCiz = () => { dizi = diz(); $('pAdi').textContent = `${planAdi()}, ${topDk()} dakika`; $('pYazi').textContent = planYazi(); seritCiz($('pSerit')); seritCiz($('serit')); seritCiz($('yPlanS')); $('pGeri').disabled = prog.yuru || !prog.h; $('pIleri').disabled = prog.yuru || prog.h === PLAN.length - 1; $('pYuru').setAttribute('aria-pressed', !!prog.yuru); $('pKos').setAttribute('aria-pressed', !prog.yuru); if (surer) { $('pAdi').textContent = `${planAdi()}, ${kalanDk()} dakika kaldı`; $('pYazi').textContent = `Sıradaki bölüm: ${dizi[adimNo][0].toLocaleLowerCase('tr')}`; const l = $('pSerit').children; for (let i = 0; i < l.length; i++) l[i].firstChild.style.width = i < adimNo ? '100%' : i === adimNo ? (sure / dizi[i][1] * 100).toFixed(1) + '%' : '0'; } $('planAc').hidden = surer; $('bastan').hidden = !surer; if (yaprak === 'plan') { $('yBas').textContent = planAdi(); $('yYazi').textContent = planOzet(); } };
const hafta = (d) => { prog.gs = { ...prog.gs, [prog.h]: prog.g }; prog.h = sikis(prog.h + d, 0, PLAN.length - 1); prog.g = prog.gs[prog.h] || 0; planKaydet(); planCiz(); }; // haftalar arasında gezmek yapılan koşuları silmez
$('pGeri').onclick = () => hafta(-1); $('pIleri').onclick = () => hafta(1); const tur = (v) => { prog.yuru = v; planKaydet(); planCiz(); }; $('pYuru').onclick = () => tur(true); $('pKos').onclick = () => tur(false);
{ const o = prog.oturum; dizi = diz(); if (o && Date.now() - o.an < 108e5 && o.adimNo < dizi.length && (o.adimNo || o.sure > 60)) { surer = true; adimNo = o.adimNo; sure = o.sure; gun = o.gun; } } planCiz(); oranYaz(); if (surer) $('gBas').textContent = 'Koşun yarım kaldı.'; if (acik.p.size) { if (!surer) $('gBas').textContent = 'Mahallen seni bekliyor.'; $('gYazi').textContent = $('oran').textContent + '. Beyaz çizgiyi izle, sıradaki yeri aydınlat.'; }
$('bastan').onclick = () => yaprakAc('bastan'); $('bVaz').onclick = yaprakKapat; $('bEvet').onclick = () => { yaprakKapat(); surer = false; adimNo = 0; sure = 0; gun = { yol: 0, sn: 0, kos: 0, yeni: 0, tur: 0, sokak: [] }; prog.oturum = null; planKaydet(); planCiz(); $('gBas').textContent = 'Mahallen seni bekliyor.'; $('basla').textContent = 'Başla'; };

/* ---------- Sokak adları ---------- */
const etiketler = Array.from({ length: 5 }, () => $('adlar').appendChild(document.createElement('span'))); let adYer = [];
function etiketSec() { const g = new Map(), ox = X + kamera.x, oz = Z + kamera.z; for (const k of kenar) if (k.ad && k.boy > 25) { const p = yer(k, k.boy / 2), u = Math.hypot(p[0] - ox, p[1] - oz); if (u < 190 * Math.max(1, kamera.y) && u > 14 && (!g.has(k.ad) || g.get(k.ad)[0] > u)) g.set(k.ad, [u, p, k.ad]); } adYer = [...g.values()].sort((a, b) => a[0] - b[0]).slice(0, 5); }
function etiketCiz() { const dolu = []; etiketler.forEach((e, i) => { const q = adYer[i]; let gor = false; if (q && basladi) { v3.set(q[1][0], 1 + 4 * (1 - kus), q[1][1]).project(kam); const x = (v3.x + 1) / 2 * innerWidth, y = (1 - v3.y) / 2 * innerHeight; gor = v3.z < 1 && x > 60 && x < innerWidth - 60 && y > 150 && y < innerHeight - 130 && !dolu.some((d) => Math.abs(d[0] - x) < 120 && Math.abs(d[1] - y) < 26); if (gor) { dolu.push([x, y]); if (e.textContent !== q[2]) e.textContent = q[2]; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; } } e.style.opacity = gor ? 1 : 0; }); }

/* ---------- Gündüz ve gece: güneşin yüksekliği telefonda hesaplanır ---------- */
function gunes(an, en, boy) { const R = Math.PI / 180, g = an / 864e5 + 2440587.5 - 2451545, M = (357.529 + .98560028 * g) * R, L = (280.459 + .98564736 * g + 1.915 * Math.sin(M) + .02 * Math.sin(2 * M)) * R, e = 23.439 * R, sag = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dik = Math.asin(Math.sin(e) * Math.sin(L)), s = (280.46062 + 360.98564737 * g + boy) * R - sag; const yk = Math.asin(Math.sin(en * R) * Math.sin(dik) + Math.cos(en * R) * Math.cos(dik) * Math.cos(s)), az = Math.atan2(-Math.sin(s), Math.tan(dik) * Math.cos(en * R) - Math.sin(en * R) * Math.cos(s)); return [yk / R, az]; }
const GECE = new T.Color(.0085, .0135, .019), GUN = new T.Color(.27, .31, .35);
// Gündüz ışık güneşten, gece aydan gelir; ay güneşin karşısında durur. Yükseklik sokağa ışık düşecek kadar tutulur
function isikAyar(g0, az0) { const [yk, az1] = gunes(Date.now(), K.enlem, K.boylam), g = g0 ?? sikis((yk + 6) / 9, 0, 1), az = az0 ?? az1, ay = g < .35, e = ay ? .82 : sikis(yk * Math.PI / 180, .5, .95), a = ay ? az + Math.PI : az; U.uG.value = g; U.uS.value.copy(GECE).lerp(GUN, g); U.uGy.value.set(Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)); if (ay) U.uGr.value.setRGB(.085, .125, .20).multiplyScalar(1 - g / .35); else U.uGr.value.setRGB(2.7, 2.05, 1.28).multiplyScalar((g - .35) / .65); document.documentElement.style.setProperty('--gun', g); } isikAyar(); setInterval(() => isikAyar(), 30000);

/* ---------- Döngü ---------- */
const perde = Perde.kur(ciz); const boyla = () => { ciz.setSize(innerWidth, innerHeight, false); perde.boyla(ciz.domElement.width, ciz.domElement.height); perde.ornek(KALITE[kalite].m); kam.aspect = innerWidth / innerHeight; kam.updateProjectionMatrix(); }; addEventListener('resize', boyla); boyla();
const bak = { k: 0 }; let kus = 0, fizKisi = []; let olcS = 0, hudS = 0; const mat = new T.Matrix4(), o4 = new T.Quaternion(), yatay = matchMedia('(prefers-reduced-motion:reduce)').matches;
function adim(dt) {
  if (!H || !sen.k) return;
  U.uZ.value += dt; if ((olcS -= dt) < 0) { olc(); olcS = .35; }
  if (kutla > 0) kutla -= dt; if (basladi) kos(dt); if (!mola) Z0.adim(dt);
  fizKisi = [sen, ...zom.filter((z) => z.var && !z.rag && uzaklik(z.x, z.z) < 26).slice(0, 9)]; sen.x = X; sen.z = Z; fizik.adim(dt, X, Z, fizKisi, arabaY); camasir.adim(dt, X, Z); olay.adim(dt, basladi && !mola && sen.hiz > .4); isaretci(dt);
  U.uP.value.set(X, Z); U.uH.value.set(Math.cos(sen.yon), Math.sin(sen.yon));
  kamAci = kamAci === null ? sen.yon : kamAci + acFark(sen.yon, kamAci) * Math.min(1, dt * 1.9); const kA = kamAci + kamera.a, c = Math.cos(kA), s = Math.sin(kA); if (!par.size && performance.now() - kamera.son > 8000) { const g = Math.min(1, dt * 2); kamera.x -= kamera.x * g; kamera.z -= kamera.z * g; kamera.a -= kamera.a * g; }
  if (kamera.hedef) { kamera.y += (kamera.hedef - kamera.y) * Math.min(1, dt * 3); if (Math.abs(kamera.y - kamera.hedef) < .01) kamera.hedef = 0; } $('bana').hidden = !(basladi && (Math.hypot(kamera.x, kamera.z) > 6 || Math.abs(kamera.a) > .15)); const kb = kamera.y > 1.6 ? 'Sokaktan' : 'Yukarıdan'; if ($('kusY').textContent !== kb) { $('kusY').textContent = kb; $('kusI').style.transform = kb === 'Sokaktan' ? 'rotate(180deg)' : ''; } $('kus').hidden = !basladi;
  U.uK.value.set(c, s); const ku = 0; bak.k += (ku - bak.k) * Math.min(1, dt * (ku ? 2.4 : 2)); const q = bak.k, ox = X + kamera.x + (kM[0] - X - kamera.x) * q, oz = Z + kamera.z + (kM[1] - Z - kamera.z) * q, zu = kamera.y;
  // Sokak hizası (zu 1) ile kuş bakışı (zu 2,4 ve üstü) arasında geçiş
  kus = sikis((zu - 1.05) / 1.2, 0, 1); kus = Math.max(kus * kus * (3 - 2 * kus), q); const uz = Math.max(1, zu / 2.4, q * 1.15), geri = 4.3 * Math.min(1, zu) * (1 - kus) + 36 * uz * kus, yuk = (.65 + 1.3 * Math.min(1.3, zu)) * (1 - kus) + 58 * uz * kus, on = 9 * (1 - kus) + 10 * (1 - q) * kus, by = 1.12 * (1 - kus);
  const el = yatay ? 0 : (1 - kus) * sikis(sen.hiz / 2.5, .15, 1), sars = { y: .022 * el * Math.sin(sen.evre * 12.566), x: .10 * el * Math.sin(sen.evre * 6.283) + .10 * (1 - kus) * Math.sin(U.uZ.value * .5) * (yatay ? 0 : 1) }; // elde tutulan kamera gibi hafif salınım
  U.uF.value = 1 + kus * (.9 + uz); U.uKes.value.set(geri, kus < .55 ? 1 : 0);
  kam.position.set(ox - c * geri - s * .62 * (1 - kus), yuk + sars.y, oz - s * geri + c * .62 * (1 - kus)); kam.lookAt(ox + c * on - s * sars.x, by + sars.y * .4, oz + s * on + c * sars.x); kam.updateMatrixWorld();
  const buy = 1 + kus * (.7 + .8 * uz), hx = Math.cos(sen.yon), hz = Math.sin(sen.yon); U.uE.value.set(X + hx * .35 - hz * .22, 1.42, Z + hz * .35 + hx * .22); U.uEd.value.set(hx, -.1, hz).normalize();
  if ((esyaS -= dt) < 0) { esyaS = .8; const R = 68 * U.uF.value; for (const k of ['ortulu', 'beton', 'pano', 'olay', 'hac', 'neon']) esya[k].sec(X + c * 18, Z + s * 18, R); for (const k of ['taksi', 'simit']) esya[k].sec(X + c * 18, Z + s * 18, Math.min(R, 60)); { const yk = [], uk = []; for (const q of arabaL) (uzaklik(q[0], q[2]) < 22 ? yk : uk).push(q); esya.araba.ver(yk); esya.araba_u.ver(uk); esya.araba.sec(X, Z, 23); esya.araba_u.sec(X + c * 18, Z + s * 18, R); } arabaY = ['ortulu', 'araba', 'araba_u', 'taksi', 'simit'].flatMap((k) => esya[k].yakin).filter((q) => uzaklik(q[0], q[2]) < 40); esya.klima.sec(X + c * 14, Z + s * 14, Math.min(45, R)); for (const [k, u] of [['canak', 46], ['tente', 60], ['tabela', 62], ['depo', 95], ['baca', 95]]) esya[k].sec(X + c * u * .4, Z + s * u * .4, Math.min(u, R)); esya.direk.sec(X + c * 18, Z + s * 18, R); esya.balkon.sec(X + c * 16, Z + s * 16, Math.min(60, R)); esya.agac.sec(X + c * 18, Z + s * 18, R); }
  fizik.ciz(X + c * 16, Z + s * 16, Math.min(48, 44 * U.uF.value));
  { const m = U.uZ.value, sir = isiklar.filter((q) => q.t !== 3 || lamA.array[q.j] < m).map((q) => [Math.hypot(q.x - X - c * 9, q.z - Z - s * 9), q]).filter((q) => q[0] < 52).sort((a, b) => a[0] - b[0]).slice(0, 4), al = []; for (let i = 0; i < 4; i++) { const [u, q] = sir[i] || [], w = U.uIs.value[i], r = U.uIc.value[i]; if (!q || kus > .9) { w.w = 0; r.setRGB(0, 0, 0); continue; } let g = sikis((50 - u) / 14, 0, 1) * (1 - kus), y = q.y; if (q.t === 2) { const v = atesler[q.no], dik = 1 - 2 * (v.q[0] ** 2 + v.q[2] ** 2); g *= sikis(dik * 3 - 1.8, 0, 1) * (.82 + .13 * Math.sin(m * 11 + q.id) + .10 * Math.sin(m * 23.7 + q.id * 3) + .08 * Math.sin(m * 5.3)); q.x = v.x; q.z = v.z; if (dik > .7) al.push([v.x, v.y + .84, v.z, q.id]); } else if (q.t === 1) g *= Math.sin(m * .9 + q.id) > .93 && Math.sin(m * 41) > 0 ? .25 : 1; else if (q.t === 3) { const a = m - lamA.array[q.j]; g *= a < .7 ? (Math.sin(a * 60) > 0 ? .7 : .15) : 1; } w.set(q.x, y, q.z, q.w); r.setRGB(q.r * g, q.g * g, q.b * g); } alev.koy(al); duman.koy(al); }
  { const k = ben(), koş = sikis((sen.hiz - 1.4) / 1.6, 0, 1); k.yaz(0, { x: X, z: Z, aci: Math.PI / 2 - sen.yon, evre: sen.evre, git: sikis(sen.hiz / .8, 0, 1), kar: sen.kar || 0, boy: buy, id: .5, egil: .03 + .07 * koş, kan: 0 }, U.uZ.value); k.bitti(1); oteki().bitti(0); }
  // Ayak yere değdiği an (yürüyüşün yarım turları): ıslak yerde su sıçrar
  const ayakSu = (k, e0, e1, x, z, yon, v) => { if (v < .5 || Math.floor(e0 * 2) === Math.floor(e1 * 2)) return; const y = Math.floor(e1 * 2) % 2 ? 1 : -1, a = Math.cos(yon), b = Math.sin(yon), g = .28 + .06 * v; sicra.bas(x + a * g - b * .10 * y, z + b * g + a * .10 * y, a, b, sikis(.45 + v * .22, .5, 1.2)); };
  if (kus < .4) { ayakSu(0, adimE, sen.evre, X, Z, sen.yon, sen.hiz); for (const z of fizKisi) if (z !== sen) { ayakSu(1, z.evE ?? z.evre, z.evre, z.x, z.z, Math.PI / 2 - z.aci, (z.git ?? 1) * (1 + (z.kar || 0))); z.evE = z.evre; } } adimE = sen.evre;
  bulanS += ((yatay ? 0 : (1 - kus) * sikis((sen.hiz - 1.7) / 1.6, 0, 1)) - bulanS) * Math.min(1, dt * 1.5);
  const say = [0, 0, 0, 0], engel = (P, i, r) => { const o = { x: P[i], z: P[i + 2] }; for (const q of arabaY) if (Math.abs(q[0] - o.x) < 3 && Math.abs(q[2] - o.z) < 3) Zombi.kutudan(o, q, .86 + r, 2.1 + r); const dx = o.x - X, dz = o.z - Z, u = Math.hypot(dx, dz); if (u < 1.1 && u > .01) { o.x = X + dx / u * 1.1; o.z = Z + dz / u * 1.1; } P[i] = o.x; P[i + 2] = o.z; };
  const yk3 = [0, 0, 0, 0]; zom.map((z, i) => [z, i, z.var ? uzaklik(z.x, z.z) : 1e9]).sort((a, b) => a[2] - b[2]).forEach(([z, i, u]) => { const t = 1 + i % 3, g = KISI[t]; if (u < 28) yk3[t]++; if (z.rag) g.ragAdim(z, dt, engel); if (u > 80 * U.uF.value) { mat.makeScale(0, 0, 0); golgeler.setMatrixAt(i, mat); return; } z.id = krJ(i, 3); const b0 = z.boy; z.boy = b0 * (z.rag ? 1 : buy); g.yaz(say[t]++, z, U.uZ.value); z.boy = b0; const b = .42 * buy * (1 - z.yok) * (z.rag ? 0 : 1); golgeler.setMatrixAt(i, mat.compose(v3.set(z.x, .14, z.z), o4, new T.Vector3(b, 1, b))); });
  for (let t = 1; t < 4; t++) KISI[t].bitti(say[t], Math.min(say[t], yk3[t]));
  golgeler.setMatrixAt(N, mat.compose(v3.set(X, .14, Z), o4, new T.Vector3(.4 * buy, 1, .4 * buy))); golgeler.instanceMatrix.needsUpdate = true;
  const kor = basladi ? sikis((38 - Z0.enYakin) / 30, 0, 1) : 0; $('golge').style.opacity = (kor * (yatay ? .5 : .5 + .1 * Math.sin(U.uZ.value * 5))).toFixed(3);
  if (gecS > 0) { gecS -= dt; $('gecis').style.opacity = sikis(gecS / .4, 0, .85).toFixed(2); }
  if ((hudS -= dt) < 0) { hudS = .12; { let a = 99, y = 0; for (const q of isiklar) if (q.t === 2) { const u = uzaklik(q.x, q.z); if (u < a) { a = u; y = ((q.z - Z) * Math.cos(sen.yon) - (q.x - X) * Math.sin(sen.yon)) / Math.max(u, 1); } } Ses.ates(a, y, U.uG.value); } Ses.ayar(basladi ? Z0.enYakin : 999, Z0.yan, Z0.dalga); Ses.zombi(Z0.enYakin, Z0.yan, Z0.dalga); yakS -= .12; if (basladi && yakS < 0 && Z0.enYakin < 11) { yakS = 150; Ses.komut('yakin'); let ilk = 0; try { ilk = !localStorage.getItem('zombi-1'); localStorage.setItem('zombi-1', 1); } catch {} if (ilk) haber('Zombiler sana dokunamaz. İstersen dur, cezası yok', 6000); } const [ad, top] = SIRA(), kl = Math.ceil(top - sure); if ($('ad').textContent !== ad) $('ad').textContent = ad; $('tempo').classList.toggle('kosu', ad === 'Hafif koş'); $('serit').hidden = serbest; if (!serbest) { const l = $('serit').children; for (let i = 0; i < l.length; i++) l[i].firstChild.style.width = i < adimNo ? '100%' : i === adimNo ? (sure / top * 100).toFixed(1) + '%' : '0'; }
    $('kalan').textContent = serbest ? yolYaz(gun.yol) : `${Math.floor(kl / 60)}:${String(kl % 60).padStart(2, '0')}`; $('tempo').classList.toggle('bekler', !serbest && sen.hiz < .4); const sr = dizi[adimNo + 1]; $('sonra').textContent = serbest ? 'bugünkü yolun' : sen.hiz < .4 ? 'Süre bekliyor' : sr ? `Sonra ${sureYaz(sr[1])} ${/oş/.test(sr[0]) ? 'koşu' : 'yürüyüş'}` : 'Son bölüm'; const ss = K.yolsuz ? 'Haritada yol yok' : sen.k.ad || (sen.k.tur === 8 ? 'Yaya yolu' : 'Adsız sokak'); if ($('sokak').textContent !== ss) $('sokak').textContent = ss; { const iyi = K.durum === 'var' && K.dogruluk < 40; if ($('konum').hidden !== iyi) { $('konum').hidden = iyi; duzen(); } if (!iyi) $('konum').textContent = 'Konum zayıf, açık havada bekle'; } { const q = basladi && olay.su; if ($('olayS').hidden === !!q) { $('olayS').hidden = !q; duzen(); } if (q) $('olayS').textContent = `Olay: ${Olay.TUR[q.tur].kisa} ${yolYaz(uzaklik(q.x, q.z))}`; } if ((etiketS -= .12) < 0) { etiketS = 1; etiketSec(); duzen(); } const ro = hedef && !K.yolsuz, uzakta = ro && rota.u > 0; $('metre').textContent = !ro ? yolYaz(gun.yol) : uzakta ? yolYaz(rota.u) : Math.round(kalanBoy(hedef) / 5) * 5 + ' m'; $('hedefAlt').textContent = !ro ? 'bugün' : uzakta ? (hedef.yol ? 'karanlık yola' : 'sıradaki tura') : hedef.yol ? 'yolu aydınlatmaya' : 'turu kapatmaya'; $('ok').style.display = uzakta ? '' : 'none'; if (uzakta) $('ok').style.transform = `rotate(${(acFark(rota.yon, sen.yon) * 180 / Math.PI).toFixed(0)}deg)`;
    if (basladi && (oturumYaz.s = (oturumYaz.s || 0) + 1) % 25 === 0) { rotaYaz(); if (duraklat) haritaTazele(); if (oturumYaz.s % 75 === 0) oturumYaz(); } if (basladi) { kucukCiz.s = (kucukCiz.s || 0) + 1; if (kucukCiz.s % 10 === 0) kucukCiz(); } kucuk(); }
  etiketCiz();
}
// Güneş/ay gölgesi binaları da içerir; gece bir kare arayla yenilenir çünkü ay ışığı zayıftır
let gunS = 0; const azalt = (v) => { for (const k of [...KISI, esya.ortulu, esya.araba_u, esya.taksi, esya.beton, esya.balkon, esya.klima, esya.pano]) k.az(v && kus < .3); }; /* gölgede ve yansımada yalnız yakındakiler çizilir */ const cizdir = () => { azalt(1); const q = KALITE[kalite], g = U.uG.value; U.uShV.value = q.f && kus < .6 && g < .5 ? 1 : 0; if (U.uShV.value) golgeCiz(ciz, sahne, [KISI[0].e, KISI[4].e, gok, toz, lamE, golgeler, adaE, yolE, esya.klima.e, esya.balkon.e, camasir.e, alev.e, duman.e, duman.k, pus.e, sicra.e, telE, isaret, ...zeminE]);
  U.uGuV.value = q.g && kus < .8 ? 1 : 0; if (U.uGuV.value && (g > .5 || gunS++ % 2 === 0)) gunCiz(ciz, sahne, X + U.uK.value.x * 24, Z + U.uK.value.y * 24, [gok, toz, lamE, golgeler, adaE, yolE, alev.e, duman.e, duman.k, pus.e, sicra.e, telE, isaret, ...zeminE]);
  U.uYv.value = q.y && kus < .5 ? 1 : 0; if (U.uYv.value) perde.yansit(sahne, kam, [yolE, adaE, ...zeminE, golgeler, toz, duman.e, duman.k, pus.e, sicra.e, telE, esya.klima.e]); azalt(0); perde.kose(q.k && kus < .7); U.uKal.value = kalite < 2 ? 1 : 0; perde.huzme(kalite < 3 && kus < .6, kalite < 3 ? bulanS : 0); perde.ciz(sahne, kam, 1 - kus); };
// Telefon yetişemezse önce köşe karanlığı ve yansıma, en son çözünürlük düşer; açılıştaki takılmalar sayılmaz, telefon rahatlarsa bir kez geri çıkılır
let kL = [], kIlk = 0, kIyi = 0, kCik = 0; const kaliteAyar = (y) => { kalite = y; kL = []; piksel(); boyla(); }, olcKalite = (ms, an) => { kIlk ||= an; if (an - kIlk < 5000 || ms > 120) return; kL.push(ms); if (kL.length < 75) return; const o = kL.sort((a, b) => a - b)[45]; kL = []; if (o > 24 && kalite < KALITE.length - 1) { kIyi = 0; kaliteAyar(kalite + 1); } else if (o < 18 && kalite && kCik < 1 && ++kIyi > 18) { kCik++; kIyi = 0; kaliteAyar(kalite - 1); } };
let son = 0; function dongu(z) { if (!window.__elle) requestAnimationFrame(dongu); if (basladi) olcKalite(z - son, z); const dt = Math.min(.05, (z - son) / 1000 || 0); son = z; if (H) { adim(dt); if (!duraklat) cizdir(); } }
window.__dene = { esya, sicra, hedefSec, bitir, ilerlet, haritaTazele, yer: (x, z) => { isinla(x, z); hedefSec(); }, har: () => harita, adim, ciz: cizdir, kam, Ses, temizle, bilgi: () => ciz.info.render, U, konumGeldi, isikAyar, kamera, K, sen, E, al: () => ({ X, Z, H, kenar, ada, hedef, zom, olay, Z0, enYakin: Z0.enYakin, adimNo, sure, kom, dizi, gun, prog, serbest, rota, isiklar, fizik, camasir }), kaliteAyar, cizer: ciz }; // yalnız otomatik deneme için
// Açılış hazırlığı: gölgelendirici programları ve resimler, giriş ekranı okunurken birer birer ekran kartına verilir; yoksa hepsi "başla" anına yığılır. Hata olursa oyun eskisi gibi, ilk çizimde hazırlar
const hazirlik = (async () => {
  const kos_ = ciz.extensions.has('KHR_parallel_shader_compile'), bosG = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3)), ara = () => new Promise((r) => setTimeout(r, 4)), gor = new Set(), resim = new Set(), bek = [];
  const parca = []; sahne.traverse((e) => { if (e.material) parca.push(e); }); for (const k of ['bos', 'ada', 'park', 'su', 'yol', 'bina', 'tel', 'lamba']) parca.push(new T.Mesh(bosG, M[k]())); for (const m of perde.malzeme) parca.push(new T.Mesh(bosG, m));
  for (const e of parca) for (const m of [e.material].flat()) { if (gor.has(m)) continue; gor.add(m); if (kos_) bek.push(ciz.compileAsync(e, kam, sahne)); else ciz.compile(e, kam, sahne); for (const t of [m.map, ...Object.values(m.uniforms || {}).map((u) => u.value)].flat()) if (t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.image) resim.add(t); await ara(); }
  await Promise.all(bek); for (const t of resim) { ciz.initTexture(t); await ara(); }
})().catch((e) => console.warn('hazırlık', e.message)); window.__dene.hazirlik = hazirlik;
harita = await Semt.ac((o) => { $('basla').textContent = `Harita iniyor, %${Math.round(o * 100)}`; });
$('basla').disabled = false; $('basla').textContent = surer ? 'Kaldığım yerden sür' : 'Başla'; requestAnimationFrame(dongu);
})().catch((e) => { document.getElementById('basla').textContent = 'Açılamadı'; const u = document.getElementById('uyari'); u.hidden = false; u.textContent = 'Bu yazının görüntüsünü gönder: ' + e.message; });
