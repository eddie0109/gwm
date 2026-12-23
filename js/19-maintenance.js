// 건우 대전쟁 · 19-maintenance.js
// ════════ 점검 모드 ════════
// Firestore config/site 문서의 openBuild(관리자가 공개한 버전)가 지금 게임 버전(GW_BUILD)과 다르면 점검 중.
// → main에 머지해서 버전이 바뀔 때마다 자동으로 점검 상태가 되고, 관리자(gwcreater)가 테스트 후 「공개」하면 열립니다.
// 관리자는 점검 중에도 들어와서 플레이·테스트할 수 있어요.
// 설정을 읽지 못하면(보안 규칙 미등록·네트워크 오류) 사용자를 막지 않도록 점검을 끈 것으로 처리합니다.
(function(){
'use strict';
const ADMIN_ID='gwcreater';
const CFG_URL='https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents/config/site';
const MAINT={on:false,msg:'',openBuild:'',loaded:false,err:''};
let adminLogin=false;
const isAdmin=()=>!!(user&&user.type==='cloud'&&user.login===ADMIN_ID);
// 빌드 순서: '20261223-gw12' → 날짜 × 10000 + 번호. 공개된 버전이 내 화면보다 새것이면 (아이폰 사파리 캐시 등)
// 점검이 아니라 '내 화면이 옛날 파일'인 것이므로 점검 화면 대신 새 파일로 다시 불러와요.
const buildRank=b=>{const m=/^(\d{8})-[a-z]*(\d+)$/.exec(b||'');return m?(+m[1])*10000+(+m[2]):0;};
function hardReload(v){try{const k='gwReload:'+v;if(sessionStorage.getItem(k))return false;sessionStorage.setItem(k,'1');}catch(e){}
  const u=new URL(location.href);u.searchParams.set('v',v);u.searchParams.set('t',Date.now());location.replace(u.toString());return true;}
async function loadCfg(){
  try{const r=await fetch(CFG_URL+'?key='+FB.apiKey,{cache:'no-store'});
    if(r.status===404){MAINT.openBuild='';MAINT.msg='';MAINT.on=true;MAINT.err='';}
    else if(r.ok){const j=await r.json(),f=j.fields||{};MAINT.openBuild=(f.openBuild&&f.openBuild.stringValue)||'';MAINT.msg=(f.msg&&f.msg.stringValue)||'';MAINT.on=MAINT.openBuild!==GW_BUILD;MAINT.err='';
      MAINT.stale=!!MAINT.openBuild&&buildRank(MAINT.openBuild)>buildRank(GW_BUILD);if(MAINT.stale)MAINT.on=false;}
    else{MAINT.on=false;MAINT.err='점검 설정을 읽지 못했어요 (HTTP '+r.status+'). Firestore 보안 규칙에 config 규칙을 추가했는지 확인해 주세요.';}
  }catch(e){MAINT.on=false;MAINT.err='점검 설정을 읽지 못했어요 (네트워크).';}
  MAINT.loaded=true;
}
// ── 제작자(gwcreater) 계정: 모든 스테이지 클리어 · 모든 보물 · 모든 캐릭터 보유 · 최대 레벨/특훈/기본 능력
// 로그인할 때마다 자동으로 다시 채웁니다(새 캐릭터·스테이지가 추가돼도 바로 반영). 제작자 본인 저장 데이터에만 적용돼요.
let creatorApplied='';
function creatorUnlock(){
  if(!isAdmin()||creatorApplied===user.uid)return;creatorApplied=user.uid;
  for(let ch=0;ch<STS.length;ch++)for(let i=0;i<STS[ch].length;i++)cleared[ch*100+i]=1;
  for(const ch of [0,1,2])for(const item of ALLT)trc[treasureKey(ch,item)]=1;
  for(const ch of [3,4,5])for(const item of FUTURE_ITEMS)trc[treasureKey(ch,item)]=1;
  if(typeof GW_ITEMS!=='undefined')for(const ch of [9,10,11])for(const item of GW_ITEMS)trc[treasureKey(ch,item)]=1; // 건우편 올보물
  for(const b of VTS_BOSSES)vtsCleared[b.id]=1;
  if(typeof XMAS_SETS!=='undefined')for(const set of XMAS_SETS)xev[set.id]=20; // 크리스마스 한정 스테이지 전부 클리어
  for(const u of MY){own[u.id]=1;
    if(u.t==='N'){lv[u.id]=20;plusLv[u.id]=Math.max(plusLv[u.id]||0,10);}else lv[u.id]=30;
    const c=u.trn;if(c){const t={hp:0,atk:0,spd:0};let left=c.pool;for(const k of ['atk','hp','spd']){const n=Math.min(c.max[k],left);t[k]=n;left-=n;}tn[u.id]=t;}}
  for(const k in basicLv)basicLv[k]=30;
  for(const u of MY)if(u.f3&&u.f3.tf)tf[u.id]=1; // 레어·슈퍼레어·울슈레 3진
  save();toast('🛠 제작자 계정: 모든 스테이지·보물·캐릭터·최대 레벨을 적용했어요.');
  if(!$('world').classList.contains('hide'))buildWorld();
}
function gate(){
  if(MAINT.stale&&!(S&&!S.over)){if(hardReload(MAINT.openBuild))return;} // 옛날 파일이면 새로 불러오기 (전투 중이면 끝난 뒤)
  const block=(MAINT.on||(MAINT.stale&&!(S&&!S.over)))&&!isAdmin()&&!adminLogin;
  $('maintReload').classList.toggle('hide',!MAINT.stale);
  $('maint').querySelector('h2').textContent=MAINT.stale?'새 버전이 나왔어요':'점검 중이에요';
  $('maint').classList.toggle('hide',!block);
  $('maintMsg').textContent=MAINT.stale?'이 기기에 옛날 게임 파일이 남아 있어요. 아래 버튼을 눌러 새로고침해 주세요. (계속 이 화면이면 사파리 설정 → 방문 기록 및 웹 사이트 데이터 지우기)':(MAINT.msg||'새 업데이트를 준비하고 있어요. 잠시 후 다시 접속해 주세요.');
  $('maintVer').textContent='버전 '+GW_BUILD;
  $('adminBtn').classList.toggle('hide',!isAdmin());
  if(isAdmin()&&MAINT.on&&!gate.told){gate.told=true;toast('🛠 점검 중이에요 (관리자 테스트 모드). 확인 후 🛠 버튼에서 공개하세요.');}
  if(block&&S&&!S.over&&!S.paused&&typeof setPause==='function')setPause(true);
}
window.maintGate=async()=>{await loadCfg();gate();};
// 관리자 로그인: 점검 화면을 잠시 걷고 로그인 화면으로
$('maintReload').onclick=()=>{try{sessionStorage.clear();}catch(e){}const u=new URL(location.href);u.searchParams.set('v',MAINT.openBuild||GW_BUILD);u.searchParams.set('t',Date.now());location.replace(u.toString());};
$('maintAdmin').onclick=()=>{adminLogin=true;gate();show('login');toast('관리자(gwcreater) 아이디로 로그인해 주세요.');};
function panel(){const p=$('adminPanel');p.classList.remove('hide');
  $('adminState').innerHTML='지금 버전: <b>'+GW_BUILD+'</b><br>공개된 버전: <b>'+(MAINT.openBuild||'없음')+'</b><br>상태: '+(MAINT.err?'⚠ '+MAINT.err:MAINT.on?'🔧 점검 중 (관리자만 접속)':'✅ 공개 중 (모두 접속)');
  $('adminMsg').value=MAINT.msg||'';}
async function writeCfg(openBuild){
  try{
    const tok=await restToken();
    const r=await fetch(CFG_URL,{method:'PATCH',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},
      body:JSON.stringify({fields:{openBuild:{stringValue:openBuild},msg:{stringValue:$('adminMsg').value.trim().slice(0,80)},updatedAt:{integerValue:String(Date.now())},by:{stringValue:ADMIN_ID}}})});
    if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error((j.error&&j.error.status)||('HTTP '+r.status));}
    await loadCfg();panel();gate();toast(MAINT.on?'🔧 점검을 켰어요. 관리자만 접속할 수 있어요.':'✅ 점검을 끄고 이 버전을 공개했어요!');
  }catch(e){toast('⚠ 저장 실패: '+e.message+(e.message==='PERMISSION_DENIED'?' (Firestore 규칙에 config 쓰기 권한 확인)':''));}
}
$('adminBtn').onclick=()=>{void loadCfg().then(panel);};
$('adminX').onclick=()=>$('adminPanel').classList.add('hide');
$('adminOpen').onclick=()=>{void writeCfg(GW_BUILD);};
$('adminClose').onclick=()=>{void writeCfg('');};
// 시작할 때 + 1분마다 다시 확인 (관리자가 점검을 켜면 접속 중인 사람도 점검 화면으로)
void window.maintGate();
setInterval(()=>{void window.maintGate();},60000);
addEventListener('pageshow',()=>{void window.maintGate();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void window.maintGate();});
// 로그인 상태(자동 로그인 포함)가 바뀌면 다시 판단
let lastKey=null;setInterval(()=>{const k=user?(user.uid||user.id)+'|'+(user.login||''):'';if(k!==lastKey){lastKey=k;if(MAINT.loaded)gate();}},800);
// 월드 화면이 열릴 때(로그인 완료) 관리자 로그인 모드 해제 후 다시 판단
const worldObs=new MutationObserver(()=>{if(!$('world').classList.contains('hide')){adminLogin=false;gate();creatorUnlock();}}); // 저장 데이터를 다 불러온 뒤(월드 화면) 제작자 적용
worldObs.observe($('world'),{attributes:true,attributeFilter:['class']});
})();
