// 건우는 거주자 · 온라인 서버 부분
// 하는 일: ① 분수 광장(채널당 최대 20명)에서 서로 보이기 ② 파티(코드 · 공개 목록 · 준비 · 강퇴 · 채팅 · 출발)
//          ③ 출발한 파티끼리 집·벙커·탐사에서 서로 위치 주고받기 ④ 같은 집(같은 seed) · 아이템 줍기 · 벙커 보관함·생존 상태 공유(r_ev 중계)
// 건우스타즈 로그인과 따로 움직여요(닉네임만 써요). 메시지 이름은 모두 r_ 로 시작해요.
'use strict';
const crypto=require('crypto');
const CH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code6=()=>Array.from(crypto.randomBytes(6),b=>CH[b%CH.length]).join('');
const PLAZA_CAP=20,PARTY_MAX=4,TICK=100;
const players=new Map();   // id -> ws
const parties=new Map();   // code -> party
const plazas=[];           // [{n, set:Set<ws>}]
const send=(ws,o)=>{try{if(ws.readyState===1)ws.send(JSON.stringify(o));}catch(e){}};
const clean=(s,n)=>String(s==null?'':s).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
const cid=s=>/^[a-z0-9_]{1,20}$/.test(String(s||''))?String(s):'junchi';
const num=(v,lim)=>{v=+v;return Number.isFinite(v)?Math.max(-lim,Math.min(lim,Math.round(v*100)/100)):0;};

function joinPlaza(ws){
  let pz=plazas.find(p=>p.set.size<PLAZA_CAP);
  if(!pz){pz={n:plazas.length+1,set:new Set()};plazas.push(pz);}
  pz.set.add(ws);ws.r.plaza=pz;
}
function leavePlaza(ws){const pz=ws.r.plaza;if(pz){pz.set.delete(ws);ws.r.plaza=null;}}
// 지금 같은 공간(광장 채널 또는 출발한 파티)에 있는 사람들
function space(ws){
  const r=ws.r;
  if(r.inst&&r.party)return r.party.members.map(id=>players.get(id)).filter(w=>w&&w.r.inst);
  return r.plaza?[...r.plaza.set].filter(w=>!w.r.inst):[];
}
function partyView(pt){
  return {code:pt.code,leaderId:pt.leader,open:pt.open,count:pt.count,
    members:pt.members.map(id=>{const w=players.get(id);return w?{id,nick:w.r.nick,charId:w.r.charId,ready:!!w.r.ready}:null;}).filter(Boolean)};
}
function partyPush(pt){const v=partyView(pt);for(const id of pt.members){const w=players.get(id);if(w)send(w,{t:'r_party',party:v});}}
function partySys(pt,text){for(const id of pt.members){const w=players.get(id);if(w)send(w,{t:'r_chat',sys:1,text});}}
function stopCount(pt){if(pt.timer){clearInterval(pt.timer);pt.timer=null;pt.count=null;}}
function leaveParty(ws,why){
  const pt=ws.r.party;if(!pt)return;
  ws.r.party=null;ws.r.ready=false;ws.r.inst=false;
  pt.members=pt.members.filter(id=>id!==ws.r.id);
  send(ws,{t:'r_party',party:null});
  if(!pt.members.length){stopCount(pt);parties.delete(pt.code);return;}
  if(pt.leader===ws.r.id)pt.leader=pt.members[0];
  stopCount(pt);partySys(pt,ws.r.nick+(why==='kick'?' 님을 내보냈어요':' 님이 파티를 나갔어요'));partyPush(pt);
}
function joinParty(ws,pt){
  if(ws.r.party===pt)return;
  if(pt.members.length>=PARTY_MAX)return send(ws,{t:'r_err',msg:'파티가 가득 찼어요 (최대 4명)'});
  if(pt.started&&pt.members.some(id=>{const w=players.get(id);return w&&w.r.inst;}))return send(ws,{t:'r_err',msg:'이미 출발한 파티예요. 돌아오면 다시 참가해 주세요'});
  if(ws.r.party)leaveParty(ws);
  pt.members.push(ws.r.id);ws.r.party=pt;ws.r.ready=false;stopCount(pt);
  partySys(pt,ws.r.nick+' 님이 파티에 들어왔어요');partyPush(pt);
}
const allReady=pt=>pt.members.every(id=>{const w=players.get(id);return w&&(id===pt.leader||w.r.ready);});

