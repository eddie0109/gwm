// 건우스타즈 · stars.js
// 건우 대전쟁 캐릭터로 하는 탑다운 아레나 슈팅 게임.
// 모드 4가지(에너지 쟁탈전 · 서바이벌 · 현상금 사냥 · 녹아웃), 캐릭터 12명, 파워 레벨 · 가젯 · 스타 파워 · 하이퍼차지,
// 트로피 · 트로피 로드 · 건우 박스. 그림은 건우 대전쟁의 기본 픽셀 그림(../js/02-sprites.js)과 스프라이트 시트를 써요.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const cv=$('cv'),g=cv.getContext('2d');
const TILE=48;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angDiff=(a,b)=>{const d=a-b;return Math.atan2(Math.sin(d),Math.cos(d));};
let isTouch=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&navigator.maxTouchPoints>0);
// 터치하면 바로 모바일 조작으로 바꿔요 (터치 노트북·태블릿도)
if(isTouch)document.addEventListener('DOMContentLoaded',()=>document.body.classList.add('touch'));
addEventListener('touchstart',()=>{if(!isTouch){isTouch=true;document.body.classList.add('touch');}},{passive:true,capture:true});
// ═════════ 전체화면 ═════════
const fsEl=document.documentElement,canFS=!!(fsEl.requestFullscreen||fsEl.webkitRequestFullscreen);
const isFS=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
function toggleFull(){
  if(!canFS){toast('아이폰은 Safari 공유 버튼 → 「홈 화면에 추가」로 열면 전체화면이 돼요');return;}
  if(isFS()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return;}
  const r=(fsEl.requestFullscreen||fsEl.webkitRequestFullscreen).call(fsEl);
  Promise.resolve(r).then(()=>{try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{});}catch(e){}}).catch(()=>toast('전체화면을 열 수 없어요'));
}

// ═════════ 저장 ═════════
const SAVE='gwstars_v2';
const P=Object.assign({coins:150,pp:0,troph:{},pow:{},own:['junchi','gtong'],pick:'junchi',mode:'gem',road:0,boxes:1,sound:true,games:0,wins:0},(()=>{try{return JSON.parse(localStorage.getItem(SAVE)||'{}');}catch(e){return {};}})());
const save=(noSync)=>{P.t=Date.now();try{localStorage.setItem(SAVE,JSON.stringify(P));}catch(e){}if(!noSync&&window.GWNET)window.GWNET.saveSoon();};
const tro=id=>P.troph[id]||0,powOf=id=>P.pow[id]||1,owns=id=>P.own.includes(id);
const totalTro=()=>Object.values(P.troph).reduce((a,b)=>a+b,0);

// ═════════ 그림 ═════════
const IMG={};for(const k of ['hamchan_sprite','yujun_sprite','gw_president_sprite','eunha_sprite']){const im=new Image();im.src='../assets/'+k+'.png';IMG[k]=im;}
const ok=im=>im&&im.complete&&im.naturalWidth>0;
// 시트: 칸 크기 · 기준점 · 원본이 오른쪽을 보는지 · 배율 · [행, 칸 수, fps]
const SHEETS={
  hamchan:{img:'hamchan_sprite',fw:80,fh:56,ax:22,ay:52,right:true,sc:1.1,idle:[0,4,6],walk:[1,6,11],attack:[2,8,20]},
  yujun:{img:'yujun_sprite',fw:40,fh:40,ax:24,ay:38,right:false,sc:1.75,idle:[0,8,8],walk:[1,8,10],attack:[2,12,26]},
  president:{img:'gw_president_sprite',fw:40,fh:40,ax:24,ay:38,right:false,sc:1.8,idle:[0,8,8],walk:[1,8,10],attack:[2,6,20]},
  eunha:{img:'eunha_sprite',fw:200,fh:180,ax:116,ay:156,right:false,sc:0.95,idle:[0,8,8],walk:[1,8,10],attack:[2,16,30]}
};
// 02-sprites.js의 그림 격자는 전역 const라 window에 안 붙어서 이름으로 직접 찾아요
const GRIDS={};try{Object.assign(GRIDS,{FISH,CAN,SQUID,DORA,ORB,MACK,SHARK,FROG});}catch(e){}
try{GRIDS.OCTO=OCTO;}catch(e){}try{GRIDS.CRAB=CRAB;GRIDS.PUFF=PUFF;GRIDS.EEL=EEL;}catch(e){}
// 건우 대전쟁 04-units.js의 그림 격자를 그대로 옮겨 왔어요
GRIDS.ANGLER=["..........KAAK","........KK.KK.","....KKKKK.K...","..KKCCCCCKK...",".KHCCCCCCCCK..","KHCCCCCCEPCCK.","KCCCCCCCCCCWWK","KCCCCCCCCCKWK.","KDCCCCCCCCWWWK",".KDDDCCCCCCCK.","..KKDDDDDDKK..","....KKKKKK...."];
GRIDS.OTTER=["...KK....KK...","..KCCKKKKCCK..",".KCCCCCCCCCCK.",".KCEPCCCCEPCK.",".KCCCCWWCCCCK.","..KCCWWWWCCK..","..KDCCCCCCDK..",".KCCKAAAAKCCK.","KCCK.KAAK.KCCK",".KK.KCCCCK.KK.","...KCCKKCCK...","...KKK..KKK..."];
GRIDS.GULL=["......KKK.....",".....KWWWK....","....KWWEPKAAK.","....KWWWWKAAAK","KK..KWWWWKKK..","KCKKWWWWWWK...","KCCCWWWWWWWK..",".KCCCCWWWWWK..","..KKCCCCWWK...","....KKKKKK....",".....KA.KA....","....KAA.KAA..."];
try{GRIDS.FIGHT=FIGHT;}catch(e){}
GRIDS.CORN=['......KKKKKK......','.....KYYYYYYK.....','....KYOYYOYYK.....','...KYYOYYOYYOK....','..KYOYYOYYOYYOK...','.KYYOYYOYYOYYOK...','KWWYOYYOYYOYYOWWK.','KWKYYKYYOYYKYYKWK.','KWWYYPYYOYYPYYWWK.','.KWYYOYYYYOYYWWK..','..KWYYOYPYOYYWK...','...KWYOYYYOOYWK....','....KWYYOYYYWK.....','.....KWYYYYWK......','......KWWWWK.......','.....KWW..WWK......','....KWW....WWK.....','...KKK......KKK....'];
GRIDS.TOOTH=['..................K.............','.................KWK............','................KWWWK...........','...........KKKKKWWWWWKK.........','.......KKKWWWWWWWWWWWWWWKK......','....KKKWWWWWWWWWWWWWWWWWWWKK...','..KKWWWWWWWHHHHWWWWWWWWWWWWKK.','.KWWWWWWWWWWWWWWWWWWWWWWWWWWWWK','KWWWWWWWWWWWWWWWWWWWWWWWKPWKWWWK','KWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWK','.KWWWWWWWWWWWWWWWWWWWKKKKKKKKKK.','..KKWWWWWWWWWWWWWWWWWWWWWWWWKK..','....KKWWWWWWWWWWWWWWWWWWWWKK....','......KKKKKKKKKKKKKKKKKKKK......','.........KAAAAAAAAAAAAK.........','...........KAAAAAAAAK...........','.............KKKKKK.............'];
GRIDS.STARFISH=["......KK......",".....KCCK.....",".....KCCK.....","KKKKKKCCKKKKKK","KCCCCCHCCCCCCK",".KCCCEPCEPCCK.","..KCCCCCCCCK..","..KCCCAACCCK..",".KCCCKKKKCCCK.",".KCCK....KCCK.","KCCK......KCCK","KKK........KKK"];
GRIDS.SWORDF=[".......KK..............","......KCCK.............","....KKCCCCKKKK.........","KK.KCHHCCCCCCCKK.......","KCKCCCCCCCCCCEPCKKKKKKK","KCCCCCCCCCCCCCCCWWWWWWK","KCKDDCCCCCCCCCCCKKKKKKK","KK.KAADDDDDDDDKK.......","....KKAAKKKKKK.........","......KK..............."];
GRIDS.LOBSTER=["KK...........KK.","KAK.........KAK.",".KAK..KKKK.KAK..","..KAKKCCCCKAK...","...KKCEPCEPK....","....KCCCCCCK....","...KCCHHCCCCK...","..KCKCCCCCCKCK..",".KCK.KCCCCK.KCK.",".KK..KCDDCK..KK.","....KCK..KCK....","....KK....KK...."];
GRIDS.JELLY=["....KKKKKK....","..KKHHCCCCKK..",".KHHCCCCCCCCK.","KHCCEPCCEPCCCK","KCCCCCCCCCCCCK","KAKAKAKAKAKAKK",".KAK.KAK.KAK..",".KA..KA..KA...","..KA..KA..KA..",".KA..KA..KA...","..K...K...K..."];
GRIDS.URCHIN=["..K..K..K..K..","...KK.KK.KK...","K.KCCCCCCCCK.K",".KCHHCCCCCCCK.","KKCHCEPCEPCCKK",".KCCCCCCCCCCK.","KKCCCCAACCCCKK",".KCDCCCCCCDCK.","K.KDDDDDDDDK.K","...KK.KK.KK...","..K..K..K..K.."];
GRIDS.WHALE=["............W..W...",".............WW....","......KKKKKKKKK....","....KKCCCCCCCHHKK..","K..KCCCCCCCCCCCCHK.","KAKKCCCCCCCCCCEPCHK","KAKCCCCCCCCCCCCCCCK","K.KCCCCCWWWWWWWWWCK","...KCCCCWWWWWWWWCK.",".....KKCCCCCCCCKK..",".......KKKKKKKKK..."];
try{GRIDS.RAY=RAY;GRIDS.HORSE=HORSE;GRIDS.TURTLE=TURTLE;GRIDS.SHRIMP=SHRIMP;GRIDS.CLAM=CLAM;}catch(e){}
const SPR_CACHE={};
function gridCanvas(b,white){
  const key=b.id+(white?'_w':'');if(SPR_CACHE[key])return SPR_CACHE[key];
  if(b.icon){const fn={gun:'drawGunIcon',train:'drawSteamTrainIcon',acid:'drawAcidIcon'}[b.icon];if(!window[fn])return null;
    const c=document.createElement('canvas');c.width=b.iw*2;c.height=b.ih*2;const x=c.getContext('2d');x.imageSmoothingEnabled=false;window[fn](x,0,0,c.width,c.height,false);
    if(white){x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);}return SPR_CACHE[key]=c;}
  const grid=GRIDS[b.grid];if(!grid)return null;
  const w=Math.max(...grid.map(r=>r.length)),h=grid.length,c=document.createElement('canvas');c.width=w;c.height=h;
  let pal=b.col&&window.cp?Object.assign(window.cp(b.col,b.acc),b.pal||{}):null;
  if(white){pal={};for(const k of 'KBSLEPCADHWYROMN')pal[k]='#ffffff';}
  window.spr(grid,0,0,1,false,pal,c.getContext('2d'));
  return SPR_CACHE[key]=c;
}
// x,y = 발밑. face 1 = 오른쪽
function drawBrawler(ctx,b,x,y,face,state,t,scale,flash,alpha){
  scale=scale||1;ctx.save();if(alpha!=null)ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=false;
  if(b.sheet&&ok(IMG[SHEETS[b.sheet].img])){
    const S=SHEETS[b.sheet],im=IMG[S.img],row=S[state]||S.idle;
    const f=state==='attack'?Math.min(row[1]-1,Math.floor(t*row[2])):Math.floor(t*row[2])%row[1];
    const flip=S.right?face<0:face>0,s=S.sc*scale;
    ctx.translate(x,y);if(flip)ctx.scale(-1,1);
    ctx.drawImage(im,f*S.fw,row[0]*S.fh,S.fw,S.fh,-S.ax*s,-S.ay*s,S.fw*s,S.fh*s);
    if(flash){ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=0.75;ctx.drawImage(im,f*S.fw,row[0]*S.fh,S.fw,S.fh,-S.ax*s,-S.ay*s,S.fw*s,S.fh*s);}
  }else{
    const c=gridCanvas(b);
    if(c){const px=(b.px||4)*scale,w=c.width*px,h=c.height*px;
      const bob=state==='walk'?Math.abs(Math.sin(t*13))*4*scale:Math.sin(t*3)*1.2*scale;
      const sq=state==='attack'?1+0.14*Math.max(0,1-t*4):1;
      ctx.translate(x,y-bob);if(face<0)ctx.scale(-1,1);ctx.scale(sq,1/sq);
      if(state==='walk')ctx.rotate(Math.sin(t*13)*0.06);
      ctx.drawImage(c,-w/2,-h,w,h);
      if(flash){ctx.globalAlpha*=0.8;ctx.drawImage(gridCanvas(b,true),-w/2,-h,w,h);}}
    else{ctx.fillStyle=b.col||'#888';ctx.beginPath();ctx.arc(x,y-20*scale,18*scale,0,7);ctx.fill();}
  }
  ctx.restore();
}

// ═════════ 캐릭터 ═════════
const RAR={basic:{n:'기본',c:'#b9cad8'},rare:{n:'희귀',c:'#5ad06a'},sup:{n:'초희귀',c:'#3aa8ff'},epic:{n:'영웅',c:'#c05aff'},myth:{n:'신화',c:'#ff4a6a'},leg:{n:'전설',c:'#ffd23a'}};
// atk 기본 공격 · sup 필살기 · gad 가젯(파워 4) · star 스타 파워(파워 6) · 하이퍼차지(파워 8)
const BR=[
 {id:'junchi',name:'준치',rar:'basic',role:'슈터',grid:'FISH',px:3.1,hp:3400,spd:182,charge:0.25,
  desc:'썩어도 준치! 옆으로 넓은 파도를 앞으로 밀어 보내요.',
  atk:{type:'shot',range:340,spd:720,dmg:760,r:34,reload:1.3,pierce:true,col:'#5ac8ff',look:'surf'},
  sup:{type:'surf',time:1.3,mult:2.3,dmg:1100,kb:150,col:'#5ac8ff',name:'파도타기',d:'1.3초 동안 파도를 타고 빠르게 달리며 부딪힌 적에게 피해를 주고 밀쳐 내요.'},
  gad:{type:'geyser',rad:420,delay:1,boom:80,dmg:750,t:3,n:2,name:'물기둥',d:'주변 적 발밑과 무작위 위치 2곳에 물기둥이 1초 뒤 터져요. 3초 동안 1초마다 무작위 물기둥 2개가 더 솟아요.'},
  star:{k:'armor',v:0.12,name:'은빛 비늘',d:'받는 피해가 12% 줄어요.'}},
 {id:'gtong',name:'건우통',rar:'basic',role:'탱커',grid:'CAN',px:5,hp:6400,spd:170,charge:0.06,
  desc:'든든한 휴지통. 가까이서 쓰레기를 한 움큼 뿌려요.',
  atk:{type:'spread',n:5,arc:0.62,range:260,spd:780,dmg:340,r:8,reload:1.45,falloff:true,col:'#9aa7b4',look:'trash'},
  sup:{type:'dash',dist:400,time:0.42,dmg:1500,kb:220,breaks:true,look:'roll',name:'건우통 굴리기',d:'굴러가며 부딪힌 적을 날리고 벽을 부숴요. 적을 쓰러뜨리면 필살기가 바로 꽉 차요.'},
  gad:{type:'shield',t:2.5,v:0.6,name:'뚜껑 닫기',d:'2.5초 동안 받는 피해 60% 감소.'},
  star:{k:'lifesteal',v:0.25,name:'재활용',d:'준 피해의 25%만큼 회복해요.'}},
 {id:'hanchi',name:'한치',rar:'rare',role:'투척수',grid:'SQUID',px:4.2,col:'#f2a8a0',acc:'#d96a6a',hp:3100,spd:165,charge:0.25,
  desc:'벽 너머로 먹물 폭탄을 던져요. 맞은 적은 느려져요.',
  atk:{type:'lob',range:330,dmg:900,rad:58,slow:1.4,reload:1.8,col:'#3a2a5a'},
  sup:{type:'lob',range:360,dmg:1700,rad:124,slow:3,breaks:true,col:'#1a1030',big:true,name:'왕 먹물 폭탄',d:'넓은 곳을 먹물로 덮고 벽을 부숴요.'},
  gad:{type:'invis',t:3,name:'먹물 연막',d:'3초 동안 투명해져요.'},
  star:{k:'slowlong',v:1.6,name:'끈적 먹물',d:'느려지는 시간이 60% 길어져요.'}},
 {id:'dorag',name:'도라지과자맨',rar:'rare',role:'근거리 딜러',grid:'DORA',px:4.2,col:'#e0562a',acc:'#ff9a3c',hp:4700,spd:170,charge:0.035,
  desc:'도라지과자를 먹고 불꽃을 뿜어요.',
  atk:{type:'flame',n:7,arc:0.5,range:200,spd:440,dmg:180,r:13,reload:1.1,col:'#ff8a2a'},
  sup:{type:'ring',rad:185,dmg:1500,kb:240,breaks:true,col:'#ff5a1a',name:'도라지 불기둥',d:'주변을 불태워 날려버리고 벽을 부숴요.'},
  gad:{type:'reload',name:'과자 먹기',d:'탄을 바로 가득 채워요.'},
  star:{k:'burn',v:520,name:'화상',d:'맞은 적이 2초 동안 520 화상 피해를 받아요.'}},
 {id:'energy',name:'에너지원',rar:'rare',role:'암살자',grid:'ORB',px:4,col:'#46a8ff',acc:'#d5f0ff',hp:3000,spd:198,charge:0.22,
  desc:'긴 에너지 게이지 하나로 레이저 빔을 쭉 뿜고, 벽을 부수는 거대한 원기옥을 날려요.',
  atk:{type:'beam',range:340,w:10,dmg:150,tick:0.1,cost:0.2,full:2.4,reload:0.8,col:'#7fd0ff'},
  sup:{type:'genki',range:560,spd:300,dmg:2400,r:58,rad:150,col:'#7fd0ff',name:'에너지 원기옥',d:'벽을 부수며 천천히 날아가는 거대한 에너지 구슬을 쏴요. 끝에서 크게 폭발해요.'},
  gad:{type:'speed',t:3,v:0.45,name:'과충전',d:'3초 동안 45% 빨라져요.'},
  star:{k:'charge',v:0.35,name:'에너지 흡수',d:'필살기가 35% 빨리 차요.'}},
 {id:'mack',name:'고등어검사',rar:'sup',role:'암살자',grid:'MACK',px:4,col:'#3f8ac8',acc:'#e8f4ff',hp:3900,spd:205,charge:0.3,
  desc:'칼 한 자루로 빠르게 베는 고등어.',
  atk:{type:'melee',range:110,arc:1.7,dmg:1080,reload:0.9,col:'#e8f4ff'},
  sup:{type:'spin',rad:120,dmg:520,t:1.5,name:'고등어 회전베기',d:'1.5초 동안 빙글빙글 돌며 주변을 계속 베고 빨라져요.'},
  gad:{type:'leap',dist:190,name:'회피 점프',d:'보는 방향으로 훌쩍 뛰어요.'},
  star:{k:'speed',v:0.12,name:'바람의 칼',d:'이동 속도 12% 증가.'}},
 {id:'shark',name:'상어기사',rar:'sup',role:'탱커',grid:'SHARK',px:4,col:'#5a7aa8',acc:'#f0f6ff',hp:7200,spd:176,charge:0.3,
  desc:'날카로운 이빨의 상어 기사. 체력이 아주 많아요.',
  atk:{type:'melee',range:105,arc:1.25,dmg:1350,reload:1.15,col:'#f0f6ff'},
  sup:{type:'jump',range:430,dmg:1600,rad:125,kb:180,breaks:true,col:'#5a7aa8',name:'상어 점프',d:'벽을 넘어 뛰어들어 주변을 강타해요.'},
  gad:{type:'vamp',t:4,v:0.5,name:'피냄새',d:'4초 동안 준 피해의 50%만큼 체력을 흡수해요.'},
  star:{k:'execute',v:0.4,name:'사냥 본능',d:'체력이 40% 아래인 적에게 피해 40% 증가.'}},
 {id:'frog',name:'황소개구리',rar:'epic',role:'투척수',grid:'FROG',px:4.3,col:'#4caf3a',acc:'#d6f0a0',hp:3600,spd:166,charge:0.3,
  desc:'끈적한 점액 폭탄을 멀리 던져요.',
  atk:{type:'lob',range:340,dmg:1000,rad:65,slow:0,reload:1.9,col:'#7ad04a'},
  sup:{type:'hook',range:430,spd:1500,dmg:1300,r:14,col:'#ff7a9a',name:'개구리 혀 낚아채기',d:'긴 혀를 날려 맞은 적을 내 앞으로 끌어와요.'},
  gad:{type:'slime',rad:140,t:4,name:'끈적 점액',d:'발밑에 점액을 깔아 4초 동안 들어온 적을 느리게 해요.'},
  star:{k:'poison',v:1.5,name:'독 점액',d:'기본 공격이 적을 1.5초 느리게 해요.'}},
 {id:'hamchan',name:'햄찬',rar:'epic',role:'탱커',sheet:'hamchan',hp:6900,spd:186,charge:0.28,col:'#e9a03a',
  desc:'에너지 턱으로 콱! 깨무는 돌격대장.',
  atk:{type:'melee',range:100,arc:1.3,dmg:1260,reload:1.1,col:'#ffe08a'},
  sup:{type:'buff',rad:150,t:5,name:'해바라기씨 폭식',d:'5초 동안 공격력 40%·이동 속도 35%·재장전 2배가 돼요.'},
  gad:{type:'stun',rad:170,t:1.1,name:'햄스터 포효',d:'주변 적을 1.1초 동안 기절시켜요.'},
  star:{k:'rage',v:0.3,name:'분노',d:'체력이 40% 아래면 공격력 30% 증가.'}},
 {id:'yujun',name:'이유준',rar:'myth',role:'지원가',sheet:'yujun',hp:3500,spd:186,charge:0.28,col:'#6a8ac8',
  desc:'깃발로 팀을 응원하는 지원가. 기본 공격을 맞히면 주변 아군이 400 회복해요.',
  atk:{type:'shot',range:320,spd:820,dmg:780,r:10,reload:1.2,col:'#ffd84a',look:'flag',cheer:400,cheerR:280},
  sup:{type:'heal',rad:175,hps:560,t:5,name:'응원 깃발',d:'5초 동안 주변 팀원을 계속 회복시켜요.'},
  gad:{type:'teamheal',amt:1300,rad:280,name:'힘내라!',d:'주변 팀원과 나를 1300 회복.'},
  star:{k:'zonelong',v:0.6,name:'끝없는 응원',d:'응원 깃발이 60% 오래 버텨요.'}},
 {id:'eunha',name:'은하',rar:'leg',role:'투척수',sheet:'eunha',hp:3300,spd:170,charge:0.25,col:'#8a5aff',
  desc:'별을 불러 떨어뜨리는 은하의 마법사.',
  atk:{type:'lob',range:350,dmg:900,rad:68,slow:0,reload:2.1,col:'#a07aff',look:'star'},
  sup:{type:'rain',range:380,n:8,dmg:1050,rad:100,area:210,breaks:true,col:'#6a3aff',name:'유성우',d:'목표 지점 주변 넓은 범위에 별똥별 8개를 연달아 떨어뜨려요.'},
  gad:{type:'slowaura',rad:260,t:2.5,name:'중력장',d:'주변 적을 2.5초 동안 느리게 만들어요.'},
  star:{k:'blast',v:0.25,name:'초신성',d:'기본 공격 폭발 범위가 25% 넓어져요.'}},
 {id:'president',name:'건우건우 대통령',rar:'leg',role:'암살자',sheet:'president',hp:4400,spd:198,charge:0.11,col:'#2b3a6a',
  desc:'엄청 빠른 주먹 3연타. 필살기는 앞으로 퍼지는 파동!',
  atk:{type:'burst',n:3,gap:0.07,range:210,spd:920,dmg:380,r:9,reload:1.0,col:'#ffe08a',look:'fist'},
  sup:{type:'wave',range:370,w:62,dmg:1800,kb:180,breaks:true,col:'#ffb02a',name:'대통령의 파동',d:'앞으로 충격파를 보내 벽까지 부숴요.'},
  gad:{type:'push',rad:210,dmg:400,kb:280,name:'경호원 밀치기',d:'주변 적을 크게 밀쳐내고 피해를 줘요.'},
  star:{k:'hp',v:0.15,name:'탄핵 불가',d:'최대 체력 15% 증가.'}},
 {id:'octo',name:'문어마법사',rar:'epic',role:'조종사',grid:'OCTO',px:4.3,col:'#b05ad8',acc:'#ffd0f0',hp:3700,spd:172,charge:0.22,
  desc:'마법 먹물 구슬 3개를 쏘고, 필살기로 적을 한가운데로 끌어당겨요.',
  atk:{type:'spread',n:3,arc:0.28,range:390,spd:760,dmg:520,r:11,reload:1.35,col:'#c07aff'},
  sup:{type:'vortex',range:380,rad:170,t:3,dps:520,col:'#9a4ad8',name:'문어 소용돌이',d:'목표 지점에 3초 동안 소용돌이를 만들어 적을 가운데로 빨아들여요.'},
  gad:{type:'swap',range:380,name:'자리 바꾸기',d:'가장 가까운 적과 순간 자리를 바꿔요.'},
  star:{k:'reach',v:0.15,name:'여덟 다리 마법',d:'기본 공격 사거리가 15% 늘어나요.'}},
 {id:'puffer',name:'복어폭탄',rar:'rare',role:'근거리 딜러',grid:'PUFF',px:4.4,col:'#a8d070',acc:'#fff6a0',hp:4300,spd:176,charge:0.2,
  desc:'가시를 사방으로 뿌리고, 필살기로 빵빵하게 부풀어 펑! 터져요.',
  atk:{type:'spread',n:6,arc:1.0,range:230,spd:720,dmg:260,r:8,reload:1.2,falloff:true,col:'#f0e68a',look:'bone'},
  sup:{type:'inflate',rad:230,dmg:2000,kb:240,t:0.8,breaks:true,col:'#c8e060',name:'부풀어 펑!',d:'0.8초 동안 무적으로 빵빵하게 부풀었다가 크게 터져요.'},
  gad:{type:'nova',n:10,spd:700,range:280,dmg:420,name:'가시 사방 발사',d:'가시 10개를 사방으로 한꺼번에 쏴요.'},
  star:{k:'thorns',v:0.2,name:'단단한 가시',d:'나를 때린 적도 그 피해의 20%를 받아요.'}},
 {id:'crab',name:'집게병',rar:'sup',role:'탱커',grid:'CRAB',px:4.2,col:'#e0603a',acc:'#ffd0a0',hp:6600,spd:174,charge:0.28,
  desc:'커다란 집게로 앞을 쓸어버리는 단단한 병사.',
  atk:{type:'melee',range:125,arc:1.5,dmg:1150,reload:1.05,col:'#ffd0a0'},
  sup:{type:'wall',range:150,n:3,t:7,name:'껍데기 성벽',d:'앞에 7초 동안 버티는 벽 3칸을 세워요.'},
  gad:{type:'grab',range:270,dmg:450,name:'집게 낚아채기',d:'가까운 적을 집게로 집어 내 앞으로 끌어와요.'},
  star:{k:'regen',v:0.025,name:'탈피',d:'싸우는 중에도 1초마다 체력 2.5%가 회복돼요.'}},
 {id:'eel',name:'전기뱀장어',rar:'myth',role:'저격수',grid:'EEL',px:4.2,col:'#4a8ae8',acc:'#ffe24a',hp:2900,spd:172,charge:0.26,
  desc:'멀리까지 꿰뚫는 전기 줄기를 쏘는 저격수.',
  atk:{type:'shot',range:470,spd:1700,dmg:1150,r:8,reload:1.75,pierce:true,col:'#ffe24a',look:'beam'},
  sup:{type:'chain',range:430,jump:240,n:5,dmg:1500,col:'#ffe24a',name:'연쇄 번개',d:'번개가 적에서 적으로 최대 5번 튕겨 다녀요.'},
  gad:{type:'emp',rad:260,dmg:300,name:'전자기 펄스',d:'주변 적의 탄 1개와 필살기 게이지 30%를 빼앗아요.'},
  star:{k:'crit',v:0.2,name:'과전압',d:'20% 확률로 피해가 2배(치명타)가 돼요.'}},
 {id:'ray',name:'가오리글라이더',rar:'rare',role:'암살자',grid:'RAY',px:3.6,col:'#5ac0e8',acc:'#f2fbff',hp:3500,spd:200,charge:0.24,
  desc:'돌아오는 원반을 던지고, 벽 위를 날아 적 한가운데로 내려앉아요.',
  atk:{type:'shot',range:330,spd:880,dmg:640,r:12,reload:1.3,ret:true,col:'#9ae0ff',look:'disc'},
  sup:{type:'glide',time:1.1,mult:2.1,rad:140,dmg:1500,kb:90,col:'#5ac0e8',name:'활공 급습',d:'1.1초 동안 벽 위로 날아다니다 내려앉으며 충격파를 일으켜요. 나는 동안 공격받지 않아요.'},
  gad:{type:'dodge',t:1.5,name:'물결 회피',d:'1.5초 동안 모든 탄을 피해요.'},
  star:{k:'ambush',v:0.3,name:'바닷속 매복',d:'수풀 안에서 공격하면 피해 30% 증가.'}},
 {id:'shrimp',name:'불꽃새우',rar:'sup',role:'근거리 딜러',grid:'SHRIMP',px:3.8,col:'#ff7a3a',acc:'#ffe08a',hp:4600,spd:184,charge:0.24,
  desc:'불꽃을 내뿜고, 지나간 자리를 불바다로 만드는 새우.',
  atk:{type:'spread',n:4,arc:0.5,range:260,spd:820,dmg:360,r:10,reload:1.1,falloff:true,col:'#ff9a3a',look:'flame'},
  sup:{type:'dash',dist:380,time:0.42,dmg:500,kb:40,trail:true,dps:900,tt:3,look:'fire',name:'불꽃 질주',d:'앞으로 질주하며 지나간 길에 3초 동안 타오르는 불길을 남겨요.'},
  gad:{type:'flare',rad:180,dmg:500,burn:3,name:'화염 폭발',d:'주변 적에게 피해를 주고 3초 동안 불태워요.'},
  star:{k:'hotfoot',v:0.3,name:'뜨거운 발',d:'움직이는 동안 재장전이 30% 빨라져요.'}},
 {id:'seahorse',name:'해마포수',rar:'epic',role:'저격수',grid:'HORSE',px:4.2,col:'#e8c050',acc:'#fff6c0',hp:3000,spd:168,charge:0.24,
  desc:'아주 멀리 빛줄기를 쏘고, 스스로 쏘는 해마 포탑을 세워요.',
  atk:{type:'shot',range:500,spd:1600,dmg:1200,r:8,reload:1.9,col:'#ffe27a',look:'beam'},
  sup:{type:'turret',range:320,t:8,rate:0.65,dmg:380,rad:340,name:'해마 포탑',d:'8초 동안 가까운 적을 자동으로 쏘는 포탑을 세워요.'},
  gad:{type:'mark',range:520,t:4,v:0.25,name:'표적 지정',d:'가장 가까운 적을 4초 동안 표시해 받는 피해를 25% 늘려요.'},
  star:{k:'longshot',v:0.3,name:'원거리 사격',d:'멀리 날아간 탄일수록 피해가 최대 30% 늘어나요.'}},
 {id:'clam',name:'진주조개',rar:'myth',role:'조종사',grid:'CLAM',px:4.4,col:'#e8b8c8',acc:'#fff2f6',hp:3700,spd:172,charge:0.24,
  desc:'벽에 튕기는 진주를 쏘고, 거대한 조개로 적을 꽉 물어 붙잡아요.',
  atk:{type:'shot',range:420,spd:850,dmg:760,r:12,reload:1.4,bounce:1,col:'#fff2f6',look:'pearl'},
  sup:{type:'clamp',range:360,rad:140,t:2,delay:0.45,dmg:900,name:'조개 물기',d:'목표 지점을 조개가 꽉 물어 2초 동안 적이 움직이지 못해요 (공격은 가능).'},
  gad:{type:'rally',rad:280,t:3,v:0.3,name:'물살 타기',d:'주변 아군 모두 3초 동안 30% 빨라져요.'},
  star:{k:'nacre',v:6,name:'진주층',d:'6초마다 한 번, 받는 공격을 완전히 막아요.'}},
 {id:'turtle',name:'거북수호신',rar:'leg',role:'탱커',grid:'TURTLE',px:3.8,col:'#4a9a6a',acc:'#d6c28a',hp:8000,spd:160,charge:0.26,
  desc:'등껍질로 내려치고, 주변 아군 모두에게 보호막을 씌워 주는 수호신.',
  atk:{type:'melee',range:115,arc:1.8,dmg:1200,reload:1.2,col:'#d6c28a'},
  sup:{type:'guard',rad:230,t:4,v:0.4,name:'수호의 등껍질',d:'나와 주변 아군이 4초 동안 받는 피해가 40% 줄어요.'},
  gad:{type:'anchor',t:3,name:'닻 내리기',d:'3초 동안 기절·느려짐·밀려남·끌려감에 면역이 돼요.'},
  star:{k:'laststand',v:0.4,name:'천년의 생명력',d:'체력이 30% 아래로 떨어지면 목숨마다 한 번 체력을 40% 회복해요.'}},
 {id:'jelly',name:'해파리 전기술사',rar:'epic',role:'지원가',grid:'JELLY',px:3.8,col:'#b8a8f8',acc:'#7fe8ff',hp:3400,spd:176,charge:0.24,
  desc:'적을 따라가는 전기 구슬을 쏘고, 찌릿찌릿한 해파리 밭으로 적을 묶어요.',
  atk:{type:'shot',range:380,spd:600,dmg:640,r:11,reload:1.2,homing:2.6,col:'#ff9ad8',look:'jelly'},
  sup:{type:'jfield',range:360,rad:150,t:4,dmg:350,stun:0.35,col:'#ff9ad8',name:'해파리 밭',d:'4초 동안 해파리 밭을 펼쳐 안에 있는 적을 1초마다 찌르고 잠깐 기절시켜요.'},
  gad:{type:'bubble',rad:300,amt:1200,t:4,name:'거품 방울',d:'나와 가장 가까운 아군을 4초 동안 피해 1200을 막는 거품으로 감싸요.'},
  star:{k:'share',v:0.35,name:'나눔의 촉수',d:'내가 준 피해의 35%만큼 주변 아군 체력이 회복돼요.'}},
 {id:'urchin',name:'성게 방패병',rar:'sup',role:'탱커',grid:'URCHIN',px:3.8,col:'#5a3a7a',acc:'#ff8ad0',hp:6800,spd:170,charge:0.3,
  desc:'몸을 부풀려 가시를 사방으로 쏘고, 가시 방패로 날아오는 탄을 되돌려 보내요.',
  atk:{type:'spread',n:8,arc:5.4978,range:210,spd:760,dmg:330,r:8,reload:1.15,col:'#ff8ad0',look:'bone'},
  sup:{type:'reflect',t:3,name:'가시 방패',d:'3초 동안 나에게 날아오는 탄을 모두 쏜 적에게 되돌려 보내요.'},
  gad:{type:'spiketrap',rad:120,t:5,dps:500,name:'가시 덫',d:'발밑에 5초 동안 가시 덫을 깔아 밟은 적에게 계속 피해를 줘요.'},
  star:{k:'bulwark',v:0.3,name:'앞쪽 가시벽',d:'바라보는 쪽에서 오는 공격의 피해가 30% 줄어요.'}},
 {id:'whale',name:'고래 포격수',rar:'leg',role:'탱커',grid:'WHALE',px:3.4,col:'#3a6aa8',acc:'#8fd8ff',hp:7800,spd:164,charge:0.28,
  desc:'물대포로 적을 밀어내고, 거대한 해일로 적을 통째로 쓸어 가요.',
  atk:{type:'shot',range:300,spd:900,dmg:950,r:18,reload:1.25,kbs:70,col:'#7ad8ff',look:'water'},
  sup:{type:'tsunami',range:520,spd:520,dmg:1400,r:80,push:true,col:'#3a8ae8',name:'대해일',d:'벽도 넘는 거대한 해일을 보내 닿은 적에게 피해를 주고 끝까지 밀고 가요.'},
  gad:{type:'spout',rad:170,amt:0.25,kb:200,name:'물 뿜기',d:'체력을 25% 회복하고 주변 적을 밀쳐 내요.'},
  star:{k:'momentum',v:0.5,name:'돌진 본능',d:'2초 이상 계속 움직였다면 다음 공격 피해가 50% 늘어나요.'}},
 {id:'starfish',name:'불가사리 표창병',rar:'rare',role:'슈터',grid:'STARFISH',px:3.6,col:'#f08a4a',acc:'#ffe08a',hp:3300,spd:186,charge:0.22,
  desc:'끝까지 날아가면 세 갈래로 갈라지는 별 표창을 던져요.',
  atk:{type:'shot',range:360,spd:900,dmg:620,r:10,reload:1.15,split:3,col:'#ffb04a',look:'star'},
  sup:{type:'barrage',rad:300,t:1.6,rate:0.09,dmg:330,range:330,spd:850,name:'별 표창 폭풍',d:'1.6초 동안 빙글빙글 돌며 사방으로 별 표창을 쉴 새 없이 던져요.'},
  gad:{type:'regrow',amt:0.45,t:3,name:'재생',d:'3초 동안 체력을 45% 천천히 회복해요.'},
  star:{k:'combo',v:0.1,name:'연속 명중',d:'같은 적을 연달아 맞히면 한 번마다 피해가 10%씩 (최대 40%) 늘어나요.'}},
 {id:'swordfish',name:'황새치 창기사',rar:'epic',role:'암살자',grid:'SWORDF',px:3.2,col:'#4a7ad8',acc:'#e8f4ff',hp:3800,spd:196,charge:0.27,
  desc:'긴 주둥이 창으로 앞을 길게 찌르고, 순식간에 꿰뚫었다가 제자리로 돌아와요.',
  atk:{type:'thrust',range:175,w:20,dmg:1150,reload:1.15,col:'#e8f4ff'},
  sup:{type:'lance',dist:420,time:0.28,dmg:1700,col:'#8fc0ff',name:'번개 찌르기',d:'앞으로 순식간에 꿰뚫고 지나간 뒤 원래 자리로 돌아와요. 지나간 길의 적 모두에게 피해를 줘요.'},
  gad:{type:'parry',t:1.5,stun:0.9,name:'받아치기',d:'1.5초 안에 받는 공격 하나를 막고 공격한 적을 0.9초 기절시켜요.'},
  star:{k:'lancer',v:0.35,name:'첫 찌르기',d:'체력이 70% 넘게 남은 적에게 피해 35% 증가.'}},
 {id:'lobster',name:'랍스터 장군',rar:'leg',role:'탱커',grid:'LOBSTER',px:3.8,col:'#d8402a',acc:'#ffd0a0',hp:7400,spd:168,charge:0.27,
  desc:'양손 집게로 연달아 잘라내고, 호령으로 아군 전체의 공격력을 높여요.',
  atk:{type:'snip',range:120,arc:1.4,dmg:640,gap:0.16,reload:1.05,col:'#ffd0a0'},
  sup:{type:'warcry',rad:320,t:5,v:0.3,name:'장군의 호령',d:'5초 동안 나와 주변 아군의 공격력이 30% 올라가요.'},
  gad:{type:'molt',t:2.5,v:0.4,name:'탈피 질주',d:'나쁜 효과를 모두 없애고 2.5초 동안 40% 빨라져요.'},
  star:{k:'aura',v:0.15,name:'장군의 위엄',d:'내 주변 아군이 받는 피해가 15% 줄어요.'}},
 {id:'fist',name:'격투가 강철',rar:'epic',role:'근거리 딜러',grid:'FIGHT',px:3.6,col:'#d89a68',acc:'#e0402a',hp:5200,spd:192,charge:0.26,
  desc:'빠른 잽을 날리고, 세 번째 주먹마다 강하게 날려 버리는 격투가.',
  atk:{type:'jab',range:100,arc:1.2,dmg:560,reload:0.6,col:'#ffd0a0'},
  sup:{type:'flurry',t:2,rate:0.12,dmg:300,range:110,seek:260,guard:0.4,name:'백열 연타',d:'2초 동안 가장 가까운 적 쪽으로 몸을 틀며 주먹을 쉴 새 없이 날려요. 그동안 받는 피해가 40% 줄고 자유롭게 움직일 수 있어요. 마지막 한 방은 적을 날려 버려요.'},
  gad:{type:'powerup',n:3,v:0.5,name:'투지 충전',d:'다음 공격 3번의 피해가 50% 늘어나요.'},
  star:{k:'grit',v:0.04,name:'강철 근성',d:'맞을 때마다 필살기 게이지가 4%씩 차요.'}},
 {id:'cornbar',name:'옥수수익어가는바',rar:'myth',role:'투척수',grid:'CORN',px:3,col:'#f0c837',acc:'#fff4a8',pal:{Y:'#f3c52e',W:'#6f9e35',C:'#fff1a0'},hp:3200,spd:170,charge:0.25,
  desc:'옥수수알을 던지면 땅에서 팝콘이 사방으로 튀어요. 필살기로 팝콘 폭풍을 일으켜요.',
  atk:{type:'lob',range:330,dmg:620,rad:60,scatter:5,reload:1.5,col:'#ffe27a',look:'corn'},
  sup:{type:'popstorm',range:360,rad:170,t:3,rate:0.18,dmg:420,name:'팝콘 폭풍',d:'3초 동안 목표 지점 곳곳에서 팝콘이 펑펑 터져요.'},
  gad:{type:'mines',n:3,dmg:900,rad:80,t:12,name:'옥수수 지뢰',d:'주변에 옥수수 지뢰 3개를 깔아 적이 밟으면 터져요.'},
  star:{k:'butter',v:1.5,name:'버터 듬뿍',d:'기본 공격이 떨어진 자리에 1.5초 동안 적을 느리게 하는 버터가 남아요.'}},
 {id:'healthytooth',name:'건치',rar:'leg',role:'탱커',grid:'TOOTH',px:2.6,col:'#e3f7ff',acc:'#6ac6ef',pal:{W:'#ffffff'},hp:7600,spd:180,charge:0.27,
  desc:'튼튼한 이빨로 물어뜯으며 체력을 회복하고, 거대한 한입으로 적을 꽉 물어 버려요.',
  atk:{type:'chomp',range:105,arc:1.0,dmg:1150,heal:0.25,reload:1.05,col:'#ffffff'},
  sup:{type:'megabite',range:260,arc:1.1,delay:0.35,dmg:2000,stun:0.6,name:'거대한 한입',d:'잠깐 입을 크게 벌렸다가 앞을 크게 물어 피해를 주고 0.6초 기절시켜요.'},
  gad:{type:'flash',range:260,arc:1.4,t:1,name:'반짝 미소',d:'눈부신 이빨로 앞쪽 적을 1초 동안 기절시켜요.'},
  star:{k:'enamel',v:0,name:'튼튼한 법랑질',d:'느려짐과 화상에 걸리지 않아요.'}},
 {id:'kimgun',name:'김 gun',rar:'sup',role:'슈터',icon:'gun',iw:36,ih:21,px:1.35,col:'#2a2a32',acc:'#ffd84a',hp:3000,spd:190,charge:0.2,
  desc:'김으로 만든 총잡이. 총알 3발을 빠르게 연사하고, 필살기로 개틀링을 난사해요.',
  atk:{type:'burst',n:3,gap:0.08,range:370,spd:1150,dmg:330,r:7,reload:1.1,col:'#ffe08a',look:'bullet'},
  sup:{type:'gatling',t:2.2,rate:0.06,dmg:170,range:390,spd:1200,name:'김 개틀링',d:'2.2초 동안 조준하는 방향으로 총알을 쉴 새 없이 쏟아내요. 쏘는 동안 움직일 수 있어요.'},
  gad:{type:'roll',dist:170,n:2,name:'전술 구르기',d:'움직이는 방향으로 재빨리 구르며 총알을 피하고, 다음 기본 공격이 2발 더 나가요.'},
  star:{k:'steady',v:0.2,name:'안정된 조준',d:'멈춰 서서 쏜 총알은 피해가 20% 늘어나요.'}},
 {id:'steamtrain',name:'증기기관차 건우통',rar:'leg',role:'탱커',icon:'train',iw:88,ih:42,px:0.56,col:'#2e323c',acc:'#ffd23a',hp:7200,spd:172,charge:0.26,
  desc:'건우통이 올라탄 증기기관차. 짧게 들이받아 적을 밀어내고, 필살기로 벽을 부수며 폭주해요.',
  atk:{type:'ram',dist:150,time:0.2,range:150,dmg:1050,kb:90,reload:1.25,col:'#ffd23a'},
  sup:{type:'express',t:1.8,spd:470,dmg:2000,range:500,name:'폭주 기관차',d:'1.8초 동안 조준하는 방향으로 폭주해요. 벽을 부수고 부딪힌 적을 크게 날려 버려요. 폭주로 적을 쓰러뜨리면 필살기가 다시 꽉 차요.'},
  gad:{type:'whistle',rad:230,t:2,name:'기적 소리',d:'뿌우~! 주변 적을 밀어내고 2초 동안 느리게 만들어요.'},
  star:{k:'boiler',v:0.15,name:'달아오른 보일러',d:'움직이는 동안 받는 피해가 15% 줄어요.'}},
 {id:'acidtube',name:'황산 시험관',rar:'epic',role:'투척수',icon:'acid',iw:64,ih:64,px:0.55,col:'#7aff5a',acc:'#e8fff0',hp:2900,spd:178,charge:0.24,
  desc:'빙글빙글 날아가는 시험관을 던져 바닥에 황산 웅덩이를 남겨요.',
  atk:{type:'lob',range:320,dmg:420,rad:62,reload:1.4,col:'#9aff6a',look:'acid',puddle:1.8,pdps:420},
  sup:{type:'lob',big:true,range:380,dmg:600,rad:150,puddle:4,pdps:700,col:'#7aff5a',look:'acid',name:'황산 대홍수',d:'거대한 시험관을 던져 4초 동안 넓은 황산 바다를 만들어요.'},
  gad:{type:'corrode',n:3,t:3,name:'부식 코팅',d:'다음 기본 공격 3번에 맞은 적이 3초 동안 부식돼 받는 피해가 25% 늘어나요.'},
  star:{k:'melt',v:0,name:'녹아내리는 바닥',d:'황산 웅덩이 위의 적이 느려져요.'}},
 {id:'angler',name:'아귀 등불술사',rar:'myth',role:'조종가',grid:'ANGLER',px:3.6,col:'#3a2a5a',acc:'#ffe27a',hp:3600,spd:176,charge:0.24,
  desc:'깊은 바다의 아귀. 등불 구슬로 적을 끌어당기고, 커다란 입으로 한꺼번에 삼켜요.',
  atk:{type:'shot',range:330,spd:760,dmg:700,r:12,reload:1.25,col:'#ffe27a',look:'lure',pull:70},
  sup:{type:'swallow',rad:270,t:1.1,pull:300,dmg:1900,brad:150,name:'심해의 입',d:'1.1초 동안 주변 적을 등불 쪽으로 끌어당긴 뒤, 커다란 입으로 한꺼번에 덥석 물어요.'},
  gad:{type:'deepdive',t:1,heal:900,name:'심해 잠수',d:'1초 동안 깊이 잠수해 모든 탄을 피하고 체력을 900 회복해요.'},
  star:{k:'bite',v:0.3,name:'날카로운 이빨',d:'가까이(150 안) 있는 적에게 주는 피해가 30% 늘어나요.'}},
 {id:'otter',name:'해달 바위꾼',rar:'epic',role:'투척수',grid:'OTTER',px:3.6,col:'#8a5a3a',acc:'#9aa0aa',hp:4600,spd:182,charge:0.25,
  desc:'배 위에 바위를 올려 두고 다니는 해달. 돌을 던지고, 커다란 바위를 굴려 벽째 밀어 버려요.',
  atk:{type:'lob',range:280,dmg:880,rad:52,reload:1.2,col:'#9aa0aa',look:'rock',kb:70},
  sup:{type:'boulder',range:520,spd:420,dmg:1700,r:34,rad:110,col:'#8a8f98',name:'바위 굴리기',d:'벽을 부수며 굴러가는 커다란 바위를 보내요. 끝에서 부서지며 주변에 피해를 줘요.'},
  gad:{type:'snack',heal:0.3,n:2,name:'조개 까먹기',d:'조개를 까먹어 체력을 30% 회복하고, 다음 공격 2번의 피해가 50% 늘어나요.'},
  star:{k:'fur',v:0.5,name:'두꺼운 털',d:'밀려나는 거리가 절반으로 줄어요.'}},
 {id:'seagull',name:'갈매기 폭격대장',rar:'sup',role:'슈터',grid:'GULL',px:3.6,col:'#9aa8b8',acc:'#ffa63a',hp:3100,spd:198,charge:0.23,
  desc:'바닷가 하늘을 지배하는 갈매기. 깃털을 날리고, 필살기로 일직선 폭격을 퍼부어요.',
  atk:{type:'spread',n:2,arc:0.16,range:370,spd:950,dmg:430,r:8,reload:1.05,col:'#e8eef8',look:'feather'},
  sup:{type:'airstrike',n:6,gap:85,start:90,dmg:900,rad:70,range:600,name:'일직선 폭격',d:'조준한 방향으로 길게 폭탄 6개를 차례로 떨어뜨려요.'},
  gad:{type:'snatch',rad:300,t:1.5,name:'새우깡 강탈',d:'가까운 적의 탄 1개를 빼앗아 내 탄으로 만들고, 1.5초 동안 빨라져요.'},
  star:{k:'scavenge',v:1000,name:'청소부',d:'적을 쓰러뜨리면 체력을 1000 회복해요.'}}
];
// 등장 컷씬 대사
const CUT={junchi:'썩어도 준치! 가시 맛 좀 볼래?',gtong:'쓰레기는 내가 다 치운다!',hanchi:'먹물 맛이 어떠냐!',dorag:'바삭하게 구워 주지!',energy:'충전 완료. 번쩍!',mack:'내 칼보다 빠른 건 없다.',
  shark:'바다의 기사가 왔다!',frog:'개굴! 한 방에 뛰어간다!',hamchan:'해바라기씨 힘으로 돌진!',yujun:'다 같이 힘내자!',eunha:'별이 쏟아진다!',president:'건우건우 대통령 등장!',
  octo:'여덟 다리의 마법을 보아라!',puffer:'건드리면… 펑!',crab:'집게 맛 좀 봐라!',eel:'찌릿찌릿, 감전 주의!',
  ray:'하늘도 바다도 내 무대!',jelly:'찌릿! 내 번개 맛 좀 볼래?',starfish:'별 표창, 받아라!',fist:'주먹이 운다!',angler:'빛을 따라와… 덥석!',otter:'이 바위 맛 좀 볼래?',seagull:'끼룩! 새우깡 내놔!',kimgun:'탕탕탕! 김 맛 좀 봐라!',steamtrain:'칙칙폭폭! 비켜라~!',acidtube:'부글부글… 녹여 주마!',cornbar:'팝콘처럼 터뜨려 주지!',healthytooth:'이 튼튼한 이빨을 봐라!',swordfish:'내 창보다 빠른 건 없다!',lobster:'전군, 돌격하라!',urchin:'가시 방패는 뚫리지 않는다!',whale:'물대포, 발사 준비!',shrimp:'불꽃처럼 뜨겁게!',seahorse:'표적 확인. 발사!',clam:'한번 물면 안 놔!',turtle:'천년을 지켜 온 등껍질이다!'};
