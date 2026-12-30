// 건우스타즈 서버 (건우는 거주자 온라인도 함께: resident.js)
// 하는 일: ① 건우 대전쟁과 같은 Firebase 로그인 확인 ② 닉네임 · 친구 코드 · 친구 추가 · 접속 상태 · 클라우드 저장
//          ③ 친선전 방(초대 · 방 코드 · 팀 자리 · 봇 · 채팅) ④ 매칭(최대 10초 기다리고 빈자리는 AI) ⑤ 대전 데이터 중계
// 대전 계산은 서버가 직접 해요(sim.js). 모두 서버하고만 주고받아서 핑이 똑같아요.
// 게임 코드를 못 받았을 때만 예전처럼 방장(호스트) 브라우저가 계산하고 서버는 중계만 해요.
'use strict';
const http=require('http'),crypto=require('crypto'),fs=require('fs'),path=require('path');
const {WebSocketServer}=require('ws');
const SIM=require('./sim');   // 서버 계산 (헤드리스 방장)
const RES=require('./resident'); // 건우는 거주자 온라인 (광장 · 파티)

const PORT=+process.env.PORT||10000;
const PROJECT=process.env.FIREBASE_PROJECT_ID||'gunwoo-war';
// 접속을 허락할 사이트 주소 (쉼표로 구분). localhost는 개발용으로 항상 허락.
const ORIGINS=(process.env.ALLOWED_ORIGINS||'https://eddie0109.github.io').split(',').map(s=>s.trim()).filter(Boolean);
const DEV_FAKE_AUTH=process.env.DEV_FAKE_AUTH==='1'; // 개발 테스트 전용: 'dev:<uid>' 토큰 허용. 실제 서버에서는 절대 켜지 마세요.
const QUEUE_WAIT=+process.env.QUEUE_WAIT_MS||10000;   // 매칭 최대 대기 시간
const MODES={gem:6,bounty:6,ko:6,sd:8,zone:6,wipe:6,duo:8};                // 모드별 인원
const log=(...a)=>console.log(new Date().toISOString().slice(11,19),...a);

// ═════════ 저장소: Firestore(서비스 계정이 있으면) 또는 메모리+파일 ═════════
let fsdb=null;
if(process.env.FIREBASE_SERVICE_ACCOUNT){
  try{const admin=require('firebase-admin');let sa=process.env.FIREBASE_SERVICE_ACCOUNT.trim();if(!sa.startsWith('{'))sa=Buffer.from(sa,'base64').toString('utf8');
    admin.initializeApp({credential:admin.credential.cert(JSON.parse(sa)),projectId:PROJECT});fsdb=admin.firestore();log('저장소: Firestore (stars_users)');}
  catch(e){log('⚠ FIREBASE_SERVICE_ACCOUNT를 읽지 못했어요. 메모리 저장으로 바꿔요:',e.message);}
}
if(!fsdb)log('저장소: 메모리 + data.json (서버가 다시 시작되면 사라질 수 있어요)');
const FILE=path.join(__dirname,'data.json');
let mem={};try{mem=JSON.parse(fs.readFileSync(FILE,'utf8'));}catch(e){}
let fileT=null;const saveFile=()=>{clearTimeout(fileT);fileT=setTimeout(()=>{try{fs.writeFileSync(FILE,JSON.stringify(mem));}catch(e){}},1500);};
const cache=new Map();
const COL='stars_users';
async function loadProfile(uid){
  if(cache.has(uid))return cache.get(uid);
  let p=null;
  if(fsdb){const s=await fsdb.collection(COL).doc(uid).get();p=s.exists?s.data():null;}else p=mem[uid]||null;
  if(!p){p={uid,nick:'',code:await newCode(),friends:[],reqIn:[],reqOut:[],save:null,tro:0,created:Date.now()};await storeProfile(p);}
  for(const k of ['friends','reqIn','reqOut'])if(!Array.isArray(p[k]))p[k]=[];
  cache.set(uid,p);return p;
}
async function storeProfile(p){
  cache.set(p.uid,p);
  if(p.guest)return;
  if(fsdb)await fsdb.collection(COL).doc(p.uid).set(p);else{mem[p.uid]=p;saveFile();}
}
async function findByCode(code){
  for(const p of cache.values())if(p.code===code)return p;
  if(fsdb){const q=await fsdb.collection(COL).where('code','==',code).limit(1).get();if(!q.empty){const p=q.docs[0].data();cache.set(p.uid,p);return p;}return null;}
  return Object.values(mem).find(p=>p.code===code)||null;
}
const CODE_CH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rndCode=n=>Array.from(crypto.randomBytes(n),b=>CODE_CH[b%CODE_CH.length]).join('');
async function newCode(){for(let i=0;i<20;i++){const c=rndCode(6);if(!(await findByCode(c)))return c;}return rndCode(8);}

