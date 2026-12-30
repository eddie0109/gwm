// GUNWOO IS RESIDENT 3D — 화면 흐름: 시작 → 로비(분수 광장, 파티) ⇄ 캐릭터 선택
//   → 시작하기 → 우리 집(60초 아이템 챙기기) → 외계인 습격 컷씬 → 벙커
// 온라인: Render 서버(net.js)에 연결되면 광장의 다른 사람이 보이고 진짜 파티로 함께 출발해요. 연결이 안 되면 연습용 봇 파티로 돌아가요.
// 닉네임과 마지막 캐릭터는 이 브라우저(localStorage)에 기억해요.
import * as THREE from 'three';
import { CHARS, charById } from './data.js?v=3';
import { buildCharacter } from './voxel.js?v=3';
import { createParty } from './party.js?v=3';
import { net, connect, createOnlineParty } from './net.js?v=3';
import { makeStartScene, makeSelectScene, makeLobbyScene, PLAZA } from './scenes.js?v=3';
import { makeHouseScene, HATCH } from './house.js?v=3';
import { makeBunkerScene, ROOM, STASH_AREA } from './bunker.js?v=3';
import { talk, PROLOGUE, dayStory, ending, ZONE_LINES, BOSS_LINES } from './story.js?v=3';
import { ITEMS, USE, makeItem } from './items.js?v=3';
import { createSurvival } from './survival.js?v=3';
import { makeOutsideScene, ZONES } from './outside.js?v=3';
import { levelOf } from './house.js?v=3';

const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
// ── 레벨 · 경험치 (이 브라우저에 기억해요). 레벨이 오르면 HP·마나·공격력이 조금씩 세져요.
const XPN = lv => 100 + (lv - 1) * 70;
const LV = { lv: Math.max(1, +store.get('gir_lv', 1) || 1), xp: Math.max(0, +store.get('gir_xp', 0) || 0) };
function withLevel(d) { const k = LV.lv - 1; return { ...d, hp: Math.round(d.hp * (1 + 0.07 * k)), mana: d.mana + 5 * k, dmg: +(d.dmg * (1 + 0.04 * k)).toFixed(2), base: d }; }

// ── 렌더러 (화면 하나를 세 장면이 번갈아 씀)
const canvas = $('view');
// 화면은 선명하게(원래 해상도 · 안티에일리어싱 · 부드러운 그림자). 도트 느낌은 캐릭터·집·소품의 블록 질감으로 내요.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scenes = { start: makeStartScene(), select: makeSelectScene(), lobby: makeLobbyScene(), house: makeHouseScene(), bunker: makeBunkerScene(), outside: makeOutsideScene() };
scenes.cut = scenes.house; scenes.cutover = scenes.house; // 컷씬은 집 장면을 그대로 씀
const PLAY = ['lobby', 'house', 'cut', 'bunker', 'outside']; // 3D 안을 돌아다니는 화면들
let cur = 'start';
function resize() {
  const w = window.innerWidth, h = window.innerHeight; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, h > 900 ? 1.5 : 2)); renderer.setSize(w, h, false);
  for (const s of Object.values(scenes)) { s.camera.aspect = w / h; s.camera.updateProjectionMatrix(); }
}
addEventListener('resize', resize); resize();