const BRM=Object.fromEntries(BR.map(b=>[b.id,b]));
const POW_MAX=9,GAD_POW=4,STAR_POW=6,HYP_POW=8;
const UP_PP=[20,35,60,100,160,250,380,550],UP_COIN=[20,40,80,150,260,420,650,950];
const powMult=p=>1+0.08*(p-1);
const HYPER={name:'하이퍼차지',d:'5초 동안 이동 속도 25%·공격력 20% 증가, 받는 피해 20% 감소, 필살기 바로 충전.'};
const MODES={
 gem:{name:'에너지 쟁탈전',icon:'⚡',col:'#b86af0',desc:'3 대 3. 가운데 광산의 에너지원 10개를 모아 15초 버티면 승리.',team:true,time:150,respawn:3,theme:'sand'},
 sd:{name:'서바이벌',icon:'💀',col:'#5ab84a',desc:'8명 개인전. 상자를 부숴 파워 큐브로 강해지고 독가스를 피해 끝까지 살아남기.',team:false,time:0,respawn:0,theme:'grass'},
 bounty:{name:'현상금 사냥',icon:'⭐',col:'#3aa8ff',desc:'3 대 3. 적을 쓰러뜨리면 현상금 별 획득. 연속 처치한 적일수록 별이 많아요. 2분 뒤 별이 많은 팀 승리.',team:true,time:120,respawn:3,theme:'dusk'},
 ko:{name:'녹아웃',icon:'🥊',col:'#ff6a3a',desc:'3 대 3. 부활 없음! 상대를 모두 쓰러뜨리면 라운드 승리. 2라운드를 먼저 이기면 승리.',team:true,time:0,respawn:0,theme:'snow'},
 zone:{name:'점령전',icon:'🎯',col:'#ffb02a',desc:'3 대 3. 가운데 구역에 우리 팀만 있으면 점령도가 올라가요. 100%를 먼저 채우면 승리.',team:true,time:150,respawn:3,theme:'sand'},
 wipe:{name:'섬멸전',icon:'⚔️',col:'#e04a5a',desc:'3 대 3. 상대를 15번 먼저 쓰러뜨리는 팀이 승리. 2분이 지나면 더 많이 쓰러뜨린 팀 승리.',team:true,time:120,respawn:3,theme:'dusk'},
 duo:{name:'듀오 서바이벌',icon:'👥',col:'#3ac8a8',desc:'2명씩 4팀. 상자를 부숴 강해지고 독가스를 피해 팀원과 함께 끝까지 살아남기.',team:false,duo:true,time:0,respawn:0,theme:'grass'}
};
const SDL=m=>m==='sd'||m==='duo';  // 서바이벌 계열 (독가스·상자·순위)
const ZONE_R=125;
function aliveTeams(){return new Set(G.units.filter(alive).map(u=>u.team)).size;}
const MODE_KEYS=Object.keys(MODES);
const THEME={
 sand:{f1:'#ecd9a6',f2:'#e3cf98',wall:'#a8703c',wallTop:'#d39a55',wallDark:'#6a4422',steel:'#5a5a6a',steelTop:'#8a8a9a',bush:'#3f9a3a',bushHi:'#62c24e',water:'#3a8ad8',bg:'#6a4422'},
 grass:{f1:'#9bd46e',f2:'#91cb64',wall:'#7a7a86',wallTop:'#aaaab8',wallDark:'#4a4a56',steel:'#4a4a56',steelTop:'#6a6a7a',bush:'#2f7a2c',bushHi:'#4fa840',water:'#3a8ad8',bg:'#2a4a22'},
 dusk:{f1:'#d9cdef',f2:'#d0c3e8',wall:'#7a5aa8',wallTop:'#a888d8',wallDark:'#4a3270',steel:'#3a3058',steelTop:'#5a5080',bush:'#3a8a6a',bushHi:'#5ab88a',water:'#4a7ae0',bg:'#2a1e48'},
 snow:{f1:'#e6f0fa',f2:'#dce8f5',wall:'#6a8ab8',wallTop:'#a8c8f0',wallDark:'#3a5888',steel:'#3a4a68',steelTop:'#5a6a8a',bush:'#3a8a5a',bushHi:'#5ab87a',water:'#4a9ae8',bg:'#24344e'}
};
// 트로피 로드
const ROAD=[{t:10,b:'hanchi'},{t:25,coins:100},{t:40,b:'dorag'},{t:60,pp:80},{t:80,b:'energy'},{t:110,box:2},{t:150,b:'mack'},{t:190,coins:200},{t:220,b:'shark'},{t:270,pp:150},
 {t:320,b:'frog'},{t:380,box:3},{t:450,b:'hamchan'},{t:520,coins:400},{t:600,b:'yujun'},{t:700,pp:300},{t:800,b:'eunha'},{t:900,box:5},{t:1000,b:'president'},{t:1200,coins:1000},{t:1500,box:10},{t:1800,b:'puffer'},{t:2000,b:'ray'},{t:2200,coins:1500},{t:2500,b:'shrimp'},{t:2800,b:'jelly'},{t:3000,box:10},{t:3300,b:'starfish'},{t:3600,b:'fist'},{t:4000,b:'kimgun'},{t:4400,b:'seagull'}];

// ═════════ 소리 ═════════
let AC=null;
function sfx(k){
  if(!P.sound)return;
  const S={shoot:[560,280,0.06,'square',0.025],hit:[200,90,0.07,'sawtooth',0.035],super:[300,1000,0.28,'triangle',0.07],gem:[880,1500,0.12,'sine',0.05],die:[320,50,0.45,'sawtooth',0.06],
    win:[523,1046,0.6,'triangle',0.07],lose:[400,120,0.6,'triangle',0.06],btn:[700,700,0.05,'sine',0.03],gadget:[600,300,0.18,'sine',0.06],hyper:[200,1200,0.5,'sawtooth',0.05],beat:[110,45,0.22,'sine',0.22],box:[300,900,0.2,'square',0.04]}[k];
  if(!S)return;
  try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
    const o=AC.createOscillator(),gn=AC.createGain(),t=AC.currentTime;o.type=S[3];o.frequency.setValueAtTime(S[0],t);o.frequency.exponentialRampToValueAtTime(S[1],t+S[2]);
    gn.gain.setValueAtTime(S[4],t);gn.gain.exponentialRampToValueAtTime(0.0001,t+S[2]);o.connect(gn).connect(AC.destination);o.start(t);o.stop(t+S[2]+0.02);}catch(e){}
}

// ═════════ 맵 만들기 (대칭) ═════════
// '.' 바닥 · '#' 벽(필살기로 부서짐) · 'X' 강철 · '*' 수풀 · '~' 물(못 지나가지만 총알은 지나감) · 'B' 파워 큐브 상자
function mulberry(a){return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const passable=ch=>ch==='.'||ch==='*';
const solidShot=ch=>ch==='#'||ch==='X'||ch==='B';
function genMap(mode){
  const seed=Math.floor(Math.random()*1e9);
  for(let k=0;k<40;k++){const m=tryGen(mode,seed+k);if(m)return m;}
  return tryGen(mode,1)||tryGen(mode,2);
}
function tryGen(mode,seed){
  const R=mulberry(seed),sd=SDL(mode);
  const W=sd?37:25,H=sd?37:31,cx=W>>1,cy=H>>1;
  const m=Array.from({length:H},()=>Array(W).fill('.'));
  for(let r=0;r<H;r++)for(let c=0;c<W;c++)if(r===0||c===0||r===H-1||c===W-1)m[r][c]='X';
  const sym=(c,r)=>sd?[[c,r],[W-1-c,r],[c,H-1-r],[W-1-c,H-1-r],[r,c],[W-1-r,c],[r,H-1-c],[W-1-r,H-1-c]]:[[c,r],[W-1-c,H-1-r]];
  const inner=(c,r)=>c>0&&r>0&&c<W-1&&r<H-1;
  const set=(c,r,ch,soft)=>{for(const [x,y] of sym(c,r))if(inner(x,y)&&(!soft||m[y][x]==='.'))m[y][x]=ch;};
  const rMax=sd?cy:cy,cMax=sd?cx:W-2;
  const nFeat=sd?18:24;
  for(let i=0;i<nFeat;i++){
    const c=1+Math.floor(R()*cMax),r=1+Math.floor(R()*rMax),k=R();
    if(k<0.38){const len=2+Math.floor(R()*4),h=R()<0.5;for(let j=0;j<len;j++)set(h?c+j:c,h?r:r+j,'#');}
    else if(k<0.5){const len=2+Math.floor(R()*3);for(let j=0;j<len;j++){set(c+j,r,'#');set(c,r+j,'#');}}
    else if(k<0.8){const w=2+Math.floor(R()*3),h=2+Math.floor(R()*2);for(let y=0;y<h;y++)for(let x=0;x<w;x++)set(c+x,r+y,'*',true);}
    else if(k<0.9){const w=2+Math.floor(R()*2);for(let y=0;y<2;y++)for(let x=0;x<w;x++)set(c+x,r+y,'~',true);}
    else{for(let j=0;j<3;j++)set(c+j,r,R()<0.5?'X':'#');}
  }
  let spawns,mine=null;
  if(sd){
    spawns=mode==='duo'?[[3,3],[5,4],[W-4,H-4],[W-6,H-5],[W-4,3],[W-5,5],[3,H-4],[4,H-6]]:[[3,3],[cx,3],[W-4,3],[3,cy],[W-4,cy],[3,H-4],[cx,H-4],[W-4,H-4]];
    // 상자: 대칭으로 몇 개
    for(let i=0;i<3;i++){const c=2+Math.floor(R()*(cx-3)),r=2+Math.floor(R()*(cy-3));set(c,r,'B');}
    set(cx-1,cy-1,'B');
  }else{
    spawns=[[cx-3,H-3],[cx,H-3],[cx+3,H-3],[W-1-(cx-3),2],[W-1-cx,2],[W-1-(cx+3),2]];
    mine=[cx,cy];
  }
  const clear=(c0,r0,rad)=>{for(let r=r0-rad;r<=r0+rad;r++)for(let c=c0-rad;c<=c0+rad;c++)if(inner(c,r)&&(m[r][c]==='#'||m[r][c]==='X'||m[r][c]==='~'||m[r][c]==='B'))m[r][c]='.';};
  for(const [c,r] of spawns)clear(c,r,sd?2:1);
  if(!sd){for(let c=cx-5;c<=cx+5;c++)for(let r=H-4;r<H-1;r++)if(m[r][c]!=='X')m[r][c]='.';for(let c=cx-5;c<=cx+5;c++)for(let r=1;r<4;r++)if(m[r][c]!=='X')m[r][c]='.';}
  if(mine)clear(mine[0],mine[1],mode==='zone'?3:2);
  if(sd)clear(cx,cy,1);
  // 연결 확인: 상자는 부술 수 있으니 지나갈 수 있다고 봐요
  const seen=new Uint8Array(W*H),q=[spawns[0][1]*W+spawns[0][0]];seen[q[0]]=1;
  const pas2=ch=>passable(ch)||ch==='B';
  for(let h=0;h<q.length;h++){const i=q[h],c=i%W,r=(i-c)/W;for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nr=r+dr,ni=nr*W+nc;if(!seen[ni]&&pas2(m[nr][nc])){seen[ni]=1;q.push(ni);}}}
  for(const [c,r] of spawns)if(!seen[r*W+c])return null;
  for(let r=0;r<H;r++)for(let c=0;c<W;c++)if(pas2(m[r][c])&&!seen[r*W+c])m[r][c]='#';
  let open=0;for(let r=0;r<H;r++)for(let c=0;c<W;c++)if(passable(m[r][c]))open++;
  if(open<W*H*0.55)return null;
  return {m,W,H,spawns:spawns.map(([c,r])=>({x:c*TILE+TILE/2,y:r*TILE+TILE/2})),mine:mine?{x:mine[0]*TILE+TILE/2,y:mine[1]*TILE+TILE/2}:null};
}

// ═════════ 게임 상태 ═════════
let G=null,raf=0,last=0;
const addFx=f=>{G.fx.push(f);if(G.net&&G.net.role==='host')G.fxNew.push(f);};
const netTile=(c,r)=>{if(G.net&&G.net.role==='host')G.tileNew.push([c,r,G.map[r][c],G.boxHp[r*G.W+c]??null]);};
const tileAt=(x,y)=>{const c=Math.floor(x/TILE),r=Math.floor(y/TILE);if(!G||c<0||r<0||c>=G.W||r>=G.H)return 'X';return G.map[r][c];};
const inBush=(x,y)=>tileAt(x,y)==='*';
function breakTile(c,r){
  if(c<=0||r<=0||c>=G.W-1||r>=G.H-1)return;const ch=G.map[r][c];
  if(ch==='#'||ch==='*'){G.map[r][c]='.';netTile(c,r);for(let i=0;i<6;i++)addFx({k:'debris',x:c*TILE+rnd(8,40),y:r*TILE+rnd(8,40),vx:rnd(-160,160),vy:rnd(-220,-40),t:0,col:ch==='#'?THEME[G.theme].wall:THEME[G.theme].bush});}
}
function hitBox(c,r,dmg,src){
  const k=r*G.W+c;if(G.map[r][c]!=='B')return;G.boxHp[k]=(G.boxHp[k]??3600)-dmg;G.boxHit[k]=G.t;netTile(c,r);
  if(G.boxHp[k]<=0){G.map[r][c]='.';netTile(c,r);G.items.push({k:'cube',x:c*TILE+TILE/2,y:r*TILE+TILE/2,t:0});addFx({k:'boom',x:c*TILE+TILE/2,y:r*TILE+TILE/2,t:0,col:'#a0f07a',rad:40});
    for(let i=0;i<8;i++)addFx({k:'debris',x:c*TILE+24,y:r*TILE+24,vx:rnd(-200,200),vy:rnd(-260,-60),t:0,col:'#b07a3a'});}
}
// 반경 안의 벽·상자 처리
function aoeTiles(x,y,rad,dmg,src,breaks){
  const c0=Math.floor((x-rad)/TILE),c1=Math.floor((x+rad)/TILE),r0=Math.floor((y-rad)/TILE),r1=Math.floor((y+rad)/TILE);
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(r<0||c<0||r>=G.H||c>=G.W)continue;const tx=c*TILE+TILE/2,ty=r*TILE+TILE/2;if(Math.hypot(tx-x,ty-y)>rad+TILE*0.4)continue;
    const ch=G.map[r][c];if(ch==='B')hitBox(c,r,dmg,src);else if(breaks&&ch==='#')breakTile(c,r);}
}

function newGame(net){
  const mode=net?net.mode:P.mode,M=MODES[mode],map=net&&net.init?net.init:genMap(mode);
  G={mode,M,theme:M.theme,map:map.m,W:map.W,H:map.H,WW:map.W*TILE,WH:map.H*TILE,spawns:map.spawns,mine:map.mine,
    t:0,time:M.time,units:[],shots:[],fx:[],items:[],zones:[],boxHp:{},boxHit:{},feed:[],score:[0,0],
    gemTimer:3,cd:{team:-1,t:0},gas:{size:0,next:0},round:{n:1,wins:[0,0],t:0,between:0},
    zoneOwn:-1,over:null,shake:0,intro:2.4,paused:false,cam:{x:0,y:0},showScore:false,place:[],
    net:net||null,fxNew:[],tileNew:[],inputs:{},cmds:[],snapT:0,inT:0,done:false};
  if(net&&net.init){ // 손님: 방장이 보낸 경기장 그대로
    net.init.units.forEach(d=>{const u=makeUnit(d.id,d.team,d.slot,d.pow);u.uid=d.uid;u.name=d.name;u.bot=true;G.units.push(u);});
    G.me=G.units.find(u=>u.uid===net.you)||G.units[0];G.me.bot=false;
    G.cam.x=G.me.x;G.cam.y=G.me.y;clampCam();hideAll();sfx('super');return;
  }
  if(net){ // 방장: 자리 정보로 캐릭터를 만들고 손님에게 경기장을 보내요
    const people=net.slots.filter(s=>s&&s.uid),avgPow=Math.round(people.reduce((a,s)=>a+(s.pow||1),0)/Math.max(1,people.length));
    const used=new Set(people.map(s=>s.br));
    net.slots.forEach((s,i)=>{if(!s||s.none)return;
      const team=M.team?(i<3?0:1):M.duo?i>>1:i;
      let id=s.br&&BRM[s.br]?s.br:null;
      if(!id){const pool=BR.map(b=>b.id).filter(x=>!used.has(x));id=pool[Math.floor(Math.random()*pool.length)]||'junchi';used.add(id);}
      const u=makeUnit(id,team,i,s.uid?clamp(s.pow||1,1,POW_MAX):clamp(avgPow+Math.floor(rnd(-1,2)),1,POW_MAX));
      u.uid=s.uid||null;u.name=s.uid?(s.nick||'플레이어'):botName(i);u.bot=!s.uid;if(s.uid&&s.uid!==net.you){u.remote=s.uid;u.bot=false;}
      G.units.push(u);});
    G.me=G.units.find(u=>u.uid===net.you)||G.units[0]; // 서버 계산이면 '나'가 없어서 아무나 기준으로 둬요
    const avgTro=people.reduce((a,s)=>a+(s.tro||0),0)/Math.max(1,people.length);
    for(const u of G.units)if(u.bot)botLevel(u,avgTro);
    window.GWNET.send({t:'init',init:{m:G.map,W:G.W,H:G.H,spawns:G.spawns,mine:G.mine,units:G.units.map(u=>({id:u.id,team:u.team,slot:u.slot,pow:u.pow,uid:u.uid,name:u.name}))}});
    G.cam.x=G.me.x;G.cam.y=G.me.y;clampCam();hideAll();sfx('super');return;
  }
  const myPow=powOf(P.pick),myTro=tro(P.pick);
  const others=BR.map(b=>b.id).filter(id=>id!==P.pick).sort(()=>Math.random()-0.5);
  // 고른 캐릭터의 트로피에 맞춰 적 수준을 정해요 (낮으면 쉽게)
  const botPow=()=>clamp(myTro<100?Math.min(myPow,1+Math.floor(myTro/40)):myTro<300?myPow+Math.floor(rnd(-1,1)):myPow+Math.floor(rnd(-1,2)),1,POW_MAX);
  if(M.team){
    const ids=[P.pick,others[0],others[1],others[2],others[3],others[4]];
    ids.forEach((id,i)=>{const u=makeUnit(id,i<3?0:1,i,i===0?myPow:botPow());u.bot=i!==0;u.name=i===0?'나':botName(i);G.units.push(u);});
  }else{
    const ids=[P.pick,...others.slice(0,7)],order=M.duo?[0,1,2,3,4,5,6,7]:[6,0,1,2,3,4,5,7];
    ids.forEach((id,i)=>{const u=makeUnit(id,M.duo?i>>1:i,order[i],i===0?myPow:botPow());u.bot=i!==0;u.name=i===0?'나':botName(i);G.units.push(u);});
  }
  G.me=G.units[0];
  // 봇 실력: 트로피가 높을수록 정확해져요
  for(const u of G.units)if(u.bot)botLevel(u,myTro);
  G.cam.x=G.me.x;G.cam.y=G.me.y;clampCam();
  hideAll();sfx('super');
}
const BOT_NAMES=['건우봇','준치킹','통통이','먹물왕','과자짱','번개원','칼고등어','상어형','개굴이','햄햄','깃발맨','별빛','대통령님','삼다수','민트초코'];
function botName(i){return BOT_NAMES[(i*5+Math.floor(Math.random()*BOT_NAMES.length))%BOT_NAMES.length];}
// 트로피 → 봇 실력 (조준 정확도·공격 빈도·피해량)
function botLevel(u,tro){u.ai.skill=clamp(0.1+tro/650+rnd(-0.06,0.06),0.08,0.95);u.ai.dmgMul=clamp(0.65+tro/800,0.65,1);}
function makeUnit(id,team,slot,pow){
  const c=BRM[id],sp=G.spawns[slot%G.spawns.length];
  const star=pow>=STAR_POW?c.star:null;
  const max=Math.round(c.hp*powMult(pow)*(star&&star.k==='hp'?1+star.v:1));
  const cc=star&&star.k==='reach'?Object.assign({},c,{atk:Object.assign({},c.atk,{range:Math.round(c.atk.range*(1+star.v))})}):star&&star.k==='blast'?Object.assign({},c,{atk:Object.assign({},c.atk,{rad:Math.round(c.atk.rad*(1+star.v))})}):c;
  return {id,c:cc,team,slot,pow,star,gadOn:pow>=GAD_POW,hypOn:pow>=HYP_POW,x:sp.x,y:sp.y,r:22,hp:max,max,base:max,ammo:3,reload:0,fireCd:0,sup:0,hyp:0,hyperT:0,
    aim:G.spawns.length>6?0:(team===0?-Math.PI/2:Math.PI/2),gems:0,cubes:0,bounty:2,dead:0,out:false,lastHit:-9,lastShot:-9,
    slow:0,stun:0,shieldT:0,shieldV:0,speedT:0,speedV:0,invisT:0,spawnT:0,spinT:0,spinTick:0,rageT:0,inflT:0,vampT:0,glideT:0,surfT:0,dodgeT:0,beamT:0,reflectT:0,barrageT:0,swallowT:0,gatT:0,gatTick:0,rollN:0,corrN:0,flurryT:0,flTick:0,jabN:0,powerN:0,barTick:0,regrowT:0,parryT:0,warT:0,bubbleHp:0,bubbleT:0,moveT:0,markT:0,rootT:0,anchorT:0,nacreCd:0,lsUsed:false,burn:null,dash:null,jump:null,burst:null,
    gadLeft:3,gadCd:0,anim:Math.random()*3,atkT:0,moving:false,face:1,vx:0,vy:0,hitFlash:0,kills:0,deaths:0,dealt:0,
    ai:{t:0,path:[],goal:null,strafe:Math.random()<0.5?1:-1,err:0,skill:0.5,mode:'roam'}};
}
const alive=u=>u.dead<=0&&!u.out;
const foe=(a,b)=>a.team!==b.team;
function los(a,b){const d=dist(a,b),n=Math.ceil(d/16);for(let i=1;i<n;i++){const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n;if(solidShot(tileAt(x,y)))return false;}return true;}
// 수풀 속 적은 가까이 가거나(170) 방금 공격·피격했으면 보여요. 투명은 아주 가까울 때만.
function visibleTo(u,v){
  if(!foe(u,v))return true;
  if(u.invisT>0)return dist(u,v)<90;
  return !inBush(u.x,u.y)||G.t-u.lastShot<0.9||G.t-u.lastHit<0.6||dist(u,v)<170;
}
const visibleToTeam=(u,team)=>u.team===team||G.units.some(v=>v.team===team&&alive(v)&&visibleTo(u,v));

// 이동 (벽 충돌: 축별로)
function canStand(x,y,r){r=r-4;return passable(tileAt(x-r,y-r))&&passable(tileAt(x+r,y-r))&&passable(tileAt(x-r,y+r))&&passable(tileAt(x+r,y+r));}
function moveUnit(u,dx,dy){
  if(dx&&canStand(u.x+dx,u.y,u.r))u.x+=dx;else if(dx){const s=Math.sign(dx);for(const ny of [u.y-6,u.y+6])if(canStand(u.x+s,ny,u.r)&&canStand(u.x,ny,u.r)){u.y+=(ny-u.y)*0.35;break;}}
  if(dy&&canStand(u.x,u.y+dy,u.r))u.y+=dy;else if(dy){const s=Math.sign(dy);for(const nx of [u.x-6,u.x+6])if(canStand(nx,u.y+s,u.r)&&canStand(nx,u.y,u.r)){u.x+=(nx-u.x)*0.35;break;}}
}
function nearestStand(x,y,r){
  if(canStand(x,y,r))return {x,y};
  for(let rad=8;rad<300;rad+=8)for(let a=0;a<16;a++){const nx=x+Math.cos(a/16*Math.PI*2)*rad,ny=y+Math.sin(a/16*Math.PI*2)*rad;if(canStand(nx,ny,r))return {x:nx,y:ny};}
  return {x,y};
}

