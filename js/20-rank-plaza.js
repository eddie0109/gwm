// 건우 대전쟁 · 20-rank-plaza.js
// ════════ 🏆 랭킹 · 🤝 트레이딩 플라자 ════════
// 랭킹 점수 = 총 합계 레벨(보유 캐릭터 레벨 + 강화 수치의 합) + 스테이지 클리어 개수.
//   클라우드 계정의 점수는 rankings/{uid} 문서에 올라가요. 누구나 볼 수 있어요.
// 트레이딩 플라자: 클라우드 계정끼리 🎫 건우 티켓 · 🌟 레어 티켓 · 💎 보석을 서로 바꿔요.
//   거래를 올리면 내놓은 재화는 플라자에 맡겨지고(내 계정에서 빠짐), 누가 수락하면 그 사람이 대가를 내고 물건을 받아요.
//   올린 사람은 플라자에 들어올 때 받을 대가를 자동으로 챙겨요. 수락되기 전에는 취소하면 그대로 돌려받아요.
//   trades/{id} 문서를 씁니다. Firestore 규칙은 firestore.rules 참고.

// ── 점수 계산
function rankStats(){
 let lvSum=0;for(const u of MY)if(avail(u))lvSum+=(+lv[u.id]||1)+(+plusLv[u.id]||0);
 let clears=Object.values(cleared).filter(Boolean).length+Object.values(vtsCleared).filter(Boolean).length;
 for(const v of Object.values(xev))clears+=+v||0;
 return {lv:lvSum,clears,score:lvSum+clears};
}
const FS_ROOT='https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents';
const canCloud=()=>!!(user&&user.type==='cloud'&&restAuth);
async function fsRun(kind,body,pub){ // kind: runQuery | runAggregationQuery. pub=true면 로그인 없이 (랭킹 보기)
 const h={'Content-Type':'application/json'};if(!pub||canCloud())h.Authorization='Bearer '+await restToken();
 const r=await fetch(FS_ROOT+':'+kind+(pub&&!canCloud()?'?key='+FB.apiKey:''),{method:'POST',headers:h,body:JSON.stringify(body)});
 const j=await r.json().catch(()=>[]);if(!r.ok)throw new Error((j[0]&&j[0].error&&j[0].error.status)||(j.error&&j.error.status)||('HTTP '+r.status));
 return j;
}
const qDocs=j=>(j||[]).filter(x=>x.document).map(x=>({id:x.document.name.split('/').pop(),ut:x.document.updateTime,...fsDecF(x.document.fields)}));
const fsWhere=(f,op,v)=>({fieldFilter:{field:{fieldPath:f},op,value:fsEnc(v)}});

// ── 랭킹 올리기: 무조건 자동으로
// 로그인할 때 · 저장할 때마다 · 랭킹을 열 때 · 30초마다 점수를 확인해서 바뀌었으면 올려요. 실패하면 다음 확인 때 다시 시도해요.
// 아이디 로그인(REST)도, 예전 구글 로그인(SDK)도 모두 올라가요. (게스트·닉네임 플레이는 서버 계정이 없어 올릴 수 없어요)
const rankUser=()=>!!(user&&user.type==='cloud'&&user.uid&&(restAuth||(fbA&&fbA.currentUser)));
let rankT=0,rankLast='',rankBusy=null;
async function rankUpload(force){
 if(!rankUser())return false;
 const s=rankStats(),name=String(user.name||'건우').slice(0,20),key=user.uid+'|'+s.score+'|'+s.lv+'|'+name;
 if(!force&&key===rankLast)return true;
 if(rankBusy)return rankBusy;
 const data={name,lv:s.lv,clears:s.clears,score:s.score,t:Date.now()};
 rankBusy=(async()=>{
   try{
     if(restAuth&&user.rest!==false&&restAuth.uid===user.uid)await fsReq('PATCH','rankings/'+encodeURIComponent(user.uid),{fields:fsEncF(data)});
     else await fbDb.collection('rankings').doc(user.uid).set(data);
     rankLast=key;return true;
   }catch(e){console.warn('[랭킹 저장]',e);return false;}
   finally{rankBusy=null;}
 })();
 return rankBusy;
}
function rankPush(){clearTimeout(rankT);rankT=setTimeout(()=>{void rankUpload();},1500);}
{const _push=cloudPush;cloudPush=function(){_push();rankPush();};}
setInterval(()=>{void rankUpload();},30000);
{let lastU='';setInterval(()=>{const k=rankUser()?user.uid:'';if(k&&k!==lastU){lastU=k;rankLast='';rankPush();}else if(!k)lastU='';},2000);} // 로그인하자마자 올리기

