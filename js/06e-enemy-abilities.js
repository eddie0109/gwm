// 건우 대전쟁 · 06e-enemy-abilities.js
// ════════ 적 특수 능력 · 좀비 스테이지 ════════
// 적 능력은 유닛마다 u.ab에 담아요 (아군 능력 필드와 섞이지 않도록 T가 아닌 별도 객체).
//  rage/rageAt  공격력 업: 체력이 rageAt 이하가 되면 공격력 ×(1+rage)
//  barrier      베리어: 최대 체력×barrier 미만의 한 방은 무효. 그 이상의 한 방(또는 쓰레기포)에 깨짐
//  shield       쉴드: 최대 체력×shield 만큼 피해를 먼저 흡수
//  weaken       공격력 다운: 확률로 맞은 아군의 공격력 50% 감소 (weakT초)
//  slow/freeze  느리게/정지: 확률로 맞은 아군을 slowT/freezeT초 동안
//  kb           날려버리기: 확률로 맞은 아군을 밀어냄
//  crit         크리티컬: 확률로 피해 ×2
//  poison       독: 확률로 맞은 아군 최대 체력의 15% 추가 피해
//  survive      생존: 쓰러질 피해를 한 번 버팀 (체력 1)
//  heal         회복: 5초마다 주변 적의 체력을 최대 체력×heal 만큼 회복
//  revive       부활(좀비): 쓰러진 뒤 2.5초 후 체력 50%로 되살아남 (좀비에게 강한 아군의 공격으로 쓰러뜨리면 부활 불가)
//  burrow       땅굴(좀비): 아군을 만나면 땅속으로 파고들어 burrowDist만큼 전진 (그동안 공격받지 않음)
const ENAB={
 // 세계편 적
 H:{kb:0.15},G:{rage:0.5,rageAt:0.5},B:{shield:0.3},Z:{weaken:0.15,weakT:3},L:{barrier:0.04},K:{crit:0.15},
 M:{survive:1},N:{kb:0.2},X:{rage:1,rageAt:0.4},U:{slow:0.2,slowT:2},Y:{shield:0.25,crit:0.1},F:{rage:0.5,rageAt:0.3,survive:1},
 // 건우편 적 (모두 능력을 가져요)
 '가':{weaken:0.2,weakT:3},
 '나':{kb:0.25,crit:0.1},
 '다':{slow:0.3,slowT:2},
 '라':{barrier:0.05,kb:0.2},
 '마':{rage:1,rageAt:0.5,poison:0.15},
 '바':{freeze:0.15,freezeT:1.5},
 '사':{crit:0.2,poison:0.12},
 '아':{shield:0.3,heal:0.08,weaken:0.15,weakT:3},
 '자':{barrier:0.02,survive:1,rage:1,rageAt:0.3,kb:0.2},
 '차':{shield:0.25,weaken:0.3,weakT:4,freeze:0.1,freezeT:2,rage:0.5,rageAt:0.3,survive:1}
};
const ZOMBIE_AB={revive:1,burrow:1,burrowDist:160};
function abilityList(a){
  if(!a)return [];const r=[],pc=x=>Math.round(x*100)+'%';
  if(a.rage)r.push(['🔥','공격력 업','체력 '+pc(a.rageAt||0.3)+' 이하가 되면 공격력 +'+pc(a.rage)]);
  if(a.barrier)r.push(['🔰','베리어','최대 체력 '+pc(a.barrier)+' 미만의 한 방은 무효 · 그 이상의 한 방이나 쓰레기포로 깨짐']);
  if(a.shield)r.push(['🛡','쉴드','최대 체력 '+pc(a.shield)+'만큼 피해를 먼저 흡수']);
  if(a.weaken)r.push(['⬇','공격력 다운',pc(a.weaken)+' 확률로 맞은 아군 공격력 −50% ('+(a.weakT||3)+'초)']);
  if(a.slow)r.push(['🐌','느리게',pc(a.slow)+' 확률로 맞은 아군 '+(a.slowT||2)+'초 느리게']);
  if(a.freeze)r.push(['❄','정지',pc(a.freeze)+' 확률로 맞은 아군 '+(a.freezeT||1.5)+'초 정지']);
  if(a.kb)r.push(['💨','날려버리기',pc(a.kb)+' 확률로 맞은 아군을 밀어냄']);
  if(a.crit)r.push(['💥','크리티컬',pc(a.crit)+' 확률로 피해 ×2']);
  if(a.poison)r.push(['☠','독',pc(a.poison)+' 확률로 아군 최대 체력 15% 추가 피해']);
  if(a.survive)r.push(['💪','생존','쓰러질 공격을 한 번 버팀 (체력 1)']);
  if(a.heal)r.push(['💚','회복','5초마다 주변 적 체력 '+pc(a.heal)+' 회복']);
  if(a.revive)r.push(['🧟','부활','쓰러진 뒤 2.5초 후 체력 50%로 되살아남 · 레드·천사 등 좀비에게 강한 아군으로 처치하면 부활 불가']);
  if(a.burrow)r.push(['⛏','땅굴','아군을 만나면 땅속으로 '+(a.burrowDist||160)+'만큼 전진 (그동안 공격받지 않음)']);
  return r;
}
function abilityText(a){return abilityList(a).map(x=>x[1]+' ('+x[2]+')').join(' · ');}
const AB_ICON=a=>(a.rage?'🔥':'')+(a.barrier?'🔰':'')+(a.shield?'🛡':'')+(a.weaken?'⬇':'')+(a.freeze?'❄':'')+(a.slow?'🐌':'')+(a.kb?'💨':'')+(a.crit?'💥':'')+(a.poison?'☠':'')+(a.survive?'💪':'')+(a.heal?'💚':'')+(a.revive?'🧟':'')+(a.burrow?'⛏':'');
const abPop=(x,s,c)=>{if(!S.pop.some(p=>p.s===s&&p.t<0.3&&Math.abs(p.x-x)<40))S.pop.push({x,t:0,s,c});};

