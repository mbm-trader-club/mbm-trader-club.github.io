'use strict';
/* Инструменти за чертане на терминала: групи за менюто и фигурите за KLineChart. */
const DrawTools=(()=>{
let H;
/* ---------- икони ---------- */
const f1=v=>+v.toFixed(2),dot=(x,y,r=1.8)=>`M${f1(x-r)} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0-${2*r} 0`;
const sg=(x1,y1,x2,y2,a=1,b=1)=>{const l=Math.hypot(x2-x1,y2-y1),u=(x2-x1)/l,v=(y2-y1)/l,p=a?1.8:0,q=b?1.8:0;return`M${f1(x1+u*p)} ${f1(y1+v*p)}L${f1(x2-u*q)} ${f1(y2-v*q)}`+(a?dot(x1,y1):'')+(b?dot(x2,y2):'')};
const zz=(...p)=>'M'+p.reduce((s,v,i)=>s+(i?(i%2?' ':'L'):'')+v,'');
const FORK='M7 6h14M7 18h14M7 6v12';
/* [име, надпис, икона, брой щраквания] */
const GROUPS=[
['line','Линии',[
 ['segment','Тренд линия',sg(5,19,19,5),2,'Alt+T'],['rayLine','Лъч',sg(5,19,12,12)+'M13.3 10.7 21 3',2],['straightLine','Безкрайна линия','M3 21l4.7-4.7M10.3 13.7l3.4-3.4M16.3 7.7 21 3'+dot(9,15)+dot(15,9),2],
 ['mInfo','Инфо линия: разлика, време, ъгъл',sg(4,20,14,10)+'M18 4v.01M18 8v5',2],['mAngle','Ъгъл на тренда',sg(4,20,18,5,1,0)+'M6 20h14M14.5 20a9 9 0 0 0-3.2-7',2],['mArrow','Стрелка',sg(5,19,20,4,1,0)+'M12 4h8v8',2],
 ['horizontalStraightLine','Хоризонтално ниво','M3 12h7.2M13.8 12H21'+dot(12,12),1,'Alt+H'],['mHRay','Хоризонтален лъч','M6.8 12H21'+dot(5,12),1],['verticalStraightLine','Вертикална линия','M12 3v7.2M12 13.8V21'+dot(12,12),1,'Alt+V'],['mCross','Кръстосани линии','M12 3v7.2M12 13.8V21M3 12h7.2M13.8 12H21'+dot(12,12),1]]],
['chan','Канали и вили',[
 ['mChan','Успореден канал',sg(4,14,14,4)+'M9 21 20 10',3],['priceChannelLine','Безкраен канал','M2 14 14 2M6 18 18 6M10 22 22 10',3],['mRegr','Регресионен канал','M3 12 19 3M5 21l16-9M4 17l3-4 3 2 3-5 3 1 4-4',2],['mFlat','Плосък връх или дъно','M4 9 20 4v14H4z',3],['mDisj','Разтварящ се канал','M4 9 20 4v16L4 15z',3],
 '-Вили',['mPitch','Вила на Андрюс','M3 12h18'+FORK,3],['mSchiff','Вила на Шиф','M3 16l4-4h14'+FORK,3],['mSchiffM','Изменена вила на Шиф','M12 12h9M3 16l9-4'+FORK,3],['mPitchfan','Ветрило от вила','M3 12 21 3M3 12l18-5M3 12h18M3 12l18 5M3 12l18 9',3]]],
['fib','Фибоначи и Ган',[
 ['mFib','Фибоначи корекция','M3 5h18M3 10h18M3 14h18M3 19h18M6 19 18 5',2,'Alt+F'],['fibonacciLine','Фибоначи през цялата графика','M2 4h20M2 9h20M2 12h20M2 15h20M2 20h20',2],['mFibExt','Фибоначи разширение по тренда',zz(3,18,8,8,12,14)+'M15 4h6M15 9h6M15 14h6',3],['mFibChan','Фибоначи канал','M3 12 13 3M5 18 19 5M10 21l11-10',3],['mFibTime','Фибоначи времеви зони','M3 4v16M6 4v16M11 4v16M20 4v16',2],['mFibTimeExt','Фибоначи време по тренда',zz(2,19,6,9,9,14)+'M13 4v16M17 4v16M21 4v16',3],
 ['mFibFan','Фибоначи ветрило','M4 20V4M4 20 11 4M4 20 20 4M4 20l16-7M4 20h16',2],['mFibCirc','Фибоначи кръгове',dot(12,12,3)+dot(12,12,6)+dot(12,12,9),2],['mFibArc','Фибоначи дъги','M3 6a9 9 0 0 0 18 0M6 6a6 6 0 0 0 12 0M9 6a3 3 0 0 0 6 0M3 6h18',2],['mFibSpiral','Фибоначи спирала','M12 13a2 2 0 0 0 1-3 4 4 0 0 0-6 1 6 6 0 0 0 5 8 8 8 0 0 0 9-8 9 9 0 0 0-9-8',2],['mFibWedge','Фибоначи клин','M4 20 21 10M4 20 9 3M10 16.5a7 7 0 0 0-4-3.3M16 13a14 14 0 0 0-8.300-6.500',3],
 '-Ган',['mGannBox','Кутия на Ган','M4 4h16v16H4zM4 9h16M4 14h16M9 4v16M14 4v16',2],['mGannSq','Квадрат на Ган','M4 4h16v16H4zM4 20 20 4M4 20 12 4M4 20l16-8M4 12a8 8 0 0 1 8 8',2],['mGannFan','Ветрило на Ган','M4 20 20 4M4 20 8 4M4 20 14 4M4 20l16-4M4 20l16-10',2]]],
['pat','Фигури и вълни',[
 ['mXABCD','Хармоничен XABCD','M3 19 8 5l4 9 4-6 5 12M3 19l9-5M12 14l9 6',5],['mCypher','Модел Cypher','M3 19 8 8l4 6 5-10 4 14M3 19l9-5M12 14l9 4',5],['mABCD','Модел ABCD',zz(4,18,9,6,14,13,20,4),4],['mHS','Глава и рамене','M2 19 6 11l3 5 3-12 3 12 3-5 4 8',7],['mTriPat','Триъгълник (модел)','M3 5 21 12 3 20M5 18 8 7l4 8 4-5',4],['mThree','Три вълни (три драйва)',zz(2,20,6,12,8,15,12,8,14,12,18,4,22,12),7],
 '-Вълни на Елиът',['mE5','Импулс 1-2-3-4-5',zz(2,20,6,13,8,17,14,6,16,11,21,3),6],['mE3','Корекция A-B-C',zz(3,5,9,16,14,9,21,20),4],['mETri','Триъгълник A-B-C-D-E',zz(2,12,5,3,9,19,13,6,17,16,21,9),6],['mEW','Двойна комбинация W-X-Y',zz(3,5,9,15,14,8,21,19),4],['mEWZ','Тройна комбинация W-X-Y-X-Z',zz(2,4,6,13,9,8,13,17,16,12,21,21),6],
 '-Цикли',['mCycle','Циклични линии','M4 4v16M9 4v16M14 4v16M19 4v16',2],['mTimeCyc','Времеви цикли','M2 17a5 5 0 0 1 10 0M12 17a5 5 0 0 1 10 0M2 17h20',2],['mSine','Синусоида','M2 12c2.500-9 5-9 6.700 0s4.200 9 6.700 0 4.200-9 6.600 0',2]]],
['pos','Позиции и мерене',[
 ['mLong','Дълга позиция (лонг)','M4 4h16v9H4zM4 13h16v6H4zM12 10V6M10 8l2-2 2 2',1],['mShort','Къса позиция (шорт)','M4 5h16v6H4zM4 11h16v9H4zM12 14v4M10 16l2 2 2-2',1],['mPos','Позиция по точки: вход, цел, стоп','M4 4h16v7H4zM4 13h16v7H4z',3],['mFore','Прогноза за движение',sg(4,19,13,10,1,0)+'M15 8l1-1M18 5l2-2M14 3h6v6',2],['mBarsP','Копирай движение от миналото','M5 6v12M3 9h4v6H3zM12 3v14M10 6h4v7h-4zM19 8v13M17 11h4v6h-4z',3],
 '-Мерене',['mRuler','Цена и време','M3 16 16 3l5 5L8 21zM8 11l2 2M11 8l2 2M14 5l2 2',2],['mPRange','Ценови диапазон','M4 4h16M4 20h16M12 7v10M9.500 9.500 12 7l2.500 2.500M9.500 14.500 12 17l2.500-2.500',2],['mDRange','Времеви диапазон','M4 4v16M20 4v16M7 12h10M9.500 9.500 7 12l2.500 2.500M14.500 9.500 17 12l-2.500 2.500',2],
 '-Обем',['mVwap','VWAP от избрана свещ',dot(4,17)+'M6 16c4-2 5-9 9-9s4 3 6 2',1],['mVP','Профил на обема за участък','M4 3v18M4 5h6M4 9h11M4 13h16M4 17h8',2]]],
['shape','Форми и четка',[
 ['brush','Четка','M4 20c4 0 3-5 7-9l6-7 3 3-7 6c-4 4-5 7-9 7z',0],['mMark','Маркер','M4 21h8M9 15l8-11 4 3-8 11-4 1zM9 15l4 3',0],['mPath','Начупена линия със стрелка',zz(3,19,9,8,14,15,20,5)+'M15 6l5-1 1 5',99],['mPoly','Многоъгълник','M4 9l8-6 8 7-4 10H7z',99],
 '-Форми',['mRect','Правоъгълник, зона','M4 7h16v10H4z',2],['mRotRect','Завъртян правоъгълник','M9 3 21 12l-6 9L3 12z',3],['mCircle','Кръг',dot(12,12,8),2],['mEll','Елипса','M3 12a9 5.500 0 1 0 18 0 9 5.500 0 1 0-18 0',2],['mTri','Триъгълник','M12 4 21 20H3z',3],['mArc','Дъга','M4 18a9 9 0 0 1 16 0z',3],['mCurve','Крива','M4 19C6 6 14 4 20 5',3],['mCurve2','Двойна крива','M4 19C6 2 17 22 20 5',4]]],
['text','Текст и знаци',[
 ['mText','Текст','M5 6V4h14v2M12 4v16M9 20h6',1],['mNote','Текст с фон','M4 4h16v13H4zM8 8h8M12 8v6',1],['mCall','Балон с текст','M4 4h16v11h-8l-5 5v-5H4z',2],['mPLabel','Етикет с цена','M3 5h18v9h-7l-2 4-2-4H3z',1],['mPNote','Цена с линия',sg(4,20,11,12,1,0)+'M11 5h10v7H11z',2],['mFlag','Флаг','M6 21V4h12l-3 4 3 4H6',1],['mUp','Знак нагоре','M12 4l7 8h-4v8H9v-8H5z',1],['mDn','Знак надолу','M12 20l7-8h-4V4H9v8H5z',1],
 '-Икони',['mEmoji','Икона','',1]]]];
const EMO=['🐂','🐻','🚀','🎯','✅','❌','⚠️','🔥','💰','💎','📈','📉','⭐','👀','🛑','⏰','💡','🔔','🏆','🤔','👍','👎','😀','😱'];
const ALL=new Map(GROUPS.flatMap(g=>g[2].filter(t=>t.map&&typeof t!=='string').map(t=>[t[0],{n:t[0],l:t[1],d:t[2],k:t[3],s:t[4],g:g[0]}])));
/* ---------- помощни ---------- */
const FC={0:'#a9b0bf',.236:'#f0405c',.25:'#ff9f43',.382:'#ff9f43',.5:'#ffd43b',.618:'#22ab94',.75:'#41c7d9',.786:'#41c7d9',1:'#a9b0bf',1.272:'#8fb0ff',1.618:'#4d7bff',2:'#c58bff',2.618:'#f0405c',3.618:'#c58bff',4.236:'#ff9f43'};
const LVD={mFib:[0,.236,.382,.5,.618,.786,1,1.272,1.618],mFibExt:[0,.236,.382,.5,.618,.786,1,1.272,1.618,2.618],mFibChan:[0,.236,.382,.5,.618,.786,1,1.618]};
const LV=o=>(o.extendData&&o.extendData.lv)||LVD[o.name],lc=(v,k)=>FC[v]||k,num=v=>String(v).replace('.',','),r3=(a,b)=>num((Math.abs(a)/(Math.abs(b)||1e-9)).toFixed(3));
const ink=k=>/^#(ffffff|ffd43b|ff9f43)$/i.test(k)?'#000':'#fff',thin=w=>({size:Math.max(1,w-1)}),D1={size:1,style:'dashed',dashedValue:[4,4]};
const ln=(c,styles,ignoreEvent)=>({type:'line',attrs:{coordinates:c},styles,ignoreEvent}),lns=(a,styles,ignoreEvent)=>a.length?{type:'line',attrs:a.map(coordinates=>({coordinates})),styles,ignoreEvent}:null;
const pf=(c,color,ignoreEvent=true)=>({type:'polygon',attrs:{coordinates:c},styles:{style:'fill',color},ignoreEvent}),pg=c=>({type:'polygon',attrs:{coordinates:c}});
const tx=(x,y,text,q={})=>({type:'mTxt',ignoreEvent:!q.ev,attrs:{x,y,text,al:q.al||'center',ba:q.ba||'middle',size:q.s||13,k:q.k||'#fff',bg:q.bg,b:q.b}});
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),box=(a,b)=>[a,{x:b.x,y:a.y},b,{x:a.x,y:b.y}];
const far=(a,b,W,h)=>{const l=dist(a,b)||1,r=(Math.hypot(a.x,a.y)+W+h)*1.5;return{x:a.x+(b.x-a.x)/l*r,y:a.y+(b.y-a.y)/l*r}};
const head=(a,b,k,r=13)=>{const q=Math.atan2(b.y-a.y,b.x-a.x),p=t=>({x:b.x-r*Math.cos(q+t),y:b.y-r*Math.sin(q+t)});return pf([b,p(.42),p(-.42)],k)};
const arc=(o,rx,ry,a,b,n=48)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return{x:o.x+rx*Math.cos(t),y:o.y+ry*Math.sin(t)}});
const dur=ms=>{let m=Math.round(Math.abs(ms)/6e4);const d=Math.floor(m/1440),h=Math.floor(m%1440/60);m%=60;return[d&&d+(d===1?' ден':' дни'),h&&h+' ч',!d&&m&&m+' мин'].filter(Boolean).join(' ')||'0 мин'};
const cnt=n=>n+(n===1?' свещ':' свещи'),TS=[13,16,20,28];
const diff=p=>{const d=p[1].value-p[0].value;return(d>0?'+':d<0?'−':'')+H.fx(Math.abs(d))+' ('+H.pct(d/p[0].value*100)+')'};
const tags=(c,n,k)=>c.map((q,i)=>{if(!n[i])return null;const a=c[i-1]||c[i+1],up=!a||q.y<=a.y;return tx(q.x,q.y+(up?-9:9),n[i],{ba:up?'bottom':'top',bg:k,k:ink(k)})});
const ratio=(a,b,t,k)=>[ln([a,b],D1),tx((a.x+b.x)/2,(a.y+b.y)/2,t,{s:12,bg:'#1d2029',k:'#fff'})];
const cache=new Map();
function T(name,steps,min,fn,x={}){klinecharts.registerOverlay({name,totalStep:steps+1,needDefaultPointFigure:true,needDefaultXAxisFigure:true,needDefaultYAxisFigure:true,createPointFigures:a=>{const c=a.coordinates,o=a.overlay;if(!c.length)return[];if(c.length<min)return c.length>1?[ln(c)]:[];const s=(o.styles&&o.styles.line)||{},xa=a.xAxis,ya=a.yAxis;
  return[fn({c,o,p:o.points,k:s.color||'#4d7bff',w:s.size||2,W:a.bounding.width,h:a.bounding.height,X:i=>xa.convertToPixel(i),Y:v=>ya.convertToPixel(v),I:q=>Math.round(xa.convertFromPixel(q.x)),D:()=>a.chart.getDataList()})].flat(9).filter(Boolean)},...x})}
