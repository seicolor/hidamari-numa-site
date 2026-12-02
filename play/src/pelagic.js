// 沖のさかな（ひだまり浜のお出かけ・トローリング）: クロカジキ・シイラ・キハダ・カマスサワラ
// fishmodels.js の仕組み（ロフト体＋描き込みのアトラス＋ひれ）に、registerFish で足す。
//  体の絵は (u, ang): u = 鼻先0〜尾1、b = sin(ang) = 腹-1〜背+1
import { registerFish, bodyPaint, mixC, hex, ss, an } from './fishmodels.js';

const chrome = (o = {}) => ({ rough: 0.26, metal: 0.25, coat: 0.95, coatR: 0.08, irid: 0.35, bump: 0.6, env: 1.45, ...o });
const tintFin = (tint) => (k, s, r, c, a, ray) => {
  const [base, tip, al] = tint[k];
  const col = mixC(hex(base), hex(tip), r);
  return [col[0], col[1], col[2], al * (0.88 + 0.12 * ray)];
};
// 三日月の尾（まん中は短く、上下の先が長くのびる）
const lunate = (k = 1.7, c = 0.1) => (q) => c + (1 - c) * Math.pow(q, k);
// 鎌のように、前が高くうしろへ流れるひれ
const sickle = (s) => Math.pow(Math.max(0, 1 - s), 1.6) * 0.95 + 0.05;
const marlinDorsal = (s) => (s < 0.1 ? 0.6 + 0.4 * Math.sin((s / 0.1) * Math.PI * 0.5) : 0.1 + 0.9 * Math.exp(-(s - 0.1) * 10));

// ---------------------------------------------------------------------------
// クロカジキ（Makaira nigricans）— やりのような上あごの吻、高く立つ背びれの前の部分、細長い鎌の胸びれ、大きな三日月の尾。
//  背は深い紺青、わき腹は銀青に、淡い青の縦じま。腹は銀白
registerFish('kajiki', {
  body: {
    Ht: 0.105, Hb: 0.1, W: 0.07, p: 2.2, gill: 0.01, gillT: 0.2,
    yc: [[0, -0.008], [0.1, -0.004], [0.3, 0], [1, 0]],
    top: [[0, 0], [0.02, 0.28], [0.07, 0.55], [0.14, 0.82], [0.24, 0.97], [0.34, 1], [0.48, 0.94], [0.62, 0.76], [0.76, 0.5], [0.88, 0.24], [0.95, 0.13], [1, 0.1]],
    bot: [[0, 0], [0.02, 0.2], [0.08, 0.5], [0.16, 0.8], [0.28, 0.98], [0.38, 1], [0.52, 0.92], [0.66, 0.72], [0.78, 0.46], [0.9, 0.2], [0.96, 0.12], [1, 0.1]],
    w: [[0, 0], [0.02, 0.3], [0.08, 0.62], [0.2, 0.92], [0.35, 1], [0.6, 0.85], [0.85, 0.42], [0.95, 0.5], [1, 0.3]],
    fins: {
      dorsal: [0.17, 0.8, 0.1], anal: [0.62, 0.8, 0.065],
      caudal: { L: 0.25, H: 0.27, ext: lunate(1.8, 0.08) },
      pect: [0.2, 0.24], pelv: [0.27, 0.07],
      dshape: marlinDorsal, dsweep: 0.25, ashape: sickle, asweep: 0.4,
    },
    eye: [0.075, 0.016, 0.42],
    wig: { amp: 0.045, wave: 5, fin: 3 },
    // 吻（上あごがのびた、やり）
    extra({ P, parts, taperTube, SW }) {
      const A = P(0.012, Math.PI / 2);
      const pts = [[A[0] + 0.005, A[1] + 0.004, 0], [A[0] + 0.08, A[1] + 0.003, 0], [A[0] + 0.17, A[1] - 0.002, 0], [A[0] + 0.24, A[1] - 0.006, 0]];
      parts.push(taperTube(pts, 0.012, 0.0025, SW.dark, 7, null));
    },
  },
  painter: {
    body: bodyPaint({
      back: hex(0x0c2450), flank: hex(0x8aa6c4), belly: hex(0xeaeef2), nc: 70, nr: 34, rimK: 0.08, scaleK: 0.25, glint: hex(0xe8f4ff), glintK: 0.4, lat: false, gillU: 0.2, gillK: 0.6, sc0: 0.25,
      extra: (c, u, ang, b) => {
        c = mixC(c, hex(0x081a3c), ss(0.25, 0.9, b) * 0.6);
        // わき腹の、淡い青の縦じま（興奮すると濃くなる）
        const k = (u - 0.22) * 17, f = k - Math.floor(k);
        const bar = ss(0.18, 0.05, Math.abs(f - 0.5) - 0.32) * ss(0.2, 0.3, u) * ss(0.92, 0.8, u) * ss(-0.55, -0.1, b) * ss(0.65, 0.3, b);
        c = mixC(c, hex(0x7ec8f0), bar * 0.6);
        return c;
      },
    }),
    eye: { skin: 0x1a2a40, iris: 0x2a3a50, iris2: 0x0a1018, pupil: 0.5 },
    fin: [0x10284e, 0x2a4c7a], finEdge: 0x081830, finBase: 0x10284e, dark: 0x101a28, barbel: 0x1a2430, accent: 0x7ec8f0, rays: 16, finA: [0.75, 0.95],
    finPaint: tintFin([[0x123060, 0x3a6aa6, 0.95], [0x2a4c7a, 0x8ab0d0, 0.9], [0x0e2246, 0x16305c, 0.97], [0x1a3460, 0x2a4c7a, 0.9], [0x1a3460, 0x2a4c7a, 0.9]]),
  },
  look: chrome({ irid: 0.4 }),
});

