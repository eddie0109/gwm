// GW 애니메이션 「건우 크루」 — 도트 애니메이션 재생기 + 1기 1화 대본
// 화면은 480×270 도트로 그려서 키워요. 장면(SCENES)마다 배경 · 배우 움직임(키프레임) · 대사 · 효과 · 음악 분위기가 있어요.
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
const W = 480, H = 270;

// ━━━━━━━━━━ 도트 그림 (건우 게임즈 원작 도트) ━━━━━━━━━━
const GR = {
  FISH: ["......KKKKKKKK", "....KKBBBBBBBBKK", "K..KBBBBBBBBBBBBKK", "KK.KBBBBBBBBBBBBBBKK", "KKKKSSSSSSSSSSSSSSEPKK", "KKKKSSSSSSSSSSSSSSSSSK", ".KKKLLLLLLLLLLLLLLLLKK", "..K.KLLLLLLLLLLLLLLKK", "....KKLLLLLLLLLLKK", "......KKKKKKKKKK"],
  CAN: ["....KK....", ".KKKKKKKK.", "KSSSSSSSSK", ".KBEPBEPK.", ".KBBBBBBK.", ".KBLBLBLK.", ".KBBBBBBK.", ".KBLBLBLK.", "..KKKKKK.."],
  DORA: ["...KKKK...", "..KCCCCK..", ".KCCACCCK.", ".KCEPCEPK.", ".KCCCCCCK.", "..KCKKCK..", ".KCCACCCK.", "KCCCCCACCK", "KCACCCCCCK", ".KCCCCACK.", ".KCCACCCK.", "..KCCCCK..", "..KCCKCK..", "..KK..KK.."],
  ORB: ["....KKKK....", "..KKCCCCKK..", ".KCCAACCCCK.", ".KCAAACCCCK.", "KCCAACCCCCCK", "KCCCCCCACCCK", "KCCCCCCAACCK", "KCCCCCCCCCCK", ".KCCCCCCCCK.", ".KKCCCCCCKK.", "..KKCCCCKK..", "....KKKK...."],
  DOG: ["..........KK..", ".........KAK..", "....KKKKKKAAK.", "...KHHCCCCCCK.", "..KHCCCCCEPCKK", "..KCCCCCCCCCWK", "KKKCCCCCCCCKPK", "KCKCCCCCCCCCK.", ".KCCCCDDCCCK..", "..KCCCCCCCCK..", "..KCDKKKKDCK..", "..KKK....KKK.."],
  SNAKE: ["..........KKKK..", ".........KCCEPK.", "........KCCCCCWK", "........KCCKKKKR", "..KKKK..KCCK...R", ".KCHHCK.KCCK....", "KCCAACCKKCCK....", "KCCKKCCCCCK.....", "KDCK.KDDDK......", ".KK...KKK......."],
  HIPPO: ["....KK......KK..", "...KCCKKKKKKCCK.", "..KHHCCCCCCCCCCK", ".KHCCCCCCCEPCCCK", "KCCCCCCCCCCCCAAK", "KCCCCCCCCCCCKWWK", "KCCCCCCCCCCCCAAK", "KDCCCCCCCCCCCCK.", ".KDDDDDDDDDDDK..", ".KCCK.KCCK.KCCK.", ".KKKK.KKKK.KKKK."],
  GULL: ["....KK....", "...KWWK...", "..KWWEPK..", "KKWWWWWRR.", ".KWWWWWK..", "..KKKKK..."],
};
const BASE = { K: '#1b2430', E: '#ffffff', P: '#101010', W: '#ffffff', R: '#e0402a', Y: '#ffd84a' };
function shade(h, k) { const n = parseInt(h.slice(1), 16), r = n >> 16, gg = n >> 8 & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + [f(r), f(gg), f(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
const cp = (c, a) => ({ C: c, A: a, D: shade(c, -0.3), H: shade(c, 0.35) });
const SPRITES = new Map();
function sprite(grid, pal, blink) { // 도트 → 작은 캔버스 (한 번만 만들어 둬요)
  const key = grid.join('') + JSON.stringify(pal) + blink;
  if (SPRITES.has(key)) return SPRITES.get(key);
  const w = Math.max(...grid.map(r => r.length)), h = grid.length, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), p = { ...BASE, ...pal };
  grid.forEach((row, j) => [...row].forEach((ch, i) => { let col = p[ch]; if (!col || ch === '.') return; if (blink && (ch === 'E' || ch === 'P')) col = p.K; x.fillStyle = col; x.fillRect(i, j, 1, 1); }));
  SPRITES.set(key, c); return c;
}

// ━━━━━━━━━━ 배우 ━━━━━━━━━━
const CAST = {
  junchi: { name: '준치', grid: GR.FISH, pal: { B: '#5f7f99', S: '#c5d3de', L: '#eef3f7' }, px: 3, color: '#8fb3d1', voice: 520, kind: 'flop' },
  gtong: { name: '건우통', grid: GR.CAN, pal: { B: '#c5d3de', S: '#8aa0b4', L: '#7b8a99' }, px: 4, color: '#c5d3de', voice: 300, kind: 'roll' },
  energy: { name: '에너지원', grid: GR.ORB, pal: cp('#46a8ff', '#d5f0ff'), px: 3, color: '#46a8ff', voice: 760, kind: 'float' },
  dorag: { name: '도라지 과자맨', grid: GR.DORA, pal: cp('#e0562a', '#ff9a3c'), px: 3, color: '#ff8a4a', voice: 420, kind: 'walk' },
  doge: { name: 'Doge', grid: GR.DOG, pal: cp('#e8e0c8', '#b08a4a'), px: 4, color: '#e8d8a8', voice: 200, kind: 'walk' },
  snache: { name: 'Snache', grid: GR.SNAKE, pal: cp('#6aa84f', '#e6e29a'), px: 4, color: '#8fd46a', voice: 260, kind: 'slither' },
  hippo: { name: 'Hippoe', grid: GR.HIPPO, pal: cp('#8a8f98', '#e89bb0'), px: 4, color: '#e89bb0', voice: 140, kind: 'walk' },
  gull: { name: '갈매기', grid: GR.GULL, pal: {}, px: 2, color: '#fff', voice: 900, kind: 'fly' },
  narr: { name: '내레이션', color: '#ffc83d', voice: 0 },
};

// ━━━━━━━━━━ 배경 ━━━━━━━━━━
const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function skyBands(cols, y1) { const n = cols.length; for (let i = 0; i < n; i++) rect(0, i * y1 / n, W, y1 / n + 1, cols[i]); }
const SKY = {
  dawn: ['#2a3a6a', '#4a4a8a', '#8a5a9a', '#d07a8a', '#f0a070', '#ffd08a'],
  day: ['#5ab0ff', '#6cbcff', '#80c8ff', '#96d4ff', '#ace0ff', '#c4ecff'],
  sunset: ['#3a2a5a', '#7a3a6a', '#c04a5a', '#f07a4a', '#ffa84a', '#ffd070'],
  night: ['#060a1c', '#0a1028', '#0e1634', '#121c40', '#16224a', '#1a2a56'],
};
function stars(t, n = 40) { for (let i = 0; i < n; i++) { const x = (i * 97) % W, y = (i * 53) % 120; if ((Math.floor(t * 2 + i) % 7)) rect(x, y, 1, 1, '#fff'); } }
function sun(x, y, r, c) { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); rect(x - w, y + j, w * 2, 1, c); } }
function sea(t, y0, c1, c2) {
  rect(0, y0, W, H - y0, c1);
  for (let k = 0; k < 7; k++) { const y = y0 + 6 + k * 10; for (let x = -20; x < W; x += 28) rect(x + ((t * (12 + k * 3) + k * 11) % 28), y, 10 + (k % 3) * 2, 1, c2); }
}
function cloud(x, y, s = 1) { rect(x, y + 4 * s, 40 * s, 8 * s, '#ffffffcc'); rect(x + 8 * s, y, 20 * s, 8 * s, '#ffffffcc'); }
function lighthouse(x, y) {
  rect(x - 8, y - 70, 16, 70, '#f2f0e8'); for (let k = 0; k < 3; k++) rect(x - 8, y - 60 + k * 20, 16, 8, '#e0402a');
  rect(x - 11, y - 76, 22, 6, '#2a2d31'); rect(x - 7, y - 88, 14, 12, '#ffe36a'); rect(x - 9, y - 92, 18, 4, '#2a2d31');
}
function pier(y) { rect(0, y, 320, 8, '#a0703a'); for (let x = 0; x < 320; x += 12) rect(x, y, 1, 8, '#6b4424'); for (let x = 10; x < 320; x += 48) rect(x, y + 8, 6, 60, '#6b4424'); rect(0, y - 2, 320, 2, '#c8955c'); }
function city(t, y0, dark = 0, lit = 1) {
  const cols = ['#5a6a8a', '#6a7a9a', '#7a6a8a', '#6a8a9a', '#8a7a6a'];
  for (let i = 0; i < 12; i++) { const x = i * 42 - 6, h = 50 + ((i * 37) % 60), c = cols[i % 5]; rect(x, y0 - h, 38, h, dark ? shade(c, -0.55) : c);
    for (let wy = y0 - h + 8; wy < y0 - 8; wy += 12) for (let wx = x + 5; wx < x + 33; wx += 10) rect(wx, wy, 5, 6, lit && ((wx * 7 + wy * 3) % 5) ? (dark ? '#ffd860' : '#cfe8ff') : (dark ? '#1a2030' : '#4a5a70')); }
}
function tower(t, x, y, lit) {
  rect(x - 14, y - 120, 28, 120, '#5a6470'); rect(x - 20, y - 10, 40, 10, '#4a525c'); for (let k = 0; k < 6; k++) rect(x - 14, y - 110 + k * 18, 28, 2, '#3a4450');
  rect(x - 24, y - 130, 48, 10, '#3a4450'); rect(x - 4, y - 150, 8, 20, '#3a4450');
  if (lit) { const a = 0.25 + Math.sin(t * 3) * 0.1; g.fillStyle = `rgba(120,220,255,${a})`; g.beginPath(); g.arc(x, y - 158, 26, 0, 7); g.fill(); }
}
function crystal(x, y, s = 1, glow = 1, t = 0) {
  if (glow) { g.fillStyle = `rgba(120,230,255,${0.25 + Math.sin(t * 5) * 0.1})`; g.beginPath(); g.arc(x, y - 8 * s, 14 * s, 0, 7); g.fill(); }
  const c = ['#7ff0ff', '#3ac0f0', '#1a80c0'];
  for (let j = 0; j < 16; j++) { const w = Math.round((j < 6 ? j + 1 : 16 - j) * 0.9); rect(x - w * s, y - (16 - j) * s, w * s, s, c[0]); rect(x, y - (16 - j) * s, w * s, s, c[1]); }
  rect(x - 1 * s, y - 14 * s, s, 3 * s, '#fff');
}
function plazaGround(y, dark) { rect(0, y, W, H - y, dark ? '#3a3a44' : '#c8c0b0'); for (let x = 0; x < W; x += 16) rect(x, y, 1, H - y, dark ? '#2a2a34' : '#b0a898'); rect(0, y, W, 2, dark ? '#4a4a54' : '#e0d8c8'); }
function shopRow(t, scroll, dark) {
  const shops = [['#e85d5d', '건우 문구'], ['#4a90d0', '준치 수산'], ['#f0a040', '도라지 베이커리'], ['#7dbf5a', '건우 마트'], ['#b070d0', '에너지 PC방'], ['#e85d9a', '통통 분식']];
  const span = 160;
  for (let i = -1; i < 5; i++) {
    const k = Math.floor(scroll / span) + i, x = k * span - scroll, sh = shops[((k % shops.length) + shops.length) % shops.length];
    rect(x, 60, span - 8, 150, dark ? '#4a4050' : '#f4e3c3'); rect(x, 60, span - 8, 6, dark ? '#302838' : '#c8a878');
    rect(x + 10, 78, span - 28, 20, sh[0]); g.fillStyle = '#fff'; g.font = '10px Galmuri9, system-ui'; g.textAlign = 'center'; g.fillText(sh[1], x + (span - 8) / 2, 92);
    rect(x + 14, 110, 40, 30, dark ? '#202a40' : '#9fd6ff'); rect(x + span - 60, 110, 40, 30, dark ? '#202a40' : '#9fd6ff');
    rect(x + 58, 150, 30, 60, '#6b4424'); rect(x + 14, 100, 60, 6, sh[0]);
    for (let s = 0; s < 6; s++) rect(x + 10 + s * 10, 100, 5, 6, s % 2 ? '#fff' : sh[0]);
  }
}
const BG = {
  black() { rect(0, 0, W, H, '#000'); },
  harbor(t, o) {
    skyBands(SKY[o.sky || 'day'], 150);
    if (o.sky === 'night') stars(t); else if (o.sky === 'dawn') sun(360, 140, 22, '#ffe08a'); else if (o.sky === 'sunset') sun(370, 128, 26, '#ffb060'); else { sun(400, 40, 14, '#fff6c0'); cloud(60 + (t * 4) % 500 - 60, 30); cloud(260 + (t * 3) % 500 - 60, 55, 0.8); }
    sea(t, 150, o.sky === 'night' ? '#0c1a3a' : o.sky === 'sunset' ? '#5a4a7a' : '#2a7ac0', o.sky === 'night' ? '#2a4a7a' : '#9ad8ff');
    lighthouse(430, 150); if (o.sky === 'night') { g.fillStyle = 'rgba(255,240,150,.18)'; g.beginPath(); g.moveTo(430, 66); const a = Math.sin(t) * 0.8; g.lineTo(430 + Math.cos(a + 3) * 300, 66 + Math.sin(a + 3) * 40); g.lineTo(430 + Math.cos(a + 3.2) * 300, 66 + Math.sin(a + 3.2) * 60); g.fill(); }
    pier(200);
  },
  plaza(t, o) {
    skyBands(SKY[o.sky || 'day'], 200); if (o.sky === 'night') stars(t);
    city(t, 210, o.dark, !o.dark || o.lit); tower(t, 240, 210, o.lit); plazaGround(210, o.dark);
  },
  street(t, o) {
    skyBands(SKY[o.sky || 'day'], 80); shopRow(t, (o.scroll || 0) * t + (o.off || 0), o.dark);
    rect(0, 210, W, 60, o.dark ? '#3a3a44' : '#8a8a94'); for (let x = -40; x < W; x += 40) rect(x + ((-(o.scroll || 0) * t) % 40 + 40) % 40, 236, 20, 3, '#f0f0f0'); rect(0, 210, W, 4, '#b0b0b8');
  },
  title(t) {
    skyBands(SKY.sunset, H); sea(t, 190, '#5a4a7a', '#ffb080'); sun(240, 190, 40, '#ffb060');
  },
  space(t) { rect(0, 0, W, H, '#050814'); stars(t, 80); g.fillStyle = '#1a2a56'; g.beginPath(); g.arc(240, 330, 140, 0, 7); g.fill(); },
};

