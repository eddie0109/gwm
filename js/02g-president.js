// 건우 대전쟁 · 02g-president.js
// 건우편 최종 보스 「건우건우 대통령」(적 코드 '차'): assets/gw_president_sprite.png (40×40 칸, 기준점 24,38, 원본은 왼쪽을 바라봄)
// 행 0 대기(8) / 1 이동(8) / 2 공격1 연타(6, 20fps, 1~4칸 타격) / 3 히트백(8) / 4 공격2 발차기(7, 20fps, 1·3·5칸) / 5 공격3 서류가방(8, 20fps, 4칸)
// 공격 모션은 장마다 달라요: 건우편 1장 공격1 · 2장 공격2 · 3장 공격3
(function(){
'use strict';
const FW=40,FH=40,AX=24,AY=38,SC=3;
const ANIM={idle:{row:0,n:8,fps:8,loop:true},walk:{row:1,n:8,fps:10,loop:true},hitback:{row:3,n:8,fps:12},
 attack:{row:2,n:6,fps:20,hits:[1,2,3,4]},attack2:{row:4,n:7,fps:20,hits:[1,3,5]},attack3:{row:5,n:8,fps:20,hits:[4]}};
for(const k in ANIM)ANIM[k].total=ANIM[k].n/ANIM[k].fps;
// 장별 공격: 애니메이션 길이 · 타격 시점(초)
window.PRESIDENT_ATTACK=ch=>{const a=ANIM[ch>=11?'attack3':ch>=10?'attack2':'attack'];return {anim:ch>=11?'attack3':ch>=10?'attack2':'attack',dur:a.total,hits:a.hits.map(f=>f/a.fps)};};
const img=new Image();img.src='assets/gw_president_sprite.png';
const ready=()=>img.complete&&img.naturalWidth>0;
window.PRESIDENT_IMG=img;window.presidentReady=ready;
const frameAt=(a,t)=>a.loop?Math.floor(t*a.fps)%a.n:Math.min(a.n-1,Math.floor(t*a.fps));
function frame(c,a,f,x,y,s,faceRight){
 c.save();c.imageSmoothingEnabled=false;c.translate(x,y);if(faceRight)c.scale(-1,1);
 c.drawImage(img,f*FW,a.row*FH,FW,FH,-AX*s,-AY*s,FW*s,FH*s);c.restore();
}
window.drawPresidentIcon=function(c,x,y,w,h){if(!ready())return false;c.save();c.imageSmoothingEnabled=false;c.translate(x+w,y);c.scale(-1,1);c.drawImage(img,6,2,30,37,0,0,w,h);c.restore();return true;};
window.drawPresidentUnit=function(c,u,ft){
 if(!ready())return false;
 const tm=S?S.t:0,faceRight=u.team===1;
 const st=u._pr||(u._pr={last:tm,t:Math.random()*2,hb:9,wasKt:false});
 let dt=Math.max(0,Math.min(0.1,tm-st.last));st.last=tm;if(u.fr>0&&ft===0)dt=0;st.t+=dt;
 if(u.kt>0&&!st.wasKt)st.hb=0;st.wasKt=u.kt>0;st.hb+=dt;
 let state='idle',t=st.t;
 const atkName=u.T.prAnim||'attack';
 if(ft===0&&u.at>0){state=atkName;const A=ANIM[atkName];t=Math.max(0,(u.ad||A.total)-u.at)*(A.total/(u.ad||A.total));}
 else if(st.hb<ANIM.hitback.total){state='hitback';t=st.hb;}
 else if(u.mv)state='walk';
 const a=ANIM[state],f=frameAt(a,t);
 c.save();
 if(ft>0){const q=ft/0.6;c.globalAlpha=Math.max(0,1-q);c.translate(0,-q*20);}
 else{c.fillStyle='rgba(40,20,0,0.35)';c.beginPath();c.ellipse(u.x,GY+2,34,7,0,0,7);c.fill();
   if(u.boss){c.save();c.globalAlpha=0.18+0.08*Math.sin(tm*5);c.fillStyle='#ff3a2a';c.beginPath();c.ellipse(u.x,GY-55,60,70,0,0,7);c.fill();c.restore();}}
 frame(c,a,f,u.x,GY,SC,faceRight);
 if(u.hf>0&&ft===0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=0.5;frame(c,a,f,u.x,GY,SC,faceRight);c.restore();}
 c.restore();
 if(ft===0){if(typeof drawAbilityFx==='function')drawAbilityFx(u,70,110);
   txt(u.T.name+' '+u.T.ty.join('/')+(u.boss?' (BOSS)':'')+(u.abIcon?' '+u.abIcon:''),u.x,GY-122,u.boss?13:10);}
 return true;
};
})();
