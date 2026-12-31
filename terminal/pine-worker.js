// Пуска код на Pine отделно от страницата, за да не я забавя и да няма достъп до нея.
// Сам взема от Binance свещите за другите таймфреймове, които кодът иска с request.security.
let logs=[];
console.log=(...a)=>{logs.push(a.join(' '));if(logs.length>40)logs.shift()};
importScripts('lib/pinets.min.browser.js','pine-fast.js?1','spot.js?1');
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
const clean=s=>String(s).split(';')[0].replace(/^.*:/,'').replace(/\.P$|PERP$/,'').toUpperCase(),row=(k,t)=>({openTime:+k[0],open:+k[1],high:+k[2],low:+k[3],close:+k[4],volume:+k[5],closeTime:after(+k[0],t)});
const store=new Map();let cur={sym:'',tf:'',bars:[],info:null};
async function get(u,s){for(let i=0;;i++){let r;try{r=await fetch(u)}catch{}if(r&&r.ok)return r.json();if(r&&r.status===400)throw Error('NODATA '+s);if(i>=2)throw Error('NET');await new Promise(f=>setTimeout(f,400*(i+1)))}}
// металите са със същите спот цени като на графиката
async function load(s,t,n,from){const o=from?'&startTime='+from:'';return(Spot.has(s)?await Spot.klines(u=>get(u,s),s,NAT[t],n,o):await get(URL_+encodeURIComponent(s)+'&interval='+NAT[t]+'&limit='+n+o,s)).map(k=>row(k,t))}
function group(a,t){const ms=dur(t),m=/M$/.test(t),out=[];let q=null,k=null;for(const b of a){const o=m?(d=>Date.UTC(d.getUTCFullYear(),Math.floor(d.getUTCMonth()/parseInt(t))*parseInt(t),1))(new Date(b.openTime)):/W$/.test(t)?Math.floor((b.openTime-4*DAY)/ms)*ms+4*DAY:Math.floor(b.openTime/ms)*ms;if(o!==k){k=o;out.push(q={openTime:o,open:b.open,high:b.high,low:b.low,close:b.close,volume:0,closeTime:after(o,t)})}q.high=Math.max(q.high,b.high);q.low=Math.min(q.low,b.low);q.close=b.close;q.volume+=b.volume}return out}
const base=t=>{if(NAT[t])return t;const ms=dur(t);if(/S$/.test(t)||ms<6e4)throw Error('NOTF '+t);return Object.keys(NAT).filter(k=>/^\d+$/.test(k)===/^\d+$/.test(t)&&ms%dur(k)===0&&k.slice(-1)===(/^\d+$/.test(t)?k.slice(-1):t.slice(-1))).pop()||(/^\d+$/.test(t)?'1':'1D')};
// връща запомнените свещи и тегли само каквото липсва
async function bars(s,t){const k=s+'|'+t,b=base(t),own=s===cur.sym,fine=own&&dur(cur.tf)<=dur(b);let h=store.get(k);if(h&&h.p)await h.p.catch(()=>{});h=store.get(k);
 if(h&&fine&&cur.bars.length&&h.at<cur.bars[0].openTime)h=null;
 if(!h){h={at:0,b:[]};store.set(k,h);const at=Date.now();h.p=load(s,b,own&&!fine?1500:1000).then(a=>{h.b=a;h.at=at;h.p=null},e=>{store.delete(k);throw e});await h.p;if(store.size>60)store.delete(store.keys().next().value)}
 else if(!fine&&Date.now()-h.at>Math.min(15e3,dur(b)/3)){const at=Date.now(),l=h.b.at(-1);h.p=load(s,b,1000,l?l.openTime:0).then(a=>{const m=new Map(h.b.map(q=>[q.openTime,q]));for(const q of a)m.set(q.openTime,q);h.b=[...m.values()].slice(-3000);h.at=at}).catch(()=>{}).finally(()=>h.p=null);await h.p}
 let a=h.b.slice();if(own&&a.length)a=live(a,b,fine);return b===t?a:group(a,t)}
// последната свещ върви заедно с графиката
function live(a,t,fine){let q={...a.pop()};const c=cur.bars,l=c.at(-1);if(!l)return a.concat(q);if(!fine){if(l.closeTime>=q.closeTime&&Date.now()<q.closeTime){q.close=l.close;q.high=Math.max(q.high,l.close);q.low=Math.min(q.low,l.close)}a.push(q);return a}
 let i=c.length;while(i>0&&c[i-1].openTime>=q.openTime)i--;let full=c[0].openTime<=q.openTime,v=0;for(;i<c.length;i++){const b=c[i];if(b.openTime>=q.closeTime){if(full)q.volume=v;a.push(q);let o=q.closeTime;while(after(o,t)<=b.openTime)o=after(o,t);q={openTime:o,open:b.open,high:b.high,low:b.low,close:b.close,volume:0,closeTime:after(o,t)};v=0;full=true}q.high=Math.max(q.high,b.high);q.low=Math.min(q.low,b.low);q.close=b.close;v+=b.volume}q.volume=full?v:Math.max(q.volume,v);a.push(q);return a}
const asked=new Map();let want=null;
const source={async getMarketData(s,t,limit,from,to){s=clean(s);t=norm(t);if(s===cur.sym&&t===norm(cur.tf))return cur.bars.slice();if(want)want.add((s===cur.sym?'':s)+'|'+t);let a=await bars(s,t);check();if(to)a=a.filter(b=>b.openTime<to);return limit?a.slice(-limit):a},async getSymbolInfo(s){return clean(s)===cur.sym?cur.info:{...cur.info,ticker:clean(s),tickerid:'BINANCE:'+clean(s)}}};