// ── 모든 플레이어 랭킹 채우기 (제작자 계정 gwcreater가 랭킹을 열 때 자동)
// 클라우드에 저장된 모든 계정(users)의 저장 데이터로 점수를 계산해서, 랭킹에 없거나 점수가 다른 계정을 채워 넣어요.
// 한 번도 접속하지 않은 예전 계정도 랭킹에 떠요. 이름이 저장돼 있지 않은 예전 계정은 「플레이어-xxxxx」로 보이고, 본인이 접속하면 진짜 닉네임으로 바뀌어요.
const isCreator=()=>!!(user&&user.type==='cloud'&&user.login==='gwcreater');
function rankStatsOf(d){
 const m=d.meta||{},cl=d.clear||{},L=d.lv||{},P=m.plusLv||{},ow=m.own||{};
 let lvSum=0;for(const u of MY){const has=u.t==='N'?(u.unlock==null||!!cl[u.unlock]||!!ow[u.id]):!!ow[u.id];if(has)lvSum+=(+L[u.id]||1)+(+P[u.id]||0);}
 let clears=Object.values(cl).filter(Boolean).length+Object.values(m.vtsCleared||{}).filter(Boolean).length;
 for(const v of Object.values(m.xev||{}))clears+=+v||0;
 lvSum=Math.max(0,Math.min(1000000,Math.round(lvSum)));clears=Math.max(0,Math.min(100000,Math.round(clears)));
 return {lv:lvSum,clears,score:lvSum+clears};
}
let backfillAt=0;
async function rankBackfill(){
 if(!isCreator()||Date.now()-backfillAt<60000)return 0;backfillAt=Date.now();
 const have={};
 try{for(const d of qDocs(await fsRun('runQuery',{structuredQuery:{from:[{collectionId:'rankings'}],limit:5000}},true)))have[d.id]=d;}catch(e){console.warn('[랭킹 채우기] 랭킹 읽기',e);return 0;}
 // 트레이딩 플라자 기록에 남은 닉네임도 가져와요 (닉네임은 로그인 정보에만 있어서 다른 계정 것은 직접 읽을 수 없어요)
 const nm={};
 try{for(const t of qDocs(await fsRun('runQuery',{structuredQuery:{from:[{collectionId:'trades'}],limit:2000}})) ){if(t.sellerUid&&t.sellerName)nm[t.sellerUid]=t.sellerName;if(t.buyerUid&&t.buyerName)nm[t.buyerUid]=t.buyerName;}}catch(e){}
 const isPh=x=>!x||/^플레이어-/.test(x);
 const todo=[];let tok='';
 try{do{const r=await fsReq('GET','users',null,'pageSize=300'+(tok?'&pageToken='+encodeURIComponent(tok):''));
   for(const doc of (r&&r.documents)||[]){const uid=doc.name.split('/').pop(),f=fsDecF(doc.fields);if(!f.d)continue;
     let data;try{data=JSON.parse(f.d);}catch(e){continue;}
     const s=rankStatsOf(data),old=have[uid],oldN=old&&!isPh(old.name)?old.name:'',name=String(f.n||oldN||nm[uid]||('플레이어-'+uid.slice(0,5))).slice(0,20);
     if(uid===user.uid)continue;
     if(!old||+old.score!==s.score||old.name!==name)todo.push([uid,{name,lv:s.lv,clears:s.clears,score:s.score,t:+f.t||Date.now()}]);}
   tok=r&&r.nextPageToken||'';}while(tok);}
 catch(e){console.warn('[랭킹 채우기] 계정 목록',e);toast('⚠ 모든 플레이어를 불러오지 못했어요 — Firestore 규칙을 다시 게시했는지 확인해 주세요');return 0;}
 let n=0;for(let i=0;i<todo.length;i+=6)await Promise.all(todo.slice(i,i+6).map(([uid,data])=>fsReq('PATCH','rankings/'+encodeURIComponent(uid),{fields:fsEncF(data)}).then(()=>n++).catch(e=>console.warn('[랭킹 채우기]',uid,e))));
 if(n)toast('🏆 플레이어 '+n+'명의 점수를 랭킹에 채웠어요');
 return n;
}