// ═════════ 전투 ═════════
function atkMult(u){let m=powMult(u.pow)*(1+0.1*u.cubes);if(u.hyperT>0)m*=1.2;if(u.rageT>0)m*=1.4;if(u.star&&u.star.k==='rage'&&u.hp<u.max*0.4)m*=1+u.star.v;return m;}
function defMult(o){let m=1;if(o.shieldT>0)m*=1-o.shieldV;if(o.hyperT>0)m*=0.8;if(o.star&&o.star.k==='armor')m*=1-o.star.v;return m;}
function canAct(u){return alive(u)&&!u.dash&&!u.jump&&!(u.glideT>0)&&!(u.surfT>0)&&u.stun<=0&&G&&G.intro<=0&&G.round.between<=0;}
// frac: 던지기·점프·순간이동 거리 비율(0~1)
function fire(u,ang,isSup,frac){
  if(G.net&&G.net.role==='guest'){ // 손님은 방장에게 명령만 보내요
    if(u!==G.me||!canAct(u))return false;
    if(isSup){if(u.sup<1)return false;}else{const bm=u.c.atk.type==='beam';if(u.ammo<(bm?u.c.atk.cost:1)||G.t-(G.lastAtkCmd||-9)<(bm?0.09:0.28))return false;G.lastAtkCmd=G.t;if(!bm||Math.random()<0.35)sfx('shoot');}
    G.cmds.push({c:isSup?'sup':'atk',ang:+ang.toFixed(3),frac:frac==null?1:+(+frac).toFixed(3)});u.aim=ang;return true;}
  if(!canAct(u))return false;
  const a=isSup?u.c.sup:u.c.atk;
  if(isSup){if(u.sup<1)return false;u.sup=0;sfx('super');if(u===G.me)toast(a.name+'!');}
  else if(a.type==='beam'){if(u.ammo<a.cost||u.fireCd>0)return false;u.ammo=Math.max(0,u.ammo-a.cost);u.fireCd=a.tick;if((u===G.me||dist(u,G.me)<500)&&Math.random()<0.35)sfx('shoot');}
  else{if(u.ammo<1||u.fireCd>0)return false;u.ammo-=1;u.fireCd=a.type==='burst'?0.32:0.3;if(u===G.me||dist(u,G.me)<500)sfx('shoot');}
  u.prevShot=u.lastShot;u.aim=ang;u.lastShot=G.t;u.atkT=a.type==='beam'?0.15:0.38;u.invisT=0;
  frac=clamp(frac==null?1:frac,0.12,1);
  const ca=Math.cos(ang),sa=Math.sin(ang),ox=u.x+ca*u.r,oy=u.y-14+sa*u.r;
  const mk=(an,o)=>G.shots.push(Object.assign({x:ox,y:oy,vx:Math.cos(an)*o.spd,vy:Math.sin(an)*o.spd,left:o.range,range:o.range,owner:u,team:u.team,hit:new Set(),sup:isSup,t:0},o));
  if(a.type==='shot')mk(ang,{spd:a.spd,range:a.range,dmg:a.dmg,r:a.r,col:a.col,pierce:!!a.pierce||!!a.ret,look:a.look,ret:!!a.ret,bounce:a.bounce||0,homing:a.homing||0,kbs:a.kbs||0,split:a.split||0,pull:a.pull||0});
  else if(a.type==='spread'||a.type==='fan'){for(let i=0;i<a.n;i++){const an=ang+(i-(a.n-1)/2)*(a.arc/(a.n-1));mk(an,{spd:a.spd,range:a.range,dmg:a.dmg,r:a.r,col:a.col,pierce:!!a.pierce,falloff:a.falloff,look:a.look});}}
  else if(a.type==='flame'){for(let i=0;i<a.n;i++){const an=ang+(i-(a.n-1)/2)*(a.arc/(a.n-1))+rnd(-0.06,0.06);mk(an,{spd:a.spd*rnd(0.85,1.15),range:a.range,dmg:a.dmg,r:a.r,col:a.col,pierce:true,look:'flame'});}}
  else if(a.type==='burst'){u.burst={n:a.n+(u.rollN||0),t:0,ang,steady:!u.moving};u.rollN=0;}
  else if(a.type==='ram'){u.dash={t:0,time:a.time,vx:ca*a.dist/a.time,vy:sa*a.dist/a.time,hit:new Set(),a:{dmg:a.dmg,kb:a.kb,look:'train',atk:true}};sfx('dash');}
  else if(a.type==='melee'){melee(u,ang,a);}
  else if(a.type==='thrust'){u.lunge={t:0.12,vx:ca*420,vy:sa*420};addFx({k:'wave',x:u.x,y:u.y,ang,t:0,range:a.range,w:a.w,col:a.col});
    for(const o of G.units){if(!foe(u,o)||!alive(o))continue;const dx=o.x-u.x,dy=o.y-u.y,al=dx*ca+dy*sa,sd=Math.abs(-dx*sa+dy*ca);if(al>-10&&al<=a.range+o.r&&sd<a.w+o.r)damage(u,o,a.dmg,false);}
    aoeTiles(u.x+ca*a.range*0.8,u.y+sa*a.range*0.8,30,a.dmg,u,false);}
  else if(a.type==='snip'){melee(u,ang,a);u.snip={t:a.gap,ang};}
  else if(a.type==='jab'){u.jabN=(u.jabN||0)+1;const big=u.jabN%3===0;melee(u,ang,big?Object.assign({},a,{dmg:a.dmg*1.6,range:a.range+15,col:'#ff6a3a'}):a);
    if(big){for(const o of G.units)if(foe(u,o)&&alive(o)&&dist(o,u)<=a.range+15+o.r&&Math.abs(angDiff(Math.atan2(o.y-u.y,o.x-u.x),ang))<=a.arc/2+0.25)knock(o,u,150);G.shake=0.15;}}
  else if(a.type==='chomp'){const before=u.dealt;melee(u,ang,a);const got=u.dealt-before;if(got>0){u.hp=Math.min(u.max,u.hp+got*a.heal);addFx({k:'heal',x:u.x,y:u.y,t:0});}}
  else if(a.type==='lob'){const d=a.range*frac,tx=u.x+ca*d,ty=u.y+sa*d;G.shots.push({kind:'lob',x0:u.x,y0:u.y-20,tx,ty,t:0,dur:a.big?0.75:0.6,dmg:a.dmg,rad:a.rad,slow:a.slow||0,breaks:!!a.breaks,col:a.col,look:a.look,big:!!a.big,owner:u,team:u.team,sup:isSup,lkb:a.kb||0,scatter:a.scatter||0,puddle:a.puddle||0,pdps:a.pdps||0,corr:!isSup&&u.corrN>0?(u.corrN--,u.c.gad.t||3):0});}
  else if(a.type==='dash'){u.dash={t:0,time:a.time,vx:ca*a.dist/a.time,vy:sa*a.dist/a.time,hit:new Set(),a};}
  else if(a.type==='jump'){const d=a.range*frac,p=nearestStand(clamp(u.x+ca*d,TILE*1.5,G.WW-TILE*1.5),clamp(u.y+sa*d,TILE*1.5,G.WH-TILE*1.5),u.r);u.jump={x0:u.x,y0:u.y,tx:p.x,ty:p.y,t:0,dur:0.6,a};}
  else if(a.type==='blink'){let d=a.range*frac,p=null;for(;d>20;d-=12){const nx=u.x+ca*d,ny=u.y+sa*d;if(canStand(nx,ny,u.r)){p={x:nx,y:ny};break;}}
    addFx({k:'ring',x:u.x,y:u.y,t:0,rad:60,col:a.col});if(p){u.x=p.x;u.y=p.y;}aoe(u,u.x,u.y,a.rad,a.dmg,true,{kb:80});addFx({k:'zap',x:u.x,y:u.y,t:0,rad:a.rad,col:a.col});G.shake=0.25;}
  else if(a.type==='ring'){aoe(u,u.x,u.y,a.rad,a.dmg,true,{kb:a.kb,breaks:a.breaks,slow:a.slow});addFx({k:'fire',x:u.x,y:u.y,t:0,rad:a.rad,col:a.col});G.shake=0.35;}
  else if(a.type==='heal'){const st=u.star&&u.star.k==='zonelong'?1+u.star.v:1;G.zones.push({x:u.x,y:u.y,team:u.team,rad:a.rad,hps:a.hps,t:a.t*st,max:a.t*st});}
  else if(a.type==='wave'){wave(u,ang,a);}
  else if(a.type==='spin'){u.spinT=a.t;u.spinTick=0;}
  else if(a.type==='barrage'){u.barrageT=a.t;u.barTick=0;}
  else if(a.type==='swallow'){u.swallowT=a.t;addFx({k:'ring',x:u.x,y:u.y,t:0,rad:a.rad,col:'#ffe27a'});addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'🏮 이리 와…',col:'#ffe27a'});}
  else if(a.type==='boulder'){mk(ang,{spd:a.spd,range:a.range,dmg:a.dmg,r:a.r,col:a.col,pierce:true,look:'rock',genki:true,rad:a.rad});G.shake=0.25;}
  else if(a.type==='airstrike'){for(let i=0;i<a.n;i++){const d=a.start+i*a.gap,tx=u.x+ca*d,ty=u.y+sa*d;G.shots.push({kind:'lob',x0:u.x,y0:u.y-140,tx,ty,t:-i*0.12,dur:0.5,dmg:a.dmg,rad:a.rad,slow:0,breaks:true,col:'#ff8a3a',look:'bomb',big:false,owner:u,team:u.team,sup:true});}addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'✈ 폭격 개시!',col:'#ffa63a'});}
  else if(a.type==='gatling'){u.gatT=a.t;u.gatTick=0;addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'🔫 김 개틀링!',col:'#ffd84a'});}
  else if(a.type==='express'){u.dash={t:0,time:a.t,vx:ca*a.spd,vy:sa*a.spd,hit:new Set(),a:{dmg:a.dmg,kb:170,breaks:true,look:'train'},steer:true};G.shake=0.3;addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'🚂 칙칙폭폭!',col:'#ffd23a'});}
  else if(a.type==='flurry'){u.flurryT=a.t;u.flTick=0;u.flAng=ang;addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'🥊 백열 연타!',col:'#ff6a3a'});}
  else if(a.type==='popstorm'){const d=a.range*frac;G.zones.push({kind:'pop',x:u.x+ca*d,y:u.y+sa*d,team:u.team,rad:a.rad,t:a.t,max:a.t,owner:u,tick:0});}
  else if(a.type==='megabite'){u.biteT=a.delay;u.biteAng=ang;addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'아~앙!',col:'#ffffff'});}
  else if(a.type==='lance'){u.dash={t:0,time:a.time,vx:ca*a.dist/a.time,vy:sa*a.dist/a.time,hit:new Set(),a:{dmg:a.dmg,kb:30,look:'slash'},back:{x:u.x,y:u.y}};G.shake=0.2;}
  else if(a.type==='warcry'){for(const o of G.units)if(!foe(o,u)&&alive(o)&&dist(o,u)<=a.rad){o.warT=a.t;addFx({k:'txt',x:o.x,y:o.y-96,t:0,s:'⚔ 공격력 UP',col:'#ffb02a'});}addFx({k:'ring',x:u.x,y:u.y,t:0,rad:a.rad,col:'#ff6a3a'});G.shake=0.25;}
  else if(a.type==='beam'){u.beamT=0.16;doBeam(u,ang,a);}
  else if(a.type==='genki'){mk(ang,{spd:a.spd,range:a.range,dmg:a.dmg,r:a.r,col:a.col,pierce:true,look:'genki',genki:true,rad:a.rad});G.shake=0.3;}
  else if(a.type==='tsunami'){mk(ang,{spd:a.spd,range:a.range,dmg:a.dmg,r:a.r,col:a.col,pierce:true,look:'tsunami',push:a.push,ghost:true});G.shake=0.3;}
  else if(a.type==='reflect'){u.reflectT=a.t;addFx({k:'ring',x:u.x,y:u.y-14,t:0,rad:60,col:'#ff8ad0'});}
  else if(a.type==='jfield'){const d=a.range*frac;G.zones.push({kind:'jfield',x:u.x+ca*d,y:u.y+sa*d,team:u.team,rad:a.rad,t:a.t,max:a.t,owner:u,tick:0.3});}
  else if(a.type==='surf'){u.surfT=a.time;u.surfHit=new Set();u.kb=null;addFx({k:'ring',x:u.x,y:u.y,t:0,rad:70,col:a.col});}
  else if(a.type==='glide'){u.glideT=a.time;u.kb=null;addFx({k:'ring',x:u.x,y:u.y,t:0,rad:70,col:a.col});}
  else if(a.type==='turret'){const d=Math.min(120,a.range*frac),p=nearestStand(u.x+ca*d,u.y+sa*d,18);G.zones.push({kind:'turret',x:p.x,y:p.y,team:u.team,rad:a.rad,t:a.t,max:a.t,owner:u,tick:0.3,ang});}
  else if(a.type==='clamp'){const d=a.range*frac;G.zones.push({kind:'clamp',x:u.x+ca*d,y:u.y+sa*d,team:u.team,rad:a.rad,t:a.delay+0.5,max:a.delay+0.5,owner:u,tick:a.delay,done:false});}
  else if(a.type==='guard'){for(const o of G.units)if(!foe(o,u)&&alive(o)&&dist(o,u)<=a.rad){o.shieldT=Math.max(o.shieldT,a.t);o.shieldV=Math.max(o.shieldT>a.t?o.shieldV:0,a.v);addFx({k:'ring',x:o.x,y:o.y-14,t:0,rad:44,col:'#8fe0b0'});}addFx({k:'ring',x:u.x,y:u.y,t:0,rad:a.rad,col:'#4a9a6a'});G.shake=0.2;}
  else if(a.type==='buff'){u.rageT=a.t;addFx({k:'ring',x:u.x,y:u.y,t:0,rad:a.rad,col:'#ffb02a'});addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'폭식 모드!',col:'#ffb02a'});}
  else if(a.type==='inflate'){u.inflT=a.t;}
  else if(a.type==='hook'){mk(ang,{spd:a.spd,range:a.range,dmg:a.dmg,r:a.r,col:a.col,hook:true,look:'tongue'});}
  else if(a.type==='rain'){const d=a.range*frac,cx=u.x+ca*d,cy=u.y+sa*d;for(let i=0;i<a.n;i++){const an=Math.random()*Math.PI*2,rr=i?Math.random()*a.area:0;
      G.shots.push({kind:'lob',x0:cx+rnd(-60,60),y0:cy-420,tx:cx+Math.cos(an)*rr,ty:cy+Math.sin(an)*rr,t:-i*0.22,dur:0.5,dmg:a.dmg,rad:a.rad,slow:0,breaks:!!a.breaks,col:a.col,look:'star',big:false,owner:u,team:u.team,sup:true,meteor:true});}}
  else if(a.type==='vortex'){const d=a.range*frac;G.zones.push({kind:'vortex',x:u.x+ca*d,y:u.y+sa*d,team:u.team,rad:a.rad,t:a.t,max:a.t,dps:a.dps,owner:u,tick:0});}
  else if(a.type==='wall'){let n=0;for(let i=-1;i<=1;i++){const px=u.x+ca*a.range-sa*i*TILE,py=u.y+sa*a.range+ca*i*TILE,c=Math.floor(px/TILE),r=Math.floor(py/TILE);
      if(c<=0||r<=0||c>=G.W-1||r>=G.H-1||G.map[r][c]!=='.')continue;if(G.units.some(o=>alive(o)&&Math.floor(o.x/TILE)===c&&Math.floor(o.y/TILE)===r))continue;
      G.map[r][c]='#';netTile(c,r);(G.tempWalls=G.tempWalls||[]).push({c,r,t:a.t});n++;addFx({k:'debris',x:c*TILE+24,y:r*TILE+24,vx:0,vy:-120,t:0,col:'#e0603a'});}
    G.shake=0.2;}
  else if(a.type==='chain'){const hit=new Set();let from=u,dmg=a.dmg;const pts=[[u.x,u.y-14]];
    let t=G.units.filter(o=>foe(o,u)&&alive(o)&&dist(o,u)<=a.range&&Math.abs(angDiff(Math.atan2(o.y-u.y,o.x-u.x),ang))<0.6).sort((p,q)=>dist(p,u)-dist(q,u))[0];
    if(!t)pts.push([u.x+ca*a.range,u.y-14+sa*a.range]);
    for(let k=0;k<a.n&&t;k++){hit.add(t);pts.push([t.x,t.y-14]);damage(u,t,dmg,true);t.stun=Math.max(t.stun,0.3);dmg*=0.85;from=t;
      t=G.units.filter(o=>foe(o,u)&&alive(o)&&!hit.has(o)&&dist(o,from)<=a.jump).sort((p,q)=>dist(p,from)-dist(q,from))[0];}
    addFx({k:'bolt',x:u.x,y:u.y,t:0,pts,col:a.col});G.shake=0.25;}
  return true;
}
function beamEnd(u,ang,a){const ca=Math.cos(ang),sa=Math.sin(ang);let L=0;for(;L<a.range;L+=8){const x=u.x+ca*(L+8),y=u.y-14+sa*(L+8),c=Math.floor(x/TILE),r=Math.floor((y+14)/TILE),ch=G.map[r]&&G.map[r][c];if(!ch||solidShot(ch))break;}return L;}
function doBeam(u,ang,a){const ca=Math.cos(ang),sa=Math.sin(ang),L=beamEnd(u,ang,a),ox=u.x,oy=u.y-14;
  for(const o of G.units){if(!foe(o,u)||!alive(o)||o.jump||o.glideT>0||o.dodgeT>0)continue;const dx=o.x-ox,dy=o.y-14-oy,al=dx*ca+dy*sa,side=Math.abs(-dx*sa+dy*ca);if(al>-o.r&&al<=L+o.r&&side<a.w+o.r){damage(u,o,a.dmg,false);if(Math.random()<0.5)addFx({k:'spark',x:o.x,y:o.y-14,t:0,col:a.col});}}
  const ex=ox+ca*(L+10),ey=oy+sa*(L+10),c=Math.floor(ex/TILE),r=Math.floor((ey+14)/TILE);if(G.map[r]&&G.map[r][c]==='B')hitBox(c,r,a.dmg,u);}
function melee(u,ang,a,isSup){
  addFx({k:'slash',x:u.x,y:u.y-14,ang,t:0,range:a.range,arc:a.arc,col:a.col||'#fff'});
  for(const o of G.units){if(!foe(u,o)||!alive(o))continue;const d=dist(o,u);if(d>a.range+o.r)continue;if(Math.abs(angDiff(Math.atan2(o.y-u.y,o.x-u.x),ang))<=a.arc/2+0.25)damage(u,o,a.dmg,!!isSup);}
  aoeTiles(u.x+Math.cos(ang)*a.range*0.6,u.y+Math.sin(ang)*a.range*0.6,a.range*0.45,a.dmg,u,false);
}
function wave(u,ang,a){
  const ca=Math.cos(ang),sa=Math.sin(ang);addFx({k:'wave',x:u.x,y:u.y,ang,t:0,range:a.range,w:a.w,col:a.col});G.shake=0.4;
  for(const o of G.units){if(!foe(u,o)||!alive(o))continue;const dx=o.x-u.x,dy=o.y-u.y,al=dx*ca+dy*sa,side=Math.abs(-dx*sa+dy*ca);if(al>-10&&al<=a.range&&side<a.w+o.r){damage(u,o,a.dmg,true);knock(o,u,a.kb);}}
  const done=new Set();for(let d=20;d<=a.range;d+=20)for(const off of [-a.w*0.6,0,a.w*0.6]){const x=u.x+ca*d-sa*off,y=u.y+sa*d+ca*off,c=Math.floor(x/TILE),r=Math.floor(y/TILE),k=r*G.W+c;if(done.has(k)||r<0||c<0||r>=G.H||c>=G.W)continue;done.add(k);
    if(G.map[r][c]==='B')hitBox(c,r,a.dmg,u);else if(a.breaks&&G.map[r][c]==='#')breakTile(c,r);}
}
function aoe(src,x,y,rad,dmg,isSup,o2){
  o2=o2||{};
  for(const o of G.units)if(foe(src,o)&&alive(o)&&Math.hypot(o.x-x,o.y-y)<=rad+o.r){damage(src,o,dmg,isSup);if(o2.kb)knock(o,{x,y},o2.kb);if(o2.slow)o.slow=Math.max(o.slow,o2.slow);}
  aoeTiles(x,y,rad,dmg,src,o2.breaks);
}
function genkiBoom(s){aoe(s.owner,s.x,s.y+14,s.rad,s.dmg*0.5,true,{kb:160,breaks:true});addFx({k:'boom',x:s.x,y:s.y,t:0,col:s.look==='rock'?'#c8b8a0':'#7fd0ff',rad:s.rad});addFx({k:'ring',x:s.x,y:s.y+14,t:0,rad:s.rad*1.2,col:'#e8fbff'});G.shake=0.6;sfx('die');}
function pullTo(o,to,gap){if(o.anchorT>0)return;const dx=to.x-o.x,dy=to.y-o.y,l=Math.hypot(dx,dy);if(l<=gap+4)return;const k=(l-gap)/l;o.kb={vx:dx*k/0.28,vy:dy*k/0.28,t:0.28,nd:true};o.dash=null;addFx({k:'trail',x:o.x,y:o.y-14,t:0,col:'#ff7a9a'});}
function knock(o,from,pow){if(!pow||!alive(o)||o.anchorT>0)return;if(o.star&&o.star.k==='fur'&&pow>0)pow*=o.star.v;const an=Math.atan2(o.y-from.y,o.x-from.x);o.kb={vx:Math.cos(an)*pow*4,vy:Math.sin(an)*pow*4,t:0.25};}
const DMG_SCALE=0.85; // 모두의 공격력 15% 낮춤
function damage(src,o,base,isSup){
  if(!alive(o))return 0;
  // 부활 무적 · 부푸는 중엔 피해를 안 받아요
  if(o.glideT>0)return 0;
  if(o.spawnT>0||o.inflT>0){if(Math.random()<0.3)addFx({k:'num',x:o.x+rnd(-10,10),y:o.y-70,t:0,s:'무적',col:'#9ae8ff'});return 0;}
  let mult=1,crit=false;
  if(src.star&&src.star.k==='execute'&&o.hp<o.max*0.4)mult*=1+src.star.v;
  if(src.star&&src.star.k==='crit'&&Math.random()<src.star.v){mult*=2;crit=true;}
  if(src.star&&src.star.k==='ambush'&&inBush(src.x,src.y))mult*=1+src.star.v;
  if(o.star&&o.star.k==='bulwark'&&src!==o&&Math.abs(angDiff(Math.atan2(src.y-o.y,src.x-o.x),o.aim||0))<1.1)mult*=1-o.star.v;
  if(src.star&&src.star.k==='momentum'&&!isSup&&src.moveT>=2)mult*=1+src.star.v;
  if(o.markT>0)mult*=1.25;
  if(o.parryT>0&&src!==o){o.parryT=0;if(alive(src)&&src.anchorT<=0)src.stun=Math.max(src.stun,o.c.gad.stun||0.9);addFx({k:'txt',x:o.x,y:o.y-96,t:0,s:'받아치기!',col:'#e8f4ff'});addFx({k:'slash',x:o.x,y:o.y-14,ang:Math.atan2(src.y-o.y,src.x-o.x),t:0,range:60,arc:2,col:'#e8f4ff'});return 0;}
  if(src.warT>0)mult*=1.3;
  if(src.star&&src.star.k==='bite'&&dist(src,o)<150)mult*=1+src.star.v;
  if(o.star&&o.star.k==='boiler'&&o.moving)mult*=1-o.star.v;
  if(o.flurryT>0&&o.c.sup.guard)mult*=1-o.c.sup.guard;
  if(src.powerN>0&&!isSup){mult*=1+(src.c.gad.v||0.5);src.powerN--;}
  if(src.star&&src.star.k==='lancer'&&o.hp>o.max*0.7)mult*=1+src.star.v;
  if(src.star&&src.star.k==='combo'&&!isSup){if(src.comboT===o&&G.t-src.comboAt<2.5)src.comboN=Math.min(4,(src.comboN||0)+1);else src.comboN=0;src.comboT=o;src.comboAt=G.t;mult*=1+src.star.v*src.comboN;}
  if(G.units.some(a=>a!==o&&!foe(a,o)&&alive(a)&&a.star&&a.star.k==='aura'&&dist(a,o)<260))mult*=0.85;
  if(src.bot&&src.ai&&src.ai.dmgMul)mult*=src.ai.dmgMul;
  if(o.star&&o.star.k==='nacre'&&o.nacreCd<=0){o.nacreCd=o.star.v;addFx({k:'ring',x:o.x,y:o.y-14,t:0,rad:40,col:'#fff2f6'});addFx({k:'num',x:o.x,y:o.y-70,t:0,s:'막음!',col:'#ffd0e0'});return 0;}
  let d=Math.round(base*DMG_SCALE*mult*atkMult(src)*defMult(o));
  if(o.bubbleT>0&&o.bubbleHp>0){const ab=Math.min(o.bubbleHp,d);o.bubbleHp-=ab;d-=ab;if(o.bubbleHp<=0){o.bubbleT=0;addFx({k:'ring',x:o.x,y:o.y-20,t:0,rad:50,col:'#ffe0f4'});}if(d<=0){addFx({k:'num',x:o.x,y:o.y-70,t:0,s:'거품!',col:'#ffb0e0'});return 0;}}
  if(src.star&&src.star.k==='share'){for(const a of G.units)if(!foe(a,src)&&alive(a)&&dist(a,src)<300)a.hp=Math.min(a.max,a.hp+d*src.star.v/2);}
  o.hp-=d;o.lastHit=G.t;o.hitFlash=0.1;src.dealt+=d;
  // 필살기로 맞혀도 필살기 게이지가 차요 (기본 공격의 절반)
  src.sup=Math.min(1,src.sup+src.c.charge*(isSup?0.5:1)*(src.star&&src.star.k==='charge'?1+src.star.v:1));
  if(src.hypOn&&src.hyperT<=0)src.hyp=Math.min(1,src.hyp+d/(src.base*2.2));
  if(src.vampT>0)src.hp=Math.min(src.max,src.hp+d*0.5);
  if(o.star&&o.star.k==='grit')o.sup=Math.min(1,o.sup+o.star.v);
  if(o.star&&o.star.k==='thorns'&&src!==o&&alive(src)&&src.spawnT<=0){src.hp-=d*o.star.v;src.lastHit=G.t;if(src.hp<=0){kill(src,o);}}
  if(crit)addFx({k:'txt',x:o.x,y:o.y-96,t:0,s:'치명타!',col:'#ffe24a'});
  if(src.star){const s=src.star;if(s.k==='lifesteal')src.hp=Math.min(src.max,src.hp+d*s.v);if(s.k==='burn'&&!isSup)o.burn={t:2,dps:s.v/2,src};if(s.k==='poison'&&!isSup)o.slow=Math.max(o.slow,s.v);}
  addFx({k:'num',x:o.x+rnd(-10,10),y:o.y-70,t:0,s:d,col:src===G.me?'#fff':o===G.me?'#ff6a6a':'#ffe08a',big:isSup});
  if(o===G.me||src===G.me)sfx('hit');
  if(o.star&&o.star.k==='laststand'&&!o.lsUsed&&o.hp>0&&o.hp<o.max*0.3){o.lsUsed=true;o.hp=Math.min(o.max,o.hp+o.max*o.star.v);addFx({k:'heal',x:o.x,y:o.y,t:0});addFx({k:'txt',x:o.x,y:o.y-100,t:0,s:'천년의 생명력!',col:'#7be07b'});}
  if(o.hp<=0)kill(o,src);
  return d;
}
function kill(o,src){
  o.hp=0;o.dash=o.jump=o.burst=null;o.deaths++;sfx('die');o.killer=src&&src!==o?src:null;
  if(src&&src!==o)src.kills++;
  if(src&&src!==o&&src.star&&src.star.k==='scavenge'&&alive(src)){src.hp=Math.min(src.max,src.hp+src.star.v);addFx({k:'heal',x:src.x,y:src.y,t:0});}
  if(src&&src!==o&&((src.dash&&src.dash.steer)||src.id==='gtong')){src.sup=1;addFx({k:'txt',x:src.x,y:src.y-110,t:0,s:(src.id==='gtong'?'🗑':'🚂')+' 필살기 충전!',col:'#ffd23a'});}
  // 들고 있던 에너지원·큐브를 흩뿌려요
  const drop=(k,n)=>{for(let i=0;i<n;i++){const an=Math.random()*Math.PI*2;G.items.push({k,x:o.x,y:o.y,vx:Math.cos(an)*rnd(80,200),vy:Math.sin(an)*rnd(80,200),t:0});}};
  if(G.mode==='gem')drop('gem',o.gems);o.gems=0;
  if(SDL(G.mode))drop('cube',Math.max(1,o.cubes));
  if(G.mode==='wipe'&&src&&src.team!==o.team){G.score[src.team]++;}
  if(G.mode==='bounty'&&src&&src.team!==o.team){G.score[src.team]+=o.bounty;src.bounty=Math.min(7,src.bounty+1);addFx({k:'txt',x:o.x,y:o.y-80,t:0,s:'+'+o.bounty+'⭐',col:'#ffd84a'});}
  if(G.mode==='bounty')o.bounty=2;
  addFx({k:'boom',x:o.x,y:o.y-10,t:0,col:o===G.me||!foe(o,G.me)?'#3d8bff':'#ff4a4a',rad:50});G.shake=Math.max(G.shake,o===G.me?0.5:0.2);
  G.feed.unshift({t:0,a:src?src.c.name:'독가스',ac:src?unitCol(src):'#7ad04a',b:o.c.name,bc:unitCol(o)});G.feed.length=Math.min(5,G.feed.length);
  if(G.M.respawn){o.dead=G.M.respawn;}else{o.out=true;if(SDL(G.mode))G.place.push(o);if(o===G.me&&G.mode==='sd'&&!G.myRank)G.myRank=G.units.filter(alive).length+1;}
  if(o===G.me)G.watchU=null;
}
const unitCol=u=>u===G.me?'#5aff6a':foe(u,G.me)?'#ff5a5a':'#5aa8ff';
function respawn(u){const sp=G.spawns[u.slot%G.spawns.length];u.x=sp.x;u.y=sp.y;u.hp=u.max;u.ammo=3;u.dead=0;u.slow=0;u.burn=null;u.ai.path=[];u.lastHit=-9;u.spawnT=5;u.stun=0;u.kb=null;u.lsUsed=false;u.rootT=0;u.markT=0;u.glideT=0;u.surfT=0;if(u===G.me)toast('🛡 부활! 5초 동안 무적');}
function useGadget(u){
  if(G.net&&G.net.role==='guest'){if(u===G.me&&u.gadOn&&u.gadLeft>0&&u.gadCd<=0){G.cmds.push({c:'gad'});return true;}return false;}
  if(!canAct(u)||!u.gadOn||u.gadLeft<=0||u.gadCd>0)return false;
  const gd=u.c.gad;u.gadLeft--;u.gadCd=5;sfx('gadget');
  if(gd.type==='heal'){u.hp=Math.min(u.max,u.hp+u.max*gd.amt);addFx({k:'heal',x:u.x,y:u.y,t:0});}
  else if(gd.type==='shield'){u.shieldT=gd.t;u.shieldV=gd.v;}
  else if(gd.type==='invis'){u.invisT=gd.t;}
  else if(gd.type==='reload'){u.ammo=3;u.reload=0;}
  else if(gd.type==='speed'){u.speedT=gd.t;u.speedV=gd.v;}
  else if(gd.type==='leap'){const an=u.moving?Math.atan2(u.vy,u.vx):u.aim,p=nearestStand(clamp(u.x+Math.cos(an)*gd.dist,TILE*1.5,G.WW-TILE*1.5),clamp(u.y+Math.sin(an)*gd.dist,TILE*1.5,G.WH-TILE*1.5),u.r);u.jump={x0:u.x,y0:u.y,tx:p.x,ty:p.y,t:0,dur:0.35,a:null};}
  else if(gd.type==='teamheal'){for(const o of G.units)if(!foe(o,u)&&alive(o)&&dist(o,u)<=gd.rad){o.hp=Math.min(o.max,o.hp+gd.amt);addFx({k:'heal',x:o.x,y:o.y,t:0});}addFx({k:'ring',x:u.x,y:u.y,t:0,rad:gd.rad,col:'#7be07b'});}
  else if(gd.type==='regrow'){u.regrowT=gd.t;}
  else if(gd.type==='deepdive'){u.dodgeT=Math.max(u.dodgeT,gd.t);u.hp=Math.min(u.max,u.hp+gd.heal);addFx({k:'heal',x:u.x,y:u.y,t:0});addFx({k:'ring',x:u.x,y:u.y,t:0,rad:60,col:'#3a6aa8'});}
  else if(gd.type==='snack'){u.hp=Math.min(u.max,u.hp+u.max*gd.heal);u.powerN=gd.n;addFx({k:'heal',x:u.x,y:u.y,t:0});addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'🐚 냠냠',col:'#ffd0a0'});}
  else if(gd.type==='snatch'){const o=G.units.filter(o=>foe(o,u)&&alive(o)&&dist(o,u)<=gd.rad).sort((a,b)=>dist(a,u)-dist(b,u))[0];if(o&&o.ammo>=1){o.ammo-=1;u.ammo=Math.min(3,u.ammo+1);addFx({k:'txt',x:o.x,y:o.y-100,t:0,s:'탄 강탈!',col:'#ffa63a'});}u.speedT=gd.t;u.speedV=0.35;addFx({k:'ring',x:u.x,y:u.y,t:0,rad:50,col:'#ffa63a'});}
  else if(gd.type==='roll'){const mv=Math.hypot(u.vx||0,u.vy||0)>5,an=mv?Math.atan2(u.vy,u.vx):u.aim;u.lunge={t:0.16,vx:Math.cos(an)*gd.dist/0.16,vy:Math.sin(an)*gd.dist/0.16};u.dodgeT=Math.max(u.dodgeT,0.3);u.rollN=gd.n;addFx({k:'ring',x:u.x,y:u.y,t:0,rad:40,col:'#ffd84a'});}
  else if(gd.type==='whistle'){for(const o of G.units)if(foe(o,u)&&alive(o)&&dist(o,u)<=gd.rad+o.r){knock(o,u,200);if(o.anchorT<=0)o.slow=Math.max(o.slow,gd.t);}addFx({k:'ring',x:u.x,y:u.y,t:0,rad:gd.rad,col:'#e8e8f0'});addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'뿌우~!',col:'#ffffff'});G.shake=0.25;}
  else if(gd.type==='corrode'){u.corrN=gd.n;addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'🧪 부식 코팅',col:'#7aff5a'});}
  else if(gd.type==='powerup'){u.powerN=gd.n;addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'💪 투지!',col:'#ff6a3a'});}
  else if(gd.type==='mines'){for(let k=0;k<gd.n;k++){const an=u.aim+(k-1)*0.9,p=nearestStand(u.x+Math.cos(an)*90,u.y+Math.sin(an)*90,10);G.zones.push({kind:'mine',x:p.x,y:p.y,team:u.team,rad:gd.rad,t:gd.t,max:gd.t,owner:u});}}
  else if(gd.type==='flash'){for(const o of G.units)if(foe(o,u)&&alive(o)&&dist(o,u)<=gd.range+o.r&&Math.abs(angDiff(Math.atan2(o.y-u.y,o.x-u.x),u.aim))<=gd.arc/2&&o.anchorT<=0)o.stun=Math.max(o.stun,gd.t);addFx({k:'slash',x:u.x,y:u.y-14,ang:u.aim,t:0,range:gd.range,arc:gd.arc,col:'#ffffff'});addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'✨ 반짝!',col:'#ffffff'});}
  else if(gd.type==='parry'){u.parryT=gd.t;addFx({k:'ring',x:u.x,y:u.y-14,t:0,rad:50,col:'#e8f4ff'});}
  else if(gd.type==='molt'){u.slow=0;u.stun=0;u.burn=null;u.rootT=0;u.markT=0;u.speedT=gd.t;u.speedV=gd.v;addFx({k:'ring',x:u.x,y:u.y,t:0,rad:70,col:'#ffd0a0'});for(let i=0;i<5;i++)addFx({k:'debris',x:u.x,y:u.y-10,vx:rnd(-150,150),vy:rnd(-220,-60),t:0,col:'#d8402a'});}
  else if(gd.type==='bubble'){const mates=G.units.filter(o=>o!==u&&!foe(o,u)&&alive(o)&&dist(o,u)<=gd.rad).sort((p,q)=>dist(p,u)-dist(q,u));for(const o of [u,mates[0]])if(o){o.bubbleHp=gd.amt;o.bubbleT=gd.t;addFx({k:'ring',x:o.x,y:o.y-20,t:0,rad:50,col:'#ffb0e0'});}}
  else if(gd.type==='spiketrap'){G.zones.push({kind:'spike',x:u.x,y:u.y,team:u.team,rad:gd.rad,t:gd.t,max:gd.t,owner:u,tick:0,dps:gd.dps});}
  else if(gd.type==='spout'){u.hp=Math.min(u.max,u.hp+u.max*gd.amt);for(const o of G.units)if(foe(o,u)&&alive(o)&&dist(o,u)<=gd.rad)knock(o,u,gd.kb);addFx({k:'splash',x:u.x,y:u.y,t:0,rad:gd.rad,col:'#7ad8ff'});addFx({k:'heal',x:u.x,y:u.y,t:0});}
  else if(gd.type==='geyser'){let n=0;for(const o of G.units)if(foe(o,u)&&alive(o)&&visibleTo(o,u)&&dist(o,u)<=gd.rad){G.zones.push({kind:'geyser',x:o.x,y:o.y,team:u.team,rad:gd.boom,t:gd.delay+0.4,max:gd.delay+0.4,owner:u,tick:gd.delay});n++;}
    G.zones.push({kind:'geyserGen',x:u.x,y:u.y,team:u.team,rad:gd.rad,t:gd.t,max:gd.t,owner:u,tick:0});}
  else if(gd.type==='dodge'){u.dodgeT=gd.t;addFx({k:'ring',x:u.x,y:u.y,t:0,rad:60,col:'#9ae0ff'});}
  else if(gd.type==='flare'){for(const o of G.units)if(foe(o,u)&&alive(o)&&dist(o,u)<=gd.rad){damage(u,o,gd.dmg,false);o.burn={t:gd.burn,dps:300,src:u};}addFx({k:'fire',x:u.x,y:u.y,t:0,rad:gd.rad,col:'#ff7a3a'});G.shake=0.25;}
  else if(gd.type==='mark'){const t=G.units.filter(o=>foe(o,u)&&alive(o)&&visibleTo(o,u)&&dist(o,u)<=gd.range).sort((p,q)=>dist(p,u)-dist(q,u))[0];
    if(!t){u.gadLeft++;u.gadCd=0;if(u===G.me)toast('가까운 적이 없어요');return false;}t.markT=gd.t;addFx({k:'txt',x:t.x,y:t.y-100,t:0,s:'🎯 표적!',col:'#ff5a5a'});}
  else if(gd.type==='rally'){for(const o of G.units)if(!foe(o,u)&&alive(o)&&dist(o,u)<=gd.rad){o.speedT=gd.t;o.speedV=gd.v;}addFx({k:'ring',x:u.x,y:u.y,t:0,rad:gd.rad,col:'#ffd0e0'});}
  else if(gd.type==='anchor'){u.anchorT=gd.t;u.stun=0;u.slow=0;u.kb=null;u.rootT=0;addFx({k:'ring',x:u.x,y:u.y,t:0,rad:70,col:'#8fe0b0'});}
  else if(gd.type==='vamp'){u.vampT=gd.t;addFx({k:'ring',x:u.x,y:u.y,t:0,rad:90,col:'#ff3a5a'});}
  else if(gd.type==='slime'){G.zones.push({kind:'slime',x:u.x,y:u.y,team:u.team,rad:gd.rad,t:gd.t,max:gd.t});}
  else if(gd.type==='stun'){for(const o of G.units)if(foe(o,u)&&alive(o)&&dist(o,u)<=gd.rad)o.stun=Math.max(o.stun,gd.t);addFx({k:'ring',x:u.x,y:u.y,t:0,rad:gd.rad,col:'#ffd84a'});addFx({k:'txt',x:u.x,y:u.y-100,t:0,s:'찍찍!!',col:'#ffd84a'});G.shake=0.3;}
  else if(gd.type==='slowaura'){for(const o of G.units)if(foe(o,u)&&alive(o)&&dist(o,u)<=gd.rad)o.slow=Math.max(o.slow,gd.t);addFx({k:'ring',x:u.x,y:u.y,t:0,rad:gd.rad,col:'#8a5aff'});}
  else if(gd.type==='push'){for(const o of G.units)if(foe(o,u)&&alive(o)&&dist(o,u)<=gd.rad){damage(u,o,gd.dmg,false);knock(o,u,gd.kb);}addFx({k:'ring',x:u.x,y:u.y,t:0,rad:gd.rad,col:'#ffb02a'});G.shake=0.3;}
  else if(gd.type==='swap'){const t=G.units.filter(o=>foe(o,u)&&alive(o)&&visibleTo(o,u)&&dist(o,u)<=gd.range).sort((p,q)=>dist(p,u)-dist(q,u))[0];
    if(!t){u.gadLeft++;u.gadCd=0;if(u===G.me)toast('가까운 적이 없어요');return false;}
    addFx({k:'zap',x:u.x,y:u.y,t:0,rad:60,col:'#c07aff'});addFx({k:'zap',x:t.x,y:t.y,t:0,rad:60,col:'#c07aff'});const x=u.x,y=u.y;u.x=t.x;u.y=t.y;t.x=x;t.y=y;t.stun=Math.max(t.stun,0.4);}
  else if(gd.type==='nova'){for(let i=0;i<gd.n;i++){const an=i/gd.n*Math.PI*2;G.shots.push({x:u.x,y:u.y-14,vx:Math.cos(an)*gd.spd,vy:Math.sin(an)*gd.spd,left:gd.range,range:gd.range,dmg:gd.dmg,r:8,col:'#f0e68a',owner:u,team:u.team,hit:new Set(),look:'bone',t:0});}}
  else if(gd.type==='grab'){const t=G.units.filter(o=>foe(o,u)&&alive(o)&&visibleTo(o,u)&&dist(o,u)<=gd.range).sort((p,q)=>dist(p,u)-dist(q,u))[0];
    if(!t){u.gadLeft++;u.gadCd=0;if(u===G.me)toast('가까운 적이 없어요');return false;}damage(u,t,gd.dmg,false);pullTo(t,u,50);t.stun=Math.max(t.stun,0.5);}
  else if(gd.type==='emp'){for(const o of G.units)if(foe(o,u)&&alive(o)&&dist(o,u)<=gd.rad){o.ammo=Math.max(0,o.ammo-1);o.sup=Math.max(0,o.sup-0.3);damage(u,o,gd.dmg,false);addFx({k:'zap',x:o.x,y:o.y,t:0,rad:40,col:'#ffe24a'});}addFx({k:'ring',x:u.x,y:u.y,t:0,rad:gd.rad,col:'#ffe24a'});}
  if(u===G.me)toast('🔧 '+gd.name);
  return true;
}
function useHyper(u){
  if(G.net&&G.net.role==='guest'){if(u===G.me&&u.hypOn&&u.hyp>=1){G.cmds.push({c:'hyp'});return true;}return false;}
  if(!canAct(u)||!u.hypOn||u.hyp<1||u.hyperT>0)return false;
  u.hyp=0;u.hyperT=5;u.sup=1;sfx('hyper');addFx({k:'ring',x:u.x,y:u.y,t:0,rad:110,col:'#c05aff'});if(u===G.me)toast('💜 하이퍼차지!');
  return true;
}

