// Aktar masaüstü uygulaması (Mehmet Karadeniz, 2026-2027)
const { app, BrowserWindow, shell, Menu, session, ipcMain, desktopCapturer, screen, Tray, nativeImage, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const TEST = !!process.env.AKTAR_TEST;
let girdi = null;
const yerel = require('./yerel');
const depo = require('./depo');
if (process.platform === 'win32') {
  try { girdi = require('./girdi'); } catch (e) { console.error('Girdi modülü yüklenemedi:', e); }
}

// Aynı anda tek kopya
if (!app.requestSingleInstanceLock()) { app.quit(); }
// WebRTC'de yerel IP'leri .local adlarıyla gizleme: aynı ağdaki telefon PC'yi doğrudan bulabilsin (aksi halde hep aktarıcıya düşer)
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns');

let pencere = null, afis = null, tepsi = null, cikiliyor = false;
let ayar = { giris: false, tepside: false };
let ukAcik = false;   // uzaktan kontrol oturumu açık mı (girdi yalnızca o zaman uygulanır)
const gizliBasla = process.argv.includes('--gizli');

function simge() { return path.join(__dirname, 'icons', process.platform === 'win32' ? 'aktar.ico' : 'icon-192.png'); }

function ac() {
  pencere = new BrowserWindow({
    width: 480, height: 860, minWidth: 360, minHeight: 600,
    title: 'Aktar', icon: simge(), autoHideMenuBar: true, show: !gizliBasla,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      backgroundThrottling: false   // simge durumundayken de bağlantı ve ekran aktarımı sürsün
    }
  });
  Menu.setApplicationMenu(null);
  if (TEST && process.env.AKTAR_TEST_URL) pencere.loadURL(process.env.AKTAR_TEST_URL);
  else pencere.loadFile(path.join(__dirname, 'index.html'));

  pencere.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  pencere.webContents.on('will-navigate', (e, url) => {
    if (TEST) return;
    if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); }
  });
  pencere.on('close', (e) => {
    if (ayar.tepside && !cikiliyor) { e.preventDefault(); pencere.hide(); tepsiKur(); }
  });
  // Süren ya da bekleyen aktarım varken Electron pencereyi sessizce kapatmaz: kullanıcıya sor
  pencere.webContents.on('will-prevent-unload', (e) => {
    const s = TEST ? Number(process.env.AKTAR_TEST_KAPAT || 0) : dialog.showMessageBoxSync(pencere, {
      type: 'question', buttons: ['Kapat', 'Vazgeç'], defaultId: 1, cancelId: 1, title: 'Aktar',
      message: 'Aktarım henüz bitmedi.', detail: 'Kapatırsan yarım kalan ve sırada bekleyen dosyalar kaybolur.'
    });
    if (s === 0) e.preventDefault(); else cikiliyor = false;
  });
  if (TEST) pencere.webContents.on('console-message', (_e, _l, m) => console.log('[sayfa] ' + m));
}

function goster() { if (!pencere) return; if (pencere.isMinimized()) pencere.restore(); pencere.show(); pencere.focus(); }

function tepsiKur(zorla) {
  if (tepsi || (!ayar.tepside && !zorla)) return;
  tepsi = new Tray(nativeImage.createFromPath(simge()));
  tepsi.setToolTip('Aktar');
  tepsi.setContextMenu(Menu.buildFromTemplate([
    { label: 'Aktar\'ı göster', click: goster },
    { type: 'separator' },
    { label: 'Çıkış', click: () => { cikiliyor = true; app.quit(); } }
  ]));
  tepsi.on('click', goster);
}
function tepsiKaldir() { if (tepsi) { tepsi.destroy(); tepsi = null; } }