// ---------------------------------------------------------------------------
// シイラ（Coryphaena hippurus）— 切り立ったひたい（オスは四角い）、頭から尾までつづく長い背びれ。
//  背は青緑、わき腹は金色に小さな青い点、腹は淡い黄色。深く切れこんだ尾
registerFish('shiira', {
  body: {
    Ht: 0.13, Hb: 0.1, W: 0.055, p: 2.2, gill: 0.012, gillT: 0.22,
    yc: [[0, -0.03], [0.08, -0.01], [0.25, 0], [1, 0]],
    top: [[0, 0], [0.008, 0.5], [0.03, 0.85], [0.08, 1], [0.25, 0.98], [0.45, 0.86], [0.62, 0.66], [0.78, 0.42], [0.9, 0.22], [0.96, 0.13], [1, 0.1]],
    bot: [[0, 0], [0.01, 0.3], [0.05, 0.62], [0.14, 0.88], [0.3, 1], [0.5, 0.9], [0.68, 0.64], [0.82, 0.38], [0.92, 0.2], [0.97, 0.12], [1, 0.1]],
    w: [[0, 0], [0.01, 0.4], [0.06, 0.75], [0.2, 1], [0.5, 0.82], [0.8, 0.42], [0.95, 0.3], [1, 0.2]],
    fins: {
      dorsal: [0.05, 0.88, 0.07], anal: [0.5, 0.88, 0.055],
      caudal: { L: 0.24, H: 0.2, notch: 0.85 },
      pect: [0.24, 0.12], pelv: [0.3, 0.07],
      dshape: (s) => 0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, s * 1.2)) - 0.3 * Math.pow(s, 4), dsweep: 0.1,
      ashape: (s) => 0.7 + 0.3 * Math.sin(Math.PI * s), asweep: 0.1,
    },
    eye: [0.06, 0.022, 0.25],
    wig: { amp: 0.06, wave: 6, fin: 4 },
  },
  painter: {
    body: bodyPaint({
      back: hex(0x1c7a72), flank: hex(0xd8c444), belly: hex(0xf2e8a0), nc: 64, nr: 32, rimK: 0.1, scaleK: 0.3, glint: hex(0xfff6c0), glintK: 0.45, lat: false, gillU: 0.2, gillK: 0.5, sc0: 0.25,
      extra: (c, u, ang, b) => {
        c = mixC(c, hex(0x1a5ea8), ss(0.45, 0.95, b) * 0.55);                                  // 背の青
        c = mixC(c, hex(0x3aa878), ss(0.0, 0.45, b) * ss(0.7, 0.4, b) * 0.35);                 // わき腹の上の緑
        const n = an(u, ang, 46, 5, 1);
        c = mixC(c, hex(0x2a7ad0), ss(0.72, 0.8, n) * ss(-0.5, 0.2, b) * ss(0.12, 0.2, u) * 0.75);   // 小さな青い点
        return c;
      },
    }),
    eye: { skin: 0x2a6a5a, iris: 0x3a3020, iris2: 0x14100a, pupil: 0.5 },
    fin: [0x1a5ea8, 0x2a9ad0], finEdge: 0x10306a, finBase: 0x1a5ea8, dark: 0x14302a, barbel: 0x2a6a5a, accent: 0xd8c444, rays: 18, finA: [0.75, 0.95],
    finPaint: tintFin([[0x1a52a0, 0x2c88d0, 0.95], [0xd8d070, 0xe8e0a0, 0.85], [0xb8b048, 0x88b060, 0.92], [0xc8c060, 0xe0d890, 0.6], [0xd8d070, 0xf0e8b0, 0.8]]),
  },
  look: chrome({ irid: 0.5, metal: 0.15 }),
});

