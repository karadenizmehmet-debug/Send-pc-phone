# Aktar masaüstü (Windows, tek dosya)

Electron 22 ile paketlenir (Windows 7 dahil çalışır). Çıktı: kurulumsuz tek dosya `Aktar.exe`.

Derleme (Linux veya Windows'ta, Node 18+):

```
cp ../index.html ../manifest.json . && cp -r ../lib ../icons .
npm install
npx electron-packager . Aktar --platform=win32 --arch=x64 --electron-version=22.3.27 --out=paket --overwrite \
  --asar.unpack='**/*.node' --ignore='^/paket' --ignore='/node_modules/koffi/(src|doc|vendor)' \
  --ignore='/node_modules/koffi/build/koffi/(?!win32_x64)' --ignore='/node_modules/(electron|electron-builder|app-builder|@electron)'
node ikon.js paket/Aktar-win32-x64/Aktar.exe icons/aktar.ico package.json
npx electron-builder --win portable --x64 --prepackaged paket/Aktar-win32-x64
```

Uzaktan kontrol: ekran `desktopCapturer` ile yakalanır, fare/klavye `girdi.js` içinde `koffi` ile `user32.dll` (`SetCursorPos`, `mouse_event`, `keybd_event`, `SendInput`) çağrılarak verilir. Girdi yalnızca onaylanmış bir oturum açıkken uygulanır.

Yerel ağ: `yerel.js` (`ws` paketi) ana işlemde HTTP + WebSocket sunucusu açar (8765'ten başlayarak boş port). Telefon sayfayı bu sunucudan yükler. PC penceresi `127.0.0.1` üzerinden jetonla bağlanır, sunucu iki taraf arasında çerçeve taşır. `index.html`, `lib`, `icons` ve `manifest.json` derlemeden önce bu klasöre kopyalanmalıdır (yukarıdaki `cp` satırı).

Gelen dosyalar sormadan **İndirilenler** klasörüne kaydedilir. Metindeki bağlantılar varsayılan tarayıcıda açılır.

© Mehmet Karadeniz, 2026-2027
