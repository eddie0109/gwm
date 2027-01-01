// LIMIT BREAK 시즌 1 「한계의 시작」 1화 「최초의 각성」 — 실시간 3D 플레이어 + 대본
// 준치는 「건우는 거주자」의 복셀 물고기 모델 그대로(resident/js/voxel.js). 물 스킬 색: #3FC8FF 중심 · #0A6FD6 가장자리 · #E8FBFF 거품
import * as THREE from 'three';
import { buildCharacter } from '../../resident/js/voxel.js?v=3';
import { buildWorld, BOX, glow, WATER_Y } from './world.js?v=1';

const $ = id => document.getElementById(id);
const canvas = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
const world = buildWorld(scene);
function resize() { const r = $('stage').getBoundingClientRect(); let w = r.width, h = w * 9 / 16; if (h > r.height) { h = r.height; w = h * 16 / 9; } renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; const f = $('frame'); f.style.width = w + 'px'; f.style.height = h + 'px'; }
addEventListener('resize', resize); resize();
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const CYAN = '#3fc8ff', DEEP = '#0a6fd6', FOAM = '#e8fbff', VOID = '#a050ff';

// ━━━━━━━━━━ 배우 ━━━━━━━━━━
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const stdm = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
function part(g, x, y, z, w, h, d, m) { const b = new THREE.Mesh(BOX, m); b.scale.set(w, h, d); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; }
function buildHound() { // 크랙 하운드: 검은 블록 늑대, 눈 없음, 보라색 금(약점). 정면 = +z
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const BL = stdm('#15121c', { roughness: 0.95 }), BL2 = stdm('#221c2e', { roughness: 0.9 }), CR = basic('#c080ff'), MOUTH = basic('#a050ff');
  part(body, 0, 1.0, 0, 0.95, 0.85, 2.6, BL); part(body, 0, 1.12, 0.9, 1.05, 1.0, 0.9, BL2); part(body, 0, 1.05, -1.2, 0.8, 0.7, 0.4, BL);
  const head = new THREE.Group(); head.position.set(0, 1.35, 1.55); body.add(head);
  part(head, 0, 0, 0.05, 0.8, 0.75, 0.8, BL); part(head, 0, -0.15, 0.6, 0.5, 0.4, 0.55, BL2); part(head, 0, -0.32, 0.62, 0.44, 0.06, 0.45, MOUTH);
  part(head, -0.28, 0.5, -0.1, 0.14, 0.3, 0.18, BL); part(head, 0.28, 0.5, -0.1, 0.14, 0.3, 0.18, BL);
  part(head, -0.41, 0.1, 0.05, 0.02, 0.05, 0.35, CR); part(head, 0.41, -0.05, 0.1, 0.02, 0.35, 0.05, CR); part(head, 0, 0.38, 0.1, 0.3, 0.02, 0.05, CR);
  const tail = new THREE.Group(); tail.position.set(0, 1.2, -1.4); body.add(tail); part(tail, 0, 0, -0.35, 0.2, 0.2, 0.7, BL);
  for (const [x, y, z, w, h, d] of [[-0.48, 1.1, 0.6, 0.02, 0.06, 0.7], [-0.48, 1.0, 0.25, 0.02, 0.3, 0.06], [-0.48, 1.2, -0.3, 0.02, 0.05, 0.5], [0.48, 1.0, 0.6, 0.02, 0.06, 0.6], [0.48, 1.1, -0.5, 0.02, 0.4, 0.06], [0, 1.63, 0.9, 0.7, 0.02, 0.06], [0, 1.43, 0.1, 0.06, 0.02, 1.2], [0, 1.0, 1.37, 0.6, 0.06, 0.02]])
    part(body, x, y, z, w, h, d, CR);
  const legs = [];
  for (const [x, z] of [[-0.3, 0.9], [0.3, 0.9], [-0.3, -0.9], [0.3, -0.9]]) { const l = new THREE.Group(); l.position.set(x, 0.75, z); body.add(l); part(l, 0, -0.37, 0, 0.28, 0.75, 0.28, BL); part(l, 0, -0.72, 0.04, 0.3, 0.06, 0.36, BL2); part(l, x < 0 ? -0.145 : 0.145, -0.3, 0, 0.02, 0.3, 0.02, CR); legs.push(l); }
  const gl = glow(VOID, 3.2, 0.5); gl.position.set(0, 1.2, 0.6); body.add(gl);
  const light = new THREE.PointLight(0xa050ff, 6, 7, 1.6); light.position.set(0, 1.6, 0.5); body.add(light);
  return { root, height: 1.9, parts: { body, head, tail, legs }, animate(t, moving, sniff, fast) {
    const sp = fast ? 16 : 9, s = Math.sin(t * sp);
    legs.forEach((l, i) => l.rotation.x = moving ? s * (i === 0 || i === 3 ? 1 : -1) * (fast ? 0.9 : 0.5) : 0);
    body.position.y = moving ? Math.abs(s) * (fast ? 0.12 : 0.05) : 0;
    head.rotation.x = sniff ? 0.25 + Math.sin(t * 7) * 0.15 : Math.sin(t * 1.5) * 0.04; head.rotation.y = sniff ? Math.sin(t * 2.3) * 0.35 : 0;
    tail.rotation.x = -0.4 + Math.sin(t * 3) * 0.1; tail.rotation.y = Math.sin(t * (moving ? 10 : 2)) * 0.3;
    light.intensity = 6 + Math.sin(t * 4) * 2;
  } };
}
function buildMask() { // 흰 가면: 긴 회색 망토, 얼굴 없는 흰 블록 가면 + 세로 금 사이로 시안 빛
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const cape = stdm('#6a6e78', { roughness: 1 }), dark = stdm('#34363c'), white = stdm('#f2f2ee', { roughness: 0.4 });
  part(body, 0, 0.95, 0, 0.7, 1.9, 0.45, dark); part(body, 0, 1.55, 0, 0.95, 0.5, 0.55, cape);
  const flap = new THREE.Group(); flap.position.set(0, 1.75, -0.28); body.add(flap); part(flap, 0, -0.9, 0, 0.9, 1.8, 0.06, cape);
  part(body, 0, 2.05, 0, 0.5, 0.5, 0.5, white); part(body, 0, 2.05, 0.252, 0.03, 0.42, 0.01, basic(CYAN));
  part(body, 0, 2.2, -0.05, 0.56, 0.34, 0.5, cape); // 두건
  const gl = glow(CYAN, 0.8, 0.9); gl.position.set(0, 2.05, 0.3); body.add(gl);
  return { root, height: 2.3, parts: { flap }, animate(t) { flap.rotation.x = -0.25 - Math.sin(t * 3.1) * 0.15 - Math.sin(t * 7.3) * 0.05; gl.material.opacity = 0.6 + Math.sin(t * 2) * 0.3; } };
}
const CAST = {
  junchi: { name: '준치', color: '#8fd0ff', voice: 560 },
  mono: { name: '준치 (속마음)', color: '#8fd0ff', voice: 0, mono: true },
  grandpa: { name: '할아버지', color: '#f0c890', voice: 260 },
  voice: { name: '???', color: '#c0a0ff', voice: 0 },
  mask: { name: '흰 가면', color: '#e8eef4', voice: 0 },
  narr: { name: '', color: '#ffe9a8', voice: 0 },
};
const actors = {};
function addActor(id, m, h) {
  const outer = new THREE.Group(), pose = new THREE.Group(); outer.add(pose); pose.add(m.root);
  const s = h / m.height; m.root.scale.setScalar(s); outer.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  scene.add(outer); outer.visible = false; actors[id] = { id, m, root: outer, pose, h, face: 0, x: 0, y: 0, z: 0 };
}
addActor('junchi', buildCharacter('junchi'), 1.0);
addActor('hound', buildHound(), 1.9);
addActor('mask', buildMask(), 2.3);
// 준치 몸의 빛: 가슴 코어 · 눈 · 나침반
const J = actors.junchi;
const core = glow(CYAN, 1.2, 0); core.position.set(0, 0.45, 0.2); J.pose.add(core);
const eyeGlows = [-0.2, 0.2].map(x => { const g = glow(CYAN, 0.45, 0); g.position.set(x, 0.62, 0.62); J.pose.add(g); return g; });
const compass = new THREE.Group(); compass.position.set(0, 0.32, 0.78); J.pose.add(compass);
part(compass, 0, 0, 0, 0.28, 0.28, 0.05, stdm('#c8a040', { metalness: 0.7, roughness: 0.3 })); part(compass, 0, 0, 0.03, 0.22, 0.22, 0.01, stdm('#f4ecd8'));
const needle = new THREE.Group(); needle.position.z = 0.04; compass.add(needle); part(needle, 0, 0.05, 0, 0.025, 0.11, 0.01, basic('#d03030')); part(needle, 0, -0.05, 0, 0.025, 0.11, 0.01, basic('#303030'));
compass.visible = false;
const jLight = new THREE.PointLight(0x3fc8ff, 0, 8, 1.5); jLight.position.set(0, 0.6, 0.6); J.pose.add(jLight);

// ━━━━━━━━━━ 효과: 입자 · 물기둥 · 워터 샷 · 충격파 · 운석 · 소품 ━━━━━━━━━━
const MAXP = 900;
const pWater = new THREE.InstancedMesh(BOX, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), MAXP);
const pSolid = new THREE.InstancedMesh(BOX, new THREE.MeshStandardMaterial({ roughness: 0.9 }), MAXP);
[pWater, pSolid].forEach(m => { m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color()); scene.add(m); });
const parts = [];
function emit(kind, pos, vel, life, size, color, grav = 9.8, drag = 0.6) { if (parts.length > MAXP * 1.8) return; parts.push({ kind, p: pos.clone(), v: vel.clone(), life, max: life, size, c: new THREE.Color(color), grav, drag, rx: Math.random() * 6, ry: Math.random() * 6 }); }
function burst(kind, pos, n, speed, up, life, size, colors, grav = 9.8, dir = null, spread = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, e = (Math.random() - 0.3) * 1.4; let v = V3(Math.cos(a) * Math.cos(e), Math.sin(e) + up, Math.sin(a) * Math.cos(e));
    if (dir) v = dir.clone().normalize().add(v.multiplyScalar(spread));
    emit(kind, pos, v.multiplyScalar(speed * (0.5 + Math.random() * 0.8)), life * (0.6 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.8), colors[(Math.random() * colors.length) | 0], grav);
  }
}
const _o = new THREE.Object3D();
function updateParts(dt) {
  let nw = 0, ns = 0;
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i]; q.life -= dt; if (q.life <= 0) { parts.splice(i, 1); continue; }
    q.v.y -= q.grav * dt; q.v.multiplyScalar(Math.max(0, 1 - q.drag * dt)); q.p.addScaledVector(q.v, dt);
    const under = q.p.y < WATER_Y && q.kind === 'water' && q.v.y < 0 && q.grav > 3 && q.p.x > -14; if (under) q.life = Math.min(q.life, 0.05);
    const k = Math.min(1, q.life / q.max * 3), s = q.size * k;
    _o.position.copy(q.p); _o.rotation.set(q.rx += dt * 3, q.ry += dt * 2, 0); _o.scale.setScalar(Math.max(0.001, s)); _o.updateMatrix();
    const im = q.kind === 'water' ? pWater : pSolid, n = q.kind === 'water' ? nw++ : ns++;
    if (n >= MAXP) continue; im.setMatrixAt(n, _o.matrix); im.setColorAt(n, q.c);
  }
  pWater.count = Math.min(nw, MAXP); pSolid.count = Math.min(ns, MAXP);
  for (const im of [pWater, pSolid]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
}
const waterMat = (c, o = 0.75) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
// 물기둥 (정육면체 물방울 나선)
const pillar = new THREE.Group(); scene.add(pillar); pillar.visible = false;
{ const n = 520, im = new THREE.InstancedMesh(BOX, waterMat('#ffffff', 0.8), n); const c1 = new THREE.Color(CYAN), c2 = new THREE.Color(DEEP), c3 = new THREE.Color(FOAM);
  for (let i = 0; i < n; i++) { const a = i * 0.47, r = 1.0 + 0.35 * Math.sin(i * 0.9) + (Math.random() - 0.5) * 0.3, y = i / n * 9, s = 0.22 + Math.random() * 0.22; _o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); _o.rotation.set(Math.random(), Math.random(), 0); _o.scale.setScalar(s); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); im.setColorAt(i, i % 7 === 0 ? c3 : i % 3 ? c1 : c2); }
  pillar.add(im); const coreM = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.0, 9, 10), waterMat(DEEP, 0.55)); coreM.position.y = 4.5; pillar.add(coreM);
  const g = glow(CYAN, 9, 0.5); g.position.y = 5; pillar.add(g); }