// ═════════ 봇 ═════════
function bfs(sx,sy,tx,ty){
  const W=G.W,H=G.H,sc=Math.floor(sx/TILE),sr=Math.floor(sy/TILE);let tc=Math.floor(tx/TILE),tr=Math.floor(ty/TILE);
  if(sc===tc&&sr===tr)return [];
  const prev=new Int32Array(W*H).fill(-1),s=sr*W+sc,q=[s];prev[s]=s;let best=-1;
  for(let h=0;h<q.length&&h<1400;h++){const cur=q[h],c=cur%W,r=(cur-c)/W;if(c===tc&&r===tr){best=cur;break;}
    for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nr=r+dr;if(nc<0||nr<0||nc>=W||nr>=H)continue;const ni=nr*W+nc;if(prev[ni]>=0||!passable(G.map[nr][nc]))continue;prev[ni]=cur;q.push(ni);}}
  if(best<0)return [];
  const path=[];for(let i=best;i!==prev[i];i=prev[i])path.push({x:(i%W)*TILE+TILE/2,y:Math.floor(i/W)*TILE+TILE/2});
  return path.reverse();
}
const inGas=(x,y,extra)=>{if(!G.gas.size)return false;const s=G.gas.size+(extra||0),c=Math.floor(x/TILE),r=Math.floor(y/TILE);return c<s||r<s||c>=G.W-s||r>=G.H-s;};
const teamGems=t=>G.units.filter(u=>u.team===t).reduce((s,u)=>s+u.gems,0);
function botThink(u,dt){
  const ai=u.ai;ai.t-=dt;
  const foes=G.units.filter(o=>foe(o,u)&&alive(o)&&visibleTo(o,u)&&dist(o,u)<720).sort((a,b)=>dist(a,u)-dist(b,u));
  const tgt=foes[0],range=u.c.atk.range,lowHp=u.hp<u.max*0.35;
  if(ai.t<=0){
    ai.t=0.4+Math.random()*0.25;
    let goal=null;
    const home=G.spawns[u.slot%G.spawns.length],center={x:G.WW/2,y:G.WH/2};
    if(inGas(u.x,u.y,2))goal=center;
    else if(lowHp&&tgt&&dist(tgt,u)<500)goal=SDL(G.mode)?{x:u.x+(u.x-tgt.x),y:u.y+(u.y-tgt.y)}:home;
    else if(G.mode==='gem'){
      const my=teamGems(u.team),th=teamGems(1-u.team);
      const gem=G.items.filter(i=>i.k==='gem').sort((a,b)=>dist(a,u)-dist(b,u))[0];
      if(u.gems>=4&&my>=10&&my>th)goal=home;
      else if(gem&&(!tgt||dist(gem,u)<dist(tgt,u)+60))goal=gem;
      else if(tgt)goal=engage(u,tgt,range);
      else goal=G.mine;
    }else if(G.mode==='zone'){
      const inZ=dist(u,G.mine)<ZONE_R-20;
      if(tgt&&(dist(tgt,u)<range+80||(inZ&&dist(tgt,G.mine)<ZONE_R+60)))goal=engage(u,tgt,range);
      else{const a=u.slot*1.7;goal={x:G.mine.x+Math.cos(a)*50,y:G.mine.y+Math.sin(a)*50};}
    }else if(SDL(G.mode)){
      const cube=G.items.filter(i=>i.k==='cube').sort((a,b)=>dist(a,u)-dist(b,u))[0];
      if(cube&&dist(cube,u)<500&&(!tgt||dist(cube,u)<dist(tgt,u)))goal=cube;
      else if(tgt&&(u.hp>u.max*0.5||dist(tgt,u)<300))goal=engage(u,tgt,range);
      else{const box=nearestBox(u);goal=box?{x:box.x,y:box.y+TILE}:center;ai.box=box;}
    }else{
      if(tgt)goal=engage(u,tgt,range);
      else{const enemies=G.units.filter(o=>foe(o,u)&&alive(o)).sort((a,b)=>dist(a,u)-dist(b,u));goal=enemies[0]&&Math.random()<0.7?enemies[0]:center;}
    }
    if(goal&&inGas(goal.x,goal.y,1))goal=center;
    ai.goal=goal||center;ai.path=bfs(u.x,u.y,ai.goal.x,ai.goal.y);ai.err=rnd(-1,1)*(1-ai.skill)*0.45;
  }
  let mx=0,my=0;
  if(ai.path.length){const p=ai.path[0];if(Math.hypot(p.x-u.x,p.y-u.y)<16)ai.path.shift();else{mx=p.x-u.x;my=p.y-u.y;}}
  else if(ai.goal){mx=ai.goal.x-u.x;my=ai.goal.y-u.y;if(Math.hypot(mx,my)<12)mx=my=0;}
  // 공격
  if(tgt&&canAct(u)){
    const d=dist(tgt,u),lob=u.c.atk.type==='lob';
    const lead=(u.c.atk.spd?d/u.c.atk.spd:0.55)*ai.skill,fx=tgt.x+tgt.vx*lead,fy=tgt.y+tgt.vy*lead;
    const ang=Math.atan2(fy-u.y,fx-u.x)+ai.err,dd=Math.hypot(fx-u.x,fy-u.y);
    const sp=u.c.sup,supR=sp.range||sp.rad||sp.dist||200;
    const selfSup=sp.type==='spin'||sp.type==='buff'||sp.type==='inflate'||sp.type==='guard'||sp.type==='reflect'||sp.type==='barrage'||sp.type==='warcry'||sp.type==='gatling'||sp.type==='swallow',noLos=sp.type==='lob'||sp.type==='jump'||sp.type==='rain'||sp.type==='vortex'||sp.type==='clamp'||sp.type==='turret'||sp.type==='jfield'||sp.type==='popstorm'||sp.type==='genki'||sp.type==='tsunami'||sp.type==='glide'||sp.type==='surf'||selfSup;
    if(u.sup>=1&&sp.type!=='heal'&&d<=(selfSup?sp.rad*0.9:sp.type==='wall'?260:sp.type==='glide'||sp.type==='surf'?380:supR+20)&&(noLos||los(u,tgt))&&Math.random()<dt*3*(0.25+ai.skill))fire(u,ang,true,dd/(sp.range||supR));
    if(u.c.atk.type==='beam'){if(d<=range+tgt.r&&los(u,tgt)&&(u.beaming||u.ammo>=2.4&&Math.random()<dt*(1+ai.skill*3))){u.beaming=u.ammo>=u.c.atk.cost*2;fire(u,ang,false);}else u.beaming=false;}
    else if(d<=range+tgt.r&&(lob||los(u,tgt))&&u.ammo>=1&&Math.random()<dt*(0.8+ai.skill*4))fire(u,ang,false,dd/range);
    u.aim=ang;
    if(u.gadOn&&u.gadLeft>0&&u.gadCd<=0&&Math.random()<dt*2){const gt=u.c.gad.type;
      if((gt==='heal'||gt==='shield')&&u.hp<u.max*0.45)useGadget(u);
      else if(gt==='reload'&&u.ammo<1&&d<range)useGadget(u);
      else if((gt==='speed'||gt==='invis'||gt==='leap')&&lowHp)useGadget(u);
      else if((gt==='stun'||gt==='push'||gt==='slowaura'||gt==='nova'||gt==='emp'||gt==='vamp'||gt==='slime')&&d<180)useGadget(u);
      else if((gt==='grab'||gt==='swap')&&d<250&&d>90)useGadget(u);
      else if((gt==='flare'||gt==='rally'||gt==='spout'||gt==='bubble'||gt==='spiketrap')&&(d<200||lowHp))useGadget(u);
      else if((gt==='mark'||gt==='geyser')&&d<400)useGadget(u);
      else if((gt==='regrow'||gt==='molt')&&lowHp)useGadget(u);
      else if(gt==='parry'&&d<220)useGadget(u);
      else if((gt==='powerup'||gt==='mines'||gt==='corrode')&&d<300)useGadget(u);
      else if(gt==='whistle'&&d<200)useGadget(u);
      else if(gt==='deepdive'&&lowHp)useGadget(u);
      else if(gt==='snack'&&(lowHp||d<250))useGadget(u);
      else if(gt==='snatch'&&d<300)useGadget(u);
      else if(gt==='roll'&&(lowHp||d<160))useGadget(u);
      else if(gt==='flash'&&d<200)useGadget(u);
      else if((gt==='dodge'||gt==='anchor')&&(lowHp||u.stun>0||u.rootT>0||u.slow>0))useGadget(u);}
    if(u.hypOn&&u.hyp>=1&&d<450)useHyper(u);
  }else if(ai.box&&SDL(G.mode)&&canAct(u)){
    const b=ai.box;if(G.map[b.r][b.c]==='B'&&dist(b,u)<=range&&u.ammo>=2){fire(u,Math.atan2(b.y-u.y,b.x-u.x),false,dist(b,u)/range);}
  }
  if(u.c.sup.type==='heal'&&u.sup>=1&&G.units.some(o=>!foe(o,u)&&alive(o)&&o.hp<o.max*0.6&&dist(o,u)<170))fire(u,0,true);
  if(u.c.gad.type==='teamheal'&&u.gadOn&&u.gadLeft>0&&u.gadCd<=0&&G.units.some(o=>!foe(o,u)&&alive(o)&&o.hp<o.max*0.4&&dist(o,u)<260))useGadget(u);
  return [mx,my];
}
function engage(u,t,range){
  const want=u.c.atk.type==='melee'?40:Math.max(70,range*0.72),d=dist(t,u);
  if(d>want)return t;
  const an=Math.atan2(u.y-t.y,u.x-t.x)+u.ai.strafe*1.1;if(Math.random()<0.18)u.ai.strafe*=-1;
  return {x:u.x+Math.cos(an)*100,y:u.y+Math.sin(an)*100};
}
function nearestBox(u){let best=null,bd=1e9;for(let r=0;r<G.H;r++)for(let c=0;c<G.W;c++)if(G.map[r][c]==='B'){const x=c*TILE+TILE/2,y=r*TILE+TILE/2,d=Math.hypot(x-u.x,y-u.y);if(d<bd){bd=d;best={x,y,c,r};}}return best;}