// ━━━━━━━━━━ 소품 (크리스탈 · UFO · 빵 부스러기 · 반짝임) ━━━━━━━━━━
function ufo(x, y, s = 1, t = 0, beam = 0) {
  if (beam) { g.fillStyle = `rgba(125,255,90,${0.22 * beam})`; g.beginPath(); g.moveTo(x - 10 * s, y + 6 * s); g.lineTo(x + 10 * s, y + 6 * s); g.lineTo(x + 34 * s, 215); g.lineTo(x - 34 * s, 215); g.fill(); }
  rect(x - 12 * s, y - 10 * s, 24 * s, 8 * s, '#9dffb0'); rect(x - 30 * s, y - 3 * s, 60 * s, 8 * s, '#9aa4b4'); rect(x - 22 * s, y + 5 * s, 44 * s, 4 * s, '#6a7484');
  for (let k = 0; k < 5; k++) rect(x - 24 * s + k * 12 * s, y, 4 * s, 3 * s, (Math.floor(t * 6) + k) % 2 ? '#ffe36a' : '#e0402a');
}
const PROPS = {
  crystal: (p, t) => crystal(p.x, p.y, p.s || 1, p.glow ?? 1, t),
  ufo: (p, t) => ufo(p.x, p.y, p.s || 1, t, p.beam || 0),
  crumbs: (p, t) => { for (let k = 0; k < 8; k++) rect(p.x + ((k * 13) % 30) - 15, p.y - ((k * 7) % 10), 3, 3, k % 2 ? '#e0562a' : '#ffb06a'); },
  spark: (p, t) => { for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28 + t * 3, r = 10 + Math.sin(t * 8 + k) * 6; rect(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 2, 2, k % 2 ? '#fff' : '#ffe36a'); } },
  bubble: (p) => { g.fillStyle = '#fff'; g.font = `${p.size || 14}px Galmuri11, system-ui`; g.textAlign = 'center'; g.fillText(p.text, p.x, p.y); },
  text: (p) => { g.textAlign = p.align || 'center'; g.font = `${p.size || 16}px Galmuri11, system-ui`; if (p.shadow !== false) { g.fillStyle = '#000'; g.fillText(p.text, p.x + 2, p.y + 2); } g.fillStyle = p.color || '#fff'; g.fillText(p.text, p.x, p.y); },
  splash: (p, t) => { for (let k = 0; k < 9; k++) { const a = -Math.PI * (0.15 + k * 0.08); rect(p.x + Math.cos(a) * (8 + t * 30), p.y + Math.sin(a) * (8 + t * 30) + t * t * 40, 2, 2, '#bfe8ff'); } },
};

