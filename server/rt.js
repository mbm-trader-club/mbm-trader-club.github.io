/* Наша среда за индикатори на сървъра на MBM TRADERS CLUB.
   Написана наново по документацията на Pine (без чужд код): числа и na, текст и часове, цветове,
   ta-функции върху масиви, свещи от друг таймфрейм (request.security) и рисунки във формата на терминала.
   Зарежда се в отделен контекст заедно с частния файл на индикатора; той вика rt.* и връща готовия резултат. */
'use strict';
var rt=(()=>{
const NA=NaN,na=x=>x===null||x===undefined||(typeof x==='number'&&x!==x),nz=(x,d)=>na(x)?(d===undefined?0:d):x;
const DAY=864e5;

/* ---------- таймфреймове (низовете на Pine: "15", "60", "D", "2W", "M") ---------- */
const norm=t=>{t=String(t).toUpperCase();return/^[SDWM]$/.test(t)?'1'+t:t};
// timeframe.in_seconds: месецът е 2628003 сек, както в Pine
const tfSec=t=>{t=norm(t);const n=parseInt(t)||1;return/S$/.test(t)?n:/D$/.test(t)?n*86400:/W$/.test(t)?n*604800:/M$/.test(t)?n*2628003:n*60};
const isIntra=t=>!/[DWM]$/.test(norm(t));

/* ---------- математика ---------- */
const round=x=>na(x)?NA:Math.round(x),int=x=>na(x)?NA:Math.trunc(x);
const max=(...a)=>{let m=-Infinity;for(const x of a){if(na(x))return NA;if(x>m)m=x}return m},min=(...a)=>{let m=Infinity;for(const x of a){if(na(x))return NA;if(x<m)m=x}return m};

/* ---------- ta върху масиви (стойност на всяка свещ, като в Pine) ---------- */
const arr=n=>new Float64Array(n).fill(NA);
function sma(src,len){const n=src.length,o=arr(n);let bad=0;for(let i=0;i<n;i++){if(na(src[i]))bad++;if(i>=len&&na(src[i-len]))bad--;if(i>=len-1&&!bad){let t=0;for(let k=i-len+1;k<=i;k++)t+=src[k];o[i]=t/len}}return o}
function rma(src,len){const n=src.length,o=arr(n),a=1/len,S=sma(src,len);for(let i=0;i<n;i++){const p=i?o[i-1]:NA;o[i]=na(p)?S[i]:a*src[i]+(1-a)*p}return o}
function ema(src,len){const n=src.length,o=arr(n),a=2/(len+1),S=sma(src,len);for(let i=0;i<n;i++){const p=i?o[i-1]:NA;o[i]=na(p)?S[i]:a*src[i]+(1-a)*p}return o}
// ta.tr(handle_na): на първата свещ high-low (true) или na (false)
function tr(X,hn){const n=X.n,o=arr(n);for(let i=0;i<n;i++){const h=X.h[i],l=X.l[i];if(!i){o[i]=hn?h-l:NA;continue}const c=X.c[i-1];o[i]=Math.max(h-l,Math.abs(h-c),Math.abs(l-c))}return o}
const atr=(X,len)=>rma(tr(X,true),len);
function cum(src){const n=src.length,o=new Float64Array(n);let s=0;for(let i=0;i<n;i++){s+=nz(src[i]);o[i]=s}return o}
function highest(src,len){const n=src.length,o=arr(n);for(let i=len-1;i<n;i++){let m=-Infinity;for(let k=i-len+1;k<=i;k++)if(src[k]>m)m=src[k];o[i]=m}return o}
function lowest(src,len){const n=src.length,o=arr(n);for(let i=len-1;i<n;i++){let m=Infinity;for(let k=i-len+1;k<=i;k++)if(src[k]<m)m=src[k];o[i]=m}return o}

/* ---------- request.security: коя свещ от другия ТФ се взима на всяка свещ на графиката ----------
   по-голям ТФ, lookahead_on: свещта, в която започва свещта на графиката (с [1] в израза = последната затворена);
   по-голям ТФ, lookahead_off: последната затворена до края на свещта на графиката, на живо - текущата;
   същият ТФ: същата свещ; по-малък ТФ: lookahead_off - последната вътре в свещта, lookahead_on - първата вътре. */
function secIdx(B,X,look){const n=B.n,o=new Int32Array(n).fill(-1),bs=tfSec(B.tf),xs=tfSec(X.tf);let j=0;
 if(xs===bs){for(let i=0;i<n;i++){while(j+1<X.n&&X.t[j+1]<=B.t[i])j++;o[i]=X.t[j]<=B.t[i]?j:-1}return o}
 if(xs>bs){for(let i=0;i<n;i++){
   if(look){while(j+1<X.n&&X.t[j+1]<=B.t[i])j++;o[i]=X.n&&X.t[j]<=B.t[i]?j:-1}
   else{const live=i===n-1&&!B.conf;if(live){let k=X.n-1;while(k>0&&X.t[k]>B.t[i])k--;o[i]=X.t[k]<=B.t[i]?k:-1}else{while(j<X.n&&X.tc[j]<=B.tc[i])j++;o[i]=j-1}}}return o}
 for(let i=0;i<n;i++){
  if(look){while(j<X.n&&X.t[j]<B.t[i])j++;if(j<X.n&&X.t[j]<B.tc[i])o[i]=j;else{let k=j;while(k>0&&X.t[k-1]>=B.tc[i])k--;o[i]=k-1}}
  else{while(j<X.n&&X.t[j]<B.tc[i])j++;o[i]=j-1}}return o}
// стойността от серията s на другия ТФ, изместена с off свещи там ([1] = off 1)
const pick=(s,ix,off=0)=>{const n=ix.length,o=new Array(n);for(let i=0;i<n;i++){const j=ix[i]-off;o[i]=ix[i]<0||j<0?NA:s[j]}return o};

/* ---------- текст ---------- */
// str.tostring с формат: "#", "#.##", "0.00", "0.0#"; format.mintick; без формат до 10 знака след точката
// закръгляне по десетичния запис на числото, както го вижда човек (131310.05 → 131310.1), а не по двоичната му стойност (131310.0499999…)
const shift=(v,k)=>{const[m,e]=String(v).split('e');return Number(m+'e'+((+e||0)+k))};
const decs=v=>{const[m,e]=String(v).split('e');return Math.max(0,(m.split('.')[1]||'').length-(+e||0))};
function fmtNum(x,f){if(na(x))return'NaN';const s=String(f||'#.##########'),dot=s.indexOf('.'),fr=dot<0?'':s.slice(dot+1),mx=fr.length,mn=(fr.match(/0/g)||[]).length;
 const r=shift(Math.round(shift(Math.abs(x),mx)),-mx);let t=r.toFixed(mx);if(mx>mn){t=t.replace(new RegExp('0{0,'+(mx-mn)+'}$'),'');if(t.endsWith('.'))t=t.slice(0,-1)}return(x<0&&r!==0?'-':'')+t}
// format.mintick: до най-близкото кратно на стъпката, половинката нагоре; толкова знаци след точката, колкото има стъпката
function fmtTick(x,tick){if(na(x))return'NaN';if(!(tick>0))return fmtNum(x);const d=decs(tick),T=Math.max(1,Math.round(shift(tick,d))),q=Math.floor(shift(Math.abs(x),d)/T+0.5)*T;
 let t=String(q);if(d>0){t=t.padStart(d+1,'0');t=t.slice(0,-d)+'.'+t.slice(-d)}return(x<0&&q!==0?'-':'')+t}
function tostring(x,f,tick){if(typeof x==='string')return x;if(typeof x==='boolean')return x?'true':'false';if(f==='mintick')return fmtTick(x,tick);if(f==null&&Number.isInteger(x))return String(x);return fmtNum(x,f)}
const S={contains:(s,t)=>String(s).includes(t),startswith:(s,t)=>String(s).startsWith(t),endswith:(s,t)=>String(s).endsWith(t),pos:(s,t)=>{const i=String(s).indexOf(t);return i<0?NA:i},
 substring:(s,a,b)=>String(s).substring(a,b===undefined?undefined:b),replace_all:(s,a,b)=>String(s).split(a).join(b),split:(s,t)=>String(s).split(t),length:s=>String(s).length,upper:s=>String(s).toUpperCase(),repeat:(s,n)=>n>0?String(s).repeat(n):''};
// str.format_time: yyyy, yy, MM, dd, HH, mm, ss; часова зона IANA ("Europe/Sofia") или "UTC+2" / "GMT-03:30"
const TZ=new Map();
function parts(t,tz){const m=/^(?:UTC|GMT)?\s*([+-])(\d{1,2})(?::?(\d{2}))?$/i.exec(String(tz||'').trim());let d;
 if(!tz||/^(UTC|GMT|Etc\/UTC)$/i.test(tz))d=new Date(t);else if(m)d=new Date(t+(m[1]==='-'?-1:1)*((+m[2])*36e5+(+(m[3]||0))*6e4));
 else{let f=TZ.get(tz);if(!f){try{f=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})}catch{f=null}TZ.set(tz,f)}
  if(!f)d=new Date(t);else{const p={};for(const x of f.formatToParts(new Date(t)))p[x.type]=x.value;return{y:+p.year,M:+p.month,d:+p.day,H:+p.hour%24,m:+p.minute,s:+p.second}}}
 return{y:d.getUTCFullYear(),M:d.getUTCMonth()+1,d:d.getUTCDate(),H:d.getUTCHours(),m:d.getUTCMinutes(),s:d.getUTCSeconds()}}
