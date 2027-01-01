// GW 애니메이션 「건우 크루」 — 3D 블록 세상 상황극 재생기 + 1기 1화 대본
// 건우 게임즈 캐릭터(준치·건우통·에너지원·도라지 과자맨 / Doge·Snache)를 3D 블록 세상에서 연기시켜요.
// 장면마다: 시간대 · 카메라 키프레임 · 배우 키프레임 · 소품 · 대사(+클로즈업) · 효과음 · 음악 분위기
import * as THREE from 'three';
import { buildCharacter, buildEnemy } from '../resident/js/voxel.js?v=3';
import { buildWorld } from './world.js?v=2';

const $ = id => document.getElementById(id);
const canvas = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 400);
const world = buildWorld(scene);
function resize() { const r = $('stage').getBoundingClientRect(); let w = r.width, h = w * 9 / 16; if (h > r.height) { h = r.height; w = h * 16 / 9; } renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; }
addEventListener('resize', resize); resize();

// ━━━━━━━━━━ 배우 ━━━━━━━━━━
const CAST = {
  junchi: { name: '준치', color: '#8fd0ff', voice: 520, h: 1.05, pc: true },
  gtong: { name: '건우통', color: '#d8e4ee', voice: 300, h: 1.2, pc: true },
  energy: { name: '에너지원', color: '#5ab8ff', voice: 760, h: 1.0, pc: true },
  dorag: { name: '도라지 과자맨', color: '#ff9a5a', voice: 420, h: 1.5, pc: true },
  doge: { name: 'Doge', color: '#f0dca0', voice: 200, h: 1.45 },
  snache: { name: 'Snache', color: '#9be07a', voice: 260, h: 1.15 },
  narr: { name: '', color: '#ffc83d', voice: 0 },
};
const actors = {};
for (const [id, c] of Object.entries(CAST)) {
  if (id === 'narr') continue;
  const m = c.pc ? buildCharacter(id) : buildEnemy(id); const outer = new THREE.Group();
  const s = c.h / m.height; m.root.scale.setScalar(s); outer.add(m.root); outer.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(outer); outer.visible = false; actors[id] = { m, root: outer, h: c.h, face: 0, pc: c.pc, x: 0, y: 0, z: 0 };
}

// ━━━━━━━━━━ 소품 ━━━━━━━━━━
const boxG = new THREE.BoxGeometry(1, 1, 1);
const lam = (c, e) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: e || '#000', emissiveIntensity: e ? 1 : 0 });
function makeCrystal() { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: '#8ff4ff', emissive: '#3ad0ff', emissiveIntensity: 1.4, roughness: 0.2, flatShading: true })); m.scale.y = 1.5; g.add(m); g.add(new THREE.PointLight(0x7fe8ff, 6, 6, 1.6)); g.userData.spin = m; return g; }
function makeUfo() {
  const g = new THREE.Group(), add = (w, h, d, y, c, e) => { const m = new THREE.Mesh(boxG, lam(c, e)); m.scale.set(w, h, d); m.position.y = y; m.castShadow = true; g.add(m); return m; };
  add(7, 0.8, 7, 0, '#9aa4b4'); add(5, 0.5, 5, -0.6, '#6a7484'); add(3, 1.2, 3, 0.9, '#9dffb0', '#3dff6a');
  g.userData.lights = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28, m = add(0.5, 0.4, 0.5, 0, '#ffe36a', '#ffb000'); m.position.x = Math.cos(a) * 3.4; m.position.z = Math.sin(a) * 3.4; g.userData.lights.push(m); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.4, 14, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#7dff5a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = -7.4; g.add(beam); g.userData.beam = beam;
  return g;
}
function makeCrumbs() { const g = new THREE.Group(); for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(boxG, lam(k % 2 ? '#e0562a' : '#ffb06a')); m.scale.setScalar(0.12 + (k % 3) * 0.04); m.position.set((k * 0.37) % 0.8 - 0.4, (k * 0.53) % 0.6, (k * 0.29) % 0.8 - 0.4); g.add(m); } return g; }
function makeSpark() { const g = new THREE.Group(); for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(boxG, lam('#fff6a0', '#ffe36a')); m.scale.setScalar(0.1); g.add(m); } g.userData.spark = true; return g; }
const PROP_MAKERS = { crystal: makeCrystal, ufo: makeUfo, crumbs: makeCrumbs, spark: makeSpark };
const props = new Map(); // "장면:번호" → Object3D
function prop(key, kind) { if (!props.has(key)) { const o = PROP_MAKERS[kind](); scene.add(o); props.set(key, o); } return props.get(key); }
const parts = []; // 물보라 · 부스러기 입자
function splash(x, y, z, n = 26, col = '#cfeeff') { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(boxG, lam(col)); m.scale.setScalar(0.12); m.position.set(x, y, z); scene.add(m); const a = Math.random() * 6.28; parts.push({ m, vx: Math.cos(a) * (1 + Math.random() * 2), vy: 3 + Math.random() * 4, vz: Math.sin(a) * (1 + Math.random() * 2), life: 1.2 }); } }

