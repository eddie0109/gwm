// 건우 대전쟁 · 14-battle-logic.js
const AD={ornament:.8,spin:.45,zap:.45,spike:.5,pierce:.42,water:.7,snip:.5,train:.9,tent:.5,beam:.35,fire:.4,burst:.45,smash:.6,claw:.3,slash:.35};
const CHXP=[1,1.5,2.5,2.2,3.3,4.5,3.5,5,7,4,5.5,7.5];
function update(dt){
  if(S.over)return;
  const d=S.vtsMode?['VTS 전투',0,null,[]]:STS[CH][stageIdx];
  S.t+=dt;S.money=Math.min(S.maxM,S.money+dt*S.rate);S.cn=Math.min(1,S.cn+dt/S.cnr);S.lid=Math.max(0,S.lid-dt);S.cool=S.cool.map(c=>Math.max(0,c-dt));
  S.shake=Math.max(0,S.shake-dt);S.bw=Math.max(0,S.bw-dt);
  if(!S.vtsMode&&!S.boss&&d[2]&&S.en.hp<S.en.max){S.boss=true;spawnEn(d[2],true);}
  S.eSpawn-=dt;
  if(S.vtsMode&&!S.xpStage&&!S.tkStage&&!S.xmasStage&&S.eSpawn<=0&&S.units.filter(u=>u.team===1).length<9){
    const boss=VTS_BOSSES[S.vtsStage],pool=boss.support;
    spawnEn(pool[S.spawnN%pool.length],false);S.spawnN++;
    S.eSpawn=boss.interval;
  }
  if(S.vtsMode)legendTick(dt);
  if(!S.vtsMode&&S.eSpawn<=0&&S.units.filter(u=>u.team===1).length<12){
    const list=d[3];
    if(CH>=3){futureSpawn(d);}
    else{spawnEn(list[Math.floor(S.rng()*list.length)],false);S.spawnN++;S.eSpawn=4.8+S.rng()*1.7;}
  }
  for(const p of S.pj)p.t+=dt;
  for(const p of S.pj)if(p.t>=p.dur){p.done=1;const dm=150*S.mult*(1+basicProgress('cannon'))*(1+0.4*futureTreasureProgress('f_cannon'))*(1+0.5*gwTreasureProgress('g_cannon'));
    for(const o of S.units)if(o.team===1&&o.hp>0&&Math.abs(o.x-p.tx)<=70){hit(o,dm*treasureOutgoingMult(o.T.ty,S.tsd));if(o.hp>0&&o.kt<=0){o.kt=0.35;o.t=Math.max(o.t,0.6);}}
    S.bm.push({x:p.tx,t:0});}
  S.pj=S.pj.filter(p=>!p.done);S.bm.forEach(b=>b.t+=dt);S.bm=S.bm.filter(b=>b.t<0.5);
  const enHp0=S.en.hp; // 보스가 살아 있으면 적 성은 피해를 받지 않아요
  for(const u of S.units){
    const dir=u.team===0?-1:1,sf=u.sl>0?0.22:1;if(u.sl>0)u.sl=Math.max(0,u.sl-dt);if(u.fr>0){u.fr=Math.max(0,u.fr-dt);u.at=0;u.mv=0;continue;}u.t-=dt*sf;u.at=Math.max(0,u.at-dt);if(u.hf>0)u.hf-=dt;if(u.wk>0)u.wk-=dt;u.mv=0;if(u.hp<=0)continue;
    if(enemyAbilityPre(u,dt,dir))continue; // 부활 대기 · 땅굴 이동 · 회복
    if(u.pend!=null){u.pend-=dt;if(u.pend<=0){u.pend=null;for(const o of S.units)if(o.team!==u.team&&o.hp>0&&Math.abs(o.x-u.tx)<=55){hitT(u,o,u.T.atk);}if(u.bt){(u.team===0?S.en:S.my).hp-=u.T.atk*(u.team===1?treasureIncomingMult(u.T.ty,S.tsd):1);u.bt=0;}}}
    if(u.untarget&&u.kt>0)u.kt=0; // 날아가는 시험관은 밀려나지 않음
    if(u.kt>0){u.dh=0;u.hq=null;u.kt-=dt;u.x=Math.max(60,Math.min(W-60,u.x-dir*(u.kv||160)*dt));if(u.kt<=0){u.kv=0;if(u.T.kbRecover)u.t=0;}continue;} // kbRecover: 히트백 직후 바로 공격
    let target=null,best=1e9;
    for(const o of S.units){if(o.team===u.team||o.hp<=0||o.untarget)continue;const dd=(o.x-u.x)*dir;if(dd>-10&&dd<best){best=dd;target=o;}}
    const baseX=u.team===0?75:W-75,bd=(baseX-u.x)*dir,bs=u.team===0?S.en:S.my,R=u.T.range;
    if(!u.dh&&!(u.hq&&u.hq.length)&&enemyTryBurrow(u,target,best,R))continue; // 좀비 땅굴
    if(u.dh>0){u.dh-=dt;if(u.dh<=0){u.dh=0;strike(u,dir,target,best,bd,bs,R);}continue;}
    if(u.hq&&u.hq.length){u.ht+=dt;while(u.hq.length&&u.ht>=u.hq[0]){u.hq.shift();strike(u,dir,target,best,bd,bs,R);}continue;} // 필쌤 다단 히트
    let vt=null,b2=1e9;if(u.T.leap){for(const o of S.units){if(o.team===u.team||o.hp<=0)continue;const dd=(o.x-u.x)*dir;if(dd>=u.T.minR&&dd<=R&&dd<b2){b2=dd;vt=o;}}}
    if((target&&best<=R)||bd<=R){
      if(u.T.leap){if(u.t<=0&&(vt||(bd>=u.T.minR&&bd<=R))){u.t=u.T.cd;u.ad=1;u.at=1;u.pend=0.4;if(vt){u.tx=vt.x;u.bt=0;}else{u.tx=baseX;u.bt=1;}}}
      else if(u.t<=0){u.t=u.T.cd;u.ad=u.T.adFix||Math.min(AD[u.T.an]||0.35,u.T.cd*0.8);u.at=u.ad;
        if(u.T.zone||u.T.aim)u.ztx=target&&best<=R?target.x:baseX; // 원거리 범위·조준: 공격 시작 때 가장 가까운 적(없으면 성)
        if(u.T.acid)u.untarget=true; // 날아가는 동안은 공격받지 않음
        if(u.T.prAnim&&Math.random()<0.3)presidentWave(u); // 건우건우 대통령: 30% 확률로 파동
        if(u.T.hitTimes){u.hq=u.T.hitTimes.slice();u.ht=0;} // 다단 히트 (필쌤 등)
        else if(u.T.hitDelay)u.dh=u.T.hitDelay; // 모션 중간 판정 (기관차·은하)
        else strike(u,dir,target,best,bd,bs,R);}
    }else{ // 이동: 걷기 모션 + 먼지
      u.mv=1;u.x+=dir*u.T.speed*sf*dt;
    }
  }
  if(S.en.hp<enHp0&&S.units.some(o=>o.team===1&&o.boss&&o.hp>0)){S.en.hp=enHp0;if(!S.pop.some(p=>p.s==='🛡 보스를 먼저 쓰러뜨리세요!'&&p.t<0.6))S.pop.push({x:130,t:0,s:'🛡 보스를 먼저 쓰러뜨리세요!',c:'#ffd84a'});}
  updateZones(dt);updateWaves(dt);
  enemyReviveCheck(); // 좀비 부활
  for(const u of S.units)if(u.hp<=0){if(!u.vanish)S.fx.push({u,t:0});if(u.team===1){qs.kills++;if(u.boss)qs.boss=(qs.boss||0)+1;const rw=Math.round(u.T.rw*killMoneyMult()*(S.killMoney||1)*(u.mb||1));S.money=Math.min(S.maxM,S.money+rw);S.pop.push({x:u.x,t:0,s:'+'+rw+'원',c:'#7be07b'});}}
  S.units=S.units.filter(u=>u.hp>0);
  S.fx.forEach(f=>f.t+=dt);S.fx=S.fx.filter(f=>f.t<0.6);S.pop.forEach(p=>p.t+=dt);S.pop=S.pop.filter(p=>p.t<0.7);
  S.dust.forEach(p=>p.t+=dt);S.dust=S.dust.filter(p=>p.t<0.4);S.spk.forEach(p=>p.t+=dt);S.spk=S.spk.filter(p=>p.t<0.25);S.ring.forEach(r=>r.t+=dt);S.ring=S.ring.filter(r=>r.t<0.8);
  S.my.hp=Math.max(0,S.my.hp);S.en.hp=Math.max(0,S.en.hp);
  if(S.en.hp<=0){S.over='win';sfx('win');rollGwFruit();if(S.xpStage){legendXPWin();}else if(S.tkStage){legendTKWin();}else if(S.xmasStage){legendXmasWin();}else if(S.vtsMode){
    const boss=VTS_BOSSES[S.vtsStage],first=!vtsCleared[boss.id],gx=first?9000:1800;
    xp+=gx;qs.wins++;S.xpg=gx;vtsCleared[boss.id]=1;
    if(!own[boss.reward]){own[boss.reward]=1;S.drop2='캐릭터 획득: '+boss.name+'!';}
    S.drop=first?'VTS 최초 클리어!':'VTS 재도전 클리어!';save();
  }else{const first=!cleared[ck(stageIdx)];
    const gx=Math.round((300+stageIdx*60+stageIdx*stageIdx*3)*CHXP[CH]*(first?1:0.2));xp+=gx;qs.wins++;S.xpg=gx;
    const left=stageTreasure(CH,stageIdx).filter(t=>!hasTreasure(CH,t));
    let gwGem='';if(isGwCH(CH)&&first){const gem=stageIdx===47?200:stageIdx%12===11?30:10;em+=gem;gwGem='💎'+gem+' · ';}
    if(isMathCH(CH)){const gem=stageIdx===23?100:stageIdx===11?30:10;if(first)em+=gem;S.drop=first?'수학편 첫 클리어 보상 💎'+gem:'수학편 재도전 클리어!';}
    else if(!left.length){S.drop=gwGem+'이 스테이지의 보물은 이미 획득했어요!';}
    else if(Math.random()<0.5){ // 매번 승리할 때 독립적으로 50% 확률
      const t=left[Math.floor(Math.random()*left.length)];trc[treasureKey(CH,t)]=1;
      const st=(CH>=9?G_TSETS:CH>=3?F_TSETS:TSETS).find(s=>s.items.includes(t));
      S.drop=gwGem+'보물 획득: '+t+(setDone(CH,st)?' — '+st.name+' 완성!':'');
    }else S.drop=gwGem+'이번엔 보물이 나오지 않았어요 (획득 확률 50%)';
    if(S.zombie){zbc[zbKey(CH,stageIdx)]=1;em+=5;S.drop2='🧟 좀비 퇴치! 이 스테이지가 원래대로 돌아왔어요 · 💎5';}
    if(first){cleared[ck(stageIdx)]=1;
      if(CH===0){if(stageIdx===2)S.drop2='새 캐릭터: 건우통!';if(stageIdx===7)S.drop2='새 캐릭터: 한치!';if(stageIdx===13)S.drop2='새 캐릭터: 도라지과자맨!';if(stageIdx===17)S.drop2='새 캐릭터: 에너지원!';
        if(stageIdx===6){rt++;S.drop2='🌟 레어 티켓 +1!';}
        if(stageIdx===47&&!own.fist){own.fist=1;S.drop2='EX 캐릭터 획득: 격투가 강철!';}}
      if(CH===1&&stageIdx===47&&!own.cornbar){own.cornbar=1;S.drop2='EX 캐릭터 획득: 옥수수익어가는바!';}
      if(CH===2&&stageIdx===47&&!own.healthytooth){own.healthytooth=1;S.drop2='EX 캐릭터 획득: 건치!';}
       if(CH>=3&&CH<6&&stageIdx===47){S.drop2=['격투가 강철','옥수수익어가는바','건치'][CH-3]+' EX 3형 해금! (해당 유닛 XP Lv20 필요)';}
      if(isMathCH(CH)&&stageIdx===23)S.drop2='필쌤 격파! 수학편 '+(CH-5)+'장 클리어'+(CH<8?' · '+(CH-4)+'장 해금!':' · 수학편 완주!');
      if(isGwCH(CH)&&stageIdx===47)S.drop2='🏛️ 건우건우 정부 함락! 건우편 '+(CH-8)+'장 클리어'+(CH<11?' · '+(CH-7)+'장 해금!':' · 건우편 완주!');
      else if(stageIdx===47)S.drop2=(S.drop2?S.drop2+' / ':'')+(CH===0?'세계편 2장 · 미래편 해금!':CH===1?'세계편 3장 · Lv20 해금!':CH===2?'Lv30 해금!':CH===3?'미래편 2장 해금!':CH===4?'미래편 3장 해금!':'미래편 완주!');}
    grantClearedRewards();save();}}
  else if(S.my.hp<=0){S.over='lose';sfx('lose');}
}