// ---------------------------------------------------------------------------
// キハダ（Thunnus albacares）— 紡錘形の体。大人になると、2つめの背びれとしりびれが黄色く長くのびる。
//  背は紺、わき腹に金色の帯、腹は銀白に、点の縦じま
registerFish('ahi', {
  body: {
    Ht: 0.135, Hb: 0.13, W: 0.1, p: 2.3, gill: 0.012, gillT: 0.24,
    yc: [[0, -0.012], [0.1, -0.004], [0.3, 0], [1, 0]],
    top: [[0, 0], [0.015, 0.35], [0.05, 0.62], [0.12, 0.85], [0.24, 0.98], [0.36, 1], [0.5, 0.9], [0.64, 0.68], [0.78, 0.4], [0.88, 0.18], [0.95, 0.08], [1, 0.07]],
    bot: [[0, 0], [0.015, 0.25], [0.06, 0.55], [0.14, 0.82], [0.28, 0.98], [0.4, 1], [0.54, 0.88], [0.68, 0.62], [0.8, 0.36], [0.9, 0.16], [0.96, 0.08], [1, 0.07]],
    w: [[0, 0], [0.015, 0.35], [0.07, 0.7], [0.2, 0.95], [0.38, 1], [0.6, 0.85], [0.82, 0.45], [0.94, 0.5], [1, 0.3]],
    fins: {
      dorsal: [0.27, 0.4, 0.1], anal: [0.56, 0.62, 0.2],
      caudal: { L: 0.22, H: 0.24, ext: lunate(1.7, 0.1) },
      pect: [0.25, 0.2], pelv: [0.3, 0.06],
      dshape: (s) => 0.25 + 0.75 * Math.pow(Math.max(0, 1 - s), 0.8), dsweep: 0.4, ashape: sickle, asweep: 0.9,
    },
    eye: [0.075, 0.02, 0.3],
    wig: { amp: 0.035, wave: 4, fin: 3 },
    // 2つめの背びれ（黄色い鎌）と、尾の付け根の黄色い小離鰭
    extra({ P, fins, fin, lerp: lp }) {
      const fd0 = 0.54, fd1 = 0.6, h = 0.2;
      fins.push(fin(
        (s) => P(lp(fd0, fd1, s), Math.PI / 2),
        (s) => { const b = P(lp(fd0, fd1, s), Math.PI / 2); const sh = sickle(s); return [b[0] - 0.05 * s - h * 0.9 * sh, b[1] + h * sh, b[2]]; },
        { N: 10, K: 4, type: 1, region: 1 },
      ));
      for (let i = 0; i < 7; i++) {
        const t0 = 0.66 + i * 0.038;
        for (const up of [1, -1]) {
          fins.push(fin(
            (s) => P(lp(t0, t0 + 0.022, s), up * Math.PI / 2),
            (s) => { const b = P(lp(t0, t0 + 0.022, s), up * Math.PI / 2); return [b[0] - 0.02, b[1] + up * 0.022 * (1 - s), b[2]]; },
            { N: 3, K: 2, type: 1, region: 1 },
          ));
        }
      }
    },
  },
  painter: {
    body: bodyPaint({
      back: hex(0x0e1a38), flank: hex(0xa8b2c0), belly: hex(0xeef0f2), nc: 60, nr: 32, rimK: 0.06, scaleK: 0.2, glint: hex(0xf0f6ff), glintK: 0.45, lat: false, gillU: 0.22, gillK: 0.6, sc0: 0.28,
      extra: (c, u, ang, b) => {
        c = mixC(c, hex(0x0a1430), ss(0.3, 0.8, b) * 0.6);
        c = mixC(c, hex(0xe8c030), Math.exp(-Math.pow((b - 0.12) / 0.06, 2)) * ss(0.1, 0.2, u) * ss(0.9, 0.7, u) * 0.75);   // 金色の帯
        const k = (u - 0.3) * 32, f = k - Math.floor(k);
        const dots = ss(0.14, 0.05, Math.abs(f - 0.5) - 0.3) * (0.5 + 0.5 * Math.sin(b * 60)) * ss(0.3, 0.4, u) * ss(0.85, 0.75, u) * ss(-0.75, -0.3, b) * ss(0.05, -0.15, b);
        return mixC(c, hex(0xffffff), dots * 0.35);
      },
    }),
    eye: { skin: 0x2a3444, iris: 0x4a4a3a, iris2: 0x14140c, pupil: 0.5 },
    fin: [0x1a2a48, 0x3a4a68], finEdge: 0x0e1a30, finBase: 0x1a2a48, dark: 0x0e1a30, barbel: 0x2a3444, accent: 0xf0c828, rays: 12, finA: [0.8, 0.95],
    finPaint: tintFin([[0x1a2a48, 0x4a5a70, 0.95], [0xe8b820, 0xf4d040, 0.95], [0x16243e, 0x26364e, 0.96], [0x2a3854, 0x5a6a80, 0.9], [0xb8b8a8, 0xe0d8a0, 0.85]]),
  },
  look: chrome({ irid: 0.25 }),
});