// ━━━━━━━━━━ 1기 1화 대본 ━━━━━━━━━━
// cast: id → [시각, x, z, {y: 높이(없으면 땅), arc: 포물선, f: 바라보는 각도(도) 또는 배우 id, a: 'spin'|'hide'}]
// cam: [시각, [카메라 위치], [바라볼 곳]]   lines: [시각, 누구, 대사, 'close'면 말하는 배우 클로즈업]
const EP1 = { title: '1기 1화 · 바다에서 온 준치', scenes: [
  { name: '프롤로그', time: 'dawn', dur: 12, music: 'calm',
    cam: [[0, [-70, 14, 26], [-30, 2, 0]], [12, [-40, 9, 14], [10, 6, 0]]],
    narr: [[0.6, '건우시. 바다와 맞닿은 작은 블록 도시.'], [6, '이 도시의 모든 불빛은 에너지 탑 꼭대기의 「건우 크리스탈」에서 나온다.']],
    props: [{ k: 'crystal', key: [[0, 14.5, 0.5, { y: 14.8 }]] }] },
  { name: '타이틀', time: 'sunset', dur: 7, music: 'title', card: ['GW ANIMATION', '건우 크루', '1기 1화 · 바다에서 온 준치'],
    cam: [[0, [50, 34, 46], [14, 6, 0]], [7, [-16, 34, 50], [14, 6, 0]]],
    props: [{ k: 'crystal', key: [[0, 14.5, 0.5, { y: 14.8 }]] }] },
  { name: '항구의 아침', time: 'day', dur: 27, music: 'happy',
    cast: {
      junchi: [[0, -31, 0.5, { y: -0.6 }], [1.3, -31, 0.5, { y: -0.6, arc: 4 }], [2.5, -27, 0.5, { f: 90 }], [10, -27, 0.5, { f: 'gtong' }], [27, -27, 0.5, { f: 'gtong' }]],
      gtong: [[0, -14, 0.5, { f: -90 }], [4.5, -14, 0.5, { f: -90 }], [7, -22, 0.5, { f: -90 }], [27, -22, 0.5, { f: 'junchi' }]],
    },
    fx: [[1.2, 'splash', -31, 0.6, 0.5], [1.2, 'sfx:splash'], [2.5, 'sfx:flop']],
    cam: [[0, [-24, 3.5, 7], [-30, 1, 0]], [3, [-24, 3, 6], [-27, 1.4, 0.5]], [7, [-20, 3, 6], [-24, 1.4, 0.5]], [27, [-23, 2.6, 7], [-25, 1.4, 0.5]]],
    lines: [[2.8, 'junchi', '푸하!! 우와… 이게 바로 육지구나!!', 'close'], [7.3, 'gtong', '어이 거기 물고기! 여긴 청소 구역이야. 파닥거리면 비늘 떨어진다고!', 'close'],
      [12, 'junchi', '앗 미안! 난 준치야. 바다 밑에서 밤마다 반짝이는 빛을 보고 여기까지 헤엄쳐 왔어!', 'close'], [17.5, 'gtong', '반짝이는 빛? …아, 건우 크리스탈! 저기 광장 에너지 탑 꼭대기에 있어.', 'close'],
      [22.5, 'gtong', '나는 건우통. 이 도시 청소 담당이지. 따라와, 구경시켜 줄게!']] },
  { name: '에너지 탑', time: 'day', dur: 34, music: 'happy', litAt: [[23, false]],
    cast: {
      junchi: [[0, 8, 13, {}], [4, 12.5, 5.5, {}], [34, 12.5, 5.5, { f: 'doge' }]], gtong: [[0, 7, 15, {}], [4.4, 10.4, 5, {}], [34, 10.4, 5, { f: 'doge' }]],
      energy: [[0, 14.5, 0.5, { y: 14 }], [3, 14.5, 0.5, { y: 14 }], [6, 13, 4, { y: 2.6 }], [34, 13, 4, { y: 2.6, f: 'junchi' }]],
      doge: [[0, 44, 3, {}], [13, 44, 3, {}], [16, 21, 3, {}], [20.6, 21, 3, { f: -90 }], [21, 21, 3, { arc: 14 }], [22.2, 14.5, 0.5, { y: 13 }], [23.6, 14.5, 0.5, { y: 13, arc: 6 }], [25, 20, 4, { f: -90 }], [34, 20, 4, { f: -90 }]],
      snache: [[0, 46, 0, {}], [13.5, 46, 0, {}], [16.3, 22, 0, {}], [34, 22, 0, { f: -90 }]],
    },
    props: [{ k: 'crystal', key: [[0, 14.5, 0.5, { y: 14.8 }], [22.3, 14.5, 0.5, { y: 14.8, on: 'doge' }]] }],
    fx: [[13, 'sfx:alarm'], [22.3, 'sfx:zap'], [22.3, 'flash'], [23, 'shake']],
    cam: [[0, [5, 4, 20], [9, 2, 10]], [4, [13, 3.2, 12], [12.5, 3.5, 3]], [5, [13, 2.8, 11.5], [13, 5, 2]], [12, [14, 3, 11.5], [12, 1.8, 5]], [15, [12, 3, 10], [22, 1.5, 2]], [20.5, [8, 6, 12], [16, 9, 1]], [22.5, [6, 16, 10], [14.5, 13, 0.5]], [25, [9, 4, 12], [17, 2, 3]], [34, [9, 3.4, 11], [16, 2, 4]]],
    lines: [[5.2, 'energy', '어서 와! 나는 에너지원. 크리스탈을 지키는 빛의 정령이야~', 'close'], [9.5, 'junchi', '우와아… 바다에서 본 빛이 바로 이거였구나!', 'close'],
      [13, 'gtong', '…잠깐. 저 멀리서 뛰어오는 건 뭐지?'], [16.5, 'doge', '컹컹! 건우대전쟁에서 진 뒤로 이 날만 기다렸다!', 'close'], [19, 'snache', '쉬이익… 그 크리스탈만 있으면 우리 모선이 날 수 있지!', 'close'],
      [25.5, 'doge', '크리스탈은 우리가 접수한다! 잘 있어라, 꼬맹이들! 컹컹컹!', 'close'], [29.5, 'energy', '아… 크리스탈이 없으면… 도시의 불이… 전부 꺼져…', 'close']] },
  { name: '추격', time: 'day', dur: 19, music: 'action', lit: false,
    cast: {
      doge: [[0, 10, 17, {}], [19, 40, 17, {}]], snache: [[0, 12, 16, {}], [19, 42, 16, {}]],
      junchi: [[0, 1, 17, {}], [19, 31, 17, {}]], gtong: [[0, -1, 18, {}], [19, 29, 18, {}]], energy: [[0, -3, 16.5, { y: 2.6 }], [19, 27, 16.5, { y: 2.6 }]],
    },
    props: [{ k: 'crystal', key: [[0, 0, 0, { on: 'doge' }]] }],
    cam: [[0, [4, 3, 11], [6, 1.5, 17]], [9, [18, 3, 11], [20, 1.5, 17]], [19, [33, 3, 11], [35, 1.5, 17]]],
    lines: [[0.6, 'junchi', '거기 서!! 크리스탈 돌려줘!!'], [4.2, 'doge', '느림보 물고기랑 쓰레기통이 우릴 잡겠다고? 컹컹컹!', 'close'], [9, 'gtong', '쓰레기통 아니고 건우통이거든?! 나 굴러가면 빠르다고!', 'close'], [13.5, 'snache', '쉬익! 대장, 저 앞은 빵집 골목이에요!', 'close']] },
  { name: '도라지 베이커리', time: 'day', dur: 29, music: 'action', lit: false,
    cast: {
      dorag: [[0, 16.5, 23, {}], [2, 16.5, 19, { f: 180 }], [29, 16.5, 19, { f: 90 }]],
      doge: [[0, 21, 17, { f: -90 }], [20.5, 21, 17, { f: -90 }], [23, 30, 17, {}], [29, 50, 17, {}]],
      snache: [[0, 23, 16, { f: -90 }], [16.6, 23, 16, { f: -90, a: 'spin' }], [19.5, 23, 16, { f: -90 }], [22, 32, 16, {}], [29, 52, 16, {}]],
      junchi: [[0, 4, 17, {}], [5, 12, 17, { f: 90 }], [29, 12, 17, { f: 90 }]], gtong: [[0, 2, 18, {}], [5.4, 10.5, 18, { f: 90 }], [29, 10.5, 18, { f: 90 }]], energy: [[0, 0, 16.5, { y: 2.6 }], [6, 9, 16, { y: 2.6 }], [29, 9, 16, { y: 2.6 }]],
    },
    props: [{ k: 'crystal', key: [[0, 0, 0, { on: 'doge' }]] }, { k: 'crumbs', key: [[15.4, 16.5, 19, { y: 1.8, arc: 2 }], [16.5, 23, 16, { y: 1.1 }], [20, 23, 16, { y: 1.1, a: 'hide' }]] }],
    fx: [[16.5, 'splash', 23, 1.2, 16, '#ffb06a'], [16.5, 'sfx:pop'], [17, 'sfx:slip']],
    cam: [[0, [16.5, 3, 12.5], [16.5, 2.2, 21]], [5, [13, 3, 11], [18, 1.6, 18]], [14, [12, 3, 12], [20, 1.5, 17]], [20, [20, 4, 11], [26, 1.5, 17]], [29, [14, 3, 12], [16, 1.8, 18]]],
    lines: [[1, 'dorag', '누구야!! 남의 가게 앞에서 쿵쾅쿵쾅!!', 'close'], [5.6, 'gtong', '도라지 과자맨! 쟤네가 에너지 탑 크리스탈을 훔쳐 갔어!'], [9.8, 'dorag', '뭐?! 크리스탈 없으면 내 오븐도 안 돌아간다고! 빵을 못 굽잖아!', 'close'],
      [13.6, 'dorag', '받아라!! 바삭바삭~ 과자 부스러기 폭탄!!', 'close'], [17.4, 'snache', '으아아악?! 바닥이 미끄러워! 비늘에 부스러기가 다 붙었잖아!', 'close'], [21, 'doge', '바보야, 빨리 와! 항구로 튄다!'], [25, 'dorag', '나도 간다! 건우시 빵은 내가 지킨다!', 'close']] },
  { name: '해 질 녘 항구', time: 'sunset', dur: 42, music: 'boss', lit: false,
    cast: {
      doge: [[0, -31, 0.5, { f: 90 }], [20.2, -31, 0.5, { f: 90 }], [20.6, -30, 0.5, { f: 90, a: 'spin' }], [23, -31, 0.5, { f: 90 }], [33.4, -31, 0.5, { f: 90 }], [35.5, -33, 0.5, { y: 9 }], [36, -33, 0.5, { a: 'hide' }]],
      snache: [[0, -32, -0.6, { f: 90 }], [33.4, -32, -0.6, { f: 90 }], [35.5, -33, 0.5, { y: 9 }], [36, -33, 0.5, { a: 'hide' }]],
      junchi: [[0, -12, 0.5, {}], [3, -22, 0.5, { f: -90 }], [21.2, -22, 0.5, { f: -90 }], [21.5, -22, 0.5, { f: -90, arc: 4 }], [23, -27, 0.5, { f: -90 }], [42, -27, 0.5, { f: -90 }]],
      gtong: [[0, -11, -0.5, {}], [3.3, -23, -0.5, { f: -90 }], [18.8, -23, -0.5, { f: -90 }], [20.2, -29.6, 0, { a: 'spin' }], [21.2, -26, -0.5, { f: -90 }], [42, -26, -0.5, { f: -90 }]],
      dorag: [[0, -10, 1.2, {}], [3.6, -21, 1.3, { f: -90 }], [42, -21, 1.3, { f: -90 }]],
      energy: [[0, -9, 0, { y: 2.8 }], [4, -20, -0.5, { y: 2.8 }], [42, -20, -0.5, { y: 2.8, f: -90 }]],
    },
    props: [
      { k: 'ufo', key: [[0, -33, 0.5, { y: 60 }], [8, -33, 0.5, { y: 60 }], [11, -33, 0.5, { y: 10.5 }], [33, -33, 0.5, { y: 10.5, beam: 1 }], [36, -33, 0.5, { y: 10.5, beam: 1 }], [37, -33, 0.5, { y: 10.5 }], [42, -120, -30, { y: 40 }]] },
      { k: 'crystal', key: [[0, 0, 0, { on: 'doge' }], [20.6, -30, 0.5, { y: 2.2, arc: 3 }], [22.6, -27, 0.5, { y: 2.2 }], [23, 0, 0, { on: 'junchi' }]] },
      { k: 'crumbs', key: [[16.8, -21, 1.3, { y: 1.8, arc: 2 }], [17.9, -31, 0.5, { y: 2 }], [19, -31, 0.5, { y: 2, a: 'hide' }]] },
      { k: 'spark', key: [[23, 0, 0, { on: 'junchi' }], [25, 0, 0, { a: 'hide' }]] },
    ],
    fx: [[8, 'sfx:ufo'], [17.9, 'sfx:pop'], [18.5, 'sfx:sneeze'], [20.2, 'sfx:bonk'], [20.2, 'shake'], [23, 'sfx:catch'], [23, 'flash'], [33, 'sfx:ufo'], [37, 'sfx:zoom']],
    cam: [[0, [-18, 3.4, 7], [-28, 1.5, 0]], [8, [-20, 2.5, 7], [-31, 7, 0]], [12, [-19, 3, 6], [-27, 2, 0]], [19.6, [-27, 2.4, 5], [-30, 1.4, 0]], [23.5, [-24, 2.6, 5], [-27, 1.6, 0.5]], [32, [-24, 4, 9], [-32, 5, 0]], [37, [-22, 5, 12], [-40, 14, -6]], [42, [-22, 4, 10], [-26, 2, 0]]],
    lines: [[1, 'doge', '컹! 막다른 부두라고? 천만에!', 'close'], [5, 'snache', '쉬익… 대장, 들려요?! 우리 UFO 소리!', 'close'], [9.6, 'junchi', '안 돼, 저걸 타면 크리스탈을 영영 못 찾아!', 'close'],
      [13, 'junchi', '다들, 내 신호에 맞춰! 도라지 먼저!!', 'close'], [15.5, 'dorag', '간다! 부스러기 폭탄 두 번째!!'], [18.5, 'doge', '에… 에… 에취!!! 코에 과자가 들어갔잖아!', 'close'], [20.3, 'gtong', '지금이다!! 건우통 데굴데굴 박치기!!'],
      [23.3, 'junchi', '잡았다!!! 크리스탈 되찾았어!!', 'close'], [26.6, 'doge', '으르르르… 이번 한 번만 봐준다!', 'close'], [30, 'snache', '쉬이익! 다음엔 「멍냥호」를 끌고 오겠다! 두고 보자!!', 'close'], [38, 'energy', '휴우… 다들… 정말 고마워…', 'close']] },
  { name: '빛이 돌아오다', time: 'night', dur: 32, music: 'warm', lit: false, litAt: [[3, true]],
    cast: {
      junchi: [[0, 11, 6, { f: 180 }], [32, 11, 6, { f: 180 }]], gtong: [[0, 9, 7, { f: 160 }], [32, 9, 7, { f: 160 }]], dorag: [[0, 17, 6.5, { f: 200 }], [32, 17, 6.5, { f: 200 }]],
      energy: [[0, 13, 4, { y: 2.6 }], [2.5, 14.5, 0.5, { y: 13.6 }], [5, 14, 4.5, { y: 2.8, f: 0 }], [32, 14, 4.5, { y: 2.8, f: 0 }]],
    },
    props: [{ k: 'crystal', key: [[0, 13, 4, { y: 3.6 }], [2.5, 14.5, 0.5, { y: 14.8 }]] }, { k: 'spark', key: [[2.6, 14.5, 0.5, { y: 14.8 }], [4.5, 14.5, 0.5, { y: 14.8, a: 'hide' }]] }],
    fx: [[2.6, 'flash'], [2.6, 'sfx:power']],
    cam: [[0, [12, 5, 17], [14, 6, 2]], [3, [12, 4, 18], [14, 9, 0]], [6, [14, 2.4, 11], [14, 1.8, 5]], [32, [14, 2.6, 12], [14, 1.8, 5]]],
    lines: [[4, 'energy', '크리스탈이 돌아왔어! 건우시에 다시 불이 켜진다~!', 'close'], [8, 'dorag', '좋았어! 내일 아침 빵은 전부 공짜다!!', 'close'], [11.5, 'gtong', '오늘 우리… 꽤 괜찮은 팀이었던 것 같은데?', 'close'],
      [15, 'energy', '팀이라면… 이름이 있어야겠지?', 'close'], [18.5, 'dorag', '건우시를 지키는 크루… 「건우 크루」 어때?', 'close'], [22.5, 'junchi', '좋아!! 오늘부터 우리는 건우 크루다!!', 'close'], [27, 'narr', '그렇게, 바다에서 온 작은 준치의 첫 모험이 끝났다.']] },
  { name: '다음 화 예고', time: 'night', dur: 13, music: 'tense', card: ['다음 화 예고', '2화 · 멍냥호의 그림자', ''],
    props: [{ k: 'ufo', key: [[0, -60, -30, { y: 46, s: 6 }], [13, 60, -10, { y: 44, s: 6 }]] }],
    cam: [[0, [14, 3, 30], [0, 30, -20]], [13, [16, 3, 30], [20, 32, -14]]],
    lines: [[3.5, 'doge', '크리스탈 하나로는 부족하다… 도시 전체를 가져가 주마!'], [8, 'snache', '모선 「멍냥호」, 출격 준비 완료! 쉬이이익!']] },
  { name: '엔딩 크레딧', time: 'sunset', dur: 10, music: 'title', credits: true,
    cam: [[0, [-40, 24, 40], [14, 4, 0]], [10, [50, 24, 40], [14, 4, 0]]] },
] };