function fmtTime(t,f,tz){if(na(t))return'';const p=parts(t,tz),z=(v,n)=>String(v).padStart(n,'0');
 return String(f).replace(/yyyy|yy|MM|dd|HH|mm|ss/g,k=>k==='yyyy'?z(p.y,4):k==='yy'?z(p.y%100,2):k==='MM'?z(p.M,2):k==='dd'?z(p.d,2):k==='HH'?z(p.H,2):k==='mm'?z(p.m,2):z(p.s,2))}

/* ---------- цветове: "#RRGGBBAA"; na = null ---------- */
const hx=v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0').toUpperCase();
const rgb=(r,g,b,t=0)=>'#'+hx(r)+hx(g)+hx(b)+hx(255*(100-t)/100);
const cnew=(c,t)=>{if(c==null)return null;const s=String(c).replace('#','');return'#'+s.slice(0,6).toUpperCase()+hx(255*(100-t)/100)};
// цветовете на Pine v6 (color.black в Pine е #363A45, не чисто черно)
const C={white:'#FFFFFFFF',black:'#363A45FF',aqua:'#00BCD4FF',blue:'#2962FFFF',red:'#F23645FF',green:'#089981FF',gray:'#787B86FF',yellow:'#FDD835FF',orange:'#FF9800FF',purple:'#9C27B0FF',teal:'#089981FF',silver:'#B2B5BEFF',lime:'#00E676FF',fuchsia:'#E040FBFF',maroon:'#880E4FFF',navy:'#311B92FF',olive:'#808000FF'};

