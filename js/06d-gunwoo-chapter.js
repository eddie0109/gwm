// 건우 대전쟁 · 06d-gunwoo-chapter.js
// ════════ 건우편 (3장 · 각 48스테이지) ════════
// 내부 장 번호: CH 9·10·11. 건우시 → 건우특별시 → 준치특별보호구역 … 을 지나 마지막은 「건우건우 정부」.
// 스테이지 배열: [이름, 성 기준 체력, 보스 코드, 적 구성, 출현 패턴] — 출현 패턴은 미래편과 같은 futureSpawn을 씁니다.
const GW_CH0=9,isGwCH=c=>c>=GW_CH0&&c<GW_CH0+3;
CHM.push(2.6,3.6,5);CHC.push(1.5,1.5,1.5);

// ── 건우편 적: [이름, 체력, 공격, 속도, 사거리, 몸색, 크기, 모양, 포인트색]
const GW_EN={
 '가':['건우시 공무원',900,28,30,28,'#7c8aa0',4,'r','#ffffff'],
 '나':['준치 경비대',600,22,46,26,'#c0c8d8',3,'l','#3f8ac8'],
 '다':['한치 순찰대',1400,40,26,90,'#f2a8a0',4,'p','#d96a6a'],
 '라':['건우통 청소차',4200,35,16,30,'#3f4d5c',5,'w','#ffd54a'],
 '마':['도라지 과자단',1800,60,30,32,'#e0562a',4,'e','#ff9a3c'],
 '바':['에너지 드론',900,30,60,120,'#46a8ff',3,'t','#d5f0ff'],
 '사':['특별시 경찰견',2200,55,40,28,'#2b3a5c',4,'e','#ffd84a'],
 '아':['건우 국회의원',6000,90,18,60,'#8e2b3a',5,'h','#ffe08a'],
 '자':['건우건우 경호실장',16000,170,22,70,'#1c1c24',6,'f','#e0402a'],
 '차':['건우건우 대통령',30000,260,14,120,'#ffd23a',7,'f','#8e2b3a']
};
const GW_TY={'가':'무속성','나':'무속성','다':'레드','라':'메탈','마':'레드','바':'부유','사':'블랙','아':'천사','자':'블랙','차':'무속성'};
const GW_AN={'가':'slash','나':'claw','다':'beam','라':'smash','마':'fire','바':'beam','사':'claw','아':'burst','자':'smash','차':'burst'};
const GW_RW={'가':40,'나':30,'다':90,'라':300,'마':120,'바':80,'사':150,'아':500,'자':1500,'차':5000};
for(const k in GW_EN){const e=GW_EN[k];e[2]*=ATKM;EN[k]=e;ENTY[k]=[GW_TY[k]];ENAN[k]=GW_AN[k];ENR[k]=GW_RW[k];}
ENAR+='다아차';ENEMY_FLOAT['바']=1;
ENEMY_ART['자']=deco(FIGHT,['armor','cape']);ENEMY_ART['차']=deco(FIGHT,['crown','cape','wings']);
EN_SPECIAL['자']={description:'건우건우 정부를 지키는 경호실장 · 단단하고 강한 근접 공격'};
EN_SPECIAL['차']={description:'건우편 최종 보스 · 건우건우 정부의 대통령 · 넓은 범위 공격'};

const GW_STAGE_NAMES=[
 '건우시 입구','건우시청 앞 광장','건우 초등학교','준치 시장','한치 해수욕장','건우통 재활용센터','도라지과자 공장','에너지원 발전소',
 '건우시 버스터미널','건우 중앙공원','건우 지하철역','건우시 경찰서',
 '건우특별시 승격 기념탑','건우특별시 신도시','준치특별보호구역','한치 양식장','건우대교','건우강 둔치','건우 테크노밸리','건우 국제공항',
 '건우 항구','건우 컨벤션센터','건우특별시 경찰청','건우특별시청',
 '건우 올림픽 경기장','건우 방송국','건우 대학교','건우 박물관','건우 동물원','건우 놀이공원','건우 타워','건우 우주센터',
 '건우 은행 본점','건우 증권거래소','건우 대법원','건우 국회의사당',
 '건우 국방부','건우 외교부','건우 교육부','건우 재활용부','준치 해양수산부','건우 비밀 벙커','건우 경호실','건우 국무회의실',
 '건우 광화문','건우건우 정부청사 정문','건우건우 대통령실','건우건우 정부'
];
if(GW_STAGE_NAMES.length!==48)throw Error('건우편 스테이지 이름 개수 오류: '+GW_STAGE_NAMES.length);
const GW_ICONS=['🏙️','🏛️','🏫','🐟','🏖️','♻️','🍪','⚡','🚌','🌳','🚇','🚓','🗼','🏢','🐠','🦑','🌉','🏞️','💻','✈️','⚓','🎪','🚨','🏛️',
 '🏟️','📺','🎓','🏺','🦁','🎡','🗼','🚀','🏦','📈','⚖️','🏛️','🛡️','🌐','📚','♻️','🐟','🕳️','🕶️','🗂️','⛩️','🚪','🎖️','👑'];
const GW_KINDS='가나다마바사라아';
function makeGwStage(ch,i){
 const rnd=seededRand(424242*(ch+1)+i*15485863+17);
 const unlocked=Math.min(GW_KINDS.length,2+Math.floor(i/6)+ch*2),pool=new Set();
 pool.add(GW_KINDS[unlocked-1]);
 const n=2+Math.floor(rnd()*3);for(let k=0;k<n*3&&pool.size<n;k++)pool.add(GW_KINDS[Math.floor(rnd()*unlocked)]);
 const fillers=i<16?'DST':i<32?'DSTHPJ':'DSTHPJGBRZ';
 const nFill=1+Math.floor(rnd()*2);for(let k=0;k<nFill;k++)pool.add(fillers[Math.floor(rnd()*fillers.length)]);
 const boss=i===47?'차':i===35?'아':i===23?'자':i===11?'라':'';
 const pat=i===0?'mixed':FUTURE_PATTERNS[Math.floor(rnd()*FUTURE_PATTERNS.length)];
 return [GW_STAGE_NAMES[i],Math.round((5000+i*450+i*i*30)*(1+ch*0.5)),boss,[...pool].join(''),pat];
}
STS.push(...[0,1,2].map(ch=>Array.from({length:48},(_,i)=>makeGwStage(ch,i))));
if(STS.length!==12)throw Error('건우편 장 번호 오류: '+STS.length);
// 배경: 낮의 건우시 → 노을 특별시 → 밤의 도시 → 정부 청사
const gwTheme=i=>i<12?0:i<24?1:i<36?3:i<47?2:3;
