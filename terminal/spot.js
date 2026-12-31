/* Спот цени за металите в долари, като при брокерите (OANDA, MetaTrader).
   Договорът на Binance (XAUUSDT) се търгува с няколко долара над спот цената и е в USDT, а не в долари.
   Индексът на същия договор се смята от спот цените на метала, затова: спот = индекс / (USDC към USDT) * (USDC към долар).
   Обемът е от договора, защото спот пазарът няма общ обем. Свещите излизат във вида на Binance: [начало, О, В, Н, З, обем, край, оборот].
   Ползва се от графиката (app.js), от кода на Pine (pine-worker.js) и от двигателя на индикатора на клуба (engine.js), за да смятат по едни и същи свещи.
   Петролът, газът и медта не са тук: индексът им е от друг месец и не съвпада с OANDA. */
(function(g){'use strict';
const DP={XAUUSDT:2,XAGUSDT:3,XPTUSDT:2,XPDUSDT:2},USDC=.9999,
 F='https://fapi.binance.com/fapi/v1/',R=['https://api.binance.com/api/v3/','https://data-api.binance.vision/api/v3/'],MAX=1000;
const has=s=>Object.prototype.hasOwnProperty.call(DP,s),conv=(s,i,r)=>+(i*USDC/r).toFixed(DP[s]);
/* get(адрес) връща готовия JSON или хвърля грешка; курсът има и втори адрес, ако първият не отговаря */
const rget=(get,q)=>get(R[0]+q).catch(()=>get(R[1]+q));
const rate=get=>rget(get,'ticker/price?symbol=USDCUSDT').then(j=>+j.price);
async function rates(get,iv,L,o){const u='klines?symbol=USDCUSDT&interval='+iv+'&limit=',a=await rget(get,u+Math.min(L,MAX)+o);
 if(L<=MAX||a.length<MAX)return a;
 if(/startTime/.test(o))return a.concat(await rget(get,u+Math.min(L-MAX,MAX)+'&startTime='+(a[a.length-1][0]+1)));
 return(await rget(get,u+Math.min(L-MAX,MAX)+'&endTime='+(a[0][0]-1))).concat(a)}
/* o = '&startTime=…' и/или '&endTime=…'; f = друг адрес на фючърсите (за проби) */
async function klines(get,s,iv,L,o,f){o=o||'';f=f||F;const q='&interval='+iv+'&limit='+L+o,
  [I,V,K]=await Promise.all([get(f+'indexPriceKlines?pair='+s+q),get(f+'klines?symbol='+s+q),rates(get,iv,L,o)]);
 if(!I.length)return[];if(!K.length)throw Error('NET');
 const v=new Map(V.map(k=>[+k[0],k])),d=DP[s],out=[];let j=0;
 for(const k of I){const t=+k[0];while(j+1<K.length&&+K[j+1][0]<=t)j++;
  /* курсът е от същата свещ; ако още няма такава, важи последният известен */
  const same=+K[j][0]===t,before=+K[j][0]<t,ro=same||!before?+K[j][1]:+K[j][4],rc=same||before?+K[j][4]:+K[j][1],rm=(ro+rc)/2,x=(p,r)=>p*USDC/r,
   O=x(+k[1],ro),C=x(+k[4],rc),H=Math.max(x(+k[2],rm),O,C),N=Math.min(x(+k[3],rm),O,C),w=v.get(t);
  out.push([t,O.toFixed(d),H.toFixed(d),N.toFixed(d),C.toFixed(d),w?w[5]:'0',+k[6],w?w[7]:'0'])}
 return out}
const S={DP,SYMS:Object.keys(DP),has,conv,rate,klines};
if(typeof module==='object'&&module.exports)module.exports=S;else g.Spot=S;
})(typeof self!=='undefined'?self:globalThis);