// ━━━━━━━━━━ 재생 계산 ━━━━━━━━━━
const EPISODES = [EP1, { title: '1기 2화 · 멍냥호의 그림자', soon: true }, { title: '1기 3화 · 동물원의 하마', soon: true }, { title: '1기 4화 · 마트 대작전', soon: true }];
const ep = EP1; const starts = []; let total = 0; for (const s of ep.scenes) { starts.push(total); total += s.dur; }
const sceneAt = t => { let i = 0; while (i + 1 < starts.length && t >= starts[i + 1]) i++; return i; };
const ease = k => k * k * (3 - 2 * k);
function keyAt(keys, t) {
  if (!keys || !keys.length || t < keys[0][0]) return null;
  let i = 0; while (i + 1 < keys.length && t >= keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], o = a[3] || {};
  if (o.a === 'hide') return null;
  const gy = (x, z, oo) => oo.y ?? world.groundAt(x, z);
  if (!b) return { x: a[1], z: a[2], y: gy(a[1], a[2], o), o, moving: false, s: o.s ?? 1 };
  const k = (t - a[0]) / Math.max(0.001, b[0] - a[0]), ob = b[3] || {};
  const x = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k;
  let y = gy(a[1], a[2], o) + (gy(b[1], b[2], ob) - gy(a[1], a[2], o)) * k; if (o.arc) y += Math.sin(k * Math.PI) * o.arc;
  return { x, y, z, o, moving: Math.hypot(b[1] - a[1], b[2] - a[2]) > 0.2, dx: b[1] - a[1], dz: b[2] - a[2], k, s: (o.s ?? 1) + ((ob.s ?? 1) - (o.s ?? 1)) * k };
}
function clear(a, b) { // a에서 b 쪽으로 블록에 막히지 않고 갈 수 있는 거리
  const d = a.distanceTo(b), dir = b.clone().sub(a).normalize();
  for (let s = 0.5; s < d; s += 0.2) { const p = a.clone().addScaledVector(dir, s); if (world.solid(p.x, p.y, p.z)) return s; }
  return d;
}
function currentLine(s, lt) { const L = (s.lines || []).filter(l => lt >= l[0]); const l = L[L.length - 1]; if (!l) return null; const next = (s.lines || []).find(l2 => l2[0] > l[0]); return lt - l[0] < Math.min(6.5, (next ? next[0] : s.dur) - l[0]) ? l : null; }