const swell = new THREE.Mesh(new THREE.SphereGeometry(3.5, 20, 10, 0, 6.283, 0, 1.57), waterMat(DEEP, 0.7)); scene.add(swell); swell.visible = false;
// 워터 샷 구체
const shot = new THREE.Group(); scene.add(shot); shot.visible = false;
const shotCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), basic('#c8f4ff')); shot.add(shotCore);
const shotShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), waterMat(CYAN, 0.55)); shotShell.material.flatShading = true; shot.add(shotShell);
const shotRings = [0, 1].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 6, 24), waterMat(FOAM, 0.9)); shot.add(r); return r; });
const shotGlow = glow(CYAN, 2.6, 0.9); shot.add(shotGlow);
const shotLight = new THREE.PointLight(0x3fc8ff, 0, 10, 1.4); shot.add(shotLight);
// 충격파 고리
const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 40), waterMat(FOAM, 0.9)); r.material.blending = THREE.AdditiveBlending; r.visible = false; scene.add(r); return r; });
const pulse = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide })); scene.add(pulse);
// 심해의 연결선
const threadGeo = new THREE.BufferGeometry().setFromPoints([V3(), V3()]); const thread = new THREE.Line(threadGeo, new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0 })); scene.add(thread); thread.frustumCulled = false;
// 운석(하운드가 떨어지는 덩어리)
const meteor = new THREE.Group(); part(meteor, 0, 0, 0, 1.4, 1.4, 1.4, stdm('#15121c')); meteor.add(glow(VOID, 5, 0.9)); scene.add(meteor); meteor.visible = false;
// 난간 조각 · 손가락 끝 물방울
const plank = new THREE.Group(); part(plank, 0, 0, 0, 1.2, 0.18, 0.18, stdm('#5e4228')); scene.add(plank); plank.visible = false;
const drop = new THREE.Mesh(BOX, basic(CYAN)); drop.scale.setScalar(0.09); scene.add(drop); drop.visible = false; const dropGlow = glow(CYAN, 0.5, 0.8); drop.add(dropGlow);
const PROPS = { meteor, plank, drop };

// ━━━━━━━━━━ 도우미 ━━━━━━━━━━
const lerp = (a, b, k) => a + (b - a) * k, clamp01 = k => Math.max(0, Math.min(1, k)), ease = k => k * k * (3 - 2 * k);
const seg = (lt, a, b) => clamp01((lt - a) / (b - a));
const PIER = (x, z) => x >= -15.5 && x < 0 && Math.abs(z) <= 1.6;
let pierEndGone = false;
function ground(x, z) { if (PIER(x, z) && !(pierEndGone && x >= -3)) return 1; return world.groundAt(x, z); }
const SPH = V3(-2.55, 1.5, 0), TARGET = V3(-3.7, 2.55, 0), IMPACT = 57.3; // 장면 「솟구치는 바다」의 워터 샷