/* обхват от свещи между две точки */
const span=({c,I,D})=>{const d=D();let i=I(c[0]),j=I(c[1]);if(i>j)[i,j]=[j,i];return[Math.max(0,i),Math.min(d.length-1,j),d]};

function register(h){H=h;let m2;
klinecharts.registerFigure({name:'mTxt',checkEventOn:(p,a)=>{const r=a._r;return!!r&&p.x>=r[0]&&p.x<=r[0]+r[2]&&p.y>=r[1]&&p.y<=r[1]+r[3]},draw:(g,a)=>{const L=String(a.text).split('\n'),f=(a.b?'700 ':'600 ')+a.size+'px "Sofia Sans",system-ui,"Segoe UI",sans-serif,"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji"',lh=Math.round(a.size*1.25),px=a.bg?7:2,py=a.bg?4:1;g.save();g.font=f;g.setLineDash([]);const w=Math.max(...L.map(t=>g.measureText(t).width))+px*2,ht=lh*L.length+py*2,x=a.al==='left'?a.x:a.al==='right'?a.x-w:a.x-w/2,y=a.ba==='top'?a.y:a.ba==='bottom'?a.y-ht:a.y-ht/2;a._r=[x,y,w,ht];
 if(a.bg){g.fillStyle=a.bg;g.beginPath();g.roundRect(x,y,w,ht,4);g.fill()}g.fillStyle=a.k;g.textBaseline='middle';g.textAlign='left';L.forEach((t,i)=>g.fillText(t,x+px,y+py+lh*(i+.5)+1));g.restore()}});

/* --- линии --- */
T('mArrow',2,2,({c,k})=>[ln(c),head(c[0],c[1],k)]);
T('mInfo',2,2,({c,p,k,I})=>{const[a,b]=c,g=Math.atan2(a.y-b.y,b.x-a.x)*180/Math.PI,n=Math.abs(I(b)-I(a)),r=b.x>=a.x;return[ln(c),tx(b.x+(r?12:-12),b.y,diff(p)+'\n'+cnt(n)+', '+dur((p[1].timestamp||0)-(p[0].timestamp||0))+'\nЪгъл '+num(g.toFixed(1))+'°',{al:r?'left':'right',bg:'#1d2029'})]});
T('mAngle',2,2,({c,k})=>{const[a,b]=c,g=Math.atan2(b.y-a.y,b.x-a.x),r=Math.min(44,dist(a,b));return[ln(c),ln([a,{x:a.x+Math.max(60,r*1.6),y:a.y}],D1),ln(arc(a,r,r,0,g,20),{size:1}),tx(a.x+r+10,a.y+(g<0?12:-12),num((-g*180/Math.PI).toFixed(1))+'°',{al:'left',k})]});
T('mHRay',1,1,({c,p,W,k})=>[ln([c[0],{x:Math.max(W,c[0].x+20),y:c[0].y}]),tx(c[0].x,c[0].y-3,H.fx(p[0].value),{al:'left',ba:'bottom',s:12,k})]);
T('mCross',1,1,({c,W,h})=>[ln([{x:0,y:c[0].y},{x:W,y:c[0].y}]),ln([{x:c[0].x,y:0},{x:c[0].x,y:h}])]);

/* --- канали --- */
T('mChan',3,3,({c,k})=>{const[a,b,q]=c,y=b.x===a.x?a.y:a.y+(b.y-a.y)*(q.x-a.x)/(b.x-a.x),d=q.y-y,s=(p,t)=>({x:p.x,y:p.y+d*t});return[pf([a,b,s(b,1),s(a,1)],k+'1f'),ln([a,b]),ln([s(a,1),s(b,1)]),ln([s(a,.5),s(b,.5)],D1)]});
T('mFlat',3,3,({c,k})=>{const[a,b,q]=c,A={x:a.x,y:q.y},B={x:b.x,y:q.y};return[pf([a,b,B,A],k+'1f'),ln([a,b]),ln([A,B])]});
T('mDisj',3,3,({c,k})=>{const[a,b,q]=c,B={x:b.x,y:q.y},A={x:a.x,y:q.y+(b.y-a.y)};return[pf([a,b,B,A],k+'1f'),ln([a,b]),ln([A,B])]});
T('mRegr',2,2,z=>{const{c,k,w,X,Y}=z,[i,j,d]=span(z),n=j-i+1;if(n<3)return ln(c,D1);let sx=0,sy=0,sxx=0,sxy=0,syy=0;for(let t=0;t<n;t++){const v=d[i+t].close;sx+=t;sy+=v;sxx+=t*t;sxy+=t*v;syy+=v*v}const m=(n*sxy-sx*sy)/(n*sxx-sx*sx),b=(sy-m*sx)/n;let e=0;for(let t=0;t<n;t++)e+=(d[i+t].close-b-m*t)**2;const s=2*Math.sqrt(e/n),r=(n*sxy-sx*sy)/(Math.sqrt((n*sxx-sx*sx)*(n*syy-sy*sy))||1),x0=X(i),x1=X(j),L=o=>[{x:x0,y:Y(b+o)},{x:x1,y:Y(b+m*(n-1)+o)}],u=L(s),l=L(-s);
 return[pf([...u,l[1],l[0]],k+'1f'),ln(u),ln(l),ln(L(0),{...D1,size:w}),tx(x0,Math.max(l[0].y,u[0].y)+6,'R '+num(r.toFixed(2)),{al:'left',ba:'top',s:12,k})]});
const fork=(name,org)=>T(name,3,3,({c,k,w,W,h})=>{const a=org(c),m=mid(c[1],c[2]),at=t=>({x:m.x+(c[1].x-m.x)*t,y:m.y+(c[1].y-m.y)*t}),R=q=>far(q,{x:q.x+m.x-a.x,y:q.y+m.y-a.y},W,h);return[pf([at(1),R(at(1)),R(at(-1)),at(-1)],k+'12'),a===c[0]?null:ln([c[0],c[1]],D1),ln([c[1],c[2]],thin(w)),ln([a,far(a,m,W,h)]),lns([1,-1].map(t=>[at(t),R(at(t))])),lns([.5,-.5].map(t=>[at(t),R(at(t))]),{size:1,color:k+'99'})]});
fork('mPitch',c=>c[0]);fork('mSchiff',c=>({x:c[0].x,y:(c[0].y+c[1].y)/2}));fork('mSchiffM',c=>mid(c[0],c[1]));
T('mPitchfan',3,3,({c,k,w,W,h})=>{const[a,b,q]=c;return[pf([a,far(a,b,W,h),far(a,q,W,h)],k+'12'),ln([b,q],thin(w)),ln([a,far(a,mid(b,q),W,h)]),lns([b,q].map(e=>[a,far(a,e,W,h)])),lns([.25,.75].map(t=>[a,far(a,lerp(b,q,t),W,h)]),{size:1,color:k+'99'})]});

/* --- Фибоначи --- */
const levels=(L,y,v,x0,x1,k,w)=>{const s=[...L].sort((a,b)=>a-b);return[...s.slice(1).map((t,i)=>pf([{x:x0,y:y(s[i])},{x:x1,y:y(s[i])},{x:x1,y:y(t)},{x:x0,y:y(t)}],lc(t,k)+'14')),...s.map(t=>ln([{x:x0,y:y(t)},{x:x1,y:y(t)}],{color:lc(t,k),size:Math.max(1,w-1),style:'solid'})),...s.map(t=>tx(x0-4,y(t),num(t)+' ('+H.fx(v(t))+')',{al:x0>150?'right':'left',ba:x0>150?'middle':'bottom',s:12,k:lc(t,k)}))]};
T('mFib',2,2,({c,p,o,k,w})=>{const[a,b]=c;return[levels(LV(o),t=>b.y+(a.y-b.y)*t,t=>p[1].value+(p[0].value-p[1].value)*t,Math.min(a.x,b.x),Math.max(a.x,b.x,Math.min(a.x,b.x)+40),k,w),ln(c,D1)]});
T('mFibExt',3,3,({c,p,o,k,w})=>{const[a,b,q]=c,x1=q.x+Math.max(Math.abs(b.x-a.x),120);return[levels(LV(o),t=>q.y+(b.y-a.y)*t,t=>p[2].value+(p[1].value-p[0].value)*t,q.x,x1,k,w),ln(c,D1)]});
T('mFibChan',3,3,({c,o,k,w})=>{const[a,b,q]=c,d=q.y-(b.x===a.x?a.y:a.y+(b.y-a.y)*(q.x-a.x)/(b.x-a.x)),s=[...LV(o)].sort((x,y)=>x-y),S=(e,t)=>({x:e.x,y:e.y+d*t});return[...s.slice(1).map((t,i)=>pf([S(a,s[i]),S(b,s[i]),S(b,t),S(a,t)],lc(t,k)+'14')),...s.map(t=>ln([S(a,t),S(b,t)],{color:lc(t,k),size:Math.max(1,w-1)})),...s.map(t=>tx(S(a,t).x-4,S(a,t).y,num(t),{al:'right',s:12,k:lc(t,k)}))]});
const vert=(L,x,h,W,k,w)=>L.map(t=>[t,x(t)]).filter(q=>q[1]>-5&&q[1]<W+5).flatMap(([t,x])=>[ln([{x,y:0},{x,y:h}],{color:lc(t,k),size:Math.max(1,w-1)}),tx(x+3,h-4,num(t),{al:'left',ba:'bottom',s:12,k:lc(t,k)})]);
T('mFibTime',2,2,({c,k,w,W,h})=>{const u=c[1].x-c[0].x;return Math.abs(u)<2?ln(c):[vert([0,1,2,3,5,8,13,21,34,55,89],t=>c[0].x+u*t,h,W,k,w),ln(c,D1)]});
T('mFibTimeExt',3,3,({c,k,w,W,h})=>[vert([0,.382,.618,1,1.382,1.618,2,2.382,2.618,3],t=>c[2].x+(c[1].x-c[0].x)*t,h,W,k,w),ln(c,D1)]);
T('mFibFan',2,2,({c,k,w,W,h})=>{const[a,b]=c,L=[.25,.382,.5,.618,.75];return[lns([...L,1].flatMap(t=>{const y=a.y+(b.y-a.y)*t,x=a.x+(b.x-a.x)*t;return[[{x:a.x,y},{x:b.x,y}],[{x,y:a.y},{x,y:b.y}]]}),{size:1,color:k+'44'},true),ln([a,far(a,b,W,h)]),...L.flatMap(t=>{const y={x:b.x,y:a.y+(b.y-a.y)*t},x={x:a.x+(b.x-a.x)*t,y:b.y};return[lns([[a,far(a,y,W,h)],[a,far(a,x,W,h)]],{color:lc(t,k),size:Math.max(1,w-1)}),tx(y.x+4,y.y,num(t),{al:b.x>=a.x?'left':'right',s:12,k:lc(t,k)})]}),lns([[a,{x:b.x,y:a.y}],[a,{x:a.x,y:b.y}]],{size:1,color:k+'99'})]});
T('mFibCirc',2,2,({c,k,w})=>{const[a,b]=c,r=dist(a,b);return[ln(c,D1),...[.236,.382,.5,.618,.786,1,1.618,2.618].flatMap(t=>[ln(arc(a,r*t,r*t,0,Math.PI*2,72),{color:lc(t,k),size:Math.max(1,w-1)}),tx(a.x,a.y+r*t,num(t),{s:12,k:lc(t,k),bg:'#000'})])]});
T('mFibArc',2,2,({c,k,w})=>{const[a,b]=c,r=dist(a,b),s=a.y>=b.y?0:Math.PI;return[ln(c,D1),...[.236,.382,.5,.618,.786,1].flatMap(t=>[ln(arc(b,r*t,r*t,s,s+Math.PI,48),{color:lc(t,k),size:Math.max(1,w-1)}),tx(b.x,b.y+(s?-1:1)*r*t,num(t),{s:12,k:lc(t,k),bg:'#000'})])]});
T('mFibSpiral',2,2,({c})=>{const[a,b]=c,r=dist(a,b),q=Math.atan2(b.y-a.y,b.x-a.x),P=[];for(let t=-6*Math.PI;t<=3*Math.PI;t+=.12){const R=r*1.618034**(t/(Math.PI/2));P.push({x:a.x+R*Math.cos(q+t),y:a.y+R*Math.sin(q+t)})}return[ln(P),ln(c,D1)]});
T('mFibWedge',3,3,({c,k,w})=>{const[a,b,q]=c,r=dist(a,b);let s=Math.atan2(b.y-a.y,b.x-a.x),e=Math.atan2(q.y-a.y,q.x-a.x);while(e-s>Math.PI)e-=2*Math.PI;while(e-s<-Math.PI)e+=2*Math.PI;const z={x:a.x+r*Math.cos(e),y:a.y+r*Math.sin(e)};return[pf([a,...arc(a,r,r,s,e,30)],k+'12'),ln([a,b]),ln([a,z]),...[.236,.382,.5,.618,.786,1].flatMap(t=>[ln(arc(a,r*t,r*t,s,e,30),{color:lc(t,k),size:Math.max(1,w-1)}),tx(a.x+r*t*Math.cos(s),a.y+r*t*Math.sin(s),num(t),{s:12,k:lc(t,k),bg:'#000'})])]});

/* --- Ган --- */
T('mGannBox',2,2,({c,p,k,w})=>{const[a,b]=c,L=[0,.25,.382,.5,.618,.75,1];return[pf(box(a,b),k+'0f'),...L.flatMap(t=>{const y=a.y+(b.y-a.y)*t,x=a.x+(b.x-a.x)*t,s={color:lc(t,k),size:Math.max(1,w-1)};return[ln([{x:a.x,y},{x:b.x,y}],s),ln([{x,y:a.y},{x,y:b.y}],s),tx(Math.min(a.x,b.x)-4,y,num(t),{al:'right',s:12,k:lc(t,k)}),tx(x,Math.max(a.y,b.y)+3,num(t),{ba:'top',s:12,k:lc(t,k)})]})]});
T('mGannSq',2,2,({c,k,w})=>{const[a,b]=c,dx=b.x-a.x,dy=b.y-a.y,N=[0,1,2,3,4,5],q=(i,j)=>({x:a.x+dx*i/5,y:a.y+dy*j/5});return[pf(box(a,b),k+'0f'),lns(N.flatMap(i=>[[q(i,0),q(i,5)],[q(0,i),q(5,i)]]),{size:1,color:k+'66'}),lns([1,2,3,4,5].flatMap(i=>[[a,q(5,i)],[a,q(i,5)]]),{size:1,color:'#ff9f43aa'}),...[1,2,3,4,5].map(i=>ln(arc(a,dx*i/5,dy*i/5,0,Math.PI/2,28),{size:Math.max(1,w-1)}))]});
T('mGannFan',2,2,({c,k,w,W,h})=>{const[a,b]=c,dx=b.x-a.x,dy=b.y-a.y,Q=['#c58bff','#8fb0ff','#41c7d9','#22ab94',k,'#ffd43b','#ff9f43','#f0405c','#dc1f3c'];return[['1/8',.125],['1/4',.25],['1/3',1/3],['1/2',.5],['1/1',1],['2/1',2],['3/1',3],['4/1',4],['8/1',8]].flatMap(([t,r],i)=>{const e=r<=1?{x:b.x,y:a.y+dy*r}:{x:a.x+dx/r,y:b.y};return[ln([a,far(a,e,W,h)],{color:Q[i],size:r===1?w:Math.max(1,w-1)}),tx(e.x,e.y,t,{s:12,k:Q[i],bg:'#000'})]})});

/* --- фигури --- */
const V=(p,i,j)=>p[i].value-p[j].value;
T('mXABCD',5,2,({c,p,k})=>[c.length>2?pf([c[0],c[1],c[2]],k+'26',false):null,c.length>4?pf([c[2],c[3],c[4]],k+'26',false):null,c.length>2?ratio(c[0],c[2],r3(V(p,2,1),V(p,1,0))):null,c.length>3?ratio(c[1],c[3],r3(V(p,3,2),V(p,2,1))):null,c.length>4?[ratio(c[2],c[4],r3(V(p,4,3),V(p,3,2))),ratio(c[0],c[4],r3(V(p,4,1),V(p,1,0)))]:null,ln(c),tags(c,['X','A','B','C','D'],k)]);
T('mCypher',5,2,({c,p,k})=>[c.length>2?pf([c[0],c[1],c[2]],k+'26',false):null,c.length>4?pf([c[2],c[3],c[4]],k+'26',false):null,c.length>2?ratio(c[0],c[2],r3(V(p,2,1),V(p,1,0))):null,c.length>3?ratio(c[1],c[3],r3(V(p,3,0),V(p,1,0))):null,c.length>4?ratio(c[0],c[4],r3(V(p,4,3),V(p,3,0))):null,ln(c),tags(c,['X','A','B','C','D'],k)]);
T('mABCD',4,2,({c,p,k})=>[c.length>2?ratio(c[0],c[2],r3(V(p,2,1),V(p,1,0))):null,c.length>3?ratio(c[1],c[3],r3(V(p,3,2),V(p,2,1))):null,ln(c),tags(c,['A','B','C','D'],k)]);
T('mHS',7,2,({c,k})=>{const F=[[0,1,2],[2,3,4],[4,5,6]].filter(t=>c[t[2]]).map(t=>pf(t.map(i=>c[i]),k+'26',false));let nk=null;if(c[4]&&c[4].x!==c[2].x){const y=x=>c[2].y+(c[4].y-c[2].y)*(x-c[2].x)/(c[4].x-c[2].x),x1=(c[6]||c[4]).x;nk=ln([{x:c[0].x,y:y(c[0].x)},{x:x1,y:y(x1)}],D1)}return[F,nk,ln(c),tags(c,[,'Ляво рамо',,'Глава',,'Дясно рамо'],k)]});
T('mTriPat',4,2,({c,k})=>{let g=null;if(c.length>3){const[a,b,q,d]=c,D=(a.x-q.x)*(b.y-d.y)-(a.y-q.y)*(b.x-d.x);if(D){const u=((a.x-b.x)*(b.y-d.y)-(a.y-b.y)*(b.x-d.x))/D,e={x:a.x+u*(q.x-a.x),y:a.y+u*(q.y-a.y)};if(e.x>d.x&&e.x<d.x+(d.x-a.x)*6)g=[pf([a,e,b],k+'1f'),ln([a,e],thin(2)),ln([b,e],thin(2))]}if(!g)g=[ln([a,q],thin(2)),ln([b,d],thin(2))]}return[g,ln(c),tags(c,['A','B','C','D'],k)]});
T('mThree',7,2,({c,p,k})=>[c.length>3?ratio(c[1],c[3],r3(V(p,3,2),V(p,1,2))):null,c.length>5?ratio(c[3],c[5],r3(V(p,5,4),V(p,3,4))):null,ln(c),tags(c,[,'1',,'2',,'3'],k)]);
const wave=(n,L)=>T(n,L.length,2,({c,k})=>[ln(c),tags(c,L,k)]);
wave('mE5',['0','1','2','3','4','5']);wave('mE3',['0','A','B','C']);wave('mETri',['0','A','B','C','D','E']);wave('mEW',['0','W','X','Y']);wave('mEWZ',['0','W','X','Y','X','Z']);
T('mCycle',2,2,({c,W,h})=>{const u=Math.abs(c[1].x-c[0].x);if(u<4)return ln(c);const a=[];for(let x=c[0].x+Math.max(0,Math.ceil(-c[0].x/u))*u;x<=W;x+=u)a.push([{x,y:0},{x,y:h}]);return[lns(a),ln(c,D1)]});
T('mTimeCyc',2,2,({c,k,W})=>{const u=Math.abs(c[1].x-c[0].x),x0=Math.min(c[0].x,c[1].x),y=c[0].y;if(u<6)return ln(c);const a=[];for(let x=x0+Math.max(0,Math.floor(-x0/u))*u;x<=W;x+=u)a.push(arc({x:x+u/2,y},u/2,u/2,Math.PI,2*Math.PI,24));return[a.map(q=>pf(q,k+'14')),lns(a)]});
T('mSine',2,2,({c,W})=>{const[a,b]=c,u=b.x-a.x;if(Math.abs(u)<4)return ln(c);const P=[];for(let x=0;x<=W;x+=Math.max(2,Math.min(6,Math.abs(u)/14)))P.push({x,y:(a.y+b.y)/2+(a.y-b.y)/2*Math.cos(Math.PI*(x-a.x)/u)});return ln(P)});

/* --- позиции и мерене --- */
T('mPos',3,2,({c,p})=>{const x0=c[0].x,x1=Math.max(c[1].x,(c[2]||c[1]).x,x0+60),f=[],zone=(y,k)=>pf(box({x:x0,y:c[0].y},{x:x1,y}),k+'33',false),tag=(y,t,bg,ba)=>tx((x0+x1)/2,y,t,{bg,ba}),ch=v=>H.pct((v/p[0].value-1)*100),up=p[1].value>=p[0].value;
 f.push(zone(c[1].y,'#4d7bff'),ln([{x:x0,y:c[0].y},{x:x1,y:c[0].y}],{color:'#fff',size:1,style:'solid'},true),tag(c[1].y+(up?-3:3),'Цел '+H.fx(p[1].value)+' ('+ch(p[1].value)+')','#2a5cff',up?'bottom':'top'));if(c[2]){const r=Math.abs(p[1].value-p[0].value)/(Math.abs(p[0].value-p[2].value)||1e-9);f.push(zone(c[2].y,'#f0405c'),tag(c[2].y+(up?3:-3),'Стоп '+H.fx(p[2].value)+' ('+ch(p[2].value)+')','#dc1f3c',up?'top':'bottom'),tag(c[0].y,(up?'Лонг ':'Шорт ')+H.fx(p[0].value)+', печалба към риск '+r.toFixed(2).replace('.',','),'#30343f','middle'))}return f});
for(const[n,d]of[['mLong',1],['mShort',-1]])T(n,1,1,({c,W,h})=>{const a=c[0],x=a.x+W*.18;return[pf(box(a,{x,y:a.y-d*h*.2}),'#4d7bff33'),pf(box(a,{x,y:a.y+d*h*.1}),'#f0405c33'),ln([a,{x,y:a.y}],{color:'#fff',size:1},true)]});
T('mRuler',2,2,({c,p,I})=>{const[a,b]=p,up=b.value>=a.value,k=up?H.C().u:H.C().d;return[{type:'polygon',attrs:{coordinates:box(c[0],c[1])},styles:{style:'stroke_fill',color:k+'26',borderColor:k,borderSize:1}},tx((c[0].x+c[1].x)/2,c[1].y+(up?-6:6),diff(p)+'\n'+cnt(Math.abs(I(c[1])-I(c[0])))+', '+dur((b.timestamp||0)-(a.timestamp||0)),{bg:k,ba:up?'bottom':'top'})]});
T('mPRange',2,2,({c,p,k})=>{const[a,b]=c,x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x,x0+50),x=(x0+x1)/2,up=b.y<=a.y;return[pf([{x:x0,y:a.y},{x:x1,y:a.y},{x:x1,y:b.y},{x:x0,y:b.y}],k+'1f'),lns([a.y,b.y].map(y=>[{x:x0,y},{x:x1,y}])),ln([{x,y:a.y},{x,y:b.y}],{size:1}),head({x,y:a.y},{x,y:b.y},k,10),tx(x,b.y+(up?-7:7),diff(p),{bg:k,k:ink(k),ba:up?'bottom':'top'})]});
T('mDRange',2,2,z=>{const{c,p,k,I}=z,[a,b]=c,y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y,y0+40),y=(y0+y1)/2,[i,j,d]=span(z);let v=0;for(let t=i;t<=j;t++)v+=d[t].volume||0;return[pf([{x:a.x,y:y0},{x:b.x,y:y0},{x:b.x,y:y1},{x:a.x,y:y1}],k+'1f'),lns([a.x,b.x].map(x=>[{x,y:y0},{x,y:y1}])),ln([{x:a.x,y},{x:b.x,y}],{size:1}),head({x:a.x,y},{x:b.x,y},k,10),tx((a.x+b.x)/2,y1+7,cnt(Math.abs(I(b)-I(a)))+', '+dur((p[1].timestamp||0)-(p[0].timestamp||0))+'\nОбем '+H.vol(v),{bg:k,k:ink(k),ba:'top'})]});
T('mFore',2,2,({c,p,k,w,I})=>{const[a,b]=c,up=b.y<=a.y;return[ln(c,{style:'dashed',dashedValue:[7,5]}),head(a,b,k),tx(a.x,a.y+(up?9:-9),H.fx(p[0].value),{ba:up?'top':'bottom',bg:'#1d2029'}),tx(b.x,b.y+(up?-9:9),H.fx(p[1].value)+'\n'+diff(p)+'\nслед '+cnt(Math.abs(I(b)-I(a)))+', '+dur((p[1].timestamp||0)-(p[0].timestamp||0)),{ba:up?'bottom':'top',bg:k,k:ink(k)})]});
T('mBarsP',3,2,z=>{const{c,p,k,X,Y}=z,[i,j,d]=span(z),b=[pf([{x:X(i),y:0},{x:X(j),y:0},{x:X(j),y:z.h},{x:X(i),y:z.h}],k+(c[2]?'0a':'1f'))];if(!c[2])return b;if(j<=i||j-i>600)return[b,ln(c,D1)];const dx=c[2].x-X(i),dv=p[2].value-d[i].open,w=Math.max(1,(X(i+1)-X(i))*.36),S={u:[[],[]],d:[[],[]]};for(let t=i;t<=j;t++){const q=d[t],x=X(t)+dx,s=S[q.close>=q.open?'u':'d'];s[0].push({coordinates:[{x,y:Y(q.high+dv)},{x,y:Y(q.low+dv)}]});let o=Y(q.open+dv),e=Y(q.close+dv);if(Math.abs(o-e)<1)e=o+1;s[1].push({coordinates:box({x:x-w,y:o},{x:x+w,y:e})})}
 return[b,...['u','d'].flatMap(s=>S[s][0].length?[{type:'line',attrs:S[s][0],styles:{color:H.C()[s]+'99',size:1,style:'solid'}},{type:'polygon',attrs:S[s][1],styles:{style:'fill',color:H.C()[s]+'80'}}]:[])]});
