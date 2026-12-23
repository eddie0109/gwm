// 건우 대전쟁 · 02f-yujun.js
// 울트라 슈퍼 레어 「이유준」: assets/yujun_sprite.png (40×40 칸, 기준점 24,38, 원본은 왼쪽을 바라봄)
// 행 0 대기(8, 8fps) / 행 1 이동(8, 10fps) / 행 2 공격(12, 12fps, 7번 칸 타격) / 행 3 히트백(10, 12fps)
// 그림 파일이 아직 없으면 false를 돌려주고 기본 픽셀 그림으로 그려요.
(function(){
'use strict';
const FW=40,FH=40,AX=24,AY=38,SC=2;
const ANIM={idle:{row:0,n:8,fps:8,loop:true},walk:{row:1,n:8,fps:10,loop:true},attack:{row:2,n:12,fps:12},hitback:{row:3,n:10,fps:12}};
for(const k in ANIM)ANIM[k].total=ANIM[k].n/ANIM[k].fps;
window.YUJUN_TIMING={attack:ANIM.attack.total,hit:7/12};
const img=new Image();img.src='assets/yujun_sprite.png';
const ready=()=>img.complete&&img.naturalWidth>0;
const frameAt=(a,t)=>a.loop?Math.floor(t*a.fps)%a.n:Math.min(a.n-1,Math.floor(t*a.fps));
function frame(c,a,f,x,y,s,faceRight){
 c.save();c.imageSmoothingEnabled=false;c.translate(x,y);if(faceRight)c.scale(-1,1);
 c.drawImage(img,f*FW,a.row*FH,FW,FH,-AX*s,-AY*s,FW*s,FH*s);c.restore();
}
window.drawYujunIcon=function(c,x,y,w,h,flip){
 if(!ready())return false;
 c.save();c.imageSmoothingEnabled=false;
 if(flip){c.translate(x+w,y);c.scale(-1,1);c.drawImage(img,8,2,26,38,0,0,w,h);}else c.drawImage(img,8,2,26,38,x,y,w,h);
 c.restore();return true;
};
window.drawYujunUnit=function(c,u,ft){
 if(!ready())return false;
 const tm=S?S.t:0,faceRight=u.team===1;
 const st=u._yj||(u._yj={last:tm,t:Math.random()*2,hb:9,wasKt:false});
 let dt=Math.max(0,Math.min(0.1,tm-st.last));st.last=tm;if(u.fr>0&&ft===0)dt=0;st.t+=dt;
 if(u.kt>0&&!st.wasKt)st.hb=0;st.wasKt=u.kt>0;st.hb+=dt;
 let state='idle',t=st.t;
 if(ft===0&&u.at>0){state='attack';t=Math.max(0,(u.ad||ANIM.attack.total)-u.at)*(ANIM.attack.total/(u.ad||ANIM.attack.total));}
 else if(st.hb<ANIM.hitback.total){state='hitback';t=st.hb;}
 else if(u.mv)state='walk';
 const a=ANIM[state],f=frameAt(a,t);
 c.save();
 if(ft>0){const q=ft/0.6;c.globalAlpha=Math.max(0,1-q);c.translate(0,-q*20);}
 else{c.fillStyle='rgba(40,20,0,0.3)';c.beginPath();c.ellipse(u.x,GY+2,22,5,0,0,7);c.fill();}
 frame(c,a,f,u.x,GY,SC,faceRight);
 if(u.hf>0&&ft===0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=0.5;frame(c,a,f,u.x,GY,SC,faceRight);c.restore();}
 c.restore();
 if(ft===0&&u.fr>0){c.save();c.globalAlpha=0.3;c.fillStyle='#9bdfff';c.fillRect(u.x-30,GY-70,60,70);c.restore();}
 return true;
};
})();
