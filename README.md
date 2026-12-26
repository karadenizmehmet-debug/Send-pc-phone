# Aktar

Telefon ile bilgisayar arasında dosya ve metin gönderip almak için küçük bir web uygulaması. İki cihazın aynı Wi-Fi'de olması veya Bluetooth gerekmez; internet yeterli. Aynı ağdaysanız masaüstü sürümüyle internetsiz, çok daha hızlı aktarım da yapılır.

Dosyalar bir sunucuya yüklenmez. Bağlantı WebRTC ile doğrudan iki cihaz arasında kurulur ve şifrelidir (DTLS).

## Kullanım

1. İki cihazda da uygulamayı açın: `https://karadenizmehmet-debug.github.io/Send-pc-phone/`
2. Bir cihazda **Kodum** sekmesindeki 6 haneli kodu, diğer cihazın **Bağlan** sekmesine yazın; 6. hanede kendisi bağlanır. Telefonla PC ekranındaki QR kodu okutmak da olur.
3. Bağlantı kurulunca **Dosya seç** (PC'de sürükle-bırak da çalışır) veya metin kutusundaki **ok** düğmesi.
4. Gelen dosya otomatik iner; inmezse satırdaki **İndir** düğmesine basın.
5. Birden fazla dosya seçilirse tek bir ZIP yapılıp gönderilir.
6. Süren bir aktarım, satırdaki **✕** ile iki taraftan da iptal edilebilir.

Cihaz kodu tarayıcıda saklanır, her açılışta aynı kalır. **Yeni kod** ile değiştirilebilir. Son bağlanılan kod da hatırlanır.

## Aynı ağda hızlı aktarım (Windows masaüstü sürümü)

PC ile telefon aynı Wi-Fi'deyse ya da PC telefonun hotspot'una bağlıysa dosyalar internete çıkmadan doğrudan gider. Ağın internet bağlantısı olması gerekmez, hotspot'ta mobil kota harcanmaz.

1. PC'de `Aktar.exe`'yi açın. **📶 Aynı ağda hızlı aktarım** kartında tek bir QR ve adres görünür. Üstteki düğmelerle QR değişir: **Yerel** (`http://192.168.x.x:8765/?k=…`), **🔒 Şifreli** (uzaktan kontrol için) ve **🌐 İnternet**.
2. Telefonda uygulamadaki **📷 QR okut** düğmesiyle (https sayfada çalışır) ya da telefonun kamerasıyla QR'ı okutun. Uygulama içinden okutulan şifreli QR, sayfadan çıkmadan bağlanır; olmazsa sayfa PC'nin adresine gider. Adresi elle de yazabilirsiniz; sayfa açılınca PC'deki 6 haneli kodu girmek yeterli.
3. Gönderme, alma, ZIP ve iptal normal sürümdeki gibi çalışır. Durum satırında "(yerel ağ)" yazar.

Bilinmesi gerekenler:
- Windows güvenlik duvarı ilk açılışta sorarsa **Özel ağlar**'a izin verin.
- Birden fazla ağ kartı varsa **Başka ağ adresi** ile diğer adres seçilir.
- Normal QR (`http`) şifresizdir, bu yüzden o bağlantıda **uzaktan kontrol kapalıdır**. Uzaktan kontrol için kartın altındaki **🔒 şifreli bağlantı** QR'ını okutun: kendinden imzalı sertifika kullanır, telefon bir kez "güvenli değil" uyarısı verir (**Gelişmiş › Devam et**). Sertifikayı doğrulayamadığınız için bu bağlantıyı da yalnızca tanıdığınız ağlarda kullanın.
- Kod yanlış girilirse aynı cihaz 5 denemeden sonra 10 dakika engellenir. Aynı anda tek telefon bağlanabilir.
- Okul Wi-Fi'si cihazları birbirinden yalıtıyorsa (istemci yalıtımı) telefon PC'ye ulaşamaz. O durumda PC'yi telefonun hotspot'una bağlayın ya da normal internet modunu kullanın.
- Telefon ekranı kapanınca bağlantı kopar; PC en geç ~12 saniyede bunu fark eder. Telefona dönünce bağlantı kendiliğinden yeniden kurulur (**Bağlantıyı kes** ile kestiyseniz kurulmaz). Aynı telefon geri gelince eski oturumun yerini alır.
- Telefon ekranı kapanırsa aktarım yarıda kalabilir. Yerel sayfada ekranı açık tutma desteği yoktur (tarayıcı yalnızca `https`'te izin verir).

## Kopunca yeniden bağlanma

- Bağlanan cihaz (genelde telefon) son oturumu 12 saat hatırlar. Uygulama kapatılıp açılınca, ekran kilidinden dönünce ya da Wi-Fi ile mobil veri arasında geçince kendiliğinden geri bağlanır (en çok 8 deneme).
- Kopma anında süren dosya silinmez: iki tarafta **Bekliyor · %…** yazar, aynı cihaz geri bağlanınca kaldığı yerden sürer. Sıradaki dosyalar da bekler. İki cihazda da 1.13.0 ya da üstü gerekir; alınan yarım dosya masaüstü uygulamasında ve APK'da en çok 12 saat, tarayıcıda 30 dakika bekletilir. Uygulama tamamen kapanırsa bekleyen dosyalar kaybolur.
- İki taraftan birinde **Bağlantıyı kes**'e basılırsa geri bağlanmaz. Yarım ve sıradaki dosyalar da bırakılır.
- PC'nin interneti kesilip gelince kodu değişmez.
- Şifreli moddaki uzaktan kontrol, bağlantı geri gelince kendiliğinden sürer. Onay modunda PC'de yeniden onay gerekir.

## Android Paylaş menüsü (APK)

Galeri, WhatsApp, Dosyalarım gibi uygulamalarda **Paylaş › Aktar** seçilen dosya, fotoğraf ya da metin PC'ye gider. Bağlı değilse Aktar açık kaldığı sürece bekler, ilk bağlantıda gönderilir. Birden fazla dosya tek ZIP olur.

## Ekran kapalıyken aktarım (APK)

Aktarım başlayınca bildirim çubuğunda ilerleme görünür; ekran kapansa ya da başka uygulamaya geçilse de sürer. Bağlantı koparsa 10 dakika boyunca arka planda yeniden bağlanmayı dener. Aktarım bitince bildirim kalkar. Uygulama son uygulamalardan kaydırılıp kapatılırsa aktarım durur.

## Aynı ağa kendiliğinden geçiş (APK)

PC'deki Aktar yerel IP adreslerini bağlanınca telefona bildirir. Telefon internetten bağlandıysa bu adresleri Wi-Fi üzerinden dener; ulaşırsa bağlantıyı aynı ağa taşır. Farklı IP bloklarında da çalışır, yeter ki ağ iki blok arasında geçişe izin versin (TCP 8765-8776).

Telefon ayrıca daha önce PC bulduğu son 3 IP bloğunu hatırlar ve kodla bağlanırken onları da tarar; bunun için internet gerekmez.

## Kayıtlı cihazlar

Kodla bağlanılan cihaz **Kayıtlı cihazlar** listesine eklenir, sonraki sefer adına dokunmak yeter. ✏️ ile ad verilir (Okul PC, Ev PC), ✕ ile silinir. PC'nin kodu değişirse yeni kodla bir kez bağlanmak kaydı günceller.

## Uzaktan kontrol (Windows masaüstü sürümü)

`Aktar.exe` açık olan bir bilgisayar, telefondan, tarayıcıdan ya da başka bir `Aktar.exe`'den uzaktan kontrol edilebilir.

1. Kontrol edilecek PC'de **🖥️ Uzaktan kontrol (bu PC)** bölümünü açıp **izin ver**'i işaretleyin.
2. Mod seçin: **Her bağlantıda onay iste** (PC başındaki kişi İzin ver/Reddet'e basar) ya da **Şifreyle bağlan** (en az 8 karakterlik şifre; 5 yanlış denemede 10 dakika kilit).
3. Diğer cihazdan PC'nin koduna bağlanın, **Bu bilgisayarı uzaktan kontrol et**'e basın.
4. Telefonda: parmağı sürükle = imleç izler, dokun = sol tık, basılı tut = sağ tık, basılı tut + sürükle = sol tuşla sürükle, iki parmak aç/kapa = yakınlaştır (yakınken iki parmak = görüntüyü kaydır), normal boyutta iki parmak yukarı/aşağı = fare tekerleği, 🔄 = ekranı yan çevir, ⌨️ = klavye ve özel tuşlar. PC'den: fare ve klavye doğrudan çalışır, Ctrl + tekerlek = yakınlaştır.
5. Oturum sürerken PC ekranının üstünde kırmızı **"Uzaktan kontrol ediliyor"** bandı görünür; **Bitir** ile hemen kesilir.

İsteğe bağlı: **Windows açılınca arka planda başlat** ve **kapatınca saatin yanındaki simgede çalış**.

## PC'ye uygulama olarak kurma (Windows)

1. ZIP'i bir klasöre çıkarın.
2. `Kur.bat` dosyasına çift tıklayın. Yönetici izni gerekmez.
3. Uygulama `%LOCALAPPDATA%\Aktar` klasörüne kopyalanır, masaüstüne ve Başlat menüsüne **Aktar** kısayolu eklenir. Kısayol uygulamayı Edge'de (yoksa Chrome'da) kendi penceresinde açar. Sayfa PC'den yüklendiği için GitHub'ın açılması gerekmez.

Güncellemek için yeni ZIP'teki `Kur.bat`'ı tekrar çalıştırın. Kaldırmak için `Kaldir.bat`.

## Bilinmesi gerekenler

- Aktarım sırasında iki sayfa da açık kalmalı. Telefon ekranı kapanırsa veya sekme arka plana atılırsa aktarım yarıda kalabilir.
- Masaüstü uygulaması ve APK gelen dosyayı parça parça diske yazar. Tarayıcıda dosya tamamlanana kadar bellekte tutulur; birkaç GB'lık tek dosya orada sorun çıkarabilir.
- Birden fazla dosyanın toplamı 500 MB'ı geçerse ZIP yapılmaz, ayrı ayrı gönderilir.
- Doğrudan bağlantı engelli ağlarda WebRTC önce Metered'ın ücretsiz ortak **Open Relay** TURN sunucusunu (80/443, TLS) dener; veri yine uçtan uca şifrelidir (DTLS).
- Eşleştirme için PeerJS'in ücretsiz genel sunucusu (`0.peerjs.com`) kullanılır. Bu sunucu yalnızca iki cihazı tanıştırır, dosya oradan geçmez.
- **Aktarıcı modu:** Doğrudan bağlantı 12 saniyede kurulamazsa (okul/kurum ağları WebRTC'yi engelleyebilir) uygulama kendiliğinden ücretsiz Piping Server'a (`ppng.io`) geçer. Bu sunucu veriyi saklamaz, iki cihaz bağlıyken akıtır. Dosyalar göndermeden önce tarayıcıda AES-GCM ile şifrelenir; anahtar iki cihaz arasında ECDH ile üretilir, sunucu içeriği göremez. Durum satırında "(aktarıcı üzerinden)" yazar. Hız için 3 paralel hat kullanılır; kesilen parçalar yeniden denenir.
- Kodu bilen herkes bağlanmayı deneyebilir. Kodu yalnızca kendi cihazınızda kullanın, gerekirse **Yeni kod** ile değiştirin.

## Dosyalar

```
index.html       Uygulama (HTML/CSS/JS tek dosya)
sw.js            Service worker (çevrimdışı önbellek, güncelleme)
manifest.json    PWA bilgileri
lib/             PeerJS 1.5.5, qrcode-generator, fflate (ZIP), jsQR (QR okuma), Inter yazı tipi (SIL OFL) — yerel kopya
icons/           Uygulama simgeleri
```

## Yayınlama

Repo ayarlarında **Pages → Branch: main / (root)** seçin. Her sürümde `index.html` içindeki `APP_VERSION` ile `sw.js` içindeki `SURUM` birlikte artırılır.

© Mehmet Karadeniz, 2026-2027

## Android uygulaması (APK)

`android-app/` klasörü, aynı `index.html`'i Capacitor ile Android uygulamasına saran projedir. GitHub Actions (`.github/workflows/apk.yml`) her değişiklikte APK derler ve **Releases › apk** sayfasına `Aktar.apk` olarak koyar.

APK'nın farkı: uygulama içinde kamera ile QR okur, yerel ağa tarayıcı/sertifika sorunu olmadan bağlanır (uzaktan kontrol dahil), alınan dosyaları `Belgeler/Aktar` klasörüne kaydeder ve "Aç" ile başka uygulamada açar. Ekran kilidinden dönünce bağlantıyı kendiliğinden yeniler.

© Mehmet Karadeniz, 2026-2027

## Otomatik derleme

`git push` ile hem APK hem Windows `Aktar.exe` GitHub Actions'ta derlenir ve **Releases** sayfasına konur: [`apk`](https://github.com/karadenizmehmet-debug/Send-pc-phone/releases/tag/apk) ve [`pc`](https://github.com/karadenizmehmet-debug/Send-pc-phone/releases/tag/pc). Uygulamalar açılışta yeni sürüm olup olmadığına bakar ve "Güncelle" düğmesi gösterir.
