// 건우 대전쟁 · 09-stage-selection-formation.js
// ════════ 스테이지 선택 / 보물 ════════

const STAGE_FLAGS=['🇰🇷','🇲🇳','🇨🇳','🇹🇭','🇰🇭','🇵🇭','🇯🇵','🇦🇺','🇸🇬','🇲🇻','🇮🇳','🇳🇵','🇦🇪','🇸🇦','🇰🇪','🇲🇬','🇿🇦','🇬🇭','🏜️','🇪🇬','🇹🇷','🇷🇺','🇬🇷','🇮🇹','🇲🇨','🇪🇸','🇫🇷','🇩🇪','🇩🇰','🇳🇴','🇬🇧','🇬🇱','🇨🇦','🗽','🇧🇲','🇯🇲','🇨🇴','🇧🇷','🇦🇷','🇵🇪','🗿','🇲🇽','🚀','🇺🇸','🎬','🏔️','🌺','🌕'];
function stageFlag(i){return STAGE_FLAGS[i]||'🌍';}

function buildGrid(){
  $('cur').textContent='👤'+(user?user.name:'게스트')+'  🎫'+tk+' 🌟'+rt+' 💎'+em+(CH>=3&&CH<6?' ⚡'+currentEnergy()+'/'+maxEnergy():'');
  const tb=$('chtab');tb.innerHTML='';
  const chs=isGwCH(CH)?[9,10,11]:isMathCH(CH)?[6,7,8]:CH>=3?[3,4,5]:[0,1,2];
  chs.forEach(c=>{const b=document.createElement('button'),lk=c>chs[0]&&!cleared[(c-1)*100+STS[c-1].length-1];
    b.textContent=(lk?'🔒 ':'')+(c%3+1)+'장 (적 ×'+CHM[c]+')';b.disabled=lk;if(c===CH)b.className='on';b.onclick=()=>{CH=c;buildGrid();};tb.appendChild(b);});
  const gr=$('grid');gr.innerHTML='';
  STS[CH].forEach((s,i)=>{const b=document.createElement('button'),lock=i>0&&!cleared[ck(i-1)],zb=isZombieStage(CH,i);if(cleared[ck(i)])b.className=zb?'cl zb':'cl';
    b.title=s[0];b.innerHTML='<b>'+(i+1)+'</b><span class="stage-flag">'+(isGwCH(CH)?GW_ICONS[i]:isMathCH(CH)?(i===23?'👓':MATH_ICONS[i%12]):stageFlag(i))+'</span><span class="stage-name">'+s[0]+'</span>'+(lock?'<span class="stage-ok">🔒</span>':(cleared[ck(i)]?'<span class="stage-ok">✓</span>':''))+(stageTreasure(CH,i).some(t=>hasTreasure(CH,t))?'<span class="tre-badge" title="보물 획득">★</span>':'')+(zb?'<span class="zb-badge" title="좀비 스테이지 · 이기면 원래대로 돌아와요">🧟</span>':'')+(s[5]?'<span class="rule-badge" title="출격 조건: '+MATH_RULES[s[5]].name+'">📋</span>':'');b.disabled=lock;b.onclick=()=>startStage(i);gr.appendChild(b);});
}
const tdone=s=>setDone(CH,s);
function buildTr(){
  const sets=treasureChapter>=9?G_TSETS:treasureChapter>=3?F_TSETS:TSETS,items=sets.flatMap(x=>x.items);const n=items.filter(t=>hasTreasure(treasureChapter,t)).length;
  $('trl').innerHTML='<div class="chtab" id="treTabs"></div><p><small>'+(treasureChapter>=9?'건우편 ':treasureChapter>=3?'미래편 ':'세계편 ')+(treasureChapter%3+1)+'장 보물 '+n+' / '+items.length+' · 스테이지마다 지정된 보물이 있으며 승리 시 50% 확률로 획득합니다. 각 보물은 조금씩 효과가 누적됩니다.</small></p><div style="height:6px"></div>'+sets.map(set=>{
    const got=treasureCount(treasureChapter,set.items),done=got===set.items.length;
    return '<div class="tr"><b>'+set.name+'</b> '+(done?'<span style="color:#1d7a2a;font-weight:900">✔ 올보물</span>':'<small>('+got+' / '+set.items.length+')</small>')+'<br><small>'+set.eff+'</small><br>'+set.items.map(item=>'<button type="button" class="tit treasure-jump'+(hasTreasure(treasureChapter,item)?' on':'')+'" data-stage="'+(items.indexOf(item)%48)+'" title="해당 스테이지로 이동">'+(hasTreasure(treasureChapter,item)?item:'???')+'</button>').join('')+'</div>';}).join('');
  (treasureChapter>=9?[9,10,11]:treasureChapter>=3?[3,4,5]:[0,1,2]).forEach(ch=>{const b=document.createElement('button');b.textContent=(ch%3+1)+'장';b.className=ch===treasureChapter?'on':'';b.onclick=()=>{treasureChapter=ch;buildTr();};$('treTabs').appendChild(b);});
  $('trl').querySelectorAll('.treasure-jump').forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.stage,ch=treasureChapter;if((ch%3>0&&!cleared[(ch-1)*100+47])||(ch%3===0&&ch>0&&!cleared[47])){toast(ch%3>0?(ch%3)+'장을 클리어하지 않아 '+(ch%3+1)+'장 스테이지가 잠겨 있어요.':'세계편 1장을 클리어하면 열려요.');return;}if(i>0&&!cleared[ch*100+i-1]){toast('아직 열리지 않은 스테이지예요. 이전 스테이지를 먼저 클리어하세요.');return;}CH=ch;buildGrid();show('select');startStage(i);}));
}