/* ---------- кодът ---------- */
const ready=new Map();
function indicator(code,inputs){const k=JSON.stringify(inputs||{})+code;let i=ready.get(k);if(!i){i=new PineTSLib.Indicator(code,inputs||{});PineFast.prepare(i);ready.set(k,i);if(ready.size>8)ready.delete(ready.keys().next().value)}return i}
// таймфреймовете, които кодът ще поиска, се теглят наведнъж
function ahead(code,s){const w=asked.get(code)||new Set([...code.matchAll(/request\.security(?:_lower_tf)?\s*\(\s*(?:syminfo\.tickerid|syminfo\.ticker|"")\s*,\s*"(\w+)"/g)].map(m=>'|'+norm(m[1])));for(const x of w){const[a,t]=x.split('|');if((a||s)===cur.sym&&t===norm(cur.tf))continue;try{bars(a||s,t).catch(()=>{})}catch{}}}
async function run(m){
 if(m.seq<=stopped)return postMessage({id:m.id,seq:m.seq,ok:false,err:'CANCEL'});
 job=m;logs=[];const t0=t1=performance.now();
 try{
  const B=m.bars;for(let i=0;i<B.length;i++)B[i].closeTime=B[i+1]?B[i+1].openTime:after(B[i].openTime,m.tf);cur={sym:m.sym,tf:m.tf,bars:B,info:m.info};if(m.code.includes('request.security'))ahead(m.code,m.sym);
  const ind=indicator(m.code,m.inputs);let inputs=[];try{inputs=ind.getInputsMeta()}catch{}want=new Set;
  const p=new PineTSLib.PineTS(source,m.info.tickerid,m.tf);p.setMaxLoops&&p.setMaxLoops(5e6);if(m.view)p.setVisibleRange(...m.view);
  const r=await p.run(ind),plots=[],dr={};asked.set(m.code,want);if(asked.size>12)asked.delete(asked.keys().next().value);
  for(const k in r.plots){const q=r.plots[k],o=q.options||{},d=q.data||[];
   if(k.startsWith('__')){dr[k.replace(/_/g,'')]=((d[d.length-1]||{}).value||[]).filter(x=>x&&!x._deleted);continue}
   const v=new Array(d.length),c=new Array(d.length),e=/^(shape|char)$/.test(o.style)?new Array(d.length):null;
   for(let i=0;i<d.length;i++){const x=d[i]||{};v[i]=Array.isArray(x.value)?x.value.map(num):typeof x.value==='boolean'?x.value:num(x.value);c[i]=x.options&&'color' in x.options?(typeof x.options.color==='string'?x.options.color:'na'):null;if(e)e[i]=x.options&&x.value?{t:x.options.text,ch:x.options.char,s:x.options.shape,l:x.options.location,z:x.options.size,tc:x.options.textcolor}:null}
   plots.push({k,title:q.title||'',o:JSON.parse(JSON.stringify(o)),v,c,e})}
  let st=null;const s=r.strategy;
  if(s&&s.closedtrades&&ind.getDeclarationType()==='strategy'){const w=s.closedtrades.filter(t=>t.profit>0).length,f=t=>({a:t.entry_bar_index,b:t.exit_bar_index,s:t.size,p:t.profit,ea:t.entry_price,eb:t.exit_price});st={n:s.closedtrades.length,w,net:s.netprofit,gp:s.grossprofit,gl:s.grossloss,cap:s.initial_capital,dd:s.max_drawdown,open:(s.opentrades||[]).length,trades:[...s.closedtrades,...(s.opentrades||[])].slice(-500).map(f)}}
  let i=r.indicator||{};if(!i.title){const q=(m.code.replace(/^\s*\/\/.*$/gm,'').match(/\b(?:strategy|indicator)\s*\([\s\S]*?\n(?=\S)/)||[''])[0],g=k=>(q.match(new RegExp('\\b'+k+'\\s*=\\s*["\']([^"\']+)'))||[])[1];i={title:g('title')||(q.match(/\(\s*["']([^"']+)/)||[])[1],shorttitle:g('shorttitle'),overlay:/overlay\s*=\s*true/.test(q),precision:+(q.match(/precision\s*=\s*(\d+)/)||[])[1]}}
  postMessage({id:m.id,seq:m.seq,ok:true,ms:Math.round(performance.now()-t0),t0:B[0]&&B[0].openTime,n:B.length,view:p.usesVisibleRange(),meta:{title:i.title,short:i.shorttitle,overlay:!!i.overlay,precision:i.precision},plots,dr:JSON.parse(JSON.stringify(dr)),inputs:JSON.parse(JSON.stringify(inputs)),st,logs,warn:(r.warnings||[]).slice(0,10).map(w=>String(w.message||w))});
 }catch(e){postMessage({id:m.id,seq:m.seq,ok:false,err:String(e&&e.message||e),logs})}finally{want=null}}
let line=Promise.resolve();
onmessage=({data:m})=>{if('stop'in m){stopped=Math.max(stopped,m.stop);return}if(m.warm){line=line.then(()=>{try{indicator(m.code,m.inputs)}catch{}});if(m.code.includes('request.security')&&!store.size){const o=cur;cur={sym:m.sym,tf:m.tf,bars:[],info:null};ahead(m.code,m.sym);cur=o.sym?o:cur}return}line=line.then(()=>run(m))};
