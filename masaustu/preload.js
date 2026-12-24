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
  dosyaBas: (id) => ipcRenderer.invoke('dosya-bas', String(id)),
  dosyaYaz: (id, veri) => ipcRenderer.invoke('dosya-yaz', String(id), veri),
  dosyaBitir: (id, ad) => ipcRenderer.invoke('dosya-bitir', String(id), String(ad)),
  dosyaSil: (id) => ipcRenderer.invoke('dosya-sil', String(id)),
  bitirIstendi: (cb) => ipcRenderer.on('bitir', () => cb()),
  afisBitir: () => ipcRenderer.send('afis-bitir')
});
