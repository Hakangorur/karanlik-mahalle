// Ses: alçaktan başlar, yavaş yükselir. Ani patlama, siren, korna ve ayak sesi yoktur.
function SesKur(o) {
  let c, ana, orta, k = {}, acik = true, ruzgar; const sikis = (v, a, b) => Math.max(a, Math.min(b, v));
  const osc = (f, t, s, g, tip = 'sine') => { if (!c) return; const q = c.createOscillator(), v = c.createGain(), z = c.currentTime + t; q.type = tip; q.frequency.value = f; v.gain.setValueAtTime(0, z); v.gain.linearRampToValueAtTime(g, z + .35); v.gain.exponentialRampToValueAtTime(.0008, z + s); q.connect(v).connect(ana); q.start(z); q.stop(z + s); };
  const cal = (b, g0, pan) => { const s = c.createBufferSource(), g = c.createGain(), p = pan && c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = b; s.loop = true; g.gain.value = g0; s.connect(g); p ? g.connect(p).connect(orta) : g.connect(orta); return { s, g, p }; };
  const al = async (ad) => c.decodeAudioData(await (await fetch(ad)).arrayBuffer());
  function hava() { // rüzgâr: süzülmüş gürültü, gücü ve tınısı ağır ağır değişir
    const n = c.sampleRate * 6, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let e = 0; for (let i = 0; i < n; i++) { e = e * .985 + (Math.random() * 2 - 1) * .11; d[i] = e; } for (let i = 0; i < 9000; i++) { const t = i / 9000; d[i] = d[i] * t + d[n - 9000 + i] * (1 - t); } }
    const r = cal(b, 0), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 340; f.Q.value = .8; r.g.disconnect(); r.g.connect(f).connect(orta); r.s.loopEnd = 6 - 9000 / c.sampleRate; for (const [hz, der, he] of [[.07, 170, f.frequency], [.11, 60, f.frequency]]) { const l = c.createOscillator(), m = c.createGain(); l.frequency.value = hz; m.gain.value = der; l.connect(m).connect(he); l.start(); } r.s.start(); ruzgar = r;
  }
  // Gerilim: zombi uzaklığına bağlı yaylı benzeri katman. Re minör; yaklaştıkça sesler eklenir, tını açılır, titreme hızlanır. Hepsi yavaş geçişle
  let ger; function gerilim(c, cikis) {
    const top = c.createGain(), sz = c.createBiquadFilter(), tit = c.createGain(), lfo = c.createOscillator(), der = c.createGain(); sz.type = 'lowpass'; sz.frequency.value = 220; sz.Q.value = .9; top.gain.value = 0; tit.gain.value = .8; lfo.frequency.value = .8; der.gain.value = .0; lfo.connect(der).connect(tit.gain); lfo.start(); tit.connect(sz).connect(top).connect(cikis);
    const uz = c.createDelay(1), geri = c.createGain(), isl = c.createGain(); uz.delayTime.value = .37; geri.gain.value = .45; isl.gain.value = .35; top.connect(uz); uz.connect(geri).connect(uz); uz.connect(isl).connect(cikis);
    const kat = [[36.71, 73.42], [110, 146.83], [174.61, 220], [233.08, 277.18], [440, 466.16]].map((l, i) => { const g = c.createGain(); g.gain.value = 0; g.connect(tit); for (const f of l) for (const d of [-6, 5]) { const q = c.createOscillator(), h = c.createGain(); q.type = i ? 'sawtooth' : 'triangle'; q.frequency.value = f; q.detune.value = d + i; h.gain.value = [.30, .10, .075, .055, .022][i]; q.connect(h).connect(g); q.start(); } return g; });
    return (t, kovala, z = c.currentTime) => { const v = Math.min(1, t * (.8 + .2 * kovala)); top.gain.setTargetAtTime(.04 + .34 * v, z, 2.2); sz.frequency.setTargetAtTime(200 + 1500 * v * v, z, 2.6); lfo.frequency.setTargetAtTime(.8 + 4.4 * v, z, 3); der.gain.setTargetAtTime(.02 + .16 * v, z, 3); kat.forEach((g, i) => g.gain.setTargetAtTime(Math.max(0, Math.min(1, v * 5.2 - i * .95 + (i ? 0 : .5))), z, 2 + i * .4)); };
  }
  // Varil ateşi yaklaştıkça duyulur; arada bir uzaktan gıcırtı ya da (gece) baykuş gelir. İkisi de kısık ve yumuşak başlar
  const uzakS = {}; let uzakT = 25;
  return { gerilim,
    ates(u, yan, gun) { if (!c) return; const b = o.basladi(), z = c.currentTime, v = Math.max(0, 1 - u / 22); k.ates?.g.gain.setTargetAtTime(b ? v * v * .42 : 0, z, .8); k.ates?.p?.pan.setTargetAtTime(sikis(yan, -1, 1) * .7, z, .4);
      if (b && acik && z > uzakT) { uzakT = z + 38 + Math.random() * 50; const q = uzakS[gun < .3 && Math.random() < .4 ? 'baykus' : 'gicirti']; if (!q || c.state !== 'running') return; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.(); s.buffer = q; s.playbackRate.value = .85 + Math.random() * .2; g.gain.value = .09; s.connect(g); p ? (p.pan.value = Math.random() * 1.6 - .8, g.connect(p).connect(orta)) : g.connect(orta); s.start(); } },
    async ac() {
      const A = window.AudioContext || window.webkitAudioContext; if (!A || c) return; c = new A(); c.resume(); ana = c.createGain(); orta = c.createGain(); const sik = c.createDynamicsCompressor(); sik.threshold.value = -14; sik.ratio.value = 5; orta.connect(ana); ana.connect(sik).connect(c.destination); hava(); ger = gerilim(c, orta);
      for (const ad of ['ugultu', 'nefes', 'kalp']) try { const r = cal(await al(`korku_${ad}.mp3`), 0, ad === 'nefes'); r.s.start(); k[ad] = r; } catch {}
      try { const b = await al('ses_ates.mp3'), r = cal(b, 0, true); r.s.loopStart = .1; r.s.loopEnd = 20.1; r.s.start(0, .1); k.ates = r; for (const ad of ['gicirti', 'baykus']) uzakS[ad] = await al(`ses_${ad}.mp3`); } catch {}
      try { const iki = await Promise.all(['zemin', 'tempo'].map((ad) => al(`muzik_${ad}.mp3`))), t = c.currentTime + .1; iki.forEach((b, i) => { const r = cal(b, 0); r.s.loopStart = .05; r.s.loopEnd = 40.05; r.s.start(t, .05); k[i ? 'tempo' : 'zemin'] = r; }); } catch {}
    },
    ayar(d, y, dalga = 0) { // d: en yakın zombi (m), y: hangi yanda, dalga: kovalıyorlar mı
      if (!c) return; const b = o.basladi(); ger?.(b ? sikis((45 - d) / 37, 0, 1) : 0, dalga); const a = (n, v, s = 1.2) => k[n]?.g.gain.setTargetAtTime(b ? v : 0, c.currentTime, s), t = sikis((45 - d) / 37, 0, 1);
      a('ugultu', .30 + t * .25 + dalga * .1); a('nefes', t * t * .6); a('kalp', dalga * (.25 + t * .4), 2); a('zemin', .30, 2.5); a('tempo', dalga ? .46 : o.kos() ? .26 : .06, 3.5); ruzgar?.g.gain.setTargetAtTime(b ? .5 - dalga * .2 : 0, c.currentTime, 2);
      k.nefes?.p?.pan.setTargetAtTime(sikis(y, -1, 1) * .85, c.currentTime, .3);
    },
    aydinlik() { [196, 246.9, 293.7, 392].forEach((f, i) => { osc(f, i * .14, 3.6, .07); osc(f * 2.003, i * .14 + .05, 2.4, .018, 'triangle'); }); },
    ton(kos) { osc(kos ? 392 : 294, 0, 1, .09); osc(kos ? 523 : 220, .22, 1.2, .09); }, haber() { osc(329.6, 0, 1.6, .05); osc(440, .3, 2, .045); },
    degis() { acik = !acik; if (ana) ana.gain.setTargetAtTime(acik ? 1 : 0, c.currentTime, .1); return acik; }, durum: () => Object.fromEntries(Object.entries(k).map(([a, v]) => [a, +v.g.gain.value.toFixed(3)])), dur(d) { if (c) d ? c.suspend() : c.resume(); },
  };
}