// ---------------------------------------------------------------------------
// カマスサワラ（Acanthocybium solandri）— 細長い魚雷のような体、とがった長い口先、低く長い背びれ。
//  背は金属のような青、わき腹に、青黒い縦じまが何十本も
registerFish('ono', {
  body: {
    Ht: 0.075, Hb: 0.068, W: 0.06, p: 2.2, gill: 0.01, gillT: 0.22,
    yc: [[0, -0.004], [0.2, 0], [1, 0]],
    top: [[0, 0], [0.03, 0.3], [0.1, 0.62], [0.2, 0.88], [0.32, 0.99], [0.46, 1], [0.62, 0.9], [0.76, 0.66], [0.88, 0.36], [0.95, 0.2], [1, 0.16]],
    bot: [[0, 0], [0.03, 0.26], [0.1, 0.58], [0.22, 0.86], [0.36, 0.99], [0.5, 1], [0.66, 0.86], [0.8, 0.6], [0.9, 0.32], [0.96, 0.18], [1, 0.16]],
    w: [[0, 0], [0.03, 0.4], [0.12, 0.75], [0.3, 1], [0.6, 0.9], [0.85, 0.55], [0.95, 0.5], [1, 0.3]],
    fins: {
      dorsal: [0.24, 0.6, 0.055], anal: [0.66, 0.78, 0.07],
      caudal: { L: 0.2, H: 0.2, ext: lunate(1.5, 0.12) },
      pect: [0.25, 0.1], pelv: [0.32, 0.05],
      dshape: (s) => 0.6 + 0.4 * Math.pow(Math.max(0, 1 - s), 0.5) - 0.2 * s, dsweep: 0.1, ashape: sickle, asweep: 0.6,
    },
    eye: [0.06, 0.016, 0.3],
    wig: { amp: 0.06, wave: 5, fin: 3 },
  },
  painter: {
    body: bodyPaint({
      back: hex(0x163e78), flank: hex(0xb0bcc8), belly: hex(0xf0f2f2), nc: 60, nr: 32, rimK: 0.05, scaleK: 0.15, glint: hex(0xf0f8ff), glintK: 0.45, lat: false, gillU: 0.22, gillK: 0.6, sc0: 0.28,
      extra: (c, u, ang, b) => {
        c = mixC(c, hex(0x1a5aa0), ss(0.2, 0.7, b) * 0.4);
        // 青黒い縦じま（虎のしま）
        const k = (u - 0.25) * 30 + 0.4 * Math.sin(b * 6), f = k - Math.floor(k);
        const st = ss(0.16, 0.06, Math.abs(f - 0.5) - 0.3) * ss(0.24, 0.3, u) * ss(0.95, 0.85, u) * ss(-0.6, -0.15, b) * ss(0.8, 0.4, b);
        return mixC(c, hex(0x1c3460), st * 0.65);
      },
    }),
    eye: { skin: 0x2a3a54, iris: 0x3a4050, iris2: 0x10141c, pupil: 0.5 },
    fin: [0x1a3a6a, 0x3a5a8a], finEdge: 0x0e2240, finBase: 0x1a3a6a, dark: 0x0e1a2a, barbel: 0x2a3a54, accent: 0x6a9ad0, rays: 14, finA: [0.75, 0.95],
    finPaint: tintFin([[0x1a3a6a, 0x3a5a8a, 0.95], [0x5a6a80, 0x9aa8b8, 0.85], [0x142a50, 0x24406a, 0.96], [0x3a4a64, 0x6a7a90, 0.85], [0x8a98a8, 0xc0c8d0, 0.8]]),
  },
  look: chrome({ irid: 0.35 }),
});