// 공격력 업(햄찬): 체력이 rageAt 이하이면 공격력 +rage배 (예: rage 2 → +200% = ×3)
const rageMult=u=>u.T.rage&&u.hp>0&&u.hp<=u.max*(u.T.rageAt||0.3)?1+u.T.rage:1;
function strike(u,dir,target,best,bd,bs,R){
  const rm=rageMult(u);if(rm!==1){const T0=u.T;u.T=Object.assign({},T0,{atk:T0.atk*rm});try{return strike0(u,dir,target,best,bd,bs,R);}finally{u.T=T0;}}
  return strike0(u,dir,target,best,bd,bs,R);
}
function strike0(u,dir,target,best,bd,bs,R){
  if(u.T.acid){ // 1회용: 깨지며 사라지고 황산 장판 생성
    (S.zones||(S.zones=[])).push({x:u.ztx!=null?u.ztx:u.x,w:u.T.pudW||50,t:u.T.pudDur||10,max:u.T.pudDur||10,age:0,team:u.team,dps:u.T.pudDps||5000,acc:0});
    u.hp=0;u.vanish=true;S.shake=Math.max(S.shake,0.2);sfxHit();return;}
  if(u.T.zone&&u.ztx!=null){const z=u.T.zone,cx=u.ztx; // 착탄 지점 중심 범위 (은하)
    for(const o of S.units)if(o.team!==u.team&&o.hp>0&&Math.abs(o.x-cx)<=z)hitT(u,o,u.T.atk);
    const baseX=u.team===0?75:W-75;if(Math.abs(baseX-cx)<=z+40)bs.hp-=u.T.atk*(u.team===1?treasureIncomingMult(u.T.ty,S.tsd):1);return;}
  if(u.T.area){for(const o of S.units){if(o.team!==u.team&&o.hp>0){const dd=(o.x-u.x)*dir;if(dd>-10&&dd<=R)hitT(u,o,u.T.atk);}}if(bd<=R)bs.hp-=u.T.atk*(u.team===1?treasureIncomingMult(u.T.ty,S.tsd):1);}
  else if(target&&best<=R&&target.hp>0)hitT(u,target,u.T.atk);else if(bd<=R)bs.hp-=u.T.atk*(u.team===1?treasureIncomingMult(u.T.ty,S.tsd):1);
}
function hit(o,d){if(o.untarget)return;
  if(o.bar>0){o.bar=0;abPop(o.x,'베리어 파괴!','#ffd84a');return;} // 베리어는 쓰레기포 등 직접 피해로 깨져요
  if(o.sh>0){const ab=Math.min(o.sh,d);o.sh-=ab;d-=ab;if(o.sh<=0){o.sh=0;abPop(o.x,'쉴드 파괴!','#69b7ff');}if(d<=0){o.hf=0.05;return;}}
  sfxHit();o.hp-=d;if(o.hp<=0&&o.svl>0&&(o.team===1||o.svOK)){o.svl--;o.hp=1;abPop(o.x,o.team===0?'살아남기!':'생존!','#ffb84a');}o.hf=0.09;if(S.spk.length<70)for(let j=0;j<4;j++)S.spk.push({x:o.x+(Math.random()-.5)*18,y:GY-8-Math.random()*46,t:0,seed:Math.random(),col:j%2?'#81e6ff':'#ffe376'});
  if(o.hp>0&&o.hp<=o.nk){while(o.hp<=o.nk)o.nk-=o.max/o.kbn;o.kt=0.35;o.t=Math.max(o.t,0.6);}} // 히트백