let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.remove('hide'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hide'), 2600); }
let going = null;
function go(name) { // 화면 전환 (짧은 페이드) — 같은 전환이 여러 번 불려도 한 번만
  if (going === name) return; going = name;
  $('fade').classList.add('on');
  setTimeout(() => {
    going = null;
    const prev = cur; cur = name;
    const play = PLAY.includes(name);
    $('scr-start').classList.toggle('hide', name !== 'start'); $('scr-select').classList.toggle('hide', name !== 'select'); $('scr-lobby').classList.toggle('hide', !play);
    $('scr-lobby').dataset.mode = name;
    $('playTitle').textContent = { lobby: 'PLAZA · LOBBY', house: 'HOME · 60초 준비', cut: '', bunker: 'BUNKER', outside: 'OUTSIDE · ' + (ZONES[zoneSel]?.name || '탐사') }[name] || '';
    if (name === 'select') buildSelect();
    if (name !== 'outside') { talkQ = []; talkT = 0; $('talk').classList.add('hide'); $('bossBar').classList.add('hide'); }
    if (name === 'lobby') { $('bmClose').classList.remove('hide'); flying.splice(0).forEach(f => f.m.removeFromParent()); }
    if (name === 'lobby') enterLobby(prev === 'select');
    if (name === 'house') enterHouse();
    if (name === 'cut') enterCut();
    if (name === 'bunker') enterBunker(prev);
    if (name === 'outside') enterOutside();
    if ((!play || name === 'cut') && document.pointerLockElement) document.exitPointerLock();
    $('fade').classList.remove('on');
  }, 300);
}

// ════════ 시작 화면 ════════
$('nick').value = store.get('gir_nick', '');
$('btnStart').onclick = () => {
  const n = $('nick').value.trim().slice(0, 12);
  if (!n) { toast('닉네임을 입력해 주세요'); $('nick').focus(); return; }
  store.set('gir_nick', n); net.send({ t: 'r_me', ...myInfo() }); go('lobby');
};
$('nick').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnStart').click(); });
$('btnHow').onclick = () => $('how').classList.remove('hide');
$('howClose').onclick = () => $('how').classList.add('hide');

// ════════ 캐릭터 선택 ════════
let selIdx = 0;
const MAX = { hp: 250, inv: 10, dmg: 2, speed: 5.2, regen: 4 };
function statRow(label, value, ratio, text) { return `<div class="stat"><span>${label}</span><div class="bar2"><i style="width:${Math.round(ratio * 100)}%"></i></div><b>${text ?? value}</b></div>`; }
function renderInfo() {
  const c = CHARS[selIdx];
  $('selInfo').innerHTML = `<div class="en">${c.en}</div><h2>${c.name}</h2><span class="role">${c.role}</span><p>${c.trait}</p>` +
    statRow('HP', c.hp, c.hp / MAX.hp) + statRow('마나', c.mana, 1) + statRow('이동속도', c.speedLabel, c.speed / MAX.speed, c.speedLabel) +
    statRow('인벤토리', c.inv, c.inv / MAX.inv, c.inv + '칸') + statRow('데미지 배율', c.dmg, c.dmg / MAX.dmg, '×' + c.dmg) +
    statRow('마나 자동 회복', c.manaRegen, c.manaRegen / MAX.regen, c.manaRegen + '/초');
  [...$('cards').children].forEach((b, i) => b.classList.toggle('on', i === selIdx));
  scenes.select.setSelected(selIdx);
}
function buildSelect() {
  selIdx = Math.max(0, CHARS.findIndex(c => c.id === store.get('gir_char', 'junchi')));
  const box = $('cards'); box.innerHTML = '';
  CHARS.forEach((c, i) => {
    const b = document.createElement('button'); b.className = 'card';
    b.innerHTML = `<span class="dot" style="background:${c.color}"></span><b>${c.name}</b><small>${c.role}</small>`;
    b.onclick = () => { selIdx = i; renderInfo(); }; box.appendChild(b);
  });
  renderInfo();
}
$('selBack').onclick = () => go('lobby');
$('selGo').onclick = () => { store.set('gir_char', CHARS[selIdx].id); go('lobby'); };
let selDrag = null, selMoved = 0;
canvas.addEventListener('pointerdown', e => { if (cur === 'select') { selDrag = e.clientX; selMoved = 0; } });
addEventListener('pointermove', e => { if (cur === 'select' && selDrag !== null) { scenes.select.spin((e.clientX - selDrag) * 0.012); selMoved += Math.abs(e.clientX - selDrag); selDrag = e.clientX; } });
addEventListener('pointerup', () => { selDrag = null; });
canvas.addEventListener('click', e => {
  if (cur !== 'select' || selMoved > 6) return;
  const r = canvas.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(m, scenes.select.camera);
  const i = scenes.select.pick(rc.ray); if (i >= 0) { selIdx = i; renderInfo(); }
});

// ════════ 3D 안을 돌아다니는 공통 부분 (로비·집·벙커) ════════
const L = scenes.lobby, HS = scenes.house, BK = scenes.bunker, OS = scenes.outside;
const P = { x: 0, z: 7, y: 0, vy: 0, gnd: 0, face: Math.PI, ch: null, def: null, hp: 0, mp: 0, ct: 0, swing: 0, resting: false, moving: false, inv: [], bag: [], weapon: null, inBunker: false, dead: false, where: '' };
let zoneSel = 'town';
const cam = { yaw: 0, pitch: 0.38, dist: 4.2 };
const W = () => scenes[cur === 'cut' ? 'house' : cur]; // 지금 돌아다니는 세계
let arc = null;
// 머리 위 이름표 (캔버스 글자 → 스프라이트)
function nameTag(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.font = 'bold 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(250, g.measureText(text).width + 28);
  g.fillStyle = 'rgba(10,11,12,.72)'; g.fillRect(128 - w / 2, 10, w, 44);
  g.fillStyle = color; g.fillRect(128 - w / 2, 10, 5, 44);
  g.fillStyle = '#f2f4f0'; g.fillText(text, 131, 33);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sp.scale.set(1.1, 0.275, 1); return sp;
}
const CHAR_SCALE = 0.68; // 캐릭터를 작게 → 집·마당이 넉넉하게 느껴져요
function setChar(o, charId, nick) { // o: {ch, tag} 를 캐릭터/이름에 맞게 다시 만듦
  if (o.ch) o.ch.root.removeFromParent();
  o.ch = buildCharacter(charId); { const outer = new THREE.Group(); o.ch.root.scale.setScalar(CHAR_SCALE); outer.add(o.ch.root); o.ch.root = outer; o.ch.height *= CHAR_SCALE; } W().scene.add(o.ch.root);
  const d = charById(charId); o.tag = nameTag(nick, d.color); o.tag.position.y = o.ch.height + 0.3; o.ch.root.add(o.tag);
  o.charId = charId; o.nick = nick;
}
// 들고 있는 무기를 캐릭터 오른쪽에 붙여요
function showWeapon() {
  if (P.wMesh) P.wMesh.removeFromParent(); P.wMesh = null;
  if (!P.weapon || !P.ch) return;
  const piv = new THREE.Group(); piv.position.set(0.42 * CHAR_SCALE, P.ch.height * 0.45, 0.05); P.ch.root.add(piv);
  const m = makeItem(P.weapon); m.scale.setScalar(0.95 * CHAR_SCALE); m.rotation.x = -0.25; piv.add(m); P.wMesh = piv;
}
function moveCharsTo(world) { if (P.ch) world.scene.add(P.ch.root); for (const b of bots.values()) world.scene.add(b.ch.root); }
function freeSpot() {
  for (let k = 0; k < 60; k++) {
    let x, z;
    if (cur === 'outside') { const a = Math.random() * 6.28, d = 1.5 + Math.random() * 3; x = P.x + Math.cos(a) * d; z = P.z + Math.sin(a) * d; }
    else if (cur === 'bunker') { x = ROOM.x0 + 1 + Math.random() * (ROOM.x1 - ROOM.x0 - 2); z = ROOM.z0 + 1.2 + Math.random() * (ROOM.z1 - ROOM.z0 - 2); }
    else { const a = Math.random() * Math.PI * 2, d = 3.6 + Math.random() * (PLAZA.r - 5); x = Math.cos(a) * d; z = Math.sin(a) * d; }
    if (!W().blocked(x, z, 0.6)) return [x, z];
  }
  return [0, cur === 'bunker' ? 0 : 6];
}

// ════════ 로비 (분수 광장) ════════
function enterLobby(keep) {
  const id = store.get('gir_char', 'junchi'), nick = store.get('gir_nick', '주민');
  P.def = withLevel(charById(id)); setChar(P, id, nick); moveCharsTo(L); P.bag = []; P.weapon = null; showWeapon(); P.inBunker = false; P.dead = false;
  if (!keep) { P.x = (Math.random() - 0.5) * 5; P.z = 6.5 + Math.random() * 1.5; P.face = Math.PI; cam.yaw = 0; cam.pitch = 0.38; cam.dist = 3.4; }
  P.y = 0; P.vy = 0; P.ct = 0; P.inv = []; P.hp = P.def.hp; P.mp = P.def.mana; P.resting = false;
  if (!party.online && net.ok && net.ready2) { net.ready2 = false; party.reset(); party = createOnlineParty(partyOpts); $('verTag').textContent = 'VERSION 3D-2.0 · 🟢 온라인'; }
  if (party.online) net.send({ t: 'r_back' });
  party.refresh(); syncBots(party.state);
  for (const b of bots.values()) { [b.x, b.z] = freeSpot(); b.tx = b.x; b.tz = b.z; }
  toast(keep ? P.def.name + '(으)로 바꿨어요' : P.def.name + '(으)로 광장에 왔어요! 오른쪽에서 파티를 만들거나 바로 시작해 보세요');
}
// ── 파티: 온라인이면 진짜 사람, 서버에 못 붙으면 연습용 봇이 함께 다녀요
const myInfo = () => ({ nick: store.get('gir_nick', '주민'), charId: store.get('gir_char', 'junchi') });
const partyOpts = {
  me: myInfo,
  toast,
  onChange: (st, why) => { if (why === 'char') go('select'); else syncBots(st); },
  onDepart: o => { if (cur !== 'lobby' && cur !== 'select') return; runSeed = o && o.seed || null; runDeadline = runSeed ? performance.now() / 1000 + 0.7 + INTRO_END + PREP_TIME : 0; sharedS = null; L.openGate(2); toast('🚀 출발! 우리 집으로 가요'); setTimeout(() => go('house'), 700); },
};
let runSeed = null, runDeadline = 0, sharedS = null; // 온라인 파티 판: 같은 집 seed · 같은 마감 시각 · 받은 벙커 상태
let party = createParty(partyOpts);
$('verTag').textContent = 'VERSION 3D-2.0 · 🟡 서버 연결 중…';
// 서버에 처음 붙거나, 끊겼다가 다시 붙을 때마다 불려요 (Render 서버가 늦게 깨어나도 로비에 있으면 바로 온라인으로 바뀌어요)
net.on('ready', () => {
  $('verTag').textContent = 'VERSION 3D-2.0 · 🟢 온라인';
  if (cur !== 'start') net.send({ t: 'r_me', ...myInfo() });
  if (!party.online) {
    if (cur !== 'lobby' && cur !== 'start' && cur !== 'select') { $('verTag').textContent = 'VERSION 3D-2.0 · 🟢 온라인 (로비로 가면 온라인 파티)'; net.ready2 = true; return; }
    party.reset(); party = createOnlineParty(partyOpts); syncBots(null);
  }
  party.render(); if (cur === 'lobby') toast('🟢 온라인 광장에 연결됐어요!');
});
net.on('close', was => { if (was) { $('verTag').textContent = 'VERSION 3D-2.0 · 🟡 다시 연결하는 중…'; } party.onClose?.(was); });
connect(myInfo).then(ok => {
  if (!ok) { $('verTag').textContent = 'VERSION 3D-2.0 · 🟡 서버를 깨우는 중… (그동안 연습용 봇 파티)'; if (cur === 'lobby') toast('서버가 깨어나는 중이에요. 연결되면 자동으로 온라인으로 바뀌어요 (최대 1분)'); }
});
$('chatIn').addEventListener('keydown', e => {
  if (e.key === 'Enter') { party.chat(e.target.value); e.target.value = ''; e.target.blur(); }
  if (e.key === 'Escape') e.target.blur();
  e.stopPropagation();
});
// ── 온라인: 같은 장면에 있는 다른 사람(광장 사람들 · 출발한 파티원)을 보여 줘요
const scKey = () => cur === 'outside' ? 'outside:' + zoneSel : cur;
function syncPeers() {
  if (!party.online) return;
  const want = new Map();
  if (PLAY.includes(cur) && cur !== 'cut') for (const p of net.peers.values()) if (p.sc === scKey() && p.a !== 'hide') want.set('p:' + p.id, p);
  for (const [id, b] of bots) if (b.remote && !want.has(id)) { b.ch.root.removeFromParent(); bots.delete(id); }
  for (const [id, p] of want) {
    let b = bots.get(id); const nm = net.names[p.id] || ['주민', 'junchi'];
    if (!b) { b = { remote: true, x: p.x, z: p.z, y: p.y, face: p.f, inv: [] }; bots.set(id, b); }
    if (b.charId !== nm[1] || b.nick !== nm[0]) setChar(b, nm[1], nm[0]);
    b.nx = p.x; b.nz = p.z; b.ny = p.y; b.nf = p.f; b.anim = p.a;
  }
}
let posT = 0;
function sendPos(dt) {
  if (!party.online || !net.ok || (posT -= dt) > 0) return; posT = 0.1;
  const play = PLAY.includes(cur) && P.ch;
  net.send({ t: 'r_pos', x: P.x, y: P.y, z: P.z, f: P.face, sc: play ? scKey() : cur,
    a: !play || P.inBunker || P.dead && cur !== 'lobby' ? 'hide' : P.swing > 0 ? 'swing' : P.moving ? 'walk' : 'idle' });
}
const bots = new Map(); // id → {ch, tag, x, z, face, tx, tz, wait, moving, inv, ...}
function syncBots(st) {
  const want = new Map((st ? st.members : []).filter(m => !m.me && m.bot).map(m => [m.id, m]));
  for (const [id, b] of bots) if (!b.remote && !want.has(id)) { b.ch.root.removeFromParent(); bots.delete(id); }
  for (const [id, m] of want) {
    let b = bots.get(id);
    if (!b) { const [x, z] = freeSpot(); b = { x, z, y: 0, face: Math.random() * 6.28, tx: x, tz: z, wait: Math.random() * 2, inv: [] }; bots.set(id, b); }
    if (b.charId !== m.charId || b.nick !== m.nick) setChar(b, m.charId, m.nick);
  }
}
// 봇 한 걸음 (막히면 비켜 가기)
function botStep(b, tx, tz, dt, speedMul = 0.55) {
  const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz); if (d < 0.05) return true;
  const sp = Math.min(d, charById(b.charId).speed * speedMul * dt);
  let nx = b.x + dx / d * sp, nz = b.z + dz / d * sp, moved = false;
  const ok = (x, z) => !W().blocked(x, z, 0.3) && Math.hypot(x - P.x, z - P.z) > 0.6;
  if (ok(nx, nz)) { b.x = nx; b.z = nz; moved = true; }
  else if (ok(nx, b.z)) { b.x = nx; moved = true; } else if (ok(b.x, nz)) { b.z = nz; moved = true; }
  if (moved) { b.moving = true; let a = Math.atan2(dx, dz) - b.face; a = Math.atan2(Math.sin(a), Math.cos(a)); b.face += a * Math.min(1, dt * 8); b.stuck = 0; }
  else b.stuck = (b.stuck || 0) + dt;
  return d < 0.2;
}
function updateBots(t, dt) {
  syncPeers();
  let i = 0;
  for (const b of bots.values()) {
    i++; b.moving = false;
    if (b.remote) { // 온라인 사람: 서버에서 온 위치로 부드럽게
      const k = Math.min(1, dt * 12), dx = b.nx - b.x, dz = b.nz - b.z;
      if (Math.hypot(dx, dz) > 6) { b.x = b.nx; b.z = b.nz; } else { b.x += dx * k; b.z += dz * k; }
      b.y += (b.ny - b.y) * k; let a = b.nf - b.face; a = Math.atan2(Math.sin(a), Math.cos(a)); b.face += a * k;
      b.moving = b.anim === 'walk';
      b.ch.root.position.set(b.x, b.y || 0, b.z); b.ch.root.rotation.y = b.face;
      b.ch.animate(t + i * 1.7, b.anim === 'swing' ? 'swing' : b.moving ? 'walk' : 'idle', b.anim === 'swing' ? (t * 2.6) % 1 : 0);
      continue;
    }
    if (cur === 'house') { if (!introOn) houseBot(b, t, dt); }
    else if (cur === 'outside') outsideBot(b, t, dt);
    else if (b.wait > 0) b.wait -= dt;
    else if (botStep(b, b.tx, b.tz, dt) || (b.stuck || 0) > 0.6) { b.wait = 1.5 + Math.random() * 4; [b.tx, b.tz] = freeSpot(); b.stuck = 0; }
    b.ch.root.position.set(b.x, b.y || 0, b.z); b.ch.root.rotation.y = b.face;
    b.ch.animate(t + i * 1.7, b.moving ? 'walk' : 'idle');
  }
}
const HUDC = {};
function updateHud() {
  const set = (id, v, max, txt) => { const k = Math.max(0, Math.min(100, v / max * 100)).toFixed(1); if (HUDC[id] === k + txt) return; HUDC[id] = k + txt; $(id).querySelector('i').style.width = k + '%'; $(id).querySelector('b').textContent = txt; };
  set('gHp', P.hp, P.def.hp, Math.round(P.hp) + '/' + P.def.hp); set('gMp', P.mp, P.def.mana, Math.floor(P.mp) + '/' + P.def.mana); set('gCt', P.ct, 100, Math.round(P.ct) + '%');
  set('gXp', LV.xp, XPN(LV.lv), LV.xp + '/' + XPN(LV.lv));
  const face = { junchi: '🐟', gtong: '🗑', energy: '⚡', dorag: '🍪' }[P.def.id] || '🙂', lv = 'Lv.' + LV.lv, nm = store.get('gir_nick', '주민') + ' · ' + P.def.name;
  if (HUDC.f !== face + lv + nm) { HUDC.f = face + lv + nm; $('hFace').textContent = face; $('hLv').textContent = lv; $('hName').textContent = nm; }
  const q = (cur === 'bunker' || cur === 'outside') && surv.S.day ? surv.quest : null, qt = q ? `📜 ${surv.S.day}일차 임무: ${q.t}${q.done ? ' ✔' : ''}` : cur === 'house' ? '📜 60초 안에 물자를 챙겨 마당의 벙커 해치로!' : '';
  if (HUDC.q !== qt) { HUDC.q = qt; $('hQuest').textContent = qt; $('hQuest').classList.toggle('hide', !qt); $('hQuest').classList.toggle('done', !!(q && q.done)); }
  // 보스 체력 바
  const B = cur === 'outside' && OS.boss && !OS.boss.dead && OS.boss.seen ? OS.boss : null;
  $('bossBar').classList.toggle('hide', !B);
  if (B) { const bk = B.F.name + B.hp; if (HUDC.b !== bk) { HUDC.b = bk; $('bossName').textContent = `${B.F.emoji} ${B.F.name}`; $('bossTitle').textContent = B.F.title || ''; $('bossHp').style.width = Math.max(0, B.hp / B.max * 100) + '%'; $('bossHpT').textContent = `${Math.max(0, Math.ceil(B.hp))} / ${B.max}`; $('bossBar').classList.toggle('rage', !!B.raged); } }
}
function gainXP(n, why) {
  if (!n) return; LV.xp += Math.round(n); pop(`+${Math.round(n)} XP` + (why ? ' ' + why : ''));
  while (LV.xp >= XPN(LV.lv)) {
    LV.xp -= XPN(LV.lv); LV.lv++;
    const base = P.def.base || charById(P.def.id), hpR = P.hp / P.def.hp; P.def = withLevel(base); P.hp = Math.min(P.def.hp, Math.max(P.hp, Math.round(P.def.hp * Math.max(hpR, 0.5)))); P.mp = P.def.mana;
    const d = $('lvup'); d.innerHTML = `LEVEL UP! Lv.${LV.lv}<small>HP ${P.def.hp} · 마나 ${P.def.mana} · 공격력 ×${P.def.dmg}</small>`; d.classList.remove('hide'); d.style.animation = 'none'; void d.offsetWidth; d.style.animation = '';
    clearTimeout(gainXP.t); gainXP.t = setTimeout(() => d.classList.add('hide'), 1900);
  }
  store.set('gir_lv', LV.lv); store.set('gir_xp', LV.xp);
}
// ── 대사 말풍선 (차례대로 보여 줘요)
const TALKW = { junchi: ['🐟', '준치', '#8fb3d1'], gtong: ['🗑', '건우통', '#c5d3de'], energy: ['⚡', '에너지원', '#46a8ff'], dorag: ['🍪', '도라지 과자맨', '#e0562a'], radio: ['📻', '구조 본부', '#7dff5a'], hippo: ['🦛', 'Hippoe', '#e89bb0'], pig: ['🐷', 'Pigge', '#d66a8a'], doge: ['🐶', 'Doge 대장', '#e8e0c8'], news: ['📺', '앵커 준치', '#ffc83d'] };
let talkQ = [], talkT = 0;
function say(lines, now) { if (now) talkQ = []; talkQ.push(...lines); if (now || talkT <= 0) talkT = 0.001; }
function updateTalk(dt) {
  if (talkT <= 0) return; talkT -= dt; if (talkT > 0) return;
  const l = talkQ.shift(); if (!l) { $('talk').classList.add('hide'); talkT = 0; return; }
  const [e, n, c] = TALKW[l[0]] || ['💬', l[0], '#fff']; $('talkFace').textContent = e; $('talkFace').style.borderColor = c; $('talkWho').textContent = n; $('talkWho').style.color = c; $('talkText').textContent = l[1];
  const el = $('talk'); el.classList.remove('hide'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; talkT = Math.min(5, 1.6 + l[1].length * 0.06);
}

// ════════ 우리 집: 60초 동안 아이템 챙겨 벙커 해치에 던져 넣기 ════════
const PREP_TIME = 60;
let prepLeft = 0, introOn = false;
function enterHouse() {
  HS.reset(shared() ? runSeed : null); moveCharsTo(HS);
  P.x = 0; P.z = 4.6; P.y = 0; P.gnd = 0; P.vy = 0; P.face = Math.PI; P.inv = []; P.bag = []; P.weapon = null; showWeapon(); P.resting = false; P.hp = P.def.hp; P.mp = P.def.mana; P.ct = 0;
  P.inBunker = false; P.dead = false; P.ch.root.visible = true;
  cam.yaw = 0; cam.pitch = 0.45; cam.dist = 4;
  let k = 0; for (const b of bots.values()) { k++; b.x = (k - 2) * 1.2; b.z = 6.2; b.y = 0; b.face = Math.PI; b.inv = []; b.task = null; b.think = 0.5 + k * 0.4; b.inBunker = false; b.ch.root.visible = true; }
  prepLeft = PREP_TIME; renderInv();
  $('timerLbl').textContent = '🕳 벙커에 넣은 아이템';
  HS.onStash = (it, ok) => { const i = HS.items.indexOf(it); if (ok) { $('stashN').textContent = HS.stashed.length; pop('+1 ' + ITEMS[it.id].emoji); ev({ k: 'stash', i, id: it.id }); } else ev({ k: 'drop', i, x: it.x, y: it.y, z: it.z }); };
  $('stashN').textContent = '0';
  playIntro(() => toast(shared() ? '⏱ 파티원과 같은 집이에요! 누가 주운 건 사라지고, 해치에 넣은 건 모두의 벙커로 가요 (🗺 지도는 1층 거실 탁자 위)' : '⏱ 60초! 챙길 걸 챙기고 마당의 벙커 해치로 직접 들어가세요 (🗺 지도는 1층 거실 탁자 위!)'));
}
// ── 첫 시작: GWN 건우뉴스 긴급 속보 — 외계인 침공 3D 컷씬
const INTRO = [ // [시작 시각, 태그, 자막]
  [0, '🔴 긴급 속보', '평화롭던 오후 3시, <b>건우시</b>의 한 주택가…'],
  [3.6, '🔴 긴급 속보', '지금 하늘을 보십시오! 정체불명의 <b>거대 비행체</b>가 나타났습니다!'],
  [8.6, '📡 현장 연결', '모선을 따라 소형 UFO 수십 대가 주택가 상공을 에워싸고 있습니다'],
  [10.8, '⚠ 상륙 확인', '빛줄기를 타고 내려오는 것은… <b>🐶 Doge</b>와 <b>🐍 Snache</b>! 건우대전쟁 이후 처음입니다!'],
  [15.2, '📢 정부 발표', '모든 주민은 즉시 <b>지하 벙커로 대피</b>하십시오. 곧 대규모 폭격이 시작됩니다!'],
  [17.6, '🏃 생존 수칙', '<b>60초 안에</b> 필요한 걸 챙겨 <b>직접 벙커로 들어가세요.</b> 지도와 무기도 잊지 마세요!'],
];
const INTRO_END = 21.5;
let introDone = null, introCap = -1;
function playIntro(done) {
  introOn = true; introDone = done; introCap = -1; HS.startIntro();
  $('intro').classList.remove('hide'); $('scr-lobby').classList.add('intro'); drawNewsTV();
  if (document.pointerLockElement) document.exitPointerLock();
  $('introSkip').onclick = endIntro;
}
function endIntro() {
  if (!introOn) return; introOn = false; HS.endIntro();
  $('intro').classList.add('hide'); $('scr-lobby').classList.remove('intro');
  const d = introDone; introDone = null; d?.();
}
function updateIntro(dt) {
  const r = HS.introUpdate(dt, HS.camera);
  let k = 0; for (let i = 0; i < INTRO.length; i++) if (r.T >= INTRO[i][0]) k = i;
  if (k !== introCap) {
    introCap = k; $('introTag').textContent = INTRO[k][1]; const tx = $('introText'); tx.innerHTML = INTRO[k][2];
    tx.classList.remove('type'); void tx.offsetWidth; tx.classList.add('type');
  }
  $('intro').classList.toggle('alarm', r.T > 3.6 && r.T < 15.2);
  if (r.flash) { const f = $('introFlash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  $('introClock').textContent = '15:0' + Math.min(9, Math.floor(r.T / 2.5)) + ' LIVE';
  if (r.T >= INTRO_END) endIntro();
}
// 뉴스 화면: 앵커 준치 + 현장 화면의 Doge·Snache를 원작 도트로 그려요
const SPR = {
  FISH: ["......KKKKKKKK", "....KKBBBBBBBBKK", "K..KBBBBBBBBBBBBKK", "KK.KBBBBBBBBBBBBBBKK", "KKKKSSSSSSSSSSSSSSEPKK", "KKKKSSSSSSSSSSSSSSSSSK", ".KKKLLLLLLLLLLLLLLLLKK", "..K.KLLLLLLLLLLLLLLKK", "....KKLLLLLLLLLLKK", "......KKKKKKKKKK"],
  DOG: ["..........KK..", ".........KAK..", "....KKKKKKAAK.", "...KHHCCCCCCK.", "..KHCCCCCEPCKK", "..KCCCCCCCCCWK", "KKKCCCCCCCCKPK", "KCKCCCCCCCCCK.", ".KCCCCDDCCCK..", "..KCCCCCCCCK..", "..KCDKKKKDCK..", "..KKK....KKK.."],
  SNAKE: ["..........KKKK..", ".........KCCEPK.", "........KCCCCCWK", "........KCCKKKKR", "..KKKK..KCCK...R", ".KCHHCK.KCCK....", "KCCAACCKKCCK....", "KCCKKCCCCCK.....", "KDCK.KDDDK......", ".KK...KKK......."],
};
function drawSpr(g, grid, pal, x0, y0, px, flip) {
  grid.forEach((row, j) => [...row].forEach((c, i) => { if (c === '.' || !pal[c]) return; g.fillStyle = pal[c]; g.fillRect(x0 + (flip ? row.length - 1 - i : i) * px, y0 + j * px, px, px); }));
}
function drawNewsTV() {
  const c = document.createElement('canvas'); c.width = 480; c.height = 270; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const base = { K: '#1b2430', E: '#ffffff', P: '#101010', W: '#ffffff', R: '#e0402a' };
  // 스튜디오
  g.fillStyle = '#1d3a5c'; g.fillRect(0, 0, 480, 270); g.fillStyle = '#142943'; for (let k = 0; k < 8; k++) g.fillRect(k * 64, 0, 30, 180);
  g.fillStyle = '#c77b45'; g.fillRect(0, 190, 250, 80); g.fillStyle = '#a0683a'; g.fillRect(0, 190, 250, 8);
  drawSpr(g, SPR.FISH, { ...base, B: '#5f7f99', S: '#c5d3de', L: '#eef3f7' }, 40, 118, 7, false);
  g.fillStyle = '#ffc83d'; g.fillRect(14, 200, 120, 26); g.fillStyle = '#3a2100'; g.font = 'bold 15px system-ui'; g.fillText('앵커 준치', 30, 218);
  // 현장 화면
  g.fillStyle = '#ffc83d'; g.fillRect(258, 18, 210, 158); const sky = g.createLinearGradient(0, 22, 0, 172); sky.addColorStop(0, '#ff8a5a'); sky.addColorStop(1, '#ffd27a'); g.fillStyle = sky; g.fillRect(262, 22, 202, 150);
  g.fillStyle = '#8fd46a'; g.fillRect(262, 140, 202, 32);
  g.fillStyle = '#9aa4b4'; g.fillRect(320, 40, 90, 12); g.fillStyle = '#9dffb0'; g.fillRect(345, 30, 40, 12); g.fillStyle = 'rgba(125,255,90,.45)'; g.beginPath(); g.moveTo(340, 52); g.lineTo(390, 52); g.lineTo(420, 140); g.lineTo(310, 140); g.fill();
  drawSpr(g, SPR.DOG, { ...base, C: '#e8e0c8', A: '#b08a4a', D: '#a29c8c', H: '#f1ecdd' }, 278, 104, 4, false);
  drawSpr(g, SPR.SNAKE, { ...base, C: '#6aa84f', A: '#e6e29a', D: '#4a7637', H: '#97c284' }, 392, 116, 4, true);
  g.fillStyle = '#e0402a'; g.fillRect(262, 22, 56, 18); g.fillStyle = '#fff'; g.font = 'bold 12px system-ui'; g.fillText('● LIVE', 268, 36);
  g.fillStyle = '#fff'; g.font = 'bold 13px system-ui'; g.fillText('건우시 상공 · 현장', 300, 192);
  $('newsImg').src = c.toDataURL();
}
function bagIds() { return cur === 'house' ? P.inv.map(it => it.id) : P.bag; }
function renderInv() {
  const n = P.def.inv, list = bagIds();
  const w = P.weapon ? `<span class="slot2 wslot on" title="${ITEMS[P.weapon].name} ×${ITEMS[P.weapon].weapon.mul}">${ITEMS[P.weapon].emoji}</span>` : '<span class="slot2 wslot" title="무기 없음">🗡</span>';
  $('inv').innerHTML = w + Array.from({ length: n }, (_, i) => { const id = list[i]; return `<span class="slot2 ${id ? 'on' : ''}" data-i="${i}" title="${id ? ITEMS[id].name + (USE[id] && cur !== 'house' ? ' (클릭·' + (i + 1) + ' 키로 사용)' : '') : ''}">${id ? ITEMS[id].emoji : ''}${id && i < 9 ? `<i>${i + 1}</i>` : ''}</span>`; }).join('') + `<b>${list.length}/${n}</b>`;
  $('inv').querySelectorAll('[data-i]').forEach(el => el.onclick = () => useSlot(+el.dataset.i));
}
function useSlot(i) { // 가방 칸 아이템 바로 쓰기 (벙커·탐사)
  if (cur === 'house') return; const id = P.bag[i]; if (!id) return;
  if (ITEMS[id].weapon) { P.bag.splice(i, 1); if (P.weapon) P.bag.push(P.weapon); P.weapon = id; showWeapon(); toast(`${ITEMS[id].emoji} ${ITEMS[id].name} 장착!`); renderInv(); return; }
  if (!USE[id]) { toast(`${ITEMS[id].emoji} ${ITEMS[id].name} — 벙커 제작대에서 써요`); return; }
  P.where = cur; surv.useItem(id, 'bag'); renderInv();
}
function pop(text) { const d = document.createElement('div'); d.className = 'pop'; d.textContent = text; $('scr-lobby').appendChild(d); setTimeout(() => d.remove(), 900); }
function nearestItem(x, z, r = 1.3, y = 0) {
  let best = null, bd = r;
  for (const it of HS.items) { if (it.state !== 'ground' || Math.abs(it.y - y) > 1.3) continue; const d = Math.hypot(it.x - x, it.z - z); if (d < bd) { bd = d; best = it; } }
  return best;
}
const nearHatch = (x, z) => Math.hypot(x - HATCH.x, z - HATCH.z) < 1.9;
function equipOut(id, onFull) { // 무기 줍기: 빈손이면 바로 장착, 더 좋으면 바꿔 들기
  const w = ITEMS[id].weapon;
  if (!P.weapon) { P.weapon = id; showWeapon(); toast(`${ITEMS[id].emoji} ${ITEMS[id].name} 장착! (데미지 ×${w.mul})`); return true; }
  if (w.mul > ITEMS[P.weapon].weapon.mul) { const old = P.weapon; P.weapon = id; showWeapon(); toast(`${ITEMS[id].emoji} ${ITEMS[id].name}(으)로 바꿔 들었어요`); return onFull(old); }
  return onFull(id);
}
function houseInteract() {
  if (P.inBunker) { P.inBunker = false; P.ch.root.visible = true; P.x = HATCH.x - 1.6; P.z = HATCH.z; P.y = 0; toast('다시 밖으로 나왔어요! 시간 안에 꼭 돌아가요'); return; }
  if (nearHatch(P.x, P.z) && P.y < 0.5) { P.inBunker = true; P.ch.root.visible = false; toast(`🕳 벙커에 들어왔어요! 가방의 ${P.inv.length}개도 함께 — 남은 시간 동안 기다려요 (E: 다시 나가기)`); return; }
  const it = nearestItem(P.x, P.z, 1.3, P.y);
  if (!it) return;
  const W = ITEMS[it.id].weapon;
  if (W && (!P.weapon || W.mul > ITEMS[P.weapon].weapon.mul)) { // 더 센 무기는 바로 손에
    if (P.weaponObj) { const o = P.weaponObj; if (P.inv.length < P.def.inv) { o.state = 'held'; P.inv.push(o); } else { o.state = 'ground'; o.x = P.x; o.z = P.z; o.y = P.y; o.lv = levelOf(P.y); o.mesh.visible = true; o.mesh.position.set(P.x, P.y, P.z); ev({ k: 'drop', i: HS.items.indexOf(o), x: o.x, y: o.y, z: o.z }); } }
    it.state = 'equipped'; it.mesh.visible = false; P.weaponObj = it; P.weapon = it.id; showWeapon(); renderInv(); ev({ k: 'take', i: HS.items.indexOf(it) });
    toast(`${ITEMS[it.id].emoji} ${ITEMS[it.id].name} 장착! (데미지 ×${W.mul})`); return;
  }
  if (P.inv.length >= P.def.inv) { toast(`가방이 꽉 찼어요 (${P.def.inv}칸) — 벙커로 들어가거나 Q로 해치에 던지세요`); return; }
  it.state = 'held'; it.mesh.visible = false; it.by = 'me'; P.inv.push(it); renderInv(); ev({ k: 'take', i: HS.items.indexOf(it) });
  if (it.id === 'map') toast('🗺 건우시 지도를 찾았어요! 벙커에 가져가면 탐사 지역을 고를 수 있어요');
}
function dumpAll(who, list) { // 해치 앞: 들고 있는 것 모두 퐁당
  list.splice(0).forEach((it, i) => setTimeout(() => HS.throwTo(it, who.x, 1.0 + i * 0.05, who.z, HATCH.x + (Math.random() - 0.5) * 0.4, HATCH.z + (Math.random() - 0.5) * 0.4, 0.55), i * 110));
}
function throwOne() { // Q·좌클릭: 바라보는 쪽으로 포물선 던지기
  if (P.inBunker) return;
  const it = P.inv.pop(); if (!it) { toast('던질 아이템이 없어요'); return; }
  const dx = Math.sin(P.face), dz = Math.cos(P.face);
  HS.throwItem(it, P.x + dx * 0.4, 1.1 + P.y, P.z + dz * 0.4, dx * 5.2, 4.6, dz * 5.2); renderInv();
}
function houseBot(b, t, dt) { // 봇: 1층 아이템 → 줍기 → 해치에 퐁당 → 끝날 즈음 벙커로
  if (b.inBunker) return;
  const cap = Math.min(3, charById(b.charId).inv);
  if (b.think > 0) { b.think -= dt; return; }
  if (prepLeft < 8 && !(b.task && b.task.enter)) b.task = { hatch: true, enter: true };
  if (!b.task || (b.task.item && b.task.item.state !== 'ground')) {
    if (b.inv.length >= cap || (b.inv.length && !HS.items.some(it => it.state === 'ground' && !it.lv))) b.task = { hatch: true };
    else {
      const free = HS.items.filter(it => it.state === 'ground' && !it.lv && !ITEMS[it.id].weapon && it.id !== 'map' && ![...bots.values()].some(o => o !== b && o.task && o.task.item === it));
      free.sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
      b.task = free[0] ? { item: free[0] } : null;
      if (!b.task) return;
    }
  }
  const tx = b.task.hatch ? HATCH.x : b.task.item.x, tz = b.task.hatch ? HATCH.z + 1.3 : b.task.item.z;
  const [wx, wz] = HS.waypoint(b.x, b.z, tx, tz);
  botStep(b, wx, wz, dt, 0.8);
  if ((b.stuck || 0) > 0.7) { b.x += (Math.random() - 0.5) * 0.3; b.z += (Math.random() - 0.5) * 0.3; b.stuck = 0; if (!b.task.enter) b.task = null; }
  if (b.task && b.task.hatch && Math.hypot(b.x - HATCH.x, b.z - HATCH.z) < 1.7) {
    dumpAll(b, b.inv);
    if (b.task.enter) { b.inBunker = true; b.ch.root.visible = false; }
    b.task = null; b.think = 0.3;
  }
  else if (b.task && b.task.item && Math.hypot(b.task.item.x - b.x, b.task.item.z - b.z) < 1.3) { const it = b.task.item; it.state = 'held'; it.mesh.visible = false; b.inv.push(it); b.task = null; b.think = 0.25; }
}
$('btnEvac').onclick = () => { if (cur !== 'house') return; if (P.inBunker) prepLeft = Math.min(prepLeft, 0.01); else toast('먼저 마당의 벙커 해치로 들어가세요! (E)'); };

// ════════ 외계인 습격 컷씬 ════════
let cutT = 0, cutShown = '';
function enterCut() {
  // 벙커에 들어간 사람만 살아남아요. 가방에 든 것은 그대로 들고 들어가요.
  P.dead = !P.inBunker;
  if (P.dead) { for (const it of P.inv) { it.state = 'ground'; it.x = P.x; it.z = P.z; it.y = P.y; it.mesh.visible = true; it.mesh.position.set(P.x, P.y, P.z); } P.inv = []; P.weapon = null; }
  P.bag = P.inv.map(it => it.id); P.inv = [];
  for (const b of bots.values()) { if (!b.inBunker) for (const it of b.inv) { it.state = 'ground'; it.x = b.x; it.z = b.z; it.y = 0; it.mesh.visible = true; it.mesh.position.set(b.x, 0, b.z); } b.inv = []; b.ch.root.visible = false; }
  P.ch.root.visible = false;
  HS.startCutscene(); cutT = 0; cutShown = '';
  for (const it of HS.items) if (it.state === 'flying' && Math.hypot(it.x - HATCH.x, it.z - HATCH.z) < 3) { it.state = 'stashed'; it.mesh.visible = false; HS.stashed.push(it.id); ev({ k: 'stash', i: HS.items.indexOf(it), id: it.id }); }
}
function cutText(html, cls = '') { if (cutShown === html) return; cutShown = html; $('cutText').className = cls; $('cutText').innerHTML = html; }
function updateCut(t, dt) {
  HS.update(t, dt); cutT = HS.cutUpdate(dt, HS.camera);
  const n = HS.stashed.length;
  if (cutT < 1.6) cutText(P.dead ? '😱 벙커에 들어가지 못했어요!<small>해치가 닫혀요…</small>' : '🕳 벙커 해치가 닫혀요!<small>모두 숨죽여요…</small>');
  else if (cutT < 3.8) cutText('⚠ 외계인 습격!', 'alert');
  else if (cutT < 9.5) cutText('');
  else cutText(P.dead ? '💀 밖에 남아 있던 모든 것이 사라졌어요' : `벙커 안의 것만 무사했어요<small>보관함 ${n}개 · 가방 ${P.bag.length}개</small>`);
  if (cutT > 12.5) endCut();
}
function endCut() {
  if (cur !== 'cut') return;
  if (!P.dead) return go('bunker');
  cur = 'cutover'; // 게임 오버: 다시 로비로
  surv.modal('💀 게임 오버', `<p><b>시간 안에 벙커로 들어가지 못했어요.</b></p><p class="fnote">아이템을 챙기는 것도 중요하지만, 60초 안에 마당의 해치로 <b>직접 들어가야</b> 살 수 있어요!</p><button id="bmOver" class="primary">로비로 돌아가기</button>`, () => $('bmOver').onclick = () => { surv.close(); go('lobby'); });
}
$('btnSkip').onclick = () => endCut();

// ════════ 벙커 ════════
function enterBunker(prev) {
  P.inBunker = false; P.dead = false; // 벙커 안에서는 다시 자유롭게 움직여요
  moveCharsTo(BK); P.ch.root.visible = true; for (const b of bots.values()) b.ch.root.visible = true;
  if (prev === 'outside') { // 탐사에서 돌아옴: 사다리 아래에 내려와요
    P.x = 0; P.z = 1.6; P.y = 0; P.vy = 0; P.face = Math.PI; cam.yaw = 0; cam.pitch = 0.35; cam.dist = 3.6;
    for (const b of bots.values()) { [b.x, b.z] = freeSpot(); b.tx = b.x; b.tz = b.z; b.y = 0; b.wait = 1; b.inv = []; }
    surv.refresh(); renderInv(); return;
  }
  surv.start(HS.stashed, shared() && sharedS && sharedS.run === runSeed ? sharedS.s : null); renderInv();
  P.x = 0; P.z = 1.6; P.y = 0; P.vy = 0; P.face = Math.PI; cam.yaw = 0; cam.pitch = 0.35; cam.dist = 3.6;
  for (const b of bots.values()) { [b.x, b.z] = freeSpot(); b.tx = b.x; b.tz = b.z; b.y = 0; b.wait = 1; }
  P.ct = 18; // 밖의 오염이 조금 묻었어요
  prologue = true; showSummary();
}
const surv = createSurvival({ toast, P, bunker: BK, crew: () => party.state ? party.state.members.length : 1, onWin: () => go('lobby'), onBag: () => { renderInv(); showWeapon(); },
  onQuest: (q, xp) => gainXP(xp, q ? '임무' : ''), story: d => d === 'end' ? ending(surv.S.flags) : dayStory(d),
  onShare: s => { if (cur === 'bunker' || cur === 'outside') ev({ k: 'S', s, run: runSeed }); } });
// ── 온라인 파티 공유: 같은 집(같은 seed) · 아이템 줍기/던져 넣기 · 벙커 보관함·생존 상태
function shared() { return !!(party.online && party.state && runSeed); }
function ev(o) { if (shared()) net.send({ t: 'r_ev', ...o }); }
net.on('r_ev', o => {
  if (!shared()) return;
  const it = Number.isInteger(o.i) ? HS.items[o.i] : null;
  if (o.k === 'take' && it && (it.state === 'ground' || it.state === 'flying')) { it.state = 'remote'; it.mesh.visible = false; }
  else if (o.k === 'drop' && it && it.state !== 'held' && it.state !== 'equipped') { it.state = 'ground'; it.x = o.x; it.y = o.y; it.z = o.z; it.lv = levelOf(o.y); it.mesh.visible = true; it.mesh.position.set(o.x, o.y, o.z); }
  else if (o.k === 'stash' && it && it.state !== 'stashed') {
    it.state = 'stashed'; it.mesh.visible = false; HS.stashed.push(o.id);
    if (cur === 'house') { $('stashN').textContent = HS.stashed.length; pop('🤝 +1 ' + ITEMS[o.id].emoji); }
    else if (cur === 'bunker' || cur === 'outside') surv.addLoot([o.id]);
  }
  else if (o.k === 'S' && o.run === runSeed) { sharedS = { run: o.run, s: o.s }; if (cur === 'bunker' || cur === 'outside') surv.applyShared(o.s); }
});
function showSummary() {
  const chips = list => { const counts = {}; list.forEach(id => { counts[id] = (counts[id] || 0) + 1; }); return Object.entries(counts).map(([id, c]) => `<span class="sitem">${ITEMS[id].emoji} ${ITEMS[id].name} <b>×${c}</b></span>`).join(''); };
  const list = HS.stashed, all = list.length + P.bag.length;
  $('sumList').innerHTML = (all ? `<p class="fnote">📦 보관함</p>${chips(list) || '-'}<p class="fnote">🎒 내 가방</p>${chips(P.bag) || '-'}` : '<p class="fnote">아무것도 챙기지 못했어요. 다음엔 더 빨리 움직여 봐요!</p>') +
    (P.weapon ? `<p class="fnote">🗡 무기: ${ITEMS[P.weapon].emoji} ${ITEMS[P.weapon].name}</p>` : '') + (surv.count('map') ? '<p class="fnote">🗺 지도를 챙겼어요! 탐사 지역을 고를 수 있어요</p>' : '');
  $('sumTitle').textContent = `벙커에 무사히 도착! 챙긴 아이템 ${all}개`;
  $('sumNext').innerHTML = '이제 벙커에서 <b>7일</b>을 버텨야 해요. 보관함 📦·발전기 ⚡·제작대 🛠·침대 🛏를 <kbd>E</kbd>로 써 보세요.';
  $('summary').classList.remove('hide');
}
let prologue = false;
$('sumClose').onclick = () => {
  $('summary').classList.add('hide');
  if (prologue && cur === 'bunker') { prologue = false; surv.modal('📖 프롤로그 — 7일의 시작', talk(PROLOGUE) + surv.questHtml() + '<button id="bmPro" class="primary">버텨 보자!</button>', () => $('bmPro').onclick = () => surv.close()); }
};

// ════════ 벙커 밖 탐사 (시간 제한 없음) ════════
let exploreOver = false, hurtT = 0, exploreGot = 0;
function enterOutside() {
  OS.reset(surv.S.day, zoneSel); moveCharsTo(OS);
  P.x = 0; P.z = 1.8; P.y = 0; P.gnd = 0; P.vy = 0; P.face = Math.PI; P.resting = false;
  cam.yaw = 0; cam.pitch = 0.42; cam.dist = 4;
  let k = 0; for (const b of bots.values()) { k++; const a = k * 2.1; b.x = Math.cos(a) * 1.8; b.z = Math.sin(a) * 1.8; b.y = 0; b.inv = []; b.task = null; b.think = 0.6 + k * 0.3; b.ch.root.visible = true; }
  exploreOver = false; exploreGot = 0;
  $('timerLbl').textContent = ZONES[zoneSel].name + ' · 🎒 이번에 챙긴 것'; $('stashN').textContent = '0'; renderInv();
  toast(`${ZONES[zoneSel].name}에 왔어요! 노란 빛기둥에 아이템이 있어요. ⚠ 탐사 중에 쓰러지면 그대로 죽어요!` + (OS.boss ? ` 보스 ${OS.boss.F.emoji} ${OS.boss.F.name}이(가) 있어요` : ''));
  $('bossBar').classList.add('hide'); if (OS.boss) OS.boss.kind = ZONES[zoneSel].boss;
  const me = P.def.id; say((ZONE_LINES[zoneSel] || []).map(([w, t], i) => [i === 0 && TALKW[me] ? me : w, t]), true);
}
const lootCount = () => exploreGot + [...bots.values()].reduce((n, b) => n + b.inv.length, 0);
function nearestLoot(x, z, r = 1.3) { let best = null, bd = r; for (const it of OS.loot) { if (it.state !== 'ground') continue; const d = Math.hypot(it.x - x, it.z - z); if (d < bd) { bd = d; best = it; } } return best; }
function outsideInteract() {
  if (Math.hypot(P.x, P.z) < 1.9) return finishExplore('home');
  const it = nearestLoot(P.x, P.z); if (!it) return;
  const W = ITEMS[it.id].weapon;
  if (W && (!P.weapon || W.mul > ITEMS[P.weapon].weapon.mul)) {
    if (P.weapon) { if (P.bag.length < P.def.inv) P.bag.push(P.weapon); else OS.drop(P.weapon, P.x + 0.6, P.z); }
    OS.take(it); P.weapon = it.id; showWeapon(); renderInv(); toast(`${ITEMS[it.id].emoji} ${ITEMS[it.id].name} 장착! (데미지 ×${W.mul})`); return;
  }
  if (P.bag.length >= P.def.inv) { toast(`가방이 꽉 찼어요 (${P.def.inv}칸) — 숫자키로 먹거나, 벙커로 돌아가 보관하세요`); return; }
  OS.take(it); P.bag.push(it.id); exploreGot++; renderInv(); $('stashN').textContent = lootCount(); pop('+1 ' + ITEMS[it.id].emoji);
  if (it.id === 'map') toast('🗺 지도를 주웠어요! 이제 다른 지역도 갈 수 있어요');
}
function finishExplore(why) { // home: 무사 귀환 · down: 쓰러짐
  if (exploreOver) return; exploreOver = true;
  const theirs = [...bots.values()].flatMap(b => b.inv.map(it => it.id));
  let lost = 0;
  if (why === 'down') { lost = P.bag.length; P.bag = []; P.hp = Math.round(P.def.hp * 0.3); }
  if (why === 'home') { surv.flag('explore'); gainXP(15 + exploreGot * 3, '귀환'); } $('bossBar').classList.add('hide');
  for (const b of bots.values()) b.inv = [];
  surv.addLoot(theirs); go('bunker');
  const chips = list => { const c = {}; list.forEach(id => { c[id] = (c[id] || 0) + 1; }); return Object.entries(c).map(([id, n]) => `<span class="sitem">${ITEMS[id].emoji} ${ITEMS[id].name} <b>×${n}</b></span>`).join(''); };
  const head = why === 'home' ? '🕳 무사히 벙커로 돌아왔어요!' : '💀 쓰러져서 동료들이 끌고 왔어요';
  setTimeout(() => surv.modal('🎒 탐사 결과', `<p><b>${head}</b></p>` +
    (why === 'down' ? `<p class="fnote">가방에 든 아이템 ${lost}개를 잃었어요. HP ${P.hp}</p>` : `<p class="fnote">🎒 내 가방 (${P.bag.length}/${P.def.inv})</p><div class="sumlist">${chips(P.bag) || '-'}</div>`) +
    (theirs.length ? `<p class="fnote">🤝 동료들이 가져와 보관함에 넣은 것</p><div class="sumlist">${chips(theirs)}</div>` : '') +
    '<p class="fnote">📦 보관함에서 가방 ↔ 보관함으로 옮길 수 있어요. 오늘 밤 잘 버텨 봐요!</p>'), 400);
}
function bossDeath(a) { // 탐사 중에 쓰러지면 아무도 데려올 수 없어요 — 그대로 죽음, 이번 판 끝
  if (exploreOver) return; exploreOver = true; P.bag = []; P.weapon = null; showWeapon(); renderInv(); P.dead = true; $('bossBar').classList.add('hide');
  if (P.ch) P.ch.root.rotation.z = Math.PI / 2;
  const why = a ? `${a.F.emoji} ${a.F.name}에게 당했어요…` : '☣ 오염이 온몸에 퍼졌어요…';
  setTimeout(() => surv.modal('💀 사망', `<p><b>${why}</b></p><p class="fnote">탐사 중에 쓰러지면 동료도 데려올 수 없어요. 가방과 무기를 모두 잃고 이번 판은 여기서 끝이에요.${shared() ? ' 파티원들은 계속 버텨요.' : ''}</p><p class="fnote">레벨 Lv.${LV.lv} 와 경험치는 그대로 남아요.</p><button id="bmDead" class="primary">로비로 돌아가기</button>`,
    () => { $('bmClose').classList.add('hide'); $('bmDead').onclick = () => { $('bmClose').classList.remove('hide'); surv.close(); if (P.ch) P.ch.root.rotation.z = 0; go('lobby'); }; }), 700);
}
function hurt(dmg, a) {
  P.hp = Math.max(0, P.hp - dmg); pop('-' + Math.round(dmg) + ' ' + (a ? a.F.emoji : '💥'));
  $('hurt').classList.add('on'); clearTimeout(hurtT); hurtT = setTimeout(() => $('hurt').classList.remove('on'), 120);
  if (P.hp <= 0) bossDeath(a);
}
const onFoeKill = a => {
  if (!a || !a.F) return; pop(`${a.F.emoji} ${a.F.name} 처치!`); gainXP(a.F.xp || 5);
  if (a.F.boss) {
    const kind = a.kind || Object.keys(BOSS_LINES).find(k => a.F.name.toLowerCase().startsWith(k.slice(0, 3))); const L2 = BOSS_LINES[kind];
    if (L2) say([[kind, L2.die], ['junchi', kind === 'hippo' ? '세뇌가 풀렸어! 공원 안테나가 꺼졌다!' : '마트 안테나도 꺼졌어! 이제 모선이 약해질 거야!']], true);
    $('bossBar').classList.add('hide'); if (kind) surv.flag(kind); toast(`🏆 보스 ${a.F.emoji} ${a.F.name} 격파! 경험치 +${a.F.xp} · 전리품이 떨어졌어요`);
  }
};
const bossHooks = {
  bossSee: a => { const k = a.kind; if (BOSS_LINES[k]) say([[k, BOSS_LINES[k].see]], true); },
  skill: (a, sk) => { const k = a.kind, L2 = BOSS_LINES[k]; if (!L2) return; if (sk === 'rage') { say([[k, L2.rage]], true); return; } if (L2[sk]) pop(`${a.F.emoji} ${L2[sk]}`); },
};
function updateOutside(dt) {
  if (exploreOver) return;
  OS.tick(dt, P, (dmg, a) => hurt(dmg, a), [...bots.values()], onFoeKill, bossHooks);
  P.ct = Math.min(100, P.ct + dt * 0.3); if (P.ct >= 100) { P.hp -= dt * 3; if (P.hp <= 0) bossDeath(null); }
}
function outsideBot(b, t, dt) { // 봇: 근처 아이템 줍기 → 가득 차면 플레이어 곁으로
  if (b.think > 0) { b.think -= dt; return; }
  const cap = Math.min(3, charById(b.charId).inv);
  if (!b.task || (b.task.item && b.task.item.state !== 'ground')) {
    b.task = null;
    if (b.inv.length < cap) {
      const free = OS.loot.filter(it => it.state === 'ground' && Math.hypot(it.x - b.x, it.z - b.z) < 22 && Math.hypot(it.x - P.x, it.z - P.z) > 1.2 && ![...bots.values()].some(o => o !== b && o.task && o.task.item === it));
      free.sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
      if (free[0]) b.task = { item: free[0] };
    }
  }
  if (b.task) {
    botStep(b, b.task.item.x, b.task.item.z, dt, 0.75);
    if ((b.stuck || 0) > 1) { b.task = null; b.stuck = 0; b.think = 0.5; }
    else if (Math.hypot(b.task.item.x - b.x, b.task.item.z - b.z) < 1.1) { OS.take(b.task.item); b.inv.push(b.task.item); b.task = null; b.think = 0.3; $('stashN').textContent = lootCount(); }
  } else if (Math.hypot(P.x - b.x, P.z - b.z) > 3) { botStep(b, P.x, P.z, dt, 0.8); if ((b.stuck || 0) > 1) { b.stuck = 0; b.think = 0.4; } }
}

// ════════ 입력 ════════
const keys = new Set();
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  keys.add(e.code);
  if (introOn) { if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') endIntro(); return; }
  if (cur === 'select') {
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { selIdx = (selIdx + 1) % CHARS.length; renderInfo(); }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { selIdx = (selIdx + CHARS.length - 1) % CHARS.length; renderInfo(); }
    if (e.code === 'Enter') $('selGo').click();
    if (e.code === 'Escape') go('lobby');
  }
  if (PLAY.includes(cur) && cur !== 'cut') {
    if (e.code === 'KeyE') interact();
    if (e.code === 'Space') { e.preventDefault(); jump(); }
    if (e.code === 'KeyQ' && cur === 'house') throwOne();
    if (e.code === 'KeyQ' && cur === 'bunker') bunkerThrow();
    if (/^Digit[1-9]$/.test(e.code) && (cur === 'outside' || cur === 'bunker')) useSlot(+e.code.slice(5) - 1);
    if (e.code === 'Enter' || e.code === 'KeyT') { e.preventDefault(); if (document.pointerLockElement) document.exitPointerLock(); $('chatIn').focus(); }
    if (e.code === 'Escape' && !$('bm').classList.contains('hide')) { if (!$('bmClose').classList.contains('hide')) surv.close(); return; }
    if (e.code === 'Escape' && !document.pointerLockElement) toggleMenu();
  }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
function jump() { if (P.y > P.gnd + 0.001 || P.inBunker) return; P.vy = P.def.id === 'gtong' ? 5.4 : 6.4; P.resting = false; }
// 마우스: 3인칭에선 커서 그대로 — 드래그로 시점 회전, 짧게 클릭하면 행동(던지기·휘두르기).
// 1인칭(휠로 끝까지 당기기)일 때만 클릭하면 커서가 고정돼요.
let dragging = false, ldown = null;
const canLook = () => PLAY.includes(cur) && cur !== 'cut' && !introOn;
const locked = () => document.pointerLockElement === canvas;
const act = () => {
  if (cur === 'house') return throwOne();
  if (cur === 'bunker' && P.bag.length && Math.hypot(BK.dummy.x - P.x, BK.dummy.z - P.z) > 2.2) return bunkerThrow();
  swing();
};
// ── 벙커 안에서 물자 던지기 · 줍기: 노란 칸(보관함 자리)에 떨어지면 보관함으로, 아니면 바닥에 놓여요 (파티와 공유)
const flying = [];
function bunkerThrow() {
  const id = P.bag.pop(); if (!id) { toast('던질 물자가 없어요'); return; }
  const dx = Math.sin(P.face), dz = Math.cos(P.face), m = makeItem(id); m.scale.setScalar(0.9); BK.scene.add(m);
  flying.push({ id, m, x: P.x + dx * 0.35, y: 0.9 + P.y, z: P.z + dz * 0.35, vx: dx * 4.4, vy: 3.2, vz: dz * 4.4, spin: 6 + Math.random() * 4 });
  P.swing = 0.25; renderInv();
}
function updateFlying(dt) {
  for (let i = flying.length - 1; i >= 0; i--) {
    const f = flying[i]; f.vy -= 14 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.m.rotation.y += f.spin * dt; f.m.rotation.x += f.spin * 0.6 * dt;
    if (f.x < ROOM.x0 + 0.25 || f.x > ROOM.x1 - 0.25) { f.vx *= -0.4; f.x = Math.max(ROOM.x0 + 0.25, Math.min(ROOM.x1 - 0.25, f.x)); }
    if (f.z < ROOM.z0 + 0.55 || f.z > ROOM.z1 - 0.25) { f.vz *= -0.4; f.z = Math.max(ROOM.z0 + 0.55, Math.min(ROOM.z1 - 0.25, f.z)); }
    f.m.position.set(f.x, Math.max(0.02, f.y), f.z);
    if (f.y <= 0.02 && f.vy < 0) {
      f.m.removeFromParent(); flying.splice(i, 1);
      const inStash = f.x > STASH_AREA.x0 && f.x < STASH_AREA.x1 && f.z > STASH_AREA.z0 && f.z < STASH_AREA.z1;
      let x = f.x, z = f.z; for (let k = 0; k < 12 && BK.blocked(x, z, 0.15); k++) { x += (0 - x) * 0.15; z += (0 - z) * 0.15; }
      if (inStash) { surv.S.stash.push(f.id); pop('📦 +1 ' + ITEMS[f.id].emoji); } else (surv.S.floor ||= []).push({ id: f.id, x: +x.toFixed(2), z: +z.toFixed(2) });
      surv.refresh();
    }
  }
}
function nearestFloor(r = 1.1) { let best = null, bd = r; for (const f of BK.floorItems || []) { const d = Math.hypot(f.x - P.x, f.z - P.z); if (d < bd) { bd = d; best = f; } } return best; }
function bunkerPick(f) {
  if (P.bag.length >= P.def.inv) { toast(`가방이 꽉 찼어요 (${P.def.inv}칸)`); return; }
  const L2 = surv.S.floor || [], k = L2.findIndex(o => o.id === f.id && Math.abs(o.x - f.x) < 0.01 && Math.abs(o.z - f.z) < 0.01); if (k < 0) return;
  L2.splice(k, 1); P.bag.push(f.id); pop('+1 ' + ITEMS[f.id].emoji); surv.refresh(); renderInv();
}
canvas.addEventListener('mousedown', e => {
  if (!canLook() || performance.now() - lastTouch < 900) return;
  if (e.button === 0) {
    if (cam.dist < 1) { if (locked()) act(); else canvas.requestPointerLock?.(); }
    else ldown = { moved: 0 };
  }
  if (e.button === 2) dragging = true;
});
addEventListener('mouseup', e => { if (performance.now() - lastTouch < 900) { ldown = null; return; } if (e.button === 0 && ldown && ldown.moved < 6 && canLook()) act(); ldown = null; if (e.button === 2) dragging = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (!canLook()) return;
  if (ldown) ldown.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
  if (locked() || dragging || (ldown && ldown.moved >= 6)) { cam.yaw -= e.movementX * 0.0032; cam.pitch = Math.max(-0.5, Math.min(1.2, cam.pitch + e.movementY * 0.0028)); }
});
canvas.addEventListener('wheel', e => { if (!canLook()) return; e.preventDefault(); const was = cam.dist; cam.dist = Math.max(0, Math.min(12, cam.dist + Math.sign(e.deltaY) * 0.45)); if (cam.dist >= 1 && locked()) document.exitPointerLock(); if (was >= 1 && cam.dist < 1) toast('👁 1인칭 — 화면을 클릭하면 마우스가 고정돼요 (Esc 해제)'); }, { passive: false });
// ── 📱 터치 조작: 왼쪽 조이스틱 이동 · 화면 드래그로 시점 · 버튼으로 행동
const TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
if (TOUCH) document.body.classList.add('touch');
const joy = { x: 0, y: 0, id: null }, touchRun = { on: false };
let lastTouch = 0; addEventListener('touchstart', () => { lastTouch = performance.now(); }, { capture: true, passive: true });
{
  const base = $('joy'), knob = $('joyK');
  const set = e => { const r = base.getBoundingClientRect(), R = r.width / 2; let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R); const d = Math.hypot(dx, dy), m = R * 0.8; if (d > m) { dx *= m / d; dy *= m / d; } joy.x = dx / m; joy.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  base.addEventListener('pointerdown', e => { e.preventDefault(); joy.id = e.pointerId; base.setPointerCapture(e.pointerId); set(e); });
  base.addEventListener('pointermove', e => { if (e.pointerId === joy.id) set(e); });
  const up = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
  base.addEventListener('pointerup', up); base.addEventListener('pointercancel', up);
  const tap = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (canLook() || id === 'tUse') fn(); });
  tap('tAct', () => act()); tap('tUse', () => interact()); tap('tJump', () => jump());
  tap('tRun', () => { touchRun.on = !touchRun.on; $('tRun').classList.toggle('on', touchRun.on); });
  tap('tView', () => { cam.dist = cam.dist < 1 ? 5 : 0; toast(cam.dist < 1 ? '👁 1인칭 — 화면을 드래그해 둘러보세요' : '🎥 3인칭'); });
  $('prompt').addEventListener('click', () => { if (TOUCH) interact(); });
  // 시점: 조이스틱·버튼이 아닌 곳을 끌면 회전 (여러 손가락 중 하나만 따라가요)
  let look = null;
  canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || !canLook() || look) return; look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => { if (!look || e.pointerId !== look.id || !canLook()) return; cam.yaw -= (e.clientX - look.x) * 0.006; cam.pitch = Math.max(-0.5, Math.min(1.2, cam.pitch + (e.clientY - look.y) * 0.005)); look.x = e.clientX; look.y = e.clientY; });
  const lend = e => { if (look && e.pointerId === look.id) look = null; };
  addEventListener('pointerup', lend); addEventListener('pointercancel', lend);
  const portrait = matchMedia('(orientation: portrait)');
  if (TOUCH && portrait.matches) setTimeout(() => toast('📱 가로 화면으로 돌리면 더 편하게 할 수 있어요'), 1500);
}
function updateTouchLabels() {
  if (!TOUCH) return; const a = $('tAct');
  const lbl = cur === 'house' || (cur === 'bunker' && P.bag.length && Math.hypot(BK.dummy.x - P.x, BK.dummy.z - P.z) > 2.2) ? ['🎯', '던지기'] : ['⚔', '공격']; if (a.dataset.l !== lbl[1]) { a.dataset.l = lbl[1]; a.innerHTML = `${lbl[0]}<small>${lbl[1]}</small>`; }
}

