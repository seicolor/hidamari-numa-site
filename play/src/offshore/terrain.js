// 地形（ひだまり浜の沖）: 陸はない。見わたすかぎりの外洋。
//  釣り船の上から釣るので、「岸」は船のまわりだけ（魚や波紋が船の中に入らないように、船の外形を陸あつかいにする）。
//  座標は浜と同じ: 目の位置（PIER の先）は浜の桟橋の先と同じところ。船は目のうしろ(+z)へのび、船尾から北(-z)を向いて釣る。
import * as THREE from 'three';
import { SHORE_Z as HAMA_SHORE_Z } from '../hama/terrain.js';

export const SHORE_Z = HAMA_SHORE_Z;
export const HOUSE = { x: 1e4, z: 1e4, y: 0, r: 1, platform: 0 };
export const FIELD = { x: 1e4, z: 1e4, r: 1 };
export const PATH = [[1e4, 1e4], [1e4, 1e4 + 1]];
export const pathDistance = () => 1e9;
export const TIDE = { level: 0, rate: 0, amp: 0 };
export function setTide() {}
export const HEADS = [];

// 釣り船の外形（上から見た長方形）。目の位置は船尾から 1.3m 入ったところ
export const EYE_Z = SHORE_Z - 5.4 + 1.15;
export const BOAT = { x: 0, sternZ: EYE_Z - 1.3, len: 11.6, beam: 3.7 };
BOAT.bowZ = BOAT.sternZ + BOAT.len;

const SEA_DEPTH = 600;   // 沖の水深(m)。どこでも、とても深い

// 船の外では負（船からの距離）、船の中では正
export function pondSigned(x, z) {
  const hx = BOAT.beam / 2, cz = (BOAT.sternZ + BOAT.bowZ) / 2, hz = BOAT.len / 2;
  const dx = Math.abs(x - BOAT.x) - hx, dz = Math.abs(z - cz) - hz;
  if (dx > 0 || dz > 0) return -Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
  return -Math.max(dx, dz);
}
export function terrainHeight() { return -SEA_DEPTH; }
export function waterDepthAt(x, z) { return pondSigned(x, z) > 0 ? 0 : SEA_DEPTH; }
export function baseHeight() { return -SEA_DEPTH; }

// 地面はない（空のグループ）
export function buildTerrain() { const g = new THREE.Group(); g.name = 'terrain'; return g; }

// 水面シェーダの水深テクスチャ: どこも深い（30m で頭打ち。緑は岸からの遠さ＝どこも遠い）
export const DEPTH_WIN = { x0: -60, z0: -60, w: 120, h: 120 };
export function buildDepthTexture() {
  const n = 4, data = new Uint16Array(n * n * 4);
  for (let k = 0; k < n * n; k++) {
    data[k * 4] = THREE.DataUtils.toHalfFloat(30);
    data[k * 4 + 1] = THREE.DataUtils.toHalfFloat(1);
    data[k * 4 + 2] = 0;
    data[k * 4 + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
