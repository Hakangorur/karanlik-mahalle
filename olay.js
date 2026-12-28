// Olaylar: her yürüyüşte, aydınlık sokaklar dahil, yürüme uzaklığında bir şey olur. Gidilmezse ceza yoktur, açılan yer geri alınmaz.
const Olay = (() => {
  const TUR = {
    komsu: { ad: 'Bir pencerede el feneri yanıp sönüyor', kisa: 'komşuya', bitti: (n) => `Komşun seni gördü, artık yalnız değil. Bulduğun komşu: ${n}`, cok: 'komşu buldun', yuk: 5.1, renk: [.62, .85, 1] },
    pano: { ad: 'Bir elektrik panosu kıvılcım atıyor', kisa: 'panoya', bitti: (n) => `Pano çalıştı, çevredeki pencereler yandı. Onarılan: ${n}`, cok: 'pano onardın', yuk: 1.3, renk: [1, .82, .45] },
    konuk: { ad: 'Işıklı sokağa bir zombi girmiş', kisa: 'zombiye', bitti: (n) => `Işığa dayanamadı, dağıldı. Kovduğun: ${n}`, cok: 'zombi kovdun', yuk: 2.6, renk: [1, .30, .22] } };
  const ILK = 75, ARA = 210, ENCOK = 4, KAYIT = 'olay-1';
  // o: kenar, sen, konum, ag (düğümlere uzaklık), yer, kaydet işlevleri
  function kur(o) {
    let top = { komsu: 0, pano: 0, konuk: 0 }; try { Object.assign(top, JSON.parse(localStorage.getItem(KAYIT) || '{}')); } catch {}
    const d = { su: null, t: 0, n: 0, bugun: { komsu: 0, pano: 0, konuk: 0 }, top, TUR };
    const sec = () => { // 110-420 metre yürüme uzaklığında, olabildiğince ileride bir nokta
      const sen = o.sen(); if (!sen.k) return null; const { d: m } = o.ag(450), l = [], [X, Z] = o.konum();
      for (const k of o.kenar()) { if (k.tur === 3 || k.boy < 22 || k === sen.k) continue; const a = m.get(k.a) ?? 1e9, b = m.get(k.b) ?? 1e9, u = Math.min(a, b) + k.boy / 2; if (u < 110 || u > 420) continue; const [x, z, dx, dz] = o.yer(k, k.boy / 2), on = Math.cos(Math.atan2(z - Z, x - X) - sen.yon); l.push({ k, s: k.boy / 2, x, z, dx, dz, p: Math.abs(u - 200) / 100 - on * .8 + Math.random() * 1.5 }); }
      if (!l.length) return null; l.sort((a, b) => a.p - b.p); const q = l[0]; const s = q.k.temiz ? ['konuk', 'komsu', 'pano'] : ['komsu', 'pano'], az = Math.min(...s.map((t) => d.bugun[t])), y = s.filter((t) => d.bugun[t] === az); q.tur = y[Math.random() * y.length | 0]; return q;
    };
    d.koy = (tur) => { const q = sec(); if (!q) return false; if (tur) q.tur = tur; d.su = q; q.yan = Math.random() < .5 ? -1 : 1; const g = o.gen(q.k) / 2 + (q.tur === 'konuk' ? -2 : .1); q.x += -q.dz * g * q.yan; q.z += q.dx * g * q.yan; o.basla(q, TUR[q.tur]); return true; };
    // Hareket ederken süre ilerler; 16 metreye gelince olay biter
    d.adim = (dt, yuruyor) => { if (d.su) { const [X, Z] = o.konum(); d.su.u = Math.hypot(d.su.x - X, d.su.z - Z); if (d.su.u < 16) { const q = d.su; d.su = null; d.t = 0; d.n++; d.bugun[q.tur]++; top[q.tur]++; try { localStorage.setItem(KAYIT, JSON.stringify(top)); } catch {} o.bitir(q, TUR[q.tur], top[q.tur]); } else if (d.su.u > 700) d.su = null; return; } if (!yuruyor || d.n >= ENCOK) return; d.t += dt; if (d.t > (d.n ? ARA : ILK)) { if (!d.koy()) d.t -= 20; } };
    d.sifirla = () => { d.su = null; d.t = 0; d.n = 0; d.bugun = { komsu: 0, pano: 0, konuk: 0 }; };
    d.ozet = () => Object.keys(TUR).filter((t) => d.bugun[t]).map((t) => `${d.bugun[t]} ${TUR[t].cok}`).join(', ');
    return d;
  }
  return { kur, TUR };
})();
