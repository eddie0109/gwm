// 건우스타즈 · stars.js
// 건우 대전쟁 캐릭터로 하는 3 대 3 탑다운 아레나 게임 (에너지 쟁탈전).
// 파랑팀(아래) = 나 + 봇 2, 빨강팀(위) = 봇 3. 가운데 광산에서 7초마다 에너지원이 나와요.
// 한 팀이 에너지원 10개 이상을 들고 15초를 버티면 승리. 쓰러지면 들고 있던 에너지원을 떨어뜨리고 3초 뒤 부활.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const cv=$('cv'),g=cv.getContext('2d');
const TILE=48;
// ── 맵: # 벽 · * 수풀(숨기) · M 광산 · b/r 출발 지점. 위아래 대칭.
const MAP_TOP=[
 '##############################',
 '#............r.r.r...........#',
 '#....**..............**......#',
 '#....**...####.###...**......#',
 '#.........#..........#.......#',
 '#..###....#...****...#...###.#',
 '#..#......#...****...........#',
 '#..#..**..........##.....#...#',
 '#.....**.....**...##..**.#...#',
 '#............**.......**.....#',
];
const MAP_MID='#.....###.....M.......###....#';
const MAP=[...MAP_TOP,MAP_MID,...MAP_TOP.slice().reverse().map(r=>r.replace(/r/g,'b'))];
const MW=MAP[0].length,MH=MAP.length,WW=MW*TILE,WH=MH*TILE;
const tileAt=(x,y)=>{const c=Math.floor(x/TILE),r=Math.floor(y/TILE);if(c<0||r<0||c>=MW||r>=MH)return '#';return MAP[r][c];};
const isWall=(x,y)=>tileAt(x,y)==='#';
const inBush=(x,y)=>tileAt(x,y)==='*';
const spawns={0:[],1:[]};let mine={x:WW/2,y:WH/2};
MAP.forEach((row,r)=>[...row].forEach((ch,c)=>{const x=c*TILE+TILE/2,y=r*TILE+TILE/2;if(ch==='b')spawns[0].push({x,y});if(ch==='r')spawns[1].push({x,y});if(ch==='M')mine={x,y};}));

// ── 그림
const IMG={};for(const k of ['hamchan_sprite','yujun_sprite','gw_president_sprite','vts-geonwootong','vts-junchi','vts-hanchi','vts-doraji','vts-energy']){const im=new Image();im.src='../assets/'+k+'.png';IMG[k]=im;}
const ok=im=>im&&im.complete&&im.naturalWidth>0;
// 스프라이트 시트: [행, 칸 수, fps]
const SHEETS={
 hamchan:{img:'hamchan_sprite',fw:80,fh:56,ax:22,ay:52,right:true,sc:1.05,idle:[0,4,6],walk:[1,6,11],attack:[2,8,18]},
 yujun:{img:'yujun_sprite',fw:40,fh:40,ax:24,ay:38,right:false,sc:1.5,idle:[0,8,8],walk:[1,8,10],attack:[2,12,24]},
 president:{img:'gw_president_sprite',fw:40,fh:40,ax:24,ay:38,right:false,sc:1.6,idle:[0,8,8],walk:[1,8,10],attack:[2,6,20]}
};

// ── 캐릭터 (스타)
// atk: 기본 공격 · sup: 필살기 (기본 공격을 맞히면 충전)
const CHARS=[
 {id:'gtong',name:'건우통',role:'근거리 딜러',col:'#5f7f99',img:'vts-geonwootong',hp:3800,spd:170,
  desc:'쓰레기를 부채꼴로 5발 뿌려요. 가까울수록 아파요.',
  atk:{type:'spread',n:5,arc:0.55,range:270,spd:720,dmg:300,r:7,reload:1.5,col:'#9aa7b4'},
  sup:{name:'건우통 굴리기',type:'bigshot',range:520,spd:520,dmg:1300,r:26,pierce:true,kb:260,col:'#5f7f99'},charge:0.05},
 {id:'hamchan',name:'햄찬',role:'탱커',col:'#e9a03a',sheet:'hamchan',hp:5800,spd:175,
  desc:'에너지 턱으로 앞의 적을 콱! 깨물어요. 체력이 아주 많아요.',
  atk:{type:'melee',range:95,arc:1.1,dmg:1150,reload:1.25},
  sup:{name:'분노의 돌진',type:'dash',dist:330,time:0.32,dmg:1500,col:'#ff8a3a'},charge:0.25},
 {id:'junchi',name:'준치',role:'저격수',col:'#c0c8d8',img:'vts-junchi',hp:2600,spd:165,
  desc:'아주 멀리까지 날아가는 한 방이 강한 생선 총알.',
  atk:{type:'shot',range:560,spd:1000,dmg:1100,r:7,reload:1.9,col:'#dfe8f5'},
  sup:{name:'관통 준치 대포',type:'bigshot',range:640,spd:900,dmg:1900,r:16,pierce:true,kb:120,col:'#8fc0ff'},charge:0.3},
 {id:'hanchi',name:'한치',role:'투척수',col:'#f2a8a0',img:'vts-hanchi',hp:3000,spd:160,
  desc:'벽 너머로 먹물 폭탄을 던져요. 맞은 적은 느려져요.',
  atk:{type:'lob',range:380,dmg:850,rad:62,slow:1.5,reload:1.8,col:'#3a2a5a'},
  sup:{name:'왕 먹물 폭탄',type:'lob',range:420,dmg:1500,rad:135,slow:3,col:'#1a1030'},charge:0.22},
 {id:'doraji',name:'도라지과자맨',role:'근거리 딜러',col:'#e0562a',img:'vts-doraji',hp:4400,spd:165,
  desc:'불꽃을 뿜어 앞의 적들을 한꺼번에 태워요.',
  atk:{type:'flame',n:7,arc:0.5,range:180,spd:420,dmg:170,r:12,reload:1.1,col:'#ff8a2a'},
  sup:{name:'도라지 불기둥',type:'ring',rad:170,dmg:1400,kb:220,col:'#ff5a1a'},charge:0.035},
 {id:'yujun',name:'이유준',role:'지원가',col:'#6a8ac8',sheet:'yujun',hp:3300,spd:182,
  desc:'깃발로 콕 찔러요. 필살기 응원 깃발은 주변 팀원을 계속 회복시켜요.',
  atk:{type:'shot',range:210,spd:700,dmg:720,r:9,reload:1.25,col:'#ffd84a'},
  sup:{name:'응원 깃발',type:'heal',rad:160,hps:450,time:5,col:'#7be07b'},charge:0.25},
 {id:'president',name:'건우건우 대통령',role:'암살자',col:'#2b3a6a',sheet:'president',hp:4200,spd:188,
  desc:'엄청 빠른 주먹 연타. 필살기는 앞으로 퍼지는 파동!',
  atk:{type:'burst',n:3,gap:0.08,range:120,spd:800,dmg:360,r:9,reload:1.0,col:'#ffe08a'},
  sup:{name:'대통령의 파동',type:'wave',range:330,dmg:1600,col:'#ffb02a'},charge:0.1}
];
const CH=Object.fromEntries(CHARS.map(c=>[c.id,c]));