let SL=[],gres=null;
const lvCap=()=>cleared[247]?30:cleared[147]?20:10; // XP 레벨 상한, +레벨은 무제한
const lvCost=(u,L)=>Math.round(120*L*(0.7+0.3*L)*TM[u.t]/10)*10;
const avail=u=>u.t==='N'?(u.unlock==null||!!cleared[u.unlock]||!!own[u.id]):!!own[u.id];
const lockTxt=u=>u.xmasReward?'🎄 건우 스토리 크리스마스 한정 스테이지 20개를 모두 클리어하면 획득':u.ev==='xmas'?'🎄 크리스마스 이벤트 뽑기에서만 획득 (12/1 ~ 1/7)':u.id.startsWith('vts_')?u.name+' 전용 VTS 스테이지 승리 보상':u.t==='N'?(u.unlock+1)+'번 맵 클리어 또는 일반 뽑기':u.t==='EX'?({'fist':'1','cornbar':'2','healthytooth':'3'}[u.id]||'1')+'장 마지막 스테이지 보스를 쓰러뜨리면 획득':'레어 뽑기에서만 획득';
const totalLevel=id=>(lv[id]||1)+(plusLv[id]||0);
const evolveLevel=u=>10;
const evolutionStage=u=>{
  if(!u.f2||totalLevel(u.id)<10)return 1;
  const choice=fsel[u.id];
  if(choice===1)return 1;
  if(u.t==='EX'&&u.f3&&(lv[u.id]||1)>=20&&cleared[({'fist':347,'cornbar':447,'healthytooth':547}[u.id]||9999)]){return choice===22?2:3;}
  if(u.f3&&u.f3.tf&&tf[u.id])return choice===22?2:3; // 레어·슈퍼레어·울슈레 3진 (건우건우열매로 해금)
  if(u.t==='N'&&u.f3&&totalLevel(u.id)>=30){
    // 기존 2형 저장값은 3형 자동 진화를 막지 않습니다. 2형 고정은 별도 값 22.
    return choice===22?2:3;
  }
  return 2;
};
const f2on=id=>{const u=MY.find(x=>x.id===id);return !!(u&&evolutionStage(u)>=2);};
const lm=id=>{const u=MY.find(x=>x.id===id),stage=u?evolutionStage(u):1;if(u&&u.fixed1)return 1;
  return (1+0.1*(totalLevel(id)-1))*(stage===3?1.5:stage===2?1.25:1);
};
const fm=u=>{const stage=evolutionStage(u);
  return stage===3?Object.assign({},u,u.f2,u.f3,{f:3,s:u.f3.s||u.s}):
    stage===2?Object.assign({},u,u.f2,{f:2,s:u.s}):u;
}; // 기본: 10레벨 2형, 30레벨 3형. 비기본: 10레벨 2형.
const tnm=(id,k)=>{const u=MY.find(x=>x.id===id);return (1+0.05*((tn[id]||{})[k]||0))*(u&&evolutionStage(u)>=3?insMult(id,k):1);}; // 트레이닝 × 본능
const fl=()=>(form.length?form:MY.map(u=>u.id)).filter(id=>{const u=MY.find(x=>x.id===id);return u&&avail(u);}).slice(0,10);
function ico(u){
 const v=fm(u),cv=document.createElement('canvas');cv.className='ic';
 cv.width=(v.spriteW||Math.max(...v.grid.map(r=>r.length)))*v.s;
 cv.height=(v.spriteH||v.grid.length)*v.s;
 const paint=()=>{const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);drawUnitSprite(c,v,0,0,v.s,false);};
 paint();const pic=unitSpriteImage(v);if(pic&&!pic.complete)pic.addEventListener('load',paint,{once:true});
 return cv;
}
function tbadge(ty){return ty.map(t=>'<span class="tag" style="background:'+TCOL[t]+(t==='블랙'||t==='악마'?';color:#fff':'')+'">'+t+'</span>').join('');}
const tier=u=>'<span class="tag" style="background:'+TIERC[u.t]+'">'+TIERN[u.t]+'</span>';
$('goForm').onclick=()=>{buildForm();show('form');};
$('goGa').onclick=()=>{gres=null;gst={mode:'idle',t0:0,kind:'n'};show('gacha');buildGa();gStart();};
$('goQ').onclick=()=>{buildQ();show('quest');};
document.querySelectorAll('.bk').forEach(b=>b.onclick=()=>{buildGrid();show('select');});
let formCategory='N',formSel=null;
function buildForm(){
 const current=fl(),bar=$('formationBar'),tabs=$('formTabs'),box=$('forml');
 $('fc').textContent=current.length+'/10';bar.innerHTML='';document.querySelectorAll('#form .form-tools').forEach(x=>x.remove());tabs.innerHTML='';box.innerHTML='';
 [['N','기본'],['EX','EX'],['R','레어'],['SR','슈퍼레어'],['UR','울슈레']].forEach(([k,n])=>{const b=document.createElement('button');b.textContent=n;b.className=k===formCategory?'on':'';b.onclick=()=>{formCategory=k;buildForm();};tabs.appendChild(b);});
 // 편성: 칸을 눌러 고른 뒤 캐릭터를 누르면 그 칸에 들어가요 (이미 편성된 캐릭터면 자리 바꾸기).
 //       칸 → 다른 칸을 누르면 두 칸 교환 · 칸의 ✕로 빼기 · 꽉 찼을 때 캐릭터를 누르면 고른 칸과 교체
 const setForm=a=>{form=a.filter(Boolean).slice(0,10);if(!form.length)form=[''];save();buildForm();}; // ['']: 빈 편성 유지 (기본 편성으로 돌아가지 않게)
 const assign=(id,idx)=>{const a=fl().slice(),from=a.indexOf(id);
   if(idx!=null&&idx>=0){if(from>=0){if(idx<a.length){[a[from],a[idx]]=[a[idx],a[from]];}else{a.splice(from,1);a.push(id);}}else if(idx<a.length)a[idx]=id;else a.push(id);}
   else if(from<0){if(a.length>=10){toast('편성이 가득 찼어요. 바꿀 칸을 먼저 누른 뒤 캐릭터를 누르세요.');return;}a.push(id);}
   formSel=null;setForm(a);};
 const drag=(el,id)=>{el.draggable=true;el.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',id);});};
 for(let i=0;i<10;i++){const btn=document.createElement('button');btn.dataset.slot=i;const id=current[i],u=MY.find(x=>x.id===id);
   if(u){btn.appendChild(ico(u));btn.append(document.createTextNode(fm(u).name));const x=document.createElement('span');x.className='slot-x';x.textContent='✕';x.title='빼기';
     x.onclick=e=>{e.stopPropagation();formSel=null;setForm(current.filter(v=>v!==id));};btn.appendChild(x);drag(btn,id);}
   else btn.textContent=(i+1)+'번 빈칸';
   if(formSel===i)btn.classList.add('slot-sel');
   btn.onclick=()=>{
     if(formSel==null){formSel=i;buildForm();toast((i+1)+'번 칸 선택 · 넣을 캐릭터나 바꿀 칸을 누르세요');return;}
     if(formSel===i){formSel=null;buildForm();return;}
     const a=current.slice(),p=formSel;formSel=null;
     if(a[p]&&a[i]){[a[p],a[i]]=[a[i],a[p]];setForm(a);}else if(a[p]&&!a[i]){const v=a.splice(p,1)[0];a.push(v);setForm(a);}else if(!a[p]&&a[i]){buildForm();}else buildForm();};
   btn.addEventListener('dragover',e=>e.preventDefault());btn.addEventListener('drop',e=>{e.preventDefault();const dragged=e.dataTransfer.getData('text/plain');if(dragged)assign(dragged,i);});bar.appendChild(btn);}
 {const tools=document.createElement('div');tools.className='form-tools';
   const clr=document.createElement('button');clr.textContent='🗑 전체 비우기';clr.onclick=()=>{formSel=null;setForm([]);};
   const hint=document.createElement('small');hint.textContent=formSel!=null?'✔ '+(formSel+1)+'번 칸 선택 중 — 캐릭터를 누르면 이 칸에 넣어요 (다시 누르면 취소)':'칸을 누르고 캐릭터를 누르면 그 칸에 들어가요 · 칸끼리 누르면 자리 교환 · ✕로 빼기';
   tools.append(clr,hint);bar.after(tools);
   const cb=activeCombos();if(cb.length){const cl=document.createElement('div');cl.className='form-tools combo-line';cl.innerHTML=cb.map(c=>'<small>'+comboText(c)+'</small>').join('');tools.after(cl);}}
 MY.filter(u=>u.t===formCategory).forEach(u=>{const d=document.createElement('div');d.className='tr';d.appendChild(ico(u));const info=document.createElement('div'),idx=current.indexOf(u.id);info.innerHTML='<b>'+fm(u).name+'</b><small>Lv'+(lv[u.id]||1)+(plusLv[u.id]?' +'+plusLv[u.id]:'')+'</small>';
 if(avail(u)){const b=document.createElement('button');b.textContent=formSel!=null?(formSel+1)+'번 칸에 넣기':idx>=0?(idx+1)+'번 · 빼기':'편성하기';
   b.onclick=()=>{if(formSel!=null)assign(u.id,formSel);else if(idx>=0)setForm(current.filter(v=>v!==u.id));else assign(u.id,null);};info.appendChild(b);if(idx>=0)d.classList.add('in-form');drag(d,u.id);}else info.innerHTML+='<small>🔒 미획득</small>';d.appendChild(info);box.appendChild(d);});
}

