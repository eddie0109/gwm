// LIMIT BREAK 1화 — 블록 세상: 건우시 항구 마을 · 부두 · 등대 · 시장 골목 · 해저 · 하늘의 균열 · 정수장
// 좌표: 1칸 = 1m, x+ = 바다(동쪽), 땅 윗면 y = 1, 바다 수면 y = 0.6
import * as THREE from 'three';

function tex(draw, size = 16) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  draw(g, r); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const noisy = (base, cols, n = 90) => (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 16, 16); for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect((r() * 16) | 0, (r() * 16) | 0, 1 + (r() < 0.2), 1); } };
const bricks = (base, line) => (g) => { g.fillStyle = base; g.fillRect(0, 0, 16, 16); g.fillStyle = line; for (let y = 0; y < 16; y += 4) { g.fillRect(0, y, 16, 1); for (let x = (y / 4) % 2 ? 4 : 0; x < 16; x += 8) g.fillRect(x, y, 1, 4); } };
const T = {
  grassTop: tex(noisy('#5fa844', ['#549a3a', '#6cb84e', '#4e9036', '#77c258'])),
  grassSide: tex((g, r) => { noisy('#7e5a3c', ['#6e4e32', '#8e6a48', '#62442a'])(g, r); g.fillStyle = '#5fa844'; g.fillRect(0, 0, 16, 3); for (let x = 0; x < 16; x++) if (r() < 0.55) g.fillRect(x, 3, 1, 1 + (r() < 0.4)); }),
  dirt: tex(noisy('#7e5a3c', ['#6e4e32', '#8e6a48', '#62442a'])),
  sand: tex(noisy('#e2d29a', ['#d6c58a', '#ecdcaa', '#ccb878'])),
  seasand: tex(noisy('#b8a878', ['#a89868', '#c4b484', '#9c8c60'])),
  stone: tex(noisy('#8a8e94', ['#7a7e84', '#9a9ea4', '#6e7278'], 120)),
  cobble: tex((g, r) => { g.fillStyle = '#7a7e84'; g.fillRect(0, 0, 16, 16); for (let i = 0; i < 14; i++) { g.fillStyle = ['#8e9298', '#6a6e74', '#9aa0a6'][(r() * 3) | 0]; g.fillRect((r() * 14) | 0, (r() * 14) | 0, 3 + (r() * 3 | 0), 2 + (r() * 3 | 0)); } g.fillStyle = '#55595e'; for (let i = 0; i < 20; i++) g.fillRect((r() * 16) | 0, (r() * 16) | 0, 1, 1); }),
  brick: tex(bricks('#a84e38', '#d6c2aa')),
  greybrick: tex(bricks('#6e727a', '#4e5258')),
  plank: tex((g, r) => { g.fillStyle = '#a27a46'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#7a5a32'; for (let y = 3; y < 16; y += 4) g.fillRect(0, y, 16, 1); for (let i = 0; i < 30; i++) { g.fillStyle = r() < 0.5 ? '#946c3c' : '#b48a54'; g.fillRect((r() * 16) | 0, (r() * 16) | 0, 2, 1); } }),
  darkplank: tex((g, r) => { g.fillStyle = '#5e4228'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#44301c'; for (let y = 3; y < 16; y += 4) g.fillRect(0, y, 16, 1); for (let i = 0; i < 30; i++) { g.fillStyle = r() < 0.5 ? '#523a22' : '#6c4e30'; g.fillRect((r() * 16) | 0, (r() * 16) | 0, 2, 1); } }),
  log: tex((g, r) => { g.fillStyle = '#5e4228'; g.fillRect(0, 0, 16, 16); for (let x = 0; x < 16; x += 3) { g.fillStyle = r() < 0.5 ? '#4e3620' : '#6e5030'; g.fillRect(x, 0, 1, 16); } }),
  leaves: tex(noisy('#3a7e28', ['#2c6a1e', '#4a9434', '#327222', '#56a442'], 140)),
  kelp: tex(noisy('#2f7a4a', ['#23643a', '#3c8e58', '#1e5432'], 120)),
  prism: tex((g, r) => { noisy('#3e8e88', ['#34807a', '#4aa098', '#2e7470', '#5ab0a6'], 120)(g, r); g.fillStyle = '#2a6a66'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 0, 1, 16); }),
  quartz: tex(noisy('#ece8e0', ['#e2ddd2', '#f6f4ee'], 50)),
  roof: tex(noisy('#3a3e48', ['#30343c', '#444a54', '#2a2e36'], 80)),
  glass: tex((g) => { g.fillStyle = '#bfe8ff'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16); }),
  lamp: tex((g) => { g.fillStyle = '#ffe9a0'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#f0c050'; for (let i = 0; i < 16; i += 4) { g.fillRect(i, 0, 1, 16); g.fillRect(0, i, 16, 1); } }),
  wool: tex(noisy('#f2f2f2', ['#e4e4e4', '#ffffff'], 60)),
};
const M = {};
const std = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.92, ...o });
M.grass = [T.grassSide, T.grassSide, T.grassTop, T.dirt, T.grassSide, T.grassSide].map(m => std(m));
for (const k of ['dirt', 'sand', 'seasand', 'stone', 'cobble', 'brick', 'greybrick', 'plank', 'darkplank', 'log', 'quartz', 'roof', 'kelp', 'prism']) M[k] = std(T[k]);
M.leaves = std(T.leaves); M.glass = std(T.glass, { transparent: true, opacity: 0.5 });
M.lamp = std(T.lamp, { emissive: new THREE.Color('#ffd060'), emissiveMap: T.lamp, emissiveIntensity: 1 });
M.stripeW = std(T.quartz); M.stripeR = std(T.brick);
export const WOOL = c => new THREE.MeshStandardMaterial({ map: T.wool, color: c, roughness: 1 });
export const BOX = new THREE.BoxGeometry(1, 1, 1);

function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export const GLOW = glowTex();
export function glow(color, size, opacity = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; }
export const WATER_Y = 0.6;

export function buildWorld(scene) {
  const blocks = new Map(), top = new Map();
  const put = (x, y, z, m) => { blocks.set(x + ',' + y + ',' + z, m); const k = x + ',' + z; if ((top.get(k) ?? -99) < y + 1) top.set(k, y + 1); };
  const box = (x0, y0, z0, x1, y1, z1, m) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) put(x, y, z, m); };
  const hollow = (x0, y0, z0, x1, y1, z1, m) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) if (x === x0 || x === x1 || z === z0 || z === z1) put(x, y, z, m); };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const windows = []; // [x, y, z, 방향, 구역]
  const district = x => Math.max(0, Math.min(7, Math.floor((x + 100) / 11)));

  // ── 땅 (x −72 ~ −15) · 모래사장 · 얕은 물 · 해저
  for (let x = -72; x <= -15; x++) for (let z = -34; z <= 34; z++) put(x, 0, z, x >= -19 ? 'sand' : 'grass');
  for (let x = -14; x <= 70; x++) for (let z = -26; z <= 26; z++) {
    const ft = x < -11 ? 0 : x < 2 ? -2 : x < 26 ? Math.round(-2 - (x - 2) * 0.58) : -16;
    const near = Math.abs(x - 45) < 8 && Math.abs(z) < 8;
    put(x, ft - 1, z, near ? 'prism' : (x + z) % 7 === 0 ? 'stone' : x < -11 ? 'sand' : 'seasand');
  }
  const kelps = [];
  for (let i = 0; i < 70; i++) { const x = 8 + Math.floor(rnd() * 60), z = -24 + Math.floor(rnd() * 48); if (Math.abs(x - 45) < 4 && Math.abs(z) < 4) continue; const ft = top.get(x + ',' + z); const h = 2 + Math.floor(rnd() * 6); for (let y = 0; y < h; y++) put(x, ft + y, z, 'kelp'); kelps.push([x, z]); }
  box(43, -16, -2, 47, -16, 2, 'prism'); // 크리스털 받침

  // ── 길
  for (let x = -72; x <= -16; x++) for (let z = -2; z <= 2; z++) put(x, 0, z, 'cobble');          // 큰길 (부두로 이어짐)
  for (let x = -46; x <= -17; x++) for (let z = 10; z <= 12; z++) put(x, 0, z, 'cobble');          // 뒷골목
  for (let x = -46; x <= -42; x++) for (let z = -22; z <= 22; z++) put(x, 0, z, 'cobble');         // 가로지르는 길
  for (let x = -19; x <= -17; x++) for (let z = 3; z <= 9; z++) put(x, 0, z, 'cobble');            // 가게 옆 샛길 (모래사장 → 뒷골목)

  // ── 건물
  const building = (x0, z0, x1, z1, h, wall, faceZ, roofM = 'roof') => {
    hollow(x0, 1, z0, x1, h, z1, wall); box(x0 - 1, h + 1, z0 - 1, x1 + 1, h + 1, z1 + 1, roofM);
    for (let y = 2; y <= h - 1; y += 2) for (let x = x0 + 1; x < x1; x += 2) { windows.push([x + 0.5, y + 0.6, faceZ < 0 ? z0 - 0.02 : z1 + 1.02, faceZ, district(x)]); }
  };
  // 가게 줄 (큰길 북쪽, 앞면 z=4)
  const shops = [{ x0: -40, x1: -34, wall: 'plank', col: '#d85a4a', name: '건우 철물점' }, { x0: -32, x1: -26, wall: 'brick', col: '#4a8ad0', name: '통통 분식' }, { x0: -25, x1: -20, wall: 'quartz', col: '#2f9fd8', name: '항구 잡화점' }];
  for (const s of shops) { building(s.x0, 4, s.x1, 8, 4, s.wall, -1); const mx = Math.round((s.x0 + s.x1) / 2); for (let y = 1; y <= 2; y++) blocks.delete(mx + ',' + y + ',4'); box(s.x0 + 1, 2, 4, s.x0 + 2, 2, 4, 'glass'); box(s.x1 - 2, 2, 4, s.x1 - 1, 2, 4, 'glass'); }
  // 북쪽 창고
  building(-44, 14, -31, 20, 6, 'brick', -1); building(-29, 14, -18, 20, 5, 'greybrick', -1);
  // 남쪽 시장 뒤 창고
  building(-44, -14, -31, -8, 6, 'brick', 1); building(-29, -14, -18, -8, 5, 'brick', 1);
  // 서쪽 도시
  for (const [x0, x1] of [[-70, -62], [-60, -50]]) { building(x0, 4, x1, 10, 8 + ((x0 * 7) & 3), 'greybrick', -1); building(x0, -10, x1, -4, 7 + ((x1 * 3) & 3), 'greybrick', 1); }
  box(-48, 1, 8, -48, 3, 14, 'stone'); box(-47, 1, -4, -41, 2, -4, 'stone'); // 골목 끝 돌담 (하운드가 부딪히고, 차고 꺾는 벽)
  // 정수장 (쿠키 장면): 물탱크
  hollow(-66, 1, 16, -58, 5, 24, 'stone'); box(-66, 0, 16, -58, 0, 24, 'stone');
  // 등대
  box(-11, -2, 9, -6, 0, 15, 'stone');
  for (let y = 1; y <= 13; y++) box(-10, y, 11, -8, y, 13, (y >> 1) % 2 ? 'stripeR' : 'stripeW');
  box(-10, 14, 11, -8, 14, 13, 'glass'); put(-9, 14, 12, 'lamp'); box(-11, 15, 10, -7, 15, 14, 'stripeR');
  // 시장 가판대 자리(큰길 남쪽, z −5 ~ −3) — 차양은 따로
  // 먼 도시 실루엣
  for (let k = 0; k < 16; k++) { const x0 = -96 - Math.floor(rnd() * 14), z0 = -60 + k * 8, h = 8 + Math.floor(rnd() * 16); box(x0, 1, z0, x0 + 4, h, z0 + 4, 'greybrick'); for (let y = 3; y < h; y += 3) windows.push([x0 + 5.02, y + 0.5, z0 + 2, 2, district(x0)]); }

  // ── 인스턴스 메시
  const groups = {}; const solidK = k => { const m = blocks.get(k); return m && m !== 'glass' && m !== 'leaves' && m !== 'kelp'; };
  for (const [k, m] of blocks) {
    const [x, y, z] = k.split(',').map(Number);
    if (solidK((x + 1) + ',' + y + ',' + z) && solidK((x - 1) + ',' + y + ',' + z) && solidK(x + ',' + (y + 1) + ',' + z) && solidK(x + ',' + (y - 1) + ',' + z) && solidK(x + ',' + y + ',' + (z + 1)) && solidK(x + ',' + y + ',' + (z - 1))) continue;
    (groups[m] ||= []).push([x, y, z]);
  }
  const o = new THREE.Object3D();
  for (const [m, list] of Object.entries(groups)) {
    const im = new THREE.InstancedMesh(BOX, M[m], list.length); im.castShadow = m !== 'glass' && list.length < 6000; im.receiveShadow = true;
    list.forEach(([x, y, z], i) => { o.position.set(x + 0.5, y + 0.5, z + 0.5); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    scene.add(im);
  }
  // 창문 (구역마다 재질을 따로 → 정전 도미노)
  const winMats = [...Array(8)].map(() => new THREE.MeshStandardMaterial({ color: '#2a3040', emissive: new THREE.Color('#ffcf7a'), emissiveIntensity: 1, roughness: 0.4 }));
  const winGeo = new THREE.BoxGeometry(0.8, 0.8, 0.06);
  const byD = [...Array(8)].map(() => []); windows.forEach(w => byD[w[4]].push(w));
  byD.forEach((list, d) => { if (!list.length) return; const im = new THREE.InstancedMesh(winGeo, winMats[d], list.length); list.forEach(([x, y, z, f], i) => { o.position.set(x, y, z); o.rotation.set(0, Math.abs(f) === 2 ? Math.PI / 2 : 0, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); scene.add(im); });
  o.rotation.set(0, 0, 0);

  // ── 부두 (x −15 ~ −1, z −1 ~ 1, 윗면 y 1) — 끝 3칸은 무너지는 조각
  const pier = new THREE.Group(), pierEnd = new THREE.Group(); scene.add(pier, pierEnd);
  const plankM = M.plank, logM = M.log;
  const addBox = (g, x, y, z, w, h, d, m) => { const b = new THREE.Mesh(BOX, m); b.scale.set(w, h, d); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  for (let x = -15; x <= -1; x++) for (let z = -1; z <= 1; z++) addBox(x >= -3 ? pierEnd : pier, x + 0.5, 0.5, z + 0.5, 1, 1, 1, (x + z) % 3 ? plankM : M.darkplank);
  for (const x of [-14, -11, -8, -5, -2]) for (const z of [-1.6, 2.6]) { addBox(x >= -3 ? pierEnd : pier, x + 0.5, -1.2, z - 0.5, 0.4, 4.4, 0.4, logM); }
  for (const x of [-14, -11, -8, -5]) for (const z of [-1.55, 2.55]) addBox(pier, x + 0.5, 1.45, z - 0.5, 0.16, 0.9, 0.16, logM);
  addBox(pier, -9, 1.85, -1.05, 12, 0.14, 0.14, logM); addBox(pier, -9, 1.85, 2.05, 12, 0.14, 0.14, logM);
  addBox(pierEnd, -2, 1.45, -1.05, 0.16, 0.9, 0.16, logM); addBox(pierEnd, -2.5, 1.85, -1.05, 1.2, 0.14, 0.14, logM);
  const pierEndBase = pierEnd.children.map(c => ({ p: c.position.clone(), r: c.rotation.clone() }));

  // ── 소품: 가게 간판 · 차양 · 시장 가판대 · 상자 · 물통 · 가로등 · 배 · 정수장 글씨
  const sign = (text, col, w, x, y, z, ry = 0, fg = '#fff') => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 256, 64); g.fillStyle = fg; g.font = 'bold 36px Galmuri11, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 34);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: tx, roughness: 1 })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
  };
  for (const s of shops) {
    const mx = (s.x0 + s.x1 + 1) / 2; sign(s.name, s.col, 5, mx, 4.3, 3.96, Math.PI);
    for (let x = s.x0; x <= s.x1; x++) { const a = new THREE.Mesh(BOX, WOOL(x % 2 ? '#ffffff' : s.col)); a.scale.set(1, 0.18, 1.5); a.position.set(x + 0.5, 3.5, 3.35); a.rotation.x = 0.35; a.castShadow = true; scene.add(a); }
  }
  const crates = [];
  const crate = (x, z, y = 1, s = 0.8) => { const c = addBox(scene, x, y + s / 2, z, s, s, s, M.plank); crates.push({ m: c, base: c.position.clone() }); return c; };
  for (let x = -40; x <= -26; x += 4) { // 시장 가판대 (큰길 남쪽)
    const col = ['#d85a4a', '#e8b040', '#4a9ad0', '#7cb85a'][((x / 4) | 0) & 3];
    for (const dx of [0, 1, 2]) { const a = new THREE.Mesh(BOX, WOOL(dx % 2 ? '#ffffff' : col)); a.scale.set(1, 0.16, 1.6); a.position.set(x + dx + 0.5, 2.6, -3.2); a.rotation.x = -0.3; a.castShadow = true; scene.add(a); }
    addBox(scene, x + 1.5, 1.45, -4, 3, 0.9, 1, M.darkplank); for (const dx of [0.2, 2.8]) addBox(scene, x + dx, 1.9, -3.2, 0.12, 1.8, 0.12, M.log);
    crate(x + 0.6, -2.3); crate(x + 2.4, -2.5, 1, 0.7);
  }
  crate(-22.6, 3.2); crate(-21.8, 3.3, 1, 0.7); crate(-22.2, 3.25, 1.8, 0.6); // 잡화점 앞 상자
  const barrel = new THREE.Group(); addBox(barrel, 0, 0.5, 0, 0.9, 1, 0.9, M.log); addBox(barrel, 0, 0.5, 0, 0.96, 0.12, 0.96, M.darkplank).position.y = 0.25; addBox(barrel, 0, 0.75, 0, 0.96, 0.12, 0.96, M.darkplank);
  const barrelWater = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.02, 0.76), new THREE.MeshStandardMaterial({ color: '#3a8ad0', roughness: 0.1, emissive: '#0a3a6a', emissiveIntensity: 0.4 })); barrelWater.position.y = 0.96; barrel.add(barrelWater);
  barrel.position.set(-19.6, 1, 3.2); scene.add(barrel);
  const lampPosts = [];
  for (const [x, z] of [[-62, 3], [-50, -3], [-38, 3], [-30, -3], [-22, -3], [-16, 3]]) { addBox(scene, x + 0.5, 2, z + 0.5, 0.25, 2, 0.25, M.log); const l = addBox(scene, x + 0.5, 3.2, z + 0.5, 0.5, 0.5, 0.5, M.lamp); const pl = new THREE.PointLight(0xffd070, 0, 9, 1.6); pl.position.set(x + 0.5, 3.4, z + 0.5); scene.add(pl); lampPosts.push(pl); }
  const boats = [];
  for (const [x, z, c] of [[14, 14, '#d85a4a'], [26, -12, '#4a8ad0'], [40, 20, '#e8b040']]) {
    const b = new THREE.Group(); addBox(b, 0, 0.1, 0, 4, 0.7, 1.6, M.darkplank); addBox(b, 0, 0.5, 0, 3.4, 0.2, 1.2, M.plank); addBox(b, 0.3, 1.8, 0, 0.15, 2.6, 0.15, M.log);
    const sail = new THREE.Mesh(BOX, WOOL(c)); sail.scale.set(1.6, 1.8, 0.06); sail.position.set(-0.5, 2, 0); b.add(sail); b.position.set(x, 0.55, z); scene.add(b); boats.push(b);
  }
  const tankWater = new THREE.Mesh(new THREE.BoxGeometry(7, 0.05, 7), new THREE.MeshStandardMaterial({ color: '#0e3a5a', roughness: 0.05, metalness: 0.2, emissive: '#06243a', emissiveIntensity: 0.6 })); tankWater.position.set(-61.5, 4.4, 20.5); scene.add(tankWater);
  const chalk = sign('물은 기억한다.', '#3a3e44', 4, -61.5, 3.2, 15.95, Math.PI, '#f0f0e8');
  const tankLight = new THREE.PointLight(0x4aa0ff, 0, 12, 1.5); tankLight.position.set(-61.5, 6, 20.5); scene.add(tankLight);

  // ── 바다 수면 (CPU 파도)
  const SEG = 90, SIZE = 260, wg = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); wg.rotateX(-Math.PI / 2);
  const wpos = wg.attributes.position, wbase = Float32Array.from(wpos.array);
  const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: '#1a4a7a', roughness: 0.18, metalness: 0.25, transparent: true, opacity: 0.86, side: THREE.DoubleSide, flatShading: true }));
  water.position.set(60, WATER_Y, 0); water.receiveShadow = true; scene.add(water);

  // ── 해저 크리스털(정육면체 코어)
  const crystal = new THREE.Group(); crystal.position.set(45, -14.2, 0.5); scene.add(crystal);
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshStandardMaterial({ color: '#7fe8ff', emissive: '#3fc8ff', emissiveIntensity: 1.2, roughness: 0.15, transparent: true, opacity: 0.92 }));
  cube.rotation.set(0.6, 0.5, 0.78); crystal.add(cube);
  const crystalGlow = glow('#3fc8ff', 7, 0.8); crystal.add(crystalGlow);
  const crystalLight = new THREE.PointLight(0x3fc8ff, 40, 22, 1.4); crystal.add(crystalLight);

  // ── 하늘의 균열 (보라) — open 0~1로 지퍼처럼 벌어짐
  const rift = new THREE.Group(); rift.position.set(110, 34, -14); rift.rotation.y = -Math.PI / 2 + 0.25; scene.add(rift);
  const riftEdge = new THREE.MeshBasicMaterial({ color: '#c07aff', fog: false }), riftVoid = new THREE.MeshBasicMaterial({ color: '#120526', fog: false }), riftBit = new THREE.MeshBasicMaterial({ color: '#8a40e0', fog: false });
  const riftSegs = []; let px = 0;
  for (let i = 0; i < 44; i++) {
    const nx = px + (rnd() - 0.5) * 4, y = (i - 22) * 1.6, w = 14 * Math.pow(Math.sin(Math.PI * (i + 0.5) / 44), 1.4) + 0.6;
    const seg = new THREE.Group(); seg.position.set(0, y, 0);
    const e1 = new THREE.Mesh(BOX, riftEdge), e2 = new THREE.Mesh(BOX, riftEdge), v = new THREE.Mesh(BOX, riftVoid);
    seg.add(e1, e2, v); const bits = []; for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(BOX, riftBit); b.scale.setScalar(0.7); seg.add(b); bits.push([b, rnd() - 0.5, rnd()]); }
    rift.add(seg); riftSegs.push({ seg, e1, e2, v, bits, cx: (px + nx) / 2, w, k: Math.abs(i - 22) / 22 }); px = nx;
  }
  const riftGlow = glow('#a050ff', 90, 0.0); rift.add(riftGlow);
  const riftLight = new THREE.DirectionalLight(0xa050ff, 0); riftLight.position.set(120, 40, -10); scene.add(riftLight);

  // ── 떠오르는 블록(블록 승천): 부두 근처 38개 + 마을 지붕 60개
  const floaters = [], floatMatsA = [M.plank, M.darkplank, M.stone, M.sand], floatMatsB = [M.roof, M.brick, M.greybrick, M.quartz];
  const rimMat = new THREE.MeshBasicMaterial({ color: '#b070ff', fog: false });
  const addFloater = (x, y, z, m, near) => { const g = new THREE.Group(); const b = new THREE.Mesh(BOX, m); b.castShadow = true; g.add(b); const r = new THREE.Mesh(BOX, rimMat); r.scale.set(1.04, 0.06, 1.04); r.position.y = -0.5; g.add(r); g.scale.setScalar(near ? 0.5 : 0.8); g.position.set(x, y, z); g.visible = false; scene.add(g); floaters.push({ g, base: new THREE.Vector3(x, y, z), near, rs: [rnd() * 6, rnd() * 6, rnd() * 6], up: 1 + rnd() * 8, drift: new THREE.Vector3(rnd() - 0.5, 0, rnd() - 0.5) }); };
  for (let i = 0; i < 38; i++) { let x = -15 + rnd() * 20, z = -7 + rnd() * 14; if (Math.abs(z) < 2.5 && x < 0) z += 4 * Math.sign(z || 1); addFloater(x, 1, z, floatMatsA[i & 3], true); }
  for (let i = 0; i < 60; i++) addFloater(-70 + rnd() * 50, 6 + rnd() * 4, -20 + rnd() * 40, floatMatsB[i & 3], false);

  // ── 하늘 · 달 · 별 · 빛
  const sg = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 700; i++) { const a = rnd() * 6.28, b = 0.05 + rnd() * 1.3; sp.push(Math.cos(a) * Math.cos(b) * 220, Math.sin(b) * 220, Math.sin(a) * Math.cos(b) * 220); }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false })); scene.add(stars);
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ color: '#fff3b0', fog: false })); scene.add(sun);
  const sunGlow = glow('#ffd080', 70, 0.5); scene.add(sunGlow);
  const clouds = new THREE.Group(); scene.add(clouds); const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, roughness: 1 });
  for (let i = 0; i < 16; i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(BOX, cm); b.scale.set(6 + rnd() * 9, 1.2, 4 + rnd() * 5); b.position.set(rnd() * 10, 0, rnd() * 6); c.add(b); } c.position.set(-100 + rnd() * 220, 34 + rnd() * 8, -80 + rnd() * 160); clouds.add(c); }
  const hemi = new THREE.HemisphereLight(0xdff1ff, 0x5a6a4a, 1); scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xfff1d6, 2.2); dir.castShadow = true; dir.shadow.mapSize.set(2048, 2048);
  Object.assign(dir.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 200 }); dir.shadow.bias = -0.0004; scene.add(dir, dir.target);
  const beamPivot = new THREE.Group(); beamPivot.position.set(-8.5, 14.5, 12.5); scene.add(beamPivot);
  const beam = new THREE.SpotLight(0xfff1c8, 0, 90, 0.18, 0.5, 1); beam.position.set(0, 0, 0); beam.target.position.set(40, -6, 0); beamPivot.add(beam, beam.target);
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(4.5, 40, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff1c8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  beamCone.rotation.z = Math.PI / 2; beamCone.position.x = 20; beamPivot.add(beamCone);
  const lhGlow = glow('#fff1c8', 6, 0); lhGlow.position.set(-8.5, 14.5, 12.5); scene.add(lhGlow);
  const airFog = new THREE.Fog('#a8d8ff', 60, 180); scene.fog = airFog;
  const uFog = new THREE.FogExp2('#06223a', 0.06);

  const SKIES = {
    dawn: { sky: '#e8a8a0', fog: '#eab4a0', sun: [1, 0.12, 0.25], sc: '#ffb080', si: 1.4, hemi: 0.75, stars: 0.15, water: '#4a6a9a', lamps: 0.5, win: 0.2, beam: 0.3 },
    morning: { sky: '#8cc8f0', fog: '#bfe0f8', sun: [0.8, 0.55, 0.35], sc: '#ffe6bc', si: 2.3, hemi: 1.05, stars: 0, water: '#2c6aa8', lamps: 0, win: 0, beam: 0 },
    sunset: { sky: '#f08a5a', fog: '#f09a6a', sun: [1, 0.1, -0.15], sc: '#ff9050', si: 1.9, hemi: 0.65, stars: 0.05, water: '#5a4a7a', lamps: 0.6, win: 0.5, beam: 0.2 },
    bluehour: { sky: '#2c3a6a', fog: '#2c3a6a', sun: [1, 0.02, -0.2], sc: '#7a8ad8', si: 0.6, hemi: 0.42, stars: 0.5, water: '#1a2a50', lamps: 1, win: 1, beam: 0.8 },
    night: { sky: '#070d22', fog: '#0a1228', sun: [-0.4, 0.8, -0.5], sc: '#8aa0ff', si: 0.45, hemi: 0.3, stars: 1, water: '#0c1c3a', lamps: 1, win: 1, beam: 1 },
    moon: { sky: '#0a1430', fog: '#0c1630', sun: [-0.5, 0.7, 0.4], sc: '#dfe8ff', si: 0.8, hemi: 0.34, stars: 1, water: '#10244a', lamps: 0, win: 0, beam: 1 },
    deep: { sky: '#03101e', fog: '#04142a', sun: [0.2, 1, 0.1], sc: '#5aa0d0', si: 0.5, hemi: 0.35, stars: 0, water: '#0a2a4a', lamps: 0, win: 0, beam: 0 },
    tank: { sky: '#05080f', fog: '#05080f', sun: [0.2, 1, 0.3], sc: '#4a6a9a', si: 0.2, hemi: 0.15, stars: 0.6, water: '#0a1a30', lamps: 0, win: 0, beam: 0 },
  };
  let cur = SKIES.morning, waveAmp = 1, rOpen = 0, rBreath = 0, beamOn = 0, winLevel = [1, 1, 1, 1, 1, 1, 1, 1], lampLevel = 0;
  const api = {
    SKIES, floaters, crates, barrel, barrelWater, pierEnd, pierEndBase, crystal, crystalGlow, crystalLight, rift, water, boats, tankLight, chalk,
    groundAt(x, z) { return top.get(Math.floor(x) + ',' + Math.floor(z)) ?? 1; },
    solid(x, y, z) { const m = blocks.get(Math.floor(x) + ',' + Math.floor(y) + ',' + Math.floor(z)); return !!m && m !== 'glass' && m !== 'kelp'; },
    setTime(name) {
      const s = cur = SKIES[name] || SKIES.morning; scene.background = new THREE.Color(s.sky); airFog.color.set(s.fog); airFog.near = name === 'deep' ? 10 : 60;
      const d = new THREE.Vector3(...s.sun).normalize(); this.sd = d; dir.color.set(s.sc); dir.intensity = s.si; hemi.intensity = s.hemi;
      sun.position.copy(d.clone().multiplyScalar(170)); sun.lookAt(0, 0, 0); sun.material.color.set(name === 'night' || name === 'moon' ? '#e8ecff' : s.sc);
      sun.visible = sunGlow.visible = name !== 'deep' && name !== 'tank'; sunGlow.position.copy(sun.position); sunGlow.material.color.set(name === 'night' || name === 'moon' ? '#8aa0ff' : s.sc); sunGlow.material.opacity = name === 'morning' ? 0.25 : 0.55;
      stars.material.opacity = s.stars; water.material.color.set(s.water); clouds.visible = name === 'morning' || name === 'dawn' || name === 'sunset';
      cm.color.set(name === 'sunset' ? '#ffc0a0' : name === 'dawn' ? '#ffd8d0' : '#ffffff');
      lampLevel = s.lamps; beamOn = s.beam; winLevel = winLevel.map(() => s.win);
    },
    setWindows(fn) { winLevel = winLevel.map((v, d) => fn(d)); }, // 구역 d → 0~1
    setWave(a) { waveAmp = a; },
    setRift(open, breath = 0) { rOpen = open; rBreath = breath; },
    follow(x, z) { dir.target.position.set(x, 0, z); if (this.sd) dir.position.copy(this.sd.clone().multiplyScalar(90).add(dir.target.position)); },
    update(t, cam) {
      // 파도
      const a = waveAmp;
      for (let i = 0; i < wpos.count; i++) { const x = wbase[i * 3] + 60, z = wbase[i * 3 + 2]; wpos.array[i * 3 + 1] = a * (Math.sin(x * 0.35 + t * 1.3) * 0.09 + Math.sin(z * 0.5 - t * 1.1) * 0.07 + Math.sin((x + z) * 0.9 + t * 2.1) * 0.03); }
      wpos.needsUpdate = true; wg.computeVertexNormals();
      boats.forEach((b, i) => { b.position.y = 0.55 + Math.sin(t * 1.2 + i) * 0.08 * a; b.rotation.z = Math.sin(t * 0.9 + i) * 0.05 * a; });
      clouds.children.forEach((c, i) => { c.position.x += 0.015 + i * 0.001; if (c.position.x > 120) c.position.x = -110; });
      // 균열
      riftSegs.forEach(s => {
        const show = Math.max(0, Math.min(1, (rOpen * 1.15 - s.k) * 4)); s.seg.visible = show > 0.01;
        const w = s.w * show * (1 + rBreath * 0.25) * (0.9 + 0.1 * Math.sin(t * 3 + s.k * 9));
        s.e1.scale.set(1.2, 1.7, 1.2); s.e2.scale.set(1.2, 1.7, 1.2); s.e1.position.set(s.cx - w / 2, 0, 0); s.e2.position.set(s.cx + w / 2, 0, 0);
        s.v.scale.set(Math.max(0.01, w), 1.65, 0.6); s.v.position.set(s.cx, 0, 0.3);
        s.bits.forEach(([b, u, v]) => { b.position.set(s.cx + u * w * 0.8, Math.sin(t * 2 + v * 9) * 0.5, 0.5); b.visible = w > 2; });
      });
      riftGlow.material.opacity = rOpen * 0.35 * (1 + rBreath * 0.6); riftLight.intensity = rOpen * 0.9 * (1 + rBreath);
      // 창문 · 가로등 · 등대
      winMats.forEach((m, d) => { m.emissiveIntensity = winLevel[d] * 1.1; });
      M.lamp.emissiveIntensity = Math.max(lampLevel, 0.05); lampPosts.forEach(l => l.intensity = lampLevel * 12);
      beamPivot.rotation.y = -t * 0.45; beam.intensity = beamOn * 900; beamCone.material.opacity = beamOn * 0.05; lhGlow.material.opacity = beamOn * 0.9;
      crystal.children[0].rotation.y = t * 0.2;
      // 물속이면 먹먹한 푸른 안개
      const under = cam.position.y < WATER_Y - 0.05 && cam.position.x > -14;
      scene.fog = under ? uFog : airFog; scene.background = under ? uFog.color : this._bg;
      this.under = under;
    },
  };
  api.setTime('morning'); api._bg = scene.background;
  const st = api.setTime.bind(api); api.setTime = n => { st(n); api._bg = scene.background; };
  return api;
}
