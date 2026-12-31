// Пуска код на Pine отделно от страницата, за да не я забавя и да няма достъп до нея.
// Сам взема от Binance свещите за другите таймфреймове, които кодът иска с request.security.
let logs=[];
console.log=(...a)=>{logs.push(a.join(' '));if(logs.length>40)logs.shift()};
importScripts('lib/pinets.min.browser.js','pine-fast.js?2','spot.js?2','markets.js?1','pine-lang.js?1');
PineFast.patch(PineTSLib);
const num=v=>typeof v==='number'&&isFinite(v)?v:null;

/* ---------- прекъсване: ако смениш таймфрейма, старото смятане спира веднага ---------- */
let job={},t1=0;const ch=new MessageChannel,wait=[],pause=()=>new Promise(r=>{wait.push(r);ch.port2.postMessage(0)});ch.port1.onmessage=()=>wait.shift()();
const PT=PineTSLib.PineTS.prototype,exec=PT._executeIterations,check=()=>{if(job.seq<=stopped)throw Error('CANCEL')};let stopped=0;
PT._executeIterations=async function(c,f,a,b){for(let i=a;i<b;i+=40){await exec.call(this,c,f,i,Math.min(b,i+40));if(performance.now()-t1>40){await pause();t1=performance.now()}check()}};

/* ---------- свещи за другите таймфреймове ---------- */
const URL_='https://fapi.binance.com/fapi/v1/klines?symbol=',DAY=864e5,NAT={'1':'1m','3':'3m','5':'5m','15':'15m','30':'30m','60':'1h','120':'2h','240':'4h','360':'6h','480':'8h','720':'12h','1D':'1d','3D':'3d','1W':'1w','1M':'1M'};
const norm=t=>{t=String(t).toUpperCase();return/^[DWM]$/.test(t)?'1'+t:t},dur=t=>{t=norm(t);const n=parseInt(t)||1;return/D$/.test(t)?n*DAY:/W$/.test(t)?n*7*DAY:/M$/.test(t)?n*30*DAY:/S$/.test(t)?n*1e3:n*6e4};
const after=(o,t)=>{t=norm(t);if(/M$/.test(t)){const d=new Date(o);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+(parseInt(t)||1),1)}return o+dur(t)};
// денят на металите е от 17 до 17 ч. в Ню Йорк (spot.js), на другите пазари е по UTC
const nx=(s,o,t)=>Spot.has(s)?Spot.next(t,o):after(o,t);
const row=(k,t,s)=>({openTime:+k[0],open:+k[1],high:+k[2],low:+k[3],close:+k[4],volume:+k[5],closeTime:nx(s,+k[0],t)});
/* пазарът, който кодът иска, към нашия: OANDA:XAUUSD, TVC:GOLD, NASDAQ:NVDA, BINANCE:BTCUSDT.P */
const SAME={GOLD:'XAUUSDT',XAUUSD:'XAUUSDT',SILVER:'XAGUSDT',XAGUSD:'XAGUSDT',PLATINUM:'XPTUSDT',XPTUSD:'XPTUSDT',PALLADIUM:'XPDUSDT',XPDUSD:'XPDUSDT',BCOUSD:'BZUSDT',UKOIL:'BZUSDT',WTICOUSD:'CLUSDT',USOIL:'CLUSDT',NATGASUSD:'NATGASUSDT',XCUUSD:'COPPERUSDT',BTCUSD:'BTCUSDT',ETHUSD:'ETHUSDT',SOLUSD:'SOLUSDT',XRPUSD:'XRPUSDT'};
const clean=s=>{const x=String(s).split(';')[0].toUpperCase(),n=x.replace(/^.*:/,'').replace(/\.P$|PERP$/,'');if(cur.info&&(n===cur.sym||x===cur.info.tickerid||n===cur.info.ticker))return cur.sym;if(SAME[n])return SAME[n];const u=n.replace('.','')+'USDT';return!Markets.M[n]&&Markets.M[u]?u:n};
const store=new Map();let cur={sym:'',tf:'',bars:[],info:null};
async function get(u,s){for(let i=0;;i++){let r;try{r=await fetch(u)}catch{}if(r&&r.ok)return r.json();if(r&&r.status===400)throw Error('NODATA '+s);if(i>=2)throw Error('NET');await new Promise(f=>setTimeout(f,400*(i+1)))}}
// металите са със същите спот цени като на графиката
async function load(s,t,n,from){const o=from?'&startTime='+from:'';return(Spot.has(s)?await Spot.klines(u=>get(u,s),s,NAT[t],n,o):await get(URL_+encodeURIComponent(s)+'&interval='+NAT[t]+'&limit='+n+o,s)).map(k=>row(k,t,s))}
function group(a,t,s){const ms=dur(t),spot=Spot.has(s),m=/M$/.test(t),out=[];let q=null,k=null;for(const b of a){const o=spot?Spot.at(t,b.openTime):m?(d=>Date.UTC(d.getUTCFullYear(),Math.floor(d.getUTCMonth()/parseInt(t))*parseInt(t),1))(new Date(b.openTime)):/W$/.test(t)?Math.floor((b.openTime-4*DAY)/ms)*ms+4*DAY:Math.floor(b.openTime/ms)*ms;if(o!==k){k=o;out.push(q={openTime:o,open:b.open,high:b.high,low:b.low,close:b.close,volume:0,closeTime:nx(s,o,t)})}q.high=Math.max(q.high,b.high);q.low=Math.min(q.low,b.low);q.close=b.close;q.volume+=b.volume}return out}
const base=t=>{if(NAT[t])return t;const ms=dur(t);if(/S$/.test(t)||ms<6e4)throw Error('NOTF '+t);return Object.keys(NAT).filter(k=>/^\d+$/.test(k)===/^\d+$/.test(t)&&ms%dur(k)===0&&k.slice(-1)===(/^\d+$/.test(t)?k.slice(-1):t.slice(-1))).pop()||(/^\d+$/.test(t)?'1':'1D')};
// връща запомнените свещи и тегли само каквото липсва
async function bars(s,t){const k=s+'|'+t,b=base(t),own=s===cur.sym,fine=own&&dur(cur.tf)<=dur(b);let h=store.get(k);if(h&&h.p)await h.p.catch(()=>{});h=store.get(k);
 if(h&&fine&&cur.bars.length&&h.at<cur.bars[0].openTime)h=null;
 if(!h){h={at:0,b:[]};store.set(k,h);const at=Date.now();h.p=load(s,b,own&&!fine?1500:1000).then(a=>{h.b=a;h.at=at;h.p=null},e=>{store.delete(k);throw e});await h.p;if(store.size>60)store.delete(store.keys().next().value)}
 else if(!fine&&Date.now()-h.at>Math.min(15e3,dur(b)/3)){const at=Date.now(),l=h.b.at(-1);h.p=load(s,b,1000,l?l.openTime:0).then(a=>{const m=new Map(h.b.map(q=>[q.openTime,q]));for(const q of a)m.set(q.openTime,q);h.b=[...m.values()].slice(-3000);h.at=at}).catch(()=>{}).finally(()=>h.p=null);await h.p}
 let a=h.b.slice();if(own&&a.length)a=live(a,b,fine);return b===t?a:group(a,t,s)}
