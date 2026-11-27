// Aktar masaüstü uygulaması (Mehmet Karadeniz, 2026-2027)
const { app, BrowserWindow, shell, Menu, session } = require('electron');
const path = require('path');

// Aynı anda tek pencere
if (!app.requestSingleInstanceLock()) { app.quit(); }

let pencere;
function ac() {
  pencere = new BrowserWindow({
    width: 480, height: 860, minWidth: 360, minHeight: 600,
    title: 'Aktar',
    icon: path.join(__dirname, 'icons', 'aktar.ico'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  Menu.setApplicationMenu(null);
  pencere.loadFile(path.join(__dirname, 'index.html'));

  // Bağlantılar (ör. gelen metindeki link) varsayılan tarayıcıda açılsın
  pencere.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  pencere.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); }
  });
}

app.on('second-instance', () => {
  if (pencere) { if (pencere.isMinimized()) pencere.restore(); pencere.focus(); }
});

app.whenReady().then(() => {
  // Gelen dosyalar sormadan İndirilenler klasörüne kaydedilsin
  session.defaultSession.on('will-download', (e, item) => {
    const klasor = app.getPath('downloads');
    const ad = item.getFilename();
    const uzanti = path.extname(ad), kok = path.basename(ad, uzanti);
    const fs = require('fs');
    let hedef = path.join(klasor, ad), n = 1;
    while (fs.existsSync(hedef)) hedef = path.join(klasor, `${kok} (${n++})${uzanti}`);
    item.setSavePath(hedef);
    item.once('done', (_, durum) => {
      if (durum === 'completed' && pencere) pencere.webContents.executeJavaScript(
        `bildir(${JSON.stringify('İndirilenler klasörüne kaydedildi')})`).catch(() => {});
    });
  });
  ac();
});

app.on('window-all-closed', () => app.quit());