// ═════════ 입력 ═════════
const keys={};
const MOVE_CODE={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
const MOVE_KEY={w:'up',ㅈ:'up',s:'down',ㄴ:'down',a:'left',ㅁ:'left',d:'right',ㅇ:'right'};
// 한글 자판이 켜져 있어도 같은 자리의 키로 알아들어요
const ACT_KEY={v:'pass',ㅍ:'pass',e:'super',ㄷ:'super',q:'gadget',ㅂ:'gadget',f:'hyper',ㄹ:'hyper',r:'autosuper',ㄱ:'autosuper',m:'sound',ㅡ:'sound',b:'brawlers',ㅠ:'brawlers',g:'modes',ㅎ:'modes',t:'road',ㅅ:'road',x:'box',ㅌ:'box',h:'help',ㅗ:'help',u:'upgrade',ㅕ:'upgrade',p:'friendly',ㅔ:'friendly',o:'solo',ㅐ:'solo',l:'account',ㅣ:'account',k:'friends',ㅏ:'friends'};
const CODE_ACT={KeyV:'pass',KeyE:'super',KeyQ:'gadget',KeyF:'hyper',KeyR:'autosuper',KeyM:'sound',KeyB:'brawlers',KeyG:'modes',KeyT:'road',KeyX:'box',KeyH:'help',KeyU:'upgrade',KeyP:'friendly',KeyO:'solo',KeyL:'account',KeyK:'friends'};
const MOVE_KC={87:'up',38:'up',83:'down',40:'down',65:'left',37:'left',68:'right',39:'right'},ACT_KC={69:'super',81:'gadget',70:'hyper',82:'autosuper'};
const moveOf=e=>MOVE_CODE[e.code]||MOVE_KEY[(e.key||'').toLowerCase()]||MOVE_KC[e.keyCode];
const actOf=e=>CODE_ACT[e.code]||ACT_KEY[(e.key||'').toLowerCase()]||(G&&!G.over?ACT_KC[e.keyCode]:null);
// 키 테스트 (단축키 화면에서 보여요)
addEventListener('keydown',e=>{const el=document.getElementById('keyTest');if(el)el.textContent='방금 누른 키: '+(e.key||'?')+' · '+(e.code||'코드 없음')+' · '+e.keyCode+' → '+(moveOf(e)?({up:'위',down:'아래',left:'왼쪽',right:'오른쪽'})[moveOf(e)]+'으로 이동':actOf(e)||'쓰이지 않는 키');},true);
function abilityWhy(k){const u=G.me;
  if(k==='gad')toast(!u.gadOn?'🔒 가젯은 파워 '+GAD_POW+'부터 써요':u.gadLeft<=0?'가젯을 다 썼어요':u.gadCd>0?'가젯 쿨타임 '+Math.ceil(u.gadCd)+'초':'지금은 쓸 수 없어요');
  else toast(!u.hypOn?'🔒 하이퍼차지는 파워 '+HYP_POW+'부터 써요':u.hyperT>0?'이미 하이퍼차지 중이에요':u.hyp<1?'💜 하이퍼 게이지 '+Math.floor(u.hyp*100)+'% (적을 맞히면 차요)':'지금은 쓸 수 없어요');}
const mouse={x:0,y:0,down:false,sup:false,over:null};
let superHeld=false;
const touch={move:null,aim:null,sup:null};
const inGame=()=>G&&!G.over;
addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA/.test((e.target&&e.target.tagName)||'')&&!(inGame()))return void(e.code==='Escape'&&e.target.blur());
  const mv=moveOf(e),act=actOf(e);
  if(inGame()){
    if(mv){keys[mv]=true;e.preventDefault();return;}
    if(e.code==='Space'){e.preventDefault();if(!G.paused)autoFire(G.me,false);return;}
    if(e.code==='Escape'){togglePause();return;}
    if(e.code==='Tab'){e.preventDefault();G.showScore=true;return;}
    if(G.paused)return;
    if(act==='super'){superHeld=true;return;}
    if(act==='autosuper'){autoFire(G.me,true);return;}
    if(act==='gadget'){if(useGadget(G.me)===false)abilityWhy('gad');return;}
    if(act==='hyper'){if(useHyper(G.me)===false)abilityWhy('hyp');return;}
    if(act==='sound'){toggleSound();return;}
    return;
  }
  menuKey(e,act);
});
addEventListener('keyup',e=>{
  const mv=moveOf(e);if(mv)keys[mv]=false;
  if(e.code==='Tab'&&G)G.showScore=false;
  if(actOf(e)==='super'&&superHeld){superHeld=false;if(inGame()&&!G.paused)fireAtMouse(true);}
});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouse.down=false;superHeld=false;mouse.sup=false;});
const screenScale=()=>clamp(cv.clientHeight/(TILE*12.5),0.45,1.2);
const toWorld=(sx,sy)=>{const s=screenScale();return {x:(sx-cv.clientWidth/2)/s+G.cam.x,y:(sy-cv.clientHeight/2)/s+G.cam.y};};
function mouseAim(){const p=toWorld(mouse.x,mouse.y),u=G.me;return {ang:Math.atan2(p.y-(u.y-14),p.x-u.x),d:Math.hypot(p.x-u.x,p.y-u.y)};}
function fireAtMouse(isSup){const u=G.me,a=isSup?u.c.sup:u.c.atk,m=mouseAim();return fire(u,m.ang,isSup,m.d/(a.range||a.dist||200));}
function autoTarget(u,range){
  const foes=G.units.filter(o=>foe(o,u)&&alive(o)&&visibleTo(o,u)).sort((a,b)=>dist(a,u)-dist(b,u));
  if(foes[0]&&dist(foes[0],u)<=range*1.25)return foes[0];
  if(SDL(G.mode)){const b=nearestBox(u);if(b&&dist(b,u)<=range)return b;}
  return foes[0]||null;
}
function aimPoint(u,t,a){
  const vx=t.moving===false?0:clamp(t.svx??t.vx??0,-400,400),vy=t.moving===false?0:clamp(t.svy??t.vy??0,-400,400),ty0=0;
  if(a.type==='melee'||a.type==='snip'||a.type==='thrust'||a.type==='jab'||a.type==='chomp'||a.type==='megabite'||a.type==='flurry'||a.type==='ring'||a.type==='heal'||a.type==='spin'||a.type==='buff'||a.type==='inflate'||a.type==='guard'||a.type==='glide'||a.type==='surf'||a.type==='beam'||a.type==='reflect'||a.type==='barrage'||a.type==='warcry'||a.type==='gatling'||a.type==='swallow'||(!vx&&!vy))return {x:t.x,y:t.y+ty0};
  let time;
  if(a.type==='lob'||a.type==='jump'||a.type==='rain'||a.type==='vortex'||a.type==='clamp'||a.type==='jfield'||a.type==='popstorm')time=a.type==='lob'?(a.big?0.75:0.6):0.55;
  else if(a.type==='dash')time=(a.time||0.3)*Math.min(1,dist(t,u)/(a.dist||300));
  else if(a.spd){ // 총알이 따라잡는 시간 (2차 방정식)
    const dx=t.x-u.x,dy=t.y-u.y,A=vx*vx+vy*vy-a.spd*a.spd,B=2*(dx*vx+dy*vy),C=dx*dx+dy*dy;
    if(Math.abs(A)<1e-6)time=-C/B;else{const D=B*B-4*A*C;if(D<0)time=Math.hypot(dx,dy)/a.spd;else{const r1=(-B-Math.sqrt(D))/(2*A),r2=(-B+Math.sqrt(D))/(2*A);time=Math.min(...[r1,r2].filter(x=>x>0))||Math.hypot(dx,dy)/a.spd;}}
  }else time=0.3;
  time=clamp(time||0,0,1.2);
  let x=t.x+vx*time,y=t.y+vy*time;
  if(!canStand(x,y,t.r||20)){x=t.x+vx*time*0.4;y=t.y+vy*time*0.4;}
  return {x,y};
}
function autoFire(u,isSup){
  const a=isSup?u.c.sup:u.c.atk,range=a.range||a.rad||a.dist||200,t=autoTarget(u,range);
  if(isSup&&a.type==='heal')return fire(u,0,true);
  if(!t)return fire(u,u.aim,isSup,1);
  // 자동 조준: 적이 움직이는 방향을 보고 맞을 자리를 계산해요
  const p=aimPoint(u,t,a);
  return fire(u,Math.atan2(p.y-u.y,p.x-u.x),isSup,Math.hypot(p.x-u.x,p.y-u.y)/range);
}
cv.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;mouse.over=ctrlHit(e.clientX,e.clientY);});
cv.addEventListener('mousedown',e=>{
  if(!inGame())return;mouse.x=e.clientX;mouse.y=e.clientY;
  const hitC=ctrlHit(e.clientX,e.clientY);
  if(hitC){ctrlPress(hitC,null);return;}
  if(G.paused)return;
  if(e.button===2){mouse.sup=true;}else{mouse.down=true;fireAtMouse(false);}
});
addEventListener('mouseup',e=>{if(e.button===2&&mouse.sup){mouse.sup=false;if(inGame()&&!G.paused)fireAtMouse(true);}else mouse.down=false;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
function ctrlPress(k){
  if(k==='pause')togglePause();
  else if(k==='fs')toggleFull();
  else if(G.paused)return;
  else if(k==='gad'){if(useGadget(G.me)===false)abilityWhy('gad');}
  else if(k==='hyp'){if(useHyper(G.me)===false)abilityWhy('hyp');}
  else if(k==='sup')autoFire(G.me,true);
  else if(k==='atk')autoFire(G.me,false);
}
// 화면 컨트롤 위치
function layout(){
  const W=cv.clientWidth,H=cv.clientHeight,k=clamp(Math.min(W,H)/420,0.72,1.15)*(isTouch?1:0.85);
  const atk={x:W-100*k-14,y:H-100*k-14,r:62*k};
  return {k,atk,sup:{x:atk.x-140*k,y:H-60*k-12,r:48*k},gad:{x:atk.x-34*k,y:atk.y-124*k,r:30*k},hyp:{x:atk.x+52*k,y:atk.y-124*k,r:30*k},
    pause:{x:W-30,y:30,r:20},fs:{x:W-78,y:30,r:20},move:{x:110*k+20,y:H-110*k-14,r:62*k}};
}
function ctrlHit(x,y){const L=layout();for(const k of ['pause','fs','gad','hyp','sup'])if(Math.hypot(x-L[k].x,y-L[k].y)<=L[k].r+6)return k;return null;}
cv.addEventListener('touchstart',e=>{
  e.preventDefault();if(!inGame())return;
  const L=layout();
  for(const t of e.changedTouches){
    const x=t.clientX,y=t.clientY,c=ctrlHit(x,y);
    if(c==='pause'||c==='fs'||c==='gad'||c==='hyp'){ctrlPress(c);continue;}
    if(G.paused)continue;
    // 필살기 조이스틱: 버튼에서 끌어서 조준, 그냥 누르면 자동 조준
    if(c==='sup'&&!touch.sup){touch.sup={id:t.identifier,sx:L.sup.x,sy:L.sup.y,x,y,used:false,ang:0,frac:1,r:L.sup.r*1.5};continue;}
    // 이동 조이스틱: 왼쪽 화면 어디든 (누른 곳이 가운데)
    if(x<cv.clientWidth*0.45){if(!touch.move){const near=Math.hypot(x-L.move.x,y-L.move.y)<L.move.r*1.6;touch.move={id:t.identifier,sx:near?L.move.x:x,sy:near?L.move.y:y,x,y};}}
    // 공격 조이스틱: 버튼 근처면 버튼이 가운데, 아니면 누른 곳이 가운데
    else if(!touch.aim){const near=Math.hypot(x-L.atk.x,y-L.atk.y)<L.atk.r*1.7;touch.aim={id:t.identifier,sx:near?L.atk.x:x,sy:near?L.atk.y:y,x,y,used:false,ang:0,frac:1,r:L.atk.r};}
  }
},{passive:false});
cv.addEventListener('touchmove',e=>{
  e.preventDefault();
  for(const t of e.changedTouches)for(const k of ['move','aim','sup']){const s=touch[k];if(!s||s.id!==t.identifier)continue;s.x=t.clientX;s.y=t.clientY;
    if(k!=='move'){const dx=s.x-s.sx,dy=s.y-s.sy,l=Math.hypot(dx,dy);if(l>18){s.used=true;s.ang=Math.atan2(dy,dx);s.frac=clamp(l/(s.r||80),0.12,1);}else s.used=false;}}
},{passive:false});
function touchEnd(e){
  for(const t of e.changedTouches){
    if(touch.move&&touch.move.id===t.identifier)touch.move=null;
    for(const k of ['aim','sup']){const s=touch[k];if(!s||s.id!==t.identifier)continue;touch[k]=null;
      if(!inGame()||G.paused)continue;const isSup=k==='sup';
      if(s.used)fire(G.me,s.ang,isSup,s.frac);else autoFire(G.me,isSup);}
  }
}
cv.addEventListener('touchend',touchEnd);cv.addEventListener('touchcancel',touchEnd);

// ═════════ 갱신 ═════════
function localInput(u){
  let mx=0,my=0;
  if(keys.up)my-=1;if(keys.down)my+=1;if(keys.left)mx-=1;if(keys.right)mx+=1;
  if(touch.move){const dx=touch.move.x-touch.move.sx,dy=touch.move.y-touch.move.sy,l=Math.hypot(dx,dy),R0=layout().move.r*0.6;if(l>8){mx=dx/Math.max(l,R0);my=dy/Math.max(l,R0);}}
  if(touch.aim&&touch.aim.used)u.aim=touch.aim.ang;else if(touch.sup&&touch.sup.used)u.aim=touch.sup.ang;else if(!isTouch)u.aim=mouseAim().ang;
  if(mouse.down&&!G.paused)fireAtMouse(false);
  if(u.c.atk.type==='beam'&&touch.aim&&!G.paused){if(touch.aim.used)fire(u,touch.aim.ang,false);else if(touch.aim.t0==null)touch.aim.t0=performance.now();else if(performance.now()-touch.aim.t0>150)autoFire(u,false);}
  return [mx,my];
}
function update(dt){
  if(G.net&&G.net.role==='guest')return guestUpdate(dt);
  if(G.intro>0){G.intro=Math.max(0,G.intro-dt);return;}
  if(G.paused&&!G.net)return;
  G.t+=dt;G.shake=Math.max(0,G.shake-dt);
  if(G.round.between>0){G.round.between-=dt;if(G.round.between<=0)nextRound();updateFx(dt);return;}
  if(G.time>0){G.time-=dt;}
  G.round.t+=dt;
  const me=G.me;
  for(const u of G.units){
    const ox=u.x,oy=u.y;
    if(u.out){continue;}
    if(u.dead>0){u.dead-=dt;if(u.dead<=0)respawn(u);continue;}
    // 탄 3칸 재장전 · 쿨
    const rt=u.c.atk.reload/(u.hyperT>0?1.25:1)/(u.rageT>0?2:1)/(u.star&&u.star.k==='hotfoot'&&u.moving?1+u.star.v:1);
    if(u.c.atk.type==='beam'){if(G.t-u.lastShot>0.35)u.ammo=Math.min(3,u.ammo+3*dt/(u.c.atk.full/(u.hyperT>0?1.25:1)/(u.rageT>0?2:1)));u.reload=0;}
    else if(u.ammo<3){u.reload+=dt;if(u.reload>=rt){u.reload-=rt;u.ammo=Math.min(3,u.ammo+1);}}else u.reload=0;
    u.fireCd=Math.max(0,u.fireCd-dt);u.gadCd=Math.max(0,u.gadCd-dt);
    // 3초 동안 맞지도 쏘지도 않으면 회복
    if(G.t-u.lastHit>3&&G.t-u.lastShot>3&&!inGas(u.x,u.y))u.hp=Math.min(u.max,u.hp+u.max*0.13*dt);
    for(const k of ['beamT','slow','stun','shieldT','speedT','invisT','hyperT','atkT','hitFlash','spawnT','rageT','vampT','dodgeT','markT','rootT','anchorT','nacreCd','bubbleT','reflectT','parryT','warT'])u[k]=Math.max(0,u[k]-dt);
    if(u.anchorT>0){u.stun=0;u.slow=0;u.kb=null;u.rootT=0;}
    if(u.star&&u.star.k==='enamel'){u.slow=0;u.burn=null;}
    if(u.star&&u.star.k==='regen'&&u.hp<u.max)u.hp=Math.min(u.max,u.hp+u.max*u.star.v*dt);
    // 회전베기
    if(u.spinT>0){u.spinT-=dt;u.spinTick-=dt;if(u.spinTick<=0){u.spinTick=0.25;const a=u.c.sup;aoe(u,u.x,u.y,a.rad,a.dmg,true,{kb:40});addFx({k:'slash',x:u.x,y:u.y-14,ang:G.t*12,t:0,range:a.rad,arc:Math.PI*1.6,col:'#bfe8ff'});}}
    // 부풀었다가 펑
    if(u.inflT>0){u.inflT-=dt;if(u.inflT<=0){const a=u.c.sup;aoe(u,u.x,u.y,a.rad,a.dmg,true,{kb:a.kb,breaks:a.breaks});addFx({k:'fire',x:u.x,y:u.y,t:0,rad:a.rad,col:a.col});addFx({k:'boom',x:u.x,y:u.y-14,t:0,col:'#fff6a0',rad:90});G.shake=0.5;sfx('die');}}
    if(u.burn){u.burn.t-=dt;u.hp-=u.burn.dps*dt;if(u.hp<=0)kill(u,u.burn.src);if(u.burn&&u.burn.t<=0)u.burn=null;if(!alive(u))continue;}
    if(inGas(u.x,u.y)){u.hp-=1000*dt;u.lastHit=G.t;if(Math.random()<dt*3)addFx({k:'num',x:u.x,y:u.y-70,t:0,s:'☠',col:'#7ad04a'});if(u.hp<=0){kill(u,null);continue;}}
    if(u.burst){const b=u.burst;b.t-=dt;if(b.t<=0&&b.n>0){b.n--;b.t=u.c.atk.gap;const a=u.c.atk,an=b.ang+rnd(-0.07,0.07);
        G.shots.push({x:u.x+Math.cos(an)*u.r,y:u.y-14+Math.sin(an)*u.r,vx:Math.cos(an)*a.spd,vy:Math.sin(an)*a.spd,left:a.range,range:a.range,dmg:a.dmg*(b.steady&&u.star&&u.star.k==='steady'?1+u.star.v:1),r:a.r,col:a.col,owner:u,team:u.team,hit:new Set(),look:a.look,t:0});u.atkT=0.22;}
      if(b.n<=0)u.burst=null;}
    if(u.lunge){u.lunge.t-=dt;moveUnit(u,u.lunge.vx*dt,u.lunge.vy*dt);if(u.lunge.t<=0)u.lunge=null;}
    if(u.snip){u.snip.t-=dt;if(u.snip.t<=0){const sn=u.snip;u.snip=null;if(alive(u))melee(u,sn.ang,u.c.atk);}}
    if(u.flurryT>0){const a=u.c.sup;u.flurryT-=dt;u.flTick-=dt;if(u.flTick<=0){u.flTick=a.rate;const last=u.flurryT<=a.rate,sv=u.sup;let nf=null,nd=a.seek;for(const o of G.units)if(foe(u,o)&&alive(o)&&visibleToTeam(o,u.team)){const d=dist(o,u);if(d<nd){nd=d;nf=o;}}u.flAng=nf?Math.atan2(nf.y-u.y,nf.x-u.x):(u.aim!=null?u.aim:u.flAng);u.aim=u.flAng;melee(u,u.flAng,{range:a.range,arc:1.3,dmg:last?a.dmg*2:a.dmg,col:last?'#ff6a3a':'#ffd0a0'},true);u.sup=sv;
        if(last){for(const o of G.units)if(foe(u,o)&&alive(o)&&dist(o,u)<=a.range+o.r)knock(o,u,220);G.shake=0.3;}}}
    if(u.biteT>0){u.biteT-=dt;if(u.biteT<=0){const a=u.c.sup;for(const o of G.units){if(!foe(u,o)||!alive(o))continue;if(dist(o,u)<=a.range+o.r&&Math.abs(angDiff(Math.atan2(o.y-u.y,o.x-u.x),u.biteAng))<=a.arc/2+0.2){damage(u,o,a.dmg,true);if(o.anchorT<=0)o.stun=Math.max(o.stun,a.stun);}}
        addFx({k:'bite',x:u.x+Math.cos(u.biteAng)*a.range*0.55,y:u.y-14+Math.sin(u.biteAng)*a.range*0.55,t:0,rad:a.range*0.5});aoeTiles(u.x+Math.cos(u.biteAng)*a.range*0.5,u.y+Math.sin(u.biteAng)*a.range*0.5,a.range*0.4,a.dmg,u,false);G.shake=0.4;}}
    if(u.gatT>0){const a=u.c.sup;u.gatT-=dt;u.gatTick-=dt;u.atkT=0.15;if(u.gatTick<=0){u.gatTick=a.rate;const an=u.aim+rnd(-0.13,0.13);
        G.shots.push({x:u.x+Math.cos(an)*u.r,y:u.y-14+Math.sin(an)*u.r,vx:Math.cos(an)*a.spd,vy:Math.sin(an)*a.spd,left:a.range,range:a.range,dmg:a.dmg,r:6,col:'#ffd84a',owner:u,team:u.team,hit:new Set(),look:'bullet',t:0,sup:true});if(u===G.me||dist(u,G.me)<500)sfx('shoot');}}
    if(u.swallowT>0){const a=u.c.sup;u.swallowT-=dt;for(const o of G.units)if(foe(o,u)&&alive(o)&&o.anchorT<=0&&dist(o,u)<=a.rad){const an=Math.atan2(u.y-o.y,u.x-o.x),st=Math.min(a.pull*dt,Math.max(0,dist(o,u)-u.r-o.r-6));moveUnit(o,Math.cos(an)*st,Math.sin(an)*st);}
      if(u.swallowT<=0){aoe(u,u.x,u.y,a.brad,a.dmg,true,{});addFx({k:'bite',x:u.x,y:u.y-14,t:0,rad:a.brad*0.7});G.shake=0.4;}}
    if(u.barrageT>0){u.barrageT-=dt;u.barTick-=dt;if(u.barTick<=0){const a=u.c.sup;u.barTick=a.rate;for(let k=0;k<2;k++){const an=G.t*7+k*Math.PI;G.shots.push({x:u.x+Math.cos(an)*u.r,y:u.y-14+Math.sin(an)*u.r,vx:Math.cos(an)*a.spd,vy:Math.sin(an)*a.spd,left:a.range,range:a.range,dmg:a.dmg,r:9,col:'#ffb04a',owner:u,team:u.team,hit:new Set(),look:'star',t:0,sup:true});}}}
    if(u.regrowT>0){const gd=u.c.gad;u.regrowT=Math.max(0,u.regrowT-dt);u.hp=Math.min(u.max,u.hp+u.max*gd.amt/gd.t*dt);if(Math.random()<dt*3)addFx({k:'heal',x:u.x,y:u.y,t:0});}
    if(u.kb){u.kb.t-=dt;moveUnit(u,u.kb.vx*dt,u.kb.vy*dt);if(!u.kb.nd){u.kb.vx*=0.85;u.kb.vy*=0.85;}if(u.kb.t<=0)u.kb=null;}
    if(u.jump){const j=u.jump;j.t+=dt;const q=Math.min(1,j.t/j.dur);u.x=j.x0+(j.tx-j.x0)*q;u.y=j.y0+(j.ty-j.y0)*q;u.z=Math.sin(q*Math.PI)*(j.a?120:70);
      if(q>=1){u.jump=null;u.z=0;if(j.a){aoe(u,u.x,u.y,j.a.rad,j.a.dmg,true,{kb:j.a.kb,slow:j.a.slow,breaks:j.a.breaks});addFx({k:'land',x:u.x,y:u.y,t:0,rad:j.a.rad,col:j.a.col});G.shake=0.4;}}}
    else if(u.dash){const d=u.dash;d.t+=dt;const steps=3;for(let i=0;i<steps;i++){const nx=u.x+d.vx*dt/steps,ny=u.y+d.vy*dt/steps;
        if(d.a.breaks){const c=Math.floor((nx+Math.sign(d.vx)*u.r)/TILE),r=Math.floor((ny+Math.sign(d.vy)*u.r)/TILE);for(const [cc,rr] of [[c,Math.floor(ny/TILE)],[Math.floor(nx/TILE),r],[c,r]]){if(rr<0||cc<0||rr>=G.H||cc>=G.W)continue;if(G.map[rr][cc]==='#')breakTile(cc,rr);else if(G.map[rr][cc]==='B')hitBox(cc,rr,d.a.dmg,u);}}
        moveUnit(u,nx-u.x,ny-u.y);}
      addFx({k:'trail',x:u.x,y:u.y-14,t:0,col:d.a.look==='slash'?'#bfe8ff':d.a.look==='train'?'#e8e8f0':'#ff9a3a'});
      if(d.a.trail&&(!d.lx||Math.hypot(u.x-d.lx,u.y-d.ly)>40)){d.lx=u.x;d.ly=u.y;G.zones.push({kind:'fire',x:u.x,y:u.y,team:u.team,rad:42,t:d.a.tt,max:d.a.tt,dps:d.a.dps,owner:u,tick:0});}
      if(d.steer){const sp=Math.hypot(d.vx,d.vy);d.vx=Math.cos(u.aim)*sp;d.vy=Math.sin(u.aim)*sp;u.face=d.vx<0?-1:1;d.rt=(d.rt||0)+dt;if(d.rt>=0.45){d.rt=0;d.hit.clear();}if(Math.random()<dt*10)addFx({k:'debris',x:u.x-Math.cos(u.aim)*30,y:u.y-40,vx:rnd(-40,40),vy:rnd(-160,-80),t:0,col:'#e8e8f0'});}
      for(const o of G.units)if(foe(o,u)&&alive(o)&&!d.hit.has(o)&&dist(o,u)<u.r+o.r+(d.steer?24:10)){d.hit.add(o);damage(u,o,d.a.dmg,!d.a.atk);knock(o,u,d.a.kb);if(d.steer)G.shake=Math.max(G.shake,0.2);}
      if(d.t>=d.time){if(d.back){const bk=d.back;u.dash={t:0,time:0.22,vx:(bk.x-u.x)/0.22,vy:(bk.y-u.y)/0.22,hit:d.hit,a:d.a};}else u.dash=null;}}
    else if(u.surfT>0){
      let mx=0,my=0;
      if(u.remote){const I=G.inputs[u.remote]||{};mx=I.mx||0;my=I.my||0;}else if(!u.bot)[mx,my]=localInput(u);else [mx,my]=botThink(u,dt);
      let l=Math.hypot(mx,my);if(l<0.1){mx=Math.cos(u.aim);my=Math.sin(u.aim);l=1;}
      const a=u.c.sup,s2=u.c.spd*a.mult*dt/l;moveUnit(u,mx*s2,my*s2);if(Math.abs(mx)>0.1)u.face=mx<0?-1:1;u.aim=Math.atan2(my,mx);
      u.surfT-=dt;if(Math.random()<dt*30)addFx({k:'splash',x:u.x-mx/l*20+rnd(-10,10),y:u.y+rnd(-6,6),t:0,rad:22,col:'#9ae0ff'});
      for(const o of G.units)if(foe(o,u)&&alive(o)&&!u.surfHit.has(o)&&dist(o,u)<u.r+o.r+18){u.surfHit.add(o);damage(u,o,a.dmg,true);knock(o,u,a.kb);addFx({k:'spark',x:o.x,y:o.y-14,t:0,col:'#fff'});}
      if(u.surfT<=0)u.surfT=0;
    }
    else if(u.glideT>0){
      let mx=0,my=0;
      if(u.remote){const I=G.inputs[u.remote]||{};mx=I.mx||0;my=I.my||0;}else if(!u.bot)[mx,my]=localInput(u);else [mx,my]=botThink(u,dt);
      let l=Math.hypot(mx,my);if(l<0.1){mx=Math.cos(u.aim);my=Math.sin(u.aim);l=1;}
      const s=u.c.spd*u.c.sup.mult*dt/l;u.x=clamp(u.x+mx*s,TILE*1.5,G.WW-TILE*1.5);u.y=clamp(u.y+my*s,TILE*1.5,G.WH-TILE*1.5);if(Math.abs(mx)>0.1)u.face=mx<0?-1:1;
      u.glideT-=dt;u.z=40+Math.sin(G.t*10)*4;if(Math.random()<dt*20)addFx({k:'trail',x:u.x,y:u.y-14,t:0,col:'#9ae0ff'});
      if(u.glideT<=0){u.glideT=0;u.z=0;const p=nearestStand(u.x,u.y,u.r);u.x=p.x;u.y=p.y;const a=u.c.sup;aoe(u,u.x,u.y,a.rad,a.dmg,true,{kb:a.kb});addFx({k:'land',x:u.x,y:u.y,t:0,rad:a.rad,col:a.col});G.shake=0.35;}
    }
    else if(!u.kb){
      let mx=0,my=0;
      if(u.remote){const I=G.inputs[u.remote]||{};mx=I.mx||0;my=I.my||0;if(I.aim!=null&&u.atkT<=0)u.aim=I.aim;}
      else if(!u.bot)[mx,my]=localInput(u);
      else [mx,my]=botThink(u,dt);
      const l=Math.hypot(mx,my);
      if(l>0&&u.stun<=0&&u.inflT<=0&&u.rootT<=0){
        const spd=u.c.spd*(u.star&&u.star.k==='speed'?1+u.star.v:1)*(u.slow>0?0.6:1)*(u.speedT>0?1+u.speedV:1)*(u.hyperT>0?1.25:1)*(u.rageT>0?1.35:1)*(u.spinT>0?1.3:1);
        const s=spd*dt*Math.min(1,l)/l;moveUnit(u,mx*s,my*s);
        if(Math.abs(mx)>0.1)u.face=mx<0?-1:1;
      }
    }
    // 서로 겹치지 않게
    for(const o of G.units){if(o===u||!alive(o)||o.jump||u.jump)continue;const d=dist(o,u);if(d>0&&d<u.r+o.r-6){const push=(u.r+o.r-6-d)*0.5,an=Math.atan2(u.y-o.y,u.x-o.x);moveUnit(u,Math.cos(an)*push,Math.sin(an)*push);}}
    u.vx=(u.x-ox)/Math.max(dt,1e-4);u.vy=(u.y-oy)/Math.max(dt,1e-4);{const k=Math.min(1,dt*8);u.svx=(u.svx||0)+(u.vx-(u.svx||0))*k;u.svy=(u.svy||0)+(u.vy-(u.svy||0))*k;}u.moving=Math.hypot(u.x-ox,u.y-oy)>0.4;u.anim+=dt;u.moveT=u.moving?(u.moveT||0)+dt:0;if(G.t-u.lastShot<0.05&&!(u.c.atk.type==='beam'))u.moveT=0;
    // 아이템 줍기
    for(const it of G.items)if(!it.taken&&it.t>0.4&&Math.hypot(it.x-u.x,it.y-u.y)<u.r+16){it.taken=true;
      if(it.k==='gem'){u.gems++;if(u===me)sfx('gem');}
      else if(it.k==='cube'){u.cubes++;u.max+=400;u.hp+=400;if(u===me){sfx('gem');toast('🟩 파워 큐브 '+u.cubes);}}}
  }
  G.items=G.items.filter(i=>!i.taken);
  for(const it of G.items){it.t+=dt;if(it.vx){const nx=it.x+it.vx*dt,ny=it.y+it.vy*dt;if(passable(tileAt(nx,ny))){it.x=nx;it.y=ny;}else{it.vx=-it.vx*0.4;it.vy=-it.vy*0.4;}it.vx*=0.9;it.vy*=0.9;if(Math.abs(it.vx)+Math.abs(it.vy)<4)it.vx=it.vy=0;}}
  updateShots(dt);
  for(const z of G.zones){z.t-=dt;
    if(z.kind==='vortex'){z.tick-=dt;for(const u of G.units)if(foe(u,{team:z.team})&&alive(u)&&dist(u,z)<=z.rad){const dx=z.x-u.x,dy=z.y-u.y,l=Math.hypot(dx,dy)||1;if(l>12)moveUnit(u,dx/l*150*dt,dy/l*150*dt);if(z.tick<=0&&z.owner)damage(z.owner,u,z.dps*0.5,true);}if(z.tick<=0)z.tick=0.5;continue;}
    if(z.kind==='turret'){z.tick-=dt;if(z.tick<=0&&z.owner){const t=G.units.filter(o=>foe(o,{team:z.team})&&alive(o)&&o.glideT<=0&&dist(o,z)<=z.rad&&visibleToTeam(o,z.team)&&los(z,o)).sort((p,q)=>dist(p,z)-dist(q,z))[0];
        if(t){z.tick=z.owner.c.sup.rate;const an=Math.atan2(t.y-z.y,t.x-z.x);z.ang=an;G.shots.push({x:z.x+Math.cos(an)*20,y:z.y-30+Math.sin(an)*20,vx:Math.cos(an)*1300,vy:Math.sin(an)*1300,left:z.rad+40,range:z.rad+40,dmg:z.owner.c.sup.dmg,r:7,col:'#ffe27a',owner:z.owner,team:z.team,hit:new Set(),look:'beam',t:0,sup:true});}else z.tick=0.2;}continue;}
    if(z.kind==='clamp'){z.tick-=dt;if(z.tick<=0&&!z.done&&z.owner){z.done=true;const a=z.owner.c.sup;for(const o of G.units)if(foe(o,{team:z.team})&&alive(o)&&dist(o,z)<=z.rad+o.r&&o.anchorT<=0){damage(z.owner,o,a.dmg,true);o.rootT=a.t;}addFx({k:'land',x:z.x,y:z.y,t:0,rad:z.rad,col:'#ffd0e0'});G.shake=0.3;}continue;}
    if(z.kind==='jfield'){z.tick-=dt;if(z.tick<=0&&z.owner){z.tick=1;const a=z.owner.c.sup;for(const o of G.units)if(foe(o,{team:z.team})&&alive(o)&&dist(o,z)<=z.rad+o.r){damage(z.owner,o,a.dmg,true);if(o.anchorT<=0)o.stun=Math.max(o.stun,a.stun);addFx({k:'zap',x:o.x,y:o.y,t:0,rad:36,col:'#ff9ad8'});}}continue;}
    if(z.kind==='geyserGen'){z.tick-=dt;if(z.tick<=0&&z.owner){z.tick=1;const gd=z.owner.c.gad;for(let i=0;i<gd.n;i++){const an=Math.random()*Math.PI*2,rr=60+Math.random()*(z.rad*0.7),p=nearestStand(z.owner.x+Math.cos(an)*rr,z.owner.y+Math.sin(an)*rr,10);
        G.zones.push({kind:'geyser',x:p.x,y:p.y,team:z.team,rad:gd.boom,t:gd.delay+0.4,max:gd.delay+0.4,owner:z.owner,tick:gd.delay});}}continue;}
    if(z.kind==='geyser'){z.tick-=dt;if(z.tick<=0&&!z.done&&z.owner){z.done=true;aoe(z.owner,z.x,z.y,z.rad,z.owner.c.gad.dmg,false,{});for(const o of G.units)if(foe(o,{team:z.team})&&alive(o)&&Math.hypot(o.x-z.x,o.y-z.y)<=z.rad+o.r)o.stun=Math.max(o.stun,0.3);addFx({k:'splash',x:z.x,y:z.y,t:0,rad:z.rad,col:'#5ac8ff'});G.shake=Math.max(G.shake,0.15);}continue;}
    if(z.kind==='pop'){z.tick-=dt;if(z.tick<=0&&z.owner){const a=z.owner.c.sup;z.tick=a.rate;const an=Math.random()*Math.PI*2,rr=Math.random()*z.rad,px=z.x+Math.cos(an)*rr,py=z.y+Math.sin(an)*rr;aoe(z.owner,px,py,55,a.dmg,true,{});addFx({k:'pop',x:px,y:py,t:0});}continue;}
    if(z.kind==='mine'){if(z.owner&&z.t>0){const o=G.units.find(o=>foe(o,{team:z.team})&&alive(o)&&o.glideT<=0&&Math.hypot(o.x-z.x,o.y-z.y)<=26+o.r);if(o){const g2=z.owner.c.gad;aoe(z.owner,z.x,z.y,g2.rad,g2.dmg,false,{kb:120});addFx({k:'boom',x:z.x,y:z.y-10,t:0,col:'#ffe27a',rad:g2.rad});for(let k=0;k<5;k++)addFx({k:'pop',x:z.x+rnd(-40,40),y:z.y+rnd(-30,30),t:0});z.t=0;G.shake=0.3;}}continue;}
    if(z.kind==='spike'){z.tick-=dt;if(z.tick<=0){z.tick=0.5;for(const o of G.units)if(foe(o,{team:z.team})&&alive(o)&&dist(o,z)<=z.rad+o.r&&z.owner)damage(z.owner,o,z.dps*0.5,false);}continue;}
    if(z.kind==='acid'){z.tick-=dt;const melt=z.owner&&z.owner.star&&z.owner.star.k==='melt';if(z.tick<=0){z.tick=0.33;for(const o of G.units)if(foe(o,{team:z.team})&&alive(o)&&dist(o,z)<=z.rad+o.r&&z.owner){damage(z.owner,o,z.dps*0.33,true);if(melt&&o.anchorT<=0)o.slow=Math.max(o.slow,0.4);}}continue;}
    if(z.kind==='fire'){z.tick-=dt;if(z.tick<=0){z.tick=0.33;for(const o of G.units)if(foe(o,{team:z.team})&&alive(o)&&dist(o,z)<=z.rad+o.r&&z.owner)damage(z.owner,o,z.dps*0.33,true);}continue;}
    if(z.kind==='slime'){for(const u of G.units)if(foe(u,{team:z.team})&&alive(u)&&dist(u,z)<=z.rad)u.slow=Math.max(u.slow,0.4);continue;}
    for(const u of G.units)if(!foe(u,{team:z.team})&&alive(u)&&dist(u,z)<=z.rad)u.hp=Math.min(u.max,u.hp+z.hps*dt);}
  if(G.tempWalls)G.tempWalls=G.tempWalls.filter(w=>{w.t-=dt;if(w.t>0)return true;if(G.map[w.r][w.c]==='#'){G.map[w.r][w.c]='.';netTile(w.c,w.r);for(let i=0;i<4;i++)addFx({k:'debris',x:w.c*TILE+24,y:w.r*TILE+24,vx:rnd(-120,120),vy:rnd(-200,-60),t:0,col:'#e0603a'});}return false;});
  G.zones=G.zones.filter(z=>z.t>0);
  updateFx(dt);
  modeLogic(dt);
  if(G.net&&G.net.role==='host'){G.snapT-=dt;if(G.snapT<=0){G.snapT=G.net.server?0.032:0.04;window.GWNET.send({t:'snap',s:buildSnap()});}}
  // 카메라 (쓰러지면 다른 사람을 따라가요)
  const ct=camTarget(),dd=ct!==me;
  const tx=ct.x+(isTouch||dd?0:clamp((mouse.x-cv.clientWidth/2)*0.08,-60,60)),ty=ct.y-20+(isTouch||dd?0:clamp((mouse.y-cv.clientHeight/2)*0.08,-40,40));
  G.cam.x+=(tx-G.cam.x)*Math.min(1,dt*6);G.cam.y+=(ty-G.cam.y)*Math.min(1,dt*6);clampCam();
}
function clampCam(){const s=screenScale(),hw=cv.clientWidth/s/2,hh=cv.clientHeight/s/2;G.cam.x=hw*2>=G.WW?G.WW/2:clamp(G.cam.x,hw,G.WW-hw);G.cam.y=hh*2>=G.WH?G.WH/2:clamp(G.cam.y,hh-60,G.WH-hh+60);}
function updateShots(dt){
  for(const s of G.shots){
    s.t+=dt;
    if(s.kind==='lob'){if(s.t>=s.dur){s.done=true;addFx({k:'splash',x:s.tx,y:s.ty,t:0,rad:s.rad,col:s.col,look:s.look});
        aoe(s.owner,s.tx,s.ty,s.rad,s.dmg,s.sup,{kb:s.lkb||0,slow:(s.slow||0)*(s.owner.star&&s.owner.star.k==='slowlong'?s.owner.star.v:1),breaks:s.breaks});if(s.big)G.shake=0.35;
        if(s.puddle)G.zones.push({kind:'acid',x:s.tx,y:s.ty,team:s.team,rad:s.rad*0.95,t:s.puddle,max:s.puddle,dps:s.pdps,owner:s.owner,tick:0});
        if(s.corr){for(const o of G.units)if(foe(o,s.owner)&&alive(o)&&Math.hypot(o.x-s.tx,o.y-s.ty)<=s.rad+o.r)o.markT=Math.max(o.markT,s.corr);}
        if(s.scatter){for(let k=0;k<s.scatter;k++){const an=k/s.scatter*Math.PI*2+Math.random()*0.5;G.shots.push({x:s.tx,y:s.ty-14,vx:Math.cos(an)*520,vy:Math.sin(an)*520,left:120,range:120,dmg:s.dmg*0.35,r:8,col:'#fff6c0',owner:s.owner,team:s.team,hit:new Set(),look:'pop',t:0});}}
        if(s.owner.star&&s.owner.star.k==='butter'&&!s.sup)G.zones.push({kind:'slime',x:s.tx,y:s.ty,team:s.team,rad:s.rad,t:s.owner.star.v,max:s.owner.star.v,butter:true});}continue;}
    const sub=2;
    for(let i=0;i<sub&&!s.done;i++){
      s.x+=s.vx*dt/sub;s.y+=s.vy*dt/sub;s.left-=Math.hypot(s.vx,s.vy)*dt/sub;
      if(s.left<=0&&s.genki){s.done=true;genkiBoom(s);break;}
      if(s.left<=0&&s.split){s.done=true;const an=Math.atan2(s.vy,s.vx);for(let k=0;k<s.split;k++){const a2=an+(k-(s.split-1)/2)*0.6;G.shots.push({x:s.x,y:s.y,vx:Math.cos(a2)*700,vy:Math.sin(a2)*700,left:150,range:150,dmg:s.dmg*0.45,r:7,col:s.col,owner:s.owner,team:s.team,hit:new Set(s.hit),look:'star',t:0});}break;}
      if(s.left<=0){if(s.ret&&!s.back){s.back=true;s.hit=new Set();s.left=s.range*1.3;}else{s.done=true;break;}}
      if(s.genki){const r0=s.r*0.8;for(let rr=Math.floor((s.y+14-r0)/TILE);rr<=Math.floor((s.y+14+r0)/TILE);rr++)for(let cc=Math.floor((s.x-r0)/TILE);cc<=Math.floor((s.x+r0)/TILE);cc++){const ch=G.map[rr]&&G.map[rr][cc];if(ch==='#'||ch==='*')breakTile(cc,rr);else if(ch==='B')hitBox(cc,rr,9999,s.owner);}
        if(Math.random()<dt*20)addFx({k:'trail',x:s.x,y:s.y,t:0,col:'#bfe8ff'});}
      if(s.push){for(const o of G.units)if(foe(o,s.owner)&&alive(o)&&o.anchorT<=0&&Math.hypot(o.x-s.x,o.y-14-s.y)<=o.r+s.r){moveUnit(o,s.vx*dt/sub*0.95,s.vy*dt/sub*0.95);}}
      if(s.back&&s.owner&&alive(s.owner)){const dx=s.owner.x-s.x,dy=s.owner.y-14-s.y,l=Math.hypot(dx,dy)||1,sp=Math.hypot(s.vx,s.vy);s.vx=dx/l*sp;s.vy=dy/l*sp;if(l<26){s.done=true;break;}}
      if(s.homing&&!s.sup){const t=G.units.filter(o=>foe(o,s.owner)&&alive(o)&&!s.hit.has(o)&&Math.hypot(o.x-s.x,o.y-14-s.y)<260&&visibleTo(o,s.owner)).sort((p,q)=>Math.hypot(p.x-s.x,p.y-s.y)-Math.hypot(q.x-s.x,q.y-s.y))[0];
        if(t){const want=Math.atan2(t.y-14-s.y,t.x-s.x),cur=Math.atan2(s.vy,s.vx),sp=Math.hypot(s.vx,s.vy),na=cur+clamp(angDiff(want,cur),-s.homing*dt/sub,s.homing*dt/sub);s.vx=Math.cos(na)*sp;s.vy=Math.sin(na)*sp;}}
      const c=Math.floor(s.x/TILE),r=Math.floor((s.y+14)/TILE),ch=G.map[r]&&G.map[r][c];
      if(ch&&solidShot(ch)&&s.bounce>0){s.bounce--;const pc=Math.floor((s.x-s.vx*dt/sub)/TILE),pr=Math.floor((s.y-s.vy*dt/sub+14)/TILE);if(pc!==c)s.vx=-s.vx;if(pr!==r)s.vy=-s.vy;if(pc===c&&pr===r){s.vx=-s.vx;s.vy=-s.vy;}s.x+=s.vx*dt/sub;s.y+=s.vy*dt/sub;s.hit=new Set();addFx({k:'spark',x:s.x,y:s.y,t:0,col:s.col});continue;}
      if(ch&&solidShot(ch)&&(s.back||s.ghost||(s.genki&&ch!=='X'))){continue;}
      if(ch&&solidShot(ch)&&s.genki){s.done=true;genkiBoom(s);break;}
      if(ch&&solidShot(ch)){if(ch==='B')hitBox(c,r,s.dmg,s.owner);s.done=true;addFx({k:'spark',x:s.x,y:s.y,t:0,col:s.col});break;}
      for(const o of G.units){if(!foe(o,s.owner)||!alive(o)||s.hit.has(o)||o.jump||o.glideT>0||o.dodgeT>0)continue;
        if(o.reflectT>0&&!s.genki&&!s.ghost&&Math.hypot(o.x-s.x,o.y-14-s.y)<=o.r+s.r+14){s.vx=-s.vx;s.vy=-s.vy;s.owner=o;s.team=o.team;s.hit=new Set([o]);s.left=s.range;s.back=false;s.ret=false;s.homing=0;addFx({k:'spark',x:s.x,y:s.y,t:0,col:'#ff8ad0'});break;}
        if(Math.hypot(o.x-s.x,o.y-14-s.y)<=o.r+s.r+6){s.hit.add(o);
          let fall=s.falloff?0.5+0.5*Math.max(0,s.left/s.range):1;if(!s.sup&&s.owner.star&&s.owner.star.k==='longshot')fall*=1+s.owner.star.v*clamp(1-s.left/s.range,0,1);damage(s.owner,o,s.dmg*fall,s.sup);
          if(!s.sup&&s.owner.c.atk.cheer){const w=s.owner,a=w.c.atk;for(const m of G.units)if(m!==w&&!foe(m,w)&&alive(m)&&dist(m,w)<=a.cheerR&&m.hp<m.max){m.hp=Math.min(m.max,m.hp+a.cheer);addFx({k:'heal',x:m.x,y:m.y,t:0});addFx({k:'num',x:m.x,y:m.y-60,t:0,s:'+'+a.cheer,col:'#5aff8a'});}}
          if(s.hook&&alive(o))pullTo(o,s.owner,70);
          if(s.kbs&&alive(o))knock(o,{x:s.x-s.vx,y:s.y+14-s.vy},s.kbs);
          if(s.pull&&alive(o)&&s.owner)knock(o,s.owner,-s.pull);
          addFx({k:'spark',x:s.x,y:s.y,t:0,col:s.col});if(!s.pierce){s.done=true;break;}}}
    }
  }
  G.shots=G.shots.filter(s=>!s.done);
}
function updateFx(dt){
  for(const f of G.fx){f.t+=dt;if(f.k==='debris'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=600*dt;}}
  G.fx=G.fx.filter(f=>f.t<(f.k==='num'?0.8:f.k==='txt'?1.3:f.k==='trail'?0.25:f.k==='debris'?0.7:0.6));
  for(const m of G.feed)m.t+=dt;G.feed=G.feed.filter(m=>m.t<4);
}
function modeLogic(dt){
  const md=G.mode;
  if(md==='gem'){
    G.gemTimer-=dt;if(G.gemTimer<=0){G.gemTimer=7;const an=Math.random()*Math.PI*2;G.items.push({k:'gem',x:G.mine.x,y:G.mine.y,vx:Math.cos(an)*140,vy:Math.sin(an)*140,t:0});addFx({k:'ring',x:G.mine.x,y:G.mine.y,t:0,rad:50,col:'#c08aff'});}
    const b=teamGems(0),r=teamGems(1),lead=b>=10&&b>r?0:r>=10&&r>b?1:-1;
    if(lead<0)G.cd={team:-1,t:0};else if(G.cd.team!==lead)G.cd={team:lead,t:15};else{G.cd.t-=dt;if(G.cd.t<=0)return finish(lead);}
    if(G.time<=0)return finish(b>r?0:r>b?1:-1);
  }else if(md==='bounty'){
    if(G.time<=0)return finish(G.score[0]>G.score[1]?0:G.score[1]>G.score[0]?1:-1);
  }else if(SDL(md)){
    if(G.t>25&&G.t>=G.gas.next&&G.gas.size<Math.floor(G.W/2)-3){G.gas.size++;G.gas.next=G.t+4.5;}
    if(md==='duo'){if(!G.myRank&&!G.units.some(u=>u.team===G.me.team&&alive(u)))G.myRank=aliveTeams()+1;if(aliveTeams()<=1)return finish(null);}
    else{const left=G.units.filter(alive);if(left.length<=1)return finish(null);}
  }else if(md==='wipe'){
    if(G.score[0]>=15||G.score[1]>=15)return finish(G.score[0]>=15?0:1);
    if(G.time<=0)return finish(G.score[0]>G.score[1]?0:G.score[1]>G.score[0]?1:-1);
  }else if(md==='zone'){
    const n=[0,0];for(const u of G.units)if(alive(u)&&dist(u,G.mine)<=ZONE_R)n[u.team]++;
    G.zoneOwn=n[0]&&!n[1]?0:n[1]&&!n[0]?1:n[0]&&n[1]?-2:-1;
    if(G.zoneOwn>=0){const t=G.zoneOwn;G.score[t]=Math.min(100,G.score[t]+dt*(1.6+0.5*(n[t]-1)));if(G.score[t]>=100)return finish(t);}
    if(G.time<=0)return finish(G.score[0]>G.score[1]?0:G.score[1]>G.score[0]?1:-1);
  }else if(md==='ko'){
    if(G.round.t>30&&G.t>=G.gas.next&&G.gas.size<Math.floor(G.W/2)-3){G.gas.size++;G.gas.next=G.t+3;}
    const a0=G.units.some(u=>u.team===0&&alive(u)),a1=G.units.some(u=>u.team===1&&alive(u));
    if(!a0||!a1){const w=a0?0:a1?1:-1;if(w>=0)G.round.wins[w]++;
      if(G.round.wins[0]>=2||G.round.wins[1]>=2)return finish(G.round.wins[0]>=2?0:1);
      G.round.between=2.6;G.round.last=w;}
  }
}
function nextRound(){
  G.round.n++;G.round.t=0;G.gas={size:0,next:0};G.shots=[];G.zones=[];
  for(const u of G.units){u.out=false;u.dead=0;respawn(u);u.shieldT=u.speedT=u.invisT=u.hyperT=0;u.dash=u.jump=u.burst=u.kb=null;}
}

// ═════════ 끝 · 보상 ═════════
// finish: 경기 전체가 끝남 (방장은 손님들에게 알려요). endGame: 내 결과 화면.
function finish(win){
  if(G.done)return;G.done=true;
  if(G.net&&G.net.role==='host')window.GWNET.send({t:'end',win,s:buildSnap()});
  if(G.net&&G.net.server)return; // 서버 계산: 결과 화면은 각자 브라우저가 띄워요
  if(!G.over)endGame(win);else refreshResultButtons();
}
function endGame(win,abort){
  if(G.over)return;$('specBar').classList.add('hide');
  const id=P.pick,t0=tro(id);let dt=0,coins=0,pp=0,title,sub,rank=0;
  if(G.mode==='duo'){
    const mine=G.units.some(u=>u.team===G.me.team&&alive(u));rank=G.myRank||(mine?aliveTeams():aliveTeams()+1);rank=clamp(rank,1,4);
    const TR=[9,6,1,-2],C=[55,40,26,14],PPV=[40,30,18,10];
    dt=TR[rank-1]-(t0>300&&rank>2?1:0);coins=C[rank-1];pp=PPV[rank-1];
    G.over=rank<=2?'win':'lose';title=rank===1?'🏆 1등 팀!':rank+'등';sub='듀오 서바이벌 4팀 중 '+rank+'등';
  }else if(G.mode==='sd'){
    const left=G.units.filter(alive);rank=G.me.out?(G.myRank||left.length+1):1;
    const TR=[10,8,6,4,2,0,-1,-2],C=[60,50,40,30,22,16,12,10],PPV=[45,38,30,24,18,12,10,8];
    dt=TR[rank-1]-(t0>300&&rank>4?1:0);coins=C[rank-1];pp=PPV[rank-1];
    G.over=rank<=4?'win':'lose';title=rank===1?'🏆 1등!':rank+'등';sub='서바이벌 '+G.units.length+'명 중 '+rank+'등';
  }else{
    G.over=win===G.me.team?'win':(win===0||win===1)?'lose':'draw'; // win = 이긴 팀 번호 (0 파랑, 1 빨강)
    dt=G.over==='win'?(t0<300?8:t0<600?7:6):G.over==='lose'?-(t0<20?0:t0<100?2:t0<300?4:t0<600?5:6):0;
    coins=G.over==='win'?40:G.over==='draw'?25:15;pp=G.over==='win'?30:G.over==='draw'?18:12;
    title=G.over==='win'?'🏆 승리!':G.over==='lose'?'패배…':'무승부';
    sub=MODES[G.mode].name+' · '+(G.mode==='gem'?'에너지원 '+teamGems(0)+' : '+teamGems(1):G.mode==='bounty'?'별 '+G.score[0]+' : '+G.score[1]:G.mode==='wipe'?'처치 '+G.score[0]+' : '+G.score[1]:G.mode==='zone'?'점령 '+Math.floor(G.score[0])+'% : '+Math.floor(G.score[1])+'%':'라운드 '+G.round.wins[0]+' : '+G.round.wins[1]);
  }
  if(abort){G.over='draw';title='경기가 끝났어요';sub=abort;}
  const friendly=G.net&&G.net.friendly;
  if(friendly||abort){dt=0;coins=0;pp=0;if(friendly&&!abort)sub='친선전 · '+sub;}
  sfx(G.over==='win'?'win':'lose');
  const pxp=friendly||abort?0:Math.min(200,(G.mode==='sd'?[150,130,110,90,70,60,55,50][rank-1]:G.mode==='duo'?[150,110,80,55][rank-1]:G.over==='win'?120:G.over==='draw'?80:60)+Math.min(50,G.me.kills*10));
  P.troph[id]=Math.max(0,t0+dt);P.coins+=coins;P.pp+=pp;P.games++;if(G.over==='win')P.wins++;passXp(pxp);
  const got=claimRoad();save();
  const game=G;
  setTimeout(()=>{if(G!==game)return;
    $('resTitle').textContent=title;$('resSub').textContent=sub;
    const mvp=G.units.slice().sort((a,b)=>(b.kills*1000+b.dealt)-(a.kills*1000+a.dealt))[0];
    const box=$('resTeams');box.innerHTML='';
    for(const u of G.units){const d=document.createElement('div');d.className='rp'+(u===G.me?' me':foe(u,G.me)?' red':'');
      const c=document.createElement('canvas');c.width=80;c.height=70;drawBrawler(c.getContext('2d'),u.c,40,66,1,'idle',0,0.8);
      d.append(c);d.insertAdjacentHTML('beforeend','<b>'+u.c.name+'</b><br>'+u.name+' · <span class="pow">'+u.pow+'</span><br>⚔ '+u.kills+' · 💥 '+u.dealt+(u===mvp?'<br><span class="mvp">⭐ MVP</span>':''));box.appendChild(d);}
    $('resRewards').innerHTML=(friendly?'<span>🤝 친선전은 트로피·보상이 없어요</span>':'')+'<span>🏆 '+(dt>=0?'+':'')+dt+' ('+P.troph[id]+')</span><span>🪙 +'+coins+'</span><span>🔷 +'+pp+'</span>'+(pxp?'<span>🎫 패스 +'+pxp+'XP</span>':'')+got.map(s=>'<span>🎉 '+s+'</span>').join('');
    show('result');refreshResultButtons();
  },1100);
}
function claimRoad(){
  const got=[],tt=totalTro();
  while(P.road<ROAD.length&&tt>=ROAD[P.road].t){const r=ROAD[P.road];P.road++;
    if(r.b){if(!owns(r.b)){newBrawler(r.b);got.push('새 캐릭터 '+BRM[r.b].name+'!');}else{P.pp+=100;got.push('🔷 100');}}
    if(r.coins){P.coins+=r.coins;got.push('🪙 '+r.coins);}
    if(r.pp){P.pp+=r.pp;got.push('🔷 '+r.pp);}
    if(r.box){P.boxes+=r.box;got.push('🎁 건우 박스 '+r.box+'개');}}
  return got;
}

// ═════════ 그리기 ═════════
function resize(){const d=Math.min(2,devicePixelRatio||1);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);}
addEventListener('resize',resize);resize();
function viewRange(){const s=screenScale(),hw=cv.clientWidth/s/2,hh=cv.clientHeight/s/2;
  return {c0:Math.max(0,Math.floor((G.cam.x-hw)/TILE)-1),c1:Math.min(G.W,Math.ceil((G.cam.x+hw)/TILE)+1),r0:Math.max(0,Math.floor((G.cam.y-hh)/TILE)-1),r1:Math.min(G.H,Math.ceil((G.cam.y+hh)/TILE)+2)};}
// 바닥은 한 번 예쁘게 그려 두고(캐시) 매 프레임 붙여요
function hash(c,r,k){let h=(c*374761393+r*668265263+k*2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
function shade(hex,amt){const n=parseInt(hex.slice(1,7),16),f=v=>Math.max(0,Math.min(255,Math.round(v+amt)));return '#'+((1<<24)|(f(n>>16)<<16)|(f(n>>8&255)<<8)|f(n&255)).toString(16).slice(1);}
function buildFloor(){
  const T=THEME[G.theme],c2=document.createElement('canvas');c2.width=G.W*TILE;c2.height=G.H*TILE;const x2=c2.getContext('2d');
  const wallAt=(c,r)=>{const ch=(G.map[r]||[])[c];return ch==='#'||ch==='X'||ch===undefined;};
  for(let r=0;r<G.H;r++)for(let c=0;c<G.W;c++){const x=c*TILE,y=r*TILE;
    const base=(r+c)%2?T.f1:T.f2;x2.fillStyle=shade(base,(hash(c,r,1)-0.5)*10);x2.fillRect(x,y,TILE,TILE);
    x2.fillStyle='#ffffff12';x2.fillRect(x,y,TILE,2);x2.fillStyle='#0000000f';x2.fillRect(x,y+TILE-2,TILE,2);
    for(let k=0;k<3;k++){const h=hash(c,r,k+5);if(h<0.45){const px=x+5+hash(c,r,k+9)*(TILE-10),py=y+5+hash(c,r,k+13)*(TILE-10);
      if(G.theme==='grass'&&h<0.16){x2.fillStyle=k%2?'#ffe86a':'#ffffff';x2.beginPath();x2.arc(px,py,2.2,0,7);x2.fill();}
      else if(G.theme==='grass'||G.theme==='dusk'){x2.strokeStyle=shade(base,-30);x2.lineWidth=1.5;x2.beginPath();x2.moveTo(px,py+4);x2.lineTo(px-2,py-2);x2.moveTo(px+2,py+4);x2.lineTo(px+3,py-1);x2.stroke();}
      else if(G.theme==='snow'){x2.fillStyle='#ffffffcc';x2.beginPath();x2.arc(px,py,1.6,0,7);x2.fill();}
      else{x2.fillStyle=shade(base,-26);x2.beginPath();x2.ellipse(px,py,3,2,0,0,7);x2.fill();x2.fillStyle=shade(base,16);x2.fillRect(px-1,py-2,2,1);}}}
    if(!wallAt(c,r)){
      if(wallAt(c,r-1)){const gr=x2.createLinearGradient(0,y,0,y+16);gr.addColorStop(0,'#0000003a');gr.addColorStop(1,'#0000');x2.fillStyle=gr;x2.fillRect(x,y,TILE,16);}
      if(wallAt(c-1,r)){const gr=x2.createLinearGradient(x,0,x+12,0);gr.addColorStop(0,'#00000028');gr.addColorStop(1,'#0000');x2.fillStyle=gr;x2.fillRect(x,y,12,TILE);}
      if(wallAt(c+1,r)){const gr=x2.createLinearGradient(x+TILE,0,x+TILE-10,0);gr.addColorStop(0,'#0000001c');gr.addColorStop(1,'#0000');x2.fillStyle=gr;x2.fillRect(x+TILE-10,y,10,TILE);}
    }
  }
  return c2;
}
function drawOutside(){
  const T=THEME[G.theme];g.fillStyle=shade(T.bg,-12);g.fillRect(-2400,-2400,G.WW+4800,G.WH+4800);
  g.fillStyle=shade(T.bg,8);for(let i=0;i<120;i++){const x=-1800+hash(i,3,7)*(G.WW+3600),y=-1800+hash(i,5,9)*(G.WH+3600);if(x>-60&&x<G.WW+60&&y>-60&&y<G.WH+60)continue;g.beginPath();g.ellipse(x,y,18+hash(i,1,1)*40,9+hash(i,2,2)*18,0,0,7);g.fill();}
  g.fillStyle='#00000040';g.fillRect(-14,-14,G.WW+28,14);g.fillRect(-14,G.WH,G.WW+28,22);g.fillRect(-14,0,14,G.WH);g.fillRect(G.WW,0,14,G.WH);
  g.strokeStyle=shade(T.wallTop,-6);g.lineWidth=6;g.strokeRect(-3,-3,G.WW+6,G.WH+6);
}
function drawVignette(W,H){
  const gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*0.45,W/2,H/2,Math.max(W,H)*0.78);gr.addColorStop(0,'#0000');gr.addColorStop(1,'#00000050');g.fillStyle=gr;g.fillRect(0,0,W,H);
}
function drawFloor(){
  const T=THEME[G.theme],V=viewRange();
  drawOutside();
  if(!G.floorCv)G.floorCv=buildFloor();
  {const x0=V.c0*TILE,y0=V.r0*TILE,w=(V.c1-V.c0)*TILE,h=(V.r1-V.r0)*TILE;if(w>0&&h>0)g.drawImage(G.floorCv,x0,y0,w,h,x0,y0,w,h);}
  for(let r=V.r0;r<V.r1;r++)for(let c=V.c0;c<V.c1;c++){const x=c*TILE,y=r*TILE,ch=G.map[r][c];
    if(ch==='~'){const gr=g.createLinearGradient(0,y,0,y+TILE);gr.addColorStop(0,shade(T.water,-20));gr.addColorStop(1,T.water);g.fillStyle=gr;g.fillRect(x,y,TILE,TILE);
      g.strokeStyle='#ffffff55';g.lineWidth=2;g.beginPath();for(let k=0;k<2;k++){const yy=y+14+k*18+Math.sin(G.t*2+c)*3;g.moveTo(x+6,yy);g.quadraticCurveTo(x+18,yy-5,x+24,yy);g.quadraticCurveTo(x+32,yy+5,x+42,yy);}g.stroke();
      if(hash(c,r,3)<0.3){g.fillStyle='#ffffff40';g.beginPath();g.arc(x+10+hash(c,r,4)*28,y+10+hash(c,r,6)*28,2+Math.sin(G.t*3+c+r)*1.2,0,7);g.fill();}}
  }

  // 출발 지점 · 광산
  if(G.M.team)for(let i=0;i<G.spawns.length;i++){const s=G.spawns[i],team=i<3?0:1;g.fillStyle=(team===G.me.team?'#3d8bff':'#ff4a4a')+'30';g.fillRect(s.x-TILE/2,s.y-TILE/2,TILE,TILE);}
  if(G.mode==='zone'&&G.mine){const zo=G.zoneOwn,col=zo===-1?'#ffffff':zo===-2?'#ffd84a':(zo===G.me.team?'#3d8bff':'#ff4a4a');g.save();g.globalAlpha=0.18+0.06*Math.sin(G.t*4);g.fillStyle=col;g.beginPath();g.arc(G.mine.x,G.mine.y,ZONE_R,0,7);g.fill();g.globalAlpha=0.9;g.strokeStyle=col;g.lineWidth=4;g.setLineDash([14,10]);g.lineDashOffset=-G.t*30;g.beginPath();g.arc(G.mine.x,G.mine.y,ZONE_R,0,7);g.stroke();g.setLineDash([]);g.globalAlpha=0.7;g.font='bold 30px sans-serif';g.textAlign='center';g.fillText('🎯',G.mine.x,G.mine.y+10);g.restore();}
  if(G.mine&&G.mode==='gem'){g.save();g.translate(G.mine.x,G.mine.y);g.fillStyle='#3a2a5a';g.beginPath();g.ellipse(0,0,54,36,0,0,7);g.fill();g.fillStyle='#1a1030';g.beginPath();g.ellipse(0,3,38,24,0,0,7);g.fill();
    g.globalAlpha=0.5+0.3*Math.sin(G.t*4);g.fillStyle='#c08aff';g.beginPath();g.ellipse(0,0,22,13,0,0,7);g.fill();g.globalAlpha=1;
    g.fillStyle='#fff';g.font='bold 11px sans-serif';g.textAlign='center';const nt=Math.ceil(G.gemTimer);g.fillText(nt+'',0,4);g.restore();}
}
function drawWalls(rowFrom,rowTo){
  const T=THEME[G.theme],V=viewRange(),r0=Math.max(V.r0,rowFrom),r1=Math.min(V.r1,rowTo);
  for(let r=r0;r<r1;r++)for(let c=V.c0;c<V.c1;c++){const ch=G.map[r][c],x=c*TILE,y=r*TILE;
    if(ch==='#'||ch==='X'){const top=ch==='#'?T.wallTop:T.steelTop,side=ch==='#'?T.wall:T.steel,H=16;
      g.fillStyle='#00000033';g.fillRect(x+4,y+6,TILE,TILE);
      g.fillStyle=side;g.fillRect(x,y+TILE-H,TILE,H);g.fillStyle=top;g.fillRect(x,y-H,TILE,TILE);
      g.fillStyle='#ffffff30';g.fillRect(x,y-H,TILE,4);g.fillStyle='#00000025';g.fillRect(x,y+TILE-H-4,TILE,4);
      if(ch==='#'){g.strokeStyle='#00000022';g.lineWidth=2;g.strokeRect(x+6,y-H+8,TILE-12,TILE-20);}
      else{g.fillStyle='#ffffff40';for(const [px,py] of [[8,-8],[TILE-12,-8],[8,TILE-H-10],[TILE-12,TILE-H-10]])g.fillRect(x+px,y+py,4,4);}}
    else if(ch==='B'){const k=r*G.W+c,hp=G.boxHp[k]??3600,sh=G.t-(G.boxHit[k]||-9)<0.12?rnd(-2,2):0;
      g.fillStyle='#00000033';g.fillRect(x+6,y+8,TILE-4,TILE-6);
      g.fillStyle='#8a5a2a';g.fillRect(x+3+sh,y-8,TILE-6,TILE+2);g.fillStyle='#b07a3a';g.fillRect(x+6+sh,y-5,TILE-12,TILE-6);
      g.strokeStyle='#6a3a1a';g.lineWidth=3;g.beginPath();g.moveTo(x+6+sh,y-5);g.lineTo(x+TILE-6+sh,y+TILE-11);g.moveTo(x+TILE-6+sh,y-5);g.lineTo(x+6+sh,y+TILE-11);g.stroke();
      g.fillStyle='#7ae04a';g.fillRect(x+TILE/2-7+sh,y+TILE/2-15,14,14);g.strokeStyle='#1a4a10';g.lineWidth=2;g.strokeRect(x+TILE/2-7+sh,y+TILE/2-15,14,14);
      if(hp<3600){g.fillStyle='#000a';g.fillRect(x+4,y-16,TILE-8,6);g.fillStyle='#7ae04a';g.fillRect(x+5,y-15,(TILE-10)*hp/3600,4);}}
  }
}
function drawBushes(){
  const T=THEME[G.theme],V=viewRange(),me=G.me,mc=Math.floor(me.x/TILE),mr=Math.floor(me.y/TILE);
  for(let r=V.r0;r<V.r1;r++)for(let c=V.c0;c<V.c1;c++){if(G.map[r][c]!=='*')continue;const x=c*TILE,y=r*TILE,near=Math.abs(c-mc)<=2&&Math.abs(r-mr)<=2&&inBush(me.x,me.y);
    g.globalAlpha=near?0.45:1;g.fillStyle=T.bush;g.fillRect(x,y-8,TILE,TILE+4);g.fillStyle=T.bushHi;
    for(let k=0;k<6;k++){const bx=x+5+((k*17+c*7)%38),by=y-4+((k*11+r*13)%34),sw=Math.sin(G.t*2+k+c)*1.5;g.beginPath();g.arc(bx+sw,by,9,0,7);g.fill();}
    g.fillStyle='#ffffff22';g.beginPath();g.arc(x+14,y+2,5,0,7);g.fill();g.globalAlpha=1;}
}
function drawGas(){
  if(!G.gas.size)return;const s=G.gas.size;
  g.save();g.fillStyle='#5ad04a55';
  g.fillRect(0,0,G.WW,s*TILE);g.fillRect(0,G.WH-s*TILE,G.WW,s*TILE);g.fillRect(0,s*TILE,s*TILE,G.WH-2*s*TILE);g.fillRect(G.WW-s*TILE,s*TILE,s*TILE,G.WH-2*s*TILE);
  g.strokeStyle='#9aff6a';g.lineWidth=4;g.setLineDash([14,10]);g.lineDashOffset=-G.t*30;g.strokeRect(s*TILE,s*TILE,G.WW-2*s*TILE,G.WH-2*s*TILE);g.setLineDash([]);
  g.fillStyle='#a0ff8a55';for(let i=0;i<30;i++){const k=i*97.3,x=(k*13+G.t*20)%G.WW,y=(k*29+G.t*14)%G.WH;if(inGas(x,y))g.beginPath(),g.arc(x,y,6+(i%3)*3,0,7),g.fill();}
  g.restore();
}
function drawItems(){
  for(const it of G.items){const y=it.y-10+Math.sin(G.t*4+it.x)*3;
    g.fillStyle='#00000033';g.beginPath();g.ellipse(it.x,it.y+6,12,5,0,0,7);g.fill();
    if(it.k==='gem'){g.save();g.translate(it.x,y);g.shadowColor='#c08aff';g.shadowBlur=12;g.fillStyle='#b06aff';g.beginPath();g.moveTo(0,-14);g.lineTo(11,-3);g.lineTo(0,12);g.lineTo(-11,-3);g.closePath();g.fill();
      g.shadowBlur=0;g.fillStyle='#e8d0ff';g.beginPath();g.moveTo(0,-14);g.lineTo(5,-3);g.lineTo(0,4);g.lineTo(-5,-3);g.closePath();g.fill();g.restore();}
    else{g.save();g.translate(it.x,y);g.shadowColor='#7ae04a';g.shadowBlur=14;g.fillStyle='#5ac03a';g.fillRect(-11,-11,22,22);g.shadowBlur=0;g.fillStyle='#b0ff8a';g.fillRect(-11,-11,22,6);g.strokeStyle='#1a4a10';g.lineWidth=2;g.strokeRect(-11,-11,22,22);g.restore();}}
}
function drawUnit(u){
  if(!alive(u))return;
  if(!visibleToTeam(u,camTarget().team))return;
  const ally=!foe(u,G.me),hidden=ally&&(inBush(u.x,u.y)||u.invisT>0);
  const z=u.z||0,col=unitCol(u);
  g.save();
  g.fillStyle='#00000040';g.beginPath();g.ellipse(u.x,u.y+12,24-z*0.08,9-z*0.03,0,0,7);g.fill();
  g.strokeStyle=col;g.lineWidth=3;g.globalAlpha=0.9;g.beginPath();g.ellipse(u.x,u.y+12,26,11,0,0,7);g.stroke();g.globalAlpha=1;
  if(u.sup>=1){g.strokeStyle='#ffd84a';g.lineWidth=3;g.globalAlpha=0.5+0.4*Math.sin(G.t*8);g.beginPath();g.ellipse(u.x,u.y+12,31,14,0,0,7);g.stroke();g.globalAlpha=1;}
  if(u.hyperT>0){g.fillStyle='#c05aff33';g.beginPath();g.ellipse(u.x,u.y-24,40,52,0,0,7);g.fill();}
  if(u.rageT>0){g.fillStyle='#ff8a2a33';g.beginPath();g.ellipse(u.x,u.y-24,38+Math.sin(G.t*14)*3,50,0,0,7);g.fill();}
  if(u.vampT>0){g.strokeStyle='#ff3a5a';g.lineWidth=2;g.globalAlpha=0.7;g.beginPath();g.ellipse(u.x,u.y+12,30,12,0,0,7);g.stroke();g.globalAlpha=1;}
  if(u.spinT>0){g.save();g.translate(u.x,u.y-14);g.rotate(G.t*18);g.strokeStyle='#bfe8ff';g.lineWidth=5;for(let i=0;i<3;i++){g.rotate(Math.PI*2/3);g.beginPath();g.arc(0,0,u.c.sup.rad*0.75,0,1.1);g.stroke();}g.restore();}
  const face=u.atkT>0||u===G.me&&!u.moving?(Math.cos(u.aim)<0?-1:1):u.face;
  const state=u.atkT>0||u.dash?'attack':u.moving?'walk':'idle';
  const inf=u.inflT>0?1+0.7*(1-u.inflT/(u.c.sup.t||0.8)):1;
  drawBrawler(g,u.c,u.x,u.y+12-z,face,state,u.atkT>0?0.38-u.atkT:u.anim,inf,u.hitFlash>0||(u.inflT>0&&Math.sin(G.t*40)>0),hidden?0.5:u.invisT>0?0.3:1);
  if(u.beamT>0){const a=u.c.atk,L=beamEnd(u,u.aim,a);g.save();g.translate(u.x,u.y-14);g.rotate(u.aim);g.shadowColor=a.col;g.shadowBlur=18;g.globalAlpha=0.55;g.fillStyle=a.col;g.fillRect(0,-a.w-3,L,(a.w+3)*2);g.globalAlpha=1;g.fillStyle='#ffffff';g.fillRect(0,-a.w*0.35,L,a.w*0.7);
    g.fillStyle='#e8fbff';g.beginPath();g.arc(L,0,a.w+5+Math.random()*4,0,7);g.fill();g.restore();}
  if(u.warT>0){g.save();g.fillStyle='#ff6a3a33';g.beginPath();g.ellipse(u.x,u.y+10,34,12,0,0,7);g.fill();g.font='16px sans-serif';g.textAlign='center';g.fillText('⚔',u.x-28,u.y-52);g.restore();}
  if(u.parryT>0){g.save();g.strokeStyle='#e8f4ff';g.lineWidth=3;g.globalAlpha=0.6+0.3*Math.sin(G.t*20);g.beginPath();g.arc(u.x,u.y-22,36,-0.8,0.8);g.stroke();g.beginPath();g.arc(u.x,u.y-22,36,Math.PI-0.8,Math.PI+0.8);g.stroke();g.restore();}
  if(u.barrageT>0){g.save();g.translate(u.x,u.y-14);g.rotate(G.t*14);g.fillStyle='#ffb04a';for(let i=0;i<4;i++){g.rotate(Math.PI/2);star5(g,30,0,7);}g.restore();}
  if(u.reflectT>0){g.save();g.translate(u.x,u.y-22);g.rotate(G.t*3);g.strokeStyle='#ff8ad0';g.lineWidth=3;g.globalAlpha=0.85;for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.beginPath();g.moveTo(34,0);g.lineTo(46,0);g.stroke();}g.beginPath();g.arc(0,0,34,0,7);g.stroke();g.restore();}
  if(u.bubbleT>0){g.save();g.globalAlpha=0.35;g.fillStyle='#ffd0f0';g.strokeStyle='#ffffff';g.lineWidth=2;g.beginPath();g.arc(u.x,u.y-22,40,0,7);g.fill();g.globalAlpha=0.9;g.stroke();g.restore();}
  if(u.surfT>0){g.save();g.translate(u.x,u.y+10);g.rotate(u.aim||0);g.fillStyle='#2a8ae0cc';g.beginPath();g.ellipse(-10,0,44,18,0,0,7);g.fill();g.strokeStyle='#e8fbff';g.lineWidth=4;g.beginPath();g.arc(-30,0,22,-1.2,1.2);g.stroke();g.restore();}
  if(u.dodgeT>0){g.save();g.globalAlpha=0.5;g.strokeStyle='#9ae0ff';g.lineWidth=3;for(let i=0;i<2;i++){g.beginPath();g.ellipse(u.x,u.y-22,34+i*8+Math.sin(G.t*12+i)*3,44+i*8,0,0,7);g.stroke();}g.restore();}
  if(u.markT>0){g.save();g.strokeStyle='#ff3a3a';g.lineWidth=3;g.translate(u.x,u.y-24);g.rotate(G.t*2);g.beginPath();g.arc(0,0,34,0,7);g.stroke();for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(26,0);g.lineTo(42,0);g.stroke();}g.restore();}
  if(u.rootT>0){g.save();g.fillStyle='#e8b8c8';g.strokeStyle='#5a2a3a';g.lineWidth=2;g.beginPath();g.ellipse(u.x,u.y+10,30,10,0,0,7);g.fill();g.stroke();g.restore();}
  if(u.anchorT>0){g.save();g.font='20px sans-serif';g.textAlign='center';g.fillText('⚓',u.x+26,u.y-50);g.restore();}
  if(u.spawnT>0){g.save();g.globalAlpha=0.35+0.15*Math.sin(G.t*10);g.fillStyle='#9ae8ff';g.strokeStyle='#e8fbff';g.lineWidth=3;g.beginPath();g.ellipse(u.x,u.y-22,40,50,0,0,7);g.fill();g.globalAlpha=0.9;g.stroke();g.font='900 13px sans-serif';g.textAlign='center';g.fillStyle='#fff';g.fillText('🛡 '+Math.ceil(u.spawnT),u.x,u.y+34);g.restore();}
  if(u.dash&&u.dash.a.look==='roll'){g.save();g.translate(u.x,u.y-14);g.rotate(G.t*20);g.strokeStyle='#ffffff88';g.lineWidth=3;g.beginPath();g.arc(0,0,30,0,4);g.stroke();g.restore();}
  if(u.shieldT>0){g.strokeStyle='#8fd0ff';g.fillStyle='#8fd0ff22';g.lineWidth=3;g.beginPath();g.arc(u.x,u.y-22,40,0,7);g.fill();g.stroke();}
  if(u.slow>0){g.fillStyle='#5a4aaa55';g.beginPath();g.ellipse(u.x,u.y+10,24,9,0,0,7);g.fill();}
  if(u.burn){g.fillStyle='#ff8a2a';for(let i=0;i<3;i++){g.beginPath();g.arc(u.x+rnd(-14,14),u.y-20+rnd(-20,10),3,0,7);g.fill();}}
  g.restore();
}
// 이름 · 체력 · 탄 (수풀 위에 그려요)
function drawLabel(u){
  if(!alive(u)||!visibleToTeam(u,camTarget().team))return;
  const ally=!foe(u,G.me),z=u.z||0,col=unitCol(u);
  const w=72,top=u.y-86-z;
  g.font='bold 12px sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#000';
  const label=u.name+' ';g.strokeText(label,u.x-8,top-6);g.fillStyle=col;g.fillText(label,u.x-8,top-6);
  const lw=g.measureText(label).width;g.fillStyle='#6a2ad0';g.fillRect(u.x-8+lw/2-2,top-17,15,14);g.fillStyle='#fff';g.font='bold 10px sans-serif';g.fillText(u.pow,u.x-8+lw/2+5.5,top-6);
  g.fillStyle='#000c';g.fillRect(u.x-w/2-2,top-2,w+4,14);
  g.fillStyle=u===G.me?'#5ae05a':ally?'#3d9bff':'#ff4a4a';g.fillRect(u.x-w/2,top,w*clamp(u.hp/u.max,0,1),10);
  g.fillStyle='#fff';g.font='bold 10px sans-serif';g.fillText(Math.ceil(u.hp),u.x,top+9);
  if(u===G.me&&u.c.atk.type==='beam'){g.fillStyle='#000a';g.fillRect(u.x-w/2+1,top+13,w-2,6);g.fillStyle=u.ammo<u.c.atk.cost?'#ff5a3a':'#7fd0ff';g.fillRect(u.x-w/2+1,top+13,(w-2)*u.ammo/3,6);}
  else if(u===G.me){for(let i=0;i<3;i++){const full=i<u.ammo,part=i===Math.floor(u.ammo)?u.reload/u.c.atk.reload:0;g.fillStyle='#000a';g.fillRect(u.x-w/2+i*(w/3)+1,top+13,w/3-2,6);g.fillStyle='#ff9a2a';g.fillRect(u.x-w/2+i*(w/3)+1,top+13,(w/3-2)*(full?1:part),6);}}
  let tag='';if(G.mode==='gem'&&u.gems)tag='💎'+u.gems;if(G.mode==='bounty')tag='⭐'+u.bounty;if(SDL(G.mode)&&u.cubes)tag='🟩'+u.cubes;
  if(tag){g.font='bold 13px sans-serif';g.lineWidth=3;g.strokeText(tag,u.x,top-22);g.fillStyle='#fff';g.fillText(tag,u.x,top-22);}
}
function drawAim(){
  const u=G.me;if(!alive(u))return;
  let ang=u.aim,frac=1,isSup=false,show=!isTouch;
  if(touch.sup&&touch.sup.used){ang=touch.sup.ang;frac=touch.sup.frac;isSup=true;show=true;}
  else if(touch.aim&&touch.aim.used){ang=touch.aim.ang;frac=touch.aim.frac;show=true;}
  else if(!isTouch){const m=mouseAim();ang=m.ang;isSup=superHeld||mouse.sup;const a=isSup?u.c.sup:u.c.atk;frac=clamp(m.d/(a.range||a.dist||200),0.12,1);}
  if(!show)return;
  // 잘 보이게: 진한 색 + 어두운 테두리 + 밝은 테두리
  const a=isSup?u.c.sup:u.c.atk,col=isSup?'#ffc21a':'#25c6ff';
  g.save();g.translate(u.x,u.y-14);
  const ty=a.type;let line=null;
  g.beginPath();
  if(ty==='lob'||ty==='jump'||ty==='blink'||ty==='rain'||ty==='vortex'||ty==='clamp'||ty==='jfield'||ty==='popstorm'){const d=a.range*frac,ex=Math.cos(ang)*d,ey=Math.sin(ang)*d+14;g.arc(ex,ey,a.rad,0,7);line=[ex,ey];}
  else if(ty==='ring'||ty==='heal'||ty==='spin'||ty==='buff'||ty==='inflate'||ty==='guard'||ty==='glide'||ty==='turret'||ty==='surf'||ty==='reflect'||ty==='barrage'||ty==='warcry'||ty==='gatling'||ty==='swallow'){g.arc(0,14,a.rad,0,7);}
  else if(ty==='wall'){const c=Math.cos(ang),s2=Math.sin(ang),cx=c*a.range,cy=s2*a.range,hw=TILE*1.5,hd=TILE/2;g.moveTo(cx-s2*hw-c*hd,cy+c*hw-s2*hd);g.lineTo(cx+s2*hw-c*hd,cy-c*hw-s2*hd);g.lineTo(cx+s2*hw+c*hd,cy-c*hw+s2*hd);g.lineTo(cx-s2*hw+c*hd,cy+c*hw+s2*hd);g.closePath();}
  else if(ty==='melee'||ty==='snip'||ty==='jab'||ty==='chomp'||ty==='megabite'){g.moveTo(0,0);g.arc(0,0,a.range,ang-a.arc/2,ang+a.arc/2);g.closePath();}
  else if(ty==='spread'||ty==='fan'||ty==='flame'){g.moveTo(0,0);g.arc(0,0,a.range,ang-a.arc/2-0.05,ang+a.arc/2+0.05);g.closePath();}
  else{const len=a.range||a.dist||200,wd=ty==='wave'?a.w*2:ty==='dash'||ty==='ram'||ty==='express'?44:(a.r||8)*2+8,c=Math.cos(ang),s2=Math.sin(ang),px=-s2*wd/2,py=c*wd/2;
    g.moveTo(px,py);g.lineTo(px+c*len,py+s2*len);g.lineTo(-px+c*len,-py+s2*len);g.lineTo(-px,-py);g.closePath();}
  g.globalAlpha=0.32;g.fillStyle=col;g.fill();
  g.globalAlpha=0.55;g.strokeStyle='#0a1124';g.lineWidth=5;g.stroke();
  g.globalAlpha=0.95;g.strokeStyle=col;g.lineWidth=2.5;g.stroke();
  if(line){g.setLineDash([10,8]);g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(line[0],line[1]);g.globalAlpha=0.5;g.strokeStyle='#0a1124';g.lineWidth=5;g.stroke();g.globalAlpha=0.95;g.strokeStyle=col;g.lineWidth=2.5;g.stroke();g.setLineDash([]);}
  g.restore();
}
function drawShots(){
  for(const s of G.shots){
    if(s.kind==='lob'){if(s.t<0)continue;const q=s.t/s.dur,x=s.x0+(s.tx-s.x0)*q,y=s.y0+(s.ty-s.y0)*q-(s.meteor?0:Math.sin(q*Math.PI)*(s.big?170:120));
      if(s.meteor){g.save();g.globalAlpha=0.5;g.strokeStyle=s.col;g.lineWidth=8;g.beginPath();g.moveTo(x-(s.tx-s.x0)*0.15,y-(s.ty-s.y0)*0.15);g.lineTo(x,y);g.stroke();g.restore();}
      const friendly=!foe(s.owner,G.me);
      if(friendly||visibleToTeam(s.owner,G.me.team)){g.strokeStyle=friendly?'#ffffff88':'#ff4a4aaa';g.lineWidth=2;g.setLineDash([6,6]);g.beginPath();g.arc(s.tx,s.ty,s.rad,0,7);g.stroke();g.setLineDash([]);}
      if(!s.meteor){g.fillStyle='#00000033';g.beginPath();g.ellipse(s.x0+(s.tx-s.x0)*q,s.y0+20+(s.ty-s.y0)*q,10,4,0,0,7);g.fill();}
      if(s.look==='rock'||s.look==='bomb'){if(s.t<0)continue;g.save();g.translate(x,y);g.rotate(G.t*9);g.fillStyle=s.look==='bomb'?'#2a2a32':'#9aa0aa';g.strokeStyle='#1b2430';g.lineWidth=2;g.beginPath();g.arc(0,0,s.look==='bomb'?10:12,0,7);g.fill();g.stroke();if(s.look==='bomb'){g.fillStyle='#ff8a3a';g.fillRect(-2,-14,4,5);}g.restore();}
      else if(s.look==='acid'){g.save();g.translate(x,y);g.rotate(G.t*12);const L=s.big?34:18;g.fillStyle='#e8fff0';g.strokeStyle='#1b2430';g.lineWidth=2;g.fillRect(-L/4,-L/2,L/2,L);g.strokeRect(-L/4,-L/2,L/2,L);g.fillStyle='#7aff5a';g.fillRect(-L/4+1,0,L/2-2,L/2-1);g.restore();}
      else if(s.look==='corn'){g.save();g.translate(x,y);g.rotate(G.t*10);g.fillStyle='#f3c52e';g.strokeStyle='#8a6a10';g.lineWidth=2;g.beginPath();g.ellipse(0,0,10,7,0,0,7);g.fill();g.stroke();g.restore();}
      else if(s.look==='star'){g.save();g.translate(x,y);g.rotate(G.t*8);g.fillStyle=s.col;star5(g,0,0,s.big?22:13);g.restore();}
      else{g.fillStyle=s.col;g.beginPath();g.arc(x,y,s.big?18:11,0,7);g.fill();g.fillStyle='#ffffff55';g.beginPath();g.arc(x-4,y-4,4,0,7);g.fill();}
      continue;}
    if(s.look==='tongue'&&s.owner){g.save();g.strokeStyle='#ff7a9a';g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(s.owner.x,s.owner.y-14);g.lineTo(s.x,s.y);g.stroke();g.strokeStyle='#ffb0c4';g.lineWidth=3;g.stroke();g.fillStyle='#ff4a7a';g.beginPath();g.arc(s.x,s.y,13,0,7);g.fill();g.restore();continue;}
    const an=Math.atan2(s.vy,s.vx);g.save();g.translate(s.x,s.y);g.rotate(an);
    if(s.look==='lure'){g.fillStyle='#ffe27a';g.shadowColor='#ffe27a';g.shadowBlur=16;g.beginPath();g.arc(0,0,s.r,0,7);g.fill();g.shadowBlur=0;g.fillStyle='#fff';g.beginPath();g.arc(-2,-2,s.r*0.4,0,7);g.fill();}
    else if(s.look==='rock'){g.rotate(G.t*8);g.fillStyle=s.col;g.strokeStyle='#3a3a44';g.lineWidth=3;g.beginPath();for(let i=0;i<7;i++){const a=i/7*Math.PI*2,rr=s.r*(0.85+0.15*Math.sin(i*2.3));g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}g.closePath();g.fill();g.stroke();g.fillStyle='#ffffff33';g.beginPath();g.arc(-s.r*0.3,-s.r*0.3,s.r*0.3,0,7);g.fill();}
    else if(s.look==='feather'){g.fillStyle='#f4f8ff';g.beginPath();g.ellipse(0,0,13,4,0,0,7);g.fill();g.strokeStyle='#9aa8b8';g.lineWidth=1.5;g.beginPath();g.moveTo(-13,0);g.lineTo(13,0);g.stroke();}
    else if(s.look==='bullet'){g.fillStyle='#fff6c0';g.fillRect(-9,-2,14,4);g.fillStyle=s.col;g.fillRect(-14,-1.5,6,3);}
    else if(s.look==='beam'){g.fillStyle=s.col;g.shadowColor=s.col;g.shadowBlur=10;g.fillRect(-26,-3,40,6);g.fillStyle='#fff';g.fillRect(-20,-1,30,2);}
    else if(s.look==='bone'){g.fillStyle=s.col;g.fillRect(-12,-2,24,4);g.fillRect(-4,-6,2,12);g.fillRect(2,-5,2,10);g.fillStyle='#8fc0ff';g.fillRect(8,-3,6,6);}
    else if(s.look==='trash'){g.rotate(s.t*14);g.fillStyle=s.col;g.fillRect(-6,-6,12,12);g.fillStyle='#5f7f99';g.fillRect(-6,-6,12,4);}
    else if(s.look==='flame'){const q=1-s.left/s.range;g.globalAlpha=1-q*0.6;g.fillStyle='#ffe08a';g.beginPath();g.arc(0,0,s.r*(0.6+q),0,7);g.fill();g.fillStyle=s.col;g.globalAlpha*=0.7;g.beginPath();g.arc(-4,0,s.r*(0.9+q),0,7);g.fill();}
    else if(s.look==='flag'){g.fillStyle='#8a5a2a';g.fillRect(-14,-1,22,3);g.fillStyle=s.col;g.fillRect(4,-9,12,9);g.fillStyle='#e0402a';g.fillRect(4,-9,12,3);}
    else if(s.look==='pop'){g.fillStyle='#fff6c0';g.strokeStyle='#e0b030';g.lineWidth=1.5;g.beginPath();g.arc(0,0,s.r,0,7);g.fill();g.stroke();}
    else if(s.look==='star'){g.rotate(s.t*16);g.fillStyle=s.col;star5(g,0,0,s.r+3);g.fillStyle='#fff6';star5(g,0,0,(s.r+3)*0.45);}
    else if(s.look==='genki'){g.rotate(-an);g.save();g.shadowColor='#7fd0ff';g.shadowBlur=30;const pr=s.r*(1+0.06*Math.sin(G.t*20));const gr=g.createRadialGradient(0,0,pr*0.1,0,0,pr);gr.addColorStop(0,'#ffffff');gr.addColorStop(0.45,'#bfe8ff');gr.addColorStop(1,'#2a8ae8aa');g.fillStyle=gr;g.beginPath();g.arc(0,0,pr,0,7);g.fill();g.restore();
      g.strokeStyle='#e8fbff';g.lineWidth=3;for(let i=0;i<3;i++){g.beginPath();g.arc(0,0,s.r*0.65,G.t*6+i*2.1,G.t*6+i*2.1+1.2);g.stroke();}}
    else if(s.look==='tsunami'){const q=1-s.left/s.range;g.globalAlpha=1-q*0.4;const gr=g.createLinearGradient(-40,0,20,0);gr.addColorStop(0,'#2a6ae800');gr.addColorStop(1,'#2a8ae8ee');g.fillStyle=gr;g.beginPath();g.ellipse(-10,0,40,s.r,0,0,7);g.fill();
      g.fillStyle='#e8fbff';g.beginPath();g.ellipse(14,0,12,s.r*0.95,0,-1.5,1.5);g.fill();for(let i=-3;i<=3;i++){g.beginPath();g.arc(22+Math.sin(G.t*12+i)*3,i*s.r*0.28,6,0,7);g.fill();}}
    else if(s.look==='jelly'){g.rotate(-an);g.fillStyle='#ff9ad8';g.beginPath();g.arc(0,-2,s.r,Math.PI,0);g.fill();g.strokeStyle='#ffb0e0';g.lineWidth=2;for(let j=-1;j<=1;j++){g.beginPath();g.moveTo(j*5,-2);g.lineTo(j*5+Math.sin(G.t*10+j)*3,10);g.stroke();}}
    else if(s.look==='water'){g.fillStyle='#7ad8ff';g.beginPath();g.ellipse(0,0,s.r+6,s.r*0.7,0,0,7);g.fill();g.fillStyle='#e8fbff';g.beginPath();g.ellipse(6,0,6,s.r*0.5,0,0,7);g.fill();}
    else if(s.look==='surf'){const q=1-s.left/s.range;g.globalAlpha=1-q*0.5;g.fillStyle='#2a8ae0aa';g.beginPath();g.ellipse(-6,0,14,s.r+6,0,0,7);g.fill();g.fillStyle='#7ad8ff';g.beginPath();g.ellipse(0,0,10,s.r,0,0,7);g.fill();g.strokeStyle='#ffffff';g.lineWidth=4;g.beginPath();g.ellipse(4,0,8,s.r-2,0,-1.3,1.3);g.stroke();for(let i=-2;i<=2;i++){g.fillStyle='#e8fbff';g.beginPath();g.arc(10,i*s.r*0.4,3,0,7);g.fill();}}
    else if(s.look==='disc'){g.rotate(s.t*20);g.fillStyle=s.col;g.beginPath();g.ellipse(0,0,s.r+2,s.r-3,0,0,7);g.fill();g.fillStyle='#ffffffaa';g.fillRect(-s.r,-1,s.r*2,2);}
    else if(s.look==='pearl'){g.fillStyle='#fff2f6';g.shadowColor='#ffb0d0';g.shadowBlur=10;g.beginPath();g.arc(0,0,s.r,0,7);g.fill();g.fillStyle='#ffffff';g.beginPath();g.arc(-4,-4,4,0,7);g.fill();}
    else if(s.look==='fist'){g.fillStyle=s.col;g.shadowColor='#ffb02a';g.shadowBlur=8;g.beginPath();g.arc(0,0,s.r,0,7);g.fill();g.fillStyle='#fff8';g.fillRect(-14,-2,10,4);}
    else{g.fillStyle=s.col;g.beginPath();g.arc(0,0,s.r,0,7);g.fill();}
    g.restore();
  }
}
function star5(c,x,y,r){c.beginPath();for(let i=0;i<10;i++){const rr=i%2?r*0.45:r,a=i*Math.PI/5-Math.PI/2;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fill();}
function drawFx(){
  for(const z of G.zones){
    if(z.kind==='vortex'){g.save();g.translate(z.x,z.y);g.globalAlpha=0.35;g.fillStyle='#5a2a8a';g.beginPath();g.ellipse(0,0,z.rad,z.rad*0.8,0,0,7);g.fill();g.globalAlpha=0.85;g.strokeStyle='#c07aff';g.lineWidth=4;
      for(let i=0;i<4;i++){g.beginPath();for(let k=0;k<=24;k++){const a=G.t*-4+i*Math.PI/2+k*0.22,rr=z.rad*(1-k/26);g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr*0.8);}g.stroke();}g.restore();continue;}
    if(z.kind==='turret'){g.save();g.translate(z.x,z.y);const q=z.t/z.max;g.globalAlpha=0.12;g.strokeStyle=!foe({team:z.team},G.me)?'#5aa8ff':'#ff5a5a';g.lineWidth=2;g.setLineDash([6,8]);g.beginPath();g.arc(0,0,z.rad,0,7);g.stroke();g.setLineDash([]);g.globalAlpha=1;
      g.fillStyle='#00000044';g.beginPath();g.ellipse(0,4,22,8,0,0,7);g.fill();g.fillStyle='#8a6a2a';g.fillRect(-14,-20,28,22);g.fillStyle='#e8c050';g.beginPath();g.arc(0,-26,14,0,7);g.fill();
      g.save();g.translate(0,-26);g.rotate(z.ang||0);g.fillStyle='#fff6c0';g.fillRect(4,-4,20,8);g.restore();
      g.fillStyle='#0008';g.fillRect(-18,-50,36,5);g.fillStyle=!foe({team:z.team},G.me)?'#5aa8ff':'#ff5a5a';g.fillRect(-18,-50,36*q,5);g.restore();continue;}
    if(z.kind==='clamp'){g.save();g.translate(z.x,z.y);const q=1-z.t/z.max,op=q<0.75?1-q/0.75:0;g.globalAlpha=0.35;g.fillStyle='#ffd0e0';g.beginPath();g.ellipse(0,0,z.rad,z.rad*0.75,0,0,7);g.fill();g.globalAlpha=0.95;g.fillStyle='#e8b8c8';g.strokeStyle='#5a2a3a';g.lineWidth=4;
      for(const sd of [-1,1]){g.beginPath();g.ellipse(0,sd*z.rad*0.45*op,z.rad*0.9,z.rad*0.35,0,sd<0?Math.PI:0,sd<0?Math.PI*2:Math.PI);g.closePath();g.fill();g.stroke();}g.restore();continue;}
    if(z.kind==='geyserGen')continue;
    if(z.kind==='jfield'){g.save();g.globalAlpha=0.28;g.fillStyle='#ff9ad8';g.beginPath();g.ellipse(z.x,z.y,z.rad,z.rad*0.75,0,0,7);g.fill();g.globalAlpha=0.9;for(let i=0;i<5;i++){const a=i*1.26+G.t*0.6,px=z.x+Math.cos(a)*z.rad*0.55,py=z.y+Math.sin(a)*z.rad*0.4+Math.sin(G.t*3+i)*6;
        g.fillStyle='#ffb0e0';g.beginPath();g.arc(px,py-10,11,Math.PI,0);g.fill();g.strokeStyle='#ff9ad8';g.lineWidth=2;for(let j=-1;j<=1;j++){g.beginPath();g.moveTo(px+j*6,py-10);g.lineTo(px+j*6+Math.sin(G.t*6+j+i)*3,py+6);g.stroke();}}g.restore();continue;}
    if(z.kind==='geyser'){g.save();const q=1-z.t/z.max,arm=Math.min(1,q/0.71);
      if(q<0.71){g.globalAlpha=0.35+0.25*Math.sin(G.t*20);g.fillStyle='#5ac8ff';g.beginPath();g.ellipse(z.x,z.y,z.rad*arm,z.rad*arm*0.7,0,0,7);g.fill();g.globalAlpha=0.9;g.strokeStyle='#e8fbff';g.lineWidth=3;g.beginPath();g.ellipse(z.x,z.y,z.rad,z.rad*0.7,0,0,7);g.stroke();}
      else{const k=(q-0.71)/0.29,h=160*(1-k*0.5);g.globalAlpha=1-k;const gr=g.createLinearGradient(0,z.y-h,0,z.y);gr.addColorStop(0,'#e8fbff');gr.addColorStop(1,'#2a9ae8');g.fillStyle=gr;g.fillRect(z.x-26,z.y-h,52,h);g.fillStyle='#e8fbff';g.beginPath();g.arc(z.x,z.y-h,30,0,7);g.fill();}
      g.restore();continue;}
    if(z.kind==='pop'){g.save();g.globalAlpha=0.22;g.fillStyle='#ffe27a';g.beginPath();g.ellipse(z.x,z.y,z.rad,z.rad*0.75,0,0,7);g.fill();g.globalAlpha=0.8;g.strokeStyle='#ffb02a';g.setLineDash([8,6]);g.lineWidth=3;g.beginPath();g.ellipse(z.x,z.y,z.rad,z.rad*0.75,0,0,7);g.stroke();g.restore();continue;}
    if(z.kind==='mine'){if(z.t<=0||(foe({team:z.team},G.me)&&dist(z,G.me)>140))continue;g.save();g.translate(z.x,z.y);g.fillStyle='#6f9e35';g.beginPath();g.ellipse(0,0,14,8,0,0,7);g.fill();g.fillStyle='#f3c52e';for(let i=-1;i<=1;i++){g.beginPath();g.arc(i*5,-3,3,0,7);g.fill();}if(Math.sin(G.t*8)>0){g.fillStyle='#ff3a3a';g.beginPath();g.arc(0,-9,2.5,0,7);g.fill();}g.restore();continue;}
    if(z.kind==='spike'){g.save();g.globalAlpha=0.3*Math.min(1,z.t);g.fillStyle='#5a3a7a';g.beginPath();g.ellipse(z.x,z.y,z.rad,z.rad*0.7,0,0,7);g.fill();g.globalAlpha=Math.min(1,z.t);g.fillStyle='#ff8ad0';g.strokeStyle='#2a1a3a';g.lineWidth=1.5;
      for(let i=0;i<10;i++){const a=i*2.4,rr=z.rad*(0.2+0.65*((i*53)%10)/10),px=z.x+Math.cos(a)*rr,py=z.y+Math.sin(a)*rr*0.7;g.beginPath();g.moveTo(px-6,py);g.lineTo(px,py-14);g.lineTo(px+6,py);g.closePath();g.fill();g.stroke();}g.restore();continue;}
    if(z.kind==='acid'){g.save();const q=z.t/z.max;g.globalAlpha=0.6*Math.min(1,q*3);g.fillStyle='#4ac83a';g.beginPath();g.ellipse(z.x,z.y,z.rad,z.rad*0.72,0,0,7);g.fill();g.fillStyle='#9aff6a';g.globalAlpha*=0.7;g.beginPath();g.ellipse(z.x,z.y-2,z.rad*0.75,z.rad*0.5,0,0,7);g.fill();
      g.globalAlpha=0.8*Math.min(1,q*3);g.fillStyle='#e8fff0';for(let i=0;i<5;i++){const a=i*1.3+z.x,ph=(G.t*1.5+i*0.37)%1;g.beginPath();g.arc(z.x+Math.cos(a)*z.rad*0.55,z.y+Math.sin(a)*z.rad*0.35-ph*12,2+ph*4,0,7);g.fill();}g.restore();continue;}
    if(z.kind==='fire'){g.save();const q=z.t/z.max;g.globalAlpha=0.55*Math.min(1,q*3);for(let i=0;i<3;i++){g.fillStyle=i?'#ffb03a':'#ff5a1a';g.beginPath();g.ellipse(z.x+Math.sin(G.t*9+i*2+z.x)*6,z.y-i*10-Math.abs(Math.sin(G.t*12+i+z.y))*8,z.rad*(0.8-i*0.22),z.rad*(0.55-i*0.15),0,0,7);g.fill();}g.restore();continue;}
    if(z.kind==='slime'){g.save();g.globalAlpha=0.45;g.fillStyle=z.butter?'#ffe27a':'#7ad04a';g.beginPath();g.ellipse(z.x,z.y,z.rad,z.rad*0.75,0,0,7);g.fill();g.globalAlpha=0.7;g.fillStyle='#b8f07a';for(let i=0;i<6;i++){const a=i*1.05+z.x;g.beginPath();g.arc(z.x+Math.cos(a)*z.rad*0.55,z.y+Math.sin(a)*z.rad*0.4+Math.sin(G.t*3+i)*3,6,0,7);g.fill();}g.restore();continue;}g.save();g.globalAlpha=0.22+0.08*Math.sin(G.t*6);g.fillStyle='#7be07b';g.beginPath();g.arc(z.x,z.y,z.rad,0,7);g.fill();g.globalAlpha=0.8;g.strokeStyle='#7be07b';g.lineWidth=3;g.beginPath();g.arc(z.x,z.y,z.rad*(1-(z.t%1)),0,7);g.stroke();g.globalAlpha=1;
    g.fillStyle='#8a5a2a';g.fillRect(z.x-2,z.y-56,4,56);g.fillStyle='#ffd84a';g.fillRect(z.x+2,z.y-56,26,16);g.fillStyle='#e0402a';g.fillRect(z.x+2,z.y-56,26,5);g.restore();}
  for(const f of G.fx){const life=f.k==='bolt'?0.35:f.k==='pop'?0.45:f.k==='bite'?0.4:f.k==='num'?0.8:f.k==='txt'?1.3:f.k==='trail'?0.25:f.k==='debris'?0.7:0.6,q=f.t/life;g.save();g.globalAlpha=Math.max(0,1-q);
    if(f.k==='num'||f.k==='txt'){const sz=f.k==='txt'?20:f.big?18:14;g.font='900 '+sz+'px sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#000';const yy=f.y-q*30,sc=1+Math.max(0,0.3-f.t)*1.5;g.translate(f.x,yy);g.scale(sc,sc);g.strokeText(f.s,0,0);g.fillStyle=f.col;g.fillText(f.s,0,0);}
    else if(f.k==='ring'){g.strokeStyle=f.col;g.lineWidth=6*(1-q)+1;g.beginPath();g.arc(f.x,f.y,f.rad*Math.min(1,q*2.5),0,7);g.stroke();}
    else if(f.k==='splash'||f.k==='land'){g.fillStyle=f.col;g.globalAlpha*=0.5;g.beginPath();g.ellipse(f.x,f.y,f.rad*(0.6+q*0.5),f.rad*(0.6+q*0.5)*0.75,0,0,7);g.fill();g.globalAlpha=Math.max(0,1-q);g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.ellipse(f.x,f.y,f.rad*(0.4+q*0.7),f.rad*(0.4+q*0.7)*0.75,0,0,7);g.stroke();
      if(f.look==='star'){g.fillStyle='#fff6c0';for(let i=0;i<6;i++){const a=i/6*Math.PI*2+q;star5(g,f.x+Math.cos(a)*f.rad*q,f.y+Math.sin(a)*f.rad*q*0.75,6);}}}
    else if(f.k==='fire'){for(let i=0;i<14;i++){const a=i/14*Math.PI*2,rr=f.rad*Math.min(1,q*2);g.fillStyle=i%2?'#ffd84a':f.col;g.beginPath();g.arc(f.x+Math.cos(a)*rr,f.y+Math.sin(a)*rr*0.75,16*(1-q)+4,0,7);g.fill();}}
    else if(f.k==='zap'){g.strokeStyle=f.col;g.lineWidth=3;for(let i=0;i<8;i++){const a=i/8*Math.PI*2+f.t*5;g.beginPath();g.moveTo(f.x,f.y-14);g.lineTo(f.x+Math.cos(a)*f.rad*0.5+rnd(-10,10),f.y-14+Math.sin(a)*f.rad*0.5);g.lineTo(f.x+Math.cos(a)*f.rad,f.y-14+Math.sin(a)*f.rad*0.75);g.stroke();}}
    else if(f.k==='slash'){g.translate(f.x,f.y);g.strokeStyle=f.col;g.lineWidth=8*(1-q)+2;g.beginPath();g.arc(0,0,f.range*(0.7+q*0.3),f.ang-f.arc/2,f.ang+f.arc/2);g.stroke();g.globalAlpha*=0.4;g.lineWidth=18*(1-q);g.beginPath();g.arc(0,0,f.range*0.55,f.ang-f.arc/2,f.ang+f.arc/2);g.stroke();}
    else if(f.k==='boom'){g.fillStyle=f.col;g.beginPath();g.arc(f.x,f.y,(f.rad||40)*(0.3+q),0,7);g.fill();g.fillStyle='#fff';g.globalAlpha*=0.6;g.beginPath();g.arc(f.x,f.y,(f.rad||40)*0.4*(1-q),0,7);g.fill();}
    else if(f.k==='spark'){g.fillStyle=f.col;for(let i=0;i<4;i++){const a=i*1.57+f.t*10;g.fillRect(f.x+Math.cos(a)*q*16-2,f.y+Math.sin(a)*q*16-2,4,4);}}
    else if(f.k==='trail'){g.fillStyle=f.col;g.globalAlpha*=0.45;g.beginPath();g.arc(f.x,f.y,22*(1-q),0,7);g.fill();}
    else if(f.k==='pop'){g.fillStyle='#fff6c0';g.strokeStyle='#e0b030';g.lineWidth=2;for(let i=0;i<5;i++){const a=i*1.26+f.x,r0=6+q*26;g.beginPath();g.arc(f.x+Math.cos(a)*r0,f.y-14+Math.sin(a)*r0-q*20,7*(1-q*0.5),0,7);g.fill();g.stroke();}}
    else if(f.k==='bite'){const op=Math.max(0,1-q*3);g.fillStyle='#ffffff';g.strokeStyle='#1b2430';g.lineWidth=3;for(const sd of [-1,1]){g.beginPath();for(let i=0;i<=6;i++){const x=f.x-f.rad+i*f.rad/3,y=f.y+sd*(f.rad*0.25+op*f.rad*0.4);g.lineTo(x,y);g.lineTo(x+f.rad/6,y-sd*f.rad*0.3);}g.stroke();g.fill();}}
    else if(f.k==='bolt'){g.strokeStyle=f.col;g.shadowColor=f.col;g.shadowBlur=14;for(const w of [7,3]){g.lineWidth=w;g.strokeStyle=w>4?f.col:'#ffffff';g.beginPath();f.pts.forEach((p,i)=>{if(!i)g.moveTo(p[0],p[1]);else{const q0=f.pts[i-1];for(let k=1;k<=4;k++){const tt=k/4;g.lineTo(q0[0]+(p[0]-q0[0])*tt+(k<4?rnd(-12,12):0),q0[1]+(p[1]-q0[1])*tt+(k<4?rnd(-12,12):0));}}});g.stroke();}}
    else if(f.k==='debris'){g.fillStyle=f.col;g.fillRect(f.x-4,f.y-4,8,8);}
    else if(f.k==='heal'){g.fillStyle='#7be07b';g.font='bold 22px sans-serif';g.textAlign='center';for(let i=0;i<3;i++)g.fillText('+',f.x-20+i*20,f.y-40-q*40-i*6);}
    else if(f.k==='wave'){g.translate(f.x,f.y-10);g.rotate(f.ang);const L=f.range*Math.min(1,q*3),gr=g.createLinearGradient(0,0,f.range,0);gr.addColorStop(0,'#ffb02a00');gr.addColorStop(1,'#ffe08add');g.fillStyle=gr;g.fillRect(0,-f.w,L,f.w*2);
      g.strokeStyle='#fff3a0';g.lineWidth=5;g.beginPath();g.ellipse(L,0,10,f.w,0,0,7);g.stroke();}
    g.restore();}
}
// ── HUD
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function hudText(s,x,y,size,col,align){g.font='900 '+size+'px sans-serif';g.textAlign=align||'center';g.lineWidth=4;g.strokeStyle='#000';g.strokeText(s,x,y);g.fillStyle=col||'#fff';g.fillText(s,x,y);}
function drawHud(W,H){
  const md=G.mode,blue='#3d9bff',red='#ff4a4a';
  g.fillStyle='#0a1124cc';rr(g,W/2-180,8,360,58,14);g.fill();
  const tm=Math.max(0,Math.ceil(G.time));
  if(md==='gem'){hudText('💎 '+teamGems(0),W/2-110,46,26,blue);hudText(teamGems(1)+' 💎',W/2+110,46,26,red);hudText(Math.floor(tm/60)+':'+String(tm%60).padStart(2,'0'),W/2,34,18);
    if(G.cd.team>=0)hudText((G.cd.team===G.me.team?'우리 팀':'상대 팀')+' 승리까지 '+Math.ceil(G.cd.t)+'초!',W/2,96,24,G.cd.team===0?blue:red);else hudText('10개 모으고 15초 버티기',W/2,56,11);}
  else if(md==='bounty'){hudText('⭐ '+G.score[0],W/2-110,46,26,blue);hudText(G.score[1]+' ⭐',W/2+110,46,26,red);hudText(Math.floor(tm/60)+':'+String(tm%60).padStart(2,'0'),W/2,40,22);}
  else if(md==='wipe'){hudText('⚔ '+G.score[0],W/2-110,46,26,blue);hudText(G.score[1]+' ⚔',W/2+110,46,26,red);hudText(Math.floor(tm/60)+':'+String(tm%60).padStart(2,'0'),W/2,34,18);hudText('15번 먼저 쓰러뜨리기',W/2,56,11);}
  else if(md==='zone'){const bw=110;for(let i=0;i<2;i++){const x=i?W/2+40:W/2-40-bw;g.fillStyle='#ffffff22';rr(g,x,30,bw,14,7);g.fill();g.fillStyle=i?red:blue;rr(g,i?x:x+bw*(1-G.score[i]/100),30,bw*G.score[i]/100,14,7);g.fill();hudText(Math.floor(G.score[i])+'%',i?x+bw/2:x+bw/2,26,14,i?red:blue);}
    hudText(Math.floor(tm/60)+':'+String(tm%60).padStart(2,'0'),W/2,42,16);hudText(G.zoneOwn===-2?'⚔ 구역 싸움 중!':G.zoneOwn===G.me.team?'우리 팀 점령 중':G.zoneOwn>=0?'상대 팀 점령 중':'가운데 구역을 차지해요',W/2,60,11,G.zoneOwn===0?blue:G.zoneOwn===1?red:'#fff');}
  else if(md==='duo'){hudText('👥 남은 팀 '+aliveTeams(),W/2,36,20);hudText(G.gas.size?'☠ 독가스가 좁혀와요!':'독가스까지 '+Math.max(0,Math.ceil(25-G.t))+'초',W/2,56,12,G.gas.size?'#9aff6a':'#fff');}
  else if(md==='sd'){const left=G.units.filter(alive).length;hudText('💀 남은 사람 '+left,W/2,36,20);hudText(G.gas.size?'☠ 독가스가 좁혀와요!':'독가스까지 '+Math.max(0,Math.ceil(25-G.t))+'초',W/2,56,12,G.gas.size?'#9aff6a':'#fff');}
  else if(md==='ko'){for(let i=0;i<2;i++){g.fillStyle=G.round.wins[0]>i?blue:'#ffffff33';g.beginPath();g.arc(W/2-120+i*26,38,10,0,7);g.fill();g.fillStyle=G.round.wins[1]>i?red:'#ffffff33';g.beginPath();g.arc(W/2+94+i*26,38,10,0,7);g.fill();}
    hudText('라운드 '+G.round.n,W/2,36,20);const a0=G.units.filter(u=>u.team===0&&alive(u)).length,a1=G.units.filter(u=>u.team===1&&alive(u)).length;hudText(a0+' vs '+a1,W/2,56,12);
    if(G.round.between>0)hudText(G.round.last===0?'라운드 승리!':G.round.last===1?'라운드 패배…':'무승부',W/2,H/2-60,40,G.round.last===0?blue:red);}
  // 킬 피드
  G.feed.forEach((m,i)=>{const y=60+i*24;g.globalAlpha=Math.min(1,(4-m.t)*2);g.fillStyle='#0a1124bb';rr(g,W-250,y,200,20,6);g.fill();g.font='bold 12px sans-serif';g.textAlign='left';g.fillStyle=m.ac;g.fillText(m.a,W-244,y+15);g.fillStyle='#fff';g.fillText('  ▶  ',W-244+g.measureText(m.a).width,y+15);g.textAlign='right';g.fillStyle=m.bc;g.fillText(m.b,W-56,y+15);g.globalAlpha=1;});
  // 내 상태 (왼쪽 위)
  const me=G.me;g.fillStyle='#0a1124bb';rr(g,10,10,isTouch?200:300,isTouch?50:74,12);g.fill();
  hudText(me.c.name,18,30,14,'#fff','left');g.font='bold 11px sans-serif';g.textAlign='left';g.fillStyle='#cfe0ff';
  g.fillText((me.gadOn?'🔧'+me.gadLeft:'🔒가젯')+'  '+(me.star?'⭐'+me.star.name:'🔒스타')+'  '+(me.hypOn?'💜'+Math.floor(me.hyp*100)+'%':'🔒하이퍼'),18,48);
  if(!isTouch){g.fillStyle='#ffffffaa';g.fillText('Tab 점수판 · Esc 일시정지 · M 소리',18,68);}
  if(!alive(me)&&!me.out)hudText('부활까지 '+Math.ceil(me.dead)+'초',W/2,H*0.3,28);
  if(me.out&&G.mode==='ko'&&!G.over)hudText('쓰러졌어요 · 팀원을 응원해요!',W/2,H/2,26);
  if(me.out&&SDL(G.mode)&&!G.over)hudText('💀 '+(G.myRank||(G.mode==='duo'?'팀원 응원 중 · ?':'?'))+'등 · 남은 경기를 관전해요',W/2,H*0.3,24);
  if(G.net&&G.net.spec)specUi();else{deathUi();if(alive(G.me))drawControls(W,H);}
  if(G.showScore)drawScoreboard(W,H);
  if(G.intro>0)drawIntro(W,H);
}
function btn(c,b,fill,ring,icon,label,ready,progress){
  g.save();g.globalAlpha=ready?1:0.55;g.fillStyle='#0a1124aa';g.beginPath();g.arc(b.x,b.y,b.r,0,7);g.fill();
  g.fillStyle=fill;g.beginPath();g.arc(b.x,b.y,b.r-5,0,7);g.fill();
  if(progress!=null&&progress<1){g.strokeStyle=ring;g.lineWidth=5;g.beginPath();g.arc(b.x,b.y,b.r-2,-Math.PI/2,-Math.PI/2+progress*Math.PI*2);g.stroke();}
  else{g.strokeStyle=ring;g.lineWidth=4;g.beginPath();g.arc(b.x,b.y,b.r-2,0,7);g.stroke();}
  if(ready&&progress!=null&&progress>=1){g.globalAlpha=0.4+0.4*Math.sin(G.t*8);g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(b.x,b.y,b.r+4,0,7);g.stroke();g.globalAlpha=1;}
  g.font=Math.round(b.r*0.8)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(icon,b.x,b.y+1);g.textBaseline='alphabetic';
  if(label){g.globalAlpha=1;g.font='bold 11px sans-serif';g.lineWidth=3;g.strokeStyle='#000';g.strokeText(label,b.x,b.y+b.r+13);g.fillStyle='#fff';g.fillText(label,b.x,b.y+b.r+13);}
  g.restore();
}
function drawControls(W,H){
  const L=layout(),me=G.me,pc=!isTouch;
  // 이동 조이스틱
  if(isTouch){const m=touch.move,b=m?{x:m.sx,y:m.sy}:L.move;g.save();g.globalAlpha=m?0.5:0.25;g.fillStyle='#fff';g.beginPath();g.arc(b.x,b.y,L.move.r,0,7);g.fill();
    let kx=b.x,ky=b.y;if(m){const dx=m.x-m.sx,dy=m.y-m.sy,l=Math.min(L.move.r,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);kx+=Math.cos(a)*l;ky+=Math.sin(a)*l;}
    g.globalAlpha=0.8;g.fillStyle='#3d8bff';g.beginPath();g.arc(kx,ky,L.move.r*0.45,0,7);g.fill();g.restore();}
  // 공격 조이스틱
  {const a=touch.aim,b=a?{x:a.sx,y:a.sy,r:L.atk.r}:L.atk;g.save();g.globalAlpha=a?0.55:0.35;g.fillStyle='#ff9a2a55';g.beginPath();g.arc(b.x,b.y,L.atk.r,0,7);g.fill();g.strokeStyle='#ff9a2a';g.lineWidth=3;g.stroke();
    let kx=b.x,ky=b.y;if(a&&a.used){kx+=Math.cos(a.ang)*a.frac*L.atk.r;ky+=Math.sin(a.ang)*a.frac*L.atk.r;}
    g.globalAlpha=0.9;g.fillStyle='#ff9a2a';g.beginPath();g.arc(kx,ky,L.atk.r*0.42,0,7);g.fill();g.font=Math.round(L.atk.r*0.45)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText('🎯',kx,ky+1);g.textBaseline='alphabetic';
    if(pc){g.font='bold 11px sans-serif';g.lineWidth=3;g.strokeStyle='#000';g.strokeText('클릭 · Space',L.atk.x,L.atk.y+L.atk.r+13);g.fillStyle='#fff';g.fillText('클릭 · Space',L.atk.x,L.atk.y+L.atk.r+13);}
    g.restore();}
  // 필살기
  const s=touch.sup;
  if(s){g.save();g.globalAlpha=0.45;g.fillStyle='#ffd84a44';g.strokeStyle='#ffd84a';g.lineWidth=3;g.beginPath();g.arc(s.sx,s.sy,s.r,0,7);g.fill();g.stroke();g.restore();}
  btn(g,s?{x:s.sx+(s.used?Math.cos(s.ang)*s.frac*s.r:0),y:s.sy+(s.used?Math.sin(s.ang)*s.frac*s.r:0),r:L.sup.r}:L.sup,'#e0a020','#ffd84a','⭐',pc?'E · 우클릭':'',me.sup>=1,me.sup);
  btn(g,L.gad,me.gadOn?'#3a8a4a':'#444','#7be07b',me.gadOn?'🔧':'🔒',pc?'Q':'',me.gadOn&&me.gadLeft>0&&me.gadCd<=0,me.gadOn?(me.gadCd>0?1-me.gadCd/5:1):null);
  btn(g,L.hyp,me.hypOn?'#7a2ad0':'#444','#c05aff',me.hypOn?'💜':'🔒',pc?'F':'',me.hypOn&&me.hyp>=1,me.hypOn?me.hyp:null);
  if(me.gadOn){g.font='bold 12px sans-serif';g.textAlign='center';g.fillStyle='#fff';g.fillText('×'+me.gadLeft,L.gad.x+L.gad.r*0.75,L.gad.y-L.gad.r*0.7);}
  btn(g,L.pause,'#0a1124','#fff','⏸',pc?'':'',true,null);
  btn(g,L.fs,'#0a1124','#fff',isFS()?'🗗':'⛶','',true,null);
  if(isTouch&&H>W*1.05){g.fillStyle='#0a1124dd';rr(g,W/2-150,H*0.3,300,60,14);g.fill();hudText('📱 가로로 돌리면 더 편해요',W/2,H*0.3+38,17,'#ffd84a');}
}
function drawScoreboard(W,H){
  const list=G.units.slice().sort((a,b)=>a.team-b.team||b.kills-a.kills),w=Math.min(520,W-40),h=40+list.length*26,x=W/2-w/2,y=H/2-h/2;
  g.fillStyle='#0a1124ee';rr(g,x,y,w,h,14);g.fill();g.font='bold 13px sans-serif';
  g.fillStyle='#ffd84a';g.textAlign='left';g.fillText('캐릭터',x+16,y+24);g.textAlign='right';g.fillText('처치',x+w-170,y+24);g.fillText('죽음',x+w-110,y+24);g.fillText('피해',x+w-16,y+24);
  list.forEach((u,i)=>{const yy=y+50+i*26;g.fillStyle=unitCol(u);g.textAlign='left';g.fillText((alive(u)?'':'💀 ')+u.c.name+' ('+u.name+') · '+u.pow,x+16,yy);g.fillStyle='#fff';g.textAlign='right';g.fillText(u.kills,x+w-170,yy);g.fillText(u.deaths,x+w-110,yy);g.fillText(u.dealt,x+w-16,yy);});
}
function drawIntro(W,H){
  const q=G.intro/2.4;g.fillStyle='rgba(10,17,36,'+Math.min(0.92,q*2)+')';g.fillRect(0,0,W,H);
  if(q<0.15)return;
  hudText(MODES[G.mode].icon+' '+MODES[G.mode].name,W/2,H*0.18,32,'#ffd84a');
  if(G.M.team){
    const blue=G.units.filter(u=>u.team===0),red=G.units.filter(u=>u.team===1),slide=(1-Math.min(1,(2.4-G.intro)*3))*W*0.4;
    const cw=Math.min(130,W/8);
    blue.forEach((u,i)=>{const x=W/2-cw*3.3+i*cw*1.05-slide,y=H*0.62;g.fillStyle='#3d8bff55';rr(g,x-cw/2,y-cw*1.2,cw,cw*1.5,12);g.fill();drawBrawler(g,u.c,x,y,1,'idle',G.t+i,cw/90*1);hudText(u.c.name,x,y+20,13);hudText(u.name,x,y+36,11,'#cfe0ff');});
    red.forEach((u,i)=>{const x=W/2+cw*1.2+i*cw*1.05+slide,y=H*0.62;g.fillStyle='#ff4a4a55';rr(g,x-cw/2,y-cw*1.2,cw,cw*1.5,12);g.fill();drawBrawler(g,u.c,x,y,-1,'idle',G.t+i,cw/90*1);hudText(u.c.name,x,y+20,13);hudText(u.name,x,y+36,11,'#ffd0d0');});
    hudText('VS',W/2,H*0.5,54,'#ffd84a');
  }else{hudText(G.M.duo?'2명씩 4팀! 팀원과 끝까지 살아남으세요':G.units.length+'명 중 마지막까지 살아남으세요!',W/2,H*0.5,24);if(G.M.duo){const mate=G.units.find(u=>u!==G.me&&u.team===G.me.team);if(mate){drawBrawler(g,mate.c,W/2+90,H*0.8,-1,'idle',G.t,1.2);hudText('팀원 '+mate.name,W/2+90,H*0.8+18,12,'#9ae0ff');}}drawBrawler(g,G.me.c,W/2,H*0.8,1,'idle',G.t,1.4*1);}
  hudText(MODES[G.mode].desc,W/2,H*0.88,13,'#cfe0ff');
}
function drawWorld(){
  const d=cv.width/cv.clientWidth,W=cv.clientWidth,H=cv.clientHeight,s=screenScale();
  g.setTransform(d,0,0,d,0,0);g.fillStyle=THEME[G.theme].bg;g.fillRect(0,0,W,H);
  g.save();const sh=G.shake>0?G.shake*14:0;g.translate(W/2+rnd(-sh,sh),H/2+rnd(-sh,sh));g.scale(s,s);g.translate(-G.cam.x,-G.cam.y);
  drawFloor();drawItems();
  // 벽과 캐릭터를 줄 순서대로 그려 앞뒤가 자연스럽게
  const units=G.units.filter(alive).sort((a,b)=>a.y-b.y);let ui=0;const V=viewRange();
  for(let r=V.r0;r<V.r1;r++){drawWalls(r,r+1);while(ui<units.length&&units[ui].y<(r+1)*TILE){drawUnit(units[ui]);ui++;}}
  while(ui<units.length){drawUnit(units[ui]);ui++;}
  if(!(G.net&&G.net.spec))drawAim();drawShots();drawBushes();for(const u of units)drawLabel(u);drawFx();drawGas();
  g.restore();drawVignette(W,H);drawHud(W,H);
}

