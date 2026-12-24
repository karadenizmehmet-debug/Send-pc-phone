// Aktar yerel ağ köprüsü (Mehmet Karadeniz, 2026-2027)
// PC'de küçük bir HTTP + WebSocket sunucusu açar. Aynı ağdaki telefon, QR/adresle
// http://IP:PORT sayfasını bu sunucudan açar ve dosyalar internete çıkmadan doğrudan PC'ye gider.
// Sunucu veriyi yorumlamaz: telefon ile PC penceresi arasında çerçeve taşır.
const http = require('http');
const https = require('https');
const selfsigned = require('selfsigned');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const ILK_PORT = 8765, PORT_SAYISI = 11;
const TAMPON_UST = 8 * 1024 * 1024, TAMPON_ALT = 2 * 1024 * 1024;
const KILIT_SURE = 10 * 60 * 1000, KILIT_DENEME = 5;
const NABIZ_MS = 4000;   // ölü bağlantı (kilitlenen/ağdan çıkan telefon) en geç ~8 sn içinde düşer

const TURLER = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2'
};
// Yalnızca uygulamanın kendi dosyaları servis edilir; başka yola izin yok
const IZINLI = /^\/(index\.html|manifest\.json|lib\/[\w.-]+\.(js|woff2)|icons\/[\w.-]+\.(png|ico))$/;

const jeton = crypto.randomBytes(16).toString('hex');   // yalnızca PC penceresi bilir
let sunucu = null, guvenli = null, wss = null, port = 0, guvenliPort = 0, nabiz = null;
let pc = null, kod = '', tel = null;
const hatalar = new Map();   // ip -> {n, kilit}

function yerelMi(ip) { return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1'; }
function temizIp(ip) { return String(ip || '').replace(/^::ffff:/, ''); }

function dosyaGonder(req, res) {
  const yol = (req.url || '/').split('?')[0];
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') { res.writeHead(405); res.end(); return; }
  if (yol === '/yerel.json') {
    res.writeHead(200, { 'Content-Type': TURLER['.json'], 'Access-Control-Allow-Origin': '*' });   // APK'nın ağ testi yanıtı okuyabilsin
    res.end(JSON.stringify({ aktar: 1 }));
    return;
  }
  const ad = yol === '/' ? '/index.html' : yol;
  if (!IZINLI.test(ad)) { res.writeHead(404); res.end(); return; }
  fs.readFile(path.join(__dirname, ad), (hata, veri) => {
    if (hata) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TURLER[path.extname(ad)] || 'application/octet-stream' });
    res.end(veri);
  });
}

function kapat(ws, kodNo, neden) { try { ws.close(kodNo, neden); } catch (e) { /* kapalı */ } }
function yaz(ws, o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }

// Alıcı yavaşsa (Wi-Fi) gönderen soketi durdur; yoksa dosya PC belleğinde birikir
function aktar(kaynak, hedef, veri) {
  if (!hedef || hedef.readyState !== 1) return;
  hedef.send(veri, { binary: true });
  const s = kaynak._socket;
  if (hedef.bufferedAmount > TAMPON_UST && s && !kaynak._durdu) {
    kaynak._durdu = true; s.pause();
    const devam = () => {
      if (hedef.readyState !== 1 || hedef.bufferedAmount < TAMPON_ALT) { kaynak._durdu = false; s.resume(); }
      else setTimeout(devam, 20);
    };
    setTimeout(devam, 20);
  }
}