// ━━━━━━━━━━ 1기 1화 「바다에서 온 준치」 대본 ━━━━━━━━━━
// cast: id → 키프레임 [시각, x, y, {f:왼쪽 보기, arc:다음까지 포물선 높이, a:동작}]
// lines: [시각, 누구, 대사]  fx: [시각, 'shake'|'flash'|'dark'|'sfx:이름']  props: [{k, key:[...]}]
const EP1 = {
  title: '1기 1화 · 바다에서 온 준치',
  scenes: [
    { name: '프롤로그', bg: 'harbor', o: { sky: 'dawn' }, dur: 11, music: 'calm',
      narr: [[0.5, '건우시. 바다와 맞닿은 작은 도시.'], [5.5, '이 도시의 모든 불빛은, 에너지 탑의 「건우 크리스탈」에서 나온다.']],
      cast: { gull: [[0, -20, 60], [11, 520, 40]] } },
    { name: '타이틀', bg: 'title', dur: 6, music: 'title',
      props: [{ k: 'text', key: [[0, 240, 110, { text: 'GW ANIMATION', size: 12, color: '#ffe9a8' }]] }, { k: 'text', key: [[0, 240, 146, { text: '건우 크루', size: 34, color: '#ffc83d' }]] }, { k: 'text', key: [[1.2, 240, 172, { text: '1기 1화 · 바다에서 온 준치', size: 13 }]] }],
      cast: { junchi: [[0, -40, 250], [6, 520, 250]], gtong: [[0, -90, 252], [6, 470, 252]], dorag: [[0, -130, 252], [6, 430, 252]], energy: [[0, -170, 236], [6, 390, 236]] } },
    { name: '항구의 아침', bg: 'harbor', o: { sky: 'day' }, dur: 24, music: 'happy',
      cast: {
        junchi: [[0, 380, 230, { arc: 0 }], [1.2, 380, 230, { arc: 90 }], [2.4, 250, 198, {}], [24, 250, 198, {}]],
        gtong: [[0, 60, 198, {}], [5, 60, 198, {}], [6.5, 190, 198, {}], [24, 190, 198, {}]],
        gull: [[0, 500, 50, { f: 1 }], [24, -40, 70, { f: 1 }]],
      },
      props: [{ k: 'splash', key: [[0.9, 380, 200, {}], [1.8, 380, 200, { hide: 1 }]] }],
      fx: [[1.0, 'sfx:splash'], [2.4, 'sfx:flop']],
      lines: [[2.8, 'junchi', '푸하! 우와… 이게 바로 육지구나!'], [6.2, 'gtong', '거기 물고기! 여긴 청소 구역이야, 파닥거리면 비늘 떨어진다고!'],
        [10.5, 'junchi', '앗, 미안! 난 준치야. 바다 밑에서 밤마다 반짝이는 빛을 보고 헤엄쳐 왔어.'], [15.5, 'gtong', '반짝이는 빛? 아, 건우 크리스탈! 시내 한가운데 에너지 탑에 있어.'],
        [20, 'gtong', '나는 건우통. 이 도시 청소 담당이지. 따라와, 구경시켜 줄게!']] },
    { name: '에너지 탑', bg: 'plaza', o: { sky: 'day', lit: 1 }, dur: 30, music: 'happy',
      cast: {
        junchi: [[0, -30, 214], [3, 170, 214], [30, 170, 214]], gtong: [[0, -70, 214], [3.4, 120, 214], [30, 120, 214]],
        energy: [[0, 240, 110], [3, 240, 110], [5, 210, 170], [30, 210, 170]],
        doge: [[0, 560, 214, { f: 1 }], [13, 560, 214, { f: 1 }], [15, 340, 214, { f: 1 }], [19, 340, 214, { f: 1 }], [20.5, 280, 214, { f: 1, arc: 110 }], [21.5, 260, 90, { f: 1 }], [22.5, 300, 214, { f: 0, arc: 40 }], [24, 330, 214, { f: 0 }], [30, 330, 214, { f: 1 }]],
        snache: [[0, 600, 214, { f: 1 }], [13.5, 600, 214, { f: 1 }], [15.5, 390, 214, { f: 1 }], [30, 390, 214, { f: 1 }]],
      },
      props: [{ k: 'crystal', key: [[0, 240, 62, { s: 1 }], [21.6, 240, 62, { s: 1 }], [21.7, 262, 70, { s: 0.8 }], [22.5, 300, 180, { s: 0.8 }], [24, 330, 186, { s: 0.8 }], [30, 330, 186, { s: 0.8 }]] }],
      bgSwitch: [[22, { sky: 'day', lit: 0 }]],
      fx: [[13, 'sfx:alarm'], [21.6, 'flash'], [21.6, 'sfx:zap'], [22, 'dark'], [22, 'shake']],
      lines: [[3.5, 'energy', '어서 와! 나는 에너지원. 크리스탈을 지키는 빛의 정령이야.'], [8, 'junchi', '우와… 바다에서 본 빛이 바로 이거였구나!'],
        [12.5, 'gtong', '…잠깐, 저 그림자는 뭐지?'], [15.5, 'doge', '컹컹! 건우대전쟁 이후로 이날만 기다렸다!'], [19, 'snache', '쉬이익… 그 크리스탈만 있으면 우리 모선이 날 수 있지!'],
        [24.5, 'doge', '크리스탈은 우리가 접수한다! 잘 있어라, 꼬맹이들!'], [27.5, 'energy', '아… 크리스탈이 없으면… 도시의 불이… 꺼져…']] },
    { name: '추격', bg: 'street', o: { sky: 'day', scroll: 70 }, dur: 17, music: 'action',
      cast: {
        doge: [[0, 300, 222, {}], [17, 330, 222, {}]], snache: [[0, 380, 222, {}], [17, 410, 222, {}]],
        junchi: [[0, 90, 222, {}], [17, 120, 222, {}]], gtong: [[0, 40, 222, {}], [17, 60, 222, {}]], energy: [[0, 34, 160, {}], [17, 44, 170, {}]],
      },
      props: [{ k: 'crystal', key: [[0, 300, 196, { s: 0.7 }], [17, 330, 196, { s: 0.7 }]] }],
      lines: [[0.5, 'junchi', '거기 서! 크리스탈 돌려줘!'], [4, 'doge', '느림보 물고기랑 쓰레기통이 우릴 잡겠다고? 컹컹컹!'], [8.5, 'gtong', '쓰레기통 아니고 건우통이야! 그리고 나 굴러가면 빠르다고!'], [12.5, 'snache', '쉬익! 대장, 저 앞은 빵집 골목이에요!']] },
    { name: '도라지 베이커리', bg: 'street', o: { sky: 'day', off: 300 }, dur: 27, music: 'action',
      cast: {
        dorag: [[0, 240, 222, {}], [2, 240, 222, {}], [27, 240, 222, {}]],
        snache: [[0, 560, 222, { f: 1 }], [3, 400, 222, { f: 1 }], [16.4, 400, 222, { f: 1 }], [17.5, 430, 222, { f: 1, a: 'spin' }], [21, 520, 222, {}], [27, 600, 222, {}]],
        doge: [[0, 600, 222, { f: 1 }], [3.4, 450, 222, { f: 1 }], [20, 450, 222, {}], [23, 560, 222, {}]],
        junchi: [[0, -60, 222, {}], [5, 150, 222, {}], [27, 150, 222, {}]], gtong: [[0, -100, 222, {}], [5.5, 100, 222, {}], [27, 100, 222, {}]], energy: [[0, -120, 170, {}], [6, 60, 170, {}], [27, 60, 170, {}]],
      },
      props: [{ k: 'crumbs', key: [[15.5, 250, 200, {}], [16.4, 400, 212, {}], [20, 400, 212, { hide: 1 }]] }, { k: 'crystal', key: [[0, 450, 196, { s: 0.7 }], [20, 450, 196, { s: 0.7 }], [23, 560, 196, { s: 0.7 }]] }],
      fx: [[16.4, 'sfx:pop'], [17.2, 'sfx:slip']],
      lines: [[1, 'dorag', '누구야! 남의 가게 앞에서 쿵쾅쿵쾅!'], [5.5, 'gtong', '도라지 과자맨! 쟤네가 에너지 탑 크리스탈을 훔쳐 갔어!'], [9.5, 'dorag', '뭐?! 크리스탈이 없으면 내 오븐도 안 돌아가! 빵을 못 굽는다고!'],
        [13.5, 'dorag', '받아라! 바삭바삭 과자 부스러기 폭탄!'], [17.5, 'snache', '으아악! 바닥이 미끄러워! 비늘에 부스러기가 다 붙었어!'], [21, 'doge', '바보야, 빨리 와! 항구로 간다!'], [24.5, 'dorag', '나도 같이 간다! 건우시 빵은 내가 지킨다!']] },
    { name: '해 질 녘 항구', bg: 'harbor', o: { sky: 'sunset' }, dur: 40, music: 'boss',
      cast: {
        doge: [[0, 260, 198, { f: 1 }], [14, 260, 198, { f: 1 }], [20.2, 260, 198, { f: 1 }], [20.6, 285, 198, { f: 1, a: 'spin' }], [25, 285, 198, { f: 1 }], [33, 285, 198, { f: 1 }], [34.5, 285, 130, { f: 1 }], [36, 300, 80, {}], [40, 300, 80, {}]],
        snache: [[0, 300, 198, { f: 1 }], [33, 300, 198, { f: 1 }], [34.5, 300, 130, { f: 1 }], [36, 310, 80, {}], [40, 310, 80, {}]],
        junchi: [[0, -40, 198, {}], [3, 90, 198, {}], [21, 90, 198, {}], [21.5, 90, 198, { arc: 110 }], [23, 230, 198, {}], [40, 230, 198, {}]],
        gtong: [[0, -80, 198, {}], [3.3, 50, 198, {}], [18, 50, 198, {}], [20.2, 240, 198, { a: 'spin' }], [21, 220, 198, {}], [40, 220, 198, {}]],
        dorag: [[0, -110, 198, {}], [3.6, 140, 198, {}], [40, 140, 198, {}]],
        energy: [[0, -130, 150, {}], [4, 40, 140, {}], [40, 40, 140, {}]],
      },
      props: [
        { k: 'ufo', key: [[0, 300, -40, { s: 1.1 }], [8, 300, -40, { s: 1.1 }], [11, 300, 60, { s: 1.1 }], [33, 300, 60, { s: 1.1, beam: 1 }], [36, 300, 60, { s: 1.1, beam: 1 }], [37, 300, 60, { s: 1.1 }], [40, 560, -60, { s: 1.1 }]] },
        { k: 'crystal', key: [[0, 260, 172, { s: 0.7 }], [20.5, 260, 172, { s: 0.7 }], [21.5, 200, 90, { s: 0.7 }], [22.3, 175, 60, { s: 0.7 }], [23, 230, 176, { s: 0.7 }], [40, 230, 176, { s: 0.7 }]] },
        { k: 'crumbs', key: [[17, 140, 180, {}], [18, 260, 170, {}], [19, 260, 170, { hide: 1 }]] },
        { k: 'spark', key: [[23, 230, 160, {}], [25, 230, 160, { hide: 1 }]] },
      ],
      fx: [[8, 'sfx:ufo'], [17.9, 'sfx:pop'], [20.2, 'sfx:bonk'], [20.2, 'shake'], [23, 'sfx:catch'], [23, 'flash'], [33, 'sfx:ufo'], [37, 'sfx:zoom']],
      lines: [[1, 'doge', '컹! 막다른 부두라고? 천만에!'], [5, 'snache', '쉬익… 대장, 들려요! 우리 UFO 소리!'], [9.5, 'junchi', '안 돼, 저걸 타면 크리스탈을 못 찾아!'],
        [13, 'junchi', '다들, 내 신호에 맞춰! 도라지 먼저!'], [15.5, 'dorag', '간다, 부스러기 폭탄 두 번째!'], [18.5, 'doge', '에… 에취!! 코에 과자가!'], [20.3, 'gtong', '지금이다! 건우통 데굴데굴 박치기!'],
        [23.2, 'junchi', '잡았다!! 크리스탈 되찾았어!'], [26.5, 'doge', '으르르… 이번 한 번만 봐준다!'], [30, 'snache', '쉬익! 다음엔 「멍냥호」를 끌고 오겠다! 두고 보자!'], [37.5, 'energy', '휴… 다들… 정말 고마워…']] },
    { name: '빛이 돌아오다', bg: 'plaza', o: { sky: 'night', dark: 1, lit: 0 }, dur: 30, music: 'warm',
      cast: {
        junchi: [[0, 150, 214, {}], [30, 150, 214, {}]], gtong: [[0, 100, 214, {}], [30, 100, 214, {}]], dorag: [[0, 330, 214, { f: 1 }], [30, 330, 214, { f: 1 }]],
        energy: [[0, 200, 170, {}], [2, 240, 110, {}], [5, 205, 160, {}], [30, 205, 160, {}]],
      },
      props: [{ k: 'crystal', key: [[0, 200, 160, { s: 0.7 }], [2, 240, 62, { s: 1 }], [30, 240, 62, { s: 1 }]] }, { k: 'spark', key: [[2.2, 240, 52, {}], [4, 240, 52, { hide: 1 }]] }],
      bgSwitch: [[3, { sky: 'night', dark: 1, lit: 1 }]],
      fx: [[2.2, 'flash'], [2.2, 'sfx:power']],
      lines: [[3.5, 'energy', '크리스탈이 돌아왔어! 건우시에 다시 불이 켜진다!'], [7.5, 'dorag', '좋았어! 내일 아침 빵은 전부 공짜다!'], [11, 'gtong', '오늘 우리 꽤 괜찮은 팀이었던 것 같은데?'],
        [14.5, 'energy', '팀이라면… 이름이 있어야겠지?'], [18, 'dorag', '건우시를 지키는 크루… 「건우 크루」 어때?'], [22, 'junchi', '좋아! 오늘부터 우리는 건우 크루다!'], [26, 'narr', '그렇게, 바다에서 온 작은 준치의 첫 모험이 끝났다.']] },
    { name: '다음 화 예고', bg: 'space', dur: 13, music: 'tense',
      props: [{ k: 'ufo', key: [[0, -80, 120, { s: 2.2 }], [13, 560, 110, { s: 2.2 }]] }, { k: 'text', key: [[1, 240, 40, { text: '다음 화 예고', size: 12, color: '#ff8a8a' }]] }, { k: 'text', key: [[2, 240, 66, { text: '2화 · 멍냥호의 그림자', size: 20, color: '#ffc83d' }]] }],
      lines: [[3.5, 'doge', '크리스탈 하나로는 부족하다… 도시 전체를 가져가 주마!'], [8, 'snache', '모선 「멍냥호」, 출격 준비 완료! 쉬이이익!']] },
    { name: '엔딩 크레딧', bg: 'black', dur: 10, music: 'title',
      props: [{ k: 'text', key: [[0, 240, 80, { text: '건우 크루 · 1기 1화', size: 16, color: '#ffc83d' }]] }, { k: 'text', key: [[0.5, 240, 120, { text: '원작 캐릭터 · 건우 게임즈 (건우 대전쟁 · 건우스타즈 · 건우는 거주자)', size: 9 }]] }, { k: 'text', key: [[1, 240, 142, { text: '출연 · 준치 · 건우통 · 에너지원 · 도라지 과자맨 · Doge · Snache', size: 9 }]] }, { k: 'text', key: [[1.5, 240, 190, { text: '2화에서 만나요!', size: 14 }]] }],
      cast: { junchi: [[0, 120, 250], [10, 360, 250]] } },
  ],
};

