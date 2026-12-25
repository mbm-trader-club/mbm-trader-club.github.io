// Пуска код на Pine отделно от страницата, за да не я забавя и да няма достъп до нея.
let logs=[];
console.log=(...a)=>{logs.push(a.join(' '));if(logs.length>40)logs.shift()};
importScripts('lib/pinets.min.browser.js');
const num=v=>typeof v==='number'&&isFinite(v)?v:null;
onmessage=async({data:m})=>{
 logs=[];const t0=performance.now();
 try{
  const ind=new PineTSLib.Indicator(m.code,m.inputs||{});
  let inputs=[];try{inputs=ind.getInputsMeta()}catch{}
  const p=new PineTSLib.PineTS(m.bars,m.sym,m.tf);p.setMaxLoops&&p.setMaxLoops(5e6);
  const r=await p.run(ind),plots=[],dr={};
  for(const k in r.plots){const q=r.plots[k],o=q.options||{},d=q.data||[];
   if(k.startsWith('__')){dr[k.replace(/_/g,'')]=((d[d.length-1]||{}).value||[]).filter(x=>x&&!x._deleted);continue}
   const v=new Array(d.length),c=new Array(d.length),e=/^(shape|char)$/.test(o.style)?new Array(d.length):null;
   for(let i=0;i<d.length;i++){const x=d[i]||{};v[i]=Array.isArray(x.value)?x.value.map(num):typeof x.value==='boolean'?x.value:num(x.value);c[i]=x.options&&'color' in x.options?(typeof x.options.color==='string'?x.options.color:'na'):null;if(e)e[i]=x.options&&x.value?{t:x.options.text,ch:x.options.char,s:x.options.shape,l:x.options.location,z:x.options.size,tc:x.options.textcolor}:null}
   plots.push({k,title:q.title||'',o:JSON.parse(JSON.stringify(o)),v,c,e})}
  let st=null;const s=r.strategy;
  if(s&&s.closedtrades&&ind.getDeclarationType()==='strategy'){const w=s.closedtrades.filter(t=>t.profit>0).length,f=t=>({a:t.entry_bar_index,b:t.exit_bar_index,s:t.size,p:t.profit,ea:t.entry_price,eb:t.exit_price});st={n:s.closedtrades.length,w,net:s.netprofit,gp:s.grossprofit,gl:s.grossloss,cap:s.initial_capital,dd:s.max_drawdown,open:(s.opentrades||[]).length,trades:[...s.closedtrades,...(s.opentrades||[])].slice(-500).map(f)}}
  let i=r.indicator||{};if(!i.title){const q=(m.code.replace(/^\s*\/\/.*$/gm,'').match(/\b(?:strategy|indicator)\s*\([\s\S]*?\n(?=\S)/)||[''])[0],g=k=>(q.match(new RegExp('\\b'+k+'\\s*=\\s*["\']([^"\']+)'))||[])[1];i={title:g('title')||(q.match(/\(\s*["']([^"']+)/)||[])[1],shorttitle:g('shorttitle'),overlay:/overlay\s*=\s*true/.test(q),precision:+(q.match(/precision\s*=\s*(\d+)/)||[])[1]}}
  postMessage({id:m.id,seq:m.seq,ok:true,ms:Math.round(performance.now()-t0),t0:m.bars[0]&&m.bars[0].openTime,n:m.bars.length,meta:{title:i.title,short:i.shorttitle,overlay:!!i.overlay,precision:i.precision},plots,dr:JSON.parse(JSON.stringify(dr)),inputs:JSON.parse(JSON.stringify(inputs)),st,logs,warn:(r.warnings||[]).slice(0,10).map(w=>String(w.message||w))});
 }catch(e){postMessage({id:m.id,seq:m.seq,ok:false,err:String(e&&e.message||e),logs})}
};