let lastSi = -1, shakeT = 0, flashT = 0, tk = ''; const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(); let camInit = false;
function apply(t, dt) {
  const si = sceneAt(t), s = ep.scenes[si], lt = t - starts[si];
  if (si !== lastSi) {
    lastSi = si; camInit = false;
    for (const [k, o] of props) if (!k.startsWith(si + ':')) o.visible = false;
    $('card').classList.toggle('hide', !s.card); if (s.card) { $('cardA').textContent = s.card[0]; $('cardB').textContent = s.card[1]; $('cardC').textContent = s.card[2]; $('card').style.animation = 'none'; void $('card').offsetWidth; $('card').style.animation = ''; }
    $('credits').classList.toggle('hide', !s.credits);
  }
  let lit = s.lit ?? true; for (const [lt2, v] of s.litAt || []) if (lt >= lt2) lit = v;
  if (tk !== s.time + lit) { tk = s.time + lit; world.setTime(s.time, lit); }
  const line = currentLine(s, lt), speaker = line?.[1];
  // 배우
  for (const [id, A] of Object.entries(actors)) {
    const st = keyAt(s.cast?.[id], lt); A.root.visible = !!st; if (!st) continue;
    A.x = st.x; A.y = st.y; A.z = st.z;
    let want = A.face;
    if (st.moving) want = Math.atan2(st.dx, st.dz);
    else if (typeof st.o.f === 'number') want = st.o.f * Math.PI / 180;
    else if (typeof st.o.f === 'string' && actors[st.o.f]) { const B = actors[st.o.f]; want = Math.atan2(B.x - A.x, B.z - A.z); }
    let d = want - A.face; d = Math.atan2(Math.sin(d), Math.cos(d)); A.face += d * Math.min(1, dt * 10);
    const talk = speaker === id ? Math.abs(Math.sin(lt * 13)) * 0.06 : 0;
    A.root.position.set(st.x, st.y + talk, st.z); A.root.rotation.set(0, st.o.a === 'spin' ? lt * 14 : A.face, 0);
    const walk = st.moving && st.o.y === undefined && !st.o.arc;
    if (A.pc) A.m.animate(lt * (walk ? 1.6 : 1), walk ? 'walk' : speaker === id && (lt * 2 | 0) % 3 === 0 ? 'swing' : 'idle', speaker === id ? (lt * 1.5) % 1 : 0);
    else A.m.animate(lt * (walk ? 1.5 : 1), walk, speaker === id && Math.sin(lt * 6) > 0.3);
  }
  // 소품
  (s.props || []).forEach((p, i) => {
    const o = prop(si + ':' + i, p.k), st = keyAt(p.key, lt); o.visible = !!st; if (!st) return;
    if (st.o.on && actors[st.o.on]) { const A = actors[st.o.on]; o.position.set(A.x, A.y + A.h + 0.6, A.z); } else o.position.set(st.x, st.y, st.z);
    o.scale.setScalar(st.s || 1);
    if (o.userData.spin) o.userData.spin.rotation.y = lt * 2;
    if (o.userData.beam) { o.userData.beam.material.opacity += ((st.o.beam ? 0.35 : 0) - o.userData.beam.material.opacity) * Math.min(1, dt * 4); o.userData.lights.forEach((m, k) => m.material.emissiveIntensity = (Math.floor(lt * 6) + k) % 2 ? 1.5 : 0.1); o.rotation.y = lt * 0.6; }
    if (o.userData.spark) o.children.forEach((m, k) => { const a = k / 14 * 6.28 + lt * 3, r = 0.7 + Math.sin(lt * 8 + k) * 0.3; m.position.set(Math.cos(a) * r, Math.sin(lt * 5 + k) * 0.4, Math.sin(a) * r); });
    if (p.k === 'crumbs') o.rotation.y = lt * 8;
  });
  // 카메라: 장면 키프레임 + 대사 클로즈업
  const ck = s.cam || [[0, [0, 20, 30], [0, 0, 0]]]; let i = 0; while (i + 1 < ck.length && lt >= ck[i + 1][0]) i++;
  const a = ck[i], b = ck[i + 1] || a, k = b === a ? 0 : ease(Math.min(1, (lt - a[0]) / (b[0] - a[0])));
  const P = new THREE.Vector3(...a[1]).lerp(new THREE.Vector3(...b[1]), k), L = new THREE.Vector3(...a[2]).lerp(new THREE.Vector3(...b[2]), k);
  if (line && line[3] === 'close' && actors[speaker]?.root.visible) { // 말하는 배우 얼굴 앞으로 (블록에 가리지 않는 쪽으로)
    const A = actors[speaker], head = new THREE.Vector3(A.x, A.y + A.h * 0.7, A.z), s0 = ((line[0] * 7) | 0) % 2 ? 0.5 : -0.5, D = 2.4 + A.h * 0.6;
    let best = null, bd = -1;
    for (const side of [s0, -s0, s0 * 2.2, -s0 * 2.2, 0, Math.PI]) { const f = new THREE.Vector3(Math.sin(A.face + side), 0.15, Math.cos(A.face + side)).normalize(); const q = head.clone().addScaledVector(f, D); const d = clear(head, q); if (d > bd + 0.3) { bd = d; best = q; } if (d >= D * 0.95) break; }
    P.copy(best); L.copy(head);
  }
  { const d = clear(L, P), full = P.distanceTo(L); if (d < full) P.copy(L).addScaledVector(P.clone().sub(L).normalize(), Math.max(0.8, d - 0.3)); }
  if (!camInit) { camPos.copy(P); camLook.copy(L); camInit = true; } else { const kk = Math.min(1, dt * 5); camPos.lerp(P, kk); camLook.lerp(L, kk); }
  camera.position.copy(camPos); if (shakeT > 0) camera.position.add(new THREE.Vector3((Math.random() - 0.5) * shakeT * 0.4, (Math.random() - 0.5) * shakeT * 0.4, 0)); camera.lookAt(camLook);
  world.follow(camLook.x, camLook.z);
  showLine(line, lt);
  const nr = (s.narr || []).filter(n => lt >= n[0]).pop(); $('narr').classList.toggle('hide', !nr || !subOn); if (nr) $('narr').textContent = nr[1];
  const fade = Math.max(lt < 0.5 ? 1 - lt / 0.5 : 0, s.dur - lt < 0.35 ? 1 - (s.dur - lt) / 0.35 : 0);
  $('fade').style.opacity = fade; $('flash').style.opacity = flashT;
}
let shownKey = '', subOn = true;
function showLine(l, lt) {
  const sub = $('sub');
  if (!l || !subOn) { sub.classList.add('hide'); shownKey = ''; return; }
  const c = CAST[l[1]], n = Math.min(l[2].length, Math.floor((lt - l[0]) * 20));
  if (l[0] + l[1] !== shownKey) { shownKey = l[0] + l[1]; $('who').textContent = c.name; $('who').style.color = c.color; $('who').classList.toggle('hide', !c.name); }
  sub.classList.remove('hide'); const txt = l[2].slice(0, n); if ($('say').textContent !== txt) { $('say').textContent = txt; if (playing && c.voice && n % 2 === 0) blip(c.voice); }
}

