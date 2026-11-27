// Windows fare/klavye girdisi (user32.dll, koffi ile) — Mehmet Karadeniz, 2026-2027
const koffi = require('koffi');
const u32 = koffi.load('user32.dll');

const SetCursorPos = u32.func('int __stdcall SetCursorPos(int x, int y)');
const mouse_event = u32.func('void __stdcall mouse_event(uint32 flags, uint32 dx, uint32 dy, int32 data, uintptr extra)');
const keybd_event = u32.func('void __stdcall keybd_event(uint8 vk, uint8 scan, uint32 flags, uintptr extra)');
// x64 INPUT yapısı (klavye kolu), toplam 40 bayt
koffi.struct('AKTAR_INPUT', {
  type: 'uint32', _p1: 'uint32',
  wVk: 'uint16', wScan: 'uint16', dwFlags: 'uint32', time: 'uint32', _p2: 'uint32',
  extra: 'uint64', _p3: 'uint64'
});
const SendInput = u32.func('uint32 __stdcall SendInput(uint32 n, _In_ AKTAR_INPUT *inputs, int size)');
const INPUT_BOYUT = koffi.sizeof('AKTAR_INPUT');

const M = { SOL: [0x2, 0x4], SAG: [0x8, 0x10], ORTA: [0x20, 0x40], TEKER: 0x800 };
const K = { UNICODE: 0x4, KEYUP: 0x2, EXTENDED: 0x1 };
const UZATILMIS = new Set([33, 34, 35, 36, 37, 38, 39, 40, 45, 46, 91, 92, 93, 111, 144]);

function dugme(b) { return b === 2 ? M.SAG : b === 1 ? M.ORTA : M.SOL; }

function tus(vk, kalk) {
  let f = kalk ? K.KEYUP : 0;
  if (UZATILMIS.has(vk)) f |= K.EXTENDED;
  keybd_event(vk & 0xff, 0, f, 0);
}

function unicode(metin) {
  for (const ch of metin) {
    for (let i = 0; i < ch.length; i++) {
      const c = ch.charCodeAt(i);
      if (c === 10 || c === 13) { tus(13, false); tus(13, true); continue; }
      for (const kalk of [false, true]) {
        SendInput(1, { type: 1, _p1: 0, wVk: 0, wScan: c, dwFlags: K.UNICODE | (kalk ? K.KEYUP : 0), time: 0, _p2: 0, extra: 0, _p3: 0 }, INPUT_BOYUT);
      }
    }
  }
}

// x, y: fiziksel piksel
function uygula(o, x, y) {
  switch (o.t) {
    case 'uk-fare': {
      if (x != null) SetCursorPos(x, y);
      const [asagi, yukari] = dugme(o.b | 0);
      if (o.o === 'bas') mouse_event(asagi, 0, 0, 0, 0);
      else if (o.o === 'birak') mouse_event(yukari, 0, 0, 0, 0);
      else if (o.o === 'tikla') { mouse_event(asagi, 0, 0, 0, 0); mouse_event(yukari, 0, 0, 0, 0); }
      else if (o.o === 'teker') mouse_event(M.TEKER, 0, 0, (o.d > 0 ? 1 : -1) * 120, 0);
      break;
    }
    case 'uk-yazi':
      if (typeof o.m === 'string') unicode(o.m.slice(0, 500));
      break;
    case 'uk-kombo': {
      const vk = o.vk | 0; if (!vk) break;
      const mods = [];
      if (o.ctrl) mods.push(17); if (o.alt) mods.push(18); if (o.shift) mods.push(16); if (o.win) mods.push(91);
      mods.forEach(m => tus(m, false));
      tus(vk, false); tus(vk, true);
      mods.reverse().forEach(m => tus(m, true));
      break;
    }
  }
}

module.exports = { uygula };
