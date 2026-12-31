/* Двигател на сървъра: смята частния индикатор на клуба (наш JavaScript) върху свещите от Binance.
   Работи в отделна нишка (worker_threads). Кодът на индикатора се пуска в затворена среда (vm):
   вътре има само средата rt (rt.js) и данните като текст; навън излиза само готовият резултат като текст.
   Свещите за другите таймфреймове се вземат по същите правила като в терминала (pine-worker.js),
   за да излиза същото, което човек би видял в браузъра. */
'use strict';
const {parentPort,workerData}=require('node:worker_threads'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const E=process.env,WD=workerData||{},FAPI=WD.fapi||E.BINANCE_API||'https://fapi.binance.com/fapi/v1/',MOCK_F=WD.mockKlines||E.MOCK_KLINES||'',MOCK=MOCK_F?require(MOCK_F):null;
// металите: същите спот цени като на графиката (terminal/spot.js; на компютъра на клуба файлът е копиран до този)
const Spot=(()=>{try{return require('./spot.js')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;return require('../terminal/spot.js')}})();
// проба: фиксирано "сега" (MOCK_NOW), за да виждат двата двигателя едни и същи свещи
const MNOW=+(WD.mockNow||E.MOCK_NOW||0),NOW=()=>MNOW||Date.now(),TMO=+WD.timeout||+E.CALC_MS||20000;

/* ---------- таймфреймове и свещи (същите правила като pine-worker.js) ---------- */
const DAY=864e5,NAT={'1':'1m','3':'3m','5':'5m','15':'15m','30':'30m','60':'1h','120':'2h','240':'4h','360':'6h','480':'8h','720':'12h','1D':'1d','3D':'3d','1W':'1w','1M':'1M'};
const norm=t=>{t=String(t).toUpperCase();return/^[DWM]$/.test(t)?'1'+t:t};
const dur=t=>{t=norm(t);const n=parseInt(t)||1;return/D$/.test(t)?n*DAY:/W$/.test(t)?n*7*DAY:/M$/.test(t)?n*30*DAY:/S$/.test(t)?n*1e3:n*6e4};
const after=(o,t)=>{t=norm(t);if(/M$/.test(t)){const d=new Date(o);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+(parseInt(t)||1),1)}return o+dur(t)};
// от кой ТФ на Binance се сглобява нестандартен ТФ (45 -> 15, 2D -> 1D)
const base=t=>{if(NAT[t])return t;const ms=dur(t);if(/S$/.test(t)||ms<6e4)throw Error('NOTF '+t);
 return Object.keys(NAT).filter(k=>/^\d+$/.test(k)===/^\d+$/.test(t)&&ms%dur(k)===0&&k.slice(-1)===(/^\d+$/.test(t)?k.slice(-1):t.slice(-1))).pop()||(/^\d+$/.test(t)?'1':'1D')};
// денят на металите е от 17 до 17 ч. в Ню Йорк (spot.js), на другите пазари е по UTC
const nx=(s,o,t)=>!MOCK&&Spot.has(s)?Spot.next(t,o):after(o,t);
const row=(k,t,s)=>({openTime:+k[0],open:+k[1],high:+k[2],low:+k[3],close:+k[4],volume:+k[5],closeTime:nx(s,+k[0],t)});
async function get(u,s){for(let i=0;;i++){let r;const c=new AbortController,T=setTimeout(()=>c.abort(),10000);
  try{r=await fetch(u,{signal:c.signal});if(r.ok)return await r.json()}catch{}finally{clearTimeout(T)}
  if(r&&r.status===400)throw Error('NODATA '+s);
  if(i>=2)throw Error('NET');await new Promise(f=>setTimeout(f,500*(i+1)))}}
async function load(s,t,n,from,to){
 if(MOCK){try{return MOCK.klines(s,NAT[t],n,from==null?null:from,to==null?null:to).map(k=>row(k,t,s))}catch(e){throw Error(e.st===400?'NODATA '+s:'NET')}}
 const o=(from!=null?'&startTime='+from:'')+(to!=null?'&endTime='+to:'');
 return(Spot.has(s)?await Spot.klines(u=>get(u,s),s,NAT[t],n,o,FAPI):await get(FAPI+'klines?symbol='+encodeURIComponent(s)+'&interval='+NAT[t]+'&limit='+n+o,s)).map(k=>row(k,t,s))}
// последните n свещи (над 1500 - на няколко заявки назад)
async function lastN(s,t,n){let a=await load(s,t,Math.min(n,1500));
 while(a.length<n&&a.length){const b=await load(s,t,Math.min(n-a.length,1500),null,a[0].openTime-1);if(!b.length)break;a=b.concat(a.filter(x=>x.openTime>b[b.length-1].openTime))}
 return a.slice(-n)}