// ━━━━━━━━━━ 소리 (WebAudio 칩튠) ━━━━━━━━━━
let ac = null, master = null, sndOn = true;
function audio() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); return ac; }
function tone(f, d, type = 'square', v = 0.08, when = 0, slide = 0) {
  if (!ac || !sndOn) return; const t0 = ac.currentTime + when, o = ac.createOscillator(), gn = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + d);
  gn.gain.setValueAtTime(v, t0); gn.gain.exponentialRampToValueAtTime(0.0005, t0 + d); o.connect(gn); gn.connect(master); o.start(t0); o.stop(t0 + d + 0.02);
}
function noise(d, v = 0.15, when = 0) { if (!ac || !sndOn) return; const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length); const s = ac.createBufferSource(), gn = ac.createGain(); s.buffer = b; gn.gain.value = v; s.connect(gn); gn.connect(master); s.start(ac.currentTime + when); }
let lastBlip = 0; function blip(f) { if (!ac || performance.now() - lastBlip < 45) return; lastBlip = performance.now(); tone(f * (0.9 + Math.random() * 0.2), 0.05, 'square', 0.035); }
const SFX = {
  splash: () => { noise(0.5, 0.2); tone(300, 0.3, 'sine', 0.08, 0, 0.4); }, flop: () => { tone(180, 0.08, 'square', 0.1); tone(140, 0.08, 'square', 0.1, 0.1); },
  alarm: () => { for (let k = 0; k < 4; k++) { tone(660, 0.15, 'square', 0.06, k * 0.3); tone(440, 0.15, 'square', 0.06, k * 0.3 + 0.15); } },
  zap: () => { tone(1200, 0.5, 'sawtooth', 0.1, 0, 0.1); noise(0.3, 0.12); }, pop: () => { for (let k = 0; k < 5; k++) tone(500 + k * 120, 0.06, 'square', 0.06, k * 0.05); },
  slip: () => tone(900, 0.6, 'triangle', 0.1, 0, 0.2), bonk: () => { tone(120, 0.25, 'square', 0.18, 0, 0.5); noise(0.15, 0.2); }, sneeze: () => { noise(0.25, 0.25); tone(500, 0.2, 'square', 0.08, 0, 0.5); },
  catch: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.18, 'square', 0.08, k * 0.08)), ufo: () => { for (let k = 0; k < 8; k++) tone(300 + (k % 2) * 200, 0.2, 'sine', 0.05, k * 0.18); },
  zoom: () => tone(200, 1.2, 'sawtooth', 0.08, 0, 6), power: () => { tone(110, 1.2, 'sawtooth', 0.08, 0, 8); [523, 784, 1047].forEach((f, k) => tone(f, 0.4, 'triangle', 0.08, 0.6 + k * 0.12)); },
};
const N = n => 261.63 * Math.pow(2, n / 12);
const MUSIC = {
  calm: { bpm: 84, mel: [7, null, 4, null, 0, null, 4, null, 9, null, 7, null, 4, null, 2, null], bass: [-12, -12, -17, -17, -15, -15, -17, -17], w: 'triangle' },
  title: { bpm: 112, mel: [0, 4, 7, 12, 11, 7, 9, null, 7, 4, 5, 7, 4, null, 2, null], bass: [-12, -12, -19, -19, -15, -15, -17, -17], w: 'square' },
  happy: { bpm: 124, mel: [12, null, 7, 9, 12, null, 14, 12, 9, null, 7, 4, 7, null, null, null], bass: [-12, -5, -12, -5, -7, 0, -10, -3], w: 'square' },
  action: { bpm: 160, mel: [0, 3, 7, 3, 10, 7, 3, 7, 0, 3, 8, 3, 7, 5, 3, 2], bass: [-12, -12, -12, -12, -16, -16, -14, -14], w: 'square' },
  boss: { bpm: 150, mel: [0, null, 0, 1, null, 0, 6, null, 0, null, 0, 1, null, 7, 6, null], bass: [-24, -24, -24, -23, -24, -24, -18, -19], w: 'sawtooth' },
  warm: { bpm: 96, mel: [4, 7, 12, null, 11, 7, 9, null, 5, 9, 12, null, 11, null, 7, null], bass: [-12, -12, -8, -8, -7, -7, -5, -5], w: 'triangle' },
  tense: { bpm: 100, mel: [0, null, null, 1, null, null, 0, null, -1, null, null, 0, null, null, 3, null], bass: [-24, -24, -24, -24, -23, -23, -25, -25], w: 'sawtooth' },
};
let mood = null, step = 0, nextAt = 0;
function music() {
  if (!ac || !playing || !sndOn) return; const m = MUSIC[mood]; if (!m) return; const dt = 60 / m.bpm / 2;
  if (nextAt < ac.currentTime - 0.5) nextAt = ac.currentTime;
  while (nextAt < ac.currentTime + 0.12) {
    const when = Math.max(0, nextAt - ac.currentTime), n = m.mel[step % m.mel.length];
    if (n !== null && n !== undefined) tone(N(n), dt * 0.9, m.w, m.w === 'sawtooth' ? 0.025 : 0.04, when);
    if (step % 2 === 0) tone(N(m.bass[(step / 2) % m.bass.length]), dt * 1.8, 'triangle', 0.07, when);
    if ((mood === 'action' || mood === 'boss') && step % 4 === 0) tone(70, 0.08, 'sine', 0.12, when, 0.5);
    step++; nextAt += dt;
  }
}

