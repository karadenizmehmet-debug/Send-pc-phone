// Aktar masaüstü köprüsü (Mehmet Karadeniz, 2026-2027)
// Sayfaya yalnızca bu sınırlı işlevler açılır; Node.js erişimi verilmez.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('aktarMasaustu', {
  ekranKaynagi: () => ipcRenderer.invoke('ekran-kaynak'),
  girdi: (o) => ipcRenderer.send('girdi', o),
  oturum: (acik, kim) => ipcRenderer.send('oturum', !!acik, String(kim || '')),
  one: (acik) => ipcRenderer.send('one', !!acik),
  ayar: (o) => ipcRenderer.send('ayar', o),
  yerelAc: (acik) => ipcRenderer.invoke('yerel-ac', !!acik),
  bitirIstendi: (cb) => ipcRenderer.on('bitir', () => cb()),
  afisBitir: () => ipcRenderer.send('afis-bitir')
});
