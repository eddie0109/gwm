// 건우스타즈 · net.js — 서버 연결, 로그인(건우 대전쟁과 같은 계정), 친구, 친선전 방, 매칭
(function(){
'use strict';
const $=id=>document.getElementById(id);
const GM=window.GWGAME;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const qs=new URLSearchParams(location.search);
const SERVERS=qs.get('server')?[qs.get('server')]:(window.GWSTARS_SERVERS||[window.GWSTARS_SERVER]).filter(Boolean);
let si=0; // 언제나 첫 번째(싱가포르)부터 시도해요 → 모두 같은 서버에 모여요
let SERVER=SERVERS[si]||'';
const MODE_NAMES=()=>Object.fromEntries(Object.entries(GM.MODES).map(([k,m])=>[k,m.icon+' '+m.name]));

// ═════════ 로그인 (Firebase REST · 건우 대전쟁과 같은 저장 키) ═════════
const FB_KEY='AIzaSyDJWR1AxeYk2eE2oaF-_hB-DJNTdoRG--I'; // 건우 대전쟁과 같은 공개 웹 키 (비밀값 아님)
const REST_KEY='gw_rest_auth',IT='https://identitytoolkit.googleapis.com/v1/',ID_DOMAIN='users.gunwoo-war.game',ID_RE=/^[a-z0-9_]{4,16}$/;
const ERR={EMAIL_EXISTS:'이미 사용 중인 아이디예요.',INVALID_LOGIN_CREDENTIALS:'아이디 또는 비밀번호가 틀렸어요.',INVALID_PASSWORD:'아이디 또는 비밀번호가 틀렸어요.',EMAIL_NOT_FOUND:'아이디 또는 비밀번호가 틀렸어요.',
  WEAK_PASSWORD:'비밀번호는 6자 이상으로 해 주세요.',TOO_MANY_ATTEMPTS_TRY_LATER:'시도가 너무 많아요. 잠시 후 다시 해 주세요.',USER_DISABLED:'사용이 중지된 계정이에요.',INVALID_EMAIL:'아이디는 영문 소문자·숫자·_ 4~16자예요.'};
let auth=null;try{auth=JSON.parse(localStorage.getItem(REST_KEY)||'null');}catch(e){}
async function rest(url,body,form){
  let r;try{r=await fetch(url,{method:'POST',headers:{'Content-Type':form?'application/x-www-form-urlencoded':'application/json'},body:form?body:JSON.stringify(body)});}
  catch(e){throw new Error('로그인 서버와 연결하지 못했어요');}
  const j=await r.json().catch(()=>({}));
  if(!r.ok){const m=(j.error&&j.error.message)||'HTTP '+r.status,k=m.split(/[ :]/)[0];throw new Error(ERR[k]||m);}
  return j;
}
function keep(j,uid){auth={uid:uid||j.localId||j.user_id,idToken:j.idToken||j.id_token,refresh:j.refreshToken||j.refresh_token,exp:Date.now()+((+j.expiresIn||+j.expires_in||3600)-120)*1000,email:j.email||(auth&&auth.email)||''};
  try{localStorage.setItem(REST_KEY,JSON.stringify(auth));}catch(e){}return auth;}
async function token(fresh){
  if(!auth)return null;if(!fresh&&Date.now()<auth.exp)return auth.idToken;
  const j=await rest('https://securetoken.googleapis.com/v1/token?key='+FB_KEY,'grant_type=refresh_token&refresh_token='+encodeURIComponent(auth.refresh),true);
  return keep(j,auth.uid).idToken;
}
function keepEmail(id){if(auth){auth.email=id+'@'+ID_DOMAIN;try{localStorage.setItem(REST_KEY,JSON.stringify(auth));}catch(e){}}}
function logout(){auth=null;try{localStorage.removeItem(REST_KEY);}catch(e){}me=null;friends={friends:[],reqIn:[],reqOut:[]};reconnect();}

// ═════════ 서버 연결 ═════════
let party=null,lastBr='';
let ws=null,state='off',me=null,friends={friends:[],reqIn:[],reqOut:[]},room=null,queueInfo=null,retry=0,retryT=0,lastSave=null;
const ready=()=>state==='ready';
function setState(s,msg){state=s;const el=$('netState');if(el){el.textContent={off:'⚪ 오프라인',conn:'🟡 서버 연결 중…',ready:'🟢 온라인',none:'⚪ 서버 없음'}[s]+(msg?' '+msg:'');el.title=SERVER||'서버 주소가 설정되지 않았어요';}
  lobbyRefresh();}
function send(o){if(ws&&ws.readyState===1)ws.send(JSON.stringify(o));}
function connect(){
  if(!SERVER){setState('none');return;}
  if(ws&&(ws.readyState===0||ws.readyState===1))return;
  setState('conn',retry>0?'(처음엔 최대 1분)':'');
  SERVER=SERVERS[si]||'';let opened=false;
  try{ws=new WebSocket(SERVER);}catch(e){si=(si+1)%SERVERS.length;return scheduleRetry();}
  const my=ws;
  my.onopen=async()=>{retry=0;opened=true;
    try{const tk=await token(true).catch(()=>token());if(tk)send({t:'auth',token:tk});else send({t:'guest',nick:GM.P.nick||''});}
    catch(e){send({t:'guest',nick:GM.P.nick||''});}};
  my.onmessage=e=>{let o;try{o=JSON.parse(e.data);}catch(x){return;}onMsg(o);};
  my.onclose=()=>{if(!opened&&SERVERS.length>1)si=(si+1)%SERVERS.length;if(ws!==my)return;ws=null;const was=state;setState('off');me=me&&Object.assign(me,{});
    if(room){room=null;if(GM.cur==='room')GM.show('lobby');}
    if(queueInfo){queueInfo=null;if(GM.cur==='queue')GM.show('lobby');}
    if(GM.G&&GM.G.net&&!GM.G.done){if(GM.G.net.role==='guest')GM.hostGone();}
    scheduleRetry(was);};
  my.onerror=()=>{};
}
function scheduleRetry(){clearTimeout(retryT);retry++;retryT=setTimeout(connect,Math.min(30000,1500*retry));}
function reconnect(){if(ws){const w=ws;ws=null;try{w.close();}catch(e){}}retry=0;connect();}

function onMsg(o){
  switch(o.t){
    case 'snap':if(GM.G&&GM.G.net&&GM.G.net.role==='guest')GM.applySnap(o.s);return;
    case 'watchStart':GM.watchStart(o);return;
    case 'watchEnd':GM.watchEnd(o.msg);return;
    case 'in':GM.hostInput(o);return;
    case 'init':GM.netInit(o);return;
    case 'end':if(GM.G&&GM.G.net&&GM.G.net.spec){GM.watchEnd('경기가 끝났어요');return;}GM.guestEnd(o);return;
    case 'left':GM.hostPlayerLeft(o.uid);return;
    case 'hostLeft':if(GM.G&&GM.G.net&&GM.G.net.spec)return;GM.hostGone();return;
    case 'welcome':return;
    case 'hello':me=o.me;lastBr='';setState('ready');syncSave(o.save);creator();refreshAccount();renderMates();return;
    case 'me':me=o.me;refreshAccount();GM.toast('닉네임: '+me.nick);return;
    case 'authFail':GM.toast('⚠ '+o.msg);auth=null;try{localStorage.removeItem(REST_KEY);}catch(e){}send({t:'guest',nick:GM.P.nick||''});return;
    case 'kicked':GM.toast(o.msg);retry=99;return;
    case 'friends':friends=o;refreshFriends();refreshRoomFriends();lobbyRefresh();return;
    case 'toast':GM.toast(o.msg);return;
    case 'err':GM.toast('⚠ '+o.msg);const m=$('frMsg');if(GM.cur==='friends'&&m)m.textContent=o.msg;const m2=$('roomEntryMsg');if(GM.cur==='roomEntry'&&m2)m2.textContent=o.msg;return;
    case 'room':room=o.room;if(GM.cur!=='room'&&!(GM.G&&!GM.G.over))GM.show('room');renderRoom();return;
    case 'roomGone':room=null;if(GM.cur==='room')GM.show('lobby');return;
    case 'invite':showInvite(o);return;
    case 'queue':queueInfo=o;renderQueue();return;
    case 'queueOff':queueInfo=null;if(GM.cur==='queue')GM.show('lobby');return;
    case 'party':party=o.party;renderMates();return;
    case 'partyGone':party=null;renderMates();return;
    case 'partyInvite':showInvite(Object.assign({party:1},o));return;
    case 'match':queueInfo=null;GM.sfx('super');GM.netMatch(o,o.you);return;
  }
}

// 제작자(천재건우 · gwcreater) 계정: 모든 캐릭터 + 최대 파워
function creator(){if(me&&me.login==='gwcreater'&&GM.creatorUnlock())GM.toast('👑 제작자 계정: 모든 캐릭터 최대 파워!');}
// ═════════ 클라우드 저장 ═════════
function syncSave(sv){
  if(!me||me.guest)return;
  const P=GM.P;
  if(sv&&sv.d&&(+sv.t||0)>(+P.t||0)){try{const d=JSON.parse(sv.d);for(const k of Object.keys(P))if(!(k in d))delete P[k];Object.assign(P,d);GM.save(true);GM.refreshLobby();GM.toast('☁ 클라우드 저장을 불러왔어요');}catch(e){}}
  else pushSave();
}
let saveT=0;
function saveSoon(){clearTimeout(saveT);saveT=setTimeout(pushSave,1500);}
function pushSave(){if(!ready()||!me||me.guest)return;const P=GM.P,d=JSON.stringify(P);if(d===lastSave)return;lastSave=d;send({t:'save',data:d,time:P.t||Date.now(),tro:GM.totalTro()});}

// ═════════ 계정 화면 ═════════
let upMode=false;
function setUp(on){upMode=on;$('acTabIn').classList.toggle('on',!on);$('acTabUp').classList.toggle('on',on);$('acPw2').classList.toggle('hide',!on);$('acNickUp').classList.toggle('hide',!on);$('acGo').textContent=on?'회원가입':'로그인';$('acMsg').textContent='';}
$('acTabIn').onclick=()=>setUp(false);$('acTabUp').onclick=()=>setUp(true);
$('acGo').onclick=async()=>{
  const id=$('acId').value.trim().toLowerCase(),pw=$('acPw').value,m=$('acMsg');
  if(!ID_RE.test(id))return m.textContent='⚠ 아이디는 영문 소문자·숫자·_ 4~16자로 입력해 주세요.';
  if(pw.length<6)return m.textContent='⚠ 비밀번호는 6자 이상이에요.';
  if(upMode&&pw!==$('acPw2').value)return m.textContent='⚠ 비밀번호 확인이 달라요.';
  m.textContent=upMode?'가입하는 중…':'로그인 중…';
  const nick=$('acNickUp').value.trim().slice(0,12);
  try{const j=await rest(IT+(upMode?'accounts:signUp':'accounts:signInWithPassword')+'?key='+FB_KEY,{email:id+'@'+ID_DOMAIN,password:pw,returnSecureToken:true});keep(j);
    if(upMode){const u=await rest(IT+'accounts:update?key='+FB_KEY,{idToken:auth.idToken,displayName:nick||id,returnSecureToken:true}).catch(()=>null);if(u&&u.idToken)keep(u,auth.uid);}
    keepEmail(id);m.textContent='✅ 로그인했어요!';$('acPw').value=$('acPw2').value='';reconnect();}
  catch(e){m.textContent='⚠ '+e.message;}
};
$('acPw').addEventListener('keydown',e=>{if(e.code==='Enter')$('acGo').click();});
// 닉네임은 건우 대전쟁 계정 닉네임(displayName)과 같아요. 여기서 바꾸면 계정 닉네임도 같이 바뀌어요.
$('acNickGo').onclick=async()=>{const n=$('acNick').value.trim(),m=$('acMsg2');if(n.length<2)return m.textContent='닉네임은 2~12자예요';
  m.textContent='바꾸는 중…';
  try{const u=await rest(IT+'accounts:update?key='+FB_KEY,{idToken:await token(),displayName:n,returnSecureToken:true});if(u.idToken)keep(u,auth.uid);
    send({t:'nick',nick:n});GM.P.nick=n;GM.save();m.textContent='✅ 건우 대전쟁 계정 닉네임도 「'+n+'」(으)로 바뀌었어요 (건우 대전쟁은 다시 로그인하면 반영돼요)';}
  catch(e){m.textContent='⚠ '+e.message;}};
$('acLogout').onclick=()=>{logout();refreshAccount();GM.toast('로그아웃했어요');};
function refreshAccount(){
  const inn=!!(me&&!me.guest);
  $('acOut').classList.toggle('hide',inn);$('acIn').classList.toggle('hide',!inn);
  $('acServer').textContent=ready()?'🟢 서버 연결됨':SERVER?'🟡 서버 연결 중':'서버 주소 없음';
  if(inn){$('acWho').textContent=me.login||(auth&&auth.email||'').replace('@'+ID_DOMAIN,'')||me.uid.slice(0,8);$('acCode').textContent=me.code;$('acNick').value=me.nick||'';}
  $('btnAccount').textContent=inn?'👤 '+(me.nick||'닉네임 정하기'):me?'👤 게스트 · 로그인':'👤 로그인';
  $('frMyCode').textContent=inn?me.code:'로그인 필요';
}
function askNick(){
  setTimeout(()=>{const n=prompt('건우스타즈에서 쓸 닉네임을 정해 주세요 (2~12자)',GM.P.nick||'');if(n&&n.trim().length>=2){send({t:'nick',nick:n.trim()});GM.P.nick=n.trim();GM.save();}},300);
}
$('btnAccount').onclick=()=>{refreshAccount();GM.show('account');};

// ═════════ 친구 ═════════
const ST={on:'온라인',room:'친선전 방',queue:'매칭 중',game:'게임 중',off:'오프라인'};
function frRow(f,btns){return '<div class="fr"><span class="dot '+f.st+'"></span><b>'+esc(f.nick)+'</b><small>🏆 '+f.tro+' · '+ST[f.st]+'</small>'+btns+'</div>';}
function refreshFriends(){
  const list=$('frList');if(!list)return;
  const n=friends.reqIn.length;$('frBadge').textContent=n;$('frBadge').classList.toggle('hide',!n);
  $('frReqH').classList.toggle('hide',!n);$('frOutH').classList.toggle('hide',!friends.reqOut.length);
  $('frReq').innerHTML=friends.reqIn.map(f=>frRow(f,'<button class="mini" data-a="friendAccept" data-u="'+f.uid+'">수락</button><button class="mini gray" data-a="friendDecline" data-u="'+f.uid+'">거절</button>')).join('');
  $('frOut').innerHTML=friends.reqOut.map(f=>frRow(f,'<button class="mini gray" data-a="friendDecline" data-u="'+f.uid+'">취소</button>')).join('');
  const sorted=friends.friends.slice().sort((a,b)=>(a.st==='off')-(b.st==='off')||b.tro-a.tro);
  list.innerHTML=sorted.length?sorted.map(f=>frRow(f,(f.room&&f.st==='room'?'<button class="mini" data-join="'+f.room+'">방 참가</button>':'')+(f.st==='game'?'<button class="mini" data-watch="'+f.uid+'">👁 관전</button>':'')+(room&&f.st!=='off'?'<button class="mini" data-inv="'+f.uid+'">초대</button>':'')+'<button class="mini gray" data-a="friendRemove" data-u="'+f.uid+'" data-n="'+esc(f.nick)+'">삭제</button>')).join(''):'<p class="note">아직 친구가 없어요. 친구 코드를 주고받아 보세요!</p>';
  $('frCount').textContent=friends.friends.length+'명';
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.a){if(b.dataset.a==='friendRemove'&&!confirm(b.dataset.n+' 님을 친구에서 삭제할까요?'))return;send({t:b.dataset.a,uid:b.dataset.u});}
  if(b.dataset.inv)send({t:'roomInvite',uid:b.dataset.inv});
  if(b.dataset.watch){GM.toast('👁 관전 연결 중…');send({t:'watch',uid:b.dataset.watch});}
  if(b.dataset.join){send({t:'roomJoin',code:b.dataset.join,...myBr()});}
});
$('frAdd').onclick=()=>{if(!me||me.guest){$('frMsg').textContent='친구 추가는 로그인해야 쓸 수 있어요 (👤 계정)';return;}const c=$('frCode').value.trim();if(!c)return;$('frMsg').textContent='';send({t:'friendAdd',code:c});$('frCode').value='';};
$('frCode').addEventListener('keydown',e=>{if(e.code==='Enter')$('frAdd').click();});
$('frCopy').onclick=()=>{if(me&&me.code&&!me.guest){navigator.clipboard&&navigator.clipboard.writeText(me.code);GM.toast('친구 코드 복사: '+me.code);}};
function openFriends(){if(!ready())GM.toast('서버에 연결되면 친구 기능을 쓸 수 있어요');refreshAccount();refreshFriends();GM.show('friends');}
$('btnFriends').onclick=openFriends;