function onMsg(ws,o){
  const t=o.t;
  if(t==='r_hello'){
    if(!ws.r){ws.r={id:'r'+crypto.randomBytes(5).toString('hex'),x:0,y:0,z:7,f:0,a:'idle',sc:'start',inst:false,ready:false,party:null,plaza:null,roster:''};players.set(ws.r.id,ws);joinPlaza(ws);}
    ws.r.nick=clean(o.nick,12)||'주민';ws.r.charId=cid(o.charId);
    send(ws,{t:'r_welcome',id:ws.r.id,plaza:ws.r.plaza?ws.r.plaza.n:1});
    if(ws.r.party)partyPush(ws.r.party);
    return true;
  }
  if(!t||!t.startsWith('r_'))return false;
  const r=ws.r;if(!r)return true;
  const pt=r.party;
  switch(t){
    case 'r_me':r.nick=clean(o.nick,12)||r.nick;r.charId=cid(o.charId);if(pt)partyPush(pt);break;
    case 'r_pos':r.x=num(o.x,500);r.y=num(o.y,50);r.z=num(o.z,500);r.f=num(o.f,100);r.a=/^(idle|walk|swing|hide)$/.test(o.a)?o.a:'idle';r.sc=clean(o.sc,24);break;
    case 'r_back':if(r.inst){r.inst=false;r.ready=false;if(pt)partyPush(pt);}break; // 광장으로 돌아옴
    case 'r_pcreate':{if(pt)leaveParty(ws);let c;do c=code6();while(parties.has(c));const np={code:c,leader:r.id,open:true,members:[r.id],started:false,timer:null,count:null};parties.set(c,np);r.party=np;r.ready=false;
      send(ws,{t:'r_chat',sys:1,text:'파티를 만들었어요. 초대 코드: '+c});partyPush(np);break;}
    case 'r_pjoin':{const p2=parties.get(clean(o.code,6).toUpperCase());if(!p2)return send(ws,{t:'r_err',msg:'파티를 찾을 수 없어요 (코드 확인)'}),true;joinParty(ws,p2);break;}
    case 'r_pleave':leaveParty(ws);break;
    case 'r_pkick':{if(!pt||pt.leader!==r.id)break;const w=players.get(String(o.id||''));if(w&&w.r.party===pt&&w!==ws){leaveParty(w,'kick');send(w,{t:'r_err',msg:'파티에서 나오게 됐어요'});}break;}
    case 'r_pready':if(pt&&pt.leader!==r.id){r.ready=!r.ready;if(!r.ready)stopCount(pt);partySys(pt,r.nick+(r.ready?' 님이 준비를 마쳤어요':' 님이 준비를 취소했어요'));partyPush(pt);}break;
    case 'r_popen':if(pt&&pt.leader===r.id){pt.open=!pt.open;partyPush(pt);}break;
    case 'r_pstart':{
      if(!pt||pt.leader!==r.id)break;
      if(pt.timer){stopCount(pt);partySys(pt,'시작을 취소했어요');partyPush(pt);break;}
      if(!allReady(pt)){send(ws,{t:'r_err',msg:'아직 준비 안 된 사람이 있어요'});break;}
      pt.count=5;partySys(pt,'5초 뒤 출발해요…');partyPush(pt);
      pt.timer=setInterval(()=>{
        if(!parties.has(pt.code))return stopCount(pt);
        pt.count--;
        if(pt.count>0){partySys(pt,pt.count+'…');partyPush(pt);return;}
        stopCount(pt);pt.started=true;const seed=1+crypto.randomBytes(4).readUInt32BE(0)%2147483000;pt.seed=seed;
        for(const id of pt.members){const w=players.get(id);if(w){w.r.inst=true;w.r.ready=false;send(w,{t:'r_depart',seed});}}
        partySys(pt,'🚀 출발! 모두 우리 집으로');partyPush(pt);
      },1000);
      break;}
    case 'r_plist':{const list=[...parties.values()].filter(p=>p.open&&p!==pt&&p.members.length<PARTY_MAX&&!p.members.some(id=>{const w=players.get(id);return w&&w.r.inst;}))
      .slice(0,12).map(p=>{const lw=players.get(p.leader);return {code:p.code,leader:lw?lw.r.nick:'?',charId:lw?lw.r.charId:'junchi',count:p.members.length};});
      send(ws,{t:'r_plist',list});break;}
    case 'r_ev':{ // 파티끼리 같이 쓰는 것(집 아이템 줍기·벙커 보관함·생존 상태)을 그대로 전해요
      if(!pt||!r.inst)break;const k=clean(o.k,10);if(!k)break;
      const msg=JSON.stringify({...o,t:'r_ev',from:r.id});if(msg.length>20000)break;
      for(const id of pt.members){const w=players.get(id);if(w&&w!==ws&&w.r.inst&&w.readyState===1)w.send(msg);}
      break;}
    case 'r_chat':{const text=clean(o.text,80);if(!text)break;
      const to=pt?pt.members.map(id=>players.get(id)).filter(Boolean):space(ws);
      for(const w of to)send(w,{t:'r_chat',from:r.nick,text,party:!!pt});break;}
  }
  return true;
}
function cleanup(ws){
  if(!ws.r||ws.r.gone)return;ws.r.gone=true;
  leaveParty(ws);leavePlaza(ws);players.delete(ws.r.id);
}
// 0.1초마다 같은 공간 사람들 위치를 보내요. 이름·캐릭터 목록은 바뀌었을 때만.
setInterval(()=>{
  for(const ws of players.values()){
    const sp=space(ws).filter(w=>w!==ws);
    const roster=sp.map(w=>w.r.id+':'+w.r.nick+':'+w.r.charId).join(',');
    const o={t:'r_peers',l:sp.map(w=>[w.r.id,w.r.x,w.r.y,w.r.z,w.r.f,w.r.a,w.r.sc])};
    if(roster!==ws.r.roster){ws.r.roster=roster;o.n=Object.fromEntries(sp.map(w=>[w.r.id,[w.r.nick,w.r.charId]]));}
    o.pz=ws.r.plaza?ws.r.plaza.n:0;o.on=players.size;
    send(ws,o);
  }
},TICK);
module.exports={onMsg,cleanup,count:()=>players.size};