/* ---------- рисунки (същият вид като в терминала: pine-draw.js) ---------- */
function draw(lim){lim=Object.assign({labels:500,lines:500,boxes:500,polylines:100,linefills:500,tables:40},lim||{});
 const L={labels:[],lines:[],boxes:[],linefills:[],polylines:[],tables:[]},live={labels:0,lines:0,boxes:0,linefills:0,polylines:0,tables:0},head={labels:0,lines:0,boxes:0,linefills:0,polylines:0,tables:0};let id=0;
 // над границата Pine изтрива най-старите
 const add=(k,o)=>{o.id=id++;o._d=false;o._k=k;L[k].push(o);live[k]++;while(live[k]>lim[k]){const a=L[k];while(a[head[k]]._d)head[k]++;a[head[k]]._d=true;live[k]--}return o};
 const del=o=>{if(o&&!o._d){o._d=true;live[o._k]--}};
 const label=(x,y,text,o={})=>add('labels',{x,y,text:text==null?'':String(text),xloc:o.xloc==='bt'?'bt':'bi',yloc:'pr',color:o.color===undefined?C.blue:o.color,style:o.style||'style_label_down',textcolor:o.textcolor===undefined?C.white:o.textcolor,size:o.size==null?'normal':o.size,textalign:o.textalign||'center',tooltip:o.tooltip||''});
 const line=(x1,y1,x2,y2,o={})=>add('lines',{x1,y1,x2,y2,xloc:o.xloc==='bt'?'bt':'bi',extend:o.extend||'none',color:o.color===undefined?C.blue:o.color,style:o.style||'style_solid',width:o.width==null?1:o.width});
 const box=(l,t,r,b,o={})=>add('boxes',{left:l,top:t,right:r,bottom:b,xloc:o.xloc==='bt'?'bt':'bi',extend:o.extend||'none',border_color:o.border_color===undefined?C.blue:o.border_color,border_width:o.border_width==null?1:o.border_width,border_style:o.border_style||'style_solid',bgcolor:o.bgcolor===undefined?C.blue:o.bgcolor,text:o.text||'',text_size:o.text_size||'auto',text_color:o.text_color===undefined?'#000000FF':o.text_color,text_halign:o.text_halign||'center',text_valign:o.text_valign||'center',text_wrap:o.text_wrap||'wrap_none'});
 const linefill=(a,b,c)=>add('linefills',{line1:a,line2:b,color:c});
 const cell0=()=>({text:'',text_color:'#000000FF',bgcolor:null,text_size:'normal',text_halign:'center',text_valign:'center',width:0,height:0,tooltip:''});
 const table=(pos,cols,rows,o={})=>add('tables',{position:pos,columns:cols,rows,bgcolor:o.bgcolor||null,frame_color:o.frame_color||null,frame_width:o.frame_width||0,border_color:o.border_color||null,border_width:o.border_width||0,cells:Array.from({length:rows},()=>Array(cols).fill(null)),merges:[]});
 // клетка, която никога не е писана, остава null (не се рисува и редът ѝ няма височина); запис в слята клетка отива в главната ѝ клетка
 const cell=(t,c,r,text,o={})=>{if(!t||!(c>=0&&c<t.columns&&r>=0&&r<t.rows))return;for(let k=0;k<t.columns*t.rows;k++){const y=t.cells[r][c];if(!y||!y._merged||!y._merge_parent)break;[c,r]=y._merge_parent}
  const x=t.cells[r][c]||cell0();t.cells[r][c]=x;Object.assign(x,cell0(),{text:text==null?'':String(text)},x._merged?{_merged:x._merged,_merge_parent:x._merge_parent}:{});for(const k of['text_color','bgcolor','text_size','text_halign','text_valign','width','height','tooltip'])if(o[k]!==undefined)x[k]=o[k]};
 const merge=(t,c0,r0,c1,r1)=>{if(!t)return;t.merges.push({startCol:c0,startRow:r0,endCol:c1,endRow:r1});for(let r=r0;r<=r1&&r<t.rows;r++)for(let c=c0;c<=c1&&c<t.columns;c++)if(r!==r0||c!==c0){const x=t.cells[r][c]||cell0();x._merged=true;x._merge_parent=[c0,r0];t.cells[r][c]=x}};
 const clean=o=>{const r={};for(const k in o)if(k[0]!=='_'&&k!=='id')r[k]=o[k];return r};
 const out=()=>{const r={};for(const k in L)r[k]=L[k].filter(o=>!o._d&&(k!=='linefills'||!o.line1._d&&!o.line2._d)).map(o=>k==='linefills'?{line1:clean(o.line1),line2:clean(o.line2),color:o.color}:clean(o));
  return r};
 return{label,line,box,linefill,table,cell,merge,del,out,count:k=>live[k]}}

