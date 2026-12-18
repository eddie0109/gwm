// 건우 대전쟁 · 02d-gun-acid.js
// 슈퍼 레어 「김 gun」: 업로드된 픽셀 애니메이션(이동·공격 대기·3연사·넉백)을 칸 단위 좌표 그대로 옮겨 그립니다.
// 울트라 슈퍼 레어 「황산 시험관」: 64px 시험관 도트·회전 비행·충돌·황산 장판(거품·연기) 연출을 옮겼습니다.
(function(){
'use strict';
// ════════ 김 gun ════════
// 원본: 칸(c,r) → 화면 x=(c+6)*S, y=(r+3)*S. 발은 r=19~20, 몸 중심 c≈12. 오른쪽(총구 방향)을 바라봄.
const GC=3;                                  // 게임에서 칸 하나 = 3px
const GAX=12, GAY=20;                        // 기준점(발밑)
function F(o,d){const b={bx:0,by:0,hx:0,hy:0,gx:0,gy:0,lf:[0,0],rf:[0,0],d:d||100};for(const k in o)b[k]=o[k];return b;}
function FA(bx,o,d){o.bx=bx;o.lf=[-bx,0];o.rf=[-bx,0];return F(o,d);}
const GA={
 walk:[F({lf:[-1,0],rf:[1,0]},110),F({by:-1,lf:[3,-1],rf:[-4,0]},110),F({lf:[6,0],rf:[-6,0]},110),F({by:-1,lf:[1,0],rf:[-2,-1]},110)],
 ready:[F({},450),F({by:1,gy:-1},450)],
 attack:[F({},120),F({by:1,gy:-1,lf:[-1,0],rf:[1,0]},80),
  FA(-1,{gx:-1,flash:2,cas:[15,7]},60),FA(-1,{gx:-1,flash:1,smoke:1,cas:[17,5]},50),FA(-1,{smoke:2,cas:[19,5]},60),
  FA(-1,{gx:-1,flash:2,cas:[15,7]},60),FA(-1,{gx:-1,flash:1,smoke:1,cas:[17,5]},50),FA(-1,{smoke:2,cas:[19,5]},60),
  FA(-2,{gx:-1,flash:2,cas:[15,7]},60),FA(-2,{gx:-1,flash:1,smoke:1,cas:[17,5]},50),FA(-1,{smoke:2},80),F({smoke:2},100),F({},140)],
 knock:[F({tint:1,ouch:1,spark:1},90),F({bx:-2,by:-1,hx:-1,gy:-1,tint:1,ouch:1,lf:[0,-1],rf:[-1,-2]},90),F({bx:-4,by:-2,hx:-1,gy:-2,ouch:1,lf:[0,-3],rf:[-1,-4]},100),
  F({bx:-5,by:-1,hx:-1,gy:-1,ouch:1,lf:[1,-2],rf:[0,-2]},90),F({bx:-6,by:1,hy:1,gy:1,lf:[2,0],rf:[2,0]},110),F({bx:-6,lf:[1,0],rf:[1,0]},110)]
};
const dur=a=>a.reduce((s,f)=>s+f.d,0)/1000;
const GUN_T={attack:dur(GA.attack),knock:dur(GA.knock)};
// 실제 발사 순간(초) = 총구 불꽃(flash 2) 칸이 시작되는 시각 → 3연사 판정 시각으로 사용
let acc=0;const SHOTS=[];for(const f of GA.attack){if(f.flash===2)SHOTS.push(+(acc/1000).toFixed(3));acc+=f.d;}
window.GUN_TIMING={attack:GUN_T.attack,shots:SHOTS};
function frameAt(list,t,loop){const total=dur(list);let x=loop?(t%total):Math.min(t,total-0.0001);for(const f of list){x-=f.d/1000;if(x<0)return f;}return list[list.length-1];}
function lineCells(R,x0,y0,x1,y1,col){let dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,e=dx-dy;for(;;){R(x0,y0,1,1,col);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>-dy){e-=dy;x0+=sx;}if(e2<dx){e+=dx;y0+=sy;}}}
function drawGunFrame(c,f,x,y,s,flip){
  c.save();c.translate(x,y);if(flip)c.scale(-1,1);
  const R=(cc,rr,w,h,col)=>{c.fillStyle=col;c.fillRect((cc-GAX)*s,(rr-GAY)*s,w*s,h*s);};
  const K=f.tint?'#e24b4a':'#1f1f1e',HF=f.tint?'#fcebeb':'#ffffff';
  const hip=15+f.by,Lx=9+f.bx+f.lf[0],Ly=19+f.lf[1],Rx=14+f.bx+f.rf[0],Ry=19+f.rf[1];
  lineCells(R,11+f.bx,hip,Lx,Ly,K);R(Lx,Ly,2,1,K);lineCells(R,12+f.bx,hip,Rx,Ry,K);R(Rx,Ry,2,1,K);
  R(11+f.bx,7+f.by,2,8,K);
  const hx=f.bx+f.hx,hy=f.by+f.hy;
  R(9+hx,hy,5,1,K);R(8+hx,1+hy,1,5,K);R(14+hx,1+hy,1,5,K);R(9+hx,6+hy,5,1,K);R(9+hx,1+hy,5,5,HF);
  if(f.ouch)R(11+hx,3+hy,2,1,K);else R(12+hx,2+hy,1,2,K);R(11+hx,5+hy,2,1,K);
  const GX=f.bx+f.gx,GY2=f.by+f.gy,WD='#A0652D',WD2='#8a5224',M='#6b7280',ML='#9ca3af',D='#4b5563';
  const G=(a,b,w,h,col)=>R(a+GX,b+GY2,w,h,col);
  G(2,10,1,2,D);G(3,10,5,1,WD);G(5,9,3,1,WD);G(3,11,4,1,WD);G(8,9,10,1,ML);G(8,10,8,1,M);G(14,8,2,1,D);
  G(10,11,1,1,WD2);G(9,12,1,1,WD2);G(11,11,2,1,D);G(13,11,2,2,D);G(14,13,2,1,D);G(15,14,2,1,D);
  G(18,9,6,1,WD2);G(17,10,7,2,WD);G(24,9,2,2,D);G(25,7,1,2,D);G(26,10,5,1,D);G(31,9,1,3,M);
  lineCells(R,11+f.bx,8+f.by,10+GX,11+GY2,K);lineCells(R,12+f.bx,8+f.by,19+GX,12+GY2,K);R(10+GX,11+GY2,1,2,K);
  if(f.flash===2){G(32,8,2,5,'#ff9f1c');G(32,9,4,3,'#ffd23f');G(36,10,1,1,'#ffffff');}
  if(f.flash===1){G(32,9,2,3,'#ffd23f');G(34,10,1,1,'#ff9f1c');}
  if(f.smoke===1){G(33,9,1,1,'#9ca3af');G(34,8,1,1,'#9ca3af');}
  if(f.smoke===2){G(35,7,1,1,'#b4b8bf');G(36,6,1,1,'#b4b8bf');}
  if(f.cas)G(f.cas[0],f.cas[1],1,1,'#e0b341');
  if(f.spark){R(16,7,1,5,'#ff9f1c');R(14,9,5,1,'#ff9f1c');R(16,9,1,1,'#ffffff');}
  c.restore();
}
// 아이콘: 원본 칸 범위 2~37열 × 0~20행(36×21칸)을 w×h에 맞춰 그림
window.drawGunIcon=function(c,x,y,w,h,flip){c.save();c.imageSmoothingEnabled=false;const s=Math.min(w/36,h/21);
  drawGunFrame(c,GA.ready[0],x+(flip?26:10)*s,y+20*s,s,flip);c.restore();};
window.drawGunUnit=function(c,u,ft){
  const tm=S?S.t:0,flip=u.team===0; // 원본은 오른쪽을 봄 → 아군(왼쪽 전진)은 반전
  const st=u._gn||(u._gn={last:tm,t:0,kb:9,wasKt:false});let dt=Math.max(0,Math.min(0.1,tm-st.last));st.last=tm;if(u.fr>0&&ft===0)dt=0;st.t+=dt;
  if(u.kt>0&&!st.wasKt)st.kb=0;st.wasKt=u.kt>0;st.kb+=dt;
  let f;
  if(ft===0&&u.at>0)f=frameAt(GA.attack,Math.max(0,(u.ad||GUN_T.attack)-u.at)*(GUN_T.attack/(u.ad||GUN_T.attack)),false);
  else if(st.kb<GUN_T.knock)f=frameAt(GA.knock,st.kb,false);
  else if(u.mv)f=frameAt(GA.walk,st.t,true);else f=frameAt(GA.ready,st.t,true);
  c.save();
  if(ft>0){const q=ft/0.6;c.globalAlpha=Math.max(0,1-q);c.translate((flip?1:-1)*q*80,-Math.sin(q*Math.PI)*40+q*20);}
  else{c.fillStyle='rgba(0,0,0,0.2)';c.beginPath();c.ellipse(u.x,GY+2,22,4,0,0,7);c.fill();}
  drawGunFrame(c,u.hf>0&&ft===0?Object.assign({},f,{tint:1}):f,u.x,GY,GC,flip);
  c.restore();
  // 발사 순간: 목표까지 총알 궤적
  if(ft===0&&f.flash===2&&u.ztx!=null){const dir=flip?-1:1,mx=u.x+dir*(36-GAX)*GC,my=GY+(10-GAY)*GC+(f.by+f.gy)*GC;
    c.save();c.strokeStyle='rgba(255,230,120,0.9)';c.lineWidth=2;c.beginPath();c.moveTo(mx,my);c.lineTo(u.ztx,GY-26);c.stroke();
    c.fillStyle='#fff6c0';c.fillRect(u.ztx-3,GY-29,6,6);c.restore();}
  if(ft===0&&u.sl>0){c.save();c.globalAlpha=0.25;c.fillStyle='#4aa3ff';c.fillRect(u.x-30,GY-70,60,70);c.restore();}
};

// ════════ 황산 시험관 ════════
function mkGrid(w,h){const g=[];for(let r=0;r<h;r++){g.push([]);for(let c=0;c<w;c++)g[r].push('.');}return g;}
function fillG(g,c0,r0,c1,r1,ch){for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)if(g[r]&&c>=0&&c<g[0].length)g[r][c]=ch;}
function buildTube(){
  const g=mkGrid(64,64);
  fillG(g,24,0,39,9,'C');fillG(g,24,0,39,1,'c');fillG(g,37,0,39,9,'c');fillG(g,24,8,39,9,'c');fillG(g,27,3,29,7,'k');
  fillG(g,16,10,47,13,'g');fillG(g,17,11,46,12,'G');fillG(g,19,11,32,11,'w');
  for(let r=14;r<64;r++){const hw=r<=50?13:Math.sqrt(169-(r-50)*(r-50));
    for(let c=0;c<64;c++){const d=hw-Math.abs(c-31.5);if(d<0)continue;
      if(d<1.5)g[r][c]='g';else if(d<3)g[r][c]='G';
      else if(r<=60){if(r>=30){const v=(r-30)/30+Math.sin(c*0.55+r*0.2)*0.14+((r+c)%2?0.05:-0.05);g[r][c]=r<=31?'A':v<0.15?'a':v<0.32?'b':v<0.5?'m':v<0.7?'t':v<0.88?'s':'S';}}
      else g[r][c]='G';}}
  for(let h=18;h<=47;h++){g[h][23]='w';g[h][24]='w';}for(let h2=20;h2<=26;h2++)g[h2][28]='w';
  return g;
}
const TUBE=buildTube();
const TPAL={C:'#a8743a',c:'#7d5226',k:'#c48d4d',g:'#3f8fc0',G:'#7ec8f0',w:'#f2fcff',A:'#4fb894',a:'#8ee6b4',b:'#86e0b0',m:'#7edaac',t:'#76d4a8',s:'#6ecea4',S:'#5fbf95'};
const TS=1.1; // 게임 표시 배율
// 회전 그리기: 각 화면 픽셀을 원본 칸으로 역변환 (원본 spr 함수와 같은 방식). 각도별로 캐시.
const ROT={};
function tubeCanvas(deg,white){const key=deg+(white?'w':'');if(ROT[key])return ROT[key];
  const cv=document.createElement('canvas');cv.width=cv.height=70;const x=cv.getContext('2d');
  const th=deg*Math.PI/180,co=Math.cos(th),si=Math.sin(th);
  for(let dy=-34;dy<=34;dy++)for(let dx=-34;dx<=34;dx++){const sx=Math.round(co*dx+si*dy+32),sy=Math.round(-si*dx+co*dy+32);
    if(sy<0||sy>=64||sx<0||sx>=64)continue;const ch=TUBE[sy][sx];if(ch==='.')continue;x.fillStyle=white?'#ffffff':TPAL[ch];x.fillRect(dx+35,dy+35,1,1);}
  return ROT[key]=cv;}
