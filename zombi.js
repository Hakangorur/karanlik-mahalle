// Zombiler. Koşu bölümünde dalga dalga kovalarlar, yürüyüşte geri çekilip kaldırımda beklerler. Koşucu durursa ağır ağır yaklaşır, 8 metrede dururlar.
// Kimse kimsenin içinden geçmez: koşucuya, arabaya ve birbirine en az bir gövde uzakta kalırlar. Yakalama ve ceza yoktur.
const Zombi = (() => {
  const KISI_R = 1.7, ARA = .95, YAKIN = 8, sikis = (v, a, b) => Math.max(a, Math.min(b, v)), acFark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), rnd = (a, b) => a + Math.random() * (b - a);
  // Koşucunun çevresindeki boşluk: içeri giren kişi, gidiş yönünün yanına doğru itilir
  function disari(z, X, Z, yon, r = KISI_R) {
    const dx = z.x - X, dz = z.z - Z, u = Math.hypot(dx, dz); if (u >= r) return false;
    const yan = -Math.sin(yon) * dx + Math.cos(yon) * dz, t = Math.sign(yan || z.ser || 1), boy = Math.cos(yon) * dx + Math.sin(yon) * dz, w = Math.sqrt(Math.max(0, r * r - boy * boy)) * t;
    z.x = X + Math.cos(yon) * boy - Math.sin(yon) * w; z.z = Z + Math.sin(yon) * boy + Math.cos(yon) * w; return true;
  }
  // Araba gibi dikdörtgen engel: [x, _, z, dönüş, boy]
  function kutudan(z, q, en = .95 + .38, boy = 2.2 + .38) { const dx = z.x - q[0], dz = z.z - q[2]; if (dx * dx + dz * dz > 9) return; const c = Math.cos(q[3]), s = Math.sin(q[3]); let a = dx * c - dz * s, b = dx * s + dz * c; if (Math.abs(a) >= en || Math.abs(b) >= boy) return; if (en - Math.abs(a) < boy - Math.abs(b)) a = en * Math.sign(a || 1); else b = boy * Math.sign(b || 1); z.x = q[0] + a * c + b * s; z.z = q[2] - a * s + b * c; }

  // İtilen gövde o yöne yalpalar; yay gibi geri gelir
  const sars = (z, dx, dz, g) => { const u = Math.hypot(dx, dz) || 1, c = Math.cos(z.aci), s = Math.sin(z.aci), a = dx / u, b = dz / u; z.yay[2] += (a * s + b * c) * g * 3; z.yay[3] -= (a * c - b * s) * g * 3; };
  function kur(N, o) { // o: oyunun durumunu okuyan işlevler
    const zom = Array.from({ length: N }, () => ({})), d = { zom, dalga: 0, geliyor: false, durma: 0, t: 0, enYakin: 999, yan: 0 };
    const uz = (x, z) => { const [X, Z] = o.konum(); return Math.hypot(x - X, z - Z); };
    d.dogur = (z, yakin, ara) => {
      const kenar = o.kenar(), [e0, e1] = ara || (yakin ? [55, 210] : [80, 300]); if (!kenar.length) { z.var = false; return false; }
      for (let i = 0; i < 80; i++) { const k = kenar[Math.random() * kenar.length | 0], s = rnd(0, k.boy), [x, y] = o.yer(k, s), u = uz(x, y); if (k.temiz || u < e0 || u > e1) continue;
        Object.assign(z, { k, s, y: Math.random() < .5 ? 1 : -1, ser: rnd(-1, 1), evre: rnd(0, 6), hiz: rnd(.85, 1.15), boy: rnd(.94, 1.06), kar: Math.random() < .5 ? 0 : 1, yok: 0, sonuyor: false, sonT: 0, rag: null, kalk: 0, yay: [0, 0, 0, 0], uzan: 0, bak: 0, kan: Math.random() < .75 ? 1 : .15, var: true, av: false, konuk: false, dur: Math.random() < .45 ? rnd(4, 20) : 0, x, z: y, aci: rnd(-3, 3), git: 0 }); return true; }
      z.var = false; return false;
    };
    // Dalga ne zaman: hafif koşunun içinde; planın dışında ise arada bir. Isınma, yürüyüş ve soğuma sakindir
    d.dalgaMi = (bolum, t) => bolum === 'kos' ? t > 6 && (t - 6) % 95 < 45 : bolum === 'serbest' ? t > 60 && (t - 60) % 120 < 35 : false;
    const topla = () => { // kovalayacak en çok beş kişi
      const m = o.mesafe(), u = (z) => z.k.temiz ? 1e9 : Math.min(m[z.k.a] + z.s, m[z.k.b] + z.k.boy - z.s), l = zom.filter((z) => z.var && !z.sonuyor && !z.konuk && u(z) < 95).sort((a, b) => u(a) - u(b)).slice(0, 5); l.forEach((z) => { z.av = true; z.dur = 0; });
      for (const z of zom) { if (l.length >= 4) break; if (z.var && !z.konuk && !z.av && uz(z.x, z.z) > 90 && d.dogur(z, true, [42, 85]) && u(z) < 110) { z.av = true; z.dur = 0; l.push(z); } }
    };
    d.adim = (dt) => {
      const sen = o.sen(), [X, Z] = o.konum(), mes = o.mesafe(), kenar = o.kenar(), kom = o.kom(), eng = o.engel(), acik = o.basladi(), kos = sen.hiz > .5, dalga = acik && kos && d.dalgaMi(...o.bolum()); d.durma = acik ? sikis(d.durma + (kos ? -1.5 : 1) * dt, 0, 9) : 0; /* GPS titremesi durmayı bölmesin */ const istek = dalga || d.durma > 4;
      if (istek && !d.geliyor) topla(); if (!istek && d.geliyor) for (const z of zom) z.av = false; if (istek) { d.t += dt; if (d.t > 6) { d.t = 0; if (zom.filter((z) => z.av && z.var).length < 3) topla(); } } d.geliyor = istek; d.dalga = dalga ? 1 : 0;
      d.enYakin = 999; d.yan = 0;
      for (const z of zom) {
        if (!z.var) { if (Math.random() < dt * .3) d.dogur(z); continue; }
        if (z.sonuyor) { // ışık gelince dizleri çözülür, yığılır, sonra dağılır
          if (!z.rag && !z.yok) o.yig(z); if ((z.sonT += dt) > (z.rag ? 1.9 : 0)) z.yok += dt / 1.6; if (z.yok >= 1) d.dogur(z); continue; }
        if (z.rag) { z.v = 0; if (!z.kalk) { z.x = z.rag.P[0]; z.z = z.rag.P[2]; } if (z.rag.t > 1.9 && (z.kalk || uz(z.x, z.z) > 4)) { disari(z, X, Z, sen.yon); if ((z.kalk += dt / 1.5) >= 1) { z.rag = null; z.kalk = 0; } } continue; } // tökezleyen yerden kalkar
        const u = uz(z.x, z.z); if (u > 340 && !z.konuk) { d.dogur(z); continue; }
        let v = .6 * z.hiz, bakar = u < 34 && acik, kenara = sikis((15 - u) / 7, 0, 1);
        if (z.konuk) { v = 0; bakar = u < 40; }
        else if (z.av) { // kovalayan: yetişir ama sokulmaz
          v = kos && u > 45 ? 1.9 * z.hiz : u < YAKIN ? 0 : (kos ? Math.min(2.6, sen.hiz * .96) : .8) * z.hiz; if (z.k === sen.k) z.y = z.s < sen.s ? 1 : -1; else { const a = mes[z.k.a] + z.s, b = mes[z.k.b] + z.k.boy - z.s; if (Math.min(a, b) > 1e8) { z.av = false; v = .6; } else if (Math.abs(a - b) > 3) z.y = a < b ? -1 : 1; } }
        else if (z.dur > 0) { z.dur -= dt; v = 0; }
        else if (acik && u < 16) v = 0; // yanından geçerken kaldırıma çekilir, bakar
        else if (acik && u < 60) { v = 1 * z.hiz; if (z.k === sen.k) z.y = z.s < sen.s ? -1 : 1; else { const a = mes[z.k.a] + z.s, b = mes[z.k.b] + z.k.boy - z.s; if (Math.min(a, b) < 1e8 && Math.abs(a - b) > 3) z.y = a < b ? 1 : -1; } }
        else if (Math.random() < dt * .03) z.dur = rnd(4, 18);
        if (z.av && v > 1 && u > 7 && Math.random() < dt * .03) { o.yig(z); continue; }
        z.git += ((v ? 1 : 0) - z.git) * Math.min(1, dt * 4); z.s += z.y * v * dt;
        if (z.s < 0 || z.s > z.k.boy) { const n = z.s < 0 ? z.k.a : z.k.b, uc = (k) => k.a === n ? k.b : k.a, sc = kom[n].map((j) => kenar[j]).filter((k) => !k.temiz && (k !== z.k || kom[n].length === 1)), puan = (k) => k === sen.k ? 0 : mes[uc(k)] + k.boy; let k = z.k; if (sc.length) k = z.av ? sc.reduce((a, b) => puan(b) < puan(a) ? b : a) : sc[Math.random() * sc.length | 0];
          if (k === z.k) { z.y *= -1; z.s = sikis(z.s, 0, k.boy); } else { z.k = k; z.y = k.a === n ? 1 : -1; z.s = z.y > 0 ? 0 : k.boy; } }
        const [x, y, dx, dy] = o.yer(z.k, z.s), g = o.gen(z.k) / 2, sr = z.ser * g * .6 * (1 - kenara) + Math.sign(z.ser) * Math.max(2.6, g * .86) * kenara, q = Math.min(1, dt * 3);
        z.x += (x - dy * sr - z.x) * q; z.z += (y + dx * sr - z.z) * q; z.yon = bakar && (z.av || !v) ? Math.atan2(X - z.x, Z - z.z) : v ? Math.atan2(dx * z.y, dy * z.y) : z.aci;
        z.aci += acFark(z.yon, z.aci) * Math.min(1, dt * 3.5); z.v = v;
      }
      // Gövdeler: önce birbirinden, sonra arabalardan, en son koşucudan ayrılırlar
      const y = zom.filter((z) => z.var && !z.sonuyor && Math.abs(z.x - X) < 70 && Math.abs(z.z - Z) < 70);
      for (let i = 0; i < y.length; i++) for (let j = 0; j < i; j++) { const a = y[i], b = y[j], dx = a.x - b.x, dz = a.z - b.z, u = Math.hypot(dx, dz) || .01; if (a.rag || b.rag) continue; if (u < ARA) { if (u < ARA * .86) { sars(a, dx, dz, dt * 9); sars(b, -dx, -dz, dt * 9); } const p = (ARA - u) / 2 / u; a.x += dx * p; a.z += dz * p; b.x -= dx * p; b.z -= dz * p; } }
      for (const z of y) if (!z.rag) { const a = z.x, b = z.z; for (const q of eng) kutudan(z, q); disari(z, X, Z, sen.yon); if (Math.hypot(z.x - a, z.z - b) > .02) sars(z, z.x - a, z.z - b, dt * 14); }
      for (const z of y) { const u = uz(z.x, z.z), q = Math.min(1, dt * 2.5), s = z.yay; z.uzan += ((z.av && u < 13 ? .92 : u < 9 ? .55 : 0) - z.uzan) * q; z.bak += ((u < 26 ? acFark(Math.atan2(X - z.x, Z - z.z), z.aci) : 0) - z.bak) * q;
        for (const i of [0, 1]) { s[i + 2] += (-46 * s[i] - 5.5 * s[i + 2]) * Math.min(dt, .033); s[i] = sikis(s[i] + s[i + 2] * Math.min(dt, .033), -.75, .75); } }
      for (const z of zom) if (z.var && !z.sonuyor && !z.rag) { const u = uz(z.x, z.z); z.evre += dt * z.v / (o.adimBoyu(z) * z.boy); if (u < d.enYakin && (z.av || u < 20)) { d.enYakin = u; d.yan = Math.sin(acFark(Math.atan2(z.z - Z, z.x - X), sen.yon)); } }
    };
    return d;
  }
  return { kur, sars, disari, kutudan, KISI_R };
})();