// ── 상태
let G=null,pick=localStorage.getItem('gwstars_pick')||'gtong',raf=0,last=0;
const TEAMC=['#3d8bff','#ff4a4a'];
function newGame(){
  const others=CHARS.map(c=>c.id).filter(id=>id!==pick).sort(()=>Math.random()-0.5);
  const roster=[[pick,others[0],others[1]],[others[2],others[3],others[4]||others[0]]];
  G={t:0,units:[],shots:[],fx:[],gems:[],zones:[],gemTimer:2,cd:{team:-1,t:0},over:null,time:150,shake:0,
     cam:{x:WW/2,y:WH-300},msg:[]};
  roster.forEach((list,team)=>list.forEach((id,i)=>{const u=makeUnit(id,team,i);u.bot=!(team===0&&i===0);G.units.push(u);}));
  G.me=G.units[0];
}
function makeUnit(id,team,slot){
  const c=CH[id],sp=spawns[team][slot%spawns[team].length];
  return {id,c,team,slot,x:sp.x,y:sp.y,r:21,hp:c.hp,max:c.hp,ammo:3,reload:0,sup:0,aim:team===0?-Math.PI/2:Math.PI/2,
    gems:0,dead:0,lastHit:-9,lastShot:-9,slow:0,dash:null,anim:0,atkT:0,moving:false,face:1,burst:null,
    ai:{t:0,path:[],goal:null,strafe:Math.random()<0.5?1:-1,err:0}};
}
const alive=u=>u.dead<=0;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// 시야: 벽 사이로 직선이 지나가는지
function los(a,b){const d=dist(a,b),n=Math.ceil(d/14);for(let i=1;i<n;i++){const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n;if(isWall(x,y))return false;}return true;}
// 수풀 속 적은 가까이(150) 가거나 방금 공격했으면 보여요
const visibleTo=(u,viewer)=>u.team===viewer.team||!inBush(u.x,u.y)||G.t-u.lastShot<0.9||G.t-u.lastHit<0.6||dist(u,viewer)<150;
const visibleToTeam=(u,team)=>u.team===team||G.units.some(v=>v.team===team&&alive(v)&&visibleTo(u,v));

// ── 이동 (벽 충돌: 축별로 나눠서)
function moveUnit(u,dx,dy){
  const tryAxis=(nx,ny)=>{const r=u.r-3;return !(isWall(nx-r,ny-r)||isWall(nx+r,ny-r)||isWall(nx-r,ny+r)||isWall(nx+r,ny+r));};
  if(tryAxis(u.x+dx,u.y))u.x+=dx;else if(dx&&tryAxis(u.x+dx*0.3,u.y))u.x+=dx*0.3;
  if(tryAxis(u.x,u.y+dy))u.y+=dy;else if(dy&&tryAxis(u.x,u.y+dy*0.3))u.y+=dy*0.3;
}

