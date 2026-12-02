// 沖釣りのチャーター船（スポーツフィッシャー、全長およそ 11.6m）。
//  うしろ半分は、ひらけたコックピット（ファイティングチェア・竿受け）。前に船室、その上にフライブリッジ。両舷にアウトリガー。
//  ローカル座標: 原点＝船尾の中心・水面、+z が船首。釣り人は船尾から 1.3m のところに立ち、-z（航跡のほう）を向く。
import * as THREE from 'three';
import { lerp, hexToLinear } from '../util.js';
import { patchMaterial } from '../materials.js';
import { mergeGeos } from '../geo.js';

const lin = (h) => hexToLinear(h);
export const DECK_Y = 0.62;      // コックピットの床（浜の桟橋と同じ高さ。目の高さは +1.58）
const COCKPIT = 4.4;             // コックピットの奥行き（そこから前が船室）

function mat(opts, under = true) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.5, ...opts });
  patchMaterial(m, { underwater: under });
  return m;
}

// 船体: 断面は深いV字（チャインつき）。船首へむかって細く、ふなべり（シアー）は高くなる
function hullGeo(L, B) {
  const NU = 40, pos = [], col = [], idx = [];
  const white = lin(0xf4f3ee), boot = lin(0x1f3a5c), bottom = lin(0x22324a), stripe = lin(0x2b6f9c);
  const hb = (u) => (B / 2) * (u < 0.5 ? 1 : Math.sqrt(Math.max(0.0004, 1 - Math.pow((u - 0.5) / 0.5, 2) * 0.985)));
  const ys = (u) => 1.25 + 0.55 * Math.pow(u, 2.2);
  const yk = (u) => -0.62 + 0.5 * Math.pow(u, 3);
  // 半分の断面（中心の竜骨 → チャイン → ふなべり）
  const sec = (u) => {
    const w = hb(u), k = yk(u), s = ys(u);
    const ch = k + 0.4 * (1 - 0.6 * u);
    const pts = [];
    for (let i = 0; i <= 4; i++) { const t = i / 4; pts.push([w * 0.88 * t, lerp(k, ch, Math.pow(t, 0.9))]); }
    pts.push([w * 0.97, ch + 0.05]);
    for (let i = 1; i <= 7; i++) { const t = i / 7; pts.push([lerp(w * 0.97, w, Math.sqrt(t)), lerp(ch + 0.05, s, t)]); }
    return pts;
  };
  const NS = sec(0).length;
  const colAt = (y) => (y < -0.06 ? bottom : y < 0.1 ? boot : Math.abs(y - 0.95) < 0.04 ? stripe : white);
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= NU; i++) {
      const u = i / NU, z = u * L;
      for (const [x, y] of sec(u)) { pos.push(side * x, y, z); const c = colAt(y); col.push(c[0], c[1], c[2]); }
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NS - 1; j++) {
      const a = base + i * NS + j, b = a + 1, c = a + NS, d = c + 1;
      if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  }
  // 船尾の板（トランサム）
  const tb = pos.length / 3, s0 = sec(0);
  for (const side of [1, -1]) for (const [x, y] of s0) { pos.push(side * x, y, 0); const c = colAt(y); col.push(c[0], c[1], c[2]); }
  for (let j = 0; j < NS - 1; j++) { const a = tb + j, b = tb + NS + j; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { g, hb, ys };
}

// ふなべりの上の板（ガンネル）と、前甲板
function topsGeo(L, hb, ys) {
  const parts = [];
  const NU = 30;
  // ガンネル: ふなべりにそって、幅 0.2m の帯
  for (const side of [1, -1]) {
    const pos = [], idx = [];
    for (let i = 0; i <= NU; i++) {
      const u = i / NU, z = u * L, w = hb(u), y = ys(u) + 0.025;
      pos.push(side * w, y, z, side * Math.max(0, w - 0.2), y, z);
    }
    for (let i = 0; i < NU; i++) { const a = i * 2; if (side > 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    parts.push(g);
  }
  // 前甲板（船室の前から船首まで）
  {
    const pos = [], idx = [];
    const u0 = COCKPIT / L;
    for (let i = 0; i <= NU; i++) {
      const u = lerp(u0, 1, i / NU), z = u * L, w = hb(u) - 0.05, y = ys(u) + 0.02;
      pos.push(w, y, z, -w, y, z);
    }
    for (let i = 0; i < NU; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    parts.push(g);
  }
  return mergeGeos(parts);
}

function box(w, h, d, x, y, z) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }
function cyl(r0, r1, h, x, y, z, seg = 10) { const g = new THREE.CylinderGeometry(r0, r1, h, seg); g.translate(x, y, z); return g; }
function tubeBetween(a, b, r, seg = 6) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
  const d = Bv.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.translate(0, len / 2, 0);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())));
  g.translate(A.x, A.y, A.z);
  return g;
}