T('mVwap',1,1,({c,k,W,X,Y,I,D})=>{const d=D(),P=[];let a=0,b=0;for(let i=Math.max(0,I(c[0]));i<d.length;i++){const q=d[i],v=q.volume||0;a+=(q.high+q.low+q.close)/3*v;b+=v;const x=X(i);if(b&&x>-20&&x<W+20)P.push({x,y:Y(a/b)})}if(!P.length)return ln([c[0],{x:c[0].x+1,y:c[0].y}]);return[ln(P),ln([{x:c[0].x,y:c[0].y-12},{x:c[0].x,y:c[0].y+12}]),tx(P.at(-1).x+6,P.at(-1).y,'VWAP '+H.fx(a/b),{al:'left',s:12,k})]});
T('mVP',2,2,z=>{const{c,o,X,Y,k}=z,[i,j,d]=span(z);if(j-i<1)return ln(c,D1);const key=[i,j,d[i].timestamp,d[j].timestamp,d[j].volume].join();let R=cache.get(o.id);if(!R||R.key!==key){let lo=1/0,hi=-1/0;for(let t=i;t<=j;t++){lo=Math.min(lo,d[t].low);hi=Math.max(hi,d[t].high)}const N=40,s=(hi-lo)/N||1,u=Array(N).fill(0),e=Array(N).fill(0);for(let t=i;t<=j;t++){const q=d[t],a=Math.max(0,Math.min(N-1,Math.floor((q.low-lo)/s))),b=Math.max(a,Math.min(N-1,Math.floor((q.high-lo)/s))),v=(q.volume||0)/(b-a+1),A=q.close>=q.open?u:e;for(let r=a;r<=b;r++)A[r]+=v}const T=u.map((v,r)=>v+e[r]),mx=Math.max(...T),poc=T.indexOf(mx),sum=T.reduce((a,b)=>a+b,0);let a=poc,b=poc,q=mx;while(q<sum*.7&&(a>0||b<N-1)){const dn=a>0?T[a-1]:-1,up=b<N-1?T[b+1]:-1;if(up>=dn)q+=T[++b];else q+=T[--a]}R={key,lo,s,u,e,mx,poc,a,b,N,sum};cache.set(o.id,R);if(cache.size>40)cache.delete(cache.keys().next().value)}
 const x0=X(i),x1=X(j),m=Math.max(40,(x1-x0)*.45),y=r=>Y(R.lo+R.s*r),A=[[],[],[],[]];for(let r=0;r<R.N;r++){const a=y(r)-.5,b=y(r+1)+.5,p=R.u[r]/R.mx*m,q=R.e[r]/R.mx*m,v=r>=R.a&&r<=R.b?0:2;if(p>.3)A[v].push({coordinates:box({x:x0,y:a},{x:x0+p,y:b})});if(q>.3)A[v+1].push({coordinates:box({x:x0+p,y:a},{x:x0+p+q,y:b})})}const yp=(y(R.poc)+y(R.poc+1))/2;
 return[pf([{x:x0,y:y(0)},{x:x1,y:y(0)},{x:x1,y:y(R.N)},{x:x0,y:y(R.N)}],k+'12'),...A.map((a,n)=>a.length?{type:'polygon',attrs:a,styles:{style:'fill',color:H.C()[n%2?'d':'u']+(n<2?'99':'44')}}:null),ln([{x:x0,y:yp},{x:x1,y:yp}],{color:'#ffd43b',size:1,style:'solid'}),tx(x1+4,yp,'Най-голям обем '+H.fx(R.lo+R.s*(R.poc+.5)),{al:'left',s:12,k:'#ffd43b'})]});

