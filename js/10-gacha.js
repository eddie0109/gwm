// 건우 대전쟁 · 10-gacha.js
// ════════ 뽑기 (건우통이 빙글빙글) ════════
let gst={mode:'idle',t0:0,kind:'n'},grun=false,chosenBanner=0;
const gcv=$('gcv');
function sp(c,grid,pal,x,y,ps,rot,sc){c.save();c.translate(x,y);c.rotate(rot||0);c.scale(sc||1,sc||1);
  const gw=Math.max(...grid.map(r=>r.length));spr(grid,-gw*ps/2,-grid.length*ps/2,ps,false,pal,c);c.restore();}
function gDraw(now){
  const c=gcv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,800,360);
  const xm=String(gst.kind).startsWith('x')||(gst.mode==='idle'&&chosenBanner===1),rare=gst.kind==='r'||xm,T=(now-gst.t0)/1000,D=rare?4.2:3.2,tB=D-1.4,m=gst.mode,reveal=(m==='anim'&&T>=tB)||m==='show';
  const g0=c.createRadialGradient(400,180,10,400,180,480);
  g0.addColorStop(0,xm?(reveal?'#2f8a4a':'#a82a2a'):reveal?(rare?'#6a2aa8':'#2f4f8f'):(rare?'#3a1466':'#1c2f55'));g0.addColorStop(1,xm?'#0d1f12':rare?'#0b0418':'#060a14');c.fillStyle=g0;c.fillRect(0,0,800,360);
  if(xm){c.fillStyle='#ffffff';for(let i=0;i<60;i++){const x=(i*97.3+now*0.015*(1+i%3))%800,y=(i*53.1+now*0.04*(1+i%4))%360;c.globalAlpha=0.5+0.5*((i%3)/2);c.fillRect(x,y,i%5?2:4,i%5?2:4);}c.globalAlpha=1;}
  c.fillStyle='#ffffff10';c.beginPath();c.ellipse(400,300,210,26,0,0,7);c.fill();
  for(let i=0;i<24;i++){const x=(i*113+now*0.02*(1+i%4))%800,y=360-((i*47+now*0.05*(1+i%3))%380);c.fillStyle=rare?'#ffd8ff':'#bfe0ff';c.globalAlpha=0.25+0.5*Math.abs(Math.sin(now*0.003+i));c.fillRect(x,y,3,3);}c.globalAlpha=1;
  if(!reveal){ // 건우통이 빙글빙글
    const can=fm(MY.find(u=>u.id==='gtong')),k=m==='idle'?0:Math.min(1,T/tB);
    const ang=m==='idle'?now*0.0015:(0.6*T+9*T*T*(0.4+k*0.6));
    const sc=1+(m==='idle'?0.04*Math.sin(now*0.004):0.12*Math.sin(T*10)*k+0.25*k),sh=m==='anim'?Math.sin(T*50)*4*k*k:0;
    c.save();c.globalAlpha=0.25+0.35*k;const ag=c.createRadialGradient(400+sh,170,10,400+sh,170,120+k*80);ag.addColorStop(0,rare?'#ffd84a':'#8fd0ff');ag.addColorStop(1,'#0000');c.fillStyle=ag;c.fillRect(150,0,500,360);c.restore();
    sp(c,can.grid,pl(can),400+sh,170,11,ang,sc);
    if(m==='anim')for(let i=0;i<10;i++){const a=i*0.628+T*(4+k*10),r=110+k*50;c.fillStyle=i%2?'#ffe27a':'#fff';c.fillRect(400+Math.cos(a)*r,170+Math.sin(a)*r*0.5,5,5);}
    c.font='bold 20px sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#000';c.fillStyle='#fff';
    const tx=m==='idle'?'건우통이 뽑기 기계를 돌리고 있어요…':(T<1?'두근두근…':'뭐가 나올까!?');c.strokeText(tx,400,336);c.fillText(tx,400,336);
    if(m==='anim'&&T>tB-0.3){c.fillStyle='rgba(255,255,255,'+Math.min(1,(T-(tB-0.3))/0.3)+')';c.fillRect(0,0,800,360);}
  }else{ // 펑! 캐릭터 등장
    const u=gres&&gres.u;if(!u)return;
    const q=m==='anim'?T-tB:9,e=Math.min(1,q/0.7),sc=e<1?(1+0.35*Math.sin(e*Math.PI))*e:1,v=fm(u),ps=Math.max(3,Math.floor(150/v.grid.length));
    c.save();c.translate(400,170);for(let i=0;i<18;i++){const a=i*Math.PI/9+now*0.0007;c.fillStyle=i%2?(rare?'#ffd84a66':'#ffe27a55'):'#ffffff33';c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a-0.09)*520,Math.sin(a-0.09)*520);c.lineTo(Math.cos(a+0.09)*520,Math.sin(a+0.09)*520);c.closePath();c.fill();}c.restore();
    if(v.gun||v.acid){c.save();c.translate(400,170+Math.sin(now*0.004)*4);c.scale(sc,sc);if(v.gun)drawGunIcon(c,-180,-105,360,210,false);else drawAcidIcon(c,-120,-120,240,240);c.restore();}
    else if(v.eunha){c.save();c.translate(400,170+Math.sin(now*0.004)*4);c.scale(sc,sc);c.globalCompositeOperation='lighter';const gg=c.createRadialGradient(0,0,10,0,0,230);gg.addColorStop(0,'#c8b8ff88');gg.addColorStop(1,'#6a5cff00');c.fillStyle=gg;c.fillRect(-240,-240,480,480);c.globalCompositeOperation='source-over';c.rotate(Math.sin(now*0.001)*0.08);drawEunhaIcon(c,-172,-148,344,296,false);c.restore();}
    else if(v.hamchan){c.save();c.translate(400,170+Math.sin(now*0.004)*4);c.scale(sc,sc);c.globalCompositeOperation='lighter';const hg=c.createRadialGradient(0,0,10,0,0,200);hg.addColorStop(0,'#ff9a3a88');hg.addColorStop(1,'#ff5a1a00');c.fillStyle=hg;c.fillRect(-220,-220,440,440);c.globalCompositeOperation='source-over';drawHamchanIcon(c,-150,-125,300,250,false);c.restore();}
    else if(v.train){c.save();c.translate(400,170+Math.sin(now*0.004)*4);c.scale(sc,sc);drawSteamTrainIcon(c,-176,-84,352,168,false,v.trainSkin);c.restore();}
    else sp(c,v.grid,pl(v),400,170+Math.sin(now*0.004)*4,ps,0,sc);
    if(m==='anim'){c.globalAlpha=Math.max(0,1.3-q);for(let i=0;i<26;i++){const a=i*0.241,r=Math.min(1,q*2)*(100+i%5*35);c.fillStyle=i%2?'#ffe27a':'#fff';c.fillRect(400+Math.cos(a)*r,170+Math.sin(a)*r,5,5);}c.globalAlpha=1;
      if(q<0.2){c.fillStyle='rgba(255,255,255,'+(1-q/0.2)+')';c.fillRect(0,0,800,360);}}
    if(q>0.4){c.textAlign='center';c.lineWidth=5;c.strokeStyle='#000';c.font='bold 30px sans-serif';c.strokeText(v.name,400,292);c.fillStyle='#fff';c.fillText(v.name,400,292);
      c.font='bold 18px sans-serif';const lab='★ '+TIERN[u.t]+' ★';c.strokeText(lab,400,324);c.fillStyle=u.t==='UR'?'hsl('+(now*0.2%360)+',90%,70%)':TIERC[u.t];c.fillText(lab,400,324);
      if(gres.dup){c.save();c.translate(580,80);c.rotate(-0.12);c.font='bold 42px sans-serif';c.lineWidth=6;c.strokeText('+1',0,0);c.fillStyle='#7dff9b';c.fillText('+1',0,0);c.restore();}
      if(!gres.dup){c.save();c.translate(580,80);c.rotate(0.2);c.font='bold 28px sans-serif';c.lineWidth=5;c.strokeText('NEW!',0,0);c.fillStyle='#ffe27a';c.fillText('NEW!',0,0);c.restore();}}
  }
  if(m==='anim'&&T>=D&&!gst.fin){gst.fin=1;gst.mode='show';if(gres)gres.anim=0;buildGa();}
}
function gLoop(now){if($('gacha').classList.contains('hide')){grun=false;return;}gDraw(now);requestAnimationFrame(gLoop);}
function gStart(){if(!grun){grun=true;requestAnimationFrame(gLoop);}}
// 배너: 기본 + 이벤트 기간에만 크리스마스 뽑기
const bannerList=()=>xmasOn()?['기본 레어 뽑기','🎄 크리스마스 뽑기']:['기본 레어 뽑기'];
function buildGa(){
  $('gc').textContent='🎫'+tk+'  🌟'+rt+'  💎'+em;const bt=$('bannerTabs');bt.innerHTML='';const banners=bannerList();if(chosenBanner>=banners.length)chosenBanner=0;banners.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.className=i===chosenBanner?'selected':'';b.onclick=()=>{chosenBanner=i;gres=null;buildGa();};bt.appendChild(b);});
  const p=$('gp');p.innerHTML='';const busy=!!(gres&&gres.anim),pend=!!(gres&&gres.dup&&!gres.done);
  const msg=document.createElement('div');msg.style.cssText='min-height:22px;font-size:.9rem';
  if(busy)msg.textContent='뽑는 중…';
  else if(gres&&gres.multi)msg.innerHTML='<b>10회 뽑기 결과</b><div class="g10">'+gres.multi.map(r=>'<span class="g10c" style="background:'+TIERC[r.u.t]+'">'+fm(r.u).name+(r.dup?' <i>📦</i>':' <b>NEW</b>')+'</span>').join('')+'</div>';
  else if(gres)msg.innerHTML='<b>'+fm(gres.u).name+'</b> 획득! <small>'+(gres.dup?'중복 획득 → 📦 보관함에 저장 (+1 · XP · GP로 바꿀 수 있어요)':'새 캐릭터를 얻었어요!')+'</small>';
  else msg.innerHTML=chosenBanner===1?'<small>🎄 크리스마스 한정: 이벤트 레어 70% · 이벤트 슈퍼레어 25% · 이벤트 울슈레 5% (12/1 ~ 1/7)</small>':'<small>일반 뽑기: 기본 / 레어 뽑기: 공통 레어 70% · 공통 슈퍼레어 25% · 울슈레 5%</small>'; 
  p.appendChild(msg);
  const row=document.createElement('div');row.className='nav';
  const mk=(t,fn,dis)=>{const b=document.createElement('button');b.textContent=t;b.disabled=!!dis;b.onclick=fn;row.appendChild(b);};
  if(boxOpen&&!busy){buildDupBox(p);return;}
  const lock=busy||pend;
  if(chosenBanner===1){mk('🎄 뽑기 (🌟1)',()=>pull('x',1,'rt'),lock||rt<1);mk('🎄 10회 (🌟10)',()=>pull('x',10,'rt'),lock||rt<10);mk('🎄 10회 (💎750)',()=>pull('x',10,'em'),lock||em<750);}
  else{mk('일반 뽑기 (🎫1)',()=>pull('n',1,'tk'),lock||tk<1);mk('일반 10회 (🎫10)',()=>pull('n',10,'tk'),lock||tk<10);
  mk('🌟 레어 (🌟1)',()=>pull('r',1,'rt'),lock||rt<1);mk('🌟 레어 10회 (🌟10)',()=>pull('r',10,'rt'),lock||rt<10);mk('🌟 레어 10회 (💎750)',()=>pull('r',10,'em'),lock||em<750);}
  mk('📦 보관함 ('+boxCount()+')',()=>{boxOpen=true;buildGa();},busy);
  mk('💎30 → 🎫1',()=>{em-=30;tk++;save();buildGa();},busy||em<30);
  mk('💎100 → 🌟1',()=>{em-=100;rt++;save();buildGa();},busy||em<100);
  p.appendChild(row);
}
// 뽑기 1번: kind 'n' 일반(기본 캐릭터) / 'r' 레어(공통) / 'x' 크리스마스(이벤트 전용)
function drawOne(kind){
  let pool;
  if(kind==='n')pool=MY.filter(u=>u.t==='N');
  else{const x=Math.random(),tier=x<0.05?'UR':x<0.30?'SR':'R';pool=MY.filter(u=>u.t===tier&&(kind==='x'?u.ev==='xmas':!u.ev));}
  const u=pool[Math.floor(Math.random()*pool.length)],dup=avail(u);
  if(dup)dupBox[u.id]=(dupBox[u.id]||0)+1;else own[u.id]=1; // 중복은 바로 +1이 아니라 보관함으로
  qs.ga++;return {u,dup,plus:dupBox[u.id]||0};
}
// n회 뽑기. pay: 'tk' 건우 티켓(1회당 1) / 'rt' 레어 티켓(1회당 1) / 'em' 보석(10회 750)
const TIER_RANK={UR:4,SR:3,R:2,N:1,EX:0};
function pull(kind,n,pay){
  n=n||1;pay=pay||(kind==='n'?'tk':'rt');
  if(gres&&(gres.anim||(gres.dup&&!gres.done)))return;
  const cost=pay==='em'?(n===10?750:100*n):n;
  if(pay==='tk'){if(tk<cost)return;tk-=cost;}else if(pay==='rt'){if(rt<cost)return;rt-=cost;}else{if(em<cost)return;em-=cost;}
  const res=[];for(let i=0;i<n;i++)res.push(drawOne(kind));
  const best=res.reduce((a,b)=>TIER_RANK[b.u.t]>TIER_RANK[a.u.t]||(TIER_RANK[b.u.t]===TIER_RANK[a.u.t]&&!b.dup&&a.dup)?b:a,res[0]);
  gres={u:best.u,dup:best.dup,done:best.dup?'📦':null,anim:1,kind,multi:n>1?res:null};
  gst={mode:'anim',t0:performance.now(),kind};save();sfx('gacha',kind!=='n'||best.u.t==='UR');buildGa();gStart();
}