// ── 공격
function fire(u,ang,isSuper){
  if(!alive(u)||u.dash)return false;
  const a=isSuper?u.c.sup:u.c.atk;
  if(isSuper){if(u.sup<1)return false;u.sup=0;}else{if(u.ammo<1)return false;u.ammo-=1;}
  u.aim=ang;u.lastShot=G.t;u.atkT=0.35;
  const ca=Math.cos(ang),sa=Math.sin(ang),ox=u.x+ca*u.r,oy=u.y+sa*u.r;
  const shot=(x,y,an,o)=>G.shots.push(Object.assign({x,y,vx:Math.cos(an)*o.spd,vy:Math.sin(an)*o.spd,left:o.range,owner:u,team:u.team,hitSet:new Set(),sup:!!isSuper},o));
  if(a.type==='spread'||a.type==='flame'){for(let i=0;i<a.n;i++){const an=ang+(i-(a.n-1)/2)*(a.arc/(a.n-1))+(a.type==='flame'?(Math.random()-0.5)*0.12:0);shot(ox,oy,an,{spd:a.spd*(a.type==='flame'?0.85+Math.random()*0.3:1),range:a.range,dmg:a.dmg,r:a.r,col:a.col,pierce:a.type==='flame',kind:a.type});}}
  else if(a.type==='shot'||a.type==='bigshot')shot(ox,oy,ang,{spd:a.spd,range:a.range,dmg:a.dmg,r:a.r,col:a.col,pierce:!!a.pierce,kb:a.kb||0,kind:a.type});
  else if(a.type==='burst'){u.burst={n:a.n,t:0,ang};}
  else if(a.type==='melee'){meleeHit(u,ang,a);}
  else if(a.type==='lob'){const tx=u.x+ca*a.range*(u.lobFrac||1),ty=u.y+sa*a.range*(u.lobFrac||1);G.shots.push({kind:'lob',x0:u.x,y0:u.y,tx,ty,t:0,dur:0.6,dmg:a.dmg,rad:a.rad,slow:a.slow,col:a.col,owner:u,team:u.team,sup:!!isSuper});}
  else if(a.type==='dash'){u.dash={t:0,time:a.time,vx:ca*a.dist/a.time,vy:sa*a.dist/a.time,hit:new Set(),dmg:a.dmg};}
  else if(a.type==='ring'){G.fx.push({k:'ring',x:u.x,y:u.y,t:0,rad:a.rad,col:a.col});for(const o of G.units)if(o.team!==u.team&&alive(o)&&dist(o,u)<=a.rad+o.r){damage(u,o,a.dmg,true);knock(o,u,a.kb);}G.shake=0.3;}
  else if(a.type==='heal'){G.zones.push({k:'heal',x:u.x,y:u.y,team:u.team,rad:a.rad,hps:a.hps,t:a.time,max:a.time});}
  else if(a.type==='wave'){G.fx.push({k:'wave',x:u.x,y:u.y,ang,t:0,range:a.range,col:a.col});G.shake=0.35;
    for(const o of G.units){if(o.team===u.team||!alive(o))continue;const dx=o.x-u.x,dy=o.y-u.y,along=dx*ca+dy*sa,side=Math.abs(-dx*sa+dy*ca);if(along>-10&&along<=a.range&&side<60+o.r){damage(u,o,a.dmg,true);knock(o,u,160);}}}
  if(isSuper)toastMsg(u,a.name+'!');
  return true;
}
function meleeHit(u,ang,a){
  G.fx.push({k:'bite',x:u.x+Math.cos(ang)*a.range*0.6,y:u.y+Math.sin(ang)*a.range*0.6,ang,t:0});
  for(const o of G.units){if(o.team===u.team||!alive(o))continue;const d=dist(o,u);if(d>a.range+o.r)continue;let da=Math.atan2(o.y-u.y,o.x-u.x)-ang;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)<=a.arc/2+0.2)damage(u,o,a.dmg,false);}
}
function knock(o,from,pow){if(!pow)return;const an=Math.atan2(o.y-from.y,o.x-from.x);const n=6;for(let i=0;i<n;i++)moveUnit(o,Math.cos(an)*pow/n*0.35,Math.sin(an)*pow/n*0.35);}
function damage(src,o,dmg,isSuper){
  if(!alive(o))return;
  o.hp-=dmg;o.lastHit=G.t;o.hitFlash=0.12;
  if(!isSuper)src.sup=Math.min(1,src.sup+src.c.charge);
  G.fx.push({k:'num',x:o.x,y:o.y-30,t:0,s:Math.round(dmg),col:src.team===0?'#fff':'#ffb0b0'});
  if(o.hp<=0)kill(o,src);
}
function kill(o,src){
  o.hp=0;o.dead=3;o.dash=null;o.burst=null;
  // 들고 있던 에너지원을 흩뿌려요
  for(let i=0;i<o.gems;i++){const an=Math.random()*Math.PI*2,r=20+Math.random()*50;G.gems.push({x:o.x+Math.cos(an)*r,y:o.y+Math.sin(an)*r,vx:Math.cos(an)*90,vy:Math.sin(an)*90,t:0});}
  o.gems=0;G.fx.push({k:'boom',x:o.x,y:o.y,t:0,col:TEAMC[o.team]});
  G.msg.push({t:0,s:(src?src.c.name:'?')+' ▶ '+o.c.name,col:TEAMC[src?src.team:0]});
}
function respawn(u){const sp=spawns[u.team][u.slot%spawns[u.team].length];u.x=sp.x;u.y=sp.y;u.hp=u.max;u.ammo=3;u.dead=0;u.slow=0;u.ai.path=[];}
function toastMsg(u,s){G.fx.push({k:'txt',x:u.x,y:u.y-56,t:0,s,col:'#ffd84a'});}

// ── 봇: 격자 BFS로 길찾기 + 상황 판단
function bfs(sx,sy,tx,ty){
  const sc=Math.floor(sx/TILE),sr=Math.floor(sy/TILE),tc=Math.floor(tx/TILE),tr=Math.floor(ty/TILE);
  if(sc===tc&&sr===tr)return [];
  const prev=new Int32Array(MW*MH).fill(-1),q=[sr*MW+sc];prev[q[0]]=q[0];
  for(let h=0;h<q.length;h++){const cur=q[h],c=cur%MW,r=(cur-c)/MW;if(c===tc&&r===tr)break;
    for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nr=r+dr;if(nc<0||nr<0||nc>=MW||nr>=MH)continue;const ni=nr*MW+nc;if(prev[ni]>=0||MAP[nr][nc]==='#')continue;prev[ni]=cur;q.push(ni);}}
  const ti=tr*MW+tc;if(prev[ti]<0)return [];
  const path=[];for(let i=ti;i!==prev[i];i=prev[i])path.push({x:(i%MW)*TILE+TILE/2,y:Math.floor(i/MW)*TILE+TILE/2});
  return path.reverse();
}
function botThink(u,dt){
  const ai=u.ai;ai.t-=dt;
  const foes=G.units.filter(o=>o.team!==u.team&&alive(o)&&visibleTo(o,u)&&dist(o,u)<700);
  foes.sort((a,b)=>dist(a,u)-dist(b,u));
  const foe=foes[0],range=u.c.atk.range,my=teamGems(u.team),their=teamGems(1-u.team);
  if(ai.t<=0){ai.t=0.45+Math.random()*0.2;
    let goal;
    const home=spawns[u.team][u.slot%3];
    if(u.hp<u.max*0.3||(u.gems>=3&&my>=8&&my>their))goal=home; // 위험하거나 이기고 있으면 에너지를 지켜 뒤로
    else{const gem=G.gems.slice().sort((a,b)=>dist(a,u)-dist(b,u))[0];
      if(gem&&(!foe||dist(gem,u)<dist(foe,u)+80))goal=gem;
      else if(foe){const want=Math.max(60,range*0.75),d=dist(foe,u);
        if(d>want){goal=foe;}else{const an=Math.atan2(u.y-foe.y,u.x-foe.x)+ai.strafe*0.9;goal={x:u.x+Math.cos(an)*90,y:u.y+Math.sin(an)*90};if(Math.random()<0.15)ai.strafe*=-1;}}
      else goal=mine;}
    ai.goal=goal;ai.path=bfs(u.x,u.y,goal.x,goal.y);ai.err=(Math.random()-0.5)*0.22;
  }
  // 이동
  let mx=0,my2=0;
  if(ai.path.length){const p=ai.path[0];if(dist(p,u)<14)ai.path.shift();else{mx=p.x-u.x;my2=p.y-u.y;}}
  else if(ai.goal){mx=ai.goal.x-u.x;my2=ai.goal.y-u.y;if(Math.hypot(mx,my2)<10){mx=my2=0;}}
  // 공격
  if(foe){const d=dist(foe,u),lob=u.c.atk.type==='lob';
    const lead=(u.c.atk.spd?d/u.c.atk.spd:0.5)*0.5,fx=foe.x+(foe.vx||0)*lead,fy=foe.y+(foe.vy||0)*lead;
    const ang=Math.atan2(fy-u.y,fx-u.x)+ai.err;
    if(d<=range+foe.r&&(lob||los(u,foe))){
      if(lob)u.lobFrac=Math.min(1,d/range);
      if(u.sup>=1&&d<=((u.c.sup.range||u.c.sup.rad||200)+20)&&Math.random()<0.6){fire(u,ang,true);}
      else if(u.ammo>=1&&Math.random()<dt*3.2)fire(u,ang,false);
      u.aim=ang;}
    if(u.c.sup.type==='heal'&&u.sup>=1&&G.units.some(o=>o.team===u.team&&alive(o)&&o!==u&&o.hp<o.max*0.6&&dist(o,u)<160))fire(u,0,true);
  }
  return [mx,my2];
}
const teamGems=t=>G.units.filter(u=>u.team===t).reduce((s,u)=>s+u.gems,0);