function group(a,t,s){const ms=dur(t),spot=!MOCK&&Spot.has(s),m=/M$/.test(t),out=[];let q=null,k=null;
 for(const b of a){const o=spot?Spot.at(t,b.openTime):m?(d=>Date.UTC(d.getUTCFullYear(),Math.floor(d.getUTCMonth()/parseInt(t))*parseInt(t),1))(new Date(b.openTime)):/W$/.test(t)?Math.floor((b.openTime-4*DAY)/ms)*ms+4*DAY:Math.floor(b.openTime/ms)*ms;
  if(o!==k){k=o;out.push(q={openTime:o,open:b.open,high:b.high,low:b.low,close:b.close,volume:0,closeTime:nx(s,o,t)})}
  q.high=Math.max(q.high,b.high);q.low=Math.min(q.low,b.low);q.close=b.close;q.volume+=b.volume}
 return out}

/* запомнени свещи на тази нишка: при следващо смятане се теглят само новите */
const store=new Map();
async function cached(s,t,n){const k=s+'|'+t;let h=store.get(k);const now=Date.now();
 if(h&&h.n<n)h=null;
 if(!h){h={n,at:now,b:await lastN(s,t,n)};store.set(k,h);if(store.size>80)store.delete(store.keys().next().value)}
 else if(now-h.at>(WD.refreshMs||4000)){const l=h.b[h.b.length-1],a=await load(s,t,99,l?l.openTime:null);
  if(a.length>=99){h.b=await lastN(s,t,n)}else{const m=new Map(h.b.map(q=>[q.openTime,q]));for(const q of a)m.set(q.openTime,q);h.b=[...m.values()].sort((x,y)=>x.openTime-y.openTime).slice(-Math.max(n,3000))}
  h.at=now}
 return h.b.slice(-n).map(q=>({...q}))}
// свещите на графиката
async function chartBars(s,tf,n){const b=base(tf);let a;
 if(b===tf)a=await cached(s,tf,n);else{const r=Math.ceil(dur(tf)/dur(b));a=group(await cached(s,b,Math.min(n*r+r,6000)),tf,s).slice(-n)}
 for(let i=0;i<a.length;i++)a[i].closeTime=a[i+1]?a[i+1].openTime:nx(s,a[i].openTime,tf);
 return a}
// последната свещ на другия ТФ върви заедно с графиката (както в терминала)
function live(a,t,fine,c,s){if(!a.length)return a;let q={...a.pop()};const l=c[c.length-1];if(!l)return a.concat(q);
 if(!fine){if(l.closeTime>=q.closeTime&&NOW()<q.closeTime){q.close=l.close;q.high=Math.max(q.high,l.close);q.low=Math.min(q.low,l.close)}a.push(q);return a}
 let i=c.length;while(i>0&&c[i-1].openTime>=q.openTime)i--;let full=c[0].openTime<=q.openTime,v=0;
 for(;i<c.length;i++){const b=c[i];
  if(b.openTime>=q.closeTime){if(full)q.volume=v;a.push(q);let o=q.closeTime;if(!MOCK&&Spot.has(s))o=Spot.at(t,b.openTime);else while(after(o,t)<=b.openTime)o=after(o,t);q={openTime:o,open:b.open,high:b.high,low:b.low,close:b.close,volume:0,closeTime:nx(s,o,t)};v=0;full=true}
  q.high=Math.max(q.high,b.high);q.low=Math.min(q.low,b.low);q.close=b.close;v+=b.volume}
 q.volume=full?v:Math.max(q.volume,v);a.push(q);return a}
// свещите на друг ТФ: 1000 от ТФ на Binance, ако е по-голям от графиката, иначе 1500; после се сглобява, ако трябва
async function other(s,t,chartTf,c){const b=base(t),fine=dur(chartTf)<=dur(b);let a=await cached(s,b,fine?1000:1500);
 a=live(a,b,fine,c,s);if(b!==t)a=group(a,t,s);const to=c.length?c[c.length-1].closeTime:0;return to?a.filter(x=>x.openTime<to):a}
const pack=(a,tf)=>{const o={tf,t:[],tc:[],o:[],h:[],l:[],c:[],v:[],conf:false};for(const q of a){o.t.push(q.openTime);o.tc.push(q.closeTime);o.o.push(q.open);o.h.push(q.high);o.l.push(q.low);o.c.push(q.close);o.v.push(q.volume)}
 o.conf=a.length>0&&a[a.length-1].closeTime<=NOW();return o};

