// 건우 대전쟁 · 04c-true-forms.js
// ════════ 레어 · 슈퍼레어 · 울슈레 3진 + 아군 고유 능력 ════════
// 3진: 총합 Lv20 이상 + 건우건우열매(레어 1 · 슈퍼레어 2 · 울슈레 3개)로 한 번 해금하면 계속 3형을 쓸 수 있어요.
//      건우건우열매는 모든 스테이지에서 승리할 때 5% 확률로 나와요 (14-battle-logic.js rollGwFruit).
// 다음 업데이트(본능)를 위해 능력은 캐릭터마다 aab 객체 하나에 모아 둡니다.
const TF_LV=20,TF_COST={R:1,SR:2,UR:3};
const GW_FRUIT='🍇 건우건우열매';

// 3진 외형: 2형보다 장식이 훨씬 많고 색이 완전히 바뀌어요. 스프라이트 캐릭터는 색조 필터 + 오라.
const TRUE_FORMS={
 // 레어
 mack:{name:'천검 고등어 대장군',dec:['crown','wings','flame','spikes'],col:'#c0303a',acc:'#ffd84a',aura:'#ff8a6a'},
 clam:{name:'무적 진주성',dec:['crown','spikes','ring','armor'],col:'#3a6fd6',acc:'#fff6c0',aura:'#9fc7ff'},
 puffer:{name:'대폭발 복어대왕',dec:['horns','flame','ring','crown'],col:'#7a2ad0',acc:'#ffe05a',aura:'#c08aff'},
 octo:{name:'심연의 대마도사 문어',dec:['antenna','cape','ring','horns'],col:'#1f9e8a',acc:'#ff7ad9',aura:'#7affd9'},
 crab:{name:'강철 거신 왕게',dec:['spikes','crown','cape','antler'],col:'#3b3f52',acc:'#ff4a3a',aura:'#ff6a5a'},
 ray:{name:'폭풍 천공 가오리',dec:['wings','ring','antenna','spikes'],col:'#eef0ff',acc:'#2a7ad6',aura:'#bfe6ff'},
 starfish:{name:'초신성 불가사리',dec:['flame','crown','ring','wings'],col:'#ffcf3a',acc:'#ff3a8a',aura:'#ffe27a'},
 jelly:{name:'천둥신 해파리',dec:['crown','spikes','wings','ring'],col:'#ffe84a',acc:'#5a3ab8',aura:'#fff3a0'},
 urchin:{name:'흑요석 성게 요새',dec:['armor','horns','flame','crown'],col:'#2a1a3a',acc:'#ff6a2a',aura:'#ff8a4a'},
 xm_junchi:{name:'산타 준치 대왕',dec:['crown','wings','ring','spikes'],col:'#e0402a',acc:'#ffffff',aura:'#ffd6d6'},
 xm_mack:{name:'오로라 루돌프',dec:['antler','wings','ring','flame'],col:'#3ac690',acc:'#ff4a6a',aura:'#a0ffe0'},
 // 슈퍼레어
 shark:{name:'심해 패왕 메갈로돈',dec:['horns','spikes','cape','flame'],col:'#2a2f3a',acc:'#ff3a3a',aura:'#ff6a6a'},
 seahorse:{name:'대천사 해마',dec:['wings','crown','ring','cape'],col:'#fffdf0',acc:'#e0a81a',aura:'#fff3b0'},
 turtle:{name:'태고의 현무신',dec:['spikes','antler','armor','crown'],col:'#2f7a4a',acc:'#ffd84a',aura:'#9fe0a0'},
 eel:{name:'초전자 뇌신장어',dec:['antenna','ring','wings','spikes'],col:'#2a1a6a',acc:'#7affff',aura:'#7ad9ff'},
 shrimp:{name:'태양신 새우',dec:['flame','wings','crown','ring'],col:'#ffb02a',acc:'#fff6a0',aura:'#ffd06a'},
 swordfish:{name:'천둥 창신 황새치',dec:['wings','spikes','cape','antenna'],col:'#1a3a8a',acc:'#ffe05a',aura:'#8fb0ff'},
 whale:{name:'창세의 백경',dec:['crown','wings','ring','cape'],col:'#e8f4ff',acc:'#2a86e6',aura:'#d6ecff'},
 lobster:{name:'우주 정복 랍스터 황제',dec:['crown','antenna','armor','flame'],col:'#6a1a8a',acc:'#7affd0',aura:'#c08aff'},
 kimgun:{name:'전설의 총잡이 김 gun',filter:'hue-rotate(200deg) saturate(1.6) brightness(1.1)',aura:'#ffd84a'},
 xm_snow:{name:'만년설 여제 건우통',dec:['crown','wings','ring','spikes'],col:'#5ab8ff',acc:'#ffffff',aura:'#cfefff'},
 xm_gift:{name:'판도라 선물상자',dec:['horns','flame','ring','wings'],col:'#2a1a3a',acc:'#ffd84a',aura:'#ffcf5a'},
 // 울트라 슈퍼 레어
 frog:{name:'태고의 개구리 신',dec:['crown','wings','flame','ring'],col:'#1f6a8a',acc:'#ffe05a',aura:'#7ad9ff'},
 steamtrain:{name:'은하철도 건우통',filter:'hue-rotate(170deg) saturate(1.5) brightness(1.1)',aura:'#9fd8ff'},
 eunha:{name:'창조신 은하',filter:'hue-rotate(120deg) saturate(1.7)',aura:'#ffb0f0'},
 acidtube:{name:'왕수 시험관',filter:'hue-rotate(250deg) saturate(1.8)',aura:'#d07aff'},
 yujun:{name:'전설의 이유준',filter:'hue-rotate(40deg) saturate(1.6) brightness(1.15)',aura:'#ffe45a'},
 hamchan:{name:'황금 대왕 햄찬',filter:'hue-rotate(-25deg) saturate(1.9) brightness(1.2)',aura:'#ffe45a'},
 xm_tree:{name:'성탄의 세계수 요정',dec:['crown','wings','ring','flame'],col:'#1a8a4a',acc:'#ffd84a',aura:'#bfffcf'}
};