/* --- форми --- */
T('mRect',2,2,({c})=>pg(box(c[0],c[1])));
T('mRotRect',3,3,({c})=>{const[a,b,q]=c,l=dist(a,b)||1,n={x:-(b.y-a.y)/l,y:(b.x-a.x)/l},d=(q.x-b.x)*n.x+(q.y-b.y)*n.y,s=e=>({x:e.x+n.x*d,y:e.y+n.y*d});return pg([a,b,s(b),s(a)])});
T('mCircle',2,2,({c})=>{const r=dist(c[0],c[1]);return pg(arc(c[0],r,r,0,2*Math.PI,72))});
T('mEll',2,2,({c})=>pg(arc(mid(c[0],c[1]),Math.abs(c[1].x-c[0].x)/2,Math.abs(c[1].y-c[0].y)/2,0,2*Math.PI,72)));
T('mTri',3,3,({c})=>pg(c));
const quad=(a,b,q,n=40)=>{const e={x:2*q.x-(a.x+b.x)/2,y:2*q.y-(a.y+b.y)/2};return Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return{x:u*u*a.x+2*u*t*e.x+t*t*b.x,y:u*u*a.y+2*u*t*e.y+t*t*b.y}})};
T('mArc',3,3,({c,k})=>{const P=quad(...c);return[pf(P,k+'26',false),ln(P)]});T('mCurve',3,3,({c})=>ln(quad(...c)));
T('mCurve2',4,3,({c})=>{if(c.length<4)return ln(quad(...c));const[a,b,q,r]=c,p1=e=>(-5*a[e]+18*q[e]-9*r[e]+2*b[e])/6,p2=e=>(2*a[e]-9*q[e]+18*r[e]-5*b[e])/6;return ln(Array.from({length:49},(_,i)=>{const t=i/48,u=1-t,f=e=>u*u*u*a[e]+3*u*u*t*p1(e)+3*u*t*t*p2(e)+t*t*t*b[e];return{x:f('x'),y:f('y')}}))});
T('mPoly',500,2,({c,o})=>o.extendData==='z'&&c.length>2?pg(c):ln(c));T('mPath',500,2,({c,k})=>[ln(c),head(c.at(-2),c.at(-1),k)]);
klinecharts.registerOverlay({name:'mMark',totalStep:2,drawingMode:'continuous',createPointFigures:({coordinates:c,overlay:o})=>c.length<2?[]:[{type:'line',attrs:{coordinates:c},styles:{color:((o.styles&&o.styles.line||{}).color||'#ffd43b')+'59',size:((o.styles&&o.styles.line||{}).size||2)*7,style:'solid',lineCap:'round',lineJoin:'round'}}]});

