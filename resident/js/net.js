// GUNWOO IS RESIDENT · 온라인 (Render 서버 · 건우스타즈와 같은 서버)
// 서버 주소는 ../stars/config.js 의 GWSTARS_SERVERS 를 같이 써요. 주소 뒤에 ?server=ws://localhost:10000 을 붙이면 그 서버로 접속해요.
// connect() → 연결되면 createOnlineParty()가 연습용 party.js 대신 진짜 파티를 맡아요.
import { charById } from './data.js?v=3';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const qs = new URLSearchParams(location.search);
const SERVERS = qs.get('server') ? [qs.get('server')] : (window.GWSTARS_SERVERS || []).filter(Boolean);

export const net = {
  ws: null, ok: false, id: null, plaza: 0, online: 0, peers: new Map(), names: {}, handlers: {},
  on(t, fn) { this.handlers[t] = fn; },
  send(o) { if (this.ok && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
};
let hello = null, tries = 0;
export function connect(me) { // me: () => ({nick, charId})
  hello = me;
  return new Promise(res => {
    let done = false; const finish = v => { if (!done) { done = true; res(v); } };
    setTimeout(() => finish(false), 12000); // Render 무료 서버가 깨어나는 데 시간이 걸려요 — 늦게 연결돼도 net.handlers.ready 로 온라인으로 바꿔요
    const tryAt = i => {
      if (i >= SERVERS.length) return finish(false);
      let ws; try { ws = new WebSocket(SERVERS[i]); } catch (e) { return tryAt(i + 1); }
      let opened = false, welcomed = false;
      ws.onopen = () => { opened = true; net.ws = ws; net.ok = true; net.send({ t: 'r_hello', ...hello() });
        setTimeout(() => { if (!welcomed && ws.readyState === 1) { opened = false; net.ok = false; ws.close(); } }, 5000); }; // 거주자 기능이 없는 옛 서버면 다음 주소로
      ws.onmessage = e => {
        let o; try { o = JSON.parse(e.data); } catch (er) { return; }
        if (o.t === 'r_welcome') { welcomed = true; tries = 0; net.id = o.id; net.plaza = o.plaza; finish(true); net.handlers.ready?.(); }
        if (o.t === 'r_peers') { if (net.online !== o.on || net.plaza !== o.pz) { const tag = document.getElementById('roomTag'); if (tag) tag.textContent = `🟢 온라인 · 광장 ${o.pz || 1}채널 · 접속 ${o.on}명`; } net.plaza = o.pz; net.online = o.on; if (o.n) net.names = o.n; net.peers = new Map(o.l.map(a => [a[0], { id: a[0], x: a[1], y: a[2], z: a[3], f: a[4], a: a[5], sc: a[6] }])); }
        net.handlers[o.t]?.(o);
      };
      ws.onclose = () => {
        const was = net.ok; net.ok = false; net.peers = new Map();
        if (!opened) { if (i + 1 < SERVERS.length) return tryAt(i + 1); if (tries++ < 40) setTimeout(() => tryAt(0), Math.min(15000, 3000 + 1500 * tries)); return; } // 서버가 깨어날 때까지 계속 시도
        net.handlers.close?.(was);
        if (tries++ < 40) setTimeout(() => tryAt(0), Math.min(15000, 1500 * tries)); // 다시 연결
      };
      ws.onerror = () => {};
    };
    tryAt(0);
  });
}

// 파티 (party.js와 같은 모양) — 서버가 상태를 갖고 있어요
export function createOnlineParty({ me, onChange, toast, onDepart }) {
  let party = null, finder = [];
  const log = [];
  const myId = () => net.id;
  const amLeader = () => !!party && party.leaderId === myId();
  function say(from, text, sys) {
    log.push({ from, text, sys }); if (log.length > 40) log.shift();
    const box = $('chatLog'); if (!box) return;
    box.innerHTML = log.map(l => l.sys ? `<div class="sys">${esc(l.text)}</div>` : `<div><b>${esc(l.from)}</b> ${esc(l.text)}</div>`).join('');
    box.scrollTop = box.scrollHeight;
  }
  const decorate = p => p && { ...p, members: p.members.map(m => ({ ...m, me: m.id === myId() })) };
  net.on('r_party', o => { const had = !!party; party = decorate(o.party); if (had && !party) say('', '파티를 나왔어요. 지금은 혼자예요.', true); render(); onChange(party); });
  net.on('r_chat', o => say(o.from, o.text, o.sys));
  net.on('r_err', o => toast(o.msg));
  net.on('r_depart', o => onDepart?.(o));
  net.on('r_plist', o => { finder = o.list; renderFinder(); });
  const onClose = was => { if (was) { toast('⚠ 서버 연결이 끊겼어요. 다시 연결하는 중…'); party = null; render(); onChange(null); } };

  const create = () => net.send({ t: 'r_pcreate' });
  const leave = () => net.send({ t: 'r_pleave' });
  function joinByCode(code) {
    code = (code || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) { toast('초대 코드는 영문·숫자 6자리예요'); return false; }
    net.send({ t: 'r_pjoin', code }); return true;
  }
  const kick = id => net.send({ t: 'r_pkick', id });
  function toggleReady() { if (!party) { toast('먼저 파티를 만들거나 참가하세요'); return; } net.send({ t: 'r_pready' }); }
  function depart() {
    if (!party) { onDepart?.(); return; } // 혼자 바로 시작
    if (!amLeader()) { toast('시작은 방장만 할 수 있어요'); return; }
    const w = party.members.filter(m => !m.me && !m.ready).map(m => m.nick);
    if (w.length && party.count == null) { toast(`아직 준비 안 된 사람: ${w.join(', ')}`); return; }
    net.send({ t: 'r_pstart' });
  }
  const chat = text => { text = text.trim().slice(0, 80); if (text) net.send({ t: 'r_chat', text }); };
  const openFinder = () => { $('finder').classList.remove('hide'); finder = []; renderFinder(true); net.send({ t: 'r_plist' }); };

  function renderFinder(loading) {
    const box = $('finderList');
    if (loading) { box.innerHTML = '<p class="fnote">불러오는 중…</p>'; return; }
    if (!finder.length) { box.innerHTML = '<p class="fnote">지금 열린 공개 파티가 없어요. 직접 만들어 보세요!</p>'; return; }
    box.innerHTML = finder.map((p, i) => {
      const c = charById(p.charId);
      return `<div class="fitem"><span class="dot" style="background:${c.color}"></span><span><b>${esc(p.leader)}의 파티</b><small>방장 ${c.name} · ${p.code}</small></span><span class="cnt">${p.count}/4</span><button data-i="${i}">참가</button></div>`;
    }).join('');
    box.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => { const p = finder[+b.dataset.i]; $('finder').classList.add('hide'); joinByCode(p.code); });
  }
  function slotHtml(m) {
    const c = charById(m.charId), isLead = m.id === party.leaderId;
    const st = isLead ? '<span class="st ready">방장</span>' : `<span class="st ${m.ready ? 'ready' : ''}">${m.ready ? '준비 완료' : '대기 중'}</span>`;
    const kickBtn = amLeader() && !m.me ? `<button class="x" data-kick="${m.id}" title="내보내기">✕</button>` : '';
    return `<div class="slot ${m.me ? 'me' : 'filled'}"><span class="dot" style="background:${c.color}"></span><span class="nm">${isLead ? '👑 ' : ''}${esc(m.nick)}${m.me ? ' <small>(나)</small>' : ''}<br><small>${c.name}</small></span>${st}${kickBtn}</div>`;
  }
  function render() {
    const el = $('team'); if (!el) return;
    const tag = $('roomTag'); if (tag) tag.textContent = net.ok ? `🟢 온라인 · 광장 ${net.plaza || 1}채널 · 접속 ${net.online || 1}명` : '🟡 서버 다시 연결 중…';
    if (!party) {
      const c = me(), ch = charById(c.charId);
      el.innerHTML = `<b class="h">PARTY</b>
        <div class="slot me"><span class="dot" style="background:${ch.color}"></span><span class="nm">${esc(c.nick)} <small>(나)</small><br><small>${ch.name}</small></span><span class="st">솔로</span></div>
        <div class="pcol"><button id="pSolo" class="primary">▶ 혼자 시작하기</button><button id="pCreate">＋ 파티 만들기</button><button id="pFind">🔍 공개 파티 찾기</button>
        <div class="joinrow"><input id="pCode" maxlength="6" placeholder="초대 코드 6자리" autocomplete="off"><button id="pJoin">참가</button></div>
        <button id="pChar">캐릭터 변경</button></div>
        <div class="note">🟢 온라인! 광장에 있는 사람들이 모두 보여요. 친구에게 초대 코드를 알려 주면 같이 할 수 있어요 (최대 4명).</div>`;
      $('pCreate').onclick = create; $('pSolo').onclick = depart; $('pFind').onclick = openFinder;
      $('pJoin').onclick = () => { if (joinByCode($('pCode').value)) $('pCode').value = ''; };
      $('pCode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('pJoin').click(); });
    } else {
      const lead = amLeader(), n = party.members.length, mm = party.members.find(m => m.me) || {};
      const counting = party.count != null;
      const empties = Array.from({ length: 4 - n }, () => `<div class="slot empty"><span class="dot"></span><span>빈 자리</span><span class="st">초대 대기</span></div>`).join('');
      const ready = party.members.every(m => m.id === party.leaderId || m.ready);
      el.innerHTML = `<b class="h">PARTY ${n} / 4</b>
        <div class="code">초대 코드 <b id="pCodeShow">${party.code}</b><button id="pCopy" title="코드 복사">복사</button>${lead ? `<button id="pOpen">${party.open ? '공개' : '비공개'}</button>` : `<span class="tag2">${party.open ? '공개' : '비공개'}</span>`}</div>
        ${party.members.map(slotHtml).join('')}${empties}
        <div class="row">${lead ? `<button id="pGo" class="primary ${ready ? '' : 'dim'}">${counting ? '시작 취소 (' + party.count + ')' : '시작하기'}</button>` : `<button id="pReady" class="${mm.ready ? '' : 'primary'}">${mm.ready ? '준비 취소' : '준비 완료'}</button>`}<button id="pChar">캐릭터</button><button id="pLeave">나가기</button></div>
        <div class="note">${lead ? '모두 준비하면 시작할 수 있어요.' : '방장이 시작하면 함께 가요.'} 북쪽 게이트에서 <kbd>E</kbd>로도 시작해요.</div>`;
      $('pCopy').onclick = () => { navigator.clipboard?.writeText(party.code).then(() => toast('초대 코드를 복사했어요: ' + party.code), () => toast('코드: ' + party.code)); };
      if (lead) { $('pGo').onclick = depart; $('pOpen').onclick = () => net.send({ t: 'r_popen' }); } else $('pReady').onclick = toggleReady;
      $('pLeave').onclick = leave;
      el.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => kick(b.dataset.kick));
    }
    $('pChar').onclick = () => onChange(party, 'char');
  }
  $('finderClose').onclick = () => $('finder').classList.add('hide');
  $('finderRefresh').onclick = openFinder;

  return {
    online: true, onClose,
    get state() { return party; }, render, refresh() { net.send({ t: 'r_me', ...me() }); render(); }, create, leave, depart, toggleReady, joinByCode,
    addBot() { toast('온라인에서는 진짜 사람만 들어와요. 초대 코드를 알려 주세요!'); }, kick, chat, amLeader, say, openFinder,
    reset() { if (party) leave(); log.length = 0; },
  };
}