// ── 랭킹 화면
async function buildRank(){
 const box=$('rankList'),me=rankStats();
 $('rankMine').innerHTML='<b>내 점수 '+me.score.toLocaleString()+'</b> <small>= 총 합계 레벨 '+me.lv.toLocaleString()+' + 스테이지 클리어 '+me.clears.toLocaleString()+'개</small>'+
   (rankUser()?' <small id="rankPos">순위 확인 중…</small>':' <small>· 클라우드 계정(아이디)으로 로그인하면 랭킹에 올라가요</small>');
 box.innerHTML='<p class="rk-wait">랭킹을 불러오는 중…</p>';
 await rankUpload(true);
 if(isCreator()){box.innerHTML='<p class="rk-wait">모든 플레이어 점수를 모으는 중…</p>';await rankBackfill();}
 try{
   const j=await fsRun('runQuery',{structuredQuery:{from:[{collectionId:'rankings'}],orderBy:[{field:{fieldPath:'score'},direction:'DESCENDING'}],limit:300}},true);
   const list=qDocs(j);box.innerHTML='';
   if(!list.length){box.innerHTML='<p class="rk-wait">아직 랭킹이 비어 있어요. 첫 번째 주인공이 되어 보세요!</p>';}
   list.forEach((d,i)=>{const row=document.createElement('div');row.className='tr rk-row'+(user&&d.id===user.uid?' me':'')+(i<3?' top'+(i+1):'');
     row.innerHTML='<span class="rk-no">'+(['🥇','🥈','🥉'][i]||(i+1))+'</span><b class="rk-name"></b><span class="rk-score">'+(+d.score||0).toLocaleString()+'점</span><small>레벨 '+(+d.lv||0).toLocaleString()+' · 클리어 '+(+d.clears||0).toLocaleString()+'</small>';
     row.querySelector('.rk-name').textContent=d.name||'건우';
     if(isCreator()){const b=document.createElement('button');b.className='rk-edit';b.textContent='✏️';b.title='닉네임 바꾸기 (계정 번호 '+d.id+')';b.onclick=()=>rankRename(d);row.appendChild(b);}
     box.appendChild(row);});
   if(rankUser()&&$('rankPos')){
     const a=await fsRun('runAggregationQuery',{structuredAggregationQuery:{structuredQuery:{from:[{collectionId:'rankings'}],where:fsWhere('score','GREATER_THAN',me.score)},aggregations:[{alias:'n',count:{}}]}},true);
     const n=+((a[0]&&a[0].result&&a[0].result.aggregateFields&&a[0].result.aggregateFields.n&&a[0].result.aggregateFields.n.integerValue)||0);
     $('rankPos').textContent='· 지금 '+(n+1).toLocaleString()+'위';}
 }catch(e){console.warn('[랭킹]',e);box.innerHTML='<p class="rk-wait">⚠ 랭킹을 불러오지 못했어요 ('+e.message+'). '+(/PERMISSION/.test(e.message)?'운영자: Firestore 보안 규칙에 rankings 규칙을 추가해 주세요.':'잠시 후 다시 시도해 주세요.')+'</p>';}
}
// 제작자: 랭킹에 보이는 닉네임 직접 고치기 (Firebase 콘솔 → Authentication에서 계정 번호(UID)로 아이디를 찾을 수 있어요)
async function rankRename(d){
 const v=prompt('계정 번호: '+d.id+'\n\n랭킹에 보일 닉네임을 입력하세요 (20자까지)\n※ 본인이 접속하면 본인 닉네임으로 바뀌어요',d.name||'');
 if(v==null)return;const name=v.trim().slice(0,20);if(!name)return;
 try{await fsReq('PATCH','rankings/'+encodeURIComponent(d.id),{fields:fsEncF({name,lv:+d.lv||0,clears:+d.clears||0,score:(+d.lv||0)+(+d.clears||0),t:Date.now()})});toast('✏️ 닉네임을 「'+name+'」(으)로 바꿨어요');void buildRank();}
 catch(e){toast('⚠ 닉네임을 바꾸지 못했어요 ('+e.message+')');}
}
$('rankBack').onclick=()=>{buildWorld();show('world');};
$('rankRefresh').onclick=()=>{void buildRank();};