// последната свещ върви заедно с графиката
function live(a,t,fine){let q={...a.pop()};const c=cur.bars,l=c.at(-1);if(!l)return a.concat(q);if(!fine){if(l.closeTime>=q.closeTime&&Date.now()<q.closeTime){q.close=l.close;q.high=Math.max(q.high,l.close);q.low=Math.min(q.low,l.close)}a.push(q);return a}
 let i=c.length;while(i>0&&c[i-1].openTime>=q.openTime)i--;let full=c[0].openTime<=q.openTime,v=0;for(;i<c.length;i++){const b=c[i];if(b.openTime>=q.closeTime){if(full)q.volume=v;a.push(q);let o=q.closeTime;if(Spot.has(cur.sym))o=Spot.at(t,b.openTime);else while(after(o,t)<=b.openTime)o=after(o,t);q={openTime:o,open:b.open,high:b.high,low:b.low,close:b.close,volume:0,closeTime:nx(cur.sym,o,t)};v=0;full=true}q.high=Math.max(q.high,b.high);q.low=Math.min(q.low,b.low);q.close=b.close;v+=b.volume}q.volume=full?v:Math.max(q.volume,v);a.push(q);return a}
const asked=new Map();let want=null;
const source={async getMarketData(s,t,limit,from,to){s=clean(s);t=norm(t);if(s===cur.sym&&t===norm(cur.tf))return cur.bars.slice();if(want)want.add((s===cur.sym?'':s)+'|'+t);let a=await bars(s,t);check();if(to)a=a.filter(b=>b.openTime<to);return limit?a.slice(-limit):a},async getSymbolInfo(s){return clean(s)===cur.sym?cur.info:{...cur.info,ticker:clean(s),tickerid:'BINANCE:'+clean(s),description:clean(s)}}};