/* ---------- входни настройки: стойностите от терминала, проверени по описанието ---------- */
function inputs(defs,u){u=u&&typeof u==='object'?u:{};const v={};
 for(const d of defs){const k=d.name||d.title||d.id;let x=k in u?u[k]:d.id in u?u[d.id]:d.defval;
  if(d.type==='bool')x=typeof x==='boolean'?x:d.defval;
  else if(d.type==='int'||d.type==='float'){x=Number(x);if(!isFinite(x))x=d.defval;if(d.type==='int')x=Math.round(x);if(d.minval!=null&&x<d.minval)x=d.minval;if(d.maxval!=null&&x>d.maxval)x=d.maxval}
  else{x=typeof x==='string'?x.slice(0,200):d.defval;if(d.options&&!d.options.includes(x))x=d.defval;if(d.type==='timeframe'&&x!==''&&!/^(\d{1,4}[SDWM]?|[SDWM])$/i.test(x))x=d.defval}
  v[d.varId||d.id]=x}return v}

return{NA,na,nz,DAY,norm,tfSec,isIntra,round,int,max,min,sma,rma,ema,tr,atr,cum,highest,lowest,secIdx,pick,tostring,fmtTick,fmtNum,S,fmtTime,rgb,cnew,C,draw,inputs};
})();