// ── 입력
const keys={};let mouse={x:0,y:0,down:false},touch={move:null,aim:null};
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE'&&G&&!G.over)playerSuper();});
addEventListener('keyup',e=>{keys[e.code]=false;});
cv.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;});
cv.addEventListener('mousedown',e=>{if(!G||G.over)return;mouse.x=e.clientX;mouse.y=e.clientY;if(e.button===2)playerSuper();else playerShoot(aimFromMouse());});
cv.addEventListener('contextmenu',e=>e.preventDefault());
function aimFromMouse(){const s=screenScale();return Math.atan2((mouse.y/s+G.cam.y-cv.clientHeight/s/2)-G.me.y,(mouse.x/s+G.cam.x-cv.clientWidth/s/2)-G.me.x);}
function autoAim(u){const foes=G.units.filter(o=>o.team!==u.team&&alive(o)&&visibleTo(o,u)).sort((a,b)=>dist(a,u)-dist(b,u));const f=foes[0];return f?Math.atan2(f.y-u.y,f.x-u.x):u.aim;}
function playerShoot(ang){const u=G.me;if(u.c.atk.type==='lob'){const s=screenScale();const d=mouse.down===null?u.c.atk.range:Math.hypot((mouse.x/s+G.cam.x-cv.clientWidth/s/2)-u.x,(mouse.y/s+G.cam.y-cv.clientHeight/s/2)-u.y);u.lobFrac=Math.max(0.25,Math.min(1,d/u.c.atk.range));}fire(u,ang,false);}
function playerSuper(){const u=G.me;if(u.sup<1)return;fire(u,touch.aim&&touch.aim.used?touch.aim.ang:(matchMedia('(pointer:fine)').matches?aimFromMouse():autoAim(u)),true);}
// 터치: 왼쪽 절반 = 이동 조이스틱, 오른쪽 절반 = 조준 조이스틱 (떼면 발사, 톡 = 자동 조준)
cv.addEventListener('touchstart',e=>{e.preventDefault();if(!G||G.over)return;for(const t of e.changedTouches){const half=t.clientX<cv.clientWidth/2;
  if(half&&!touch.move)touch.move={id:t.identifier,sx:t.clientX,sy:t.clientY,x:t.clientX,y:t.clientY};
  else if(!half&&!touch.aim)touch.aim={id:t.identifier,sx:t.clientX,sy:t.clientY,x:t.clientX,y:t.clientY,used:false,ang:0};}},{passive:false});
cv.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){for(const k of ['move','aim']){const s=touch[k];if(s&&s.id===t.identifier){s.x=t.clientX;s.y=t.clientY;if(k==='aim'&&Math.hypot(s.x-s.sx,s.y-s.sy)>18){s.used=true;s.ang=Math.atan2(s.y-s.sy,s.x-s.sx);}}}}},{passive:false});
const endTouch=e=>{for(const t of e.changedTouches){if(touch.move&&touch.move.id===t.identifier)touch.move=null;
  if(touch.aim&&touch.aim.id===t.identifier){const s=touch.aim;touch.aim=null;if(G&&!G.over){const u=G.me;if(s.used){if(u.c.atk.type==='lob')u.lobFrac=Math.min(1,Math.hypot(s.x-s.sx,s.y-s.sy)/110);fire(u,s.ang,false);}else{u.lobFrac=1;fire(u,autoAim(u),false);}}}}};
cv.addEventListener('touchend',endTouch);cv.addEventListener('touchcancel',endTouch);
$('superBtn').addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();if(G&&!G.over)playerSuper();},{passive:false});
$('superBtn').addEventListener('click',()=>{if(G&&!G.over)playerSuper();});

