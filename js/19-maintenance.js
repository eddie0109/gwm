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
async function loadCfg(){
  try{const r=await fetch(CFG_URL+'?key='+FB.apiKey,{cache:'no-store'});
    if(r.status===404){MAINT.openBuild='';MAINT.msg='';MAINT.on=true;MAINT.err='';}
    else if(r.ok){const j=await r.json(),f=j.fields||{};MAINT.openBuild=(f.openBuild&&f.openBuild.stringValue)||'';MAINT.msg=(f.msg&&f.msg.stringValue)||'';MAINT.on=MAINT.openBuild!==GW_BUILD;MAINT.err='';}
    else{MAINT.on=false;MAINT.err='점검 설정을 읽지 못했어요 (HTTP '+r.status+'). Firestore 보안 규칙에 config 규칙을 추가했는지 확인해 주세요.';}
  }catch(e){MAINT.on=false;MAINT.err='점검 설정을 읽지 못했어요 (네트워크).';}
  MAINT.loaded=true;
}
function gate(){
  const block=MAINT.on&&!isAdmin()&&!adminLogin;
  $('maint').classList.toggle('hide',!block);
  $('maintMsg').textContent=MAINT.msg||'새 업데이트를 준비하고 있어요. 잠시 후 다시 접속해 주세요.';
  $('maintVer').textContent='버전 '+GW_BUILD;
  $('adminBtn').classList.toggle('hide',!isAdmin());
  if(isAdmin()&&MAINT.on&&!gate.told){gate.told=true;toast('🛠 점검 중이에요 (관리자 테스트 모드). 확인 후 🛠 버튼에서 공개하세요.');}
  if(block&&S&&!S.over&&!S.paused&&typeof setPause==='function')setPause(true);
}
window.maintGate=async()=>{await loadCfg();gate();};
// 관리자 로그인: 점검 화면을 잠시 걷고 로그인 화면으로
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
// 로그인 상태(자동 로그인 포함)가 바뀌면 다시 판단
let lastKey=null;setInterval(()=>{const k=user?(user.uid||user.id)+'|'+(user.login||''):'';if(k!==lastKey){lastKey=k;if(MAINT.loaded)gate();}},800);
// 월드 화면이 열릴 때(로그인 완료) 관리자 로그인 모드 해제 후 다시 판단
const worldObs=new MutationObserver(()=>{if(!$('world').classList.contains('hide')){adminLogin=false;gate();}});
worldObs.observe($('world'),{attributes:true,attributeFilter:['class']});
})();
