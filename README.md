# Aktar

Telefon ile bilgisayar arasında dosya ve metin gönderip almak için küçük bir web uygulaması. İki cihazın aynı Wi-Fi'de olması veya Bluetooth gerekmez; internet yeterli.

Dosyalar bir sunucuya yüklenmez. Bağlantı WebRTC ile doğrudan iki cihaz arasında kurulur ve şifrelidir (DTLS).

## Kullanım

1. İki cihazda da uygulamayı açın: `https://karadenizmehmet-debug.github.io/Send-pc-phone/`
2. Bir cihazda görünen 6 haneli kodu diğer cihaza girip **Bağlan**'a basın. Telefonla PC ekranındaki QR kodu okutmak da olur.
3. Bağlantı kurulunca **Dosya seç** (PC'de sürükle-bırak da çalışır) veya **Metni gönder**.
4. Gelen dosya otomatik iner; inmezse satırdaki **İndir** düğmesine basın.
5. Birden fazla dosya seçilirse tek bir ZIP yapılıp gönderilir.
6. Süren bir aktarım, satırdaki **✕** ile iki taraftan da iptal edilebilir.

Cihaz kodu tarayıcıda saklanır, her açılışta aynı kalır. **Yeni kod** ile değiştirilebilir. Son bağlanılan kod da hatırlanır.

## PC'ye uygulama olarak kurma (Windows)

1. ZIP'i bir klasöre çıkarın.
2. `Kur.bat` dosyasına çift tıklayın. Yönetici izni gerekmez.
3. Uygulama `%LOCALAPPDATA%\Aktar` klasörüne kopyalanır, masaüstüne ve Başlat menüsüne **Aktar** kısayolu eklenir. Kısayol uygulamayı Edge'de (yoksa Chrome'da) kendi penceresinde açar. Sayfa PC'den yüklendiği için GitHub'ın açılması gerekmez.

Güncellemek için yeni ZIP'teki `Kur.bat`'ı tekrar çalıştırın. Kaldırmak için `Kaldir.bat`.

## Bilinmesi gerekenler

- Aktarım sırasında iki sayfa da açık kalmalı. Telefon ekranı kapanırsa veya sekme arka plana atılırsa aktarım yarıda kalabilir.
- Gelen dosya tamamlanana kadar bellekte tutulur. Telefonda birkaç GB'lık tek dosya sorun çıkarabilir.
- Eşleştirme için PeerJS'in ücretsiz genel sunucusu (`0.peerjs.com`) kullanılır. Bu sunucu yalnızca iki cihazı tanıştırır, dosya oradan geçmez.
- **Aktarıcı modu:** Doğrudan bağlantı 12 saniyede kurulamazsa (okul/kurum ağları WebRTC'yi engelleyebilir) uygulama kendiliğinden ücretsiz Piping Server'a (`ppng.io`) geçer. Bu sunucu veriyi saklamaz, iki cihaz bağlıyken akıtır. Dosyalar göndermeden önce tarayıcıda AES-GCM ile şifrelenir; anahtar iki cihaz arasında ECDH ile üretilir, sunucu içeriği göremez. Durum satırında "(aktarıcı üzerinden)" yazar. Hız için 4 paralel hat kullanılır; kesilen parçalar yeniden denenir.
- Kodu bilen herkes bağlanmayı deneyebilir. Kodu yalnızca kendi cihazınızda kullanın, gerekirse **Yeni kod** ile değiştirin.

## Dosyalar

```
index.html       Uygulama (HTML/CSS/JS tek dosya)
sw.js            Service worker (çevrimdışı önbellek, güncelleme)
manifest.json    PWA bilgileri
lib/             PeerJS 1.5.5, qrcode-generator, fflate (ZIP) — yerel kopya
icons/           Uygulama simgeleri
```

## Yayınlama

Repo ayarlarında **Pages → Branch: main / (root)** seçin. Her sürümde `index.html` içindeki `APP_VERSION` ile `sw.js` içindeki `SURUM` birlikte artırılır.

© Mehmet Karadeniz, 2026-2027