// ━━━━━━━━━━ 1화 대본 ━━━━━━━━━━
// cast: id → [t, x, z, {y, f(도 | 배우 id), arc, p(코 들기, 도), r(옆으로 기울기, 도), st('swim'|'slide'|'swing'|'sniff'|'run'), hide}]
// cam: [t, [x,y,z] | {a:배우, o:[dx,dy,dz]}, [x,y,z] | {a:배우, o:[...]}, {fov}]   lines: [t, 누구, 대사, 'close'|'shout']
const EP = { scenes: [
  { name: '새벽 바다', time: 'dawn', dur: 30, music: 'dawn',
    cast: { junchi: [[0, -3, 0, { f: 90 }]] },
    cam: [[0, [70, 6, -26], [20, 3, 0]], [16, [24, 4, -8], [-6, 2, 2]], [30, [1.5, 2.2, -3.2], [-3.2, 1.4, 0.2]]],
    narr: [[2, '건우시. 바다와 맞닿은 작은 블록 마을.'], [9, '해가 뜨면 배들이 나가고, 해가 지면 등대가 켜진다.'], [17, '그리고 이 마을에는… 매일 아침 수평선을 바라보는 물고기가 하나 산다.']],
    lines: [[24, 'junchi', '……오늘도 저 끝은 안 보이네.', 'close']] },
  { name: '타이틀', time: 'dawn', dur: 8, music: 'title', card: ['LIMIT BREAK', '1화 「최초의 각성」', '시즌 1 · 한계의 시작'],
    cam: [[0, [40, 30, 40], [0, 0, 0]], [8, [30, 28, 46], [-5, 0, 0]]] },
  { name: '건우시의 아침', time: 'morning', dur: 72, music: 'daily',
    cast: { junchi: [[0, -24, 2.4, { f: 90 }], [5, -24, 2.4], [8, -21.5, 2.4], [10, -21.5, 2.4, { f: 180 }], [12, -23.5, 2.2], [14, -22, 2.4, { f: 0 }], [35.5, -22, 2.4, { f: 0 }], [37, -22, 2.4, { f: 90 }], [50, -22, 2.4, { f: 90 }], [51, -22, 2.4, { f: 0 }], [58, -22, 2.4, { f: 0 }],
      [60.5, -20.4, 2.8, { f: 60 }], [62, -19.6, 3.2, { y: 1.55, arc: 0.9, p: -20 }], [66, -19.6, 3.2, { y: 1.55, f: 60 }], [67.5, -20.8, 2.5, { arc: 0.7 }], [72, -20.8, 2.5, { f: 90 }]] },
    cam: [[0, [40, 12, 26], [-12, 2, 4]], [12, [-10, 4.5, -6], [-21.5, 1.6, 3.5]], [14, [-18.5, 2.4, -2.8], [-22, 1.5, 3]], [35, [-18.8, 2.2, -2.6], [-22, 1.5, 3]], [37, [-25, 2.2, -1.2], [-21, 1.4, 2.6]], [50, [-25.5, 2.4, -1.6], [-21, 1.4, 2.6]],
      [58, [-17.5, 2.3, 0.4], [-20, 1.4, 3]], [62, [-17.2, 2.9, 0.6], [-19.6, 1.7, 3.2]], [72, [-17.0, 2.7, 0.8], [-19.6, 1.8, 3.2]]],
    lines: [[16, 'grandpa', '준치야, 또 밤에 바다 들어갔지? 비늘에 소금 꽃 폈다.'], [21, 'junchi', '…잠깐 들어갔다 나온 거예요.', 'close'],
      [25, 'grandpa', '그물에 걸려 올라온 너를 주워다 키운 게 엊그제 같은데. 그날 바다가 유난히 파랗게 빛났지.'], [32, 'junchi', '…그때 일은 하나도 기억 안 나요.', 'close'],
      [37.5, 'junchi', '할아버지. 저, 언젠가 저 수평선 끝까지 헤엄쳐 가 볼 거예요.', 'close'], [43, 'grandpa', '허허, 또 그 꿈 얘기냐.'],
      [46.5, 'junchi', '바다 끝까지 가면… 내가 어디서 왔는지 알 수 있을 것 같아요.', 'close'], [52.5, 'grandpa', '그래, 꿈은 크게 가져라. 대신 상자부터 옮기고.'], [57, 'junchi', '네~!']],
    fx: [[62, 'splash', -19.6, 1.95, 3.2, 10], [62, 'sfx:plop']],
    hook(lt) { // 물통 속 물방울 하나가 잠깐 "위로" 떨어진다 (관객만 알아챌 이상 현상)
      const k = seg(lt, 66.6, 68.2); drop.visible = k > 0 && k < 1; if (drop.visible) drop.position.set(-19.45, 2.05 + Math.sin(k * Math.PI) * 0.45, 3.0);
    } },
  { name: '해 질 녘 부두', time: 'sunset', dur: 58, music: 'sunset',
    cast: { junchi: [[0, -15, 0, { f: 90 }], [8, -2.2, 0], [13, -2.2, 0, { f: 90 }], [14.6, 1.6, 0, { y: -1.2, arc: 2.2, p: -45 }], [15.5, 2.2, 0, { y: -1.6, st: 'swim', p: -10 }], [34, 15.5, 5, { y: -2.6, st: 'swim' }], [37, 17, 5.5, { y: 0.2, p: 20 }], [39, 17, 5.5, { y: 0.2, f: 90 }], [58, 17, 5.5, { y: 0.2, f: 90 }]] },
    cam: [[0, [-19, 3, -4], [-10, 1.5, 0]], [8, [-5, 2.3, -3.6], [-2, 1.4, 0]], [12.9, [-4.6, 2.0, -3.2], [-2, 1.4, 0]], [13, [-3.5, 2.5, 3.5], [0, 0.8, 0]], [15.2, [-0.2, 0.62, 3.4], [2.5, 0.2, 0]],
      [17, { a: 'junchi', o: [-2.6, 0.3, 2.4] }, { a: 'junchi', o: [1, 0, 0] }], [34, { a: 'junchi', o: [-2.6, 0.3, 2.4] }, { a: 'junchi', o: [1, 0, 0] }], [35, [14.5, 0.9, 8.5], [17, 0.6, 5.5]], [43, [19.3, 0.85, 7.4], [17.3, 0.7, 5.5]], [50, [13, 2.6, 9.5], [40, 3, -2]], [58, [12, 3.2, 10], [45, 4, -3]]],
    lines: [[9, 'mono', '오늘은… 조금 더 멀리 가 봐야지.'], [19, 'mono', '물속에 있으면… 숨이 편해진다.'], [25, 'mono', '육지에서는 늘 뭔가가 꽉 막혀 있는 것 같은데… 여기서는 아무것도 나를 막지 않아.'],
      [40, 'junchi', '언젠가… 저 끝까지.'], [46, 'mono', '바다 끝에 닿는 날, 나는 내가 누군지 알게 될 거야.'], [53, 'junchi', '……그렇지?']],
    fx: [[14.4, 'splash', 1.4, 0.6, 0, 30], [14.4, 'sfx:splash']] },
  { name: '첫 번째 이상 징후', time: 'bluehour', dur: 46, music: 'eerie',
    cast: { junchi: [[0, 14, 5, { y: 0.2, st: 'swim' }], [6, 5, 3.5, { y: 0.2, st: 'swim' }], [7, 5, 3.5, { y: 0.22, f: -90 }], [15, 5, 3.5, { y: 0.22, f: -60 }], [22, 5, 3.5, { y: 0.22, f: -90 }], [32, 5, 3.5, { y: 0.22, f: -100 }], [46, -12.5, 6, { y: 0.2, st: 'swim' }]] },
    cam: [[0, [10, 1.4, 9], [5, 0.6, 3]], [7, [8, 0.75, 7.5], [2, 1.5, 1]], [20, [8, 0.75, 7.5], [-4, 9, 0]], [21.9, [8, 0.75, 7.5], [-4, 9, 0]],
      [22, { a: 'junchi', o: [-2.6, 1.4, 1.6] }, { a: 'junchi', o: [-0.8, 0.3, 0] }, { fov: 35 }], [30, { a: 'junchi', o: [-2.8, 1.5, 1.8] }, { a: 'junchi', o: [-0.8, 0.3, 0] }, { fov: 35 }],
      [31, [8, 1.6, 8], [4, 0.8, 3]], [46, { a: 'junchi', o: [4, 1.4, 3] }, { a: 'junchi', o: [-2, 0.4, 0] }]],
    lines: [[3, 'mono', '……이상하다.'], [9, 'junchi', '파도가… 멈췄어?', 'close'], [17, 'junchi', '……뭐야?'], [24.5, 'junchi', '할아버지 나침반이… 왜.'], [35, 'mono', '……집에 가야 해.']],
    fx: [[8, 'sfx:creak'], [22, 'sfx:tick']],
    hook(lt) {
      world.setWave(1 - ease(seg(lt, 1, 6)));
      floatNear(seg(lt, 8, 30) * 3.5, lt);
      compass.visible = lt > 21.5 && lt < 31; jLight.intensity = compass.visible ? 2.5 : 0; needle.rotation.z = lt * 14 + Math.sin(lt * 5) * 2;
    } },
  { name: '균열', time: 'night', dur: 50, music: 'void',
    cast: { junchi: [[0, -12.5, 6, { y: 0.2 }], [2.5, -15.5, 6.5, { arc: 1.2 }], [8, -15.5, 6.5, { f: 80 }], [50, -15.5, 6.5, { f: 80 }]] },
    cam: [[0, [-16, 2.2, 5], [30, 20, -8]], [12, [-16.5, 2.6, 5.5], [40, 26, -10]], [14, [-13, 5, 0.3], [-40, 3, 0]], [22, [-13.5, 5.5, 0.3], [-62, 5, 0]],
      [25, { a: 'junchi', o: [3.2, 1.5, -1.8] }, { a: 'junchi', o: [0, 0.6, 0] }], [33, { a: 'junchi', o: [3.0, 1.4, -1.8] }, { a: 'junchi', o: [0, 0.6, 0] }],
      [34, [-16, 1.5, 8], [-4, 8, -2]], [44, [-17, 1.3, 8.5], [-15, 5, 2]], [50, [-17, 1.3, 8.5], [-16, 2, 0]]],
    lines: [[26, 'junchi', '하늘이… 갈라졌어.'], [35, 'voice', '찾았다……']],
    fx: [[2, 'sfx:rip'], [14, 'sfx:relay'], [34, 'sfx:whisper'], [40, 'sfx:fall']],
    hook(lt) {
      world.setRift(ease(seg(lt, 2, 12)));
      world.setWindows(d => lt > 14 + (7 - d) * 1.1 ? 0 : 1);
      floatNear(3.5 + lt * 0.05, lt + 38); floatFar(seg(lt, 18, 50) * 14, lt);
      const k = seg(lt, 40, 50); meteor.visible = k > 0; if (k > 0) { meteor.position.set(lerp(95, -6, k), lerp(32, 9, k), lerp(-12, -0.5, k)); meteor.rotation.set(lt * 3, lt * 2, 0); if (Math.random() < 0.6) emit('solid', meteor.position, V3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), 0.8, 0.35, Math.random() < 0.5 ? VOID : '#15121c', 0); }
    } },
  { name: '크랙 하운드', time: 'night', dur: 54, music: 'void', rift: 1,
    cast: {
      hound: [[0.8, -16.5, 0, { y: 0.55, p: -25, f: 160 }], [3, -16.5, 0, { y: 0.55, p: -25, f: 160 }], [8, -16.5, 0, { f: 160 }], [9, -16.5, 0, { f: 160, st: 'sniff' }], [20, -16.5, 0, { f: 'junchi', st: 'sniff' }], [30, -16.5, 0, { f: 'junchi' }], [42, -16.6, 4.5, { f: 'junchi' }], [50, -16.6, 4.5, { f: 'junchi' }], [54, -17, 7.6, {}]],
      junchi: [[0, -15.5, 6.5, { f: 180 }], [22, -15.5, 6.5, { f: 'hound' }], [25, -16.3, 7.8, { f: 'hound' }], [43.5, -16.5, 8.6, { f: 'hound' }], [44, -16.5, 8.6, { f: 'hound', p: 14 }], [49, -16.5, 8.8, { f: 'hound' }], [50, -17, 9.3, { f: 0 }], [54, -17.5, 11.5, { f: -30 }]] },
    cam: [[0, [-11, 3, 5], [-16.5, 1.5, 0]], [4, [-11.5, 2.2, 4.5], [-16.5, 1.8, 0]], [9.9, [-12, 2, 4.2], [-16.5, 1.9, 0]], [10, [-14.4, 2.3, -4.6], [-16.1, 1.9, -1.3], { fov: 40 }], [19.9, [-14.6, 2.2, -4.9], [-16.1, 1.8, -1.2], { fov: 40 }],
      [20, [-13.5, 1.6, 9], [-16.5, 1.5, 1]], [24, [-13.8, 1.7, 9.5], [-16.5, 1.4, 2]], [29.9, [-13.8, 1.7, 9.5], [-16.5, 1.4, 2]],
      [30, { a: 'hound', o: [-1.4, 3.2, -3.6] }, { a: 'junchi', o: [0, 0.5, 0] }], [42, { a: 'hound', o: [-1.6, 3.0, -3.4] }, { a: 'junchi', o: [0, 0.5, 0] }], [44, [-14, 1.5, 10], [-17, 1.3, 7]], [54, [-14.5, 1.7, 10.5], [-17.5, 1.2, 9]]],
    lines: [[22.5, 'junchi', '저게… 뭐야……', 'close'], [46, 'junchi', '……!', 'close']],
    fx: [[0.8, 'impact'], [0.8, 'sfx:boom'], [0.8, 'shake', 1.2], [0.8, 'vflash'], [27, 'sfx:roar'], [27, 'shake', 0.35]],
    hook(lt) { world.setRift(1); floatNear(4.2, lt + 88); floatFar(14, lt + 50);
      const k = seg(lt, 0, 0.8); meteor.visible = k < 1; if (k < 1) meteor.position.set(lerp(-6, -16.5, k), lerp(9, 1.2, k), lerp(-0.5, 0, k)); } },
  { name: '추격', time: 'night', dur: 76, music: 'action', rift: 1,
    cast: {
      junchi: [[0, -17.5, 11.5], [3, -19.5, 11], [12, -30, 11], [19.6, -43.5, 11], [20.6, -44, 9.5], [27.8, -44, 1.2], [29, -43, 0.2], [31.6, -40, -0.3], [32.5, -38.6, -1.6, { st: 'slide' }], [37.5, -35.4, -1.6, { st: 'slide' }], [39, -33, -0.8], [44, -26, 0], [52, -16.2, 0], [62, -3.5, 0], [64, -2.2, 0, { f: -90 }], [76, -2.2, 0, { f: -90 }]],
      hound: [[0, -17, 7.6, { st: 'run' }], [4, -17.6, 11, { st: 'run' }], [13, -31, 11, { st: 'run' }], [19.5, -46.6, 11, { st: 'run' }], [20, -46.9, 11, { p: 20 }], [23, -46.9, 11, { f: 100 }], [23.5, -44.5, 10, { st: 'run' }], [29.2, -44.5, -2.9, { st: 'run' }], [29.7, -44, -2.9, { arc: 1.4, p: 20 }], [30.3, -43, -2.2, { st: 'run' }],
        [36, -38, -0.5, { st: 'run' }], [44, -29, 0, { st: 'run' }], [52, -20, 0, { st: 'run' }], [62, -10.5, 0, { st: 'run' }], [66, -9.5, 0, { f: 90 }], [76, -9.5, 0, { f: 90 }]] },
    cam: [[0, { a: 'junchi', o: [3.6, 2.6, -0.6] }, { a: 'junchi', o: [0, 0.5, -1.5] }], [8, { a: 'junchi', o: [-5, 1.3, 1.5] }, { a: 'junchi', o: [0, 0.6, 0] }], [17.9, { a: 'junchi', o: [-5, 1.3, 1.5] }, { a: 'junchi', o: [0, 0.6, 0] }],
      [18, [-47, 2.2, 7.5], [-41, 1.5, 11]], [23, [-47, 2.4, 7.5], [-44, 1.2, 9]], [26.9, [-42, 3, 12], [-45, 1.2, 6]], [27, [-40.5, 2.6, 1.6], [-44.5, 1.4, -2.2]], [30.9, [-40.3, 2.6, 1.8], [-42.5, 1.2, -1]],
      [31, { a: 'junchi', o: [0.5, 1.3, 3.2] }, { a: 'junchi', o: [0, 0.4, 0] }], [38.4, { a: 'junchi', o: [0.8, 1.3, 3.2] }, { a: 'junchi', o: [0, 0.4, 0] }], [38.5, [-24, 2.2, 1.8], [-33, 1, -0.8]], [42.9, [-23.5, 2.3, 1.8], [-28, 1, -0.2]],
      [43, { a: 'junchi', o: [4.5, 1.6, 2] }, { a: 'hound', o: [0, 1, 0] }], [57, { a: 'junchi', o: [4.5, 1.6, 2] }, { a: 'hound', o: [0, 1, 0] }], [58, [-4, 16, -15], [-7, 0, 0]], [76, [-2, 20, -19], [-6, 0, 0]]],
    lines: [[2, 'junchi', '하아, 하아… 저 녀석… 직선으로만… 온다…!'], [14.5, 'junchi', '그럼… 꺾어!'], [31.5, 'junchi', '…벽을 차고 꺾었어? 배운다고?!'], [45, 'junchi', '이대로 가면 할아버지 가게야… 안 돼.'], [49, 'junchi', '…이쪽으로!']],
    fx: [[19.5, 'sfx:crash'], [19.5, 'shake', 0.8], [19.6, 'dust', -47.6, 1.5, 11], [29.6, 'sfx:thud'], [29.6, 'dust', -44, 1.2, -3.6], [32.5, 'sfx:slide'], [39.5, 'crates'], [39.5, 'sfx:wood']],
    hook(lt) { world.setRift(1); floatNear(4.2, lt + 140); floatFar(14, lt + 100); } },
  { name: '막다른 부두', time: 'night', dur: 46, music: 'tense', rift: 1,
    cast: {
      junchi: [[0, -2.2, 0, { f: -90 }], [15, -2.2, 0, { f: -90 }], [15.4, -2.2, 0, { f: -90, st: 'swing' }], [16, -2.2, 0, { f: -90 }], [18, -2.2, 0, { f: -90 }], [19.2, -1.5, 0.5, { arc: 0.8, r: 70 }], [22, -1.5, 0.5, { r: 25, f: -90 }], [24, -1.5, 0.5, { f: -90 }], [25, -1.5, 0.5, { f: -90 }], [27, 0.8, 0.5, { y: -1.0, arc: 0.6, p: 70 }], [46, 3.5, 0.5, { y: -2.1, p: 70, r: 20 }]],
      hound: [[0, -12, 0, { f: 90 }], [14, -5.5, 0, { f: 90 }], [16.8, -5.5, 0, { f: 90 }], [17.2, -5.2, 0, { f: 90, p: 18 }], [18, -5.5, 0, { f: 90 }], [22, -5.5, 0, { f: 90 }], [25, -3.4, 0, { f: 90, st: 'run', p: 10 }], [26, -3.6, 0, { f: 90, st: 'sniff' }], [46, -3.6, 0, { f: 90, st: 'sniff' }]] },
    props: { plank: [[15.5, -2.9, 0.4, { y: 1.35 }], [17.1, -4.9, 0.2, { y: 2.2, arc: 0.6 }], [17.15, 0, 0, { hide: 1 }]] },
    cam: [[0, { a: 'hound', o: [-2.8, 3.0, 1.7] }, { a: 'junchi', o: [0, 0.6, 0] }], [13, { a: 'hound', o: [-2.4, 2.8, 1.6] }, { a: 'junchi', o: [0, 0.6, 0] }], [13.1, [-3.5, 1.6, -3.4], [-4, 1.2, 0]],
      [16, [-3.7, 1.6, 1.5], [-5, 1.8, 0.2]], [18.9, [-3.6, 1.6, 1.6], [-5, 1.7, 0.2]], [19, [-4.6, 2.5, -4], [-2, 1, 0.2]], [24, [-0.4, 3.2, 2.6], [-1.6, 1.4, 0.5]], [25.5, [3.5, 2.6, 4.5], [-0.5, 0.6, 0.3]], [27.4, [3, -0.8, 4], [0.8, -3, 0.5]],
      [31, [5, -0.2, 3.5], [1.8, -1.4, 0.5]], [46, [6, -0.5, 4], [3.5, -2.1, 0.5]]],
    lines: [[6, 'junchi', '…오지 마.', 'close'], [10, 'junchi', '여긴… 할아버지랑 매일 오는 곳이야. 오지 마!', 'close'], [19.3, 'junchi', '윽……!'], [26.2, 'mono', '아… 바다다.'], [36, 'mono', '……따뜻해.']],
    fx: [[15.4, 'sfx:woosh'], [17.15, 'wood', -4.9, 2.2, 0.2], [17.15, 'sfx:wood'], [17.15, 'shake', 0.4], [19.2, 'sfx:thud'], [25, 'sfx:crash'], [25, 'shake', 0.6], [26.6, 'splash', 0.8, 0.6, 0.5, 40], [26.6, 'sfx:splash']],
    hook(lt) { world.setRift(1); floatNear(4.2, lt + 220); floatFar(14, lt + 180);
      const k = seg(lt, 25, 29); pierEndGone = lt >= 25.2; world.pierEnd.children.forEach((c, i) => { const b = world.pierEndBase[i]; c.position.set(b.p.x + k * (i % 3 - 1) * 0.6, b.p.y - k * k * 5, b.p.z + k * ((i * 7) % 5 - 2) * 0.3); c.rotation.set(b.r.x + k * (i % 4) * 0.6, b.r.y, b.r.z + k * ((i % 3) - 1) * 0.8); }); } },
  { name: '심해의 공명', time: 'deep', dur: 56, music: 'awaken',
    cast: { junchi: [[0, 24.0, 0.5, { y: -4, p: 70, r: 20 }], [20, 29.5, 0.5, { y: -11, p: 80, r: 40 }], [40, 30.5, 0.5, { y: -12, p: 70, r: 40 }], [46, 30.5, 0.5, { y: -11.6, p: 0, r: 0, f: 90 }], [56, 30.5, 0.5, { y: -11.4, p: -5, f: 90 }]] },
    cam: [[0, [25, -1, 0.6], [24.2, -5, 0.5]], [12, [28, -6.5, 1.2], [29, -10, 0.5]], [17.9, [28.8, -9.6, 3.8], [29.6, -10.8, 0.5]], [18, [29.2, -10.2, 2.6], [29.5, -10.7, 0.5], { fov: 35 }], [19.9, [29.2, -10.4, 2.5], [29.5, -10.8, 0.5], { fov: 35 }],
      [20, [36, -11, 7], [45, -14.2, 0.5]], [24, [42.2, -13.6, 2.6], [45, -14.2, 0.5]], [26.9, [42.6, -13.7, 2.3], [45, -14.2, 0.5]], [27, [33.4, -10.4, 3.2], [30.5, -11.5, 0.5]], [43.9, [32.8, -10.9, 2.7], [30.5, -11.5, 0.5]],
      ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 6 * Math.PI * 1.6 - 0.2; return [44 + i * 2, [30.5 + Math.sin(a) * 3.6, -11 + i * 0.1, 0.5 + Math.cos(a) * 3.6], [30.5, -11.1, 0.5]]; })],
    lines: [[6, 'voice', '……여섯. 그중 첫 번째.'], [13, 'voice', '일어나라.'], [30, 'mono', '들려… 바다가… 숨을 쉬고 있어.'], [37, 'mono', '아니… 내가… 바다랑 같이 숨 쉬고 있는 거야.'], [47.5, 'mono', '바다 끝까지 가려면…'], [52, 'mono', '여기서 끝날 순 없어.']],
    fx: [[20, 'sfx:chime'], [44, 'sfx:awake']],
    hook(lt) {
      const rate = lt < 44 ? 1.1 + lt * 0.03 : 2.4, beat = Math.pow(Math.max(0, Math.sin(lt * rate * Math.PI)), 12);
      core.material.opacity = seg(lt, 10, 16) * (0.35 + beat * 0.65); core.scale.setScalar(1 + beat * 0.6);
      const th = lt > 18 && lt < 28 ? seg(lt, 18, 20) : lt > 44 ? 0.8 : 0; thread.material.opacity = th * (0.5 + beat * 0.5);
      if (th) { const a = threadGeo.attributes.position; J.root.getWorldPosition(_v); a.setXYZ(0, _v.x, _v.y + 0.5, _v.z); a.setXYZ(1, 45, -14.2, 0.5); a.needsUpdate = true; }
      world.crystalLight.intensity = 30 + beat * 60; world.crystalGlow.material.opacity = 0.5 + beat * 0.5;
      pulse.material.opacity = lt > 27 ? (1 - beat) * beat * 1.6 * 0.5 : 0; J.root.getWorldPosition(_v); pulse.position.copy(_v).add(V3(0, 0.5, 0)); pulse.scale.setScalar(1 + (1 - beat) * 3);
      eyeOn(lt > 44 ? ease(seg(lt, 44, 45.5)) : 0); jLight.intensity = lt > 44 ? 8 : beat * 3 * seg(lt, 10, 16);
      if (lt > 30 && playing) swirl(_v.clone().add(V3(0, 0.5, 0)), lt > 44 ? 5 : 2, 2.2);
    } },
  { name: '솟구치는 바다', time: 'night', dur: 76, music: 'climax', rift: 1,
    cast: {
      junchi: [[0, 4, 0.5, { y: -2.4, p: -60 }], [5, 4, 0, { y: -0.6, p: -30 }], [12, 4, 0, { y: 9.3, f: -90 }], [17, 4, 0, { y: 9.5, f: -90 }], [21, -1, 0, { arc: 2.6, f: -90, p: 15 }], [22, -1, 0, { f: -90 }], [27, -1, 0, { f: -90 }], [30, -1, 0, { f: -90, p: -8 }], [44, -1, 0, { f: -90, p: -8 }], [57, -1, 0, { f: -90, p: -10 }],
        [57.3, -1, 0, { f: -90, p: 30 }], [58.6, -0.35, 0, { f: -90, p: 10 }], [60, -0.35, 0, { f: -90 }], [64, -0.35, 0, { f: -90, r: 32, y: 0.95 }], [76, -0.35, 0, { f: -90, r: 34, y: 0.95 }]],
      hound: [[0, -3.6, 0, { f: -90 }], [3, -6, 0, { f: -90 }], [8, -8, 0, { f: -90 }], [11, -8, 0, { f: -90 }], [13, -8.5, 0, { f: 90 }], [22, -11, 0, { f: 90 }], [23, -11, 0, { f: 90, st: 'sniff' }], [38, -11, 0, { f: 90 }], [43.6, -7, 0, { f: 90, st: 'run' }], [44.2, -6.9, 0, { f: 90, y: 1.45, p: 14 }],
        [57, -6.2, 0, { f: 90, y: 1.75, p: 10 }], [57.3, -5.6, 0, { f: 90, y: 1.55, p: 0 }], [57.35, 0, 0, { hide: 1 }]] },
    cam: [[0, [7.5, -1.2, 5], [4, -1.6, 0]], [4.9, [7, -0.6, 5.5], [4, -0.2, 0]], [5, [-6, 1.5, -10], [4, 1.5, 0]], [12, [-6.5, 11, -13], [4, 8.5, 0]], [16.9, [-6.2, 11.5, -12], [4, 9.5, 0]],
      [17, [-3, 3.4, -9.5], [1.2, 4.5, 0]], [21, [-2.6, 2.4, -8], [-1, 1.5, 0]], [21.9, [-2.6, 2.4, -8], [-1, 1.5, 0]], [22, [-13.8, 1.6, 1.8], [-10.5, 1.4, 0]], [26.9, [-14, 1.6, 2.0], [-10.5, 1.4, 0]],
      [27, [-4.5, 2.3, 3.2], [-2.35, 1.5, 0], { fov: 40 }], [38, [-4.6, 2.1, -3.2], [-2.35, 1.5, 0], { fov: 40 }], [38.1, { a: 'hound', o: [-3.6, 1.8, 1.2] }, { a: 'junchi', o: [0, 0.6, 0] }], [43.9, { a: 'hound', o: [-3.4, 1.8, 1.1] }, { a: 'junchi', o: [0, 0.6, 0] }],
      [44, [-4, 1.9, -6.6], [-4, 1.8, 0]], [57, [-3.6, 2.0, -5.9], [-3.6, 1.9, 0]], [57.05, [0.9, 2.0, 1.3], [-4, 2.1, 0]], [59.9, [0.7, 2.0, 1.1], [-4.2, 2.2, 0]], [60, [-5, 1.25, 2], [-1.4, 1.6, 0]], [76, [-4, 1.2, 1.4], [-0.5, 1.3, 0]]],
    lines: [[28, 'junchi', '……모여.'], [56.1, 'junchi', '워터 샷!!', 'shout'], [66, 'junchi', '하아… 하아… 내가… 한 거야?']],
    fx: [[2, 'sfx:surge'], [5, 'sfx:pillar'], [17, 'sfx:collapse'], [21, 'splash', -1, 1.1, 0, 30], [21, 'sfx:thud'], [23, 'sfx:roar'], [27, 'sfx:gather'], [38, 'sfx:charge'], [44, 'sfx:heart'], [50, 'sfx:heart'], [56.9, 'sfx:shot'], [IMPACT, 'impactShot'], [IMPACT, 'shake', 1.6], [IMPACT, 'flash'], [IMPACT, 'sfx:impact'], [57.6, 'sfx:shatter']],
    hook(lt) {
      world.setRift(1 - seg(lt, IMPACT, 66) * 0.35); floatNear(lt < IMPACT ? 4.2 : 4.2, lt + 300, seg(lt, IMPACT, IMPACT + 1.2));
      // 바다가 부풀고 → 물기둥 → 붕괴
      const sw = seg(lt, 1.5, 6) * (1 - seg(lt, 14, 20)); swell.visible = sw > 0.01; swell.position.set(4, 0.2, 0); swell.scale.set(0.3 + sw * 0.8, sw * 0.6, 0.3 + sw * 0.8);
      const ph = ease(seg(lt, 5, 12)); pillar.visible = ph > 0 && lt < 17; pillar.position.set(4, 0.4, 0); pillar.scale.set(1, Math.max(0.01, ph), 1); pillar.rotation.y = lt * 0.9;
      if (lt >= 17 && lt < 20 && playing) for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, r = Math.random() * 1.4, y = Math.random() * 9 * (1 - seg(lt, 17, 20)); emit('water', V3(4 + Math.cos(a) * r, y + 0.4, Math.sin(a) * r), V3(Math.cos(a) * 3, 1 + Math.random() * 2, Math.sin(a) * 3), 2, 0.3, [CYAN, DEEP, FOAM][i % 3]); }
      jLight.intensity = lt > 4 ? 8 : 0; eyeOn(lt > 4 ? 1 : 0);
      // 워터 샷: 모으기 → 맥동 → 발사
      const g = ease(seg(lt, 27, 38)); shot.visible = lt > 27.2 && lt < IMPACT;
      if (shot.visible) {
        const fk = seg(lt, 56.9, IMPACT); shot.position.lerpVectors(SPH, TARGET, fk * fk);
        const beat = lt > 38 ? 1 + Math.sin(lt * 8) * 0.06 : 1; shot.scale.set(g * beat * (1 + fk * 0.6), g * beat * (1 - fk * 0.3), g * beat * (1 - fk * 0.3));
        shotRings[0].rotation.set(lt * 5, 0, lt * 2); shotRings[1].rotation.set(0, lt * 6, lt * 3); shotRings.forEach(r => r.visible = fk < 0.2); shotLight.intensity = 6 + g * 20;
        if (playing && lt < 38) swirl(SPH, 4, 2.4); if (playing && fk > 0) for (let i = 0; i < 4; i++) emit('water', shot.position, V3((Math.random() - 0.5), Math.random() * 0.5, (Math.random() - 0.5)), 0.5, 0.12, i % 2 ? FOAM : CYAN, 0.5);
      }
      // 충격파
      ringAt(0, lt, IMPACT, 0.6, 9, TARGET, [0, Math.PI / 2, 0]); ringAt(1, lt, IMPACT, 0.9, 13, TARGET, [Math.PI / 2, 0, 0]); ringAt(2, lt, IMPACT - 0.35, 0.5, 3, V3(-1.2, 1.1, 0), [Math.PI / 2, 0, 0]);
      // 입가의 김
      if (playing && lt > 60 && Math.random() < 0.3) emit('water', V3(-1.5, 1.45, 0.3), V3((Math.random() - 0.5) * 0.2, 0.6, (Math.random() - 0.5) * 0.2), 1.6, 0.07, '#d8f0ff', -0.2);
    } },
  { name: '고요', time: 'moon', dur: 42, music: 'sad', rift: 0.65,
    cast: { junchi: [[0, -0.35, 0, { f: -90, r: 34, y: 0.95 }], [42, -0.35, 0, { f: -90, r: 34, y: 0.95 }]] },
    cam: [[0, [-3.4, 2, 3], [-0.6, 1.2, 0]], [13.9, [-3.2, 1.9, 2.8], [-0.6, 1.2, 0]], [14, { a: 'junchi', o: [-2.2, 0.9, 2.6] }, { a: 'junchi', o: [0, 0.4, 0] }, { fov: 38 }], [21.9, { a: 'junchi', o: [-2.0, 0.9, 2.4] }, { a: 'junchi', o: [0, 0.4, 0] }, { fov: 38 }],
      [22, [-0.9, 1.55, 1.3], [-0.5, 1.35, 0.35], { fov: 32 }], [29.9, [-0.9, 1.55, 1.2], [-0.5, 1.35, 0.35], { fov: 32 }], [30, [-5, 4, 6], [-0.5, 1, 0]], [42, [-11, 10, 15], [-1, 1, 0]]],
    lines: [[6, 'junchi', '……이게… 뭐야. 나… 뭐가 된 거야.', 'close'], [15, 'junchi', '그물에 걸려 올라온 날… 바다가 파랗게 빛났다고 했지……'], [21, 'junchi', '……그게… 나였어?'], [31, 'mono', '바다 끝까지 가고 싶었던 건… 그냥 꿈이 아니었던 걸까.']],
    fx: [[10, 'sfx:siren']],
    hook(lt) {
      world.setRift(0.65); floatNear(4.2 * (1 - ease(seg(lt, 0, 10))), lt + 400, 1 - ease(seg(lt, 0, 10)));
      eyeOn(0.3); jLight.intensity = 1.5;
      const k = seg(lt, 23, 28.5); drop.visible = k > 0 && k < 1; if (drop.visible) drop.position.set(-0.55, 1.5 + (k < 0.75 ? Math.sin(k / 0.75 * Math.PI / 2) * 0.12 : 0.12 - (k - 0.75) * 2.2), 0.55);
    } },
  { name: '등대 위의 흰 가면', time: 'moon', dur: 46, music: 'mask', rift: 0.65,
    cast: {
      junchi: [[0, -0.35, 0, { f: -90, r: 34, y: 0.95 }], [3, -0.35, 0, { f: -90, r: 12, p: 10 }], [5.5, -0.35, 0, { f: -90, r: 40, y: 0.95 }], [46, -0.35, 0, { f: -90, r: 40, y: 0.95 }]],
      mask: [[8, -8.5, 12.5, { y: 16, f: 'junchi' }], [33, -8.5, 12.5, { y: 16, f: 'junchi' }], [35, -8.5, 12.5, { y: 16, f: 40 }], [38, -8.5, 12.5, { y: 16, f: 40 }], [38.1, 0, 0, { hide: 1 }]] },
    cam: [[0, [-3, 1.6, 2.6], [-0.4, 1.1, 0]], [5.9, [-3, 1.6, 2.6], [-0.4, 1.1, 0]], [6, [-1.3, 2.3, 1.3], [-8.5, 17, 12.5], { fov: 42 }], [14.9, [-1.3, 2.3, 1.3], [-8.5, 17.5, 12.5], { fov: 30 }],
      [15, [-7.3, 17.1, 10.6], [-8.5, 17.9, 12.5], { fov: 38 }], [22.9, [-7.0, 17.2, 10.3], [-8.5, 17.9, 12.5], { fov: 38 }], [23, [-5, 18, 8], [-8.5, 17.3, 12.5]], [29.9, [-4.5, 18.2, 7.5], [-8.5, 17.3, 12.5]],
      [30, [-13, 30, 26], [4, 0, -4], { fov: 55 }], [46, [-15, 34, 30], [12, 6, -8], { fov: 55 }]],
    lines: [[16, 'mask', '첫 번째 코어가 눈을 떴다.'], [23.5, 'mask', '……생각보다 빨리. 그리고 생각보다 약하게.'], [31.5, 'mask', '남은 건, 다섯.']],
    fx: [[38, 'vanish'], [38, 'sfx:whisper'], [40, 'sfx:breath']],
    hook(lt) {
      world.setRift(0.65, lt > 38 ? Math.sin(seg(lt, 38, 43) * Math.PI) : 0); floatNear(0, 0);
      eyeOn(0.2); jLight.intensity = 1.2; blur = lt > 6 && lt < 15 ? 8 * (1 - seg(lt, 6, 14)) : 0;
    } },
  { name: '엔딩 크레딧', time: 'night', dur: 22, music: 'credits', credits: true, rift: 0.65,
    cam: [[0, [30, 8, 30], [0, 6, 0]], [22, [45, 10, 10], [0, 8, -10]]],
    hook(lt) { world.setRift(0.65); showCard(lt > 13 ? ['다음 화 예고', '2화 「불안정한 힘」', '물을 쏘면… 내가 움직인다?'] : null); $('credits').classList.toggle('hide', lt > 12.5); } },
  { name: '쿠키', time: 'tank', dur: 16, music: 'cookie',
    cam: [[0, [-61.5, 7.5, 9], [-61.5, 3.6, 17]], [12, [-61.5, 5.4, 12.5], [-61.5, 3.4, 16]]],
    hook(lt) {
      world.tankLight.intensity = 25; world.setRift(0);
      if (playing && Math.random() < 0.35) { const a = Math.random() * 6.28, r = (lt * 1.3) % 3; emit('water', V3(-61.5 + Math.cos(a) * r, 4.5, 20.5 + Math.sin(a) * r), V3(0, 1.2, 0), 0.5, 0.14, CYAN, 4); }
      showCard(lt > 11 ? ['LIMIT BREAK', '2화 「불안정한 힘」', '다음 주에 만나요'] : null);
    } },
] };
const _v = new THREE.Vector3();
let blur = 0;
function eyeOn(k) { eyeGlows.forEach(g => g.material.opacity = k); }
function swirl(c, n, r) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, y = (Math.random() - 0.4) * 1.6, p = V3(c.x + Math.cos(a) * r, c.y + y, c.z + Math.sin(a) * r); const toC = c.clone().sub(p), tang = V3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(2.6); emit('water', p, toC.multiplyScalar(1.1).add(tang), 0.85, 0.09 + Math.random() * 0.1, [CYAN, DEEP, FOAM][i % 3], 0, 0.2); } }
function ringAt(i, lt, t0, dur, size, pos, rot) { const k = seg(lt, t0, t0 + dur), r = rings[i]; r.visible = k > 0 && k < 1; if (!r.visible) return; r.position.copy(pos); r.rotation.set(...rot); r.scale.setScalar(0.2 + ease(k) * size); r.material.opacity = 0.9 * (1 - k); }
// 블록 승천: 부두 근처(rise = 떠오른 높이), scatter = 충격파로 흩어짐(0~1)
function floatNear(rise, t, scatter = 0) {
  world.floaters.forEach((f, i) => { if (!f.near) return; f.g.visible = rise > 0.02 || scatter > 0;
    const up = Math.min(rise, f.up * rise / 4.2), sc = V3(f.base.x + 3.5, 0, f.base.z).normalize().multiplyScalar(ease(scatter) * (6 + f.up));
    f.g.position.set(f.base.x + f.drift.x * rise + sc.x, f.base.y + up + Math.sin(t * 0.7 + i) * 0.15 * Math.min(1, rise) + scatter * 3, f.base.z + f.drift.z * rise + sc.z);
    f.g.rotation.set(f.rs[0] + t * 0.3 * Math.min(1, rise), f.rs[1] + t * 0.2, f.rs[2]); });
}
function floatFar(rise, t) { world.floaters.forEach((f, i) => { if (f.near) return; f.g.visible = rise > 0.1; f.g.position.set(f.base.x + (rise * 1.6), f.base.y + rise * (0.6 + f.up * 0.2), f.base.z); f.g.rotation.set(f.rs[0] + t * 0.3, f.rs[1] + t * 0.2, 0); }); }
function showCard(c) { const el = $('card'); if (!c) { el.classList.add('hide'); el.dataset.k = ''; return; } if (el.dataset.k === c[1]) return; el.dataset.k = c[1]; $('cardA').textContent = c[0]; $('cardB').textContent = c[1]; $('cardC').textContent = c[2]; el.classList.remove('hide'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }

// ━━━━━━━━━━ 재생 계산 ━━━━━━━━━━
const starts = []; let total = 0; for (const s of EP.scenes) { starts.push(total); total += s.dur; }
const sceneAt = t => { let i = 0; while (i + 1 < starts.length && t >= starts[i + 1]) i++; return i; };
function resolve(spec, out) { if (Array.isArray(spec)) return out.set(...spec); const A = actors[spec.a]; return out.set(A.x + spec.o[0], A.y + spec.o[1], A.z + spec.o[2]); }
function keyAt(keys, t) {
  if (!keys || !keys.length || t < keys[0][0]) return null;
  let i = 0; while (i + 1 < keys.length && t >= keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], o = a[3] || {};
  if (o.hide) return null;
  const gy = (x, z, q) => q.y ?? ground(x, z);
  if (!b || (b[3] || {}).hide && t >= b[0]) return { x: a[1], z: a[2], y: gy(a[1], a[2], o), o, ob: o, k: 0, moving: false };
  const ob = b[3] || {}; if (ob.hide) return { x: a[1], z: a[2], y: gy(a[1], a[2], o), o, ob: o, k: 0, moving: false };
  const k = (t - a[0]) / Math.max(0.001, b[0] - a[0]);
  const x = lerp(a[1], b[1], k), z = lerp(a[2], b[2], k); let y = lerp(gy(a[1], a[2], o), gy(b[1], b[2], ob), k); if (o.arc) y += Math.sin(k * Math.PI) * o.arc;
  return { x, y, z, o, ob, k, moving: Math.hypot(b[1] - a[1], b[2] - a[2]) > 0.15, dx: b[1] - a[1], dz: b[2] - a[2], speed: Math.hypot(b[1] - a[1], b[2] - a[2]) / Math.max(0.001, b[0] - a[0]) };
}
const angLerp = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * k; };
function currentLine(s, lt) { const L = (s.lines || []).filter(l => lt >= l[0]); const l = L[L.length - 1]; if (!l) return null; const next = (s.lines || []).find(l2 => l2[0] > l[0]); return lt - l[0] < Math.min(7, (next ? next[0] : s.dur) - l[0]) ? l : null; }
let occluders = null; const ray = new THREE.Raycaster();
function getOccluders() { // 카메라를 가리는 불투명 메시(배우·물·입자·빛 제외)
  const skip = new Set([pWater, pSolid, world.water]); Object.values(actors).forEach(A => A.root.traverse(o => skip.add(o))); occluders = [];
  scene.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && !skip.has(o) && !o.material.transparent && o.visible) occluders.push(o); }); return occluders; }