// ── 아군 고유 능력 (레어 · 슈퍼레어). vs에 적힌 속성의 적에게만 발동해요.
//  massive 초데미지 ×3 · tough 맷집(받는 피해 ¼) · immune 공격 무효(확률 5%, 3진 6.5%) · survive 1회 살아남기
//  slow/freeze/weaken/kb 확률 · 지속시간 · money 처치 시 돈 배율
const ALLY_AB={
 mack:{vs:['블랙'],massive:3},
 clam:{vs:['무속성','건우'],tough:0.25},
 puffer:{vs:['레드'],weaken:0.5,weakT:3},
 octo:{vs:['천사','에일리언'],slow:0.4,slowT:2},
 crab:{vs:['메탈'],immune:0.05},
 ray:{vs:['무속성'],money:2},
 starfish:{vs:['블랙'],freeze:0.3,freezeT:1.5},
 jelly:{vs:['메탈','부유'],slow:0.5,slowT:2},
 urchin:{vs:['레드','블랙'],survive:1},
 xm_junchi:{vs:['건우'],money:2},
 xm_mack:{vs:['부유'],kb:0.4},
 shark:{vs:['천사'],massive:3},
 seahorse:{vs:['악마','좀비'],weaken:0.6,weakT:3},
 turtle:{vs:['레드','블랙'],tough:0.25},
 eel:{vs:['에일리언'],freeze:0.3,freezeT:2},
 shrimp:{vs:['좀비'],massive:3},
 swordfish:{vs:['메탈'],massive:3},
 whale:{vs:['건우'],slow:0.4,slowT:3},
 lobster:{vs:['에일리언'],immune:0.05},
 kimgun:{vs:['건우'],massive:3},
 xm_snow:{vs:['레드'],survive:1},
 xm_gift:{vs:['블랙'],money:3}
};
// 3진이 되면 능력도 강해져요: 초데미지 ×4 · 맷집 ⅕ · 확률 ×1.3 · 지속 +1초 · 돈 +1배
function boostAab(a){const b=Object.assign({},a);
  if(b.massive)b.massive+=1;if(b.tough)b.tough=0.2;if(b.money)b.money+=1;
  for(const k of ['slow','freeze','weaken','kb','immune'])if(b[k])b[k]=Math.min(1,b[k]*1.3);
  for(const k of ['slowT','freezeT','weakT'])if(b[k])b[k]+=1;
  return b;}
function allyAbText(a){
  if(!a)return '';const vs=a.vs.join('·')+' 속성의 적',pc=x=>Math.round(x*100)+'%',r=[];
  if(a.massive)r.push('초데미지: '+vs+'에게 ×'+a.massive+' 피해');
  if(a.tough)r.push('맷집: '+vs+'에게 받는 피해 ×'+a.tough);
  if(a.immune)r.push('공격 무효: '+vs+'의 공격을 '+pc(a.immune)+' 확률로 무효');
  if(a.survive)r.push('1회 살아남기: '+vs+'의 공격으로 쓰러질 때 한 번 버팀');
  if(a.slow)r.push('느리게: '+vs+'을 '+pc(a.slow)+' 확률로 '+a.slowT+'초');
  if(a.freeze)r.push('멈추게: '+vs+'을 '+pc(a.freeze)+' 확률로 '+a.freezeT+'초');
  if(a.weaken)r.push('공격력 다운: '+vs+'의 공격력을 '+pc(a.weaken)+' 확률로 '+a.weakT+'초 동안 50% 감소');
  if(a.kb)r.push('날려버리기: '+vs+'을 '+pc(a.kb)+' 확률로');
  if(a.money)r.push('처치 시 돈 ×'+a.money+': '+vs+'을 쓰러뜨리면');
  return r.join(' · ');
}
const aabHits=(a,ty)=>!!(a&&ty&&a.vs.some(t=>ty.includes(t)));