// ── 갱신
function update(dt){
  G.t+=dt;G.time-=dt;G.shake=Math.max(0,G.shake-dt);
  const me=G.me;
  for(const u of G.units){
    const ox=u.x,oy=u.y;
    if(!alive(u)){u.dead-=dt;if(u.dead<=0)respawn(u);u.vx=u.vy=0;continue;}
    // 재장전 (탄 3칸)
    if(u.ammo<3){u.reload+=dt;const rt=u.c.atk.reload;if(u.reload>=rt){u.reload-=rt;u.ammo=Math.min(3,u.ammo+1);}}else u.reload=0;
    // 회복: 3초 동안 맞지도 쏘지도 않으면 초당 13%
    if(G.t-u.lastHit>3&&G.t-u.lastShot>3)u.hp=Math.min(u.max,u.hp+u.max*0.13*dt);
    u.slow=Math.max(0,u.slow-dt);u.atkT=Math.max(0,u.atkT-dt);u.hitFlash=Math.max(0,(u.hitFlash||0)-dt);
    if(u.burst){const b=u.burst;b.t-=dt;if(b.t<=0&&b.n>0){b.n--;b.t=u.c.atk.gap;const a=u.c.atk,an=b.ang+(Math.random()-0.5)*0.12;G.shots.push({x:u.x+Math.cos(an)*u.r,y:u.y+Math.sin(an)*u.r,vx:Math.cos(an)*a.spd,vy:Math.sin(an)*a.spd,left:a.range,dmg:a.dmg,r:a.r,col:a.col,owner:u,team:u.team,hitSet:new Set(),kind:'shot'});u.atkT=0.2;}if(b.n<=0)u.burst=null;}
    if(u.dash){const d=u.dash;d.t+=dt;moveUnit(u,d.vx*dt,d.vy*dt);G.fx.push({k:'trail',x:u.x,y:u.y,t:0,col:'#ff8a3a'});
      for(const o of G.units)if(o.team!==u.team&&alive(o)&&!d.hit.has(o)&&dist(o,u)<u.r+o.r+6){d.hit.add(o);damage(u,o,d.dmg,true);knock(o,u,160);}
      if(d.t>=d.time)u.dash=null;}
    else{
      let mx=0,my=0;
      if(u===me&&!u.bot){
        if(keys.KeyW||keys.ArrowUp)my-=1;if(keys.KeyS||keys.ArrowDown)my+=1;if(keys.KeyA||keys.ArrowLeft)mx-=1;if(keys.KeyD||keys.ArrowRight)mx+=1;
        if(touch.move){const dx=touch.move.x-touch.move.sx,dy=touch.move.y-touch.move.sy,l=Math.hypot(dx,dy);if(l>8){mx=dx/Math.max(l,50);my=dy/Math.max(l,50);}}
        if(matchMedia('(pointer:fine)').matches)u.aim=aimFromMouse();else if(touch.aim&&touch.aim.used)u.aim=touch.aim.ang;
      }else [mx,my]=botThink(u,dt);
      const l=Math.hypot(mx,my);if(l>0){const sp=u.c.spd*(u.slow>0?0.55:1)*dt*Math.min(1,l)/l;moveUnit(u,mx*sp,my*sp);u.face=mx<-0.05?-1:mx>0.05?1:u.face;}
    }
    u.vx=(u.x-ox)/Math.max(dt,1e-4);u.vy=(u.y-oy)/Math.max(dt,1e-4);u.moving=Math.hypot(u.x-ox,u.y-oy)>0.3;u.anim+=dt;
    // 에너지원 줍기
    for(const gm of G.gems)if(!gm.taken&&gm.t>0.35&&dist(gm,u)<u.r+14){gm.taken=true;u.gems++;}
  }
  G.gems=G.gems.filter(gm=>!gm.taken);
  for(const gm of G.gems){gm.t+=dt;if(gm.vx){const nx=gm.x+gm.vx*dt,ny=gm.y+gm.vy*dt;if(!isWall(nx,ny)){gm.x=nx;gm.y=ny;}gm.vx*=0.9;gm.vy*=0.9;if(Math.abs(gm.vx)<2)gm.vx=gm.vy=0;}}
  // 광산
  G.gemTimer-=dt;if(G.gemTimer<=0&&!G.cd.t){G.gemTimer=7;const an=Math.random()*Math.PI*2;G.gems.push({x:mine.x,y:mine.y,vx:Math.cos(an)*120,vy:Math.sin(an)*120,t:0});G.fx.push({k:'ring',x:mine.x,y:mine.y,t:0,rad:50,col:'#c08aff'});}
  // 탄
  for(const s of G.shots){
    if(s.kind==='lob'){s.t+=dt;if(s.t>=s.dur){s.done=true;G.fx.push({k:'splash',x:s.tx,y:s.ty,t:0,rad:s.rad,col:s.col});
      for(const o of G.units)if(o.team!==s.team&&alive(o)&&Math.hypot(o.x-s.tx,o.y-s.ty)<=s.rad+o.r){damage(s.owner,o,s.dmg,s.sup);o.slow=Math.max(o.slow,s.slow);}}continue;}
    const step=Math.hypot(s.vx,s.vy)*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.left-=step;
    if(s.left<=0||isWall(s.x,s.y)){s.done=true;if(isWall(s.x,s.y))G.fx.push({k:'spark',x:s.x,y:s.y,t:0,col:s.col});continue;}
    for(const o of G.units){if(o.team===s.team||!alive(o)||s.hitSet.has(o))continue;if(Math.hypot(o.x-s.x,o.y-s.y)<=o.r+s.r){s.hitSet.add(o);
      // 건우통 산탄: 멀리서 맞을수록 약해요
      const fall=s.kind==='spread'?0.55+0.45*Math.max(0,s.left/s.range):1;damage(s.owner,o,s.dmg*fall,s.sup);if(s.kb)knock(o,s.owner,s.kb);if(!s.pierce){s.done=true;break;}}}
  }
  G.shots=G.shots.filter(s=>!s.done);
  // 회복 깃발
  for(const z of G.zones){z.t-=dt;for(const u of G.units)if(u.team===z.team&&alive(u)&&dist(u,z)<=z.rad)u.hp=Math.min(u.max,u.hp+z.hps*dt);}
  G.zones=G.zones.filter(z=>z.t>0);
  for(const f of G.fx)f.t+=dt;G.fx=G.fx.filter(f=>f.t<(f.k==='num'?0.8:f.k==='txt'?1.2:f.k==='trail'?0.25:0.6));
  for(const m of G.msg)m.t+=dt;G.msg=G.msg.filter(m=>m.t<3.5);
  // 승리 판정: 10개 이상 + 상대보다 많으면 15초 카운트다운
  const b=teamGems(0),r=teamGems(1),lead=b>=10&&b>r?0:r>=10&&r>b?1:-1;
  if(lead<0){G.cd={team:-1,t:0};}else if(G.cd.team!==lead){G.cd={team:lead,t:15};}else{G.cd.t-=dt;if(G.cd.t<=0)endGame(lead);}
  if(G.time<=0&&!G.over)endGame(b>r?0:r>b?1:-1);
  // 카메라
  G.cam.x+=(me.x-G.cam.x)*Math.min(1,dt*6);G.cam.y+=(me.y-G.cam.y)*Math.min(1,dt*6);
  {const sc=screenScale(),hw=cv.clientWidth/sc/2,hh=cv.clientHeight/sc/2;G.cam.x=hw*2>=WW?WW/2:Math.max(hw,Math.min(WW-hw,G.cam.x));G.cam.y=hh*2>=WH?WH/2:Math.max(hh,Math.min(WH-hh,G.cam.y));}
  const sb=$('superBtn');sb.classList.toggle('ready',me.sup>=1);
}
function endGame(win){
  if(G.over)return;G.over=win===0?'win':win===1?'lose':'draw';
  const game=G;setTimeout(()=>{if(G!==game)return;$('resTitle').textContent=G.over==='win'?'🏆 승리!':G.over==='lose'?'패배…':'무승부';
    $('resSub').textContent='파랑 '+teamGems(0)+' : '+teamGems(1)+' 빨강 · '+CH[pick].name+'(으)로 플레이';
    $('result').classList.remove('hide');$('superBtn').classList.add('hide');},900);
}

