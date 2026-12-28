// En önce çalışır, eski tarayıcıda da okunur: sayfa açılmazsa nedenini söyler.
(function () {
  function soyle(t) { var b = document.getElementById('uyari'); if (b) { b.hidden = false; b.textContent = t; } }
  if (!Array.prototype.findLast || !window.DecompressionStream) soyle('Bu telefonun yazılımı oyun için eski. iPhone’da iOS 16.4 ya da yenisi gerekir: Ayarlar, Genel, Yazılım Güncelleme.');
  window.addEventListener('error', function (e) { if (e.message) soyle('Bir şey bozuldu. Bu yazının görüntüsünü gönder: ' + e.message); });
  window.addEventListener('unhandledrejection', function (e) { soyle('Bir şey bozuldu. Bu yazının görüntüsünü gönder: ' + (e.reason && e.reason.message || e.reason)); });
})();
