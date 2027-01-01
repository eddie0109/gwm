// 건우 크루 — 블록 세상 (항구 · 에너지 탑 광장 · 상점 거리). 1칸 = 1m, 땅 윗면 높이 = 1.
import * as THREE from 'three';

// ── 16×16 도트 텍스처 (직접 그린 블록 무늬)
function tex(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  draw(g, r); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const noisy = (base, cols, n = 90) => (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 16, 16); for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect((r() * 16) | 0, (r() * 16) | 0, 1 + (r() < 0.2), 1); } };
const T = {
  grassTop: tex(noisy('#6cbf4a', ['#5fae3f', '#79cc55', '#58a23a', '#82d45c'])),
  grassSide: tex((g, r) => { noisy('#8a6240', ['#7a5436', '#9a7050', '#6e4a2e'])(g, r); g.fillStyle = '#6cbf4a'; g.fillRect(0, 0, 16, 3); for (let x = 0; x < 16; x++) if (r() < 0.55) g.fillRect(x, 3, 1, 1 + (r() < 0.4)); }),
  dirt: tex(noisy('#8a6240', ['#7a5436', '#9a7050', '#6e4a2e'])),
  sand: tex(noisy('#e8d8a0', ['#dccb90', '#f0e2b0', '#d4c080'])),
  stone: tex(noisy('#8c9096', ['#7c8086', '#9ca0a6', '#70747a'], 120)),
  brick: tex((g) => { g.fillStyle = '#8a8e96'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#6a6e76'; for (let y = 0; y < 16; y += 4) { g.fillRect(0, y, 16, 1); for (let x = (y / 4) % 2 ? 4 : 0; x < 16; x += 8) g.fillRect(x, y, 1, 4); } }),
  redbrick: tex((g) => { g.fillStyle = '#b0523a'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#d8c8b0'; for (let y = 0; y < 16; y += 4) { g.fillRect(0, y, 16, 1); for (let x = (y / 4) % 2 ? 4 : 0; x < 16; x += 8) g.fillRect(x, y, 1, 4); } }),
  plank: tex((g, r) => { g.fillStyle = '#b8894a'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#8a6434'; for (let y = 3; y < 16; y += 4) g.fillRect(0, y, 16, 1); for (let i = 0; i < 30; i++) { g.fillStyle = r() < 0.5 ? '#a87a40' : '#c8995a'; g.fillRect((r() * 16) | 0, (r() * 16) | 0, 2, 1); } }),
  log: tex((g, r) => { g.fillStyle = '#6a4a2a'; g.fillRect(0, 0, 16, 16); for (let x = 0; x < 16; x += 3) { g.fillStyle = r() < 0.5 ? '#5a3c20' : '#7a5834'; g.fillRect(x, 0, 1, 16); } }),
  leaves: tex(noisy('#3f8a2a', ['#2f7420', '#4fa33a', '#367d24', '#5bb446'], 140)),
  glass: tex((g) => { g.fillStyle = '#bfe8ff'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16); g.fillRect(4, 4, 2, 1); g.fillRect(3, 5, 1, 2); }),
  wool: tex(noisy('#f2f2f2', ['#e4e4e4', '#ffffff'], 60)),
  lamp: tex((g) => { g.fillStyle = '#ffe9a0'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#f0c050'; for (let i = 0; i < 16; i += 4) { g.fillRect(i, 0, 1, 16); g.fillRect(0, i, 16, 1); } }),
  quartz: tex(noisy('#f0ece4', ['#e6e0d6', '#faf8f2'], 50)),
};
const M = {}; const mm = (k, map, o = {}) => (M[k] = new THREE.MeshStandardMaterial({ map, roughness: 0.9, ...o }));
mm('grass', null); M.grass = [T.grassSide, T.grassSide, T.grassTop, T.dirt, T.grassSide, T.grassSide].map(m => new THREE.MeshStandardMaterial({ map: m, roughness: 0.95 }));
for (const k of ['dirt', 'sand', 'stone', 'brick', 'redbrick', 'plank', 'log', 'quartz']) mm(k, T[k]);
mm('leaves', T.leaves, { transparent: false }); mm('glass', T.glass, { transparent: true, opacity: 0.55 });
mm('lamp', T.lamp, { emissive: new THREE.Color('#ffd060'), emissiveMap: T.lamp, emissiveIntensity: 1 });
const WOOL = c => new THREE.MeshStandardMaterial({ map: T.wool, color: c, roughness: 1 });

export function buildWorld(scene) {
  const blocks = new Map(); // "x,y,z" → 재료 이름 (같은 자리에 하나)
  const top = new Map(); // "x,z" → 가장 높은 블록 윗면
  const put = (x, y, z, m) => { blocks.set(x + ',' + y + ',' + z, m); const k = x + ',' + z; if ((top.get(k) ?? -9) < y + 1) top.set(k, y + 1); };
  const box = (x0, y0, z0, x1, y1, z1, m) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) put(x, y, z, m); };
  const hollow = (x0, y0, z0, x1, y1, z1, m) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) if (x === x0 || x === x1 || z === z0 || z === z1) put(x, y, z, m); };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // 땅 (x −60~52, z −40~44). 바다는 x < −18
  for (let x = -60; x <= 52; x++) for (let z = -40; z <= 44; z++) {
    if (x < -18) { put(x, -2, z, 'sand'); continue; }
    const beach = x < -12; put(x, 0, z, beach ? 'sand' : 'grass');
    const edge = Math.max(0, Math.abs(z) - 32, x - 46); // 가장자리 언덕
    if (edge > 0 && !beach) { const h = Math.min(6, Math.floor(edge * 0.6 + rnd() * 2)); for (let y = 1; y <= h; y++) put(x, y, z, y === h ? 'grass' : 'dirt'); }
  }
  // 부두 (x −34~−12, z −1~1) 와 기둥, 등대
  box(-34, 0, -1, -13, 0, 1, 'plank'); for (let x = -34; x <= -14; x += 5) { box(x, -2, -2, x, 0, -2, 'log'); box(x, -2, 2, x, 0, 2, 'log'); }
  box(-40, -2, -16, -34, 0, -10, 'stone'); for (let y = 1; y <= 10; y++) hollow(-38, y, -14, -36, y, -12, y % 4 < 2 ? 'quartz' : 'redbrick');
  box(-38, 11, -14, -36, 11, -12, 'lamp'); box(-39, 12, -15, -35, 12, -11, 'stone');
  // 광장 (가운데 14,0) 과 에너지 탑
  for (let x = 4; x <= 24; x++) for (let z = -10; z <= 10; z++) if (Math.hypot(x - 14, z) <= 9.5) put(x, 0, z, (x + z) % 2 ? 'stone' : 'brick');
  box(13, 1, -1, 15, 11, 1, 'brick'); box(12, 12, -2, 16, 12, 2, 'quartz'); for (const [x, z] of [[12, -2], [16, -2], [12, 2], [16, 2]]) box(x, 13, z, x, 13, z, 'stone');
  // 가로등
  const lamps = [];
  const lampPost = (x, z) => { box(x, 1, z, x, 3, z, 'log'); put(x, 4, z, 'lamp'); lamps.push([x, z]); };
  for (const a of [0, 1, 2, 3, 4, 5]) lampPost(Math.round(14 + Math.cos(a * 1.047) * 8.6), Math.round(Math.sin(a * 1.047) * 8.6));
  // 상점 거리: 도로 z 15~19, 가게는 z 21~27
  for (let x = -12; x <= 48; x++) for (let z = 15; z <= 19; z++) put(x, 0, z, 'stone');
  for (let x = 6; x <= 10; x++) for (let z = 10; z <= 14; z++) put(x, 0, z, 'stone'); // 광장 → 거리 길
  for (let x = -12; x <= 48; x += 10) lampPost(x, 14);
  const shops = [
    { x: -8, name: '건우 문구', wall: 'plank', col: '#e85d5d' }, { x: 4, name: '준치 수산', wall: 'quartz', col: '#4a90d0' },
    { x: 16, name: '도라지 베이커리', wall: 'redbrick', col: '#f0a040' }, { x: 28, name: '건우 마트', wall: 'quartz', col: '#7dbf5a' }, { x: 40, name: '통통 분식', wall: 'plank', col: '#e85d9a' },
  ];
  const signs = [];
  for (const s of shops) {
    hollow(s.x - 4, 1, 21, s.x + 4, 5, 27, s.wall); box(s.x - 4, 6, 21, s.x + 4, 6, 27, 'log'); box(s.x - 3, 7, 22, s.x + 3, 7, 26, 'log');
    for (const dx of [-3, -2, 2, 3]) box(s.x + dx, 2, 21, s.x + dx, 3, 21, 'glass');
    for (let y = 1; y <= 3; y++) blocks.delete(s.x + ',' + y + ',21'); // 문
    signs.push(s);
  }
  // 나무
  const tree = (x, z) => { const h = 4 + Math.floor(rnd() * 2); box(x, 1, z, x, h, z, 'log'); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = h - 1; dy <= h + 1; dy++) { if (Math.abs(dx) + Math.abs(dz) + Math.max(0, dy - h) * 2 > 3) continue; if (!dx && !dz && dy < h + 1) continue; put(x + dx, dy, z + dz, 'leaves'); } };
  for (const [x, z] of [[-6, -8], [-2, -20], [30, -14], [36, 6], [-8, 34], [26, 36], [44, -24], [2, -30], [-4, 8], [40, 30]]) tree(x, z);

  // 인스턴스 메시로 한꺼번에 그려요 (보이는 면만 있는 블록만)
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const groups = {};
  const solid = k => { const m = blocks.get(k); return m && m !== 'glass' && m !== 'leaves'; };
  for (const [k, m] of blocks) {
    const [x, y, z] = k.split(',').map(Number);
    if (solid((x + 1) + ',' + y + ',' + z) && solid((x - 1) + ',' + y + ',' + z) && solid(x + ',' + (y + 1) + ',' + z) && solid(x + ',' + (y - 1) + ',' + z) && solid(x + ',' + y + ',' + (z + 1)) && solid(x + ',' + y + ',' + (z - 1)) && y > -2) continue;
    (groups[m] ||= []).push([x, y, z]);
  }
  const o = new THREE.Object3D();
  for (const [m, list] of Object.entries(groups)) {
    const im = new THREE.InstancedMesh(geo, M[m], list.length); im.castShadow = m !== 'glass'; im.receiveShadow = true;
    list.forEach(([x, y, z], i) => { o.position.set(x + 0.5, y + 0.5, z + 0.5); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    scene.add(im);
  }
  // 간판 · 차양 (양털)
  for (const s of signs) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = s.col; g.fillRect(0, 0, 128, 32); g.fillStyle = '#fff'; g.font = 'bold 18px Galmuri11, system-ui'; g.textAlign = 'center'; g.fillText(s.name, 64, 23);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.magFilter = THREE.NearestFilter;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.25), new THREE.MeshStandardMaterial({ map: tx, roughness: 1 })); sign.position.set(s.x + 0.5, 5.0, 20.9); sign.rotation.y = Math.PI; scene.add(sign);
    for (let k = -4; k <= 4; k++) { const a = new THREE.Mesh(geo, WOOL(k % 2 ? '#ffffff' : s.col)); a.scale.set(1, 0.2, 1.6); a.position.set(s.x + k + 0.5, 4.2, 20.3); a.rotation.x = -0.35; a.castShadow = true; scene.add(a); }
  }
  // 물 · 구름 · 하늘
  const water = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#2f7fd0', transparent: true, opacity: 0.78, roughness: 0.2, metalness: 0.1 }));
  water.rotation.x = -Math.PI / 2; water.position.set(-118 + 100, 0.6, 0); water.position.x = -18 - 100; scene.add(water);
  const clouds = new THREE.Group(); scene.add(clouds);
  const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, roughness: 1 });
  for (let i = 0; i < 14; i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(geo, cm); b.scale.set(6 + rnd() * 8, 1.2, 4 + rnd() * 5); b.position.set(rnd() * 10, 0, rnd() * 6); c.add(b); } c.position.set(-90 + rnd() * 180, 30 + rnd() * 6, -70 + rnd() * 140); clouds.add(c); }
  // 별
  const sg = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 500; i++) { const a = rnd() * 6.28, b = 0.15 + rnd() * 1.2; sp.push(Math.cos(a) * Math.cos(b) * 180, Math.sin(b) * 180, Math.sin(a) * Math.cos(b) * 180); }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 1.2, sizeAttenuation: false, transparent: true, opacity: 0 })); scene.add(stars);
  // 해(네모)
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ color: '#fff3b0', fog: false })); scene.add(sun);
  // 빛
  const hemi = new THREE.HemisphereLight(0xdff1ff, 0x6a8a4a, 1.1); scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xfff1d6, 2.4); dir.castShadow = true; dir.shadow.mapSize.set(2048, 2048);
  Object.assign(dir.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 }); dir.shadow.bias = -0.0004; scene.add(dir, dir.target);
  const lampLights = lamps.slice(0, 6).map(([x, z]) => { const l = new THREE.PointLight(0xffd070, 0, 10, 1.6); l.position.set(x + 0.5, 4.5, z + 0.5); scene.add(l); return l; });
  const crystalLight = new THREE.PointLight(0x7fe8ff, 30, 26, 1.5); crystalLight.position.set(14.5, 15, 0.5); scene.add(crystalLight);
  scene.fog = new THREE.Fog('#a8d8ff', 60, 150);

  const SKIES = {
    dawn: { sky: '#f0a0a0', fog: '#f4b8a0', sun: [-1, 0.25, 0.3], sc: '#ffc080', si: 1.5, hemi: 0.7, stars: 0.2 },
    day: { sky: '#8ecfff', fog: '#b8e0ff', sun: [0.5, 1, 0.4], sc: '#fff1d6', si: 2.4, hemi: 1.1, stars: 0 },
    sunset: { sky: '#f08a5a', fog: '#f0a070', sun: [-1, 0.22, -0.2], sc: '#ff9a50', si: 1.8, hemi: 0.75, stars: 0.1 },
    night: { sky: '#0a1430', fog: '#0a1430', sun: [0.3, 1, -0.5], sc: '#8aa0ff', si: 0.35, hemi: 0.28, stars: 1 },
  };
  let lampOn = 0, t0 = 0;
  return {
    solid(x, y, z) { const m = blocks.get(Math.floor(x) + ',' + Math.floor(y) + ',' + Math.floor(z)); return !!m && m !== 'glass'; },
    groundAt(x, z) { return top.get(Math.floor(x) + ',' + Math.floor(z)) ?? 1; },
    setTime(name, lit = true) {
      const s = SKIES[name] || SKIES.day; scene.background = new THREE.Color(s.sky); scene.fog.color.set(s.fog);
      const d = new THREE.Vector3(...s.sun).normalize(); this.sd = d; dir.position.copy(d.clone().multiplyScalar(80).add(dir.target.position)); dir.color.set(s.sc); dir.intensity = s.si; hemi.intensity = s.hemi;
      sun.position.copy(d.clone().multiplyScalar(150)); sun.lookAt(0, 0, 0); sun.material.color.set(name === 'night' ? '#e8ecff' : s.sc); sun.visible = name !== 'day' || true;
      stars.material.opacity = s.stars; water.material.color.set(name === 'night' ? '#10305a' : name === 'sunset' ? '#5a5a9a' : '#2f7fd0');
      lampOn = lit && (name === 'night' || name === 'sunset' || name === 'dawn') ? 1 : 0; this.lit = lit;
      M.lamp.emissiveIntensity = lit ? 1 : 0.02; M.lamp.color.set(lit ? '#ffffff' : '#555555'); crystalLight.intensity = lit ? (name === 'night' ? 60 : 30) : 0;
      lampLights.forEach(l => l.intensity = lampOn ? 14 : 0);
    },
    follow(x, z) { dir.target.position.set(x, 0, z); if (this.sd) dir.position.copy(this.sd.clone().multiplyScalar(80).add(dir.target.position)); },
    update(t) { clouds.children.forEach((c, i) => { c.position.x += 0.02 + i * 0.001; if (c.position.x > 100) c.position.x = -100; }); water.position.y = 0.6 + Math.sin(t * 1.2) * 0.04; },
    CRYSTAL: new THREE.Vector3(14.5, 14.6, 0.5),
  };
}