// ━━━━━━━━━━ 조작 ━━━━━━━━━━
let t = 0, playing = false, lastNow = 0, fired = new Set();
function setPlay(on) { playing = on; $('bPlay').textContent = on ? '⏸' : '▶'; $('big').classList.add('hide'); if (on) { audio(); nextAt = ac.currentTime + 0.05; } }
function seek(v) { t = Math.max(0, Math.min(total - 0.01, v)); fired = new Set(); const si = sceneAt(t); (ep.scenes[si].fx || []).forEach((f, k) => { if (f[0] < t - starts[si]) fired.add(si + ':' + k); }); lastSi = -1; }
$('bigPlay').onclick = e => { e.stopPropagation(); if (t >= total - 0.05) seek(0); setPlay(true); };
$('big').onclick = () => $('bigPlay').click();
$('bPlay').onclick = () => { if (t >= total - 0.05) seek(0); setPlay(!playing); };
$('bPrev').onclick = () => { const si = sceneAt(t); seek(t - starts[si] > 1.5 ? starts[si] : starts[Math.max(0, si - 1)]); };
$('bNext').onclick = () => { const si = sceneAt(t); if (si + 1 < starts.length) seek(starts[si + 1]); };
$('bSnd').onclick = () => { sndOn = !sndOn; $('bSnd').classList.toggle('on', sndOn); $('bSnd').textContent = sndOn ? '🔊' : '🔇'; if (sndOn && playing) { audio(); nextAt = ac.currentTime; } };
$('bSub').onclick = () => { subOn = !subOn; $('bSub').classList.toggle('on', subOn); };
$('bFull').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : $('stage').requestFullscreen?.(); };
$('bar').onclick = e => { const r = $('bar').getBoundingClientRect(); seek((e.clientX - r.left) / r.width * total); };
addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); $('bPlay').click(); } if (e.code === 'ArrowRight') $('bNext').click(); if (e.code === 'ArrowLeft') $('bPrev').click(); if (e.code === 'KeyF') $('bFull').click(); if (e.code === 'KeyM') $('bSnd').click(); });
addEventListener('fullscreenchange', () => setTimeout(resize, 50));
starts.slice(1).forEach(s => { const u = document.createElement('u'); u.style.left = (s / total * 100) + '%'; $('bar').appendChild(u); });
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
EPISODES.forEach(e => { const d = document.createElement('div'); d.className = 'epi' + (e === ep ? ' on' : '') + (e.soon ? ' lock' : ''); d.innerHTML = `<span class="th">${e.soon ? '🔒' : '▶'}</span><div><b>${e.title}</b><small>${e.soon ? '곧 공개' : fmt(total) + ' · 지금 볼 수 있어요'}</small></div>`; if (!e.soon) d.onclick = () => { seek(0); setPlay(true); }; $('eps').appendChild(d); });