// ═════════ 친선전 방 ═════════
const myBr=()=>({br:GM.P.pick,pow:GM.powOf(GM.P.pick),tro:GM.tro(GM.P.pick)});
function openFriendly(){
  if(!ready()){GM.toast(SERVER?'서버에 연결 중이에요. 잠시 후 다시 눌러 주세요':'서버 주소가 설정되지 않았어요');return;}
  if(room)return GM.show('room');
  $('roomEntryMsg').textContent='';GM.show('roomEntry');
}
$('btnFriendly').onclick=openFriendly;
$('roomNew').onclick=()=>send({t:'roomCreate',mode:GM.P.mode,...myBr()});
$('roomJoinGo').onclick=()=>{const c=$('roomJoinCode').value.trim().toUpperCase();if(c.length<5)return $('roomEntryMsg').textContent='방 코드 5자리를 입력해 주세요';send({t:'roomJoin',code:c,...myBr()});};
$('roomJoinCode').addEventListener('keydown',e=>{if(e.code==='Enter')$('roomJoinGo').click();});
function leaveRoom(){send({t:'roomLeave'});room=null;GM.show('lobby');}
$('roomLeave').onclick=leaveRoom;
$('roomCopy').onclick=()=>{if(room){navigator.clipboard&&navigator.clipboard.writeText(room.code);GM.toast('방 코드 복사: '+room.code);}};
function roomStart(){if(room&&me&&room.host===me.uid)send({t:'roomStart'});}
$('roomStart').onclick=roomStart;
$('roomBots').onclick=()=>send({t:'roomBotsAll'});
const sendChat=()=>{const v=$('roomMsg').value.trim();if(v){send({t:'roomChat',text:v});$('roomMsg').value='';}};
$('roomSend').onclick=sendChat;$('roomMsg').addEventListener('keydown',e=>{if(e.code==='Enter'){e.preventDefault();sendChat();}});
$('roomQuick').innerHTML=['안녕! 👋','준비됐어!','잠깐만!','ㄱㄱ','GG 👍','하하 😆'].map(t=>'<button data-q="'+t+'">'+t+'</button>').join('');
$('roomQuick').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.q)send({t:'roomChat',text:b.dataset.q});};
function renderRoom(){
  if(!room||!me)return;
  const host=room.host===me.uid,cap=room.slots.length,team=cap===6;
  $('roomCode').textContent=room.code;
  const names=MODE_NAMES();
  $('roomModes').innerHTML=Object.keys(GM.MODES).map(k=>'<button class="'+(k===room.mode?'on':'')+'" data-mode="'+k+'"'+(host?'':' disabled')+'>'+names[k]+'</button>').join('');
  const slotHtml=(s,i)=>{const red=team&&i>=3;
    if(!s)return '<div class="slot'+(red?' red':'')+'" data-slot="'+i+'"><b>빈 자리</b><small>'+(host?'눌러서 이동 · 길게: 봇':'눌러서 이동')+'</small>'+(host?'<button class="mini" data-bot="'+i+'">🤖 봇</button>':'')+'</div>';
    if(s.bot)return '<div class="slot bot'+(red?' red':'')+'" data-slot="'+i+'"><b>🤖 봇</b><small>무작위 캐릭터</small>'+(host?'<button class="mini gray" data-bot="'+i+'">빼기</button>':'')+'</div>';
    return '<div class="slot p'+(red?' red':'')+(s.uid===me.uid?' me':'')+'" data-slot="'+i+'"><canvas width="90" height="80" data-br="'+esc(s.br)+'"></canvas><b>'+(s.uid===room.host?'<span class="crown">👑</span> ':'')+esc(s.nick)+'</b><small>'+esc((GM.BRM[s.br]||{}).name||s.br)+' · 파워 '+s.pow+'</small></div>';};
  const box=$('roomSlots');
  if(team)box.innerHTML='<div class="team-row"><span class="lbl" style="background:#3d8bff">파랑 팀</span>'+room.slots.slice(0,3).map((s,i)=>slotHtml(s,i)).join('')+'</div><div class="team-row"><span class="lbl" style="background:#ff4a4a">빨강 팀</span>'+room.slots.slice(3).map((s,i)=>slotHtml(s,i+3)).join('')+'</div>';
  else box.innerHTML='<div class="team-row" style="flex-wrap:wrap">'+room.slots.map((s,i)=>slotHtml(s,i)).join('')+'</div>';
  for(const c of box.querySelectorAll('canvas[data-br]')){const b=GM.BRM[c.dataset.br];if(b){GM.paintIcon(c,b,0.75);GM.onImages(()=>GM.paintIcon(c,b,0.75));}}
  const n=room.slots.filter(Boolean).length,people=room.slots.filter(s=>s&&!s.bot).length;
  $('roomHint').textContent=(host?'👑 내가 방장이에요. 모드를 고르고, 빈자리를 눌러 팀을 바꾸거나 봇을 넣은 뒤 시작하세요.':'방장이 시작하기를 기다리는 중… 빈자리를 누르면 그 자리로 옮겨요.')+' (사람 '+people+'명 · 전체 '+n+'/'+cap+') · 친선전은 트로피가 바뀌지 않아요.';
  $('roomStart').disabled=!host||n<2;$('roomBots').disabled=!host;
  $('roomStart').firstChild.textContent=host?'시작 ':'방장만 시작할 수 있어요 ';
  $('roomChat').innerHTML=room.chat.map(c=>c.sys?'<div class="sys">'+esc(c.text)+'</div>':'<div><b>'+esc(c.nick)+'</b>: '+esc(c.text)+'</div>').join('');
  $('roomChat').scrollTop=1e6;
  refreshRoomFriends();
  // 내 캐릭터가 바뀌었으면 알려요
  const mine=room.slots.find(s=>s&&s.uid===me.uid),b=myBr();if(mine&&(mine.br!==b.br||mine.pow!==b.pow))send({t:'roomBr',...b});
}
$('roomSlots').addEventListener('click',e=>{
  const bot=e.target.closest('[data-bot]');if(bot){e.stopPropagation();send({t:'roomBot',i:+bot.dataset.bot});return;}
  const sl=e.target.closest('[data-slot]');if(sl)send({t:'roomSlot',i:+sl.dataset.slot});
});
$('roomModes').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b&&!b.disabled)send({t:'roomMode',mode:b.dataset.mode});});
function refreshRoomFriends(){
  const box=$('roomFriends');if(!box)return;
  if(!me||me.guest){box.innerHTML='<p class="note">로그인하면 친구를 초대할 수 있어요. 지금은 방 코드를 알려 주세요.</p>';return;}
  const on=friends.friends.filter(f=>f.st!=='off');
  box.innerHTML=on.length?on.map(f=>frRow(f,room&&room.slots.some(s=>s&&s.uid===f.uid)?'<small>방에 있음</small>':'<button class="mini" data-inv="'+f.uid+'">초대</button>')).join(''):'<p class="note">접속한 친구가 없어요. 방 코드 <b>'+(room?room.code:'')+'</b>를 알려 주세요.</p>';
}
// 초대 받기
let inv=null,invT=0;
function showInvite(o){inv=o;$('invText').innerHTML=o.party?'🤝 <b>'+esc(o.nick)+'</b> 님이 같은 팀으로 플레이하자고 초대했어요!':'🎮 <b>'+esc(o.nick)+'</b> 님이 친선전('+esc(MODE_NAMES()[o.mode]||o.mode)+')에 초대했어요!';$('invite').classList.remove('hide');GM.sfx('gem');clearTimeout(invT);invT=setTimeout(()=>$('invite').classList.add('hide'),20000);}
$('invYes').onclick=()=>{$('invite').classList.add('hide');if(!inv)return;if(GM.G&&!GM.G.over){GM.toast('게임이 끝나고 다시 눌러 주세요');return;}if(inv.party)send({t:'partyAccept',from:inv.from,...myBr()});else send({t:'roomJoin',code:inv.code,...myBr()});inv=null;};
$('invNo').onclick=()=>{$('invite').classList.add('hide');inv=null;};