function clearDist(a, b) {
  const d = a.distanceTo(b), dir = b.clone().sub(a).normalize(); let hit = d;
  for (let s = 0.5; s < d; s += 0.25) { const p = a.clone().addScaledVector(dir, s); if (world.solid(p.x, p.y, p.z)) { hit = s; break; } }
  ray.set(a, dir); ray.near = 0.3; ray.far = hit; const h = ray.intersectObjects(occluders || getOccluders(), false)[0]; return h ? h.distance : hit;
}

let lastSi = -1, shakeT = 0, flashT = 0, flashCol = '#ffffff'; const camPos = V3(), camLook = V3(); let camInit = false, camFov = 45;
function apply(t, dt) {
  const si = sceneAt(t), s = EP.scenes[si], lt = t - starts[si];
  if (si !== lastSi) {
    lastSi = si; camInit = false; world.setTime(s.time); world.setWave(1); world.setWindows(() => (world.SKIES[s.time] || {}).win ?? 0); world.setRift(s.rift || 0);
    showCard(s.card || null); $('credits').classList.toggle('hide', !s.credits); pierEndGone = false; world.tankLight.intensity = 0;
    world.pierEnd.children.forEach((c, i) => { c.position.copy(world.pierEndBase[i].p); c.rotation.copy(world.pierEndBase[i].r); });
    [pillar, swell, shot, meteor, plank, drop].forEach(o => o.visible = false); rings.forEach(r => r.visible = false); pulse.material.opacity = 0; thread.material.opacity = 0; compass.visible = false; core.material.opacity = 0; eyeOn(0); jLight.intensity = 0; blur = 0;
    if (!s.hook || !/float/.test(s.hook.toString())) { floatNear(0, 0); floatFar(0, 0); }
  }
  s.hook?.(lt);
  const line = currentLine(s, lt), speaker = line?.[1];
  // 배우
  for (const [id, A] of Object.entries(actors)) {
    const st = keyAt(s.cast?.[id], lt); A.root.visible = !!st; if (!st) continue;
    A.x = st.x; A.y = st.y; A.z = st.z;
    let want = A.face;
    if (typeof st.o.f === 'number') want = st.o.f * Math.PI / 180; else if (typeof st.o.f === 'string' && actors[st.o.f]) { const B = actors[st.o.f]; want = Math.atan2(B.x - A.x, B.z - A.z); }
    if (st.moving && st.o.f === undefined) want = Math.atan2(st.dx, st.dz);
    A.face = camInit ? angLerp(A.face, want, Math.min(1, dt * 8)) : want;
    const p = lerp(st.o.p || 0, st.ob.p || 0, st.k) * Math.PI / 180, r = lerp(st.o.r || 0, st.ob.r || 0, st.k) * Math.PI / 180;
    A.root.position.set(st.x, st.y, st.z); A.root.rotation.set(0, A.face, 0); A.pose.rotation.set(-p, 0, r);
    const stt = st.o.st;
    if (id === 'junchi') {
      const swim = stt === 'swim', slide = stt === 'slide', walk = st.moving && !swim && !slide && st.o.y === undefined && !st.o.arc;
      A.pose.position.y = slide ? -0.15 : 0;
      A.m.animate(lt * (walk ? 1.5 : 1), (walk || swim) ? 'walk' : stt === 'swing' || (speaker === id && line[3] === 'shout') ? 'swing' : 'idle', stt === 'swing' ? seg(lt % 1, 0, 0.6) : speaker === id ? (lt * 1.2) % 1 * 0.3 : 0);
      if (swim) A.m.parts.body.position.y = Math.sin(lt * 6) * 0.04;
      if (speaker === id && line[3] !== 'shout') A.m.parts.body.position.y += Math.abs(Math.sin(lt * 12)) * 0.025;
    } else if (id === 'hound') A.m.animate(lt, st.moving || stt === 'run', stt === 'sniff', stt === 'run' || (st.speed || 0) > 3);
    else A.m.animate(lt);
  }
  // 소품
  for (const [id, o] of Object.entries(PROPS)) { const keys = s.props?.[id]; if (!keys) continue; const st = keyAt(keys, lt); o.visible = !!st; if (st) { o.position.set(st.x, st.y, st.z); o.rotation.set(lt * 9, lt * 4, 0); } }
  // 카메라
  const ck = s.cam; let i = 0; while (i + 1 < ck.length && lt >= ck[i + 1][0]) i++;
  const a = ck[i], b = ck[i + 1] || a, k = b === a ? 0 : ease(clamp01((lt - a[0]) / (b[0] - a[0])));
  const P = resolve(a[1], V3()).lerp(resolve(b[1], V3()), k), L = resolve(a[2], V3()).lerp(resolve(b[2], V3()), k);
  let fov = lerp((a[3] || {}).fov || 45, (b[3] || {}).fov || 45, k);
  let closeShot = false;
  if (line && line[3] === 'close' && actors[speaker]?.root.visible) { // 말하는 배우 얼굴 가까이 (블록에 가리지 않는 쪽으로)
    const A = actors[speaker], head = V3(A.x, A.y + A.h * 0.55, A.z), s0 = ((line[0] * 7) | 0) % 2 ? 1.05 : -1.05, D = 3.0 + A.h * 0.6;
    let best = null, bd = -1;
    search: for (const el of [0.15, 0.5, 0.9, 1.4]) for (const side of [s0, -s0, s0 * 0.6, -s0 * 0.6, s0 * 2.2, -s0 * 2.2]) { const f = V3(Math.sin(A.face + side), el, Math.cos(A.face + side)).normalize(); const q = head.clone().addScaledVector(f, D); if (q.y < WATER_Y + 0.15 && !world.under && A.y > 0) q.y = WATER_Y + 0.2; const d = clearDist(head, q); if (d > bd + 0.3) { bd = d; best = q; } if (d >= D * 0.95) break search; }
    P.copy(best); L.copy(head); fov = 42; closeShot = true;
  }
  if (!closeShot && (!Array.isArray(a[1]) || !Array.isArray(b[1]))) { const d = P.distanceTo(L), c = clearDist(L, P); if (c < d - 0.1) P.copy(L).addScaledVector(P.clone().sub(L).normalize(), Math.max(0.7, c - 0.35)); } // 블록에 가리면 앞으로 당긴다
  if (!camInit) { camPos.copy(P); camLook.copy(L); camFov = fov; camInit = true; } else { const kk = Math.min(1, dt * 6); camPos.lerp(P, kk); camLook.lerp(L, kk); camFov = lerp(camFov, fov, kk); }
  camera.position.copy(camPos); if (shakeT > 0) camera.position.add(V3((Math.random() - 0.5) * shakeT * 0.5, (Math.random() - 0.5) * shakeT * 0.5, (Math.random() - 0.5) * shakeT * 0.3));
  camera.lookAt(camLook); if (camera.fov !== camFov) { camera.fov = camFov; camera.updateProjectionMatrix(); }
  world.follow(camLook.x, camLook.z);
  showLine(line, lt);
  const nr = (s.narr || []).filter(n => lt >= n[0]).pop(); $('narr').classList.toggle('hide', !nr || !subOn || lt - (nr?.[0] ?? 0) > 7); if (nr) $('narr').textContent = nr[1];
  const fade = Math.max(lt < 0.6 ? 1 - lt / 0.6 : 0, s.dur - lt < 0.5 ? 1 - (s.dur - lt) / 0.5 : 0);
  $('fade').style.opacity = fade; $('flash').style.opacity = flashT; $('flash').style.background = flashCol;
  canvas.style.filter = blur > 0.1 ? `blur(${blur.toFixed(1)}px)` : '';
  audioUnder(world.under);
}
let shownKey = '', subOn = true;
function showLine(l, lt) {
  const sub = $('sub');
  if (!l || !subOn) { sub.classList.add('hide'); shownKey = ''; return; }
  const c = CAST[l[1]], n = Math.min(l[2].length, Math.floor((lt - l[0]) * 18));
  if (l[0] + l[1] !== shownKey) { shownKey = l[0] + l[1]; $('who').textContent = c.name; $('who').style.color = c.color; $('who').classList.toggle('hide', !c.name); sub.classList.toggle('mono', !!c.mono); sub.classList.toggle('shout', l[3] === 'shout'); }
  sub.classList.remove('hide'); const txt = l[3] === 'shout' ? l[2] : l[2].slice(0, n); if ($('say').textContent !== txt) { $('say').textContent = txt; if (playing && c.voice && n % 2 === 0) blip(c.voice); }
}

