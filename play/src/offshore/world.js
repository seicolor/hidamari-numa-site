// ひだまり浜の沖（お出かけ）: チャーター船でオアフ島の沖へ。見わたすかぎりの外洋で、トローリング。
//  船は画面の中では動かさず、水（波・さざ波・航跡の泡）のほうを流して、前へ進んでいるように見せる。
import { L } from '../i18n.js';
import * as THREE from 'three';
import { clamp, smoothstep, hash1 } from '../util.js';
import { buildDepthTexture, BOAT } from './terrain.js';
import { SEASON } from '../hama/season.js';
import { G } from '../materials.js';
import { Water } from '../water.js';
import { buildIslands } from '../hama/islands.js';
import { buildSportfisher, DECK_Y } from './boat.js';

// 外洋の色（線形）: どこまでも深い群青。うねりは浜より大きく、長い
const SEA = {
  shallow: [0.012, 0.16, 0.34], deep: [0.002, 0.03, 0.15], outDepth: 30,
  plane: [6000, 6000, 0, -1500],
  waves: [[0.3, 1, 78, 0.62], [-0.45, 1, 44, 0.4], [0.62, 1, 21, 0.18], [-0.12, 1, 9, 0.075], [0.75, 1, 4.6, 0.034], [-0.6, 1, 2.6, 0.016]],
  depthAt: () => 30,
};
export const TROLL_SPEED = 3.4;   // 船の速さ(m/s)。トローリングの 6〜7 ノット

// 遠くの島: うしろ（南）にオアフ島の山なみ。北東の遠くに、モロカイ島のかげ
const FAR_ISLANDS = [
  { x: -400, z: 3300, r: 1500, h: 520, fl: 19, seed: 2.4, kind: 'dome' },
  { x: 1500, z: 3000, r: 700, h: 300, fl: 13, seed: 4.8, kind: 'dome' },
  { x: 3000, z: -1900, r: 900, h: 260, fl: 15, seed: 6.1, kind: 'dome' },
];

let boatRef = null;   // buildLife から船をゆらすため

export async function buildWorld({ scene, renderer, atm, Q, step }) {
  // 水のなか: 外洋はとても澄んでいて、深い青
  G.uUnderColor.value.setRGB(0.008, 0.12, 0.3);
  G.uUnderDeep.value.setRGB(0.002, 0.03, 0.16);
  G.uUnderAbsorb.value = 0.09;
  G.uUnderTrans.value.set(1.5, 0.6, 0.38);
  G.uCaustic.value = 0;
  G.uUnderGain.value = 0.5;

  let water;
  await step(0.1, L('外洋に出ています…', 'Heading out to open water…'), () => {
    water = new Water(renderer, atm, buildDepthTexture(), { reflScale: Q.refl, samples: Q.samples, sea: SEA });
    scene.add(water.mesh);
  });
  const far = new THREE.Group();
  far.name = 'far';
  scene.add(far);
  await step(0.3, L('遠くの島を浮かべています…', 'Raising the distant islands…'), () => { buildIslands(far, FAR_ISLANDS); });
  let boat;
  await step(0.5, L('チャーター船に乗りこんでいます…', 'Boarding the charter boat…'), () => {
    boat = buildSportfisher();
    // ゆれの中心は、船のまんなか
    boat.pivot = new THREE.Group();
    boat.pivot.position.set(BOAT.x, 0, BOAT.sternZ + boat.L / 2);
    boat.group.position.set(0, 0, -boat.L / 2);
    boat.pivot.add(boat.group);
    scene.add(boat.pivot);
  });
  boatRef = { boat, water, base: boat.pivot.position.clone(), heave: 0, pitch: 0, roll: 0 };
  const u = water.material.uniforms;
  u.uWake.value.set(BOAT.x, BOAT.sternZ, 1, 1);
  const camPos = new THREE.Vector3(0, DECK_Y + 1.58, BOAT.sternZ + 1.3);

  // 海の状態: 貿易風（昼すぎに強い）と、日によって大小があるうねり
  const S = SEASON.sea || {};
  const byDay = (d, seed) => { const i = Math.floor(d), f = d - i, e = f * f * (3 - 2 * f); return hash1(i * 7.13 + seed) * (1 - e) + hash1((i + 1) * 7.13 + seed) * e; };
  const SEA_STATE = { swell: 1, wind: 1, level: 1, surf: 0.35, lagoon: 0.7, offshore: true };
  G.seaState = SEA_STATE;
  const applySea = (a, dt) => {
    const day = Date.now() / 86400000 + a.hour / 24;
    const swell = (S.swell ?? 1) * (0.75 + 0.5 * byDay(day, 0.37));
    const dh = ((a.hour - 14.5 + 36) % 24) - 12;
    const wind = (S.trade ?? 1) * (0.45 + 0.55 * Math.exp(-(dh / 5.5) * (dh / 5.5))) * (0.8 + 0.4 * byDay(day, 5.1)) + a.overcast * 0.15 + a.rain * 0.45;
    const k = dt < 0 ? 1 : 1 - Math.exp(-0.25 * dt);
    SEA_STATE.swell += (swell - SEA_STATE.swell) * k;
    SEA_STATE.wind += (wind - SEA_STATE.wind) * k;
    u.uWaveMix.value.set(SEA_STATE.swell, Math.max(0.1, 1.25 * SEA_STATE.wind - 0.15), 1, smoothstep(0.4, 1.2, SEA_STATE.wind));
    u.uSwell.value = 1;
    SEA_STATE.level = SEA_STATE.swell * 0.6 + SEA_STATE.wind * 0.45;
  };
  applySea(atm, -1);
  SEA_STATE.snap = (a) => applySea(a, -1);
  const seaWord = () => { const l = SEA_STATE.level; return l < 0.7 ? L('おだやか', 'calm') : l < 1.0 ? L('ふつう', 'moderate') : l < 1.35 ? L('やや高い', 'choppy') : L('高い', 'rough'); };
  let flow = 0;
  return {
    water, props: {}, grassGroup: null, camPos, land: far, aquarium: null,
    setupFX() {},
    setupSim(sim) { sim.zone = 'offshore'; },
    setupPost(post) { post.grade.uniforms.uSat.value = 1.06; },
    status() { return L(`沖・波 ${seaWord()}`, `Offshore · waves ${seaWord()}`); },
    update(dt, time, a) {
      applySea(a, dt);
      // 船が進むぶん、水を流す（とても長い時間がたっても精度が落ちないよう、うねりの波長でまるめる）
      flow = (flow + TROLL_SPEED * dt) % (78 * 44 * 2);
      u.uFlow.value.set(0, flow);
      const gust = clamp((G.uWind.value.x - 0.15) / 0.9, 0, 2);
      u.uRough.value = (0.35 + 0.6 * SEA_STATE.wind) * (0.75 + 0.25 * gust) + a.rain * 0.4;
      G.uWind.value.multiplyScalar(0.6 + 0.5 * SEA_STATE.wind);
      // 夜: コックピットの天井灯と、マストの白灯
      const night = clamp(a.night * 1.1 + smoothstep(6, -3, a.sunElev) * 0.4);
      boat.lamp.intensity = night * 6;
      boat.anchorMat.emissiveIntensity = night * 3;
    },
  };
}