function afisAc(kim) {
  if (afis) return;
  const ekran = screen.getPrimaryDisplay().workArea;
  const g = 380, y = 40;
  afis = new BrowserWindow({
    width: g, height: y, x: Math.round(ekran.x + (ekran.width - g) / 2), y: ekran.y,
    frame: false, resizable: false, movable: true, minimizable: false, maximizable: false,
    alwaysOnTop: true, skipTaskbar: true, focusable: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true }
  });
  afis.setAlwaysOnTop(true, 'screen-saver');
  afis.loadFile(path.join(__dirname, 'afis.html'), { query: { kim } });
  afis.once('ready-to-show', () => afis && afis.showInactive());
  afis.on('closed', () => { afis = null; });
}
function afisKapat() { if (afis) { afis.destroy(); afis = null; } }

function girisAyari() {
  if (process.platform !== 'win32' || TEST) return;
  const exe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;  // taşınabilir exe'nin gerçek yeri
  app.setLoginItemSettings({ openAtLogin: !!ayar.giris, path: exe, args: ['--gizli'] });
}

// ---------- IPC ----------
ipcMain.handle('ekran-kaynak', async () => {
  const ana = screen.getPrimaryDisplay();
  const kaynaklar = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } });
  const k = kaynaklar.find(s => s.display_id === String(ana.id)) || kaynaklar[0];
  if (!k) throw new Error('Ekran bulunamadı');
  return { id: k.id, w: Math.round(ana.size.width * ana.scaleFactor), h: Math.round(ana.size.height * ana.scaleFactor) };
});

// Yedek ekran yakalama: görüntü akışı siyah gelirse (bazı ekran kartlarında) ekranın anlık görüntüsü JPEG olarak alınır
ipcMain.handle('ekran-kare', async (e, genislik, kalite) => {
  const ana = screen.getPrimaryDisplay();
  const w = Math.max(320, Math.min(1920, genislik | 0)), h = Math.round(w * ana.size.height / ana.size.width);
  const kaynaklar = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: w, height: h } });
  const k = kaynaklar.find(s => s.display_id === String(ana.id)) || kaynaklar[0];
  if (!k || k.thumbnail.isEmpty()) return null;
  return k.thumbnail.toJPEG(Math.max(30, Math.min(90, kalite | 0)));
});

ipcMain.on('girdi', (e, o) => {
  if (!pencere || e.sender !== pencere.webContents || !ukAcik || !o || typeof o !== 'object') return;
  let x = null, y = null;
  if (typeof o.x === 'number' && typeof o.y === 'number') {
    const d = screen.getPrimaryDisplay(), b = d.bounds, s = d.scaleFactor;
    x = Math.round((b.x + Math.min(1, Math.max(0, o.x)) * b.width) * s);
    y = Math.round((b.y + Math.min(1, Math.max(0, o.y)) * b.height) * s);
  }
  if (TEST) { console.log('GIRDI ' + JSON.stringify({ ...o, px: x, py: y })); return; }
  try { girdi && girdi.uygula(o, x, y); } catch (err) { console.error('girdi', err); }
});

ipcMain.on('oturum', (e, acik, kim) => {
  if (!pencere || e.sender !== pencere.webContents) return;
  ukAcik = acik;
  if (acik) afisAc(kim); else afisKapat();
});

// Alınan dosyayı aç / klasörde göster: yalnızca bu uygulamanın kaydettiği yollar; çalıştırılabilir türler açılmaz
const kaydedilen = new Set();
const TEHLIKELI = /\.(exe|bat|cmd|com|scr|msi|msp|ps1|psm1|vbs|vbe|js|jse|wsf|wsh|hta|jar|reg|dll|cpl|pif|lnk|url|appx|msix|iso|chm|inf|scf|docm|xlsm|pptm)$/i;
ipcMain.handle('dosya-ac', async (e, yol, klasor) => {
  if (!pencere || e.sender !== pencere.webContents || !kaydedilen.has(yol)) return false;
  if (klasor) { shell.showItemInFolder(yol); return true; }
  if (TEHLIKELI.test(yol)) return false;
  return (await shell.openPath(yol)) === '';
});

