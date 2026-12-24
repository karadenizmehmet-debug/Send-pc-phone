// Gelen dosyaları parça parça diske yazar (Mehmet Karadeniz, 2026-2027)
// Dosya bitene kadar geçici adla durur, bitince asıl adını alır: yarım dosya gerçek dosya sanılmaz, bellek dolmaz.
const fs = require('fs');
const path = require('path');

const UZANTI = '.aktar-parca';
const acik = new Map();   // id -> {dosya, gecici, klasor}

function idDenetle(id) { if (!/^[\w.-]{1,64}$/.test(id)) throw new Error('kimlik'); }

// Karşıdan gelen ad: klasör dışına çıkamaz, Windows'un kabul etmediği adlar düzeltilir
function temizAd(ad) {
  let t = String(ad || '').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/[. ]+$/, '').replace(/^\.+/, '_');
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(t)) t = '_' + t;
  if (t.length > 180) { const u = path.extname(t).slice(0, 20); t = t.slice(0, 180 - u.length) + u; }
  return t || 'dosya';
}

async function bas(klasor, id) {
  idDenetle(id);
  if (acik.has(id)) throw new Error('zaten açık');
  const gecici = path.join(klasor, 'Aktar-' + id + UZANTI);
  acik.set(id, { dosya: await fs.promises.open(gecici, 'w'), gecici, klasor });
}

async function yaz(id, veri) {
  const d = acik.get(id);
  if (!d) throw new Error('açık değil');
  await d.dosya.writeFile(Buffer.from(veri));   // açık dosyada kaldığı yerden ekler
}

async function bitir(id, ad) {
  const d = acik.get(id);
  if (!d) throw new Error('açık değil');
  acik.delete(id);
  await d.dosya.close();
  const temiz = temizAd(ad), uzanti = path.extname(temiz), kok = path.basename(temiz, uzanti);
  let hedef = path.join(d.klasor, temiz), n = 1;
  while (fs.existsSync(hedef)) hedef = path.join(d.klasor, `${kok} (${n++})${uzanti}`);
  await fs.promises.rename(d.gecici, hedef);
  return hedef;
}

async function sil(id) {
  const d = acik.get(id);
  if (!d) return;
  acik.delete(id);
  await d.dosya.close().catch(() => {});
  await fs.promises.unlink(d.gecici).catch(() => {});
}

// Uygulama aktarım ortasında kapandıysa kalan geçici dosyalar
function temizle(klasor) {
  try {
    for (const ad of fs.readdirSync(klasor)) if (ad.startsWith('Aktar-') && ad.endsWith(UZANTI)) try { fs.unlinkSync(path.join(klasor, ad)); } catch (e) { /* kullanımda */ }
  } catch (e) { /* klasör okunamadı */ }
}

module.exports = { bas, yaz, bitir, sil, temizle, temizAd };