function pcBagla(ws) {
  if (pc && pc !== ws) kapat(pc, 4000, 'yeni');
  pc = ws;
  ws.on('message', (veri, ikili) => {
    if (ikili) { aktar(ws, tel, veri); return; }
    let c; try { c = JSON.parse(String(veri)); } catch (e) { return; }
    if (c.ctl === 'kod' && /^\d{6}$/.test(c.kod)) kod = c.kod;
    else if (c.ctl === 'kabul' && tel) yaz(tel, { ctl: 'hazir', ad: 'PC' });
    else if (c.ctl === 'ret' && tel) kapat(tel, 4003, 'mesgul');
    else if (c.ctl === 'kapat' && tel) { const t = tel; kapat(t, 1000, 'kapat'); setTimeout(() => { try { t.terminate(); } catch (e) { /* kapalı */ } }, 500); }
  });
  ws.on('close', () => {
    if (pc === ws) { pc = null; kod = ''; if (tel) kapat(tel, 4004, 'pc-yok'); }
  });
}

function telBagla(ws, ip, gelenKod, sifreli, cihaz) {
  const h = hatalar.get(ip) || { n: 0, kilit: 0 };
  if (Date.now() < h.kilit) { kapat(ws, 4005, 'kilit'); return; }
  if (!pc || !kod) { kapat(ws, 4004, 'pc-yok'); return; }
  if (gelenKod !== kod) {
    if (++h.n >= KILIT_DENEME) { h.n = 0; h.kilit = Date.now() + KILIT_SURE; }
    hatalar.set(ip, h);
    kapat(ws, 4001, 'kod');
    return;
  }
  if (tel) {
    // Aynı cihaz mı? Kimlik varsa ona bak (IP değişmiş olabilir), yoksa (eski sürüm) IP'ye bak
    const ayni = cihaz && tel._cihaz ? cihaz === tel._cihaz : tel._ip === ip;
    if (!ayni) { kapat(ws, 4003, 'mesgul'); return; }
    // Aynı cihaz geri geldi (ekran kilidi vb.): eski oturum ölmüştür, yerine geç
    const eski = tel; tel = null; kapat(eski, 4006, 'yeni'); yaz(pc, { ctl: 'koptu' });
  }
  hatalar.delete(ip);
  ws._ip = ip;
  ws._cihaz = cihaz;
  tel = ws;
  ws.on('message', (veri, ikili) => {
    if (ikili) { aktar(ws, pc, veri); return; }
    if (String(veri).indexOf('"ping"') > 0) yaz(ws, { ctl: 'pong' });   // telefonun canlılık denetimi
  });
  ws.on('close', () => { if (tel === ws) { tel = null; yaz(pc, { ctl: 'koptu' }); } });
  yaz(pc, { ctl: 'bagli', ip, guvenli: sifreli, cihaz });
}

function dinle(p, secenek) {
  return new Promise((coz, red) => {
    const s = secenek ? https.createServer(secenek, dosyaGonder) : http.createServer(dosyaGonder);
    s.once('error', red);
    s.listen(p, '0.0.0.0', () => { s.removeListener('error', red); coz(s); });
  });
}

// Kendinden imzalı sertifika: bir kez üretilir, kullanıcı klasöründe saklanır (telefon uyarıyı bir kez kabul eder).
// RSA anahtarı Node'un yerel, eşzamansız üreticisiyle çıkar; saf JS ile üretmek yavaş PC'lerde ana işlemi
// saniyelerce kilitleyip pencereyi beyaz bırakıyordu.
function anahtarUret() {
  return new Promise((coz, red) => crypto.generateKeyPair('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs1', format: 'pem' }
  }, (hata, publicKey, privateKey) => (hata ? red(hata) : coz({ publicKey, privateKey }))));
}
async function sertifika(dizin) {
  const yol = dizin ? path.join(dizin, 'aktar-sertifika.json') : '';
  try { if (yol) { const k = JSON.parse(fs.readFileSync(yol, 'utf8')); if (k.key && k.cert) return k; } } catch (e) { /* yeniden üret */ }
  const p = selfsigned.generate([{ name: 'commonName', value: 'Aktar' }],
    { days: 3650, algorithm: 'sha256', keyPair: await anahtarUret() });
  const k = { key: p.private, cert: p.cert };
  try { if (yol) fs.writeFileSync(yol, JSON.stringify(k)); } catch (e) { /* kaydedilemezse her açılışta yeniden üretilir */ }
  return k;
}