// ━━━━━━━━━━ 소리: 영화 음악 + 효과음 (WebAudio 합성) ━━━━━━━━━━
let ac = null, master = null, musicBus = null, lp = null, sndOn = true;
function audio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)(); lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000;
    master = ac.createGain(); master.gain.value = 0.55; musicBus = ac.createGain(); musicBus.gain.value = 0.8;
    const comp = ac.createDynamicsCompressor(); musicBus.connect(lp); lp.connect(master); master.connect(comp); comp.connect(ac.destination);
    // 잔향(간단한 피드백 딜레이 두 개)
    for (const [d, g] of [[0.19, 0.3], [0.31, 0.25]]) { const dl = ac.createDelay(); dl.delayTime.value = d; const fb = ac.createGain(); fb.gain.value = g; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2500; musicBus.connect(dl); dl.connect(f); f.connect(fb); fb.connect(dl); f.connect(lp); }
  }
  if (ac.state === 'suspended') ac.resume(); return ac;
}
let underNow = false; function audioUnder(u) { if (!ac || u === underNow) return; underNow = u; lp.frequency.setTargetAtTime(u ? 700 : 20000, ac.currentTime, 0.15); }
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
function osc(type, f, when, dur, vol, { a = 0.01, r = null, glide = 0, dest = null, cut = 0 } = {}) {
  if (!ac || !sndOn) return; const t0 = ac.currentTime + Math.max(0, when), o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0); if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * glide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let node = o; if (cut) { const f2 = ac.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = cut; o.connect(f2); node = f2; }
  node.connect(g); g.connect(dest || master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(when, dur, vol, { a = 0.01, type = 'lowpass', f = 1200, f2 = null, q = 0.7, dest = null } = {}) {
  if (!ac || !sndOn) return; const t0 = ac.currentTime + Math.max(0, when), n = Math.ceil(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; fl.type = type; fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur); fl.Q.value = q;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(dest || master); s.start(t0);
}
let lastBlip = 0; function blip(f) { if (!ac || performance.now() - lastBlip < 55) return; lastBlip = performance.now(); osc('triangle', f * (0.92 + Math.random() * 0.16), 0, 0.06, 0.025); }
const boom = (w, f = 60, v = 0.5, d = 1.2) => { osc('sine', f * 2, w, d, v, { glide: 0.3 }); noise(w, d * 0.6, v * 0.5, { f: 300 }); };
const heart = w => { osc('sine', 60, w, 0.25, 0.5, { glide: 0.6 }); osc('sine', 55, w + 0.22, 0.25, 0.35, { glide: 0.6 }); };
const SFX = {
  plop: () => { osc('sine', 700, 0, 0.15, 0.15, { glide: 0.4 }); noise(0, 0.2, 0.08, { f: 2000 }); },
  splash: () => { noise(0, 0.9, 0.35, { f: 3000, f2: 400 }); osc('sine', 300, 0, 0.4, 0.12, { glide: 0.4 }); },
  creak: () => { for (let k = 0; k < 3; k++) osc('sawtooth', 90 + k * 20, k * 0.5, 0.6, 0.05, { glide: 1.4, cut: 600 }); },
  tick: () => { for (let k = 0; k < 16; k++) osc('square', 2400, k * 0.09, 0.02, 0.04); },
  rip: () => { noise(0, 3, 0.4, { type: 'bandpass', f: 200, f2: 3000, q: 2 }); osc('sawtooth', 40, 0, 4, 0.25, { glide: 2, cut: 400, a: 1 }); },
  relay: () => { for (let k = 0; k < 8; k++) { osc('square', 180, k * 1.1, 0.04, 0.12); noise(k * 1.1, 0.05, 0.1, { f: 3000 }); } },
  whisper: () => { for (let k = 0; k < 4; k++) noise(k * 0.25, 1.6, 0.12, { type: 'bandpass', f: 900 + k * 500, q: 6, a: 0.4 }); },
  fall: () => { osc('sawtooth', 900, 0, 9, 0.06, { glide: 0.08, cut: 1500, a: 2 }); noise(0, 9, 0.1, { type: 'bandpass', f: 400, f2: 1800, a: 3 }); },
  boom: () => { boom(0, 40, 0.8, 2.4); noise(0, 0.5, 0.4, { f: 5000, f2: 200 }); },
  roar: () => { noise(0, 2, 0.35, { type: 'bandpass', f: 180, q: 3, a: 0.2 }); osc('sawtooth', 70, 0, 2, 0.18, { glide: 0.7, cut: 500, a: 0.2 }); osc('sawtooth', 1400, 0.1, 1.2, 0.03, { glide: 0.5, cut: 3000 }); },
  crash: () => { boom(0, 50, 0.6, 1.4); noise(0, 0.8, 0.4, { f: 2500 }); },
  thud: () => boom(0, 70, 0.45, 0.6),
  slide: () => noise(0, 1.2, 0.18, { type: 'bandpass', f: 1500, f2: 500, q: 2 }),
  wood: () => { for (let k = 0; k < 6; k++) { osc('square', 200 + Math.random() * 200, k * 0.06, 0.08, 0.1, { cut: 1200 }); noise(k * 0.06, 0.1, 0.15, { f: 2500 }); } },
  woosh: () => noise(0, 0.5, 0.25, { type: 'bandpass', f: 400, f2: 2000, q: 1.5 }),
  chime: () => [76, 83, 88, 95].forEach((m, k) => osc('sine', mf(m), k * 0.25, 3, 0.08, { a: 0.02 })),
  awake: () => { osc('sawtooth', 55, 0, 3, 0.2, { glide: 4, cut: 2000, a: 1.5 }); noise(0, 3, 0.2, { f: 200, f2: 4000, a: 2 }); },
  surge: () => { noise(0, 4, 0.4, { f: 150, f2: 1200, a: 3 }); osc('sine', 45, 0, 4, 0.4, { a: 2 }); },
  pillar: () => { noise(0, 7, 0.45, { f: 400, f2: 3000, a: 1 }); boom(0.2, 45, 0.5, 3); },
  collapse: () => { for (let k = 0; k < 14; k++) noise(k * 0.18, 0.4, 0.2, { f: 2500 }); boom(0, 50, 0.4, 2); },
  gather: () => { noise(0, 11, 0.3, { type: 'bandpass', f: 250, f2: 4500, q: 1.2, a: 6 }); osc('sine', 200, 0, 11, 0.05, { glide: 6, a: 8 }); },
  charge: () => { for (let k = 0; k < 10; k++) boom(k * 0.55, 80, 0.3, 0.4); },
  heart: () => heart(0),
  shot: () => { osc('sine', 1800, 0, 0.3, 0.35, { glide: 0.22 }); boom(0, 80, 0.5, 0.8); },
  impact: () => { boom(0, 35, 1.0, 3); noise(0, 0.6, 0.6, { type: 'highpass', f: 2000 }); noise(0.05, 1.6, 0.35, { f: 800, f2: 150 }); },
  shatter: () => { for (let k = 0; k < 30; k++) osc('triangle', 2500 + Math.random() * 3000, Math.random() * 1.6, 0.12, 0.04); noise(0, 2.4, 0.15, { type: 'highpass', f: 4000 }); },
  siren: () => { for (let k = 0; k < 6; k++) osc('sine', 700, k * 1.6, 1.6, 0.02, { glide: 1.3, a: 0.6 }); },
  breath: () => { noise(0, 2.4, 0.25, { f: 120, a: 1.2 }); osc('sine', 40, 0, 3, 0.3, { a: 1.2 }); },
};
// 음악: mood마다 한 마디(8칸)씩 만들어 내는 작곡 함수
const PROG = { pop: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], sad: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], rise: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]] };
const MOTIF = [64, 67, 69, 71]; // 준치의 테마: 미–솔–라–시
const pluck = (m, w, v = 0.09, d = 1.4) => { osc('triangle', mf(m), w, d, v, { a: 0.005 }); osc('sine', mf(m + 12), w, d * 0.5, v * 0.3, { a: 0.005 }); };
const pad = (ms, w, d, v = 0.04, type = 'sawtooth', cut = 900) => ms.forEach(m => { osc(type, mf(m), w, d, v, { a: d * 0.35, cut, dest: musicBus }); osc(type, mf(m) * 1.004, w, d, v * 0.7, { a: d * 0.35, cut, dest: musicBus }); });
const taiko = (w, v = 0.5) => { osc('sine', 110, w, 0.5, v, { glide: 0.35, dest: musicBus }); noise(w, 0.15, v * 0.4, { f: 400, dest: musicBus }); };
const MOODS = {
  dawn: { bpm: 66, bar(b, w, st) { const c = PROG.pop[b % 4]; pad(c, w, st * 8.5, 0.025, 'triangle', 1200); if (b % 2) MOTIF.forEach((m, k) => pluck(m + 12, w + k * st * 2, 0.05, 2.4)); } },
  title: { bpm: 72, bar(b, w, st) { taiko(w, 0.6); pad([45, 52, 57, 60], w, st * 8.5, 0.05, 'sawtooth', 700); MOTIF.forEach((m, k) => osc('sawtooth', mf(m - 12), w + k * st * 2, st * 2.2, 0.05, { a: 0.08, cut: 1400, dest: musicBus })); } },
  daily: { bpm: 96, bar(b, w, st) { const c = PROG.pop[b % 4]; for (let k = 0; k < 8; k++) pluck(c[k % 3] + (k >= 4 ? 12 : 0), w + k * st, 0.05, 0.9); osc('triangle', mf(c[0] - 24), w, st * 4, 0.1, { dest: musicBus }); osc('triangle', mf(c[0] - 24), w + st * 4, st * 4, 0.08, { dest: musicBus }); if (b % 4 === 3) MOTIF.forEach((m, k) => pluck(m + 12, w + k * st * 2, 0.06, 1.2)); } },
  sunset: { bpm: 72, bar(b, w, st) { const c = [[53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64]][b % 4]; pad(c, w, st * 8.5, 0.03, 'triangle', 1000); if (b % 2 === 0) MOTIF.forEach((m, k) => pluck(m, w + k * st * 2, 0.07, 2.2)); else pluck(c[2] + 12, w + st * 2, 0.04, 3); } },
  eerie: { bpm: 60, bar(b, w, st) { osc('sine', mf(33), w, st * 8.5, 0.12, { a: 2, dest: musicBus }); if (b % 2 === 0) osc('sine', mf(91), w, st * 8, 0.015, { a: 2, dest: musicBus }); if (b % 3 === 1) osc('sine', mf(86 + (b % 2)), w + st * 3, 3, 0.02, { dest: musicBus }); } },
  void: { bpm: 60, bar(b, w, st) { osc('sawtooth', mf(29), w, st * 8.5, 0.06, { a: 1.5, cut: 300, dest: musicBus }); osc('sawtooth', mf(35), w, st * 8.5, 0.04, { a: 1.5, cut: 300, dest: musicBus }); noise(w + st * 4, st * 4, 0.08, { a: st * 3.8, type: 'bandpass', f: 600, q: 4, dest: musicBus }); } },
  action: { bpm: 150, bar(b, w, st) { const root = [45, 45, 41, 43][b % 4]; [0, 0, 3, 0, 5, 0, 3, -2].forEach((d, k) => osc('sawtooth', mf(root + d), w + k * st, st * 0.8, 0.045, { cut: 1600, dest: musicBus })); [0, 3, 6].forEach(k => taiko(w + k * st, 0.45)); for (let k = 1; k < 8; k += 2) noise(w + k * st, 0.05, 0.05, { type: 'highpass', f: 6000, dest: musicBus }); pad([root + 12, root + 15, root + 19], w, st * 8, 0.015, 'sawtooth', 1200); } },
  tense: { bpm: 96, bar(b, w, st) { [0, 2, 4, 6].forEach(k => osc('sawtooth', mf(33 + (b % 2)), w + k * st, st * 1.6, 0.05, { cut: 500, dest: musicBus })); heart(w); pad([57, 58], w, st * 8, 0.012, 'sawtooth', 800); } },
  awaken: { bpm: 64, bar(b, w, st) { const c = PROG.rise[Math.min(3, b >> 1) % 4]; pad(c.map(m => m - 12).concat(c), w, st * 8.5, 0.028 + Math.min(0.03, b * 0.003), 'sawtooth', 700 + b * 120); heart(w); heart(w + st * 4); if (b >= 6) MOTIF.forEach((m, k) => osc('triangle', mf(m), w + k * st * 2, st * 2.2, 0.06, { a: 0.1, dest: musicBus })); } },
  climax: { bpm: 138, bar(b, w, st) { MOODS.action.bar(b, w, st); pad([57, 60, 64, 69], w, st * 8.5, 0.025, 'sawtooth', 1400); if (b % 2 === 0) MOTIF.forEach((m, k) => osc('square', mf(m - 12), w + k * st * 2, st * 2, 0.04, { a: 0.03, cut: 1800, dest: musicBus })); } },
  sad: { bpm: 58, bar(b, w, st) { [64, 67, 69, b % 2 ? 70 : 71].forEach((m, k) => pluck(m, w + k * st * 2, 0.07, 3)); osc('triangle', mf(b % 2 ? 41 : 45), w, st * 8.5, 0.08, { a: 0.5, dest: musicBus }); } },
  mask: { bpm: 56, bar(b, w, st) { MOODS.void.bar(b, w, st); if (b % 2) MOTIF.forEach((m, k) => osc('sine', mf(m + 12), w + k * st * 2, st * 2.2, 0.03, { a: 0.2, dest: musicBus })); } },
  credits: { bpm: 84, bar(b, w, st) { const c = PROG.sad[b % 4]; pad(c, w, st * 8.5, 0.03, 'sawtooth', 1200); taiko(w, 0.35); MOTIF.forEach((m, k) => pluck(m + (b % 2 ? 12 : 0), w + k * st * 2, 0.07, 2)); } },
  cookie: { bpm: 60, bar(b, w, st) { for (let k = 0; k < 3; k++) osc('sine', mf(84 + ((b * 5 + k * 7) % 12)), w + k * st * 2.7, 0.6, 0.04); osc('sine', mf(33), w, st * 8.5, 0.08, { a: 1, dest: musicBus }); } },
};
let mood = null, bar = 0, nextBar = 0;
function music() {
  if (!ac || !playing || !sndOn) return; const M = MOODS[mood]; if (!M) return; const st = 60 / M.bpm / 2;
  if (nextBar < ac.currentTime - 0.5) nextBar = ac.currentTime + 0.05;
  while (nextBar < ac.currentTime + 0.3) { M.bar(bar, nextBar - ac.currentTime, st); bar++; nextBar += st * 8; }
}