// ═════════ Firebase 로그인 토큰 확인 (RS256, Google 공개 인증서) ═════════
let certs={},certsExp=0;
async function getCerts(){
  if(Date.now()<certsExp)return certs;
  const r=await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
  certs=await r.json();const m=/max-age=(\d+)/.exec(r.headers.get('cache-control')||'');certsExp=Date.now()+(m?+m[1]*1000:3600e3);
  return certs;
}
const b64u=s=>Buffer.from(s.replace(/-/g,'+').replace(/_/g,'/'),'base64');
async function verifyToken(tok){
  if(DEV_FAKE_AUTH&&typeof tok==='string'&&tok.startsWith('dev:')){const [uid,name]=tok.slice(4).split('|');return {uid,email:uid+'@users.gunwoo-war.game',name:name||''};}
  const parts=String(tok||'').split('.');if(parts.length!==3)throw new Error('토큰 형식 오류');
  const head=JSON.parse(b64u(parts[0]).toString()),body=JSON.parse(b64u(parts[1]).toString());
  if(head.alg!=='RS256')throw new Error('알고리즘 오류');
  const cert=(await getCerts())[head.kid];if(!cert)throw new Error('인증서 없음');
  const ok=crypto.createVerify('RSA-SHA256').update(parts[0]+'.'+parts[1]).verify(cert,b64u(parts[2]));
  if(!ok)throw new Error('서명 오류');
  const now=Date.now()/1000;
  if(body.aud!==PROJECT||body.iss!=='https://securetoken.google.com/'+PROJECT)throw new Error('프로젝트가 달라요');
  if(!(body.exp>now-30)||!(body.iat<now+300)||!body.sub)throw new Error('만료된 토큰');
  // name = 건우 대전쟁 닉네임(Firebase 계정 displayName). 없으면 아이디 앞부분
  const em=body.email||'';return {uid:body.sub,email:em,name:body.name||(em.endsWith('@users.gunwoo-war.game')?em.split('@')[0]:'')};
}

// ═════════ 접속 관리 ═════════
const online=new Map();   // uid -> ws
const send=(ws,o)=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(o));};
const sendTo=(uid,o)=>send(online.get(uid),o);
const status=uid=>{const ws=online.get(uid);if(!ws)return 'off';if(ws.match)return 'game';if(ws.queue)return 'queue';if(ws.room)return 'room';return 'on';};
const cleanNick=s=>String(s||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12);
async function friendView(p){
  const one=async uid=>{const f=await loadProfile(uid);return {uid,nick:f.nick||'이름 없음',code:f.code,tro:f.tro||0,st:status(uid),room:online.get(uid)&&online.get(uid).room?online.get(uid).room.code:null};};
  return {friends:await Promise.all(p.friends.map(one)),reqIn:await Promise.all(p.reqIn.map(one)),reqOut:await Promise.all(p.reqOut.map(one))};
}
async function pushFriends(uid){const ws=online.get(uid);if(!ws||!ws.p||ws.p.guest)return;send(ws,Object.assign({t:'friends'},await friendView(ws.p)));}
const notifyFriends=p=>{if(p&&!p.guest)for(const f of p.friends)if(online.has(f))pushFriends(f).catch(()=>{});};
const me=ws=>({login:ws.login||'',uid:ws.p.uid,nick:ws.p.nick,code:ws.p.code,guest:!!ws.p.guest,tro:ws.p.tro||0});