function yukselt(req, soket, kafa) {
  const u = new URL(req.url, 'http://x');
  if (u.pathname !== '/ws') { soket.destroy(); return; }
  const ip = temizIp(req.socket.remoteAddress);
  wss.handleUpgrade(req, soket, kafa, (ws) => {
    ws.on('error', () => {});
    ws._canli = true;
    ws.on('pong', () => { ws._canli = true; });
    if (u.searchParams.get('r') === 'pc') {
      if (yerelMi(req.socket.remoteAddress) && u.searchParams.get('j') === jeton) pcBagla(ws);
      else kapat(ws, 4002, 'yetki');
    } else telBagla(ws, ip, u.searchParams.get('kod') || '', !!req.socket.encrypted || u.searchParams.get('sc') === '1', String(u.searchParams.get('c') || '').slice(0, 64));
  });
}

async function baslat(dizin) {
  if (sunucu) return bilgi();
  let s = null, son;
  for (let i = 0; i < PORT_SAYISI && !s; i++) {
    try { s = await dinle(ILK_PORT + i); } catch (e) { son = e; if (e.code !== 'EADDRINUSE') break; }
  }
  if (!s) { try { s = await dinle(0); } catch (e) { throw son || e; } }
  sunucu = s; port = s.address().port;
  wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 * 1024 });
  nabiz = setInterval(() => {
    if (!wss) return;
    wss.clients.forEach((c) => {
      if (c._canli === false) { c.terminate(); return; }
      c._canli = false;
      try { c.ping(); } catch (e) { /* kapanıyor */ }
    });
  }, NABIZ_MS);
  sunucu.on('upgrade', yukselt);
  sunucu.on('error', () => {});
  // Şifreli (https/wss) ikinci kapı: uzaktan kontrol yalnızca buradan açılır. Açılamazsa http çalışmaya devam eder.
  try {
    const k = await sertifika(dizin);
    for (let i = 1; i <= PORT_SAYISI && !guvenli; i++) {
      try { guvenli = await dinle(port + i, k); } catch (e) { if (e.code !== 'EADDRINUSE') break; }
    }
    if (guvenli) { guvenliPort = guvenli.address().port; guvenli.on('upgrade', yukselt); guvenli.on('error', () => {}); }
  } catch (e) { guvenli = null; guvenliPort = 0; }
  return bilgi();
}

function durdur() {
  if (nabiz) { clearInterval(nabiz); nabiz = null; }
  if (wss) { wss.clients.forEach((c) => kapat(c, 1001, 'kapandi')); wss.close(); wss = null; }
  if (sunucu) { sunucu.close(); sunucu = null; }
  if (guvenli) { guvenli.close(); guvenli = null; }
  pc = null; tel = null; kod = ''; port = 0; guvenliPort = 0;
}

// Özel (LAN) IPv4 adresleri; sanal adaptörler sona
function adresler() {
  const sanal = /virtual|vmware|vbox|hyper-v|vethernet|wsl|docker|loopback|tailscale|zerotier/i;
  const liste = [];
  const ag = os.networkInterfaces();
  for (const ad of Object.keys(ag)) for (const a of ag[ad] || []) {
    if ((a.family !== 'IPv4' && a.family !== 4) || a.internal) continue;
    if (!/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)) continue;
    liste.push({ ad, ip: a.address, sanal: sanal.test(ad) });
  }
  liste.sort((x, y) => (x.sanal - y.sanal) || (/^192\.168\./.test(y.ip) - /^192\.168\./.test(x.ip)));
  return liste.map(({ ad, ip }) => ({ ad, ip }));
}

function bilgi() { return { acik: !!sunucu, port, guvenliPort, jeton, adresler: adresler() }; }

module.exports = { baslat, durdur, bilgi };