// ━━━━━━━━━━ 조작 ━━━━━━━━━━
let t = 0, playing = false, lastNow = 0, fired = new Set();
function setPlay(on) { playing = on; $('bPlay').textContent = on ? '⏸' : '▶'; $('big').classList.add('hide'); if (on) { audio(); nextBar = ac.currentTime + 0.05; } }
function seek(v) { t = Math.max(0, Math.min(total - 0.01, v)); fired = new Set(); const si = sceneAt(t); (EP.scenes[si].fx || []).forEach((f, k) => { if (f[0] < t - starts[si]) fired.add(si + ':' + k); }); lastSi = -1; parts.length = 0; mood = null; }
$('bigPlay').onclick = e => { e.stopPropagation(); if (t >= total - 0.05) seek(0); setPlay(true); };
$('big').onclick = () => $('bigPlay').click();
$('bPlay').onclick = () => { if (t >= total - 0.05) seek(0); setPlay(!playing); };
$('bPrev').onclick = () => { const si = sceneAt(t); seek(t - starts[si] > 1.5 ? starts[si] : starts[Math.max(0, si - 1)]); };
$('bNext').onclick = () => { const si = sceneAt(t); if (si + 1 < starts.length) seek(starts[si + 1]); };
$('bSnd').onclick = () => { sndOn = !sndOn; $('bSnd').textContent = sndOn ? '🔊' : '🔇'; if (sndOn && playing) { audio(); nextBar = ac.currentTime; } };
$('bSub').onclick = () => { subOn = !subOn; $('bSub').classList.toggle('on', subOn); };
$('bFull').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : $('stage').requestFullscreen?.(); };
$('bar').onclick = e => { const r = $('bar').getBoundingClientRect(); seek((e.clientX - r.left) / r.width * total); };
addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); $('bPlay').click(); } if (e.code === 'ArrowRight') $('bNext').click(); if (e.code === 'ArrowLeft') $('bPrev').click(); if (e.code === 'KeyF') $('bFull').click(); if (e.code === 'KeyM') $('bSnd').click(); });
addEventListener('fullscreenchange', () => setTimeout(resize, 50));
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
starts.forEach((s, i) => { if (i) { const u = document.createElement('u'); u.style.left = (s / total * 100) + '%'; $('bar').appendChild(u); }
  const d = document.createElement('div'); d.className = 'sc'; d.innerHTML = `<small>${fmt(s)}</small> ${EP.scenes[i].name}`; d.onclick = () => { seek(s); setPlay(true); }; $('scenes').appendChild(d); });