function hitT(a,o,d){if(o.untarget)return;
  // 공격 무효(VTS 준치): 일정 확률로 피해와 상태이상을 모두 막음
  if(o.T.dodge&&!a.T.noStatus&&Math.random()<o.T.dodge){if(!S.pop.some(p=>p.t<0.25&&Math.abs(p.x-o.x)<30))S.pop.push({x:o.x,t:0,s:'무효!',c:'#d8b3ff'});return;}
  // 에일리언 특효(증기기관차 건우통): 속성 상성 대신 정확히 alienMult배
  if(a.wk>0)d*=0.5; // 빨간펜 채점 상태
  const alienHit=!!(a.T.alienMult&&o.T.ty.includes('에일리언'));
  const affinity=alienHit?a.T.alienMult:tmul(a.T.ty[0],o.T.ty);
  // 적 속성이 보물의 대상. 기존 속성 상성(×2/×0.5)과 별도로 모든 공격에 적용.
  const treasureMult=a.team===0
    ?treasureOutgoingMult(o.T.ty,S.tsd)
    :treasureIncomingMult(a.T.ty,S.tsd);
  // 미래편의 속성 열매는 해당 속성에 강한 능력이 실제로 발동했을 때만 보강합니다.
  const fruit= a.team===0?futureFruitProgress(o.T.ty):0;
  const fruitEffect=affinity>1?1+0.2*fruit:affinity<1?1-0.2*fruit:1;
  let dmg=d*affinity*treasureMult*fruitEffect;
  if(a.ab&&a.ab.crit&&Math.random()<a.ab.crit){dmg*=2;abPop(o.x,'크리티컬!','#ff4a3a');}
  // 아군 고유 능력 (특정 속성 상대로만)
  const noAb=!!(o.T.noStatus||a.T.noStatus); // 건우건우 대통령: 아군 능력이 통하지 않음
  const myAb=!noAb&&a.team===0&&aabHits(a.T.aab,o.T.ty)?a.T.aab:null,defAb=!noAb&&o.team===0&&aabHits(o.T.aab,a.T.ty)?o.T.aab:null;
  if(!noAb&&a.team===0&&a.T.insT&&o.T.ty.includes(a.T.insT))dmg*=1.5; // 본능: 속성 대항
  if(!noAb&&o.team===0&&o.T.insT&&a.T.ty&&a.T.ty.includes(o.T.insT))dmg*=0.5;
  if(defAb&&defAb.immune&&Math.random()<defAb.immune){abPop(o.x,'공격 무효!','#d8b3ff');return;}
  if(defAb&&defAb.tough)dmg*=defAb.tough;
  o.svOK=!!(defAb&&defAb.survive);
  if(myAb&&myAb.massive){dmg*=myAb.massive;abPop(o.x,'초데미지!','#ff5a2a');}
  if(a.team===0)o.mb=myAb&&myAb.money?myAb.money:1;
  if(enemyBarrierBlocks(o,dmg))return; // 베리어
  if(affinity>1&&o.T.ty.includes('좀비'))o.zk=1; // 좀비 킬: 강한 속성으로 맞으면 부활 불가
  hit(o,dmg);enemyOnHit(a,o);
  if(o.T.noStatus)return; // 피해만 받고 상태이상은 무시
  if(myAb&&o.hp>0){
    if(myAb.slow&&Math.random()<myAb.slow){o.sl=Math.max(o.sl||0,myAb.slowT);abPop(o.x,'느리게!','#4aa3ff');}
    if(myAb.freeze&&Math.random()<myAb.freeze){o.fr=Math.max(o.fr||0,myAb.freezeT);abPop(o.x,'멈추게!','#9bdfff');}
    if(myAb.weaken&&Math.random()<myAb.weaken){o.wk=Math.max(o.wk||0,myAb.weakT);abPop(o.x,'공격력 다운!','#ff7a5a');}
    if(myAb.kb&&Math.random()<myAb.kb){o.kt=0.35;o.t=Math.max(o.t,0.6);abPop(o.x,'날려버리기!','#ffffff');}}
  if(affinity!==1&&!S.pop.some(p=>p.t<0.3&&Math.abs(p.x-o.x)<30))
    S.pop.push({x:o.x,t:0,s:alienHit?'에일리언 특효 ×'+a.T.alienMult+'!':affinity>1?'효과 굉장!':'효과 별로…',c:affinity>1?'#ffe27a':'#9fb3c8'});
  if(a.T.redPen&&a.team===1){o.wk=a.T.redPen;if(!S.pop.some(p=>p.s==='채점 ✗'&&p.t<0.3))S.pop.push({x:o.x,t:0,s:'채점 ✗',c:'#ff5a4a'});} // 빨간펜: 공격력 50% 감소
  if(a.T.freezeChance&&Math.random()<a.T.freezeChance){o.fr=Math.max(o.fr||0,a.T.freezeTime||2);if(!S.pop.some(p=>p.s==='얼음!'&&p.t<0.2))S.pop.push({x:o.x,t:0,s:'얼음!',c:'#bfe4ff'});} // 트리 요정: 확률로 얼리기
  if(a.T.freezeAll){o.fr=Math.max(o.fr||0,a.T.freezeTime||3);if(!S.pop.some(p=>p.s==='정지!'&&p.t<0.2))S.pop.push({x:o.x,t:0,s:'정지!',c:'#9bdfff'});} // 확정 정지
  if(affinity>1&&a.T.slowS)o.sl=3*(1+0.4*(a.team===0?futureFruitProgress(o.T.ty):0)); // 황소개구리: 강한 속성의 적은 3초 슬로우
  if(a.T.slowOnHit)o.sl=Math.max(o.sl||0,a.T.slowOnHit); // 2장 보스: 맞은 아군은 누구든 느려짐
  if(((affinity>1&&a.T.freezeStrong&&Math.random()<a.T.freezeStrong)||(a.T.freezeNeutral&&o.T.ty.includes('무속성')&&Math.random()<a.T.freezeNeutral))){o.fr=Math.max(o.fr||0,(a.T.freezeTime||2)*(1+0.4*(a.team===0?futureFruitProgress(o.T.ty):0)));if(!S.pop.some(p=>p.s==='정지!'&&p.t<0.2))S.pop.push({x:o.x,t:0,s:'정지!',c:'#9bdfff'});}
}