// ── 트레이딩 플라자
const CUR={tk:{n:'건우 티켓',i:'🎫',max:999},rt:{n:'레어 티켓',i:'🌟',max:999},em:{n:'보석',i:'💎',max:99999}};
const curGet=k=>k==='tk'?tk:k==='rt'?rt:em;
function curAdd(k,n){if(k==='tk')tk+=n;else if(k==='rt')rt+=n;else em+=n;}
const curTxt=(k,n)=>CUR[k].i+' '+CUR[k].n+' ×'+(+n).toLocaleString();
const PLAZA_MAX=5;let plazaBusy=false;
function plazaWallet(){$('plWallet').innerHTML='내 지갑: '+Object.keys(CUR).map(k=>CUR[k].i+' '+curGet(k).toLocaleString()).join(' · ');}
async function buildPlaza(){
 plazaWallet();
 const list=$('plList'),mine=$('plMine');
 if(!canCloud()){$('plForm').classList.add('hide');mine.innerHTML='';list.innerHTML='<p class="rk-wait">🤝 트레이딩 플라자는 <b>클라우드 계정(아이디)</b>으로 로그인해야 쓸 수 있어요.<br>다른 플레이어와 티켓·보석을 안전하게 바꿀 수 있어요!</p>';return;}
 $('plForm').classList.remove('hide');list.innerHTML='<p class="rk-wait">거래 목록을 불러오는 중…</p>';
 try{
   const [openJ,myJ]=await Promise.all([
     fsRun('runQuery',{structuredQuery:{from:[{collectionId:'trades'}],where:fsWhere('status','EQUAL','open'),limit:150}}),
     fsRun('runQuery',{structuredQuery:{from:[{collectionId:'trades'}],where:fsWhere('sellerUid','EQUAL',user.uid),limit:100}})]);
   const open=qDocs(openJ).filter(d=>d.sellerUid!==user.uid).sort((a,b)=>b.createdAt-a.createdAt);
   const my=qDocs(myJ).sort((a,b)=>b.createdAt-a.createdAt);
   // 수락된 내 거래의 대가 받기
   let got=[];for(const d of my)if(d.status==='done'&&!d.claimed){
     try{await fsReq('PATCH','trades/'+d.id,{fields:fsEncF({claimed:true})},'updateMask.fieldPaths=claimed&currentDocument.updateTime='+encodeURIComponent(d.ut));curAdd(d.want,d.wantN);d.claimed=true;got.push(curTxt(d.want,d.wantN));}catch(e){console.warn('[대가 받기]',e);}}
   if(got.length){save();plazaWallet();toast('🤝 거래 성사! '+got.join(', ')+' 를 받았어요');}
   // 내 거래
   mine.innerHTML='';const live=my.filter(d=>d.status==='open'||(d.status==='done'&&Date.now()-d.createdAt<7*864e5));
   if(!live.length)mine.innerHTML='<p class="rk-wait">올린 거래가 없어요.</p>';
   for(const d of live){const row=document.createElement('div');row.className='tr pl-row mine';
     row.innerHTML='<span>'+curTxt(d.give,d.giveN)+' <b>→</b> '+curTxt(d.want,d.wantN)+'</span><small>'+(d.status==='open'?'⏳ 기다리는 중':'✅ '+(d.buyerName||'누군가')+' 님과 거래 완료')+'</small>';
     if(d.status==='open'){const b=document.createElement('button');b.textContent='취소';b.onclick=()=>plazaCancel(d);row.appendChild(b);}
     mine.appendChild(row);}
   // 다른 사람 거래
   list.innerHTML='';if(!open.length)list.innerHTML='<p class="rk-wait">지금 올라온 거래가 없어요. 먼저 거래를 올려 보세요!</p>';
   for(const d of open){if(!CUR[d.give]||!CUR[d.want])continue;const row=document.createElement('div');row.className='tr pl-row';
     row.innerHTML='<span><b class="pl-who"></b> 님이 내놓음: <b>'+curTxt(d.give,d.giveN)+'</b><br><small>원하는 것: '+curTxt(d.want,d.wantN)+'</small></span>';
     row.querySelector('.pl-who').textContent=d.sellerName||'건우';
     const b=document.createElement('button');b.textContent='수락';b.disabled=curGet(d.want)<d.wantN;b.title=b.disabled?CUR[d.want].n+'이(가) 모자라요':'';b.onclick=()=>plazaAccept(d);row.appendChild(b);list.appendChild(row);}
   $('plPost').disabled=my.filter(d=>d.status==='open').length>=PLAZA_MAX;$('plPost').title=$('plPost').disabled?'거래는 동시에 '+PLAZA_MAX+'개까지 올릴 수 있어요':'';
 }catch(e){console.warn('[플라자]',e);list.innerHTML='<p class="rk-wait">⚠ 플라자에 연결하지 못했어요 ('+e.message+'). '+(/PERMISSION/.test(e.message)?'운영자: Firestore 보안 규칙에 trades 규칙을 추가해 주세요.':'')+'</p>';}
}
async function plazaPost(){
 if(plazaBusy||!canCloud())return;
 const give=$('plGive').value,want=$('plWant').value,gn=Math.floor(+$('plGiveN').value),wn=Math.floor(+$('plWantN').value);
 if(give===want){toast('내놓는 것과 원하는 것이 같아요');return;}
 if(!(gn>=1&&gn<=CUR[give].max)||!(wn>=1&&wn<=CUR[want].max)){toast('수량을 1~'+CUR[give].max+' 사이로 입력해 주세요');return;}
 if(curGet(give)<gn){toast(CUR[give].n+'이(가) 모자라요');return;}
 if(!confirm(curTxt(give,gn)+' 를 내놓고 '+curTxt(want,wn)+' 를 받는 거래를 올릴까요?\n올리는 동안 내놓은 것은 플라자에 맡겨져요 (취소하면 돌려받아요).'))return;
 plazaBusy=true;curAdd(give,-gn);save();
 try{await fsReq('POST','trades',{fields:fsEncF({sellerUid:user.uid,sellerName:String(user.name||'건우').slice(0,20),give,giveN:gn,want,wantN:wn,status:'open',buyerUid:'',buyerName:'',claimed:false,createdAt:Date.now()})});toast('🤝 거래를 올렸어요!');}
 catch(e){curAdd(give,gn);save();toast('⚠ 거래를 올리지 못했어요 ('+e.message+')');}
 finally{plazaBusy=false;void buildPlaza();}
}
async function plazaAccept(d){
 if(plazaBusy)return;if(curGet(d.want)<d.wantN){toast(CUR[d.want].n+'이(가) 모자라요');return;}
 if(!confirm(curTxt(d.want,d.wantN)+' 를 주고 '+curTxt(d.give,d.giveN)+' 를 받을까요?'))return;
 plazaBusy=true;
 try{await fsReq('PATCH','trades/'+d.id,{fields:fsEncF({status:'done',buyerUid:user.uid,buyerName:String(user.name||'건우').slice(0,20),doneAt:Date.now()})},
     ['status','buyerUid','buyerName','doneAt'].map(k=>'updateMask.fieldPaths='+k).join('&')+'&currentDocument.updateTime='+encodeURIComponent(d.ut));
   curAdd(d.want,-d.wantN);curAdd(d.give,d.giveN);save();sfx('win');toast('🤝 거래 완료! '+curTxt(d.give,d.giveN)+' 를 받았어요');}
 catch(e){toast(e.code==='FAILED_PRECONDITION'||/precondition|다른 사람/i.test(e.message)?'⚠ 이미 다른 사람이 거래했거나 취소된 거래예요':'⚠ 거래하지 못했어요 ('+e.message+')');}
 finally{plazaBusy=false;void buildPlaza();}
}
async function plazaCancel(d){
 if(plazaBusy)return;plazaBusy=true;
 try{await fsReq('PATCH','trades/'+d.id,{fields:fsEncF({status:'cancel'})},'updateMask.fieldPaths=status&currentDocument.updateTime='+encodeURIComponent(d.ut));
   curAdd(d.give,d.giveN);save();toast('거래를 취소하고 '+curTxt(d.give,d.giveN)+' 를 돌려받았어요');}
 catch(e){toast('⚠ 취소하지 못했어요 — 이미 누군가 수락했을 수 있어요');}
 finally{plazaBusy=false;void buildPlaza();}
}
$('plPost').onclick=()=>{void plazaPost();};
$('plRefresh').onclick=()=>{void buildPlaza();};
$('plBack').onclick=()=>{buildWorld();show('world');};
