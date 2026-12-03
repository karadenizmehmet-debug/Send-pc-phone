// Aktar masaüstü köprüsü (Mehmet Karadeniz, 2026-2027)
// Sayfaya yalnızca bu sınırlı işlevler açılır; Node.js erişimi verilmez.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('aktarMasaustu', {
  ekranKare: (g, q) => ipcRenderer.invoke('ekran-kare', g, q),
  ekranKaynagi: () => ipcRenderer.invoke('ekran-kaynak'),
  girdi: (o) => ipcRenderer.send('girdi', o),
  oturum: (acik, kim) => ipcRenderer.send('oturum', !!acik, String(kim || '')),
  one: (acik) => ipcRenderer.send('one', !!acik),
  ayar: (o) => ipcRenderer.send('ayar', o),
  guvenlikDuvari: () => ipcRenderer.invoke('guvenlik-duvari'),
  bilgisayarAdi: () => ipcRenderer.invoke('bilgisayar-adi'),
  yerelAc: (acik) => ipcRenderer.invoke('yerel-ac', !!acik),
  dosyaAc: (yol, klasor) => ipcRenderer.invoke('dosya-ac', String(yol), !!klasor),
  indirildiDinle: (cb) => ipcRenderer.on('indirildi', (_e, o) => cb({ yol: String(o && o.yol || '') })),
  bitirIstendi: (cb) => ipcRenderer.on('bitir', () => cb()),
  afisBitir: () => ipcRenderer.send('afis-bitir')
});