// 미래편 스테이지 패턴: 스테이지마다 적 조합과 출현 방식이 달라요 (06-enemies-stages.js의 makeFutureStage 참고)
function futureSpawn(d){
  const list=d[3],pat=d[4]||'mixed',aliens=[...list].filter(c=>ENTY[c]&&ENTY[c].includes('에일리언')),fill=[...list].filter(c=>!aliens.includes(c));
  const pick=a=>a[Math.floor(S.rng()*a.length)];
  const any=()=>pick(list);
  if(pat==='rush'){const n=S.spawnN%4===3?3:1;for(let k=0;k<n;k++)spawnEn(aliens.length?pick(aliens):any(),false);S.spawnN++;S.eSpawn=S.spawnN%4===0?5.5:1.9+S.rng()*0.6;}
  else if(pat==='tank'){spawnEn(aliens.length&&S.rng()<0.75?pick(aliens.slice(-2)):any(),false);S.spawnN++;S.eSpawn=5.2+S.rng()*1.5;}
  else if(pat==='swarm'){spawnEn(fill.length&&S.rng()<0.6?pick(fill):any(),false);S.spawnN++;S.eSpawn=1.8+S.rng()*0.9;}
  else if(pat==='wave'){const n=1+Math.floor(S.spawnN/5)%3;for(let k=0;k<n;k++)spawnEn(any(),false);S.spawnN++;S.eSpawn=S.spawnN%5===0?7:2.8;}
  else{spawnEn(any(),false);S.spawnN++;S.eSpawn=3.0+S.rng()*1.4;}
  if(isGwCH(CH))S.eSpawn*=0.8; // 건우편: 적이 더 자주 나와요
}

// 황산 장판: 위에 있는 상대를 느리게 + 초당 dps 피해 (0.25초마다 나눠서 적용, 히트백 판정 포함)
function updateZones(dt){
  if(!S.zones||!S.zones.length)return;
  for(const z of S.zones){z.age+=dt;z.t-=dt;z.acc+=dt;
    const tickNow=z.acc>=0.25;if(tickNow)z.acc-=0.25;
    for(const o of S.units){if(o.team===z.team||o.hp<=0||o.untarget||Math.abs(o.x-z.x)>z.w)continue;
      if(!o.T.noStatus)o.sl=Math.max(o.sl||0,0.3);
      if(tickNow){const d=z.dps*0.25;o.hp-=d;if(o.hp>0&&o.hp<=o.nk){while(o.hp<=o.nk)o.nk-=o.max/o.kbn;o.kt=0.35;o.t=Math.max(o.t,0.6);}
        if(S.spk.length<70)S.spk.push({x:o.x+(Math.random()-.5)*16,y:GY-10-Math.random()*30,t:0,col:'#8ee6b4'});}}}
  S.zones=S.zones.filter(z=>z.t>0);
}