/* ---------- затворената среда ---------- */
const RT=new vm.Script(fs.readFileSync(path.join(__dirname,'rt.js'),'utf8'),{filename:'rt.js'});
const GLUE=new vm.Script(`var __plan=function(s){var a=JSON.parse(s),I=rt.inputs(exports.inputs||[],a.u);
 return JSON.stringify({I:I,need:exports.need?exports.need({tf:a.tf,inputs:I}).map(String):[],meta:exports.meta||{},defs:exports.inputs||[]})};
var __run=function(s){var a=JSON.parse(s),D={};
 for(var k in a.data){var x=a.data[k],o={tf:x.tf,n:x.t.length,conf:!!x.conf};['t','tc','o','h','l','c','v'].forEach(function(f){o[f]=Float64Array.from(x[f])});D[k]=o}
 var r=exports.run({tf:a.tf,inputs:a.I,bars:D[a.main],info:a.info,now:a.now,data:D,view:a.view,compat:a.compat});
 return JSON.stringify(r)};`,{filename:'glue.js'});
const PLAN=new vm.Script('__plan(__in)'),RUN=new vm.Script('__run(__in)');
const mods=new Map();
function modScript(code){const k=crypto.createHash('sha256').update(code).digest('hex');let s=mods.get(k);
 if(!s){s=new vm.Script('var exports={};(function(exports){"use strict";\n'+code+'\n})(exports);',{filename:'indicator.js',lineOffset:-1});mods.set(k,s);if(mods.size>4)mods.delete(mods.keys().next().value)}
 return s}
function sandbox(code){const ctx=vm.createContext(Object.create(null),{name:'indicator',codeGeneration:{strings:false,wasm:false},microtaskMode:'afterEvaluate'});
 RT.runInContext(ctx,{timeout:5000});modScript(code).runInContext(ctx,{timeout:5000});GLUE.runInContext(ctx,{timeout:1000});
 return{plan:o=>{ctx.__in=JSON.stringify(o);return JSON.parse(PLAN.runInContext(ctx,{timeout:2000}))},run:o=>{ctx.__in=JSON.stringify(o);return RUN.runInContext(ctx,{timeout:TMO})}}}

/* ---------- едно смятане ---------- */
async function job(m){const t0=performance.now(),tf=norm(m.tf);
 const box=sandbox(m.code),p=box.plan({tf,u:m.inputs||{}});
 const c=await chartBars(m.sym,tf,Math.max(50,Math.min(+m.n||1000,5000)));if(c.length<20)throw Error('NODATA '+m.sym);
 const data={},main=tf;data[main]=pack(c,tf);
 for(const t of p.need){const k=norm(t);if(data[k])continue;data[k]=pack(await other(m.sym,k,main,c),k)}
 const t1=performance.now();
 const out=box.run({tf,I:p.I,main,info:m.info,now:NOW(),data,view:Array.isArray(m.view)?m.view:null,compat:m.compat||''});
 const r=JSON.parse(out),last=c[c.length-1];
 return{ok:true,ms:Math.round(performance.now()-t0),calc:Math.round(performance.now()-t1),t0:c[0].openTime,n:c.length,tl:last.openTime,view:true,
  meta:{title:p.meta.title||'',short:p.meta.short||'',overlay:p.meta.overlay!==false,precision:p.meta.precision},plots:r.plots||[],dr:r.dr||{},inputs:p.defs,st:null,logs:[],warn:[],
  // алармите на индикатора (същият вид като в pine-worker.js): conf = последната затворена свещ, end = кога затваря следващата
  ...(Array.isArray(r.al)?{al:{al:r.al,ac:[],any:true,live:true,conf:last.closeTime<=NOW()?last.openTime:c.length>1?c[c.length-2].openTime:0,end:last.closeTime<=NOW()?nx(m.sym,last.openTime,tf):last.closeTime,n:c.length}}:{})}}

if(parentPort)parentPort.on('message',async m=>{
 try{parentPort.postMessage({seq:m.seq,...await job(m)})}
 catch(e){const s=String(e&&e.message||e),code=/^(NODATA|NOTF|NET)/.test(s)?s:'ERR '+s;
  // за собственика: къде в кода е грешката (без пътища от сървъра)
  const at=e&&e.stack?(String(e.stack).split('\n').find(l=>/indicator\.js:\d+/.test(l))||'').trim().slice(0,200):'';
  parentPort.postMessage({seq:m.seq,ok:false,err:code.slice(0,300),logs:at?[at]:[]})}});
module.exports={job,norm,dur,base,group,live,after,chartBars};