export function buildSportfisher() {
  const L = 11.6, B = 3.7;
  const group = new THREE.Group();
  group.name = 'charter';
  const white = mat({ color: 0xffffff, vertexColors: true, roughness: 0.32, side: THREE.DoubleSide });
  const { g, hb, ys } = hullGeo(L, B);
  const hull = new THREE.Mesh(g, white);
  hull.castShadow = true; hull.receiveShadow = false;   // 白い船体の、影のすじ（シャドウアクネ）をさける
  group.add(hull);
  const gel = mat({ color: 0xf2f1ec, roughness: 0.35 }, false);
  const deckMat = mat({ color: 0xd9d4c6, roughness: 0.8 }, false);
  const tops = new THREE.Mesh(topsGeo(L, hb, ys), gel);
  tops.castShadow = true; tops.receiveShadow = true;
  group.add(tops);
  // コックピットの床（すべりどめの、少しくすんだ白）
  const floor = new THREE.Mesh(box(B - 0.32, 0.06, COCKPIT, 0, DECK_Y - 0.03, COCKPIT / 2), deckMat);
  floor.receiveShadow = true;
  group.add(floor);
  // 船室（サロン）と、フライブリッジ
  const dark = mat({ color: 0x121a22, roughness: 0.12, metalness: 0.3 }, false);
  const cabinW = B - 0.5;
  const cab = [
    box(cabinW, 1.95, 4.0, 0, DECK_Y + 0.97, COCKPIT + 2.0),                // 船室の箱
    box(cabinW - 0.3, 0.3, 3.4, 0, DECK_Y + 2.05, COCKPIT + 1.9),           // 屋根のふくらみ
    box(B - 0.1, 0.12, 4.6, 0, DECK_Y + 2.22, COCKPIT + 1.5),               // フライブリッジの床（コックピットに少し張り出す）
    box(1.1, 0.9, 0.6, 0, DECK_Y + 2.7, COCKPIT + 2.6),                     // 操縦席の台
  ];
  const cabin = new THREE.Mesh(mergeGeos(cab), gel);
  cabin.castShadow = true; cabin.receiveShadow = true;
  group.add(cabin);
  // 窓（船室の後ろの大きなガラス戸と、横の窓・前の窓）
  const win = [
    box(cabinW - 0.6, 1.1, 0.04, 0, DECK_Y + 1.2, COCKPIT - 0.01),
    box(0.04, 0.55, 2.8, cabinW / 2 + 0.01, DECK_Y + 1.35, COCKPIT + 2.1),
    box(0.04, 0.55, 2.8, -cabinW / 2 - 0.01, DECK_Y + 1.35, COCKPIT + 2.1),
    box(cabinW - 0.4, 0.5, 0.04, 0, DECK_Y + 1.4, COCKPIT + 4.01),
  ];
  group.add(new THREE.Mesh(mergeGeos(win), dark));
  // ステンレスの手すり・フライブリッジの柵・はしご・アウトリガー
  const steel = mat({ color: 0xc8ccd0, roughness: 0.25, metalness: 0.9 }, false);
  const rails = [];
  const fy = DECK_Y + 2.28, fz0 = COCKPIT - 0.8, fz1 = COCKPIT + 3.8, fx = B / 2 - 0.1;
  for (const s of [1, -1]) {
    rails.push(tubeBetween([s * fx, fy + 0.85, fz0], [s * fx, fy + 0.85, fz1], 0.022));
    for (let z = fz0; z <= fz1 + 0.01; z += 1.15) rails.push(tubeBetween([s * fx, fy, z], [s * fx, fy + 0.85, z], 0.018));
    // 船首の手すり
    const pts = [];
    for (let i = 0; i <= 10; i++) { const u = lerp(0.62, 0.985, i / 10); pts.push([s * (hb(u) - 0.12), ys(u) + 0.5, u * L]); }
    for (let i = 0; i < 10; i++) rails.push(tubeBetween(pts[i], pts[i + 1], 0.02));
    for (let i = 0; i <= 10; i += 3) rails.push(tubeBetween([pts[i][0], pts[i][1] - 0.5, pts[i][2]], pts[i], 0.016));
    // アウトリガー（たたんで立てた長い竿）: 船室の横から、うしろ上へ斜めに
    const base = [s * (cabinW / 2 + 0.05), DECK_Y + 2.3, COCKPIT + 2.4];
    rails.push(tubeBetween(base, [s * 3.4, DECK_Y + 9.2, COCKPIT - 1.6], 0.035));
  }
  rails.push(tubeBetween([-fx, fy + 0.85, fz0], [fx, fy + 0.85, fz0], 0.022));
  // フライブリッジへのはしご（コックピットの左前）
  for (let k = 0; k < 6; k++) rails.push(box(0.5, 0.035, 0.05, -0.9, DECK_Y + 0.35 + k * 0.36, COCKPIT - 0.35 - k * 0.06));
  rails.push(tubeBetween([-1.15, DECK_Y, COCKPIT - 0.3], [-1.15, DECK_Y + 2.25, COCKPIT - 0.68], 0.02));
  rails.push(tubeBetween([-0.65, DECK_Y, COCKPIT - 0.3], [-0.65, DECK_Y + 2.25, COCKPIT - 0.68], 0.02));
  const railMesh = new THREE.Mesh(mergeGeos(rails), steel);
  railMesh.castShadow = true;
  group.add(railMesh);
  // ファイティングチェア（コックピットのまん中、釣り人のうしろ）
  const teak = mat({ color: 0x9a6a3a, roughness: 0.55 }, false);
  const chair = [
    cyl(0.12, 0.16, 0.55, 0, DECK_Y + 0.27, 2.9),
    box(0.62, 0.1, 0.58, 0, DECK_Y + 0.6, 2.9),
    box(0.62, 0.72, 0.1, 0, DECK_Y + 1.0, 3.2),
    box(0.08, 0.3, 0.5, 0.32, DECK_Y + 0.78, 2.9), box(0.08, 0.3, 0.5, -0.32, DECK_Y + 0.78, 2.9),
    box(0.5, 0.05, 0.25, 0, DECK_Y + 0.25, 2.25),
  ];
  const chairMesh = new THREE.Mesh(mergeGeos(chair), teak);
  chairMesh.castShadow = true;
  group.add(chairMesh);
  // 竿受けに立てた、2本のトローリング竿（ふなべりの角）
  const rodMat = mat({ color: 0x1a1c20, roughness: 0.35 }, false);
  const reelMat = mat({ color: 0xd4a64a, roughness: 0.3, metalness: 0.8 }, false);
  const rods = [], reels = [];
  for (const s of [1, -1]) {
    const bx = s * (B / 2 - 0.12), by = ys(0.05) + 0.02, bz = 0.55;
    rods.push(tubeBetween([bx, by - 0.3, bz], [bx + s * 0.9, by + 2.4, bz - 0.8], 0.012, 5));
    reels.push(cyl(0.07, 0.07, 0.12, bx + s * 0.06, by + 0.15, bz - 0.05, 10));
  }
  group.add(new THREE.Mesh(mergeGeos(rods), rodMat));
  group.add(new THREE.Mesh(mergeGeos(reels), reelMat));
  // 夜の灯り（フライブリッジの下の天井灯と、マストの白灯）
  const lamp = new THREE.PointLight(0xffe2b0, 0, 9, 1.6);
  lamp.position.set(0, DECK_Y + 2.0, COCKPIT - 1.0);
  group.add(lamp);
  const anchorMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xfff4d8, emissiveIntensity: 0 });
  const anchor = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), anchorMat);
  anchor.position.set(0, DECK_Y + 4.1, COCKPIT + 2.6);
  group.add(anchor);
  group.add(new THREE.Mesh(tubeBetween([0, DECK_Y + 3.0, COCKPIT + 2.6], [0, DECK_Y + 4.05, COCKPIT + 2.6], 0.02), steel));
  return { group, lamp, anchorMat, L, B };
}