// ── 좀비 스테이지: 세계편 각 장을 클리어하면 그 장의 스테이지가 전부 좀비 스테이지가 돼요.
//    좀비 스테이지를 이기면 그 스테이지만 원래대로 돌아와요 (zbc에 기록).
const zbKey=(ch,i)=>ch*100+i;
const isZombieStage=(ch,i)=>ch>=0&&ch<3&&!!cleared[ch*100+47]&&!zbc[zbKey(ch,i)];
const ZOMBIE_HP=1.3,ZOMBIE_ATK=1.2;

// spawnEn이 적을 만든 직후 호출: 능력 부여 (+ 좀비 스테이지면 좀비화)
function applyEnemyAbilities(u){
  if(u.code==='차'&&window.PRESIDENT_ATTACK){ // 건우건우 대통령: 장마다 다른 공격 모션 · 엄청 빠른 공격 · 아군 능력 무효
    const pa=PRESIDENT_ATTACK(CH),cd=0.45;
    u.T.atk=u.T.atk*(cd/u.T.cd)*1.2/pa.hits.length;u.T.cd=cd;u.T.hitTimes=pa.hits;u.T.adFix=pa.dur;u.T.prAnim=pa.anim;u.T.noStatus=true;}
  let a=ENAB[u.code]?Object.assign({},ENAB[u.code]):null;
  if(S.zombie){
    a=Object.assign(a||{},ZOMBIE_AB);
    u.T.name='좀비 '+u.T.name;
    u.T.ty=['좀비',...u.T.ty.filter(t=>t!=='무속성'&&t!=='좀비')];
    u.max*=ZOMBIE_HP;u.hp=u.max;u.nk=u.hp-u.hp/u.kbn;u.T.atk*=ZOMBIE_ATK;
  }
  if(!a)return;
  u.ab=a;u.abIcon=AB_ICON(a);
  if(a.rage){u.T.rage=a.rage;u.T.rageAt=a.rageAt||0.3;}
  if(a.barrier)u.bar=u.max*a.barrier;
  if(a.shield){u.sh=u.max*a.shield;u.shMax=u.sh;}
  if(a.survive)u.svl=1;
  if(a.revive)u.rvl=1;
  if(a.burrow)u.bur=1;
}
// 유닛 행동 전에 호출: true면 이번 프레임 행동을 소모 (부활 대기 · 땅굴 이동)
function enemyAbilityPre(u,dt,dir){
  if(u.down>0){u.down-=dt;
    if(u.down<=0){u.down=0;u.hp=u.max*0.5;u.nk=u.hp-u.max/u.kbn;u.untarget=false;u.t=Math.max(u.t,0.6);abPop(u.x,'부활!','#9fcb5a');
      if(S.spk.length<70)for(let j=0;j<8;j++)S.spk.push({x:u.x+(Math.random()-.5)*30,y:GY-10-Math.random()*40,t:0,col:'#9fcb5a'});}
    return true;}
  if(u.dig>0){const st=Math.max(70,u.T.speed*3)*dt,lim=u.team===1?W-100:100;
    u.x+=dir*st;u.dig-=st;if(u.team===1&&u.x>lim)u.x=lim;
    if(S.dust.length<60&&Math.random()<0.5)S.dust.push({x:u.x,t:0});
    if(u.dig<=0||u.x===lim){u.dig=0;u.untarget=false;u.t=Math.max(u.t,0.4);abPop(u.x,'쑥!','#c9a27a');S.shake=Math.max(S.shake,0.1);}
    return true;}
  if(u.ab&&u.ab.heal){u.hl=(u.hl||0)+dt;
    if(u.hl>=5){u.hl=0;let n=0;
      for(const o of S.units)if(o.team===u.team&&o.hp>0&&!o.down&&Math.abs(o.x-u.x)<180&&o.hp<o.max){o.hp=Math.min(o.max,o.hp+o.max*u.ab.heal);n++;
        if(S.spk.length<70)S.spk.push({x:o.x,y:GY-30-Math.random()*30,t:0,col:'#7be07b'});}
      if(n)abPop(u.x,'회복!','#7be07b');}}
  return false;
}
// 공격 대상을 찾은 뒤 호출: 땅굴 시작
function enemyTryBurrow(u,target,best,R){
  if(!(u.bur>0)||!target||best>R+4)return false;
  u.bur--;u.dig=(u.ab&&u.ab.burrowDist)||160;u.untarget=true;u.kt=0;abPop(u.x,'땅굴!','#c9a27a');return true;
}
// 쓰러진 적 중 부활할 수 있는 적을 부활 대기 상태로
function enemyReviveCheck(){
  for(const u of S.units)if(u.hp<=0&&u.rvl>0&&!u.zk){
    u.rvl--;u.hp=0.001;u.down=2.5;u.untarget=true;u.kt=0;u.sl=0;u.fr=0;u.dh=0;u.hq=null;u.pend=null;u.at=0;abPop(u.x,'쓰러짐… 부활 대기','#9fcb5a');}
}
// hitT 안에서: 베리어 판정 (true면 피해 없음)
function enemyBarrierBlocks(o,dmg){
  if(!(o.bar>0))return false;
  if(dmg>=o.bar){o.bar=0;abPop(o.x,'베리어 파괴!','#ffd84a');S.shake=Math.max(S.shake,0.15);}
  else abPop(o.x,'베리어!','#ffe9a0');
  return true;
}
// hitT 안에서: 공격한 적의 능력이 맞은 아군에게 적용
function enemyOnHit(a,o){
  const ab=a.ab;if(!ab||o.hp<=0)return;
  if(ab.weaken&&Math.random()<ab.weaken){o.wk=Math.max(o.wk||0,ab.weakT||3);abPop(o.x,'공격력 다운!','#ff7a5a');}
  if(ab.slow&&Math.random()<ab.slow){o.sl=Math.max(o.sl||0,ab.slowT||2);abPop(o.x,'느리게!','#4aa3ff');}
  if(ab.freeze&&Math.random()<ab.freeze){o.fr=Math.max(o.fr||0,ab.freezeT||1.5);abPop(o.x,'정지!','#9bdfff');}
  if(ab.poison&&Math.random()<ab.poison){o.hp-=o.max*0.15;abPop(o.x,'독!','#b46cff');}
  if(ab.kb&&o.hp>0&&Math.random()<ab.kb){o.kt=0.35;o.t=Math.max(o.t,0.6);abPop(o.x,'날려버리기!','#ffffff');}
}
// 전투 화면: 능력 상태 표시 (dsp 끝에서 호출)
function drawAbilityFx(u,w,h){
  const top=GY-h;
  if(u.team===1&&u.T.rage&&rageMult(u)>1){g.save();g.globalAlpha=0.22+0.12*Math.sin(S.t*10);g.fillStyle='#ff3a1a';g.beginPath();g.ellipse(u.x,GY-h/2,w*0.75,h*0.7,0,0,7);g.fill();g.restore();
    txt('공격력 UP',u.x,top-30,10);}
  if(u.bar>0){g.save();g.strokeStyle='#ffd84a';g.lineWidth=3;g.globalAlpha=0.75+0.2*Math.sin(S.t*8);const r=Math.max(w,h)*0.62;g.beginPath();
    for(let k=0;k<6;k++){const an=Math.PI/6+k*Math.PI/3;g.lineTo(u.x+Math.cos(an)*r,GY-h/2+Math.sin(an)*r);}g.closePath();g.stroke();g.globalAlpha=0.12;g.fillStyle='#fff6a0';g.fill();g.restore();}
  if(u.sh>0){g.save();g.globalAlpha=0.2;g.fillStyle='#69b7ff';g.beginPath();g.ellipse(u.x,GY-h/2,w*0.7,h*0.66,0,0,7);g.fill();g.globalAlpha=0.7;g.strokeStyle='#bfe2ff';g.lineWidth=2;g.stroke();
    g.globalAlpha=1;const bw=Math.max(30,w*0.8);g.fillStyle='#0008';g.fillRect(u.x-bw/2,top-4,bw,4);g.fillStyle='#69b7ff';g.fillRect(u.x-bw/2,top-4,bw*u.sh/u.shMax,4);g.restore();}
  if(u.team===0&&u.wk>0)txt('공격력 다운',u.x,top-18,10);
}
function drawBurrow(u){
  g.save();const x=u.x;g.fillStyle='#6b4a2f';g.beginPath();g.ellipse(x,GY,26,10,0,Math.PI,2*Math.PI);g.fill();
  g.fillStyle='#8a6a48';for(let k=0;k<4;k++){const a=S.t*9+k*1.6;g.fillRect(x-14+k*9,GY-10-Math.abs(Math.sin(a))*10,5,5);}g.restore();
  txt('⛏ 땅굴 이동 중',x,GY-22,10);
}
function drawDowned(u){
  g.save();const x=u.x;g.globalAlpha=0.85;g.fillStyle='#7d8a74';g.fillRect(x-10,GY-26,20,26);g.beginPath();g.arc(x,GY-26,10,Math.PI,0);g.fill();
  g.fillStyle='#4a5444';g.fillRect(x-1.5,GY-30,3,14);g.fillRect(x-6,GY-25,12,3);g.restore();
  txt('🧟 부활 '+Math.max(0,u.down).toFixed(1)+'초',x,GY-46,10);
}