// ═════════ 매칭 ═════════
function queue(mode){
  if(!ready())return GM.startSolo();
  if(party&&me&&party.leader!==me.uid){GM.toast('팀장이 플레이를 누르면 같이 시작해요 👑');return;}
  send({t:'queue',mode:mode||GM.P.mode,...myBr()});
  queueInfo={mode:mode||GM.P.mode,n:1,cap:GM.MODES[mode||GM.P.mode].team?6:8,left:10};renderQueue();
}
function renderQueue(){
  if(!queueInfo)return;if(GM.cur!=='queue')GM.show('queue');
  $('qTitle').textContent=(GM.MODES[queueInfo.mode]||{}).icon+' 매칭 중…';$('qLeft').textContent=queueInfo.left;
  $('qInfo').textContent=(GM.MODES[queueInfo.mode]||{}).name+' · 찾은 사람 '+queueInfo.n+' / '+queueInfo.cap;
}
function unqueue(){send({t:'unqueue'});queueInfo=null;GM.show('lobby');}
$('qCancel').onclick=unqueue;

// ═════════ 로비 팀 (+ 버튼) ═════════
function renderMates(){
  const mates=party&&me?party.members.filter(m=>m.uid!==me.uid):[],lead=party&&me&&party.leader===me.uid;
  for(let i=0;i<2;i++){const el=$('mate'+i);if(!el)continue;const m=mates[i];
    if(!m){el.className='mate';el.innerHTML='<span class="plus">+</span><small>친구 초대</small>';el.onclick=openMatePick;continue;}
    el.className='mate full';el.onclick=null;
    el.innerHTML='<canvas width="90" height="80"></canvas><b>'+(m.uid===party.leader?'👑 ':'')+esc(m.nick)+'</b><small>'+esc((GM.BRM[m.br]||{}).name||'')+' · 파워 '+m.pow+'</small>'+(lead?'<button class="x" title="팀에서 내보내기">×</button>':'');
    const c=el.querySelector('canvas'),b=GM.BRM[m.br];if(b){GM.paintIcon(c,b,0.7);GM.onImages(()=>GM.paintIcon(c,b,0.7));}
    const x=el.querySelector('.x');if(x)x.onclick=e=>{e.stopPropagation();if(confirm(m.nick+' 님을 팀에서 내보낼까요?'))send({t:'partyKick',uid:m.uid});};}
  const pl=$('partyLeave');if(pl)pl.classList.toggle('hide',!party);
  lobbyRefresh();
}
function openMatePick(){
  if(!ready())return GM.toast('서버에 연결되면 친구를 초대할 수 있어요');
  if(!me||me.guest){GM.toast('팀 초대는 로그인해야 쓸 수 있어요');return GM.show('account');}
  const on=friends.friends.filter(f=>f.st!=='off'&&!(party&&party.members.some(m=>m.uid===f.uid)));
  $('mpList').innerHTML=on.length?on.map(f=>frRow(f,'<button class="mini" data-pinv="'+f.uid+'">초대</button>')).join(''):'<p class="note">접속한 친구가 없어요. 🤝 친구에서 친구를 먼저 추가해 보세요!</p>';
  $('matePick').classList.remove('hide');
}
$('mpClose').onclick=()=>$('matePick').classList.add('hide');
$('matePick').onclick=e=>{if(e.target.id==='matePick')$('matePick').classList.add('hide');};
$('mpList').onclick=e=>{const b=e.target.closest('[data-pinv]');if(!b)return;send({t:'partyInvite',uid:b.dataset.pinv});b.disabled=true;b.textContent='보냄';};
$('partyLeave').onclick=()=>{send({t:'partyLeave'});party=null;renderMates();};

// ═════════ 로비 표시 ═════════
function lobbyRefresh(){
  // 내 캐릭터가 바뀌면 팀원에게 알려요
  if(ready()){const b=myBr(),k=b.br+b.pow;if(k!==lastBr){lastBr=k;send({t:'lobbyBr',...b});}}
  const lead=!party||!me||party.leader===me.uid,pb=$('btnPlay');if(pb)pb.classList.toggle('wait',!lead);
  const sub=$('playSub');if(sub)sub.textContent=!lead?'팀장이 시작해요 👑':ready()?(party?'팀 '+party.members.length+'명 · 같은 팀으로 매칭':'온라인 매칭 (최대 10초)'):'봇과 대전 (오프라인)';
  const n=friends.reqIn.length,bd=$('frBadge');if(bd){bd.textContent=n;bd.classList.toggle('hide',!n);}
}

window.GWNET={send,ready,queue,unqueue,openFriendly,openFriends,leaveRoom,roomStart,inRoom:()=>!!room,saveSoon,lobbyRefresh,reconnect};
refreshAccount();renderMates();connect();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!ws)reconnect();});
})();
document.getElementById('btnFull').onclick=()=>window.GWGAME.toggleFull();
