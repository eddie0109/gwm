// 건우 대전쟁 · 04b-christmas.js
// ════════ 🎄 크리스마스 이벤트 ════════
// 이벤트 캐릭터 5종(레어 2 · 슈퍼레어 2 · 울트라 슈퍼레어 1)은 크리스마스 뽑기에서만 나와요(ev:'xmas').
// 이벤트 기간(한국 시간 12/1 ~ 1/7)에만 뽑기 배너가 열리고 전장에 눈이 내립니다. 얻은 캐릭터는 기간이 끝나도 그대로예요.
const XMAS_GRID={
 SNOWMAN:["...KKKKKK...","....KKKK....","...KKKKKK...","..KWWWWWWK..",".KWWPWWPWWK.",".KWWWWOOOK..",".KWWWWWWWK..","..KRRRRRRK..",".KWWWWRWWWK.","KWWWWWRWWWWK","KWWWWPWWWWWK","KWWWWWWWWWWK","KWWWWPWWWWWK",".KWWWWWWWWK.","..KKKKKKKK.."],
 TREE:["......YY......",".....YYYY.....","......YY......","......KK......",".....KCCK.....","....KCRCCK....","....KCCCAK....","...KCYCCCCK...","...KCCCRCCK...","..KCACCCCYCK..","..KCCEPCEPCK..",".KCCCCCCCCCCK.",".KCRCCCWWCACK.","KCCCCYCCCCCCCK","KKKKKKKKKKKKKK",".....KOOK.....",".....KOOK.....","....KKKKKK...."],
 GIFT:["...KK..KK...","..KRRKKRRK..","...KKRRKK...","KKKKKRRKKKKK","KCCCCRRCCCCK","KCEPCRRCEPCK","KCCCCRRCCCCK","KRRRRRRRRRRK","KCCCCRRCCCCK","KCCWWRRWWCCK","KCCCCRRCCCCK","KKKKKKKKKKKK"]
};
const XMAS_UNITS=[
 U({id:'xm_junchi',ev:'xmas',name:'산타 준치',grid:deco(FISH,['santa']),s:3,hp:120,atk:14,range:70,speed:46,cd:1.1,cost:150,cool:6,kb:3,t:'R',ty:['무속성'],trn:trnOf(8,8,8),
   desc:'산타 모자를 쓴 준치. 크리스마스 선물을 지키려고 빠르게 베어요.',f2:{name:'대장 산타 준치',grid:deco(FISH,['santa','wings']),aura:'#ff5a5a'}}),
 U({id:'xm_mack',ev:'xmas',name:'루돌프 고등어',grid:deco(MACK,['antler']),s:4,hp:110,atk:13,range:45,speed:62,cd:.65,cost:160,cool:7,kb:3,col:'#8a5a3a',acc:'#ff4a4a',t:'R',ty:['부유'],
   desc:'뿔이 돋은 루돌프 고등어. 썰매처럼 아주 빠르게 달려 연속으로 베어요.',f2:{name:'빛나는 코 루돌프',grid:deco(MACK,['antler','ring']),aura:'#ff7a7a'}}),
 U({id:'xm_snow',ev:'xmas',name:'눈사람 건우통',grid:XMAS_GRID.SNOWMAN,s:4,hp:900,atk:30,range:130,speed:24,cd:1.8,cost:600,cool:30,kb:2,an:'beam',col:'#dfefff',acc:'#ffffff',slowOnHit:1.5,t:'SR',ty:['천사'],trn:trnOf(10,8,4,12),
   desc:'건우통이 눈사람이 됐어요! 튼튼한 몸으로 버티며 눈덩이를 던져, 맞은 적을 1.5초 동안 느리게 해요.',f2:{name:'눈의 여왕 건우통',grid:deco(XMAS_GRID.SNOWMAN,['crown']),aura:'#bfe4ff'}}),
 U({id:'xm_gift',ev:'xmas',name:'선물상자 미믹',grid:XMAS_GRID.GIFT,s:4,hp:650,atk:60,range:50,speed:34,cd:1.5,cost:700,cool:30,kb:3,area:true,an:'smash',col:'#3aa860',acc:'#ffd84a',t:'SR',ty:['블랙'],trn:trnOf(8,10,6),
   desc:'선물인 줄 알고 열면 덥석! 앞의 적들을 한꺼번에 내려찍는 선물상자 미믹.',f2:{name:'황금 선물상자',grid:deco(XMAS_GRID.GIFT,['crown','spikes']),col:'#c9a227',aura:'#ffe27a'}}),
 // 건우 스토리 · 크리스마스 한정 스테이지 세트 20개를 모두 깨면 받는 EX (xmasReward: 세트 id)
 U({id:'xm_ginger',ev:'xmasStage',xmasReward:'s1',name:'진저브레드 과자맨',grid:deco(DORA,['santa']),s:4,hp:600,atk:40,range:40,speed:42,cd:.9,cost:400,cool:14,kb:3,an:'claw',col:'#c98a4a',acc:'#ffffff',t:'EX',ty:['레드'],trn:trnOf(8,10,6),
   desc:'건우 스토리 「눈 내리는 마을」 20스테이지 클리어 보상. 바삭바삭한 진저브레드 과자맨이 하얀 설탕 발톱으로 할퀴어요.',f2:{name:'설탕성 진저브레드',grid:deco(DORA,['santa','armor']),aura:'#ffe0b0'}}),
 U({id:'xm_sleigh',ev:'xmasStage',xmasReward:'s2',name:'썰매 건우통',grid:deco(CAN,['antler','cape']),s:4,hp:1500,atk:10,range:30,speed:50,cd:1.2,cost:500,cool:16,kb:1,pal:{B:'#b02a2a',S:'#ffd84a',L:'#ffffff'},t:'EX',ty:['메탈'],trn:trnOf(12,3,6,12),
   desc:'건우 스토리 「산타의 선물 공장」 20스테이지 클리어 보상. 루돌프 뿔과 빨간 망토를 단 썰매 건우통. 빠르게 달려가 앞줄을 든든하게 막아요.',f2:{name:'황금 썰매 건우통',grid:deco(CAN,['antler','cape','crown']),aura:'#ffd84a'}}),
 U({id:'xm_flake',ev:'xmasStage',xmasReward:'s3',name:'눈꽃 에너지원',grid:deco(ORB,['crown','ring']),s:4,hp:500,atk:45,range:160,speed:60,cd:1.4,cost:900,cool:24,kb:2,area:true,an:'beam',float:true,glow:true,col:'#9fd8ff',acc:'#ffffff',aura:'#dff3ff',freezeChance:0.25,freezeTime:1.5,t:'EX',ty:['천사'],trn:trnOf(6,10,8,12),
   desc:'건우 스토리 「얼음 여왕의 궁전」 20스테이지 클리어 보상. 눈꽃 결정 빔으로 범위 공격하고, 맞은 적을 25% 확률로 1.5초 얼려요.',f2:{name:'얼음 여왕의 에너지원',grid:deco(ORB,['crown','ring','wings']),aura:'#ffffff'}}),
 U({id:'xm_tree',ev:'xmas',name:'크리스마스 트리 요정',grid:XMAS_GRID.TREE,s:5,hp:2400,atk:220,range:230,speed:22,cd:3.6,cost:3200,cool:95,kb:4,area:true,an:'ornament',freezeChance:0.2,freezeTime:2,col:'#2f9a4a',acc:'#ffd84a',aura:'#fff2a0',t:'UR',ty:['천사'],trn:trnOf(8,12,4,14),
   desc:'반짝이는 트리 요정. 꼭대기 별이 빛나면 알록달록 장식 구슬이 넓은 범위에 쏟아져요. 맞은 적은 20% 확률로 2초 동안 얼어붙어요.',f2:{name:'성야의 트리 요정',grid:deco(XMAS_GRID.TREE,['wings']),aura:'#ffffff'}})
];
// 04-units.js 끝의 일괄 처리(재생산 시간 규칙 · 울슈레 버프 · 공격력 ×2.5)를 이벤트 캐릭터에도 똑같이 적용
for(const u of XMAS_UNITS){
  const target=u.t==='UR'?Math.max(u.cool,75,u.cost>=2000?95:75):u.t==='SR'?Math.max(30,u.cost>=1000?44:30):u.t==='EX'&&u.cost>=1500?Math.max(50,u.cool):u.cool;
  u.cool=Math.round(target*10)/10;
  if(u.t==='UR'){u.hp=Math.round(u.hp*UR_BUFF);u.atk*=UR_BUFF;}
  u.atk*=ATKM;
}
MY.push(...XMAS_UNITS);
// 이벤트 기간: 한국 시간 12월 1일 ~ 1월 7일
function xmasOn(){const d=new Date(Date.now()+9*3600e3),m=d.getUTCMonth()+1,day=d.getUTCDate();return m===12||(m===1&&day<=7);}