/* ---------- кодът ---------- */
const ready=new Map();
// кодът се чисти, а по-старите версии (1 до 4) се обръщат към 5; номерата на редовете остават същите
const ups=new Map();function pine(code){let u=ups.get(code);if(!u){const c=PineLang.clean(code);u=PineLang.first(c)?{code:c,bad:PineLang.first(c),off:0}:PineLang.upgrade(c);ups.set(code,u);if(ups.size>12)ups.delete(ups.keys().next().value)}return u}
const why=(e,u,gen)=>PineLang.explain(e&&e.message||e,u.code,{off:u.off,up:u.from&&u.from<5,gen,stack:e&&e.stack});
// имената, които PineTS познава: за проверката на кода
let KN=null;const learn=c=>{if(KN)return;KN={};for(const k in c.pine)void 0;for(let p=c.pine;p&&p!==Object.prototype;p=Object.getPrototypeOf(p))for(const k of Object.getOwnPropertyNames(p)){let v;try{v=c.pine[k]}catch{}if(v&&/^(object|function)$/.test(typeof v)){const s=new Set;for(let q=v;q&&q!==Object.prototype&&q!==Function.prototype;q=Object.getPrototypeOf(q))for(const n of Object.getOwnPropertyNames(q))s.add(n);if(k==='syminfo')for(const n of'tickerid ticker main_tickerid root prefix type session timezone currency basecurrency description mintick pricescale minmove pointvalue volumetype mincontract'.split(' '))s.add(n);KN[k]=s}}};
{const I=PT._initializeContext;PT._initializeContext=function(...a){const c=I.apply(this,a);try{learn(c)}catch{}if(AL)try{watch(c)}catch{}return c}}
/* аларми (alert и alertcondition): за проверката им кодът се смята върху всички свещи, а резултатът е какво е пратил на всяка от тях.
   AL.c = заглавията на alertcondition, и когато условието още не е изпълнено */