// 메뉴
function toggleMenu(force) { const m = $('menu'), open = force ?? m.classList.contains('hide'); m.classList.toggle('hide', !open); $('mChar').classList.toggle('hide', cur !== 'lobby'); $('mLobby').classList.toggle('hide', cur === 'lobby'); }
$('lobbyMenu').onclick = () => toggleMenu(true);
$('mResume').onclick = () => toggleMenu(false);
$('mChar').onclick = () => { toggleMenu(false); go('select'); };
$('mLobby').onclick = () => { toggleMenu(false); $('summary').classList.add('hide'); surv.close(); go('lobby'); };
$('mTitle').onclick = () => { toggleMenu(false); party.reset(); syncBots(null); party.render(); go('start'); };

// 정면 부채꼴 휘두르기 (마나 10)
function swing() {
  if (P.swing > 0) return;
  if (P.mp < 10) { if (cur !== 'lobby') toast('마나가 부족해요! 잠깐 쉬었다 하세요.'); return; }
  P.mp -= 10; P.swing = 0.38; P.resting = false;
  if (!arc) arc = new THREE.Mesh(new THREE.RingGeometry(0.35, 1.7, 24, 1, -0.9, 1.8), new THREE.MeshBasicMaterial({ color: 0xb6ff3a, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  W().scene.add(arc); arc.rotation.set(-Math.PI / 2, 0, P.face - Math.PI / 2);
  arc.visible = true; arc.position.set(P.x, 0.06 + P.y, P.z); arc.material.opacity = 0.55;
  if (cur === 'bunker') { const B = scenes.bunker.dummy; if (Math.hypot(B.x - P.x, B.z - P.z) < 2.2) { scenes.bunker.hitDummy(); surv.trainHit(); } }
  if (cur === 'outside') { const w = P.weapon ? ITEMS[P.weapon].weapon : { mul: 1, range: 2.0 }, dmg = Math.round(20 * P.def.dmg * w.mul * surv.dmgMul), n = OS.hit(P.x, P.z, P.face, dmg, w.range, onFoeKill); if (n) pop('-' + dmg); }
}
// 상호작용 (E)
function nearest() { let best = null, bd = 1e9; for (const s of W().spots) { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < (s.r || 1.4) && d < bd) { bd = d; best = s; } } return best; }
const FORTUNE = ['오늘은 운이 좋아요! 🍀', '동전이 퐁당! 소원이 이루어질지도…', '분수 요정이 웃었어요 ✨', '파티원과 함께라면 끝까지 갈 수 있어요', '마나를 아껴 쓰면 좋은 일이 생겨요', '준치가 행운을 빌어 줬어요 🐟'];
function interact() {
  if (cur === 'house') return houseInteract();
  if (cur === 'outside') return outsideInteract();
  const s = nearest(); if (!s && cur !== 'bunker') return;
  if (cur === 'bunker') {
    if (!s && !nearestFloor()) return;
    { const f = nearestFloor(); if (f && (!s || Math.hypot(f.x - P.x, f.z - P.z) < Math.hypot(s.x - P.x, s.z - P.z) + 0.3)) return bunkerPick(f); }
    if (s.id === 'stash') return surv.openStash();
    if (s.id === 'generator') return surv.openGenerator();
    if (s.id === 'workbench') return surv.openCraft();
    if (s.id === 'bed') return surv.sleep();
    if (s.id === 'map') return surv.openMap();
    if (s.id === 'door') return surv.door();
    if (s.id === 'garden') return surv.openGarden();
    if (s.id === 'radio') return surv.openRadio();
    if (s.id === 'arcade') return surv.openArcade();
    if (s.id === 'dummy') return toast('🎯 샌드백 앞에서 클릭(공격)하면 훈련돼요 — 마나 10');
    if (s.id === 'hatch') { if (document.pointerLockElement) document.exitPointerLock(); return surv.hatch(z => { zoneSel = z; go('outside'); }); }
  }
  if (s.id === 'bench' || s.id === 'bed') { P.resting = !P.resting; toast(P.resting ? '💤 쉬는 중… 마나가 빠르게 차요 (움직이면 일어나요)' : '휴식을 멈췄어요'); }
  else if (s.id === 'fountain') toast('🪙 ' + FORTUNE[Math.floor(Math.random() * FORTUNE.length)]);
  else if (s.id === 'gate') { if (party.state && !party.amLeader()) party.toggleReady(); else party.depart(); }
  else if (s.id === 'board') party.openFinder();
  else if (s.id === 'booth') go('select');
  else if (s.id === 'stash') showSummary();
  else if (s.id === 'hatch' || s.id === 'door') toast('🔒 밖은 아직 외계인 천지예요 — 탐사는 다음 단계에서 열려요');
  else if (s.id === 'generator') toast('⚡ 발전기가 겨우 돌아가고 있어요. 수리는 다음 단계에서 할 수 있어요');
  else if (s.id === 'workbench') toast('🛠 제작·수리대 — 제작은 다음 단계에서 열려요');
  else if (s.id === 'map') toast('🗺 지도 걸이가 비어 있어요. 지도를 찾아 오면 탐사 구역을 고를 수 있어요');
}

// ════════ 매 프레임: 이동·점프·카메라 ════════
function updatePlay(t, dt) {
  const world = W();
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  let mx = 0, mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) { mx += fx; mz += fz; } if (keys.has('KeyS') || keys.has('ArrowDown')) { mx -= fx; mz -= fz; }
  if (keys.has('KeyD') || keys.has('ArrowRight')) { mx += rx; mz += rz; } if (keys.has('KeyA') || keys.has('ArrowLeft')) { mx -= rx; mz -= rz; }
  if (joy.x || joy.y) { mx += fx * -joy.y + rx * joy.x; mz += fz * -joy.y + rz * joy.x; }
  const len = Math.hypot(mx, mz), menuOpen = !$('menu').classList.contains('hide') || !$('bm').classList.contains('hide');
  P.moving = len > 0 && !menuOpen && !introOn && !P.inBunker;
  if (P.moving) {
    const jk = joy.x || joy.y ? Math.min(1, len) : 1; mx /= len; mz /= len;
    const sp = P.def.speed * jk * (keys.has('ShiftLeft') || keys.has('ShiftRight') || touchRun.on ? 1.55 : 1) * dt, r = 0.24;
    const hitBot = (x, z) => [...bots.values()].some(b => b.ch.root.visible && Math.hypot(b.x - x, b.z - z) < 0.45);
    if (!world.blocked(P.x + mx * sp, P.z, r, P.y) && !hitBot(P.x + mx * sp, P.z)) P.x += mx * sp; if (!world.blocked(P.x, P.z + mz * sp, r, P.y) && !hitBot(P.x, P.z + mz * sp)) P.z += mz * sp;
    const target = Math.atan2(mx, mz); let d = target - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * Math.min(1, dt * 12);
    if (P.resting) { P.resting = false; toast('일어났어요'); }
  }
  // 점프 (중력)
  const gnd = world.groundAt ? world.groundAt(P.x, P.z, P.y) : 0; P.gnd = gnd; // 바닥 높이 (집 2·3층, 계단)
  if (P.y > gnd + 0.001 || P.vy > 0) { P.vy -= 18 * dt; P.y += P.vy * dt; if (P.y <= gnd) { P.y = gnd; P.vy = 0; } } else P.y = gnd;
  if (world.setViewer) world.setViewer(P.x, P.z, P.y);
  const first = cam.dist < 1;
  if (first) P.face = cam.yaw + Math.PI;
  P.mp = Math.min(P.def.mana, P.mp + (P.def.manaRegen + (P.resting ? 15 : 0)) * dt);
  if (cur === 'bunker') surv.update(dt); else if (cur === 'outside') updateOutside(dt); else P.ct = Math.max(0, P.ct - 4 * dt);
  if (P.swing > 0) P.swing -= dt;
  if (arc && arc.visible) { arc.material.opacity -= dt * 1.6; arc.position.set(P.x, 0.06 + P.y, P.z); if (arc.material.opacity <= 0) arc.visible = false; }
  updateBots(t, dt);
  const ch = P.ch; ch.root.position.set(P.x, P.y, P.z); ch.root.rotation.y = P.face; ch.root.visible = !first;
  ch.animate(t, P.swing > 0 ? 'swing' : P.y > P.gnd + 0.05 ? 'walk' : P.moving ? 'walk' : 'idle', P.swing > 0 ? 1 - P.swing / 0.38 : 0);
  // 카메라: 3인칭 궤도 / 1인칭
  if (P.wMesh) { const k = P.swing > 0 ? Math.sin((1 - P.swing / 0.38) * Math.PI) : 0; P.wMesh.rotation.x = -k * 2.2; P.wMesh.rotation.z = -k * 0.6; }
  if (P.inBunker) ch.root.visible = false;
  const head = new THREE.Vector3(P.x, ch.height * 0.85 + P.gnd + (P.y - P.gnd) * 0.6, P.z), camera = world.camera;
  if (first) {
    camera.position.copy(head);
    camera.lookAt(head.x - Math.sin(cam.yaw) * Math.cos(cam.pitch - 0.38), head.y - Math.sin(cam.pitch - 0.38), head.z - Math.cos(cam.yaw) * Math.cos(cam.pitch - 0.38));
  } else {
    let d = cam.dist; const off = () => new THREE.Vector3(Math.sin(cam.yaw) * Math.cos(cam.pitch) * d, Math.sin(cam.pitch) * d + 0.3, Math.cos(cam.yaw) * Math.cos(cam.pitch) * d);
    let p = head.clone().add(off());
    const ok = world.camOk || (q => !(q.y < 0.2 || Math.hypot(q.x, q.z) < 3.0 && q.y < 3.2)); // 로비: 땅·분수 속으로 안 들어가게
    for (let k = 0; k < 20 && !ok(p); k++) { d *= 0.85; p = head.clone().add(off()); }
    camera.position.copy(p); camera.lookAt(head);
  }
  $('crosshair').classList.toggle('hide', !(first && document.pointerLockElement === canvas));
  // 안내 문구
  let tip = null;
  if (cur === 'house') {
    if (P.inBunker) tip = `🕳 벙커 안에서 기다리는 중… <kbd>E</kbd> 다시 나가기 · <b>지금 대피하기</b>로 바로 시작`;
    else if (nearHatch(P.x, P.z) && P.y < 0.5) tip = `<kbd>E</kbd> 🕳 벙커로 들어가기 <small>(가방 ${P.inv.length}개 그대로)</small> · <kbd>Q</kbd> 하나씩 던져 넣기`;
    else { const it = nearestItem(P.x, P.z, 1.3, P.y); if (it) tip = `<kbd>E</kbd> ${ITEMS[it.id].emoji} ${ITEMS[it.id].name} ${ITEMS[it.id].weapon ? '집어 들기 🗡' : '줍기'} <small>(${P.inv.length}/${P.def.inv})</small>`; }
  } else if (cur === 'outside') {
    if (Math.hypot(P.x, P.z) < 1.9) tip = `<kbd>E</kbd> 🕳 벙커로 돌아가기 <small>(가방 ${P.bag.length}/${P.def.inv})</small>`;
    else { const it = nearestLoot(P.x, P.z); if (it) tip = `<kbd>E</kbd> ${ITEMS[it.id].emoji} ${ITEMS[it.id].name} ${ITEMS[it.id].weapon ? '집어 들기 🗡' : '줍기'} <small>(${P.bag.length}/${P.def.inv})</small>`; }
  } else if (cur === 'bunker' && nearestFloor()) { const f = nearestFloor(); tip = `<kbd>E</kbd> ${ITEMS[f.id].emoji} ${ITEMS[f.id].name} 줍기 <small>(${P.bag.length}/${P.def.inv})</small> · <kbd>Q</kbd> 던지기`; }
  else { const s = nearest(); if (s) tip = `<kbd>E</kbd> ${s.label}`; else if (cur === 'bunker' && P.bag.length) tip = `<kbd>Q</kbd> 가방 물자 던지기 <small>(노란 칸에 떨어지면 보관함으로)</small>`; }
  $('prompt').classList.toggle('hide', !tip); if (tip) $('prompt').innerHTML = tip;
  $('status').classList.toggle('hide', !P.resting); if (P.resting) $('status').textContent = '💤 휴식 중 — 마나 회복 +' + (P.def.manaRegen + 15) + '/초';
  if (cur === 'house') {
    if (runDeadline && shared()) prepLeft = Math.min(PREP_TIME + INTRO_END, runDeadline - performance.now() / 1000); else if (!introOn) prepLeft -= dt; const s = Math.max(0, Math.ceil(Math.min(PREP_TIME, prepLeft)));
    $('timerN').textContent = s; $('timer').classList.toggle('hurry', s <= 10);
    if (prepLeft <= 0) go('cut');
  }
  updateHud(); updateTalk(dt); if (flying.length) updateFlying(dt);
  updateTouchLabels();
}

// ── 메인 루프
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
  const s = scenes[cur];
  if (cur === 'cut') updateCut(t, dt);
  else { s.update(t, dt); if (PLAY.includes(cur) && P.ch) updatePlay(t, dt); if (introOn && cur === 'house') updateIntro(dt); }
  sendPos(dt);
  renderer.render(s.scene, s.camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__gir = { go, P, cam, scenes, get party() { return party; }, net, bots, surv, get cur() { return cur; }, setPrep(v) { prepLeft = v; if (runDeadline) runDeadline = performance.now() / 1000 + v; }, get runSeed() { return runSeed; }, hurt, OS, HS, LV, gainXP, say, bunkerThrow, get flying() { return flying; }, explore(z) { zoneSel = z; go('outside'); }, get introOn() { return introOn; }, endIntro }; // 테스트·디버그용