// ═════════ 친선전 방 ═════════
const rooms=new Map(); // code -> room
function roomView(r){return {code:r.code,host:r.host,mode:r.mode,slots:r.slots.map(s=>s?(s.bot?{bot:true}:{uid:s.uid,nick:s.nick,br:s.br,pow:s.pow,tro:s.tro}):null),chat:r.chat.slice(-20)};}
function roomPush(r){for(const s of r.slots)if(s&&!s.bot)sendTo(s.uid,{t:'room',room:roomView(r)});}
function resizeRoom(r){
  const cap=MODES[r.mode],old=r.slots,players=old.filter(s=>s&&!s.bot);
  r.slots=Array(cap).fill(null);
  // 사람은 원래 자리 근처로, 넘치면 빈자리로
  for(let i=0;i<Math.min(cap,old.length);i++)if(old[i])r.slots[i]=old[i];
  for(const p of players)if(!r.slots.includes(p)){const i=r.slots.findIndex(s=>!s);if(i>=0)r.slots[i]=p;else{const j=r.slots.findIndex(s=>s&&s.bot);if(j>=0)r.slots[j]=p;}}
}
function leaveRoom(ws){
  const r=ws.room;if(!r)return;ws.room=null;
  const i=r.slots.findIndex(s=>s&&!s.bot&&s.uid===ws.p.uid);if(i>=0)r.slots[i]=null;
  const left=r.slots.filter(s=>s&&!s.bot);
  if(!left.length){rooms.delete(r.code);}
  else{if(r.host===ws.p.uid)r.host=left[0].uid;r.chat.push({sys:1,text:(ws.p.nick||'누군가')+' 님이 나갔어요'});roomPush(r);}
  send(ws,{t:'roomGone'});notifyFriends(ws.p);
}
function joinRoom(ws,r,info){
  if(ws.room===r)return roomPush(r);
  if(ws.room)leaveRoom(ws);
  if(ws.queue)unqueue(ws);
  let i=r.slots.findIndex(s=>!s);if(i<0)i=r.slots.findIndex(s=>s&&s.bot);
  if(i<0)return send(ws,{t:'err',msg:'방이 꽉 찼어요'});
  r.slots[i]={uid:ws.p.uid,nick:ws.p.nick||'게스트',br:info.br||'junchi',pow:clampInt(info.pow,1,9),tro:clampInt(info.tro,0,1e6)};
  ws.room=r;r.chat.push({sys:1,text:(ws.p.nick||'게스트')+' 님이 들어왔어요'});roomPush(r);notifyFriends(ws.p);
}
function setLobby(ws,o){if(o&&o.br)ws.lobby={br:String(o.br).slice(0,20),pow:clampInt(o.pow,1,9),tro:clampInt(o.tro,0,1e6)};}
const clampInt=(v,a,b)=>Math.max(a,Math.min(b,Math.round(+v||0)));

// ═════════ 매칭 ═════════
const queues={gem:[],bounty:[],ko:[],sd:[],zone:[],wipe:[],duo:[]};
// 매칭 표 1장 = 혼자 또는 팀(파티) 전체. 팀은 같은 편으로 들어가요.
function unqueue(ws){
  const tk=ws.queue;if(!tk)return send(ws,{t:'queueOff'});
  const q=queues[tk.mode],i=q.indexOf(tk);if(i>=0)q.splice(i,1);
  for(const w of tk.ws){w.queue=null;send(w,{t:'queueOff'});notifyFriends(w.p);}
}
const tkInfo=w=>({uid:w.p.uid,nick:w.p.nick||'게스트',br:(w.lobby||{}).br||'junchi',pow:(w.lobby||{}).pow||1,tro:(w.lobby||{}).tro||0});
setInterval(()=>{
  const now=Date.now();
  // 로비에서 쉬고 있는 다른 사람(경기·매칭 중이 아님)이 없으면 기다리지 않고 바로 시작해요
  let idle=0;for(const w of online.values())if(w.readyState===1&&!w.match&&!w.queue&&!w.watch)idle++;
  for(const [mode,q] of Object.entries(queues)){
    for(let i=q.length-1;i>=0;i--)if(q[i].ws.some(w=>w.readyState!==1||w.queue!==q[i]))q.splice(i,1);
    if(!q.length)continue;
    const cap=MODES[mode],team=cap===6,first=Math.min(...q.map(t=>t.t0)),timeUp=now-first>=QUEUE_WAIT||(idle===0&&now-first>=800);
    // 먼저 온 표부터 담아요. 팀 모드는 한 팀에 3명까지.
    const sides=[[],[]],pick=[],duo=mode==='duo',pairs=[[],[],[],[]];let n=0;
    for(const tk of q){const k=tk.ws.length;if(n+k>cap)continue;
      // 듀오: 같이 온 두 명은 같은 팀(2칸)에 넣어요
      if(duo){if(k>2)continue;const pi=k===2?pairs.findIndex(p=>!p.length):(pairs.findIndex(p=>p.length===1)>=0?pairs.findIndex(p=>p.length===1):pairs.findIndex(p=>!p.length));if(pi<0)continue;pairs[pi].push(...tk.ws);}
      if(team){const sd=sides[0].length+k<=3&&(sides[0].length<=sides[1].length||sides[1].length+k>3)?0:sides[1].length+k<=3?1:-1;if(sd<0)continue;sides[sd].push(...tk.ws);}
      pick.push(tk);n+=k;if(n>=cap)break;}
    const people=q.reduce((a,t)=>a+t.ws.length,0);
    if(n>=cap||timeUp){
      for(const tk of pick)q.splice(q.indexOf(tk),1);
      const slots=Array(cap).fill(null);
      if(team){sides[0].forEach((w,k)=>slots[k]=w);sides[1].forEach((w,k)=>slots[3+k]=w);}
      else if(duo)pairs.forEach((p,i)=>p.forEach((w,j)=>slots[i*2+j]=w));
      else pick.flatMap(t=>t.ws).forEach((w,k)=>slots[k]=w);
      startMatch(mode,slots.map(w=>w?tkInfo(w):{bot:true}),false);
    }else for(const tk of q)for(const w of tk.ws)send(w,{t:'queue',mode,n:Math.min(people,cap),cap,left:Math.max(0,Math.ceil((QUEUE_WAIT-(now-first))/1000))});
  }
},500);