function fire(s, si, lt) {
  (s.fx || []).forEach((f, k) => {
    const key = si + ':' + k; if (lt < f[0] || fired.has(key)) return; fired.add(key); const e = f[1];
    if (e === 'shake') shakeT = f[2] ?? 1; else if (e === 'flash') { flashT = 1; flashCol = '#d8f6ff'; } else if (e === 'vflash') { flashT = 0.7; flashCol = '#b070ff'; }
    else if (e === 'splash') burst('water', V3(f[2], f[3], f[4]), f[5] || 24, 4, 1.4, 1.4, 0.22, [CYAN, FOAM, DEEP]);
    else if (e === 'dust') burst('solid', V3(f[2], f[3], f[4]), 24, 3, 0.4, 1, 0.18, ['#6a6e74', '#8a8e94', '#4a4e54']);
    else if (e === 'wood') burst('solid', V3(f[2], f[3], f[4]), 30, 5, 0.5, 1.6, 0.16, ['#5e4228', '#a27a46', '#7a5a32']);
    else if (e === 'crates') world.crates.slice(8, 10).forEach(c => burst('solid', c.m.position, 14, 3, 0.8, 1.2, 0.2, ['#a27a46', '#7a5a32']));
    else if (e === 'impact') { const p = V3(-16.5, 1.1, 0); burst('solid', p, 50, 6, 0.6, 1.6, 0.2, ['#a27a46', '#5e4228', '#8a8e94']); burst('solid', p, 30, 4, 0.2, 1.2, 0.18, [VOID, '#15121c']); }
    else if (e === 'impactShot') { burst('water', TARGET, 90, 7, 0.4, 1.6, 0.22, [CYAN, FOAM, DEEP], 9.8, V3(-1, 0.15, 0), 0.9); burst('solid', V3(-5.2, 2.1, 0), 170, 4.5, 0.9, 2.6, 0.24, ['#15121c', '#221c2e', '#15121c', VOID], 2); }
    else if (e === 'vanish') burst('solid', V3(-8.5, 17, 12.5), 60, 2, 0.6, 2.4, 0.15, [VOID, '#6a6e78', '#f2f2ee'], -0.5);
    else if (e.startsWith('sfx:')) SFX[e.slice(4)]?.();
  });
}
function frame(now) {
  const dt = Math.min(0.1, (now - lastNow) / 1000 || 0); lastNow = now;
  if (playing) { t += dt; if (t >= total) { t = total - 0.001; playing = false; $('bPlay').textContent = '↻'; $('big').classList.remove('hide'); $('bigEp').textContent = '1화 끝 — 2화 「불안정한 힘」에서 계속'; $('bigPlay').textContent = '↻ 처음부터'; } }
  const si = sceneAt(t), s = EP.scenes[si], lt = t - starts[si];
  if (mood !== s.music) { mood = s.music; bar = 0; if (ac) nextBar = ac.currentTime + 0.05; }
  if (playing) fire(s, si, lt);
  shakeT = Math.max(0, shakeT - dt * 1.6); flashT = Math.max(0, flashT - dt * 2.2);
  apply(t, dt); updateParts(playing ? dt : 0); world.update(now / 1000, camera); music();
  renderer.render(scene, camera);
  $('barI').style.width = (t / total * 100) + '%'; $('time').textContent = `${fmt(t)} / ${fmt(total)}`;
  document.querySelectorAll('.sc').forEach((d, i) => d.classList.toggle('on', i === si));
  requestAnimationFrame(frame);
}
$('bigEp').textContent = `1화 「최초의 각성」 · ${fmt(total)}`;
requestAnimationFrame(frame);
window.__lb = { seek, get t() { return t; }, total, setPlay, starts, actors, world, camera };