// ── 그리기
const screenScale=()=>Math.max(0.55,Math.min(1.25,cv.clientHeight/(TILE*11.5)));
function resize(){const d=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*d;cv.height=innerHeight*d;}
addEventListener('resize',resize);resize();
function drawMap(){
  const c0=Math.max(0,Math.floor((G.cam.x-cv.clientWidth/screenScale()/2)/TILE)-1),c1=Math.min(MW,c0+Math.ceil(cv.clientWidth/screenScale()/TILE)+3);
  const r0=Math.max(0,Math.floor((G.cam.y-cv.clientHeight/screenScale()/2)/TILE)-1),r1=Math.min(MH,r0+Math.ceil(cv.clientHeight/screenScale()/TILE)+3);
  for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++){const x=c*TILE,y=r*TILE;g.fillStyle=(r+c)%2?'#e8d6a8':'#e0cd9c';g.fillRect(x,y,TILE,TILE);}
  // 출발 지점 · 광산
  for(const t of [0,1])for(const s of spawns[t]){g.fillStyle=t?'#ff4a4a33':'#3d8bff33';g.fillRect(s.x-TILE/2,s.y-TILE/2,TILE,TILE);}
  g.save();g.translate(mine.x,mine.y);g.fillStyle='#4a3a6a';g.beginPath();g.ellipse(0,0,40,28,0,0,7);g.fill();g.fillStyle='#2a1a3a';g.beginPath();g.ellipse(0,2,26,16,0,0,7);g.fill();
  g.fillStyle='#c08aff';g.globalAlpha=0.5+0.3*Math.sin(G.t*4);g.beginPath();g.ellipse(0,0,14,9,0,0,7);g.fill();g.restore();
  for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++){const ch=MAP[r][c],x=c*TILE,y=r*TILE;
    if(ch==='#'){g.fillStyle='#7a5a3a';g.fillRect(x,y,TILE,TILE);g.fillStyle='#a07a4a';g.fillRect(x+3,y+3,TILE-6,TILE-14);g.fillStyle='#5a3a22';g.fillRect(x,y+TILE-8,TILE,8);}}
}
function drawBushes(){
  const c0=Math.max(0,Math.floor((G.cam.x-cv.clientWidth/screenScale()/2)/TILE)-1),c1=Math.min(MW,c0+Math.ceil(cv.clientWidth/screenScale()/TILE)+3);
  const r0=Math.max(0,Math.floor((G.cam.y-cv.clientHeight/screenScale()/2)/TILE)-1),r1=Math.min(MH,r0+Math.ceil(cv.clientHeight/screenScale()/TILE)+3);
  for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++){if(MAP[r][c]!=='*')continue;const x=c*TILE,y=r*TILE,meIn=inBush(G.me.x,G.me.y)&&Math.floor(G.me.x/TILE)===c&&Math.floor(G.me.y/TILE)===r;
    g.globalAlpha=meIn?0.55:0.92;g.fillStyle='#3f8a3a';g.fillRect(x,y,TILE,TILE);g.fillStyle='#5cb84a';
    for(let k=0;k<5;k++){const bx=x+6+((k*17+c*7)%36),by=y+6+((k*11+r*13)%34);g.beginPath();g.arc(bx,by,9,0,7);g.fill();}g.globalAlpha=1;}
}
function drawChar(c,x,y,face,state,t,sc,ctx){
  ctx=ctx||g;sc=sc||1;
  if(c.sheet){const S=SHEETS[c.sheet],im=IMG[S.img];if(ok(im)){const row=S[state]||S.idle,f=state==='attack'?Math.min(row[1]-1,Math.floor(t*row[2])):Math.floor(t*row[2])%row[1];
      const flip=S.right?face<0:face>0,s=S.sc*sc;ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(im,f*S.fw,row[0]*S.fh,S.fw,S.fh,-S.ax*s,-S.ay*s,S.fw*s,S.fh*s);ctx.restore();return;}}
  else if(c.img&&ok(IMG[c.img])){const im=IMG[c.img],s=2.4*sc,bob=state==='walk'?Math.abs(Math.sin(t*12))*3:Math.sin(t*3)*1.2;ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(x,y-bob);if(face<0)ctx.scale(-1,1);
      const sq=state==='attack'?1.12:1;ctx.scale(sq,1/sq);ctx.drawImage(im,-im.naturalWidth*s/2,-im.naturalHeight*s,im.naturalWidth*s,im.naturalHeight*s);ctx.restore();return;}
  ctx.fillStyle=c.col;ctx.beginPath();ctx.arc(x,y-20*sc,18*sc,0,7);ctx.fill();
}
function drawUnit(u){
  if(!alive(u))return;
  const seen=visibleToTeam(u,G.me.team);if(!seen)return;
  const hidden=u.team===G.me.team&&inBush(u.x,u.y);
  g.save();if(hidden)g.globalAlpha=0.55;
  g.fillStyle='#0004';g.beginPath();g.ellipse(u.x,u.y+14,22,8,0,0,7);g.fill();
  g.strokeStyle=TEAMC[u.team];g.lineWidth=3;g.beginPath();g.ellipse(u.x,u.y+14,24,10,0,0,7);g.stroke();
  // 조준선 (나만)
  if(u===G.me){g.save();g.globalAlpha=0.25;g.strokeStyle='#fff';g.lineWidth=u.c.atk.type==='spread'||u.c.atk.type==='flame'?18:6;g.beginPath();g.moveTo(u.x,u.y);g.lineTo(u.x+Math.cos(u.aim)*Math.min(u.c.atk.range,500),u.y+Math.sin(u.aim)*Math.min(u.c.atk.range,500));g.stroke();g.restore();}
  const face=Math.cos(u.aim)<0?-1:1;
  const state=u.atkT>0||u.dash?'attack':u.moving?'walk':'idle';
  if(u.hitFlash>0)g.filter='brightness(2.2)';
  drawChar(u.c,u.x,u.y+14,u.moving&&u.atkT<=0?u.face:face,state,u.atkT>0?0.35-u.atkT:u.anim,1);
  g.filter='none';
  if(u.slow>0){g.fillStyle='#4a3a8a66';g.beginPath();g.arc(u.x,u.y-8,26,0,7);g.fill();}
  g.restore();
  // 체력 · 탄 · 이름 · 에너지
  const w=56,top=u.y-62;
  g.fillStyle='#000a';g.fillRect(u.x-w/2-1,top-1,w+2,9);g.fillStyle=u.team===0?(u===G.me?'#7be07b':'#4aa8ff'):'#ff5a5a';g.fillRect(u.x-w/2,top,w*u.hp/u.max,7);
  g.font='bold 11px sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#000';g.strokeText(u.c.name,u.x,top-5);g.fillStyle='#fff';g.fillText(u.c.name,u.x,top-5);
  if(u.gems){g.fillStyle='#c08aff';g.strokeText('⚡'+u.gems,u.x,top-18);g.fillText('⚡'+u.gems,u.x,top-18);}
  if(u===G.me){for(let i=0;i<3;i++){const full=i<Math.floor(u.ammo),part=i===Math.floor(u.ammo)?u.reload/u.c.atk.reload:0;g.fillStyle='#0008';g.fillRect(u.x-27+i*19,u.y+30,17,5);g.fillStyle='#ff9a2a';g.fillRect(u.x-27+i*19,u.y+30,17*(full?1:part),5);}
    g.fillStyle='#0008';g.fillRect(u.x-27,u.y+37,55,4);g.fillStyle=u.sup>=1?'#ffd84a':'#c9a24a';g.fillRect(u.x-27,u.y+37,55*u.sup,4);}
}
function drawShots(){
  for(const s of G.shots){
    if(s.kind==='lob'){const q=s.t/s.dur,x=s.x0+(s.tx-s.x0)*q,y=s.y0+(s.ty-s.y0)*q-Math.sin(q*Math.PI)*110;
      if(s.team===G.me.team||visibleToTeam(s.owner,G.me.team)){g.strokeStyle=s.col+'88';g.setLineDash([6,6]);g.beginPath();g.arc(s.tx,s.ty,s.rad,0,7);g.stroke();g.setLineDash([]);}
      g.fillStyle=s.col;g.beginPath();g.arc(x,y,s.sup?16:10,0,7);g.fill();g.fillStyle='#fff6';g.beginPath();g.arc(x-3,y-3,4,0,7);g.fill();continue;}
    g.fillStyle=s.col;g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.fill();
    if(s.kind==='bigshot'&&s.owner.c.id==='gtong'&&ok(IMG['vts-geonwootong'])){const im=IMG['vts-geonwootong'];g.save();g.translate(s.x,s.y);g.rotate(G.t*12);g.imageSmoothingEnabled=false;g.drawImage(im,-24,-20,48,40);g.restore();}
    if(s.kind==='flame'){g.fillStyle='#fff3a066';g.beginPath();g.arc(s.x,s.y,s.r*0.6,0,7);g.fill();}
  }
}
function drawFx(){
  for(const f of G.fx){const q=f.t/(f.k==='num'?0.8:f.k==='txt'?1.2:0.6);g.save();g.globalAlpha=Math.max(0,1-q);
    if(f.k==='num'||f.k==='txt'){g.font='bold '+(f.k==='txt'?18:14)+'px sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#000';g.strokeText(f.s,f.x,f.y-q*24);g.fillStyle=f.col;g.fillText(f.s,f.x,f.y-q*24);}
    else if(f.k==='ring'){g.strokeStyle=f.col;g.lineWidth=6;g.beginPath();g.arc(f.x,f.y,f.rad*Math.min(1,q*2.5),0,7);g.stroke();}
    else if(f.k==='splash'){g.fillStyle=f.col;g.globalAlpha*=0.6;g.beginPath();g.arc(f.x,f.y,f.rad*(0.6+q*0.4),0,7);g.fill();}
    else if(f.k==='bite'){g.translate(f.x,f.y);g.rotate(f.ang);g.strokeStyle='#ffe08a';g.lineWidth=5;g.beginPath();g.arc(0,-6,24,0.3,2.8);g.stroke();g.beginPath();g.arc(0,6,24,-2.8,-0.3);g.stroke();}
    else if(f.k==='boom'){g.fillStyle=f.col;g.beginPath();g.arc(f.x,f.y,10+q*40,0,7);g.fill();}
    else if(f.k==='spark'){g.fillStyle=f.col;g.fillRect(f.x-3,f.y-3,6,6);}
    else if(f.k==='trail'){g.fillStyle=f.col;g.globalAlpha*=0.5;g.beginPath();g.arc(f.x,f.y,16,0,7);g.fill();}
    else if(f.k==='wave'){g.translate(f.x,f.y);g.rotate(f.ang);const gr=g.createLinearGradient(0,0,f.range,0);gr.addColorStop(0,'#ffb02a00');gr.addColorStop(1,'#ffe08acc');g.fillStyle=gr;g.fillRect(0,-60,f.range*Math.min(1,q*3),120);}
    g.restore();}
  for(const z of G.zones){g.save();g.globalAlpha=0.25+0.1*Math.sin(G.t*6);g.fillStyle='#7be07b';g.beginPath();g.arc(z.x,z.y,z.rad,0,7);g.fill();g.globalAlpha=1;
    g.fillStyle='#8a5a2a';g.fillRect(z.x-2,z.y-46,4,46);g.fillStyle='#ffd84a';g.fillRect(z.x+2,z.y-46,22,14);g.restore();}
}
function drawGems(){
  const im=IMG['vts-energy'];
  for(const gm of G.gems){const y=gm.y-6+Math.sin(G.t*4+gm.x)*3;if(ok(im)){g.imageSmoothingEnabled=false;g.drawImage(im,gm.x-14,y-14,28,28);}else{g.fillStyle='#c08aff';g.beginPath();g.arc(gm.x,y,10,0,7);g.fill();}}
}
function drawHud(W,H){
  const b=teamGems(0),r=teamGems(1);
  g.fillStyle='#0a1124cc';g.fillRect(W/2-170,8,340,52);
  g.font='bold 24px sans-serif';g.textAlign='center';g.fillStyle=TEAMC[0];g.fillText('⚡ '+b,W/2-100,42);g.fillStyle=TEAMC[1];g.fillText(r+' ⚡',W/2+100,42);
  const tm=Math.max(0,Math.ceil(G.time));g.fillStyle='#fff';g.font='bold 18px sans-serif';g.fillText(Math.floor(tm/60)+':'+String(tm%60).padStart(2,'0'),W/2,32);
  if(G.cd.team>=0){g.font='bold 22px sans-serif';g.fillStyle=TEAMC[G.cd.team];g.fillText((G.cd.team===0?'파랑팀':'빨강팀')+' 승리까지 '+Math.ceil(G.cd.t)+'초!',W/2,90);}
  else{g.font='12px sans-serif';g.fillStyle='#fff';g.fillText('10개 모으고 15초 버티기',W/2,54);}
  g.textAlign='left';g.font='bold 13px sans-serif';G.msg.forEach((m,i)=>{g.fillStyle='#0008';g.fillRect(10,10+i*22,190,20);g.fillStyle=m.col;g.fillText(m.s,16,25+i*22);});
  if(!alive(G.me)){g.textAlign='center';g.font='bold 30px sans-serif';g.fillStyle='#fff';g.fillText('부활까지 '+Math.ceil(G.me.dead)+'초',W/2,H/2);}
  // 터치 조이스틱 표시
  for(const k of ['move','aim']){const s=touch[k];if(!s)continue;g.globalAlpha=0.35;g.fillStyle='#fff';g.beginPath();g.arc(s.sx,s.sy,50,0,7);g.fill();g.globalAlpha=0.7;const dx=s.x-s.sx,dy=s.y-s.sy,l=Math.min(50,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);g.fillStyle=k==='aim'?'#ff9a2a':'#3d8bff';g.beginPath();g.arc(s.sx+Math.cos(a)*l,s.sy+Math.sin(a)*l,24,0,7);g.fill();g.globalAlpha=1;}
}
function draw(){
  const d=cv.width/cv.clientWidth,W=cv.clientWidth,H=cv.clientHeight,s=screenScale();
  g.setTransform(d,0,0,d,0,0);g.fillStyle='#5a3a22';g.fillRect(0,0,W,H);
  g.save();const sh=G.shake>0?(Math.random()-0.5)*G.shake*16:0;g.translate(W/2+sh,H/2+sh);g.scale(s,s);g.translate(-G.cam.x,-G.cam.y);
  drawMap();drawGems();
  for(const z of G.zones){g.save();g.globalAlpha=0.2;g.fillStyle='#7be07b';g.beginPath();g.arc(z.x,z.y,z.rad,0,7);g.fill();g.restore();}
  G.units.slice().sort((a,b)=>a.y-b.y).forEach(drawUnit);
  drawShots();drawBushes();drawFx();
  g.restore();drawHud(W,H);
}
function loop(now){const dt=Math.min(0.05,(now-last)/1000||0);last=now;if(G){if(!G.over)update(dt);draw();}raf=requestAnimationFrame(loop);}