function frame(now) {
  const dt = Math.min(0.1, (now - lastNow) / 1000 || 0); lastNow = now;
  if (playing) { t += dt; if (t >= total) { t = total - 0.001; playing = false; $('bPlay').textContent = '↻'; $('big').classList.remove('hide'); $('bigEp').textContent = '1화 끝! 다시 볼까요?'; $('bigPlay').textContent = '↻ 처음부터'; } }
  const si = sceneAt(t), s = ep.scenes[si], lt = t - starts[si];
  if (mood !== s.music) { mood = s.music; step = 0; }
  if (playing) (s.fx || []).forEach((f, k) => { const key = si + ':' + k; if (lt >= f[0] && !fired.has(key)) { fired.add(key); const e = f[1]; if (e === 'shake') shakeT = 1; else if (e === 'flash') flashT = 0.9; else if (e === 'splash') splash(f[2], f[3], f[4], 26, f[5]); else if (e.startsWith('sfx:')) SFX[e.slice(4)]?.(); } });
  shakeT = Math.max(0, shakeT - dt * 2); flashT = Math.max(0, flashT - dt * 1.8);
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.vy -= 12 * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.life -= dt; if (p.life <= 0) { p.m.removeFromParent(); parts.splice(i, 1); } }
  apply(t, dt); world.update(now / 1000); music();
  renderer.render(scene, camera);
  $('barI').style.width = (t / total * 100) + '%'; $('time').textContent = `${fmt(t)} / ${fmt(total)}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__movie = { seek, get t() { return t; }, total, setPlay, starts, actors };