/* --- текст и знаци --- */
T('mText',1,1,({c,o,k,w})=>tx(c[0].x,c[0].y,o.extendData||'Текст',{al:'left',ba:'bottom',s:TS[w-1]||16,k,ev:1}));
T('mNote',1,1,({c,o,k,w})=>tx(c[0].x,c[0].y-6,o.extendData||'Текст',{al:'left',ba:'bottom',s:TS[w-1]||16,bg:k,k:ink(k),ev:1}));
T('mCall',2,2,({c,o,k,w})=>[ln(c),pf(arc(c[0],4,4,0,6.3,14),k),tx(c[1].x,c[1].y,o.extendData||'Текст',{s:TS[w-1]||16,bg:k,k:ink(k),ev:1})]);
T('mPLabel',1,1,({c,p,k,w})=>{const{x,y}=c[0];return[pf([{x,y},{x:x+7,y:y-11},{x:x-7,y:y-11}],k,false),tx(x,y-10,H.fx(p[0].value),{ba:'bottom',s:TS[w-1]||16,bg:k,k:ink(k),ev:1})]});
T('mPNote',2,2,({c,p,k,w})=>[ln(c,thin(w)),pf(arc(c[0],4,4,0,6.3,14),k),tx(c[1].x,c[1].y,H.fx(p[0].value),{s:TS[w-1]||16,al:c[1].x>=c[0].x?'left':'right',bg:k,k:ink(k),ev:1})]);
T('mFlag',1,1,({c,k,w})=>{const{x,y}=c[0],s=.6+w*.2,q=(a,b)=>({x:x+a*s,y:y-b*s});return[ln([q(0,0),q(0,34)],{size:2,style:'solid'}),pf([q(0,34),q(24,34),q(18,26),q(24,18),q(0,18)],k,false)]});
for(const[n,d]of[['mUp',1],['mDn',-1]])T(n,1,1,({c,k,w})=>{const s=.5+w*.25,q=(a,b)=>({x:c[0].x+a*s,y:c[0].y+d*b*s});return pf([q(0,3),q(10,14),q(4,14),q(4,28),q(-4,28),q(-4,14),q(-10,14)],k,false)});
T('mEmoji',1,1,({c,o,w})=>tx(c[0].x,c[0].y,o.extendData||'🐂',{s:16+w*10,ev:1}));
}
return{GROUPS,ALL,EMO,LVD,register}})();
