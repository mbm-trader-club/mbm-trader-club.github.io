/* Спот цени за металите в долари, като при брокерите (OANDA, MetaTrader).
   Договорът на Binance (XAUUSDT) се търгува с няколко долара над спот цената и е в USDT, а не в долари.
   Индексът на същия договор се смята от спот цените на метала, затова: спот = индекс / (USDC към USDT) * (USDC към долар).
   Обемът е от договора, защото спот пазарът няма общ обем. Свещите излизат във вида на Binance: [начало, О, В, Н, З, обем, край, оборот].
   Докато истинският пазар е затворен (17 до 18 ч. в Ню Йорк, уикенд, празници), индексът тръгва след договора и не е спот цена:
   за тези часове няма свещи, както при OANDA. Свещите над 1 час се сглобяват от часовите и започват в същите часове като при OANDA.
   Ползва се от графиката (app.js), от кода на Pine (pine-worker.js) и от двигателя на индикатора на клуба (engine.js), за да смятат по едни и същи свещи.
   Петролът, газът и медта не са тук: индексът им е от друг месец и не съвпада с OANDA. */
(function(g){'use strict';
const DP={XAUUSDT:2,XAGUSDT:3,XPTUSDT:2,XPDUSDT:2},USDC=.9999,HR=36e5,DAY=864e5,CH=1000,
 FROM={XAUUSDT:Date.UTC(2025,11,10),XAGUSDT:Date.UTC(2026,0,7),XPTUSDT:Date.UTC(2026,0,30),XPDUSDT:Date.UTC(2026,0,30)},
 F='https://fapi.binance.com/fapi/v1/',R=['https://api.binance.com/api/v3/','https://data-api.binance.vision/api/v3/'],
 MS={'1m':6e4,'3m':18e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':HR},BIG={'2h':2*HR,'4h':4*HR,'6h':6*HR,'8h':8*HR,'12h':12*HR,'1d':DAY,'2d':2*DAY,'3d':3*DAY,'1w':7*DAY,'1M':31*DAY};
const has=s=>Object.prototype.hasOwnProperty.call(DP,s),conv=(s,i,r)=>+(i*USDC/r).toFixed(DP[s]);

/* ---------- кога пазарът на металите е затворен (час в Ню Йорк) ---------- */
const dn=(y,m,d)=>Date.UTC(y,m-1,d)/DAY,D=x=>dn(...x.split('-').map(Number)),
 // цели почивни дни и дни с ранно затваряне (минути от полунощ); от 2028 трябва нов списък
 HOL=new Set(['2026-01-01','2026-04-03','2026-12-25','2027-01-01','2027-03-26','2027-12-24'].map(D)),
 EARLY=new Map([['2026-11-26',870],['2026-11-27',825],['2026-12-24',825],['2027-11-25',870],['2027-11-26',825]].map(([d,m])=>[D(d),m]));
const sun=(y,m,n)=>{const f=dn(y,m,1),w=(f+4)%7;return(f+(7-w)%7+7*(n-1))*DAY},dst=new Map();
const ny=t=>{const y=new Date(t).getUTCFullYear();let b=dst.get(y);if(!b)dst.set(y,b=[sun(y,3,2)+7*HR,sun(y,11,1)+6*HR]);return t-(t>=b[0]&&t<b[1]?4:5)*HR};
function closed(t){const L=ny(t),d=Math.floor(L/DAY),m=(L-d*DAY)/6e4;if(m>=1020&&m<1080)return true;const n=m>=1080?d+1:d,w=(n+4)%7;if(w===0||w===6||HOL.has(n))return true;const e=EARLY.get(d);return e!=null&&m>=e&&m<1080}

/* ---------- денят на металите: от 17 ч. до 17 ч. в Ню Йорк ----------
   Както при OANDA в TradingView и в MetaTrader: дневната свещ на вторник започва в понеделник в 17 ч., четиричасовите тръгват от същия час,
   седмицата започва в неделя в 17 ч. tf е във вида на Binance ('4h', '1d', '1w', '1M') или на Pine ('240', '1D', '1W', '1M', '45'). */
const TF=new Map(),ptf=x=>{let r=TF.get(x);if(r)return r;const m=/^(\d*)([mhdwMDWS]?)$/.exec(String(x)),n=m?+m[1]||1:1,c=m?m[2]:'';
  r=c==='S'?{u:'t',n,ms:n*1e3}:c==='h'?{u:'t',n,ms:n*HR}:c==='d'||c==='D'?{u:'d',n}:c==='w'||c==='W'?{u:'w',n}:c==='M'?{u:'M',n}:{u:'t',n,ms:n*6e4};TF.set(x,r);return r},
 // кой търговски ден е (дни от 1970 г.) и кога започва в UTC
 tday=t=>Math.floor((ny(t)+7*HR)/DAY),open0=d=>{const L=d*DAY-7*HR,t=L+5*HR;return ny(t)===L?t:L+4*HR},
 mday=(y,m)=>{let d=Math.floor(Date.UTC(y,m,1)/DAY);while((d+4)%7===0||(d+4)%7===6||HOL.has(d))d++;return d};
/* начало на свещта, в която е моментът t, и нейният край (= началото на следващата, без уикенда) */
function at(tf,t){const f=ptf(tf),d=tday(t);if(f.u==='t'){const o=open0(d);return o+Math.floor((t-o)/f.ms)*f.ms}
 if(f.u==='d')return open0(Math.floor(d/f.n)*f.n);if(f.u==='w')return open0(Math.floor((d-4)/(7*f.n))*7*f.n+4);
 const D=new Date(d*DAY);return open0(mday(D.getUTCFullYear(),Math.floor(D.getUTCMonth()/f.n)*f.n))}
function next(tf,o){const f=ptf(tf),d=tday(o);if(f.u==='t')return Math.min(o+f.ms,open0(d)+DAY);
 if(f.u==='d')return open0(d+f.n-1)+DAY;if(f.u==='w')return open0(d+7*f.n-3)+DAY;
 const D=new Date(d*DAY);return open0(Math.floor(Date.UTC(D.getUTCFullYear(),Math.floor(D.getUTCMonth()/f.n)*f.n+f.n,1)/DAY)-1)+DAY}

/* ---------- свещи до 1 час ---------- */
/* get(адрес) връща готовия JSON или хвърля грешка; курсът има и втори адрес, ако първият не отговаря */
const rget=(get,q)=>get(R[0]+q).catch(()=>get(R[1]+q)),rate=get=>rget(get,'ticker/price?symbol=USDCUSDT').then(j=>+j.price);
/* Първата минута след почивката: индексът още стои на цената от затворения час, после скача на новата.
   За отварянията от последния месец (и за понеделниците от 4 месеца) първият час се взима по минути и старата цена отпада. */
const OP=new Map();function open1(get,s,t,f){const k=s+t,now=Date.now();let r=OP.get(k);if(r&&(r.full||now-r.at<2e4))return r.p;r={at:now,full:now>t+HR+1e4};
 r.p=get(f+'indexPriceKlines?pair='+s+'&interval=1m&startTime='+t+'&endTime='+(t+HR-1)+'&limit=60').then(a=>{if(!a.length)return null;const[,O,H,L,C]=a[0].map(Number),up=C>O,m=[[C,up?H:C,up?C:L]];for(let i=1;i<a.length;i++){const q=m[m.length-1];m[Math.round((a[i][0]-t)/6e4)]=[C,Math.max(q[1],+a[i][2]),Math.min(q[2],+a[i][3])]}return m}).catch(()=>{OP.delete(k);return null});
 OP.set(k,r);if(OP.size>400)OP.delete(OP.keys().next().value);return r.p}
/* [отваряне, най-висока, най-ниска] на свещ от ms, която започва с отварянето */
const op=(m,ms)=>{if(!m)return null;for(let i=Math.min(ms/6e4,m.length)-1;i>=0;i--)if(m[i])return m[i];return null};
async function chunk(get,s,iv,t0,n,f){const W={},now=Date.now();for(let t=Math.ceil(t0/HR)*HR,e=Math.min(t0+n*MS[iv],now);t<e;t+=HR)if(closed(t-1)&&!closed(t)&&(now-t<31*DAY||now-t<120*DAY&&(tday(t)+4)%7===1))W[t]=open1(get,s,t,f);
 const q='&interval='+iv+'&startTime='+t0+'&endTime='+(t0+n*MS[iv]-1)+'&limit='+n,
  [I,V,K]=await Promise.all([get(f+'indexPriceKlines?pair='+s+q),get(f+'klines?symbol='+s+q),rget(get,'klines?symbol=USDCUSDT'+q)]);
 for(const t in W)W[t]=await W[t];if(!I.length)return[];if(!K.length)throw Error('NET');
 const v=new Map(V.map(k=>[+k[0],k])),d=DP[s],out=[];let j=0;
 for(const k of I){const t=+k[0];while(j+1<K.length&&+K[j+1][0]<=t)j++;if(closed(t))continue;
  /* курсът е от същата свещ; ако още няма такава, важи последният известен */
  const same=+K[j][0]===t,before=+K[j][0]<t,ro=same||!before?+K[j][1]:+K[j][4],rc=same||before?+K[j][4]:+K[j][1],rm=(ro+rc)/2,x=(p,r)=>p*USDC/r,w=v.get(t),C=x(+k[4],rc);
  let O=x(+k[1],ro),H=x(+k[2],rm),N=x(+k[3],rm);
  /* при отваряне индексът за секунди още стои на цената от затворения час: свещта се държи в хода на договора, свален до спот */
  if(w&&closed(t-1)){const z=C/w[4],h=w[2]*z,l=w[3]*z;O=Math.min(h,Math.max(l,O));H=Math.min(H,h);N=Math.max(N,l);const u=op(W[t],MS[iv]);if(u){O=x(u[0],ro);H=x(u[1],rm);N=x(u[2],rm)}}
  H=Math.max(H,O,C);N=Math.min(N,O,C);
  out.push([t,O.toFixed(d),H.toFixed(d),N.toFixed(d),C.toFixed(d),w?w[5]:'0',+k[6],w?w[7]:'0'])}
 return out}
/* свещите от a до b включително; затворените часове се прескачат, заявките вървят заедно */
async function range(get,s,iv,a,b,f){const ms=MS[iv],P=[];let k=Math.ceil(Math.max(a,FROM[s])/ms)*ms;
 while(k<=b){if(closed(k)){k+=ms;continue}const t0=k;let n=0,last=0;while(n<CH&&k<=b){n++;if(!closed(k))last=n;k+=ms}P.push([t0,last])}
 return(await Promise.all(P.map(([t,n])=>chunk(get,s,iv,t,n,f)))).flat()}
const back=(ms,e,L,min)=>{let k=Math.floor(e/ms)*ms,n=0;for(;k>=min;k-=ms)if(!closed(k)&&++n>=L)break;return Math.max(k,min)},
 ahead=(ms,t,L,max)=>{let k=Math.ceil(t/ms)*ms,n=0;for(;k<=max;k+=ms)if(!closed(k)&&++n>=L)break;return Math.min(k,max)};

/* ---------- над 1 час: от часовите свещи, които се помнят ---------- */
const HC=new Map();
function hours(get,s,a,f){let h=HC.get(s);if(!h)HC.set(s,h={b:[],from:Infinity,at:0,q:Promise.resolve()});
 const work=async()=>{const now=Date.now();
  if(!h.b.length){h.b=await range(get,s,'1h',a,now,f);h.from=a;h.at=now;return h.b}
  if(a<h.from){const old=await range(get,s,'1h',a,h.b[0][0]-1,f);h.b=old.concat(h.b);h.from=a}
  if(now-h.at>900){const l=h.b[h.b.length-1][0],z=await range(get,s,'1h',l,now,f);if(z.length)h.b=h.b.filter(k=>k[0]<z[0][0]).concat(z);h.at=now}
  return h.b};
 const p=h.q.then(work);h.q=p.catch(()=>{});return p}
function fold(a,iv,d){const out=[];let q=null;for(const k of a){const o=at(iv,k[0]);if(!q||q[0]!==o)out.push(q=[o,+k[1],+k[2],+k[3],+k[4],+k[5],next(iv,o)-1,+k[7]]);else{q[2]=Math.max(q[2],+k[2]);q[3]=Math.min(q[3],+k[3]);q[4]=+k[4];q[5]+=+k[5];q[7]+=+k[7]}}
 return out.map(k=>[k[0],k[1].toFixed(d),k[2].toFixed(d),k[3].toFixed(d),k[4].toFixed(d),String(k[5]),k[6],String(k[7])])}

/* последните L свещи (или L след startTime). o = '&startTime=…' и/или '&endTime=…'; f = друг адрес на фючърсите (за проби).
   По-малко от L значи, че по-стари няма */
async function klines(get,s,iv,L,o,f){f=f||F;const p=k=>{const m=new RegExp(k+'=(\\d+)').exec(o||'');return m?+m[1]:null},st=p('startTime'),en=Math.min(p('endTime')==null?Infinity:p('endTime'),Date.now()),ms=MS[iv];
 if(ms){if(st!=null)return(await range(get,s,iv,st,ahead(ms,st,L,en),f)).slice(0,L);return(await range(get,s,iv,back(ms,en,L,FROM[s]),en,f)).slice(-L)}
 if(!BIG[iv])throw Error('NOTF '+iv);
 const a=at(iv,st!=null?st:Math.max(FROM[s],en-(Math.ceil(L*1.5)+4)*BIG[iv])),H=await hours(get,s,Math.max(FROM[s],a),f),r=fold(H.filter(k=>k[0]>=a&&k[0]<=en),iv,DP[s]).filter(k=>st==null||k[0]>=st);
 return st!=null?r.slice(0,L):r.slice(-L)}
const S={DP,SYMS:Object.keys(DP),has,conv,rate,closed,klines,at,next,day:t=>tday(t)*DAY};
if(typeof module==='object'&&module.exports)module.exports=S;else g.Spot=S;
})(typeof self!=='undefined'?self:globalThis);
