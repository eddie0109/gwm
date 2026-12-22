// 건우 대전쟁 · 02e-hamchan.js
// 울트라 슈퍼 레어 「햄찬」(골든 햄스터): tools/make_hamchan.py 로 만든 스프라이트 시트(assets/hamchan_sprite.png, 80×56 칸)를 그립니다.
// 행 0 공격대기(4) / 행 1 이동(6) / 행 2 깨물어부수기(8, 4번 칸 콱!) / 행 3 히트백(5). 원본은 오른쪽을 바라봄.
// 체력 30% 이하가 되면 「공격력 업」(+200%) — 붉은 불꽃 오라와 ATK UP 표시가 켜져요.
(function(){
'use strict';
const FW=80,FH=56,AX=22,AY=52,SC=2.1;
const ANIM={
 idle:{row:0,d:[160,160,160,160],loop:true},
 walk:{row:1,d:[90,90,90,90,90,90],loop:true},
 attack:{row:2,d:[110,120,60,60,130,100,100,130]},
 hitback:{row:3,d:[70,90,90,110,140]}
};
for(const k in ANIM){const a=ANIM[k];a.total=a.d.reduce((x,y)=>x+y,0)/1000;}
const JAW=61-AX;                 // 에너지 턱 위치 (기준점에서 앞으로 원본 px)
const SHIFT=JAW*SC-22;           // 턱이 적 위치에 닿도록 그림을 뒤로 미는 거리
window.HAMCHAN_TIMING={attack:ANIM.attack.total,hit:(110+120+60+60)/1000};
const img=new Image();img.src='assets/hamchan_sprite.png';
const ready=()=>img.complete&&img.naturalWidth>0;
function frameAt(a,t){let ms=t*1000;if(a.loop)ms%=a.total*1000;for(let i=0;i<a.d.length;i++){if(ms<a.d[i])return i;ms-=a.d[i];}return a.d.length-1;}
function frame(c,a,f,x,y,s,faceLeft){
 c.save();c.imageSmoothingEnabled=false;c.translate(x,y);if(faceLeft)c.scale(-1,1);
 c.drawImage(img,f*FW,a.row*FH,FW,FH,-AX*s,-AY*s,FW*s,FH*s);c.restore();
}
// 아이콘: 공격대기 첫 칸의 햄스터 부분 (원본 4..52 × 14..54)
window.drawHamchanIcon=function(c,x,y,w,h,flip){
 if(!ready()){c.fillStyle='#e9a03a';c.beginPath();c.ellipse(x+w/2,y+h*0.6,w/2.4,h/3,0,0,7);c.fill();return;}
 c.save();c.imageSmoothingEnabled=false;
 if(flip){c.translate(x+w,y);c.scale(-1,1);c.drawImage(img,4,14,48,40,0,0,w,h);}else c.drawImage(img,4,14,48,40,x,y,w,h);
 c.restore();
};
window.HAMCHAN_IMG=img;
const rage=u=>!!(u.T.rage&&u.hp>0&&u.hp<=u.max*(u.T.rageAt||0.3));
// 공격력 업 오라: 뒤쪽 붉은 빛 + 솟아오르는 불꽃
function rageBack(c,st,cx,cy,tm){
 const p=0.7+0.3*Math.sin(tm*9);
 c.save();c.globalCompositeOperation='lighter';
 const K=SC/1.6,g=c.createRadialGradient(cx,cy,4,cx,cy,62*K);g.addColorStop(0,'rgba(255,90,40,'+(0.55*p)+')');g.addColorStop(0.6,'rgba(255,40,20,'+(0.22*p)+')');g.addColorStop(1,'rgba(255,0,0,0)');
 c.fillStyle=g;c.beginPath();c.ellipse(cx,cy,64*K,46*K,0,0,7);c.fill();
 for(const q of st.fl){const a=q.life/q.max;c.globalAlpha=a;c.fillStyle=a>0.6?'#fff3a0':a>0.3?'#ff9a2a':'#ff3b1a';c.fillRect(q.x-q.r/2,q.y-q.r,q.r,q.r*1.6);}
 c.restore();
}
function rageFront(c,cx,top,tm){
 c.save();
 const bob=Math.sin(tm*6)*2,s=1+0.08*Math.sin(tm*10);
 c.translate(cx,top-8+bob);c.scale(s,s);
 c.font='bold 13px sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#5a0a00';c.strokeText('ATK UP ▲',0,0);
 const gr=c.createLinearGradient(0,-10,0,2);gr.addColorStop(0,'#fff59a');gr.addColorStop(1,'#ff5a1f');c.fillStyle=gr;c.fillText('ATK UP ▲',0,0);
 c.restore();
}
window.drawHamchanUnit=function(c,u,ft){
 const tm=S?S.t:0,faceLeft=u.team===0; // 아군은 왼쪽(적 성 방향)으로 진격
 const st=u._hm||(u._hm={last:tm,t:Math.random()*2,hb:9,wasKt:false,fl:[],on:false});
 let dt=Math.max(0,Math.min(0.1,tm-st.last));st.last=tm;if(u.fr>0&&ft===0)dt=0;st.t+=dt;
 if(u.kt>0&&!st.wasKt)st.hb=0;st.wasKt=u.kt>0;st.hb+=dt;
 let state='idle',t=st.t;
 if(ft===0&&u.at>0){state='attack';t=Math.max(0,(u.ad||ANIM.attack.total)-u.at)*(ANIM.attack.total/(u.ad||ANIM.attack.total));}
 else if(st.hb<ANIM.hitback.total){state='hitback';t=st.hb;}
 else if(u.mv)state='walk';
 const a=ANIM[state],f=frameAt(a,t),fwd=faceLeft?-1:1;
 const ax=u.x-fwd*SHIFT,cx=ax+fwd*4*SC,cy=GY-22*SC;
 const on=ft===0&&rage(u);
 if(on&&!st.on&&S){S.pop.push({x:u.x,t:0,s:'공격력 UP!',c:'#ff7a3a'});S.ring.push({x:cx,t:0,ally:true});S.shake=Math.max(S.shake,0.15);}
 st.on=on;
 if(on){if(Math.random()<dt*40&&st.fl.length<40)st.fl.push({x:cx+(Math.random()-0.5)*50*SC/1.6,y:GY-4-Math.random()*10,vy:-60-Math.random()*60,r:2+Math.random()*3,life:0.6,max:0.6});}
 for(const q of st.fl){q.life-=dt;q.y+=q.vy*dt;q.x+=Math.sin(tm*8+q.y*0.1)*0.4;}st.fl=st.fl.filter(q=>q.life>0);
 c.save();
 if(ft>0){const q=ft/0.6;c.globalAlpha=Math.max(0,1-q);c.translate(-fwd*q*40,-q*20);}
 else{c.fillStyle='rgba(40,20,0,0.3)';c.beginPath();c.ellipse(cx,GY+2,26*SC/1.6,5,0,0,7);c.fill();}
 if(on)rageBack(c,st,cx,cy,tm);
 if(ready()){frame(c,a,f,ax,GY,SC,faceLeft);
   if(on){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=0.22+0.12*Math.sin(tm*12);frame(c,a,f,ax,GY,SC,faceLeft);c.restore();}
   if(u.hf>0&&ft===0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=0.5;frame(c,a,f,ax,GY,SC,faceLeft);c.restore();}}
 else window.drawHamchanIcon(c,cx-40,GY-64,80,64,!faceLeft);
 c.restore();
 if(on)rageFront(c,cx,GY-48*SC,tm);
 if(ft===0&&u.fr>0){c.save();c.globalAlpha=0.3;c.fillStyle='#9bdfff';c.fillRect(cx-50,cy-40,100,80);c.restore();}
};
})();
