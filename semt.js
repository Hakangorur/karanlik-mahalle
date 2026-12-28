// Telefona inmiş İstanbul haritasından, koşucunun çevresini oyun verisine çevirir. Hepsi telefonda olur, konum hiçbir yere gitmez.
// Çıkan: dugum [[x,z]], kenar [{a,b,tur,ad,p,f:[sol ada, sağ ada]}], ada [{d,alan}], bina, park. x doğu, z güney, metre; başlangıç noktası (cx, cy).
const Semt = (() => {
  const AD = 'istanbul-2026-12-16', PARCA = [1, 2, 3, 4, 5].map((n) => `harita/istanbul-${n}.bin`), BAYT = 16872310;
  async function dosya(ilerle) {
    let kutu; try { kutu = await caches.open('bolge-harita'); const v = await kutu.match('/' + AD); if (v) return await v.blob(); } catch {}
    let n = 0; const p = await Promise.all(PARCA.map(async (u) => { const y = await fetch(u); if (!y.ok) throw new Error('harita inmedi (' + y.status + ')'); const o = y.body.getReader(), v = []; for (;;) { const { done, value } = await o.read(); if (done) break; v.push(value); n += value.length; ilerle(Math.min(1, n / BAYT)); } return new Blob(v); }));
    const b = new Blob(p); if (b.size !== BAYT) throw new Error('harita eksik indi'); try { await kutu?.put('/' + AD, new Response(b)); } catch {} return b;
  }
  async function ac(ilerle) { const b = await dosya(ilerle), n = new DataView(await b.slice(0, 4).arrayBuffer()).getUint32(0, true); return { ...JSON.parse(await b.slice(4, 4 + n).text()), b, on: 4 + n }; }
  const metre = (h, en, boy) => [(boy - h.boylam) * 111320 * Math.cos(h.enlem * Math.PI / 180), -(en - h.enlem) * 110540];
  async function kare(h, i, j) {
    const d = h.dizin[i + ',' + j]; if (!d) return [];
    const v = new Uint8Array(await new Response(h.b.slice(h.on + d[0], h.on + d[0] + d[1]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const m = new DataView(v.buffer).getUint32(0, true), ad = JSON.parse(new TextDecoder().decode(v.subarray(4, 4 + m))); let k = 4 + m, x = 0, y = 0; const c = [];
    const s = () => { let r = 0, q = 0, b; do { b = v[k++]; r |= (b & 127) << q; q += 7; } while (b & 128); return r >>> 0; }, f = () => { const r = s(); return r & 1 ? -(r + 1) / 2 : r / 2; };
    while (k < v.length) { const t = s(), a = s(), n = s(), p = []; for (let u = 0; u < n; u++) { x += f(); y += f(); p.push([i * h.kare + x * h.birim, j * h.kare + y * h.birim]); } if (!(t & 16)) c.push({ t, ad: ad[a - 1] || '', p }); }
    return c;
  }
  const uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function izdusum(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return [a[0] + dx * t, a[1] + dy * t, t]; }
  const alanH = (d) => { let s = 0; for (let i = 0, j = d.length - 1; i < d.length; j = i++) s += d[j][0] * d[i][1] - d[i][0] * d[j][1]; return s / 2; };
  function icinde(p, d) { let c = false; for (let i = 0, j = d.length - 1; i < d.length; j = i++) if ((d[i][1] > p[1]) !== (d[j][1] > p[1]) && p[0] < (d[j][0] - d[i][0]) * (p[1] - d[i][1]) / (d[j][1] - d[i][1]) + d[i][0]) c = !c; return c; }

  // Yolları her kesişmede böler. HUCRE'li ızgara, her parçayı yalnızca yakınındakilerle karşılaştırır
  const HUCRE = 40, yuvar = (p) => [Math.round(p[0] * 4) / 4, Math.round(p[1] * 4) / 4], ana = (p) => p[0] * 4 + ',' + p[1] * 4;
  function izgara(parca) { const g = new Map(); parca.forEach((s, no) => { for (let i = Math.floor(Math.min(s.a[0], s.b[0]) / HUCRE); i <= Math.floor(Math.max(s.a[0], s.b[0]) / HUCRE); i++) for (let j = Math.floor(Math.min(s.a[1], s.b[1]) / HUCRE); j <= Math.floor(Math.max(s.a[1], s.b[1]) / HUCRE); j++) { const k = i + ',' + j; g.has(k) ? g.get(k).push(no) : g.set(k, [no]); } }); return g; }
  function parcala(yol) {
    const p = []; yol.forEach((y, no) => { for (let i = 1; i < y.p.length; i++) if (uz(y.p[i - 1], y.p[i]) > .01) p.push({ a: y.p[i - 1], b: y.p[i], no, t: [0, 1] }); }); return p;
  }
  function ag(yol, R, c) {
    { const p = parcala(yol), g = izgara(p); // uçları komşu yola oturt
      const yeni = yol.map((y) => [0, y.p.length - 1].map((u) => { const q = y.p[u]; let en = 2.5, r = null; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const n of g.get(Math.floor((q[0] + i * 3) / HUCRE) + ',' + Math.floor((q[1] + j * 3) / HUCRE)) || []) { const s = p[n]; if (yol[s.no] === y) continue; for (const e of [s.a, s.b]) if (uz(e, q) < en - .6) { en = uz(e, q) + .6; r = e; } const z = izdusum(q, s.a, s.b), d = uz(z, q) + .6; if (d < en) { en = d; r = [z[0], z[1]]; } } return r; }));
      yol.forEach((y, i) => { y.p = y.p.slice(); if (yeni[i][0]) y.p[0] = yeni[i][0]; if (yeni[i][1]) y.p[y.p.length - 1] = yeni[i][1]; }); }
    const p = parcala(yol), g = izgara(p), bak = new Set();
    for (const h of g.values()) for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) {
      const k = h[i] * 1e6 + h[j]; if (bak.has(k)) continue; bak.add(k); const s = p[h[i]], q = p[h[j]];
      for (const [u, v] of [[s, q], [q, s]]) for (const e of [v.a, v.b]) { const z = izdusum(e, u.a, u.b); if (uz(z, e) < .35) u.t.push(z[2]); }
      const ax = s.b[0] - s.a[0], ay = s.b[1] - s.a[1], bx = q.b[0] - q.a[0], by = q.b[1] - q.a[1], D = ax * by - ay * bx; if (Math.abs(D) < 1e-9) continue;
      const t = ((q.a[0] - s.a[0]) * by - (q.a[1] - s.a[1]) * bx) / D, r = ((q.a[0] - s.a[0]) * ay - (q.a[1] - s.a[1]) * ax) / D; if (t > 0 && t < 1 && r > 0 && r < 1) { s.t.push(t); q.t.push(r); } }
    const nok = new Map(), par = new Map(); // nokta -> {p, k:Set}, parça
    for (const s of p) { const n = [...new Set(s.t)].sort((a, b) => a - b).map((t) => yuvar([s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t])); for (let i = 1; i < n.length; i++) { const a = ana(n[i - 1]), b = ana(n[i]); if (a === b || uz(n[i], c) > R || uz(n[i - 1], c) > R) continue; const k = a < b ? a + '|' + b : b + '|' + a; if (par.has(k)) continue; par.set(k, yol[s.no]); for (const [m, q, z] of [[a, n[i - 1], b], [b, n[i], a]]) { if (!nok.has(m)) nok.set(m, { p: q, k: new Set() }); nok.get(m).k.add(z); } } }
    // Bağlı parçalar: 150 metreden kısa kopuk yollar atılır, sahil yolu gibi uzun olanlar şehir ağına bağlı olmasa da kalır
    const eniyi = []; const gor = new Set(); for (const s of nok.keys()) if (!gor.has(s)) { const y = [s], h = [s]; gor.add(s); while (y.length) for (const z of nok.get(y.pop()).k) if (!gor.has(z)) { gor.add(z); y.push(z); h.push(z); } let L = 0; for (const a of h) for (const z of nok.get(a).k) L += uz(nok.get(a).p, nok.get(z).p) / 2; if (L > 150) eniyi.push(...h); }
    const kal = new Set(eniyi), dugum = [], no = new Map(), kenar = []; const D = (m) => { if (!no.has(m)) { no.set(m, dugum.length); dugum.push(nok.get(m).p); } return no.get(m); };
    const yapildi = new Set(), yurut = (a, z) => { const d = [a]; let o = a, s = z; const say = {}; for (;;) { const k = o < s ? o + '|' + s : s + '|' + o; if (yapildi.has(k)) return; yapildi.add(k); const y = par.get(k), L = uz(nok.get(o).p, nok.get(s).p), e = y.t + '#' + y.ad; say[e] = (say[e] || 0) + L; d.push(s); const n = nok.get(s); if (n.k.size !== 2 || s === a) break; const b = [...n.k].find((q) => q !== o); o = s; s = b; } const [e] = Object.entries(say).sort((x, y) => y[1] - x[1])[0], i = e.indexOf('#'); kenar.push({ a: D(a), b: D(s), tur: +e.slice(0, i), ad: e.slice(i + 1), p: d.map((q) => nok.get(q).p) }); };
    for (const m of kal) if (nok.get(m).k.size !== 2) for (const z of nok.get(m).k) yurut(m, z);
    for (const m of kal) for (const z of nok.get(m).k) yurut(m, z);
    return { dugum, kenar };
  }
  // Yaya yolları (tür 8): cadde boyunca giden kaldırımlar atılır, sahil, park ve ara geçitler kalır. En büyük yolun (3) ayrı duran kaldırımı da kalır, orada yürümek daha güvenli
  function yayaSec(hep) {
    const p = parcala(hep.filter((y) => y.t < 8)), g = izgara(p), sokak = hep.filter((y) => y.t < 8), PAY = { 3: 8, 4: 10, 5: 9.5, 6: 8.5, 7: 7 };
    return hep.filter((y) => { if (y.t < 8) return true; let n = 0, yan = 0; for (let i = 1; i < y.p.length; i++) { const a = y.p[i - 1], b = y.p[i], L = uz(a, b); if (L < .01) continue; const m = Math.ceil(L / 5); for (let j = 0; j < m; j++) { const t = (j + .5) / m, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; n += L / m; let var_ = false;
      for (let u = -1; u < 2 && !var_; u++) for (let v = -1; v < 2 && !var_; v++) for (const no of g.get((Math.floor(q[0] / HUCRE) + u) + ',' + (Math.floor(q[1] / HUCRE) + v)) || []) { const s = p[no], z = izdusum(q, s.a, s.b); if (uz(z, q) < PAY[sokak[s.no].t] && Math.abs((s.b[0] - s.a[0]) * (b[0] - a[0]) + (s.b[1] - s.a[1]) * (b[1] - a[1])) > .85 * L * uz(s.a, s.b)) { var_ = true; break; } }
      if (var_) yan += L / m; } } return yan < n * .6; });
  }
  // Yarım kenarları dolaşarak yapı adalarını bulur
  function adalar(dugum, kenar) {
    const cik = dugum.map(() => []); const he = [];
    kenar.forEach((k, i) => { for (const y of [0, 1]) { const p = y ? k.p.slice().reverse() : k.p, d = y ? k.b : k.a; he.push({ i: i * 2 + y, p, d, v: y ? k.a : k.b, aci: Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), f: -2 }); cik[d].push(i * 2 + y); } });
    cik.forEach((c) => c.sort((a, b) => he[a].aci - he[b].aci)); const sonra = (h) => { const c = cik[h.v], q = c.indexOf(h.i ^ 1); return he[c[(q - 1 + c.length) % c.length]]; };
    const ada = []; for (const h of he) if (h.f === -2) { let y = []; for (let q = h; q.f === -2; q = sonra(q)) { q.f = -3; y.push(q); } const s = []; for (const q of y) { if (s.length && s.at(-1).i === (q.i ^ 1)) s.pop(); else s.push(q); } while (s.length > 1 && s[0].i === (s.at(-1).i ^ 1)) { s.shift(); s.pop(); }
      const d = s.flatMap((q) => q.p.slice(0, -1)), A = d.length > 2 ? alanH(d) : 0, no = A > 1 ? ada.push({ d, alan: A }) - 1 : -1; for (const q of y) q.f = no; }
    kenar.forEach((k, i) => { const a = he[i * 2].f, b = he[i * 2 + 1].f; k.ada = a === b ? [] : [a, b].filter((f) => f >= 0); k.ic = a === b ? a : -1; }); return ada;
  }
  async function cevre(h, cx, cy, R = 640) {
    const K = h.kare, is = []; for (let i = Math.floor((cx - R - 60) / K); i <= Math.floor((cx + R + 60) / K); i++) for (let j = Math.floor((cy - R - 60) / K); j <= Math.floor((cy + R + 60) / K); j++) is.push(kare(h, i, j));
    const hep = (await Promise.all(is)).flat(), c = [cx, cy], yakin = (s, r) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of s.p) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); } return x0 < cx + r && x1 > cx - r && y0 < cy + r && y1 > cy - r; };
    const { dugum, kenar } = ag(yayaSec(hep.filter((s) => s.t >= 3 && s.t <= 8 && s.p.length > 1 && !/Tünel/i.test(s.ad) && yakin(s, R))).map((s) => ({ ...s })), R, c), ada = adalar(dugum, kenar);
    for (const f of ada) { f.k0 = [Math.min(...f.d.map((q) => q[0])), Math.min(...f.d.map((q) => q[1])), Math.max(...f.d.map((q) => q[0])), Math.max(...f.d.map((q) => q[1]))]; }
    const y = (d) => d.map((q) => [q[0] - cx, q[1] - cy]), bina = [];
    for (const s of hep) if (s.t === 2 && s.p.length > 2 && yakin(s, R + 20) && Math.abs(alanH(s.p)) > 25) { let x = 0, z = 0; for (const q of s.p) { x += q[0]; z += q[1]; } const m = [x / s.p.length, z / s.p.length]; bina.push({ d: y(s.p), f: ada.findIndex((f) => m[0] > f.k0[0] && m[0] < f.k0[2] && m[1] > f.k0[1] && m[1] < f.k0[3] && icinde(m, f.d)) }); }
    return { cx, cy, R, dugum: y(dugum), kenar: kenar.map((k) => ({ ...k, p: y(k.p) })), ada: ada.map((f) => ({ alan: f.alan, d: y(f.d) })), bina, park: hep.filter((s) => s.t === 1 && s.p.length > 2 && yakin(s, R)).map((s) => y(s.p)), su: hep.filter((s) => s.t === 0 && s.p.length > 2 && yakin(s, R)).map((s) => y(s.p)) };
  }
  return { ac, metre, cevre, icinde };
})();
if (typeof module !== 'undefined') module.exports = Semt;