// ━━━━━━━━━━ 재생기 ━━━━━━━━━━
const EPISODES = [EP1, { title: '1기 2화 · 멍냥호의 그림자', soon: true }, { title: '1기 3화 · 동물원의 하마', soon: true }, { title: '1기 4화 · 마트 대작전', soon: true }];
let ep = EP1, starts = [], total = 0;
function load(e) { ep = e; starts = []; total = 0; for (const s of ep.scenes) { starts.push(total); total += s.dur; } }
load(EP1);
const sceneAt = t => { let i = 0; while (i + 1 < starts.length && t >= starts[i + 1]) i++; return i; };
function keyAt(keys, t) { // 키프레임 사이를 이어요 (arc 가 있으면 포물선)
  if (!keys || !keys.length || t < keys[0][0]) return null;
  let i = 0; while (i + 1 < keys.length && t >= keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], o = a[3] || {};
  if (o.hide) return null;
  if (!b) return { x: a[1], y: a[2], o, moving: false };
  const k = (t - a[0]) / Math.max(0.001, b[0] - a[0]), x = a[1] + (b[1] - a[1]) * k; let y = a[2] + (b[2] - a[2]) * k;
  if (o.arc) y -= Math.sin(k * Math.PI) * o.arc;
  return { x, y, o: { ...o, s: (o.s ?? 1) + (((b[3] || {}).s ?? 1) - (o.s ?? 1)) * k, beam: o.beam ?? 0 }, moving: Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2]) > 1, dx: b[1] - a[1], k };
}
let shakeT = 0, flashT = 0;
function drawActor(id, st, t, speaking) {
  const c = CAST[id], img = sprite(c.grid, c.pal, Math.floor(t * 10 + id.length * 7) % 37 === 0), px = c.px;
  let bob = 0, rot = 0, flip = !!st.o.f;
  if (st.moving && st.dx) flip = st.dx < 0;
  if (c.kind === 'float' || c.kind === 'fly') bob = Math.sin(t * 3 + id.length) * 3;
  else if (st.moving) bob = -Math.abs(Math.sin(t * (c.kind === 'flop' ? 9 : 12))) * (c.kind === 'flop' ? 7 : 4);
  else bob = Math.sin(t * 2.2 + id.length) * 0.8;
  if (speaking) bob -= Math.abs(Math.sin(t * 14)) * 2;
  if (st.o.a === 'spin' || (c.kind === 'roll' && st.moving)) rot = t * 14 * (flip ? -1 : 1);
  if (c.kind === 'fly') flip = !!st.o.f;
  const w = img.width * px, h = img.height * px;
  g.save(); g.translate(Math.round(st.x), Math.round(st.y + bob));
  rect(-w * 0.4, -1 - bob, w * 0.8, 3, 'rgba(0,0,0,.25)'); // 그림자
  if (rot) { g.translate(0, -h / 2); g.rotate(rot); g.translate(0, h / 2); }
  if (flip) g.scale(-1, 1);
  g.drawImage(img, -w / 2, -h, w, h); g.restore();
}
let bgOpt = null;
function render(t) {
  const si = sceneAt(t), s = ep.scenes[si], lt = t - starts[si];
  let o = s.o || {}; for (const [bt, bo] of s.bgSwitch || []) if (lt >= bt) o = bo;
  g.save();
  if (shakeT > 0) g.translate(Math.round((Math.random() - 0.5) * 6 * shakeT), Math.round((Math.random() - 0.5) * 6 * shakeT));
  BG[s.bg](lt, o);
  for (const p of s.props || []) { const st = keyAt(p.key, lt); if (st) PROPS[p.k]({ ...st.o, x: st.x, y: st.y }, lt - p.key[0][0]); }
  const speaker = currentLine(s, lt)?.[1];
  const order = Object.entries(s.cast || {}).map(([id, keys]) => [id, keyAt(keys, lt)]).filter(([, st]) => st).sort((a, b) => a[1].y - b[1].y);
  for (const [id, st] of order) drawActor(id, st, lt, speaker === id);
  for (const [ft, f] of s.fx || []) if (f === 'dark' && lt >= ft && s.bg === 'plaza' && !o.lit) { g.fillStyle = 'rgba(0,0,20,.45)'; g.fillRect(0, 0, W, H); }
  g.restore();
  if (flashT > 0) { g.fillStyle = `rgba(255,255,255,${flashT})`; g.fillRect(0, 0, W, H); }
  // 레터박스 느낌 (장면 시작 0.4초 페이드)
  if (lt < 0.4) { g.fillStyle = `rgba(0,0,0,${1 - lt / 0.4})`; g.fillRect(0, 0, W, H); }
  if (s.dur - lt < 0.3) { g.fillStyle = `rgba(0,0,0,${1 - (s.dur - lt) / 0.3})`; g.fillRect(0, 0, W, H); }
  // 대사 · 내레이션
  const line = currentLine(s, lt); showLine(line, lt);
  const nr = (s.narr || []).filter(n => lt >= n[0]).pop(); $('narr').classList.toggle('hide', !nr || !subOn); if (nr) $('narr').textContent = nr[1];
  return { si, s, lt };
}
function currentLine(s, lt) { const L = (s.lines || []).filter(l => lt >= l[0]); const l = L[L.length - 1]; if (!l) return null; const next = (s.lines || []).find(l2 => l2[0] > l[0]); return lt - l[0] < Math.min(6, (next ? next[0] : s.dur) - l[0]) ? l : null; }
let shownKey = '', subOn = true;
function showLine(l, lt) {
  const sub = $('sub');
  if (!l || !subOn) { sub.classList.add('hide'); shownKey = ''; return; }
  const key = l[0] + l[1]; const c = CAST[l[1]], n = Math.min(l[2].length, Math.floor((lt - l[0]) * 22));
  if (key !== shownKey) { shownKey = key; $('who').textContent = c.name; $('who').style.color = c.color; drawFace(l[1]); }
  sub.classList.remove('hide'); const txt = l[2].slice(0, n); if ($('say').textContent !== txt) { $('say').textContent = txt; if (playing && c.voice && n % 2 === 0) blip(c.voice); }
}
function drawFace(id) {
  const f = $('face'), x = f.getContext('2d'), c = CAST[id]; x.imageSmoothingEnabled = false; x.clearRect(0, 0, 16, 16); f.style.borderColor = c.color;
  if (!c.grid) { x.fillStyle = '#ffc83d'; x.font = '12px sans-serif'; x.fillText('📖', 1, 13); return; }
  const img = sprite(c.grid, c.pal), s = Math.min(14 / img.width, 14 / img.height); x.drawImage(img, (16 - img.width * s) / 2, (16 - img.height * s) / 2, img.width * s, img.height * s);
}