// 船のゆれ: 船の前後・左右の数か所の水面の高さから、上下・縦ゆれ・横ゆれを決める（ゆっくり追いかける）
function boatMotion(dt) {
  const R = boatRef;
  if (!R) return;
  const w = R.water, c = R.base;
  const h = (x, z) => (w.waveAt(x, z) || { y: 0 }).y;
  const hs = h(c.x, c.z - 4.5), hb = h(c.x, c.z + 4.5), hp = h(c.x - 1.6, c.z), hsb = h(c.x + 1.6, c.z);
  const heave = (hs + hb + hp + hsb) / 4 * 0.8;
  const pitch = Math.atan2(hb - hs, 9) * 0.7;
  const roll = Math.atan2(hp - hsb, 3.2) * 0.6;
  const k = 1 - Math.exp(-2.2 * dt);
  R.heave += (heave - R.heave) * k; R.pitch += (pitch - R.pitch) * k; R.roll += (roll - R.roll) * k;
  const g = R.boat.pivot;
  g.position.set(c.x, R.heave - 0.02, c.z);
  g.rotation.set(-R.pitch, 0, -R.roll, 'YXZ');
  g.updateMatrixWorld(true);
}

// 住人たち: いまはいない（船がゆれるだけ）。目の高さを、船のゆれにあわせる
export function buildLife() {
  let eyeL = null;
  const tmp = new THREE.Vector3();
  return {
    heron: null, critters: null, boat: null, neighbor: null,
    attach() {},
    updateBefore(dt, time, player) {
      boatMotion(dt);
      if (!boatRef) return;
      // 目は船とともにゆれる（船にのった点として）。「動きをおさえる」のときは、ゆれを小さく
      const piv = boatRef.boat.pivot;
      if (!eyeL) { piv.updateMatrixWorld(true); eyeL = piv.worldToLocal(player.eye.clone()); boatRef.eye0 = player.eye.clone(); }
      piv.localToWorld(tmp.copy(eyeL));
      if (player.reduce) tmp.lerp(boatRef.eye0, 0.65);
      player.eye.copy(tmp);
    },
    update() {},
  };
}