// ═════════ 팀 (로비 파티 · 최대 3명) ═════════
const parties=new Map();let partySeq=1;
function partyView(pt){return {id:pt.id,leader:pt.leader,members:pt.members.map(u=>{const w=online.get(u);return w?{uid:u,...tkInfo(w)}:null;}).filter(Boolean)};}
function partyPush(pt){const v=partyView(pt);for(const u of pt.members)sendTo(u,{t:'party',party:v});}
function partyLeave(ws){
  const pt=ws.party;if(!pt)return;ws.party=null;
  if(ws.queue)unqueue(ws);
  pt.members=pt.members.filter(u=>u!==ws.p.uid);send(ws,{t:'partyGone'});
  if(pt.members.length<2){for(const u of pt.members){const w=online.get(u);if(w){w.party=null;send(w,{t:'partyGone'});}}parties.delete(pt.id);}
  else{if(pt.leader===ws.p.uid)pt.leader=pt.members[0];for(const u of pt.members)sendTo(u,{t:'toast',msg:(ws.p.nick||'친구')+' 님이 팀에서 나갔어요'});partyPush(pt);}
}

// ═════════ 대전 (중계) ═════════
const matches=new Map();let matchSeq=1;
function startMatch(mode,slots,friendly){
  const players=slots.filter(s=>s&&s.uid);if(!players.length)return;
  const id='m'+(matchSeq++),m={id,mode,host:players[0].uid,friendly,members:new Set(players.map(p=>p.uid)),t0:Date.now(),slots,watchers:new Set(),init:null,tiles:[],sim:null};
  matches.set(id,m);
  // 서버 계산을 먼저 시도해요
  if(SIM.ready&&process.env.SERVER_SIM!=='0')m.host='@srv';
  const host=m.host;
  for(const p of players){const ws=online.get(p.uid);if(!ws){m.members.delete(p.uid);continue;}if(ws.queue){ws.queue=null;}ws.match=m;
    send(ws,{t:'match',id,mode,host,friendly,you:p.uid,slots});}
  if(host==='@srv'){
    try{m.sim=SIM.create(m,o=>simOut(m,o));}catch(e){log('서버 계산 시작 실패:',e.message);m.sim=null;}
    if(!m.sim){m.host=players.find(p=>m.members.has(p.uid))?.uid||players[0].uid;for(const u of m.members)sendTo(u,{t:'match',id,mode,host:m.host,friendly,you:u,slots});}
  }
  log('대전 시작',id,mode,friendly?'친선':'매칭',players.length+'명',m.sim?'(서버 계산 '+m.sim.ver+')':'(방장 계산)');
  for(const p of players)notifyFriends(online.get(p.uid)&&online.get(p.uid).p);
}
// 서버 계산이 보낸 메시지를 경기 참가자와 관전자에게 나눠 줘요
function relay(m,o){
  const s=JSON.stringify(o);
  for(const u of m.members){const w=online.get(u);if(w&&w.readyState===1&&w.match===m&&u!==m.host)w.send(s);}
  if(o.t==='init')m.init=o.init;
  if(o.t==='snap'&&o.s&&Array.isArray(o.s.tl)&&o.s.tl.length&&m.tiles.length<4000)m.tiles.push(...o.s.tl);
  for(const w of m.watchers)if(w.readyState===1&&w.watch===m)w.send(s);
  if(o.t==='end')closeMatch(m);
}
function closeMatch(m){
  if(m.sim){m.sim.stop();}
  for(const w of m.watchers)if(w.watch===m)w.watch=null;m.watchers.clear();
  for(const u of m.members){const w=online.get(u);if(w&&w.match===m)w.match=null;}
  matches.delete(m.id);for(const u of m.members)notifyFriends(online.get(u)&&online.get(u).p);
}
function simOut(m,o){
  if(o.t==='simError'){for(const u of m.members){const w=online.get(u);if(w&&w.match===m){w.match=null;send(w,{t:'hostLeft'});}}endWatch(m,'경기가 끝났어요');m.sim=null;matches.delete(m.id);return;}
  if(o.t==='init'||o.t==='snap'||o.t==='end'||o.t==='ev')relay(m,o);
}
function leaveMatch(ws,why){
  const m=ws.match;if(!m)return;ws.match=null;m.members.delete(ws.p.uid);
  if(m.sim){m.sim.left(ws.p.uid);if(!m.members.size){m.sim.stop();endWatch(m,'경기가 끝났어요');matches.delete(m.id);}notifyFriends(ws.p);return;}
  if(m.host===ws.p.uid){for(const u of m.members){const w=online.get(u);if(w&&w.match===m){w.match=null;send(w,{t:'hostLeft'});}}endWatch(m,'경기가 끝났어요 (방장이 나갔어요)');matches.delete(m.id);}
  else sendTo(m.host,{t:'left',uid:ws.p.uid,why:why||''});
  if(!m.members.size){endWatch(m,'경기가 끝났어요');matches.delete(m.id);}
  notifyFriends(ws.p);
}
function endWatch(m,msg){for(const w of m.watchers)if(w.watch===m){w.watch=null;send(w,{t:'watchEnd',msg});}m.watchers.clear();}
function unwatch(ws){const m=ws.watch;if(!m)return;ws.watch=null;m.watchers.delete(ws);}

