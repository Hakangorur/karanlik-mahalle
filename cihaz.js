// Telefonla konuşan tek yer: konum, titreşim, ekranı açık tutma. Web'de tarayıcıyı, uygulama kabuğunda (Capacitor) telefonun kendi hizmetini kullanır.
// Kabukta konum ekran kilitliyken de gelir; web'de gelmez. Konum hiçbir yere gönderilmez.
const Cihaz = (() => {
  const kabuk = !!window.Capacitor?.isNativePlatform?.(), eklenti = () => window.Capacitor.registerPlugin?.('BackgroundGeolocation') || window.Capacitor.Plugins?.BackgroundGeolocation;
  const YANLIS = { 1: kabuk ? 'Konum izni kapalı. Ayarlar’dan Karanlık mahalle için “Kullanırken” seç.' : /iPhone|iPad/.test(navigator.userAgent) ? 'Oyun konumun olmadan başlamaz, çünkü ekrandaki kişi sen yürüdükçe ilerler. Ayarlar, Gizlilik, Konum Servisleri, Safari’den “Kullanırken” seç, sayfayı yenile. Bağlantıyı WhatsApp ya da Instagram içinde açtıysan Safari’de aç.' : 'Oyun konumun olmadan başlamaz, çünkü ekrandaki kişi sen yürüdükçe ilerler. Adres çubuğundaki simgeden konuma izin ver, sayfayı yenile. Bağlantıyı WhatsApp ya da Instagram içinde açtıysan tarayıcıda aç.', 2: 'Telefon konumu bulamadı. Açık havaya çık.', 3: 'Konum bulunamadı. Açık havaya çık, yeniden dene.' };
  let uyku = null;
  return {
    kabuk,
    // al(enlem, boylam, doğruluk, hız, an); zayif(): ölçüm kesildi. İlk ölçümde çözülür
    konum: (al, zayif) => new Promise((ol, hata) => { let ilk = true; const ver = (...a) => { al(...a); if (ilk) { ilk = false; ol(); } };
      if (kabuk) { eklenti().addWatcher({ backgroundTitle: 'Karanlık mahalle', backgroundMessage: 'Koşun sürüyor.', requestPermissions: true, stale: false, distanceFilter: 0 }, (p, e) => { if (e) return ilk ? hata(new Error(YANLIS[e.code === 'NOT_AUTHORIZED' ? 1 : 2])) : zayif(); ver(p.latitude, p.longitude, p.accuracy, p.speed); }).catch(() => hata(new Error(YANLIS[2]))); return; }
      if (!navigator.geolocation) return hata(new Error('Bu sayfa konum alamıyor.')); const no = navigator.geolocation.watchPosition((p) => ver(p.coords.latitude, p.coords.longitude, p.coords.accuracy, p.coords.speed), (e) => { if (ilk) { ilk = false; navigator.geolocation.clearWatch(no); hata(new Error(YANLIS[e.code])); } else zayif(); }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 30000 }); }),
    titre: (ms) => { try { navigator.vibrate?.(ms); } catch {} },
    async uyanik(iste) { try { if (iste && !document.hidden && !uyku) { uyku = await navigator.wakeLock?.request('screen'); uyku?.addEventListener('release', () => { uyku = null; }); } } catch {} },
  };
})();