// ── 📦 중복 보관함: 뽑기에서 나온 중복 캐릭터를 모아 두고 +1 · XP · GP로 바꿔요.
const PLUS_MAX=30;
const DUP_XP={N:300,R:2000,SR:6000,UR:30000,EX:2000},DUP_NP={N:2,R:15,SR:30,UR:100,EX:15};
let boxOpen=false;
const boxCount=()=>Object.values(dupBox).reduce((a,b)=>a+(+b||0),0);
function buildDupBox(p){
  const head=document.createElement('div');head.className='tr';
  head.innerHTML='<b>📦 중복 보관함</b> <small>보유 XP '+xp.toLocaleString()+' · GP '+np+' (GP는 3형 캐릭터의 본능에 써요) · +레벨은 최대 +'+PLUS_MAX+'</small>';
  const back=document.createElement('button');back.textContent='← 뽑기로';back.onclick=()=>{boxOpen=false;buildGa();};head.appendChild(back);
  const ids=Object.keys(dupBox).filter(id=>dupBox[id]>0&&MY.find(u=>u.id===id));
  if(ids.length){const all=document.createElement('button');all.textContent='전부 XP로';all.onclick=()=>{for(const id of ids){const u=MY.find(x=>x.id===id);xp+=DUP_XP[u.t]*dupBox[id];dupBox[id]=0;}save();buildGa();};head.appendChild(all);
    const alln=document.createElement('button');alln.textContent='전부 GP로';alln.onclick=()=>{for(const id of ids){const u=MY.find(x=>x.id===id);np+=DUP_NP[u.t]*dupBox[id];dupBox[id]=0;}save();buildGa();};head.appendChild(alln);}
  p.appendChild(head);
  if(!ids.length){const e=document.createElement('p');e.innerHTML='<small>보관함이 비어 있어요. 뽑기에서 이미 가진 캐릭터가 나오면 여기에 모여요.</small>';p.appendChild(e);return;}
  const list=document.createElement('div');list.className='dupbox';
  for(const id of ids){const u=MY.find(x=>x.id===id),n=dupBox[id],pl=plusLv[id]||0,row=document.createElement('div');row.className='tr';
    row.appendChild(ico(u));const info=document.createElement('div');info.innerHTML='<b>'+fm(u).name+'</b> '+tier(u)+' <small>×'+n+' · 현재 +'+pl+'</small>';
    const btns=document.createElement('div');btns.style.cssText='display:flex;gap:4px;flex-wrap:wrap;margin-top:3px';
    const b=(t,fn,dis)=>{const x=document.createElement('button');x.textContent=t;x.disabled=!!dis;x.onclick=fn;btns.appendChild(x);};
    const take=()=>{dupBox[id]--;if(dupBox[id]<=0)delete dupBox[id];};
    b(pl>=PLUS_MAX?'+'+PLUS_MAX+' MAX':'+1 사용 (→ +'+(pl+1)+')',()=>{if((plusLv[id]||0)>=PLUS_MAX)return;take();plusLv[id]=(plusLv[id]||0)+1;save();buildGa();},pl>=PLUS_MAX);
    b('XP로 (+'+DUP_XP[u.t].toLocaleString()+')',()=>{take();xp+=DUP_XP[u.t];save();buildGa();});
    b('GP로 (+'+DUP_NP[u.t]+')',()=>{take();np+=DUP_NP[u.t];save();buildGa();});
    info.appendChild(btns);row.appendChild(info);list.appendChild(row);}
  p.appendChild(list);
}