let AL=null;function watch(c){if(c.isSecondaryContext||c._isSecondaryContext)return;const o=c.pine.alertcondition;let i=0,tick=-1;if(typeof o!=='function')return;c.pine.alertcondition=(...a)=>{const k=c._execTick||0;if(k!==tick){tick=k;i=0}const n=i++;if(!AL.c.has(n)){const v=a[1]&&typeof a[1]==='object'&&!Array.isArray(a[1])&&'title'in a[1]?a[1].title:a[1];let t=v;for(let q=0;q<4&&t&&typeof t==='object';q++)t=typeof t.get==='function'?t.get(0):t[0];AL.c.set(n,String(t||'Аларма '+(n+1)))}return o(...a)}}
/* {{close}}, {{ticker}}, {{plot_0}}, {{plot("Име")}} в съобщението на alertcondition */
function fill(t,i,m,B,plots){const b=B[i]||{},iso=x=>new Date(x).toISOString().slice(0,19)+'Z',V={open:b.open,high:b.high,low:b.low,close:b.close,volume:b.volume,time:iso(b.openTime),timenow:iso(Date.now()),ticker:m.info.ticker,exchange:m.info.prefix,interval:m.tf,'syminfo.ticker':m.info.ticker,'syminfo.currency':m.info.currency,'syminfo.basecurrency':m.info.basecurrency};
 const P=Object.keys(plots||{}).filter(k=>!k.startsWith('__')).map(k=>plots[k]),val=p=>{const x=p&&p.data&&p.data[i];return x&&num(x.value)!=null?String(+(+x.value).toPrecision(12)):'n/a'};
 return t.replace(/\{\{\s*([^{}]+?)\s*\}\}/g,(a,k)=>{const q=/^plot\(\s*["'](.+)["']\s*\)$/.exec(k),n=/^plot_(\d+)$/.exec(k);return q?val(P.find(p=>p.title===q[1])):n?val(P[+n[1]]):k in V&&V[k]!=null?String(V[k]):a})}
function alarms(m,r,B){const N=Date.now(),n=B.length,last=B[n-1],txt=v=>{for(let q=0;q<4&&v&&typeof v==='object';q++)v=typeof v.get==='function'?v.get(0):v[0];return v==null?'':String(v)};let conf=0;for(let i=n;i--;)if(i<n-1||B[i].closeTime<=N){conf=B[i].openTime;break}
 const src=PineLang.first?m.code.replace(/\/\/[^\n]*/g,''):m.code,calls=[...src.matchAll(/(^|[^\w.])alert\s*\(/g)].length,slow=[...src.matchAll(/alert\.freq_once_per_bar_close/g)].length;
 const al=(r.alerts||[]).filter(a=>B[a.bar_index]).map(a=>{const c=a.type==='alertcondition',b=B[a.bar_index],k=c?+String(a.id).replace(/\D+/g,''):0,t=c?AL.c.get(k)||txt(a.title):'';return{i:String(a.id),t:b.openTime,e:b.closeTime,m:(c?fill(txt(a.message),a.bar_index,m,B,r.plots):txt(a.message)).slice(0,600),f:c?'':a.freq,c,n:t}});
 return{al:al.filter(a=>!m.al||a.t>m.al).slice(-400),ac:[...AL.c.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]),any:calls>0,/* има ли аларми и на отворена свещ */live:calls>slow||AL.c.size>0,conf,end:last.closeTime<=N?nx(m.sym,last.openTime,m.tf):last.closeTime,n}}
async function known(){if(!KN){const p=new PineTSLib.PineTS(Array.from({length:3},(_,i)=>({openTime:i*6e4,closeTime:i*6e4+6e4,open:1,high:1,low:1,close:1,volume:1})),'X','1');await p.run(new PineTSLib.Indicator('//@version=6\nindicator("x")\nplot(close)',{})).catch(()=>{})}return KN||{}}
function indicator(code,inputs){const k=JSON.stringify(inputs||{})+code;let i=ready.get(k);if(!i){i=new PineTSLib.Indicator(code,inputs||{});PineFast.prepare(i);ready.set(k,i);if(ready.size>8)ready.delete(ready.keys().next().value)}return i}
// таймфреймовете, които кодът ще поиска, се теглят наведнъж
function ahead(code,s){const w=asked.get(code)||new Set([...code.matchAll(/request\.security(?:_lower_tf)?\s*\(\s*(?:syminfo\.tickerid|syminfo\.ticker|"")\s*,\s*"(\w+)"/g)].map(m=>'|'+norm(m[1])));for(const x of w){const[a,t]=x.split('|');if((a||s)===cur.sym&&t===norm(cur.tf))continue;try{bars(a||s,t).catch(()=>{})}catch{}}}
// само проверка, без пускане: докато човек пише
async function test(m){let u;try{u=pine(m.code);if(u.bad)throw Error(u.bad);const K=await known(),i=new PineTSLib.Indicator(u.code,{});i.prepare({});const w=PineLang.scan(u.code,K).map(x=>({...x,l:Math.max(1,x.l-u.off)}));postMessage({chk:m.chk,ok:true,from:u.from,warn:w})}catch(e){postMessage({chk:m.chk,ok:false,from:u&&u.from,er:why(e,u||{code:m.code,off:0})})}}
async function run(m){
 if(m.seq<=stopped)return postMessage({id:m.id,seq:m.seq,ok:false,err:'CANCEL'});
 job=m;logs=[];AL=m.al!=null?{c:new Map}:null;const t0=t1=performance.now(),full=m.code,u=pine(full);m.code=u.code;let ind=null;
 try{if(u.bad)throw Error(u.bad);
  const B=m.bars;for(let i=0;i<B.length;i++)B[i].closeTime=B[i+1]?B[i+1].openTime:nx(m.sym,B[i].openTime,m.tf);cur={sym:m.sym,tf:m.tf,bars:B,info:m.info};if(m.code.includes('request.security'))ahead(m.code,m.sym);
  ind=indicator(m.code,m.inputs);let inputs=[];try{inputs=ind.getInputsMeta()}catch{}want=new Set;
  const p=new PineTSLib.PineTS(source,m.info.tickerid,m.tf);p.setMaxLoops&&p.setMaxLoops(5e6);if(AL)p.setAlertMode('all');if(m.view)p.setVisibleRange(...m.view);
  const r=await p.run(ind),plots=[],dr={};asked.set(m.code,want);if(asked.size>12)asked.delete(asked.keys().next().value);
  if(AL)return postMessage({id:m.id,seq:m.seq,ok:true,ms:Math.round(performance.now()-t0),...alarms(m,r,B)});
  for(const k in r.plots){const q=r.plots[k],o=q.options||{},d=q.data||[];
   if(k.startsWith('__')){dr[k.replace(/_/g,'')]=((d[d.length-1]||{}).value||[]).filter(x=>x&&!x._deleted);continue}
   const v=new Array(d.length),c=new Array(d.length),e=/^(shape|char)$/.test(o.style)?new Array(d.length):null;
   for(let i=0;i<d.length;i++){const x=d[i]||{};v[i]=Array.isArray(x.value)?x.value.map(num):typeof x.value==='boolean'?x.value:num(x.value);c[i]=x.options&&'color' in x.options?(typeof x.options.color==='string'?x.options.color:'na'):null;if(e)e[i]=x.options&&x.value?{t:x.options.text,ch:x.options.char,s:x.options.shape,l:x.options.location,z:x.options.size,tc:x.options.textcolor}:null}
   plots.push({k,title:q.title||'',o:JSON.parse(JSON.stringify(o)),v,c,e})}
  let st=null;const s=r.strategy;
  if(s&&s.closedtrades&&ind.getDeclarationType()==='strategy'){const w=s.closedtrades.filter(t=>t.profit>0).length,f=t=>({a:t.entry_bar_index,b:t.exit_bar_index,s:t.size,p:t.profit,ea:t.entry_price,eb:t.exit_price});st={n:s.closedtrades.length,w,net:s.netprofit,gp:s.grossprofit,gl:s.grossloss,cap:s.initial_capital,dd:s.max_drawdown,open:(s.opentrades||[]).length,trades:[...s.closedtrades,...(s.opentrades||[])].slice(-500).map(f)}}
  let i=r.indicator||{};if(!i.title){const q=(m.code.replace(/^\s*\/\/.*$/gm,'').match(/\b(?:strategy|indicator)\s*\([\s\S]*?\n(?=\S)/)||[''])[0],g=k=>(q.match(new RegExp('\\b'+k+'\\s*=\\s*["\']([^"\']+)'))||[])[1];i={title:g('title')||(q.match(/\(\s*["']([^"']+)/)||[])[1],shorttitle:g('shorttitle'),overlay:/overlay\s*=\s*true/.test(q),precision:+(q.match(/precision\s*=\s*(\d+)/)||[])[1]}}
  const note=PineLang.scan(m.code,KN||{}).slice(0,5).map(x=>({...x,l:Math.max(1,x.l-u.off)}));
  postMessage({id:m.id,seq:m.seq,ok:true,from:u.from,note,ms:Math.round(performance.now()-t0),t0:B[0]&&B[0].openTime,n:B.length,view:p.usesVisibleRange(),meta:{title:i.title,short:i.shorttitle,overlay:!!i.overlay,precision:i.precision},plots,dr:JSON.parse(JSON.stringify(dr)),inputs:JSON.parse(JSON.stringify(inputs)),st,logs,warn:(r.warnings||[]).slice(0,10).map(w=>String(w.message||w))});
 }catch(e){let gen='';try{gen=ind&&ind.prepare({}).fn.toString()}catch{}const er=String(e&&e.message||e)==='CANCEL'?null:why(e,u,gen);postMessage({id:m.id,seq:m.seq,ok:false,from:u.from,err:String(e&&e.message||e),er,logs})}finally{want=null;AL=null}}
let line=Promise.resolve();
onmessage=({data:m})=>{if('stop'in m){stopped=Math.max(stopped,m.stop);return}if(m.chk){line=line.then(()=>test(m));return}if(m.warm){m.code=pine(m.code).code;line=line.then(()=>{try{indicator(m.code,m.inputs)}catch{}});if(m.code.includes('request.security')&&!store.size){const o=cur;cur={sym:m.sym,tf:m.tf,bars:[],info:null};ahead(m.code,m.sym);cur=o.sym?o:cur}return}line=line.then(()=>run(m))};