// ━━━━━━━━━━ 소리: 칩튠 음악 + 효과음 (WebAudio) ━━━━━━━━━━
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
  slip: () => tone(900, 0.6, 'triangle', 0.1, 0, 0.2), bonk: () => { tone(120, 0.25, 'square', 0.18, 0, 0.5); noise(0.15, 0.2); },
  catch: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.18, 'square', 0.08, k * 0.08)), ufo: () => { for (let k = 0; k < 8; k++) tone(300 + (k % 2) * 200, 0.2, 'sine', 0.05, k * 0.18); },
  zoom: () => tone(200, 1.2, 'sawtooth', 0.08, 0, 6), power: () => { tone(110, 1.2, 'sawtooth', 0.08, 0, 8); [523, 784, 1047].forEach((f, k) => tone(f, 0.4, 'triangle', 0.08, 0.6 + k * 0.12)); },
};
// 음악: 분위기별 8분음표 루프 (멜로디 · 베이스). 숫자 = 반음 (0 = C4), null = 쉼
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
  if (!ac || !playing || !sndOn) return; const m = MUSIC[mood]; if (!m) return;
  const dt = 60 / m.bpm / 2;
  while (nextAt < ac.currentTime + 0.12) {
    const when = Math.max(0, nextAt - ac.currentTime), n = m.mel[step % m.mel.length];
    if (n !== null && n !== undefined) tone(N(n), dt * 0.9, m.w, m.w === 'sawtooth' ? 0.025 : 0.04, when);
    if (step % 2 === 0) tone(N(m.bass[(step / 2) % m.bass.length]), dt * 1.8, 'triangle', 0.07, when);
    if (mood === 'action' || mood === 'boss') { if (step % 4 === 0) tone(70, 0.08, 'sine', 0.12, when, 0.5); }
    step++; nextAt += dt;
  }
}