for(const u of MY){
  if(ALLY_AB[u.id])u.aab=ALLY_AB[u.id];
  const spec=TRUE_FORMS[u.id];if(!spec||!['R','SR','UR'].includes(u.t))continue;
  const second=u.f2||{};
  const f3={name:spec.name,aura:spec.aura,tf:1,gold:0,rainbow:0};
  if(spec.filter){f3.tfFilter=spec.filter;}
  else{f3.grid=deco(u.grid,spec.dec);f3.col=spec.col;f3.acc=spec.acc;f3.pal=null;if(u.s<=4)f3.s=u.s+1;}
  if(u.aab)f3.aab=boostAab(u.aab);
  u.f3=f3;
}

// ── 건우콤보 (냥콤보처럼 편성에 넣기만 하면 발동). 이번엔 「일꾼 건우」(돈 생산 속도) 콤보.
const GW_COMBOS=[
 {id:'yujun_cheer',name:'유준이의 응원',members:['yujun'],eff:'일꾼 건우',lv:u=>evolutionStage(u)>=3?'대':'중',val:{중:0.2,대:0.3}}
];
const activeCombos=()=>{const f=fl();return GW_COMBOS.filter(c=>c.members.every(id=>f.includes(id))).map(c=>{const lvName=c.lv(MY.find(u=>u.id===c.members[0]));return Object.assign({},c,{lvName,v:c.val[lvName]});});};
const comboIncomeMult=()=>activeCombos().filter(c=>c.eff==='일꾼 건우').reduce((m,c)=>m*(1+c.v),1);
const comboText=c=>'🤝 건우콤보 「'+c.name+'」 '+c.eff+' ('+c.lvName+') · 돈 생산 속도 +'+Math.round(c.v*100)+'%';

// ── 본능 (GP 사용) ─────────────────────────────────────────────
//  · 속성 대항: 캐릭터마다 속성 하나만, 75 GP. 그 속성의 적에게 주는 피해 ×1.5 · 받는 피해 ×0.5,
//    고유 능력(aab)이 있으면 그 속성에도 능력이 발동해요.
//  · 능력치 본능: 공격력 · 체력 · 이동속도 각각 Lv10까지 (Lv당 +5%, 풀강 +50%). 비용 Lv×5 GP (Lv10까지 총 275 GP).
const INS_TRAIT_COST=75,INS_MAX=10,INS_STEP=0.05;
const INS_STATS=[['atk','공격력'],['hp','체력'],['spd','이동속도']];
const insCost=l=>5*(l+1);
const insOf=id=>ins[id]||(ins[id]={});
const insMult=(id,k)=>1+INS_STEP*(((ins[id]||{})[k])||0);
const insTrait=id=>(ins[id]||{}).t||'';
function insText(id){const s=ins[id]||{},r=[];
  if(s.t)r.push('속성 대항: '+s.t+' (주는 피해 ×1.5 · 받는 피해 ×0.5'+((MY.find(u=>u.id===id)||{}).aab?' · 고유 능력도 발동)':')'));
  for(const [k,n] of INS_STATS)if(s[k])r.push(n+' +'+Math.round(s[k]*INS_STEP*100)+'%');
  return r.join(' · ');}
function insUI(u0,rb){
  const id=u0.id,s=insOf(id),box=document.createElement('div');box.className='ins-box';
  box.innerHTML='<b>🧬 본능</b> <small>(보유 GP '+np+')</small>';
  const row1=document.createElement('div');row1.className='ins-row';
  const sel=document.createElement('select');TRAITS.forEach(t=>sel.append(new Option(t,t)));sel.value=s.t||TRAITS[1];
  const tb=document.createElement('button');tb.textContent=s.t?'속성 대항 바꾸기 ('+INS_TRAIT_COST+' GP)':'속성 대항 배우기 ('+INS_TRAIT_COST+' GP)';tb.disabled=np<INS_TRAIT_COST;
  tb.onclick=()=>{if(np<INS_TRAIT_COST)return;if(s.t===sel.value){toast('이미 '+s.t+' 속성 대항이에요.');return;}np-=INS_TRAIT_COST;s.t=sel.value;save();toast('🧬 '+fm(u0).name+': '+s.t+' 속성 대항!');rb();};
  row1.append(document.createTextNode('속성 대항 '+(s.t?'['+s.t+'] ':'[없음] ')),sel,tb);box.appendChild(row1);
  for(const [k,n] of INS_STATS){const l=s[k]||0,row=document.createElement('div');row.className='ins-row';
    row.append(document.createTextNode(n+' 본능 Lv'+l+'/'+INS_MAX+' (+'+Math.round(l*INS_STEP*100)+'%)'));
    const b=document.createElement('button');b.textContent=l>=INS_MAX?'MAX':'+1 ('+insCost(l)+' GP)';b.disabled=l>=INS_MAX||np<insCost(l);
    b.onclick=()=>{const c=insCost(s[k]||0);if((s[k]||0)>=INS_MAX||np<c)return;np-=c;s[k]=(s[k]||0)+1;save();rb();};row.appendChild(b);box.appendChild(row);}
  return box;}