// ═════════ 메뉴 화면 ═════════
const SCREENS=['pass','lobby','brawlers','modes','road','boxOpen','help','pause','result','account','friends','room','roomEntry','queue','connecting'];
let cur='lobby';
function show(id){for(const s of SCREENS)$(s).classList.toggle('hide',s!==id);cur=id;if(id==='lobby')refreshLobby();}
function hideAll(){for(const s of SCREENS)$(s).classList.add('hide');cur='';}
function toast(s){const d=document.createElement('div');d.textContent=s;$('toast').appendChild(d);setTimeout(()=>d.remove(),1400);}
function toggleSound(){P.sound=!P.sound;save();$('btnSound').textContent=P.sound?'🔊':'🔇';if(G&&!G.over)toast(P.sound?'🔊 소리 켬':'🔇 소리 끔');}
function togglePause(){if(!inGame()||G.intro>0)return;G.paused=!G.paused;if(G.paused){show('pause');$('resume').firstChild.textContent=G.net?'경기로 돌아가기 ':'계속하기 ';}else{hideAll();}mouse.down=false;}
function refreshLobby(){
  if(!owns(P.pick))P.pick=P.own[0];
  const b=BRM[P.pick],p=powOf(b.id);
  $('tTro').textContent='🏆 '+totalTro();$('tCoin').textContent='🪙 '+P.coins;$('tPP').textContent='🔷 '+P.pp;$('btnSound').textContent=P.sound?'🔊':'🔇';
  $('heroName').textContent=b.name;
  $('heroInfo').innerHTML='<span class="rar" style="background:'+RAR[b.rar].c+'">'+RAR[b.rar].n+'</span> '+b.role+' · <span class="pow">파워 '+p+'</span> · 🏆 '+tro(b.id)+'<br>'+b.desc;
  const M=MODES[P.mode];$('modeIcon').textContent=M.icon;$('modeName').textContent=M.name;$('btnMode').style.borderTopColor=M.col;
  $('boxCost').textContent=P.boxes>0?'무료 '+P.boxes+'개':'🪙 100';
  {const ps=passState();$('passSub').textContent='티어 '+ps.tier+' / '+PASS.length+(ps.claimable?' · 🎁 '+ps.claimable:'');$('btnPass').classList.toggle('glow',ps.claimable>0);$('btnBoxPP').disabled=P.pp<BOX_PP;}
  if(window.GWNET)window.GWNET.lobbyRefresh();
}
// ═════════ 새 캐릭터 · 등장 컷씬 ═════════
const cutQ=[];let cutOn=null;
function newBrawler(id){if(owns(id))return;P.own.push(id);cutQ.push(id);setTimeout(nextCut,cur==='boxOpen'?1900:300);}
function nextCut(){if(cutOn||!cutQ.length)return;playCut(cutQ.shift(),false);}
// 컷씬: ① 캐릭터와 관련된 예고(실루엣 + 테마 연출)로 기대감을 올리다가 ② 번쩍! 하고 등장
const TEASE={junchi:['rise','깊은 바다에서 가시가 반짝인다…','#7ad8ff'],gtong:['fall','어디선가 쓰레기통 뚜껑이 덜컹거린다…','#9ab0c0'],
  hanchi:['ink','바닥에 먹물이 번지기 시작한다…','#2a2a3a'],dorag:['ember','바삭한 냄새와 함께 불씨가 튄다…','#ff8a2a'],
  energy:['bolt','에너지 충전 중… 92%… 99%…','#46a8ff'],mack:['slash','번뜩이는 칼날이 어둠을 가른다…','#bfe8ff'],
  shark:['fin','수면 아래 지느러미가 맴돈다…','#5a7aa8'],frog:['ripple','개굴… 개굴… 소리가 점점 커진다…','#4caf3a'],
  hamchan:['fall','해바라기씨가 우수수 쏟아진다…','#e9a03a'],yujun:['rise','따뜻한 빛이 하나둘 모여든다…','#9ae89a'],
  eunha:['fall','밤하늘의 별들이 떨리기 시작한다…','#c0a0ff'],president:['spot','경호원들이 길을 연다… 그분이 오신다',"#ffd84a"],
  octo:['tent','여덟 개의 그림자가 꿈틀거린다…','#b05ad8'],puffer:['swell','무언가 점점… 점점… 부풀어 오른다…','#c8e060'],
  crab:['claw','딱! 딱! 어디선가 집게 소리가…','#e0603a'],eel:['bolt','찌릿… 공기가 따끔거린다…','#ffe24a'],
  kimgun:['slash','어디선가 장전 소리가 철컥…','#ffd84a'],steamtrain:['claw','멀리서 기적 소리가 울린다… 뿌우~','#ffd23a'],acidtube:['ember','부글부글 무언가 끓어오른다…','#7aff5a'],
  angler:['bolt','깊은 바다 아래에서 불빛 하나가 깜빡인다…','#ffe27a'],otter:['claw','어디선가 돌 부딪히는 소리가 딱딱…','#8a5a3a'],seagull:['fall','하늘 위에서 끼룩끼룩 소리가…','#9aa8b8'],
  fist:['slash','어딘가에서 샌드백 치는 소리가…','#e0402a'],cornbar:['ember','고소한 냄새와 함께 무언가 튄다…','#f0c837'],healthytooth:['fin','반짝! 새하얀 무언가가 빛난다…','#6ac6ef'],
  starfish:['fall','하늘에서 별 표창이 쏟아진다…','#ffb04a'],swordfish:['slash','물살을 가르는 창끝이 번뜩인다…','#8fc0ff'],lobster:['claw','진군의 북소리와 집게 소리가…','#d8402a'],
  jelly:['bolt','어둠 속에서 보랏빛 번개가 깜빡인다…','#b8a8f8'],urchin:['swell','가시들이 하나둘 곤두선다…','#ff8ad0'],whale:['ripple','바다 전체가 크게 출렁인다…','#3a6aa8'],
  ray:['fin','하늘 위로 커다란 그림자가 스친다…','#5ac0e8'],shrimp:['ember','바다 밑에서 불꽃이 피어오른다…','#ff7a3a'],seahorse:['spot','저 멀리서 조준경이 반짝인다…','#ffe27a'],
  clam:['rise','조개 껍데기가 천천히 열린다…','#ffd0e0'],turtle:['ripple','천 년 동안 잠든 무언가가 깨어난다…','#4a9a6a']};