// ━━━━━━━━━━ 조작 ━━━━━━━━━━
let t = 0, playing = false, lastNow = 0, lastScene = -1, firedFx = new Set();
function setPlay(on) {
  playing = on; $('bPlay').textContent = on ? '⏸' : '▶'; $('big').classList.add('hide');
  if (on) { audio(); nextAt = ac.currentTime + 0.05; }
}
function seek(v) { t = Math.max(0, Math.min(total - 0.01, v)); firedFx = new Set(); const si = sceneAt(t); for (const [ft, , k] of (ep.scenes[si].fx || []).map((f, k) => [...f, k])) if (ft < t - starts[si]) firedFx.add(si + ':' + k); lastScene = -1; }
$('bigPlay').onclick = e => { e.stopPropagation(); if (t >= total - 0.05) seek(0); setPlay(true); };
$('big').onclick = () => $('bigPlay').click();
$('bPlay').onclick = () => { if (t >= total - 0.05) seek(0); setPlay(!playing); };
$('bPrev').onclick = () => { const si = sceneAt(t); seek(t - starts[si] > 1.5 ? starts[si] : starts[Math.max(0, si - 1)]); };
$('bNext').onclick = () => { const si = sceneAt(t); if (si + 1 < starts.length) seek(starts[si + 1]); };
$('bSnd').onclick = () => { sndOn = !sndOn; $('bSnd').classList.toggle('on', sndOn); $('bSnd').textContent = sndOn ? '🔊' : '🔇'; if (sndOn && playing) { audio(); nextAt = ac.currentTime; } };
$('bSub').onclick = () => { subOn = !subOn; $('bSub').classList.toggle('on', subOn); };
$('bFull').onclick = () => { const el = $('stage'); document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.(); };
$('bar').onclick = e => { const r = $('bar').getBoundingClientRect(); seek((e.clientX - r.left) / r.width * total); };
addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); $('bPlay').click(); }
  if (e.code === 'ArrowRight') $('bNext').click(); if (e.code === 'ArrowLeft') $('bPrev').click();
  if (e.code === 'KeyF') $('bFull').click(); if (e.code === 'KeyM') $('bSnd').click();
});
function marks() { const b = $('bar'); b.querySelectorAll('u').forEach(u => u.remove()); starts.slice(1).forEach(s => { const u = document.createElement('u'); u.style.left = (s / total * 100) + '%'; b.appendChild(u); }); }
marks();
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
// 에피소드 목록
(function epList() {
  const box = $('eps');
  EPISODES.forEach((e, i) => {
    const d = document.createElement('div'); d.className = 'epi' + (e === ep ? ' on' : '') + (e.soon ? ' lock' : '');
    const c = document.createElement('canvas'); c.width = 160; c.height = 90; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.fillStyle = e.soon ? '#1a2030' : '#ff9a5a'; x.fillRect(0, 0, 160, 90); if (!e.soon) { x.fillStyle = '#5a4a7a'; x.fillRect(0, 60, 160, 30); x.drawImage(sprite(GR.FISH, CAST.junchi.pal), 50, 36, 66, 30); } else { x.fillStyle = '#fff'; x.font = '20px sans-serif'; x.fillText('🔒', 66, 54); }
    d.appendChild(c); const tx = document.createElement('div'); tx.innerHTML = `<b>${e.title}</b><small>${e.soon ? '곧 공개' : fmt(total) + ' · 지금 볼 수 있어요'}</small>`; d.appendChild(tx);
    if (!e.soon) d.onclick = () => { seek(0); setPlay(true); };
    box.appendChild(d);
  });
})();