// ── 건우건우열매: 모든 스테이지에서 승리하면 5% 확률로 1개 (3진 재료)
function rollGwFruit(){
  if(Math.random()>=0.05)return;
  gf++;S.drop3=GW_FRUIT+' 획득! (보유 '+gf+'개 · 3진 재료)';save();
  if(S.ring)S.ring.push({x:W/2,t:0,ally:true});
}

// ── 건우건우 대통령의 파동: 공격할 때 30% 확률로 앞쪽(아군 진영 깊숙이) 250까지 퍼지는 충격파.
//    한 번 공격 전체 피해의 3배를 닿은 아군 모두에게 (한 유닛당 한 번). 아군 성도 닿으면 피해.
const WAVE_RANGE=250,WAVE_SPEED=650,WAVE_MULT=3;
function presidentWave(u){
  if(!S.waves)S.waves=[];const dir=u.team===0?-1:1,hits=(u.T.hitTimes||[0]).length;
  S.waves.push({u,x0:u.x,dir,front:0,dmg:u.T.atk*hits*WAVE_MULT*rageMult(u),hit:new Set(),base:false,t:0,delay:(u.T.hitTimes||[0])[0]||0});
  abPop(u.x,'파동!','#ffb02a');S.shake=Math.max(S.shake,0.35);
}
function updateWaves(dt){
  if(!S.waves||!S.waves.length)return;
  for(const w of S.waves){w.t+=dt;if(w.t<w.delay)continue;w.front=Math.min(WAVE_RANGE,w.front+WAVE_SPEED*dt);
    const lo=Math.min(w.x0,w.x0+w.dir*w.front),hi=Math.max(w.x0,w.x0+w.dir*w.front);
    for(const o of S.units){if(o.team===w.u.team||o.hp<=0||w.hit.has(o)||o.x<lo-10||o.x>hi+10)continue;w.hit.add(o);hitT(w.u,o,w.dmg);
      if(o.hp>0&&o.kt<=0){o.kt=0.35;o.t=Math.max(o.t,0.6);}}
    const baseX=w.u.team===1?W-75:75;if(!w.base&&baseX>=lo-20&&baseX<=hi+20){w.base=true;(w.u.team===1?S.my:S.en).hp-=w.dmg;}
    if(S.spk.length<90&&Math.random()<0.8)S.spk.push({x:w.x0+w.dir*w.front,y:GY-6-Math.random()*30,t:0,col:'#ffb02a'});}
  S.waves=S.waves.filter(w=>w.t<w.delay+WAVE_RANGE/WAVE_SPEED+0.35);
}
function drawWaves(){
  if(!S.waves)return;
  for(const w of S.waves){if(w.t<w.delay)continue;const q=Math.min(1,(w.t-w.delay)/(WAVE_RANGE/WAVE_SPEED+0.35)),x=w.x0+w.dir*w.front;
    g.save();g.globalAlpha=Math.max(0,0.9-q*0.8);
    const gr=g.createLinearGradient(w.x0,0,x,0);gr.addColorStop(0,'rgba(255,120,30,0)');gr.addColorStop(1,'rgba(255,200,60,0.75)');
    g.fillStyle=gr;g.fillRect(Math.min(w.x0,x),GY-34,Math.abs(x-w.x0),34);
    g.strokeStyle='#fff3a0';g.lineWidth=4;g.beginPath();g.ellipse(x,GY-14,10+8*Math.sin(w.t*30),26,0,0,7);g.stroke();
    g.strokeStyle='#ff7a1a';g.lineWidth=3;for(let k=1;k<=3;k++){const xx=x-w.dir*k*22;g.globalAlpha=Math.max(0,0.7-q*0.6-k*0.15);g.beginPath();g.ellipse(xx,GY-12,6,20-k*3,0,0,7);g.stroke();}
    g.restore();}
}