const TZ=2.6;
let cutSil=null;
function silhouette(b,sc){const c=cutSil||(cutSil=document.createElement('canvas'));c.width=c.height=Math.ceil(300*sc/2)*2;const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
  x.save();x.translate(c.width/2,c.height*0.8);drawBrawler(x,b,0,0,1,'idle',0,sc,false,1);x.restore();x.globalCompositeOperation='source-in';x.fillStyle='#05060c';x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='source-over';return c;}
function teaseFx(x,kind,col,t,q,W,H,k,seed){
  x.save();x.strokeStyle=col;x.fillStyle=col;
  const N=Math.floor(10+q*40);
  for(let i=0;i<N;i++){const h=(Math.sin(i*127.1+seed)*43758.5)%1,rx=Math.abs(h),ry=Math.abs((Math.sin(i*311.7+seed)*24634.6)%1),sp=0.4+ry*0.8;
    if(kind==='rise'){const y=H-((t*sp*0.35+ry)%1)*H*1.1;x.globalAlpha=0.25+q*0.5;x.lineWidth=2*k;x.beginPath();x.arc(rx*W,y,(4+ry*10)*k,0,7);x.stroke();}
    else if(kind==='fall'){const y=((t*sp*0.4+ry)%1)*H*1.1-H*0.05;x.globalAlpha=0.3+q*0.5;x.save();x.translate(rx*W,y);x.rotate(t*3+i);if(col==='#c0a0ff')star5(x,0,0,7*k);else x.fillRect(-5*k,-3*k,10*k,6*k);x.restore();}
    else if(kind==='ember'){const y=H-((t*sp*0.5+ry)%1)*H;x.globalAlpha=(0.3+q*0.6)*(1-((t*sp*0.5+ry)%1));x.beginPath();x.arc(rx*W+Math.sin(t*4+i)*10*k,y,(2+ry*4)*k,0,7);x.fill();}
  }
  x.globalAlpha=1;
  if(kind==='ink'){for(let i=0;i<7;i++){const r=(40+i*30)*k*Math.min(1,q*1.4);x.globalAlpha=0.5;x.fillStyle='#000';x.beginPath();x.arc(W*(0.15+i*0.12),H*(0.3+((i*37)%5)*0.12),r*0.6,0,7);x.fill();}}
  if(kind==='bolt'&&Math.random()<0.08+q*0.4){x.lineWidth=(2+q*4)*k;x.shadowColor=col;x.shadowBlur=20;x.globalAlpha=0.9;x.beginPath();let px=Math.random()*W,py=0;x.moveTo(px,py);while(py<H){px+=(Math.random()-0.5)*80*k;py+=40*k;x.lineTo(px,py);}x.stroke();}
  if(kind==='slash'&&(t*2.2%1)<0.18){const yy=H*(0.2+((Math.floor(t*2.2)*0.37)%0.6));x.lineWidth=(3+q*6)*k;x.globalAlpha=0.9;x.strokeStyle='#fff';x.beginPath();x.moveTo(0,yy+60*k);x.lineTo(W,yy-60*k);x.stroke();}
  if(kind==='fin'){for(let i=0;i<2;i++){const a=t*(1.4+q)+i*Math.PI,cx=W/2+Math.cos(a)*W*0.32,cy=H*0.7+Math.sin(a)*H*0.08;x.globalAlpha=0.8;x.fillStyle='#1a2540';x.beginPath();x.moveTo(cx-24*k,cy);x.lineTo(cx+(Math.cos(a)>0?-8:8)*k,cy-48*k);x.lineTo(cx+24*k,cy);x.fill();x.strokeStyle='#ffffff55';x.lineWidth=2*k;x.beginPath();x.ellipse(cx,cy,40*k,6*k,0,0,7);x.stroke();}}
  if(kind==='ripple'){for(let i=0;i<4;i++){const r=((t*0.8+i/4)%1);x.globalAlpha=(1-r)*0.7;x.lineWidth=3*k;x.beginPath();x.ellipse(W/2,H*0.66,r*W*0.45,r*W*0.12,0,0,7);x.stroke();}}
  if(kind==='spot'){for(let i=0;i<2;i++){const a=Math.sin(t*1.6+i*2)*0.35;x.save();x.translate(W*(i?0.85:0.15),0);x.rotate(i?a+0.45:a-0.45);x.globalAlpha=0.18+q*0.2;x.fillStyle='#fff6c0';x.beginPath();x.moveTo(-10*k,0);x.lineTo(10*k,0);x.lineTo(140*k,H*1.2);x.lineTo(-140*k,H*1.2);x.fill();x.restore();}}
  if(kind==='tent'){x.lineCap='round';for(let i=0;i<8;i++){const side=i%2?1:-1,base=H*(0.15+(i>>1)*0.22);x.globalAlpha=0.75;x.lineWidth=(16-((i>>1)*2))*k;x.strokeStyle='#2a1238';x.beginPath();x.moveTo(side>0?W:0,base);
      for(let j=1;j<=10;j++){const L=j/10*W*0.28*(0.5+q*0.7);x.lineTo((side>0?W-L:L),base+Math.sin(t*3+j*0.7+i)*22*k);}x.stroke();}}
  if(kind==='swell'){const r=(40+q*q*160)*k+Math.sin(t*20)*q*6*k;x.globalAlpha=0.35;x.beginPath();x.arc(W/2,H*0.5,r,0,7);x.fill();x.globalAlpha=0.7;x.strokeStyle='#fff6a0';x.lineWidth=3*k;for(let i=0;i<16;i++){const a=i/16*Math.PI*2;x.beginPath();x.moveTo(W/2+Math.cos(a)*r,H*0.5+Math.sin(a)*r);x.lineTo(W/2+Math.cos(a)*(r+14*k),H*0.5+Math.sin(a)*(r+14*k));x.stroke();}}
  if(kind==='claw'){const sn=Math.abs(Math.sin(t*(4+q*8)));for(const sd of [-1,1]){x.save();x.translate(W/2+sd*W*0.33,H*0.5);x.scale(sd,1);x.globalAlpha=0.85;x.fillStyle='#3a120a';x.beginPath();x.moveTo(0,0);x.arc(0,0,60*k,-0.2-sn*0.6,-0.2);x.fill();x.beginPath();x.moveTo(0,0);x.arc(0,0,60*k,0.2,0.2+sn*0.6);x.fill();x.restore();}}
  x.restore();
}
function playCut(id,replay){
  const b=BRM[id];if(!b)return;if(cutOn&&!replay)return;
  const el=$('cutscene'),cc=$('cutCv'),x=cc.getContext('2d'),R=RAR[b.rar],T=TEASE[id]||['rise','무언가 다가온다…',R.c];
  el.classList.remove('hide');el.classList.remove('go');el.classList.add('tease');cutOn={id,t0:performance.now(),done:false,rev:false,beats:0};
  $('cutName').textContent=b.name;$('cutRar').textContent=R.n;$('cutRar').style.background=R.c;
  $('cutLine').textContent='「'+(CUT[id]||b.desc)+'」';$('cutRole').textContent=b.role+' · ⭐ '+b.sup.name;
  $('cutTag').textContent=replay?'🎬 등장 컷씬':'🎉 새 캐릭터!';$('cutHint').textContent='';
  el.style.setProperty('--rc',R.c);
  const parts=[];for(let i=0;i<90;i++){const a=Math.random()*Math.PI*2,sp=200+Math.random()*620;parts.push({a,sp,r:3+Math.random()*6,c:i%3?R.c:i%2?'#fff':T[2]});}
  const me=cutOn,seed=id.length*13.7;
  function frame(now){
    if(cutOn!==me)return;
    const tt=(now-me.t0)/1000,W=cc.width=cc.clientWidth*devicePixelRatio,H=cc.height=cc.clientHeight*devicePixelRatio,k=devicePixelRatio,M=Math.min(W,H);
    x.setTransform(1,0,0,1,0,0);
    if(tt<TZ){ // ① 예고
      const q=tt/TZ;
      // 심장 박동처럼 점점 빨라지는 소리
      const beatsAt=[0.05,0.9,1.5,1.9,2.2,2.4];if(me.beats<beatsAt.length&&tt>=beatsAt[me.beats]){me.beats++;sfx('beat');}
      const sh=q>0.6?(q-0.6)*18*k:0;x.translate(rnd(-sh,sh),rnd(-sh,sh));
      x.fillStyle='#020308';x.fillRect(-40,-40,W+80,H+80);const bg=x.createRadialGradient(W/2,H*0.5,0,W/2,H*0.5,Math.max(W,H)*0.75);bg.addColorStop(0,T[2]+'55');bg.addColorStop(0.5,'#0a0f22');bg.addColorStop(1,'#020308');x.fillStyle=bg;x.fillRect(-20,-20,W+40,H+40);
      teaseFx(x,T[0],T[2],tt,q,W,H,k,seed);
      // 뒤에서 빛이 점점 강해져요
      const pulse=0.5+0.5*Math.sin(tt*(6+q*14));
      const gl=x.createRadialGradient(W/2,H*0.52,0,W/2,H*0.52,M*(0.2+q*0.35));gl.addColorStop(0,R.c);gl.addColorStop(1,R.c+'00');x.globalAlpha=0.25+q*0.5+pulse*0.15;x.fillStyle=gl;x.fillRect(0,0,W,H);x.globalAlpha=1;
      // 실루엣
      const sc=M/320*(0.75+q*0.2),sil=silhouette(b,sc);x.drawImage(sil,W/2-sil.width/2,H*0.62-sil.height*0.8);
      x.globalAlpha=0.9;x.font='900 '+Math.round(54*k*(0.9+pulse*0.1))+'px system-ui,sans-serif';x.textAlign='center';x.fillStyle='#fff';x.strokeStyle='#000';x.lineWidth=6*k;
      x.strokeText('?',W/2,H*0.62-sil.height*0.85);x.fillText('?',W/2,H*0.62-sil.height*0.85);x.globalAlpha=1;
      // 가운데로 빛이 갈라져요
      if(q>0.72){const w=(q-0.72)/0.28;x.fillStyle='#fff';x.globalAlpha=0.9;x.fillRect(W/2-w*w*W*0.5,0,w*w*W,H);x.globalAlpha=1;}
      // 레터박스
      x.fillStyle='#000';const lb=H*0.1;x.fillRect(0,-20,W,lb+20);x.fillRect(0,H-lb,W,lb+20);
      const n=Math.min(T[1].length,Math.floor(tt*22));if($('cutHint').textContent.length!==n)$('cutHint').textContent=T[1].slice(0,n);
    }else{ // ② 등장
      if(!me.rev){me.rev=true;el.classList.remove('tease');void el.offsetWidth;el.classList.add('go');sfx('super');setTimeout(()=>{if(cutOn===me)sfx('win');},500);}
      const t=tt-TZ;
      const bg=x.createRadialGradient(W/2,H*0.45,0,W/2,H*0.45,Math.max(W,H)*0.7);bg.addColorStop(0,R.c);bg.addColorStop(0.35,'#1a2550');bg.addColorStop(1,'#060a18');x.fillStyle=bg;x.fillRect(0,0,W,H);
      teaseFx(x,T[0],T[2],tt,0.35,W,H,k,seed);
      x.save();x.translate(W/2,H*0.45);x.rotate(t*0.35);x.globalAlpha=Math.min(0.35,t*0.6);x.fillStyle='#ffffff';
      for(let i=0;i<14;i++){x.rotate(Math.PI*2/14);x.beginPath();x.moveTo(0,0);x.lineTo(-40*k,-Math.max(W,H));x.lineTo(40*k,-Math.max(W,H));x.closePath();x.fill();}x.restore();
      const e=Math.min(1,t/0.5),bounce=e<1?1-Math.pow(1-e,3)*Math.cos(e*Math.PI*2.5):1;
      const sc=(M/260)*bounce;
      x.save();x.globalAlpha=0.35;x.fillStyle='#000';x.beginPath();x.ellipse(W/2,H*0.62,90*sc*0.9,20*sc*0.9,0,0,7);x.fill();x.restore();
      const st=t>0.9&&(t%1.6)<0.5?'attack':'idle';
      x.save();x.translate(W/2,H*0.62);drawBrawler(x,b,0,0,1,st,st==='attack'?(t%1.6):t,sc,false,1);x.restore();
      for(const p of parts){const d=p.sp*t*k*(1-Math.min(1,t/2.2)*0.5);x.globalAlpha=Math.max(0,1-t/2.4);x.fillStyle=p.c;x.beginPath();x.arc(W/2+Math.cos(p.a)*d,H*0.45+Math.sin(p.a)*d,p.r*k,0,7);x.fill();}x.globalAlpha=1;
      if(t<0.45){x.fillStyle='rgba(255,255,255,'+Math.max(0,1-t/0.45)+')';x.fillRect(0,0,W,H);}
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function closeCut(){if(!cutOn)return;const el=performance.now()-cutOn.t0;
  if(el<TZ*1000){cutOn.t0=performance.now()-TZ*1000;return;} // 예고 중에 누르면 바로 등장
  if(el<TZ*1000+900)return;cutOn=null;$('cutscene').classList.add('hide');if(cur==='brawlers')buildBrawlers();if(cur==='lobby')refreshLobby();setTimeout(nextCut,200);}
$('cutscene').addEventListener('click',closeCut);
addEventListener('keydown',e=>{if(cutOn&&(e.code==='Enter'||e.code==='Space'||e.code==='Escape')){e.preventDefault();e.stopImmediatePropagation();closeCut();}},true);

// ═════════ 건우 패스 (배틀패스) ═════════
const PASS_XP=200,GOLD_COST=1000;
const PASS=(()=>{const L=[];for(let i=1;i<=30;i++){
  const f=i===10?{b:'crab'}:i%5===0?{box:1}:i%3===0?{pp:40+i*2}:{coins:40+i*3};
  const g2=i===30?{b:'eel'}:i===20?{box:3}:i%5===0?{box:2}:i%2?{pp:80+i*4}:{coins:100+i*6};
  L.push({f,g:g2});}return L;})();
function passData(){P.pass=P.pass||{xp:0,f:[],g:[],gold:false};return P.pass;}
function passState(){const d=passData(),tier=Math.min(PASS.length,Math.floor(d.xp/PASS_XP));let claimable=0;
  for(let i=0;i<tier;i++){if(!d.f.includes(i))claimable++;if(d.gold&&!d.g.includes(i))claimable++;}return {tier,claimable,d};}
function passXp(n){if(!n)return;const d=passData(),before=Math.floor(d.xp/PASS_XP);d.xp+=n;const after=Math.floor(d.xp/PASS_XP);if(after>before&&before<PASS.length)setTimeout(()=>toast('🎫 건우 패스 티어 '+Math.min(after,PASS.length)+' 달성!'),1500);}
const rwText=r=>r.b?'🎉 '+BRM[r.b].name:r.box?'🎁 박스 '+r.box+'개':r.pp?'🔷 '+r.pp:'🪙 '+r.coins;
function giveReward(r){if(r.b){if(!owns(r.b))newBrawler(r.b);else P.pp+=200;}if(r.box)P.boxes+=r.box;if(r.pp)P.pp+=r.pp;if(r.coins)P.coins+=r.coins;}
function claimPass(i,lane){const {tier,d}=passState();if(i>=tier)return;const arr=lane==='g'?d.g:d.f;if(arr.includes(i)||(lane==='g'&&!d.gold))return;
  arr.push(i);const r=PASS[i][lane];giveReward(r);save();sfx('gem');toast('🎫 '+rwText(r)+(r.b&&!owns(r.b)?'':''));buildPass();}
function claimAll(){const {tier,d}=passState();for(let i=0;i<tier;i++){if(!d.f.includes(i)){d.f.push(i);giveReward(PASS[i].f);}if(d.gold&&!d.g.includes(i)){d.g.push(i);giveReward(PASS[i].g);}}save();sfx('super');buildPass();}
function buyGold(){const d=passData();if(d.gold)return;if(P.coins<GOLD_COST){toast('🪙 코인이 '+GOLD_COST+'개 필요해요');return;}if(!confirm('🪙 '+GOLD_COST+'으로 골드 패스를 열까요? (아래 줄 보상을 모두 받을 수 있어요)'))return;P.coins-=GOLD_COST;d.gold=true;save();sfx('super');toast('✨ 골드 패스를 열었어요!');buildPass();}
function openPass(){show('pass');buildPass();}
function buildPass(){
  const {tier,claimable,d}=passState(),inT=d.xp%PASS_XP,max=tier>=PASS.length;
  $('passTier').textContent='티어 '+tier+' / '+PASS.length;
  $('passBar').style.width=(max?100:inT/PASS_XP*100)+'%';$('passXpTxt').textContent=max?'최고 티어!':inT+' / '+PASS_XP+' XP';
  $('passGold').textContent=d.gold?'✨ 골드 패스 보유 중':'✨ 골드 패스 열기 · 🪙 '+GOLD_COST;$('passGold').disabled=d.gold;
  $('passAll').disabled=!claimable;$('passAll').textContent='🎁 모두 받기'+(claimable?' ('+claimable+')':'');
  const box=$('passList');box.innerHTML='';
  PASS.forEach((t,i)=>{const col=document.createElement('div');col.className='pt'+(i<tier?' done':'')+(i===tier?' now':'');
    const cell=(lane)=>{const r=t[lane],got=(lane==='g'?d.g:d.f).includes(i),can=i<tier&&!got&&(lane==='f'||d.gold),lock=lane==='g'&&!d.gold;
      const el=document.createElement('button');el.className='pc '+lane+(got?' got':'')+(can?' can':'')+(lock?' lock':'')+(r.b?' br':'');
      if(r.b){const c=document.createElement('canvas');c.width=70;c.height=60;paintIcon(c,BRM[r.b],0.6);onImages(()=>paintIcon(c,BRM[r.b],0.6));el.appendChild(c);}
      el.insertAdjacentHTML('beforeend','<span>'+rwText(r)+'</span>'+(got?'<i>✔</i>':lock?'<i>🔒</i>':''));
      el.onclick=()=>{if(can)claimPass(i,lane);else if(r.b&&owns(r.b))playCut(r.b,true);};return el;};
    col.insertAdjacentHTML('beforeend','<b class="tn">'+(i+1)+'</b>');col.appendChild(cell('f'));col.appendChild(cell('g'));box.appendChild(col);});
  const now=box.querySelector('.now');if(now)now.scrollIntoView({inline:'center',block:'nearest'});
}
$('btnPass').onclick=openPass;$('passGold').onclick=buyGold;$('passAll').onclick=claimAll;
function cycleHero(dir){const list=BR.filter(b=>owns(b.id)).map(b=>b.id);let i=list.indexOf(P.pick);i=(i+dir+list.length)%list.length;P.pick=list[i];save();refreshLobby();sfx('btn');}
function paintIcon(c,b,scale){const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);drawBrawler(x,b,c.width/2,c.height-6,1,'idle',0,scale);}
function onImages(fn){for(const im of Object.values(IMG))if(!ok(im))im.addEventListener('load',fn,{once:true});}
let brSel=null;
function buildBrawlers(){
  const grid=$('brGrid');grid.innerHTML='';brSel=brSel||P.pick;
  $('brCount').textContent=P.own.length+' / '+BR.length;
  for(const b of BR){const d=document.createElement('div');d.className='bcard'+(b.id===brSel?' on':'')+(owns(b.id)?'':' locked');d.style.setProperty('--rc',RAR[b.rar].c);
    const c=document.createElement('canvas');c.width=110;c.height=100;paintIcon(c,b,0.9);onImages(()=>paintIcon(c,b,0.9));
    d.append(c);d.insertAdjacentHTML('beforeend','<b>'+b.name+'</b>'+(owns(b.id)?'<span class="tro">🏆'+tro(b.id)+'</span><span class="pow">'+powOf(b.id)+'</span>':'<span class="tro">🔒</span>')+'<div class="rb" style="background:'+RAR[b.rar].c+'"></div>');
    d.onclick=()=>{brSel=b.id;if(owns(b.id)){P.pick=b.id;save();}sfx('btn');buildBrawlers();};grid.appendChild(d);}
  const b=BRM[brSel],p=powOf(b.id),own=owns(b.id),det=$('brDetail');
  const dps=Math.round(b.atk.dmg*(b.atk.n||1)*powMult(p)*DMG_SCALE);
  const road=ROAD.find(r=>r.b===b.id);
  det.innerHTML='<h2>'+b.name+'</h2><span class="rar" style="background:'+RAR[b.rar].c+'">'+RAR[b.rar].n+'</span> '+b.role+(own?' · <span class="pow">파워 '+p+'</span>':'')+
    '<canvas width="150" height="130"></canvas><p>'+b.desc+'</p>'+
    '<div class="stat"><span>❤ 체력</span><b>'+Math.round(b.hp*powMult(p))+'</b></div><div class="stat"><span>⚔ 공격 1회</span><b>'+dps+'</b></div><div class="stat"><span>🎯 사거리</span><b>'+(b.atk.range||'-')+'</b></div><div class="stat"><span>💨 이동 속도</span><b>'+b.spd+'</b></div><div class="stat"><span>🔄 재장전</span><b>'+b.atk.reload+'초</b></div>'+
    '<div class="abil"><b>⭐ 필살기 · '+b.sup.name+'</b><br>'+b.sup.d+'</div>'+
    '<div class="abil'+(p>=GAD_POW?'':' off')+'"><b>🔧 가젯 · '+b.gad.name+'</b> (파워 '+GAD_POW+')<br>'+b.gad.d+' · 한 판에 3번</div>'+
    '<div class="abil'+(p>=STAR_POW?'':' off')+'"><b>🌟 스타 파워 · '+b.star.name+'</b> (파워 '+STAR_POW+')<br>'+b.star.d+'</div>'+
    '<div class="abil'+(p>=HYP_POW?'':' off')+'"><b>💜 '+HYPER.name+'</b> (파워 '+HYP_POW+')<br>'+HYPER.d+'</div>'+
    (own?(p<POW_MAX?'<div class="row"><button id="upBtn">업그레이드 → 파워 '+(p+1)+'<br><small>🔷 '+UP_PP[p-1]+' · 🪙 '+UP_COIN[p-1]+'</small> <kbd>U</kbd></button></div>':'<p><b>최대 파워!</b></p>')
      :'<p>🔒 '+(road?'트로피 로드 '+road.t+'🏆에서 열려요. ':'')+(PASS.some(t=>t.f.b===b.id||t.g.b===b.id)?'건우 패스에서 열려요. ':'')+'건우 박스에서도 나와요.</p>')+
    (own?'<div class="row"><button id="cutBtn" class="cut-btn">🎬 등장 컷씬 다시 보기</button></div>':'');
  const c=det.querySelector('canvas');paintIcon(c,b,1.2);onImages(()=>paintIcon(c,b,1.2));
  const cb=$('cutBtn');if(cb)cb.onclick=()=>playCut(b.id,true);
  const ub=$('upBtn');if(ub){ub.disabled=P.pp<UP_PP[p-1]||P.coins<UP_COIN[p-1];ub.onclick=()=>upgrade(b.id);}
}
function upgrade(id){
  const p=powOf(id);if(!owns(id)||p>=POW_MAX)return;
  if(P.pp<UP_PP[p-1]||P.coins<UP_COIN[p-1]){toast('🔷 파워 포인트나 🪙 코인이 모자라요');return;}
  P.pp-=UP_PP[p-1];P.coins-=UP_COIN[p-1];P.pow[id]=p+1;save();sfx('super');
  toast(BRM[id].name+' 파워 '+(p+1)+'!'+(p+1===GAD_POW?' 🔧 가젯 열림':p+1===STAR_POW?' 🌟 스타 파워 열림':p+1===HYP_POW?' 💜 하이퍼차지 열림':''));
  if(cur==='brawlers')buildBrawlers();else refreshLobby();
}
function buildModes(){
  const box=$('modeGrid');box.innerHTML='';
  MODE_KEYS.forEach((k,i)=>{const M=MODES[k],d=document.createElement('div');d.className='mcard'+(k===P.mode?' on':'');d.style.setProperty('--rc',M.col);
    d.innerHTML='<div class="ic">'+M.icon+'</div><b>'+M.name+' <kbd>'+(i+1)+'</kbd></b><small>'+M.desc+'</small>';d.onclick=()=>pickMode(k);box.appendChild(d);});
}
function pickMode(k){P.mode=k;save();sfx('btn');show('lobby');}
function buildRoad(){
  const tt=totalTro();$('roadTro').textContent='🏆 '+tt;const box=$('roadList');box.innerHTML='';let first=null;
  ROAD.forEach((r,i)=>{const d=document.createElement('div');const done=i<P.road;d.className='rstep'+(done?' done':i===P.road?' next':'');
    d.innerHTML='<div class="rt">🏆 '+r.t+'</div>';
    if(r.b){const c=document.createElement('canvas');c.width=70;c.height=60;paintIcon(c,BRM[r.b],0.6);onImages(()=>paintIcon(c,BRM[r.b],0.6));d.appendChild(c);d.insertAdjacentHTML('beforeend','<div>'+BRM[r.b].name+'</div>');}
    else d.insertAdjacentHTML('beforeend','<div class="ri">'+(r.coins?'🪙':r.pp?'🔷':'🎁')+'</div><div>'+(r.coins?r.coins+' 코인':r.pp?r.pp+' 파워 포인트':'건우 박스 '+r.box+'개')+'</div>');
    d.insertAdjacentHTML('beforeend','<small>'+(done?'✅ 받음':tt>=r.t?'곧 받아요':'')+'</small>');
    if(i===P.road)first=d;box.appendChild(d);});
  if(first)setTimeout(()=>first.scrollIntoView({inline:'center',block:'nearest'}),30);
}
const BOX_PP=150;
function openBox(cur){
  if(cur==='pp'){if(P.pp<BOX_PP){toast('🔷 마름모가 모자라요 ('+BOX_PP+' 필요)');return;}P.pp-=BOX_PP;}
  else if(P.boxes>0)P.boxes--;else if(P.coins>=100)P.coins-=100;else{toast('🪙 코인이 모자라요 (100 필요) · 🔷 마름모로도 열 수 있어요');return;}
  const rewards=[];const c=Math.round(rnd(20,70)),pp=Math.round(rnd(20,70));P.coins+=c;P.pp+=pp;rewards.push({s:'🪙 '+c},{s:'🔷 '+pp});
  const CH={rare:0.14,sup:0.07,epic:0.035,myth:0.016,leg:0.009};
  for(const [rk,ch] of Object.entries(CH)){if(Math.random()<ch){const pool=BR.filter(b=>b.rar===rk&&!owns(b.id));if(pool.length){const b=pool[Math.floor(Math.random()*pool.length)];newBrawler(b.id);rewards.push({b});break;}}}
  save();sfx('box');show('boxOpen');
  const anim=$('boxAnim'),rw=$('boxRewards');anim.classList.remove('open');anim.style.display='';rw.innerHTML='';$('boxOk').style.visibility='hidden';
  setTimeout(()=>{anim.classList.add('open');sfx('super');},700);
  setTimeout(()=>{anim.style.display='none';rewards.forEach((r,i)=>{const d=document.createElement('div');d.className='rw'+(r.b?' new':'');d.style.animationDelay=(i*0.25)+'s';
    if(r.b){const cc=document.createElement('canvas');cc.width=110;cc.height=96;paintIcon(cc,r.b,0.95);d.appendChild(cc);d.insertAdjacentHTML('beforeend','🎉 새 캐릭터!<br>'+r.b.name+'<br><span class="rar" style="background:'+RAR[r.b.rar].c+'">'+RAR[r.b.rar].n+'</span>');}
    else d.textContent=r.s;rw.appendChild(d);});$('boxOk').style.visibility='';},1200);
}
function start(){if(!owns(P.pick))P.pick=P.own[0];if(window.GWNET&&window.GWNET.ready())return window.GWNET.queue();newGame();}
function startSolo(){if(!owns(P.pick))P.pick=P.own[0];newGame();}
// 방장이 서바이벌에서 먼저 쓰러져도 다른 사람 경기가 끝날 때까지는 계속 계산해야 해요
const resultLocked=()=>!!(G&&G.net&&G.net.role==='host'&&!G.done);
function refreshResultButtons(){const lock=resultLocked();$('again').disabled=lock;$('toLobby').disabled=lock;
  if(lock)$('resSub').dataset.wait='1';const left=G?G.units.filter(alive).length:0;
  if(lock){$('resRewards').dataset.x='';const w=document.getElementById('resWait')||Object.assign(document.createElement('p'),{id:'resWait',className:'note'});w.textContent='⏳ 내가 방장이라 다른 사람 경기가 끝날 때까지 기다려 주세요 (남은 사람 '+left+'명)';$('resRewards').after(w);}
  else{const w=document.getElementById('resWait');if(w)w.remove();}}
setInterval(()=>{if(cur==='result'&&G)refreshResultButtons();},1000);
function again(){const n=G&&G.net;leaveGame();if(n&&n.friendly&&window.GWNET.inRoom())return show('room');if(n&&window.GWNET.ready())return window.GWNET.queue(n.mode);newGame();}
function leaveGame(){if(G&&G.net&&!G.done)window.GWNET.send({t:'leaveMatch'});G=null;}
function menuKey(e,act){
  if(e.repeat)return;
  if(cur==='lobby'){
    if(e.code==='Enter'||e.code==='Space'){e.preventDefault();start();}
    else if(e.code==='ArrowLeft')cycleHero(-1);else if(e.code==='ArrowRight')cycleHero(1);
    else if(act==='brawlers'){brSel=P.pick;show('brawlers');buildBrawlers();}
    else if(act==='modes'){show('modes');buildModes();}
    else if(act==='road'){show('road');buildRoad();}
    else if(act==='box')openBox();
    else if(act==='pass')openPass();
    else if(act==='help')show('help');
    else if(act==='sound')toggleSound();
    else if(act==='upgrade')upgrade(P.pick);
    else if(act==='friendly')window.GWNET.openFriendly();
    else if(act==='solo')startSolo();
    else if(act==='account')show('account');
    else if(act==='friends')window.GWNET.openFriends();
  }
  else if(cur==='account'||cur==='friends'||cur==='roomEntry'){if(e.code==='Escape'&&!/INPUT/.test(document.activeElement.tagName))show('lobby');}
  else if(cur==='room'){if(/INPUT/.test(document.activeElement.tagName))return;if(e.code==='Escape')window.GWNET.leaveRoom();else if(e.code==='Enter')window.GWNET.roomStart();}
  else if(cur==='queue'){if(e.code==='Escape')window.GWNET.unqueue();}else if(cur==='modes'){const n=parseInt(e.key,10);if(n>=1&&n<=MODE_KEYS.length)pickMode(MODE_KEYS[n-1]);else if(e.code==='Escape')show('lobby');}
  else if(cur==='brawlers'){if(e.code==='Escape')show('lobby');else if(act==='upgrade'&&brSel)upgrade(brSel);}
  else if(cur==='road'||cur==='help'||cur==='pass'){if(e.code==='Escape')show('lobby');}
  else if(cur==='boxOpen'){if((e.code==='Enter'||e.code==='Escape')&&$('boxOk').style.visibility!=='hidden')show('lobby');}
  else if(cur==='result'){if(resultLocked())return;if(e.code==='Enter'){again();}else if(e.code==='Escape'){leaveGame();show('lobby');}}
}
// 버튼 연결
$('btnPlay').onclick=start;$('btnSolo').onclick=startSolo;
$('btnBrawlers').onclick=()=>{brSel=P.pick;show('brawlers');buildBrawlers();};
$('btnMode').onclick=()=>{show('modes');buildModes();};
$('btnRoad').onclick=()=>{show('road');buildRoad();};
$('btnBox').onclick=()=>openBox();$('btnBoxPP').onclick=()=>openBox('pp');
$('btnHelp').onclick=()=>show('help');
$('btnSound').onclick=toggleSound;
$('heroPrev').onclick=()=>cycleHero(-1);$('heroNext').onclick=()=>cycleHero(1);
for(const b of document.querySelectorAll('.backbtn'))b.onclick=()=>show('lobby');
$('boxOk').onclick=()=>show('lobby');
$('again').onclick=()=>{if(!resultLocked())again();};$('toLobby').onclick=()=>{if(resultLocked())return;leaveGame();show('lobby');};
$('resume').onclick=togglePause;
$('quit').onclick=()=>{if(!G)return;G.paused=false;if(G.net){window.GWNET.send({t:'leaveMatch'});const n=G.net;G.net=null;G.done=true;if(n.role==='guest'||!SDL(G.mode)){G.me.out=true;endGame(SDL(G.mode)?null:1-G.me.team);}else{G.me.out=true;endGame(null);}return;}if(G.mode==='sd'){G.me.out=true;G.place.push(G.me);}endGame(1);};
document.addEventListener('click',e=>{if(e.target.closest('button'))sfx('btn');},true);

// ═════════ 온라인 대전: 방장 ↔ 손님 동기화 ═════════
// 방장 브라우저가 계산하고 0.05초마다 상태(snap)를 보내요. 손님은 이동·조준(in)과 공격 명령을 보내요.
const SYNC=['x','y','hp','max','ammo','reload','sup','hyp','hyperT','shieldT','invisT','slow','dead','out','gems','cubes','bounty','atkT','aim','face','moving','z','kills','deaths','dealt','gadLeft','gadCd','lastShot','lastHit','vx','vy','hitFlash','stun','speedT','speedV','spawnT','spinT','rageT','inflT','vampT','glideT','surfT','dodgeT','beamT','bubbleT','reflectT','barrageT','parryT','warT','flurryT','biteT','gatT','swallowT','markT','rootT','anchorT'];
const r1=v=>typeof v==='number'?Math.round(v*100)/100:v;
function buildSnap(){
  const s={t:r1(G.t),time:r1(G.time),score:G.score.map(r1),zo:G.zoneOwn,cd:G.cd,gas:G.gas,round:G.round,gem:r1(G.gemTimer),feed:G.feed,done:G.done,
    u:G.units.map(u=>{const a=SYNC.map(k=>r1(u[k]===true?1:u[k]===false?0:u[k]||0));a.push(u.dash?(u.dash.a.look||'d'):0,u.burn?1:0);return a;}),
    sh:G.shots.map(x=>x.kind==='lob'?{k:'l',o:G.units.indexOf(x.owner),x0:r1(x.x0),y0:r1(x.y0),tx:r1(x.tx),ty:r1(x.ty),t:r1(x.t),d:x.dur,rad:x.rad,col:x.col,lk:x.look,b:x.big?1:0,m:x.meteor?1:0}
      :{o:G.units.indexOf(x.owner),x:r1(x.x),y:r1(x.y),vx:r1(x.vx),vy:r1(x.vy),r:x.r,col:x.col,lk:x.look,l:r1(x.left),rg:x.range,t:r1(x.t)}),
    it:G.items.map(i=>[i.k,r1(i.x),r1(i.y)]),z:G.zones.map(z=>[r1(z.x),r1(z.y),z.team,z.rad,r1(z.t),z.max,z.kind||'',z.ang!=null?+z.ang.toFixed(2):0]),
    fx:G.fxNew.map(f=>{const o=Object.assign({},f);delete o.t;for(const k in o)o[k]=r1(o[k]);return o;}),tl:G.tileNew};
  G.fxNew=[];G.tileNew=[];return s;
}
function applySnap(s){
  if(!G)return;
  G.t=s.t;G.time=s.time;G.score=s.score;G.zoneOwn=s.zo;G.cd=s.cd;G.gas=s.gas;G.round=s.round;G.gemTimer=s.gem;G.feed=s.feed;
  s.u.forEach((a,i)=>{const u=G.units[i];if(!u)return;
    const mine=u===G.me&&!G.net.spec,px=u.tx,py=u.ty,pt=u.snapAt,now=performance.now();
    SYNC.forEach((k,j)=>{let v=a[j];if(mine&&(k==='aim'||k==='face'||k==='moving'))return;if(k==='out'||k==='moving')v=!!v;if(k==='x'){u.tx=v;return;}if(k==='y'){u.ty=v;return;}u[k]=v;});
    // 받은 위치 두 개로 속도를 어림해요 → 다음 위치가 올 때까지 그 속도로 부드럽게 이어 그려요
    {const ddt=(now-(pt||0))/1000;if(px!=null&&ddt>0.008&&ddt<0.25){const vx=clamp((u.tx-px)/ddt,-1600,1600),vy=clamp((u.ty-py)/ddt,-1600,1600);
      if(Math.hypot(u.tx-px,u.ty-py)>200){u.svx=0;u.svy=0;}else{u.svx=(u.svx||0)*0.4+vx*0.6;u.svy=(u.svy||0)*0.4+vy*0.6;}}else{u.svx=0;u.svy=0;}u.snapAt=now;}
    if(mine){u.lastSnap=now;}
    else if(u.tx==null||Math.hypot(u.tx-u.x,u.ty-u.y)>160||u.dead>0){u.x=u.tx;u.y=u.ty;}
    const dl=a[SYNC.length];u.dash=dl?{a:{look:dl}}:null;u.burn=a[SYNC.length+1]?{t:1}:null;});
  G.shots=s.sh.map(x=>x.k==='l'?{kind:'lob',owner:G.units[x.o]||G.units[0],team:(G.units[x.o]||{}).team,x0:x.x0,y0:x.y0,tx:x.tx,ty:x.ty,t:x.t,dur:x.d,rad:x.rad,col:x.col,look:x.lk,big:!!x.b,meteor:!!x.m}
    :{owner:G.units[x.o]||G.units[0],team:(G.units[x.o]||{}).team,x:x.x,y:x.y,vx:x.vx,vy:x.vy,r:x.r,col:x.col,look:x.lk,left:x.l,range:x.rg,t:x.t});
  G.items=s.it.map(([k,x,y])=>({k,x,y,t:1}));
  G.zones=s.z.map(([x,y,team,rad,t,max,kind,ang])=>({x,y,team,rad,t,max,kind,ang}));
  for(const f of s.fx){f.t=0;G.fx.push(f);if(f.k==='boom')sfx('die');}
  for(const [c,r,ch,hp] of s.tl){if(G.map[r])G.map[r][c]=ch;if(hp!=null){G.boxHp[r*G.W+c]=hp;G.boxHit[r*G.W+c]=G.t;}}
}
function guestUpdate(dt){
  if(G.intro>0){G.intro=Math.max(0,G.intro-dt);}
  G.t+=dt;G.shake=Math.max(0,G.shake-dt);
  const spec=G.net.spec;
  const nowMs=performance.now();
  // 위치는 (받은 위치 + 속도 × 지난 시간)을 향해 부드럽게 따라가요. 받는 간격 사이에도 끊기지 않아요.
  const follow=(u,k)=>{const age=Math.min(0.12,(nowMs-(u.snapAt||nowMs))/1000),ex=u.tx+(u.svx||0)*age,ey=u.ty+(u.svy||0)*age;u.x+=(ex-u.x)*k;u.y+=(ey-u.y)*k;};
  for(const u of G.units){if(u.tx!=null&&(u!==G.me||spec))follow(u,Math.min(1,dt*16));u.anim+=dt;u.atkT=Math.max(0,u.atkT-dt);u.hitFlash=Math.max(0,u.hitFlash-dt);}
  for(const x of G.shots){x.t+=dt;if(x.kind!=='lob'){x.x+=x.vx*dt;x.y+=x.vy*dt;x.left-=Math.hypot(x.vx,x.vy)*dt;}}
  G.shots=G.shots.filter(x=>x.kind==='lob'?x.t<x.dur:x.left>0);
  updateFx(dt);
  // 내 입력 보내기 (초당 30번)
  const me=G.me;let mx=0,my=0;
  if(spec){G.cam.x+=(me.x-G.cam.x)*Math.min(1,dt*6);G.cam.y+=(me.y-20-G.cam.y)*Math.min(1,dt*6);clampCam();return;}
  if(alive(me)&&!G.paused&&G.intro<=0)[mx,my]=localInput(me);
  // 내 캐릭터는 바로 움직여요 (예측). 방장 위치와 많이 다르면 천천히 맞춰요 → 손님도 방장처럼 반응이 빨라요
  if(me.tx!=null){
    const err=Math.hypot(me.tx-me.x,me.ty-me.y),special=me.dead>0||me.out||me.dash||(me.z||0)>1||me.stun>0||me.glideT>0||me.surfT>0||me.rootT>0;
    const l=Math.hypot(mx,my);
    if(me.dead>0||me.out||err>260){me.x=me.tx;me.y=me.ty;}
    else if(special)follow(me,Math.min(1,dt*20)); // 필살기·대시 중에는 서버 위치를 부드럽게 따라가요
    else{
      if(l>0&&G.intro<=0){const spd=me.c.spd*(me.star&&me.star.k==='speed'?1+me.star.v:1)*(me.slow>0?0.6:1)*(me.speedT>0?1+me.speedV:1)*(me.hyperT>0?1.25:1)*(me.rageT>0?1.35:1)*(me.spinT>0?1.3:1);
        const st=spd*dt*Math.min(1,l)/l,ox=me.x,oy=me.y;moveUnit(me,mx*st,my*st);if(Math.abs(mx)>0.1)me.face=mx<0?-1:1;me.moving=Math.hypot(me.x-ox,me.y-oy)>0.2;}
      // 움직이는 중엔 지연만큼의 차이는 그대로 두고, 멈추면 정확히 맞춰요
      const allow=l>0?Math.max(24,me.c.spd*0.35):4;
      if(err>allow){const k=Math.min(1,dt*(l>0?3:10));me.x+=(me.tx-me.x)*k*(1-allow/err);me.y+=(me.ty-me.y)*k*(1-allow/err);}
    }
  }
  G.inT-=dt;if(G.inT<=0||G.cmds.length){G.inT=1/30;window.GWNET.send({t:'in',mx:+mx.toFixed(2),my:+my.toFixed(2),aim:+me.aim.toFixed(3),cmds:G.cmds});G.cmds=[];}
  if(G.mode==='duo'&&!G.myRank&&!G.units.some(u=>u.team===me.team&&alive(u)))G.myRank=aliveTeams()+1;
  if(G.mode==='sd'&&me.out&&!G.myRank)G.myRank=G.units.filter(alive).length+1;
  const ct=camTarget(),dd=ct!==me;
  const tx=ct.x+(isTouch||dd?0:clamp((mouse.x-cv.clientWidth/2)*0.08,-60,60)),ty=ct.y-20+(isTouch||dd?0:clamp((mouse.y-cv.clientHeight/2)*0.08,-40,40));
  G.cam.x+=(tx-G.cam.x)*Math.min(1,dt*6);G.cam.y+=(ty-G.cam.y)*Math.min(1,dt*6);clampCam();
}
// 방장: 손님 입력 받기
function hostInput(o){
  if(!G||!G.net||G.net.role!=='host')return;
  G.inputs[o.from]={mx:clamp(+o.mx||0,-1,1),my:clamp(+o.my||0,-1,1),aim:+o.aim||0};
  const u=G.units.find(x=>x.remote===o.from);if(!u)return;
  for(const c of (o.cmds||[]).slice(0,6)){
    if(c.c==='atk')fire(u,+c.ang||0,false,+c.frac);else if(c.c==='sup')fire(u,+c.ang||0,true,+c.frac);
    else if(c.c==='gad')useGadget(u);else if(c.c==='hyp')useHyper(u);}
}
function hostPlayerLeft(uid){
  if(!G)return;const u=G.units.find(x=>x.remote===uid);if(!u)return;
  u.remote=null;u.bot=true;u.ai.skill=0.6;u.name+='(AI)';G.feed.unshift({t:0,a:u.name,ac:'#aaa',b:'연결 끊김 → AI',bc:'#aaa'});
}
function guestEnd(o){
  if(!G||!G.net)return;applySnap(o.s);G.done=true;
  if(!G.over){if(SDL(G.mode))endGame(null);else endGame(o.win);}
}
// ═════════ 관전 ═════════
function watchStart(o){
  if(G&&!G.over&&!(G.net&&G.net.spec))return toast('경기 중에는 관전할 수 없어요');
  const net={role:'guest',spec:true,mode:o.mode,friendly:o.friendly,you:o.target,slots:o.slots,id:o.id,init:o.init};
  G=null;newGame(net);G.intro=0;
  for(const [c,r,ch,hp] of (o.tiles||[])){if(G.map[r])G.map[r][c]=ch;if(hp!=null)G.boxHp[r*G.W+c]=hp;}
  G.floorCv=null;G.specName=(G.me&&G.me.name)||'친구';toast('👁 '+G.specName+' 님의 경기를 관전해요');
}
function watchEnd(msg){if(!G||!G.net||!G.net.spec)return;G=null;$('specBar').classList.add('hide');toast('👁 '+(msg||'관전을 마쳤어요'));show('friends');}
// 쓰러졌을 때 볼 사람: 고른 사람 → 살아 있는 팀원 → 나를 쓰러뜨린 적 → 아무나
function camTarget(){const me=G.me;if(!me||alive(me)||(G.net&&G.net.spec))return me;
  if(G.watchU&&alive(G.watchU))return G.watchU;
  const mates=G.units.filter(u=>u!==me&&alive(u)&&!foe(u,me)).sort((a,b)=>dist(a,me)-dist(b,me));
  G.watchU=mates[0]||(me.killer&&alive(me.killer)?me.killer:null)||G.units.find(u=>alive(u))||null;return G.watchU||me;}
function deathNext(d){const list=G.units.filter(u=>u!==G.me&&alive(u));if(!list.length)return;let i=list.indexOf(camTarget());G.watchU=list[(i+d+list.length)%list.length];}
function deathUi(){const el=$('specBar'),me=G.me,dead=!alive(me)&&!G.over;
  if(!dead){if(!el.classList.contains('hide')&&!(G.net&&G.net.spec))el.classList.add('hide');return;}
  el.classList.remove('hide');el.classList.add('death');const t=camTarget();
  const txt=(t&&t!==me?t.name+' · '+t.c.name:'-')+(me.dead>0?'  ⏱ 부활 '+Math.ceil(me.dead)+'초':'');if($('specWho').textContent!==txt)$('specWho').textContent=txt;
  const ex=$('specExit'),show=SDL(G.mode);ex.classList.toggle('hide',!show);if(show&&ex.textContent!=='결과 보기')ex.textContent='결과 보기';}
function specUi(){$('specBar').classList.remove('death');$('specExit').classList.remove('hide');$('specExit').textContent='나가기';const el=$('specBar');if(el.classList.contains('hide'))el.classList.remove('hide');const t=G.me.name+' · '+G.me.c.name+(alive(G.me)?'':' (쓰러짐)');if($('specWho').textContent!==t)$('specWho').textContent=t;}
$('specPrev').onclick=()=>{if(G&&G.net&&G.net.spec)specNext(-1);else if(G)deathNext(-1);};$('specNext').onclick=()=>{if(G&&G.net&&G.net.spec)specNext(1);else if(G)deathNext(1);};
$('specExit').onclick=()=>{if(G&&G.net&&G.net.spec)specLeave();else if(G&&!G.over&&SDL(G.mode)&&G.me.out){$('specBar').classList.add('hide');endGame(null);}};
addEventListener('keydown',e=>{if(G&&!G.over&&!alive(G.me)&&!(G.net&&G.net.spec)&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){deathNext(e.code==='ArrowLeft'?-1:1);return;}
  if(!G||!G.net||!G.net.spec)return;const c=e.code;
  if(c==='Escape'){e.preventDefault();e.stopImmediatePropagation();specLeave();}
  else if(c==='ArrowLeft'||c==='KeyA'){e.preventDefault();e.stopImmediatePropagation();specNext(-1);}
  else if(c==='ArrowRight'||c==='KeyD'){e.preventDefault();e.stopImmediatePropagation();specNext(1);}
  else if(!['Tab','KeyM'].includes(c))e.stopImmediatePropagation();},true);
function specLeave(){if(!G||!G.net||!G.net.spec)return;window.GWNET.send({t:'unwatch'});watchEnd('관전을 마쳤어요');}
function specNext(d){if(!G||!G.net||!G.net.spec)return;const list=G.units.filter(u=>!u.out);if(!list.length)return;let i=list.indexOf(G.me);G.me=list[(i+d+list.length)%list.length];toast('👁 '+G.me.name+' ('+G.me.c.name+')');}
function hostGone(why){if(!G||!G.net)return;G.done=true;if(!G.over)endGame(null,why||(G.net.host==='@srv'?'서버 계산에 문제가 생겨 경기를 멈췄어요 (트로피 변화 없음)':'방장의 연결이 끊겼어요 (트로피 변화 없음)'));}
// 시작 신호
function netMatch(m,you){
  const net={role:m.host===you?'host':'guest',host:m.host,mode:m.mode,friendly:m.friendly,you,slots:m.slots,id:m.id};
  G=null;
  if(net.role==='host')newGame(net);
  else{pendingNet=net;show('connecting');$('connMsg').textContent=m.host==='@srv'?'서버가 경기장을 만드는 중이에요…':'방장이 경기장을 만드는 중이에요…';
    clearTimeout(pendingT);pendingT=setTimeout(()=>{if(pendingNet===net){pendingNet=null;toast(net.host==='@srv'?'서버 응답이 없어서 취소했어요':'방장 응답이 없어서 취소했어요');window.GWNET.send({t:'leaveMatch'});show('lobby');}},12000);}
}
let pendingNet=null,pendingT=0;
function netInit(o){if(!pendingNet)return;const n=pendingNet;pendingNet=null;clearTimeout(pendingT);n.init=o.init;newGame(n);}
// 제작자 계정: 모든 캐릭터 · 최대 파워 (바뀐 게 있으면 true)
function creatorUnlock(){let ch=false;for(const b of BR){if(!owns(b.id)){P.own.push(b.id);ch=true;}if(powOf(b.id)<POW_MAX){P.pow[b.id]=POW_MAX;ch=true;}}if(ch){save();refreshLobby();}return ch;}
// 서버 계산(헤드리스): 서버가 이 코드를 화면 없이 돌려 방장 역할을 해요
if(window.GW_HEADLESS){window.GWHEAD={
  start(m){G=null;newGame({role:'host',server:true,mode:m.mode,friendly:m.friendly,you:null,slots:m.slots,id:m.id});},
  tick(dt){if(G&&!G.done)update(dt);},
  input(o){hostInput(o);},left(uid){hostPlayerLeft(uid);},
  get done(){return !G||G.done;}};}
window.GWGAME={watchStart,watchEnd,creatorUnlock,toggleFull,buildSnap,applySnap,hostInput,hostPlayerLeft,guestEnd,hostGone,netMatch,netInit,get G(){return G;},get cur(){return cur;},show,toast,sfx,
  P,BR,BRM,MODES,save,powOf,tro,totalTro,paintIcon,onImages,refreshLobby,startSolo,RAR,fire,useGadget,playCut,kill};

// ═════════ 로비 캐릭터 (빙글빙글 대기 모션) ═════════
const heroCtx=$('heroCv').getContext('2d');
function drawHero(t){
  const c=heroCtx,b=BRM[P.pick];c.clearRect(0,0,300,260);
  c.fillStyle='#00000040';c.beginPath();c.ellipse(150,232,70,16,0,0,7);c.fill();
  drawBrawler(c,b,150,232,Math.sin(t*0.6)>-0.7?1:-1,'idle',t,b.sheet?2:2.4);
}
function loop(now){
  const dt=Math.min(0.05,(now-last)/1000||0);last=now;
  if(G&&(!G.over||(G.net&&G.net.role==='host'&&!G.done)))update(dt);else if(G&&G.over){updateFx(dt);G.t+=dt;}
  if(G)drawWorld();else{const d=cv.width/cv.clientWidth;g.setTransform(d,0,0,d,0,0);g.fillStyle='#0d1730';g.fillRect(0,0,cv.clientWidth,cv.clientHeight);}
  if(cur==='lobby')drawHero(now/1000);
  raf=requestAnimationFrame(loop);
}
show('lobby');raf=requestAnimationFrame(loop);
window.GWSTARS={get G(){return G;},start,startSolo,update,P,BR,BRM,MODES,save,show,openBox,upgrade,newGame,toast,paintIcon,onImages,powOf,tro,totalTro,get cur(){return cur;},endGame,finish,alive,sfx,refreshLobby};
})();