window.drawAcidIcon=function(c,x,y,w,h){c.save();c.imageSmoothingEnabled=false;c.drawImage(tubeCanvas(0),3,3,64,64,x,y,w,h);c.restore();};
// 비행 경로: 원본처럼 포물선(높이 ∝ t(1-t)) + 30도 단위 회전
const ACID_WIND=0.4,ACID_FLY=1.1;
window.ACID_TIMING={wind:ACID_WIND,fly:ACID_FLY,total:ACID_WIND+ACID_FLY};
function acidPos(u){const T=Math.max(0,(u.ad||1.5)-u.at)*((ACID_WIND+ACID_FLY)/(u.ad||1.5));
  const x0=u.x,y0=GY-38;
  if(T<ACID_WIND)return {x:x0+(Math.random()*4-2),y:y0+3,deg:u.team===0?22:-22,fly:false};
  const t=Math.min(1,(T-ACID_WIND)/ACID_FLY),x1=u.ztx!=null?u.ztx:x0;
  return {x:x0+(x1-x0)*t,y:y0+(GY-24-y0)*t-170*t*(1-t),deg:(u.team===0?-1:1)*Math.floor(t*1080/30)*30,fly:true,t};}
window.drawAcidUnit=function(c,u,ft){
  const tm=S?S.t:0,st=u._ac||(u._ac={last:tm,P:[]});let dt=Math.max(0,Math.min(0.1,tm-st.last));st.last=tm;
  let x=u.x,y=GY-38+Math.round(Math.sin(tm*6+(u.ph||0))*2),deg=0;
  if(ft===0&&u.at>0){const q=acidPos(u);x=q.x;y=q.y;deg=q.deg;
    if(q.fly&&st.P.length<60)st.P.push({x,y,vx:(u.team===0?1:-1)*12,vy:6,l:0.35,ml:0.35,c:Math.random()<0.5?'#8ee6b4':'#76d4a8'});}
  else if(u.mv)deg=(u.team===0?-1:1)*Math.round(Math.sin(tm*10)*6);
  if(u.kt>0)deg=(u.team===0?1:-1)*25;
  for(const p of st.P){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}st.P=st.P.filter(p=>p.l>0);
  c.save();c.imageSmoothingEnabled=false;
  for(const p of st.P){c.globalAlpha=p.l/p.ml;c.fillStyle=p.c;c.fillRect(p.x-2,p.y-2,4,4);}c.globalAlpha=1;
  if(ft>0){const q=ft/0.6;c.globalAlpha=Math.max(0,1-q);}
  else if(!(u.at>0)){c.fillStyle='rgba(0,0,0,0.22)';c.beginPath();c.ellipse(u.x,GY+2,18,4,0,0,7);c.fill();}
  const r=Math.round(deg/30)*30,img=tubeCanvas(((r%360)+360)%360,u.hf>0&&ft===0);
  c.drawImage(img,Math.round(x-35*TS),Math.round(y-35*TS),70*TS,70*TS);
  // 대기 중 시험관 속 거품
  if(ft===0&&!(u.at>0)){for(let b=0;b<3;b++){const ry=(tm*20+b*17)%25;c.fillStyle=b%2?'#d8f4ff':'#f4ffc2';c.fillRect(Math.round(x-6*TS+b*5*TS),Math.round(y+(26-ry)*TS*0.9),2,2);}}
  c.restore();
};
// 황산 장판: 퍼지는 웅덩이 + 색 띠 출렁임 + 거품 + 연기. z={x,w,t,max,age}
window.drawAcidPuddle=function(c,z){
  const tm=S?S.t:0,grow=Math.min(1,z.age/0.3),fade=Math.min(1,z.t/1),w=z.w*2*grow;
  c.save();c.globalAlpha=0.35+0.65*fade;
  const cols=['#c4f5dc','#a8efca','#8ee6b4','#8ee6b4','#7edaac','#76d4a8','#6ecea4','#5fbf95'];
  // 바닥 위로 번지는 초록 빛
  const gl=c.createRadialGradient(z.x,GY,4,z.x,GY,w*0.7);gl.addColorStop(0,'rgba(142,230,180,0.45)');gl.addColorStop(1,'rgba(142,230,180,0)');c.fillStyle=gl;c.fillRect(z.x-w,GY-40,w*2,56);
  for(let dy=-4;dy<4;dy++){const ww=Math.round(w*Math.sqrt(1-Math.pow((dy+0.5)/4,2)));
    for(let xx=0;xx<ww;xx+=6){c.fillStyle=cols[Math.min(7,Math.max(0,dy+4+((xx/6+Math.floor(tm*6.7))%2?1:0)))];c.fillRect(Math.round(z.x-ww/2+xx),GY+5+dy*2.5,Math.min(6,ww-xx),3);}}
  c.strokeStyle='rgba(95,191,149,0.9)';c.lineWidth=2;c.beginPath();c.ellipse(z.x,GY+4,w/2,10,0,0,7);c.stroke();
  // 거품
  for(let i=0;i<6;i++){const bx=z.x-w/2+8+((i*37+Math.floor(tm*3)*13)%Math.max(1,w-16)),ph=(tm*2+i*0.37)%1;
    c.fillStyle='#e7ffff';if(ph<0.5)c.fillRect(bx,GY+1,2,2);else{c.fillRect(bx-3,GY-1,2,2);c.fillRect(bx+3,GY-1,2,2);c.fillRect(bx,GY-3,2,2);}}
  // 연기
  for(let i=0;i<5;i++){const ph=(tm*0.9+i*0.21)%1,fx=z.x-w/2+((i*53)%Math.max(1,w)),fy=GY-ph*40;c.globalAlpha=(1-ph)*0.6*fade;c.fillStyle='#a9d9a0';c.fillRect(Math.round(fx+Math.sin(tm*2+i)*4),Math.round(fy),5,5);}
  // 깨지는 순간: 십자 섬광 + 파편
  if(z.age<0.15){const L=(1-z.age/0.15)*30;c.globalAlpha=1;c.fillStyle='#ffffff';c.fillRect(z.x-L,GY-20,2*L,3);c.fillRect(z.x-1,GY-20-L,3,2*L);}
  if(z.age<0.8){c.globalAlpha=1-z.age/0.8;for(let i=0;i<12;i++){const a=i/12*Math.PI,v=60+(i%3)*30;c.fillStyle=i%2?'#7ec8f0':'#ffffff';
    c.fillRect(Math.round(z.x+Math.cos(a+Math.PI)*v*z.age*1.6),Math.round(GY-20-Math.sin(a)*v*z.age*1.4+200*z.age*z.age),3,3);}}
  c.restore();
};
})();