function frame(now) {
  const dt = Math.min(0.1, (now - lastNow) / 1000 || 0); lastNow = now;
  if (playing) { t += dt; if (t >= total) { t = total - 0.001; playing = false; $('bPlay').textContent = '↻'; $('big').classList.remove('hide'); $('bigEp').textContent = '1화 끝! 다시 볼까요?'; $('bigPlay').textContent = '↻ 처음부터'; } }
  const si = sceneAt(t), s = ep.scenes[si], lt = t - starts[si];
  if (si !== lastScene) { lastScene = si; if (mood !== s.music) { mood = s.music; step = 0; } }
  if (playing) (s.fx || []).forEach(([ft, f], k) => { const key = si + ':' + k; if (lt >= ft && !firedFx.has(key)) { firedFx.add(key); if (f === 'shake') shakeT = 1; else if (f === 'flash') flashT = 0.9; else if (f.startsWith('sfx:')) SFX[f.slice(4)]?.(); } });
  shakeT = Math.max(0, shakeT - dt * 2); flashT = Math.max(0, flashT - dt * 1.8);
  render(t); music();
  $('barI').style.width = (t / total * 100) + '%'; $('time').textContent = `${fmt(t)} / ${fmt(total)}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__movie = { seek, get t() { return t; }, total, setPlay, starts };