// ═════════ 메시지 처리 ═════════
async function onMsg(ws,raw){
  let o;try{o=JSON.parse(raw);}catch(e){return;}
  const t=o.t;
  if(typeof t==='string'&&t.startsWith('r_')){RES.onMsg(ws,o);return;}
  // 대전 중계는 가장 자주 오니까 먼저
  if(t==='in'||t==='snap'||t==='init'||t==='end'||t==='ev'){
    const m=ws.match;if(!m)return;
    if(t==='in'){o.from=ws.p.uid;if(m.sim)m.sim.input(o);else if(ws.p.uid!==m.host)sendTo(m.host,o);return;}
    if(m.sim||ws.p.uid!==m.host)return;  // 서버 계산 중에는 플레이어가 보낸 화면 상태를 쓰지 않아요
    // 방장 계산(예전 방식): 손님과 관전자에게 그대로 전해요
    relay(m,o);
    return;
  }
  if(t==='ping')return send(ws,{t:'pong',c:o.c});
  if(t==='auth'||t==='guest'){
    let p;
    if(t==='auth'){let who;try{who=await verifyToken(o.token);}catch(e){return send(ws,{t:'authFail',msg:'로그인 확인 실패: '+e.message});}p=await loadProfile(who.uid);
      ws.login=String(who.email||'').endsWith('@users.gunwoo-war.game')?who.email.split('@')[0]:'';
      const nm=cleanNick(who.name);if(nm&&p.nick!==nm){p.nick=nm;await storeProfile(p);}}
    else{const uid='g_'+rndCode(10);p={uid,guest:true,nick:cleanNick(o.nick)||('게스트'+Math.floor(1000+Math.random()*9000)),code:'',friends:[],reqIn:[],reqOut:[]};cache.set(uid,p);}
    const old=online.get(p.uid);if(old&&old!==ws){send(old,{t:'kicked',msg:'다른 곳에서 접속해서 연결이 끊겼어요'});cleanup(old);try{old.close();}catch(e){}}
    ws.p=p;online.set(p.uid,ws);
    send(ws,{t:'hello',me:me(ws),save:p.guest?null:p.save});
    if(!p.guest){await pushFriends(p.uid);notifyFriends(p);}
    return;
  }
  if(!ws.p)return send(ws,{t:'err',msg:'먼저 로그인해 주세요'});
  const p=ws.p;
  switch(t){
    case 'nick':{const n=cleanNick(o.nick);if(n.length<2)return send(ws,{t:'err',msg:'닉네임은 2~12자로 해 주세요'});p.nick=n;await storeProfile(p);send(ws,{t:'me',me:me(ws)});notifyFriends(p);
      if(ws.room){const s=ws.room.slots.find(s=>s&&s.uid===p.uid);if(s)s.nick=n;roomPush(ws.room);}break;}
    case 'save':{if(p.guest)return;const d=String(o.data||'');if(d.length>60000)return send(ws,{t:'err',msg:'저장 데이터가 너무 커요'});p.save={d,t:+o.time||Date.now()};p.tro=clampInt(o.tro,0,1e7);await storeProfile(p);break;}
    case 'friendAdd':{
      if(p.guest)return send(ws,{t:'err',msg:'친구 추가는 로그인해야 쓸 수 있어요'});
      const code=String(o.code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');const f=code&&await findByCode(code);
      if(!f||f.guest)return send(ws,{t:'err',msg:'그 친구 코드를 찾을 수 없어요'});
      if(f.uid===p.uid)return send(ws,{t:'err',msg:'내 코드예요!'});
      if(p.friends.includes(f.uid))return send(ws,{t:'err',msg:'이미 친구예요'});
      if(p.reqIn.includes(f.uid)){return onMsg(ws,JSON.stringify({t:'friendAccept',uid:f.uid}));}
      if(p.friends.length>=100)return send(ws,{t:'err',msg:'친구는 100명까지예요'});
      if(!p.reqOut.includes(f.uid))p.reqOut.push(f.uid);if(!f.reqIn.includes(p.uid))f.reqIn.push(p.uid);
      await storeProfile(p);await storeProfile(f);
      send(ws,{t:'toast',msg:(f.nick||'친구')+' 님에게 친구 요청을 보냈어요'});await pushFriends(p.uid);
      sendTo(f.uid,{t:'toast',msg:'🤝 '+(p.nick||'누군가')+' 님이 친구 요청을 보냈어요'});await pushFriends(f.uid);break;}
    case 'friendAccept':case 'friendDecline':case 'friendRemove':{
      const f=await loadProfile(String(o.uid||''));if(!f||f.guest)return;
      const rm=(a,x)=>{const i=a.indexOf(x);if(i>=0)a.splice(i,1);};
      rm(p.reqIn,f.uid);rm(p.reqOut,f.uid);rm(f.reqIn,p.uid);rm(f.reqOut,p.uid);
      if(t==='friendAccept'){if(!p.friends.includes(f.uid))p.friends.push(f.uid);if(!f.friends.includes(p.uid))f.friends.push(p.uid);sendTo(f.uid,{t:'toast',msg:'🤝 '+(p.nick||'친구')+' 님과 친구가 됐어요'});}
      if(t==='friendRemove'){rm(p.friends,f.uid);rm(f.friends,p.uid);}
      await storeProfile(p);await storeProfile(f);await pushFriends(p.uid);await pushFriends(f.uid);break;}
    case 'roomCreate':{
      if(ws.match)return;const mode=MODES[o.mode]?o.mode:'gem';let code;do{code=rndCode(5);}while(rooms.has(code));
      const r={code,host:p.uid,mode,slots:Array(MODES[mode]).fill(null),chat:[]};rooms.set(code,r);joinRoom(ws,r,o);break;}
    case 'roomJoin':{const r=rooms.get(String(o.code||'').toUpperCase().trim());if(!r)return send(ws,{t:'err',msg:'방을 찾을 수 없어요 (코드 확인)'});if(ws.match)return;joinRoom(ws,r,o);break;}
    case 'roomLeave':leaveRoom(ws);break;
    case 'roomInvite':{const r=ws.room;if(!r)return;const f=String(o.uid||'');if(!p.friends.includes(f))return;
      if(!online.has(f))return send(ws,{t:'err',msg:'친구가 접속해 있지 않아요'});
      sendTo(f,{t:'invite',from:p.uid,nick:p.nick||'친구',code:r.code,mode:r.mode});send(ws,{t:'toast',msg:'초대를 보냈어요'});break;}
    case 'roomSlot':{const r=ws.room;if(!r)return;const i=clampInt(o.i,0,r.slots.length-1),cur=r.slots.findIndex(s=>s&&s.uid===p.uid);
      if(cur<0||cur===i)return;const tgt=r.slots[i];if(tgt&&!tgt.bot)return;r.slots[i]=r.slots[cur];r.slots[cur]=tgt||null;roomPush(r);break;}
    case 'roomBot':{const r=ws.room;if(!r||r.host!==p.uid)return;const i=clampInt(o.i,0,r.slots.length-1),s=r.slots[i];if(s&&!s.bot)return;r.slots[i]=s?null:{bot:true};roomPush(r);break;}
    case 'roomBotsAll':{const r=ws.room;if(!r||r.host!==p.uid)return;const fill=r.slots.some(s=>!s);r.slots=r.slots.map(s=>s&&!s.bot?s:(fill?{bot:true}:null));roomPush(r);break;}
    case 'roomMode':{const r=ws.room;if(!r||r.host!==p.uid||!MODES[o.mode])return;r.mode=o.mode;resizeRoom(r);roomPush(r);break;}
    case 'roomBr':{const r=ws.room;if(!r)return;const s=r.slots.find(s=>s&&s.uid===p.uid);if(s){s.br=String(o.br||'junchi').slice(0,20);s.pow=clampInt(o.pow,1,9);s.tro=clampInt(o.tro,0,1e6);roomPush(r);}break;}
    case 'roomChat':{const r=ws.room;if(!r)return;const text=String(o.text||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,60);if(!text)return;r.chat.push({nick:p.nick||'게스트',text});if(r.chat.length>40)r.chat.splice(0,20);roomPush(r);break;}
    case 'roomStart':{const r=ws.room;if(!r||r.host!==p.uid)return;
      const slots=r.slots.map(s=>s?(s.bot?{bot:true}:{uid:s.uid,nick:s.nick,br:s.br,pow:s.pow,tro:s.tro}):null);
      if(slots.filter(Boolean).length<2)return send(ws,{t:'err',msg:'2명 이상(봇 포함) 있어야 시작할 수 있어요'});
      startMatch(r.mode,slots.map(s=>s||{none:true}),true);break;}
    case 'queue':{if(ws.match)return;const mode=MODES[o.mode]?o.mode:'gem';setLobby(ws,o);
      const pt=ws.party;if(pt&&pt.leader!==p.uid)return send(ws,{t:'err',msg:'팀장이 플레이를 눌러야 시작해요'});
      const group=pt?pt.members.map(u=>online.get(u)).filter(w=>w&&!w.match):[ws];
      for(const w of group){if(w.room)leaveRoom(w);if(w.queue)unqueue(w);}
      const tk={mode,ws:group,t0:Date.now()};for(const w of group){w.queue=tk;notifyFriends(w.p);}queues[mode].push(tk);
      const n=queues[mode].reduce((a,t)=>a+t.ws.length,0);
      for(const w of group)send(w,{t:'queue',mode,n:Math.min(n,MODES[mode]),cap:MODES[mode],left:Math.ceil(QUEUE_WAIT/1000)});break;}
    case 'lobbyBr':{setLobby(ws,o);if(ws.party)partyPush(ws.party);break;}
    case 'partyInvite':{const f=String(o.uid||'');if(p.guest||!p.friends.includes(f))return;
      const fw=online.get(f);if(!fw)return send(ws,{t:'err',msg:'친구가 접속해 있지 않아요'});
      if(ws.party&&ws.party.members.length>=3)return send(ws,{t:'err',msg:'팀은 3명까지예요'});
      if(ws.party&&ws.party.members.includes(f))return;
      sendTo(f,{t:'partyInvite',from:p.uid,nick:p.nick||'친구'});ws.partyInv=ws.partyInv||new Set();ws.partyInv.add(f);send(ws,{t:'toast',msg:'팀 초대를 보냈어요'});break;}
    case 'partyAccept':{const lw=online.get(String(o.from||''));if(!lw||!lw.partyInv||!lw.partyInv.has(p.uid))return send(ws,{t:'err',msg:'초대가 끝났어요'});
      lw.partyInv.delete(p.uid);if(ws.match||lw.match)return send(ws,{t:'err',msg:'지금은 들어갈 수 없어요 (게임 중)'});
      let pt=lw.party;if(pt&&pt.members.length>=3)return send(ws,{t:'err',msg:'팀이 꽉 찼어요'});
      if(ws.party===pt&&pt)return;if(ws.party)partyLeave(ws);
      if(!pt){pt={id:'p'+(partySeq++),leader:lw.p.uid,members:[lw.p.uid]};parties.set(pt.id,pt);lw.party=pt;}
      if(lw.queue)unqueue(lw);if(ws.queue)unqueue(ws);
      pt.members.push(p.uid);ws.party=pt;setLobby(ws,o);partyPush(pt);sendTo(pt.leader,{t:'toast',msg:'🤝 '+(p.nick||'친구')+' 님이 팀에 들어왔어요'});break;}
    case 'partyLeave':partyLeave(ws);break;
    case 'partyKick':{const pt=ws.party;if(!pt||pt.leader!==p.uid)return;const w=online.get(String(o.uid||''));if(w&&w.party===pt&&w!==ws){partyLeave(w);sendTo(w.p.uid,{t:'toast',msg:'팀에서 나왔어요'});}break;}
    case 'unqueue':unqueue(ws);break;
    case 'leaveMatch':leaveMatch(ws,'나감');break;
    case 'watch':{const f=String(o.uid||'');if(!p.friends.includes(f))return send(ws,{t:'err',msg:'친구만 관전할 수 있어요'});
      const fw=online.get(f),m=fw&&fw.match;if(!m)return send(ws,{t:'err',msg:'친구가 지금 경기 중이 아니에요'});if(!m.init)return send(ws,{t:'err',msg:'경기가 막 시작하는 중이에요. 잠시 뒤에 다시 눌러 주세요'});
      if(ws.match||ws.queue)return send(ws,{t:'err',msg:'경기나 매칭 중에는 관전할 수 없어요'});if(m.watchers.size>=8)return send(ws,{t:'err',msg:'관전자가 너무 많아요'});
      unwatch(ws);ws.watch=m;m.watchers.add(ws);send(ws,{t:'watchStart',id:m.id,mode:m.mode,friendly:m.friendly,slots:m.slots,init:m.init,tiles:m.tiles,target:f});break;}
    case 'unwatch':unwatch(ws);break;
  }
}
function cleanup(ws){
  RES.cleanup(ws);
  if(ws._clean)return;ws._clean=true;
  unwatch(ws);if(ws.queue)unqueue(ws);if(ws.party)partyLeave(ws);if(ws.room)leaveRoom(ws);if(ws.match)leaveMatch(ws,'연결 끊김');
  if(ws.p&&online.get(ws.p.uid)===ws){online.delete(ws.p.uid);notifyFriends(ws.p);if(ws.p.guest)cache.delete(ws.p.uid);}
}

// ═════════ HTTP + WebSocket ═════════
const server=http.createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*'});
  res.end(JSON.stringify({ok:true,name:'gwstars-server',online:online.size,resident:RES.count(),rooms:rooms.size,matches:matches.size,storage:fsdb?'firestore':'memory'}));
});
const okOrigin=o=>!o||ORIGINS.includes(o)||/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
const wss=new WebSocketServer({server,maxPayload:256*1024,verifyClient:info=>okOrigin(info.origin)});
wss.on('connection',ws=>{
  ws.alive=true;ws.on('pong',()=>{ws.alive=true;});
  ws.on('message',d=>{onMsg(ws,d.toString()).catch(e=>{log('오류',e.message);send(ws,{t:'err',msg:'서버 오류: '+e.message});});});
  ws.on('close',()=>cleanup(ws));ws.on('error',()=>cleanup(ws));
  send(ws,{t:'welcome',modes:MODES,wait:QUEUE_WAIT});
});
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){cleanup(ws);ws.terminate();continue;}ws.alive=false;try{ws.ping();}catch(e){}}},25000);
server.listen(PORT,()=>log('건우스타즈 서버 시작 :'+PORT,'허락 주소:',ORIGINS.join(', ')));
