// 건우스타즈 서버 계산(헤드리스 방장)
// 브라우저용 게임 코드(stars.js)를 화면 없이 서버에서 그대로 돌려요.
// 서버가 방장이 되고 모든 플레이어는 손님이 되니까, 누구나 서버까지 한 번만 왕복해서 핑이 똑같아요.
// 게임 코드는 GitHub Pages에 올라간 최신 stars.js를 받아 써요 (실패하면 옆 폴더의 파일, 그것도 없으면 예전처럼 플레이어 방장).
'use strict';
const vm=require('vm'),fs=require('fs'),path=require('path');

const SRC_URL=process.env.GAME_SRC_URL||'https://eddie0109.github.io/gwm/stars/';
const LOCAL=path.join(__dirname,'..','stars','stars.js');
let script=null,ver='',lastTry=0;
const log=(...a)=>console.log(new Date().toISOString().slice(11,19),'[서버 계산]',...a);

function compile(code,v){
  try{const s=new vm.Script(code,{filename:'stars.js'});
    // 한 번 돌려 봐서 GWHEAD가 있는지 확인해요
    const ctx=makeContext(()=>{});s.runInContext(ctx,{timeout:5000});
    if(!ctx.GWHEAD)throw new Error('GWHEAD 없음 (예전 버전 게임 코드)');
    script=s;ver=v;log('게임 코드 준비',v);return true;}
  catch(e){log('게임 코드를 쓸 수 없어요:',e.message);return false;}
}
async function refresh(){
  lastTry=Date.now();
  try{
    const html=await (await fetch(SRC_URL,{cache:'no-store'})).text();
    const m=html.match(/stars\.js\?v=([0-9a-z]+)/i),v=m?m[1]:'x'+Date.now();
    if(script&&v===ver)return;
    const code=await (await fetch(SRC_URL+'stars.js?v='+v,{cache:'no-store'})).text();
    if(code.length<1000)throw new Error('너무 짧아요');
    compile(code,'pages v'+v);
  }catch(e){
    if(!script&&fs.existsSync(LOCAL)){log('사이트에서 못 받아서 옆 폴더 파일을 써요:',e.message);compile(fs.readFileSync(LOCAL,'utf8'),'local');}
    else if(!script)log('게임 코드를 받지 못했어요 (플레이어 방장으로 해요):',e.message);
  }
}
// 로컬 개발: GAME_SRC=local이면 옆 폴더 파일만 써요
if(process.env.GAME_SRC==='local'&&fs.existsSync(LOCAL))compile(fs.readFileSync(LOCAL,'utf8'),'local');
else{refresh();setInterval(refresh,5*60*1000).unref();}

// ── 화면 없는 브라우저 흉내 ──
// 어떤 속성을 읽어도, 불러도 자기 자신을 돌려주는 빈 물건. 숫자로 쓰면 0이에요.
function makeStub(){
  const f=function(){};
  const S=new Proxy(f,{
    get(t,k){if(k===Symbol.toPrimitive)return ()=>0;if(k===Symbol.iterator)return function*(){};if(k==='then'||k==='toJSON')return undefined;if(k==='length')return 0;return S;},
    set(){return true;},apply(){return S;},construct(){return S;},has(){return false;},deleteProperty(){return true;}
  });
  return S;
}
function makeContext(send){
  const S=makeStub(),store=new Map();
  const noop=()=>{};
  const sb={
    console,Math,JSON,Date,Promise,Set,Map,WeakMap,WeakSet,Array,Object,Number,String,Boolean,Symbol,Error,TypeError,RangeError,Proxy,Reflect,
    Uint8Array,Uint16Array,Uint32Array,Int32Array,Float32Array,Float64Array,parseInt,parseFloat,isNaN,isFinite,
    setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:()=>0,cancelAnimationFrame:noop,
    document:S,navigator:{maxTouchPoints:0,userAgent:'gwstars-server'},location:S,history:S,screen:S,performance:{now:()=>Date.now()},
    localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
    matchMedia:()=>({matches:false,addEventListener:noop,addListener:noop}),
    addEventListener:noop,removeEventListener:noop,Image:function(){return S;},Audio:function(){return S;},
    devicePixelRatio:1,innerWidth:1280,innerHeight:720,alert:noop,confirm:()=>false,prompt:()=>null,
    GW_HEADLESS:true,GW_BUILD:'server'
  };
  sb.window=sb;sb.self=sb;sb.globalThis=sb;
  const net={send:o=>{try{send(o);}catch(e){}},ready:()=>false};
  sb.GWNET=new Proxy(net,{get(t,k){return k in t?t[k]:noop;}});  // 다른 기능(친구·저장 등)은 아무것도 안 해요
  return vm.createContext(sb);
}

// 경기 하나 = 게임 코드 한 벌
function create(m,out){
  if(!script){if(Date.now()-lastTry>30000)refresh();return null;}
  const ctx=makeContext(out);
  script.runInContext(ctx,{timeout:5000});
  const H=ctx.GWHEAD;
  H.start({id:m.id,mode:m.mode,friendly:m.friendly,slots:m.slots});
  let last=Date.now(),stopped=false,errs=0;
  const timer=setInterval(()=>{
    if(stopped)return;const now=Date.now(),dt=Math.min(0.05,(now-last)/1000);last=now;
    try{H.tick(dt);errs=0;}catch(e){if(++errs<=3)log(m.id,'계산 오류:',e.message);if(errs>20){api.stop();out({t:'simError'});}}
  },16);
  const api={
    ver,
    input(o){if(stopped)return;try{H.input(o);}catch(e){}},
    left(uid){if(stopped)return;try{H.left(uid);}catch(e){}},
    stop(){if(stopped)return;stopped=true;clearInterval(timer);},
    get stopped(){return stopped;}
  };
  return api;
}
module.exports={create,get ready(){return !!script;},get ver(){return ver;}};