// ── 메뉴
function buildCards(){
  const box=$('cards');box.innerHTML='';
  for(const c of CHARS){const d=document.createElement('div');d.className='card'+(c.id===pick?' on':'');
    const cvs=document.createElement('canvas');cvs.width=84;cvs.height=84;
    const paint=()=>{const x=cvs.getContext('2d');x.clearRect(0,0,84,84);drawChar(c,42,76,1,'idle',0,c.sheet==='hamchan'?0.95:1.3,x);};paint();
    for(const im of Object.values(IMG))if(!ok(im))im.addEventListener('load',paint,{once:true});
    d.append(cvs);d.insertAdjacentHTML('beforeend','<b>'+c.name+'</b><span class="role">'+c.role+'</span><small>❤ '+c.hp+' · 💨 '+c.spd+'<br>'+c.desc+'<br>⭐ '+c.sup.name+'</small>');
    d.onclick=()=>{pick=c.id;localStorage.setItem('gwstars_pick',pick);buildCards();};box.appendChild(d);}
}
function start(){newGame();$('menu').classList.add('hide');$('result').classList.add('hide');$('superBtn').classList.remove('hide');}
$('play').onclick=start;$('again').onclick=start;
$('toMenu').onclick=()=>{G=null;$('result').classList.add('hide');$('menu').classList.remove('hide');buildCards();};
buildCards();raf=requestAnimationFrame(loop);
window.GWSTARS={get G(){return G;},start,CHARS,update};
})();