// Gelen dosya parçalar hâlinde doğrudan İndirilenler klasörüne yazılır
const anaPencere = (e) => !!pencere && e.sender === pencere.webContents;
const depoIslemi = (ad, is) => ipcMain.handle(ad, (e, ...a) => { if (!anaPencere(e)) throw new Error('yetki'); return is(...a); });
depoIslemi('dosya-bas', (id) => depo.bas(app.getPath('downloads'), id));
depoIslemi('dosya-yaz', (id, veri) => depo.yaz(id, veri));
depoIslemi('dosya-bitir', async (id, ad) => { const yol = await depo.bitir(id, ad); kaydedilen.add(yol); return yol; });
depoIslemi('dosya-sil', (id) => depo.sil(id));

// Yerel ağ aktarımı: yalnızca ana pencere açıp kapatabilir
// Windows güvenlik duvarı: telefonun yerel ağdan 8765-8776 portlarına gelmesine izin ver (yönetici onayı ister)
ipcMain.handle('guvenlik-duvari', () => new Promise((coz) => {
  if (process.platform !== 'win32') { coz(false); return; }
  const prog = process.execPath.replace(/'/g, "''");
  const komut = "/c netsh advfirewall firewall delete rule name=all program=\"" + prog + "\" & " +
    'netsh advfirewall firewall delete rule name=AktarYerel & ' +
    'netsh advfirewall firewall add rule name=AktarYerel dir=in action=allow protocol=TCP localport=8765-8776 profile=any';
  const ps = "$p = Start-Process cmd -Verb RunAs -WindowStyle Hidden -Wait -PassThru -ArgumentList '" + komut.replace(/'/g, "''") + "'; exit $p.ExitCode";
  require('child_process').execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { windowsHide: true }, (hata) => coz(!hata));
}));
ipcMain.handle('bilgisayar-adi', () => require('os').hostname());
ipcMain.handle('yerel-ac', async (e, ac) => {
  if (!pencere || e.sender !== pencere.webContents) return null;
  try {
    if (ac) return await yerel.baslat(app.getPath('userData'));
    yerel.durdur();
    return yerel.bilgi();
  } catch (err) { return { acik: false, hata: String(err && err.code || err), adresler: [] }; }
});

ipcMain.on('afis-bitir', () => { if (pencere) pencere.webContents.send('bitir'); afisKapat(); });

ipcMain.on('one', (e, acik) => {
  if (!pencere) return;
  if (acik) { goster(); pencere.setAlwaysOnTop(true); pencere.flashFrame(true); }
  else { pencere.setAlwaysOnTop(false); pencere.flashFrame(false); }
});

ipcMain.on('ayar', (e, o) => {
  if (!pencere || e.sender !== pencere.webContents || !o) return;
  ayar = { giris: !!o.giris, tepside: !!o.tepside };
  girisAyari();
  // Gizli başlatıldıysa pencere görünene kadar simge kalır, yoksa uygulamaya ulaşılamaz
  if (ayar.tepside || !pencere.isVisible()) tepsiKur(true); else tepsiKaldir();
});

app.on('second-instance', goster);

app.whenReady().then(() => {
  depo.temizle(app.getPath('downloads'));
  // Gelen dosyalar sormadan İndirilenler klasörüne kaydedilsin
  session.defaultSession.on('will-download', (e, item) => {
    const klasor = app.getPath('downloads');
    const ad = item.getFilename();
    const uzanti = path.extname(ad), kok = path.basename(ad, uzanti);
    let hedef = path.join(klasor, ad), n = 1;
    while (fs.existsSync(hedef)) hedef = path.join(klasor, `${kok} (${n++})${uzanti}`);
    item.setSavePath(hedef);
    item.once('done', (_, durum) => {
      if (durum === 'completed') kaydedilen.add(hedef);
      if (durum === 'completed' && pencere) pencere.webContents.executeJavaScript(
        `bildir(${JSON.stringify('İndirilenler klasörüne kaydedildi')})`).catch(() => {});
    });
  });
  ac();
  if (gizliBasla) tepsiKur(true);
});

app.on('before-quit', () => { cikiliyor = true; });
app.on('will-quit', () => yerel.durdur());
app.on('window-all-closed', () => app.quit());
