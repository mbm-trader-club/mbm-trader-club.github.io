// Помага на Pine Editor: чисти поставения код, обръща по-стари версии на Pine (1 до 4) към 5
// и намира реда, на който е грешката. Редовете никога не се местят, за да е верен номерът им.
self.PineLang=(()=>{'use strict';
/* замазва низовете и коментарите с интервали (и нови редове), за да не се бърка кодът с текст */
function mask(s){let o='',i=0;const n=s.length;while(i<n){const c=s[i];if(c==='/'&&s[i+1]==='/'){let j=s.indexOf('\n',i);if(j<0)j=n;o+=' '.repeat(j-i);i=j}else if(c==='"'||c==="'"){let j=i+1;while(j<n&&s[j]!==c&&s[j]!=='\n'){if(s[j]==='\\')j++;j++}j=Math.min(j,n);const e=s[j]===c?j+1:j;o+=c+'\u0001'.repeat(Math.max(0,e-i-2))+(e-i>1?s[e-1]:'');i=e}else{o+=c;i++}}return o}
const ver=s=>{const m=s.match(/^[ \t]*\/\/[ \t]*@version[ \t]*=[ \t]*(\d+)/m);return m?+m[1]:0};
/* боклуци от копиране: твърди интервали, невидими знаци, ограда ``` от Discord, „умни“ кавички */
function clean(s){s=String(s).replace(/\r\n?/g,'\n').replace(/[\u200b-\u200d\u2060\ufeff]/g,'').replace(/[\u00a0\u2002-\u200a\u202f\u3000]/g,' ').replace(/^([ \t]*)```\w*[ \t]*$/gm,'$1');
 if(/[\u201c\u201d\u201e\u2018\u2019]/.test(mask(s))){const m=mask(s);let o='';for(let i=0;i<s.length;i++)o+=/[\u201c\u201d\u201e]/.test(m[i])?'"':/[\u2018\u2019]/.test(m[i])?"'":s[i];s=o}return s}

/* ---------- стари версии ---------- */
const W=s=>s.split(' '),TA=W('accdist alma atr barssince bb bbw cci change cmo cog correlation cross crossover crossunder cum dev dmi ema falling highest highestbars hma iii kc kcw linreg lowest lowestbars macd median mfi mode mom nvi obv percentile_linear_interpolation percentile_nearest_rank percentrank pivothigh pivotlow pvi pvt range rising rma roc rsi sar sma stdev stoch supertrend swma tr tsi valuewhen variance vwap vwma wad wma wpr wvad'),
 VARS=new Set(W('accdist iii nvi obv pvi pvt tr vwap wad wvad')),MA=W('abs acos asin atan avg ceil cos exp floor log log10 max min pow random round round_to_mintick sign sin sqrt sum tan todegrees toradians'),
 CO=W('aqua black blue fuchsia gray green lime maroon navy olive orange purple red silver teal white yellow'),TF=W('isdaily isweekly ismonthly isintraday isdwm'),
 PS=W('line stepline histogram cross area columns circles linebr areabr'),IT={integer:'int',float:'float',bool:'bool',string:'string',symbol:'symbol',resolution:'timeframe',session:'session',source:'source',color:'color',time:'time',price:'price'};
const esc=s=>s.replace(/[$]/g,'\\$&');
/* скобата, която затваря отворената на място i */
function shut(m,i){let d=0;for(let k=i;k<m.length;k++){const c=m[k];if(c==='('||c==='[')d++;else if(c===')'||c===']'){if(!--d)return k}}return-1}
/* аргументите между две скоби: [{a,b,name,va}] */
function args(m,a,b){const L=[];let d=0,s=a;const put=e=>{if(m.slice(s,e).trim()){const t=m.slice(s,e),q=t.match(/^\s*([A-Za-z_]\w*)\s*=(?!=)/);L.push({a:s,b:e,name:q?q[1]:'',va:s+(q?q[0].length:0)})}s=e+1};for(let k=a;k<b;k++){const c=m[k];if(c==='('||c==='[')d++;else if(c===')'||c===']')d--;else if(c===','&&!d)put(k)}put(b);return L}
function upgrade(src){const v0=ver(src),decl=/^[ \t]*(study|indicator|strategy|library)\s*\(/m.exec(mask(src));let v=v0;
 if(!v)v=decl&&decl[1]==='study'?(/(?<![\w.])(color|input|plot|syminfo|timeframe)\.\w/.test(mask(src))?4:1):/\b(ta|math|request)\.\w+\s*\(|\bindicator\s*\(/.test(mask(src))?5:4;
 if(v>=5)return{code:v0?src:'//@version=5\n'+src,from:v0,to:v0||5,off:v0?0:1};
 let s=src,m=mask(s);const own=new Set;for(const q of m.matchAll(/^[ \t]*(?:(?:var|varip)\s+)?(?:(?:float|int|bool|string|color|line|label|box|table)(?:\[\])?\s+)?([A-Za-z_]\w*)\s*(?:=(?!=)|:=)/gm))own.add(q[1]);for(const q of m.matchAll(/[\[,]\s*([A-Za-z_]\w*)\s*(?=[,\]][^=\n]*=(?!=))/g))own.add(q[1]);
 const fns=new Set;for(const q of m.matchAll(/^[ \t]*([A-Za-z_]\w*)\s*\(([^()\n]*)\)\s*=>/gm)){fns.add(q[1]);for(const a of q[2].split(','))own.add(a.trim().split(/\s+/).pop())}
 const sub=(re,f)=>{m=mask(s);let o='',l=0;for(const q of m.matchAll(re)){const r=f(q,q.index);if(r==null)continue;o+=s.slice(l,q.index)+r;l=q.index+q[0].length}s=o+s.slice(l);m=mask(s)};
 /* думи, които от версия 5 са запазени: променливата получава черта накрая */
 for(const w of W('catch class do ellipse in is polygon range return struct text throw try'))if(own.has(w)&&w!=='in'&&w!=='return'){sub(new RegExp('(?<![\\w.])'+w+'(?!\\w)(?!\\s*\\()','g'),(q,i)=>/^\s*=(?!=)/.test(m.slice(i+w.length))&&inArg(i)?null:w+'_');own.add(w+'_')}
 /* вика ли се име на това място (не поле след точка, не име на аргумент) */
 const free=(i)=>{let k=i-1;return m[k]!=='.'},named=(i,n)=>/^\s*=(?!=)/.test(m.slice(i+n));function inArg(i){let d=0;for(let k=i-1;k>=0;k--){const c=m[k];if(c===')'||c===']')d++;else if(c==='('||c==='['){if(!d)return c==='(';d--}else if(c==='\n'&&k<i-2000)return false}return false}
 const call=(names,pre)=>sub(new RegExp('(?<![\\w.])('+names.map(esc).join('|')+')(\\s*)\\(','g'),(q,i)=>fns.has(q[1])?null:(typeof pre==='function'?pre(q[1]):pre+q[1])+q[2]+'(');
 /* всяко извикване на f се пренаписва отвътре навън */
 const each=(name,fix)=>{for(let from=s.length;;){m=mask(s);const re=new RegExp('(?<![\\w.])'+name.replace('.','\\.')+'\\s*\\(','g');let hit=null;for(const q of m.matchAll(re))if(q.index<from)hit=q;if(!hit)return;from=hit.index;const o=hit.index+hit[0].length-1,e=shut(m,o);if(e<0)continue;const L=args(m,o+1,e),r=fix(L,a=>s.slice(a.va,a.b).trim(),a=>s.slice(a.a,a.b),o,e);if(r!=null)s=s.slice(0,from)+r+s.slice(e+1)}};
 const lines=(a,b)=>'\n'.repeat((s.slice(a,b+1).match(/\n/g)||[]).length);
 // 1 до 3: цветовете, стиловете и променливите без пространство
 if(v<4){const cn=new RegExp('(?<![\\w.#])('+CO.join('|')+')(?![\\w(])','g');sub(cn,(q,i)=>own.has(q[1])||named(i,q[1].length)||!free(i)?null:'color.'+q[1]);
  sub(/(?<![\w.])(style|linestyle)(\s*=\s*)(\w+)(?![\w.(])/g,q=>q[1]==='style'&&PS.includes(q[3])?q[1]+q[2]+'plot.style_'+q[3]:/^(dotted|dashed|solid)$/.test(q[3])?q[1]+q[2]+'hline.style_'+q[3]:null);
  sub(/(?<![\w.])(dotted|dashed|solid)(?![\w(])/g,(q,i)=>own.has(q[1])||named(i,q[1].length)?null:'hline.style_'+q[1]);
  sub(new RegExp('(?<![\\w.])('+TF.join('|')+'|period|interval|tickerid|ticker|n)(?![\\w(])','g'),(q,i)=>{const n=q[1];if(own.has(n)||named(i,n.length)||!free(i))return null;return n==='n'?'bar_index':n==='tickerid'?'syminfo.tickerid':n==='ticker'?'syminfo.ticker':n==='interval'?'timeframe.multiplier':'timeframe.'+n});
  each('color',(L,val)=>L.length===2?'color.new('+val(L[0])+', '+val(L[1])+')':null);each('offset',(L,val)=>fns.has('offset')||L.length!==2?null:'('+val(L[0])+')['+val(L[1])+']')}
 // input с type= или без тип
 each('input',(L,val,raw,o,e)=>{if(fns.has('input'))return null;const T=L.find(a=>a.name==='type'),d=L.find(a=>a.name==='defval')||L.find(a=>!a.name);let k=T&&IT[val(T).replace(/^input\./,'')];if(!d)return null;const x=val(d);
  if(!k){if(/^(true|false)$/.test(x))k='bool';else if(/^["']/.test(x))k='string';else if(/^-?\d+$/.test(x))k='int';else if(/^-?(\d+\.\d*|\.\d+)(e-?\d+)?$/i.test(x))k='float';else if(/^(open|high|low|close|hl2|hlc3|ohlc4|volume)$/.test(x))k='source';else if(/^(#|color\.)/.test(x))k='color';else return null}
  if(k==='int'&&L.some(a=>/^(minval|maxval|step)$/.test(a.name)&&/\./.test(val(a))))k='float';
  const names=['defval','title','type','minval','maxval','confirm','step','options'],P=[];let i=0;for(const a of L){const nm=a.name||names[i];if(!a.name)i++;if(nm==='type')continue;if(!/^(int|float|time|price)$/.test(k)&&/^(minval|maxval|step)$/.test(nm))continue;P.push(a.name||i>2?nm+' = '+val(a):val(a))}
  return'input.'+k+'('+P.join(', ')+lines(o,e)+')'});
 // iff(условие, а, б)
 each('iff',(L,val,raw,o,e)=>fns.has('iff')||L.length!==3?null:'('+val(L[0])+' ? '+val(L[1])+' : '+val(L[2])+')'+'');
 // transp отива в цвета
 for(const f of['plot','plotshape','plotchar','plotarrow','bgcolor','barcolor','fill','hline'])each(f,(L,val,raw,o,e)=>{const t=L.find(a=>a.name==='transp');if(!t)return null;const pos={plot:2,bgcolor:0,barcolor:0,fill:2,hline:2}[f],free=L.filter(a=>!a.name),c=L.find(a=>a.name==='color')||(pos!=null?free[pos]:null),T=val(t);
  const out=L.filter(a=>a!==t).map(a=>{let r=raw(a);if(a===c||f==='plotarrow'&&/^color(up|down)$/.test(a.name)){r=(a.name?a.name+' = ':'')+'color.new('+val(a)+', '+T+')'}return r.trim()});return f+'('+out.join(', ')+lines(o,e)+')'});
 // имената с пространства
 sub(/(?<![\w.])study(\s*)\(/g,q=>'indicator'+q[1]+'(');each('indicator',(L,val,raw,o,e)=>L.some(a=>a.name==='resolution')?'indicator('+L.map(a=>a.name==='resolution'?' timeframe = '+val(a):raw(a)).join(',')+')':null);
 if(!fns.has('security')){each('security',(L,val,raw,o,e)=>'request.security('+L.map(a=>a.name==='resolution'?' timeframe = '+val(a):a.name==='lookahead'&&/^(true|false)$/.test(val(a))?' lookahead = barmerge.lookahead_'+(val(a)==='true'?'on':'off'):raw(a)).join(',')+(v<3&&!L.some(a=>a.name==='lookahead')?', lookahead = barmerge.lookahead_on':'')+')')}
 call(['financial','quandl','dividends','earnings','splits'],'request.');call(['heikinashi','kagi','linebreak','pointfigure','renko'],'ticker.');call(['tickerid'],()=>'ticker.new');call(['tostring','tonumber'],'str.');call(TA.filter(x=>!VARS.has(x)),'ta.');call(MA,'math.');
 sub(new RegExp('(?<![\\w.])('+[...VARS].join('|')+')(?!\\w)','g'),(q,i)=>own.has(q[1])||fns.has(q[1])||named(i,q[1].length)?null:'ta.'+q[1]);
 sub(/label\.style_label(up|down|left|right|center)\b/g,q=>'label.style_label_'+q[1]);
 // в 1 и 2 променливата можеше да ползва себе си, докато се обявява
 if(v<3){m=mask(s);s=s.split('\n').map((l,i)=>{const t=m.split('\n')[i],q=t.match(/^([A-Za-z_]\w*)\s*=(?!=|>)(.*)$/);return q&&new RegExp('(?<![\\w.])'+q[1]+'\\s*\\[').test(q[2])?q[1]+' = '+(/\b(true|false)\b/.test(q[2])&&!/\d/.test(q[2])?'false':'0.0')+', '+q[1]+' := '+l.slice(l.indexOf('=')+1).trim():l}).join('\n')}
 if(v0)s=s.replace(/^([ \t]*\/\/[ \t]*@version[ \t]*=[ \t]*)\d+/m,'$15');else s='//@version=5\n'+s;return{code:s,from:v0||v,to:5,off:v0?0:1}}

/* ---------- къде е грешката ---------- */
const at=(s,i)=>{const h=s.slice(0,i);return[h.split('\n').length,i-h.lastIndexOf('\n')]};
const word=(s,w,n=0)=>{const m=mask(s),re=new RegExp('(?<![\\w.])'+w.replace(/[.$]/g,'\\$&')+'(?!\\w)','g');let k=0,l=null;for(const q of m.matchAll(re)){l=q;if(k++===n)return at(s,q.index)}return l&&n?at(s,l.index):null};
/* редът от преведения код, на който е спряло смятането, към реда в Pine: едно и също извикване по ред */
function fromStack(s,gen,stack){const q=String(stack||'').match(/<anonymous>:(\d+):(\d+)/);if(!q||!gen)return null;const G=gen.split('\n'),i=q[1]-3,L=G[i];if(!L)return null;
 const cs=[...L.matchAll(/(?<![\w$.])((?:array|matrix|map|str|ta|math|request|runtime|line|label|box|table|polyline|linefill|strategy|color|ticker|input|timeframe)(?:\.\w+)+)\(|\?\.(\w+)\?\.\(/g)];if(!cs.length)return near(s,G,i);
 const hit=cs.filter(c=>c.index<+q[2]).filter(c=>!/\.param$/.test(c[1]||'')).pop()||cs.find(c=>!/\.param$/.test(c[1]||''));if(!hit)return near(s,G,i);const f=hit[1],re=f?new RegExp('(?<![\\w$.])'+f.replace(/\./g,'\\.')+'\\(','g'):new RegExp('\\?\\.'+hit[2]+'\\?\\.\\(','g');
 const before=G.slice(0,i).join('\n')+'\n'+L.slice(0,hit.index),n=(before.match(re)||[]).length,m=mask(s),name=f?f.replace(/^array\.new_(\w+)$/,'array.new'):'';
 const pr=f?new RegExp('(?<![\\w.])'+name.replace(/\./g,'\\.')+'\\w*\\s*(?:<[^>]*>)?\\s*\\(','g'):new RegExp('\\.'+hit[2]+'\\s*\\(','g'),P=[...m.matchAll(pr)].filter(x=>f||!/(?:^|[^\w.])(?:array|matrix|map|str|ta|math|request|line|label|box|table)$/.test(m.slice(Math.max(0,x.index-12),x.index)));
 if(!P.length)return near(s,G,i);return at(s,(P[n]||P.at(-1)).index)}
/* няма извикване на реда: търсим най-близкото име на променлива */
function near(s,G,i){for(let k=i;k>Math.max(0,i-6);k--){const q=G[k].match(/(?:glb1|fn\d+|if\d+|els\d+|for\d+|whl\d+)_(\w+)/);if(q){const p=word(s,q[1].replace(/_var$/,''));if(p)return p}}return null}
const nth=(s,re,n)=>{const L=[...mask(s).matchAll(re)];return L[n]?at(s,L[n].index):null};
/* текст на грешката на български и мястото ѝ: {m, l, c} */
function explain(e,src,o={}){e=String(e||'');const off=o.off||0,R=(m,p)=>({m,l:p?Math.max(1,p[0]-off):0,c:p&&!o.up?p[1]:0,e});let q,p=null;
 const all=src.split('\n').length,pos=x=>x&&[+x[1],+x[2]];
 if(e==='NODECL')return R('Липсва редът, с който започва всеки код: indicator(...) или strategy(...).',[1,1]);if(e==='EMPTY')return R('Тук няма код. Постави код на Pine и опитай пак.',null);
 if(e==='NET')return R('Няма връзка с борсата за другите таймфреймове. Опитай пак.');
 if(q=e.match(/NODATA (\S+)/)){const n=q[1].replace(/USDT$/,''),i=src.indexOf(n);return R('Кодът иска данни за '+q[1]+', а тук ги няма. Работят пазарите от списъка, които са с нашата графика.',i>=0?at(src,i):null)}
 if(q=e.match(/NOTF (\S+)/))return R('Кодът иска таймфрейм '+q[1]+', а за друг таймфрейм най-малкият тук е 1 минута.');
 if(e==='TIMEOUT')return R('Кодът работи повече от 60 секунди и беше спрян. Намали циклите или избери по-голям таймфрейм.');
 if(q=e.match(/Unresolved Pine Script import[^"]*"([^"]+)"/))return R('Кодът ползва чужда библиотека ('+q[1]+'). Тя е в TradingView и тук я няма. Копирай функциите ѝ в кода си и махни реда import.',nth(src,/^[ \t]*import\b/gm,0));
 if(q=e.match(/Unsupported Pine Script version (\d+)/))return R('Pine версия '+q[1]+' не се поддържа.',nth(src,/^/g,0));
 p=pos(e.match(/ at (?:position )?(\d+):(\d+)/)||e.match(/\((\d+):(\d+)\)/));const near_=p&&p[0]>all?[all,1]:p;
 if(q=e.match(/Undeclared identifier "([^"]+)"/)){const w=q[1].replace(/_var$/,''),i=near_||word(src,w),L=i&&src.split('\n')[i[0]-1]||'';if(i&&new RegExp('^\\s*'+w+'\\s*:=').test(L))return R('Променливата „'+w+'“ получава стойност с :=, преди да е обявена. Първо я обяви: '+w+' = …',i);return R(new RegExp('(?<![\\w.])'+w+'\\s*\\(').test(mask(src))?'Няма такава функция: '+w+'().':'Името „'+w+'“ не е обявено в кода.',i)}
 if(q=e.match(/Identifier '([^']+)' has already been declared/)){const w=q[1].replace(/^\$\$?\.\w+\.\w+?_/,'');return R('„'+w+'“ е обявено два пъти. За нова стойност ползвай := вместо =.',nth(src,new RegExp('^[ \\t]*(?:var\\s+)?(?:\\w+\\s+)?'+w+'\\s*=(?!=)','gm'),1)||near_)}
 if(q=e.match(/([\w$.?]+) is not a function/)){const w=q[1].replace(/\?/g,'').replace(/^.*\)\./,'');const i=nth(src,new RegExp('(?<![\\w.])'+w.replace(/[.$]/g,'\\$&')+'(?!\\w)','g'),0)||word(src,w.split('.').pop())||fromStack(src,o.gen,o.stack);return R((/^color\.|^shape\.|^size\.|^location\./.test(w)&&!new RegExp(w.replace(/\./g,'\\.')+'\\s*\\(').test(src)?'Няма такава стойност: '+w+'.':'Няма такава функция: '+w+'(), или тук още не се поддържа.'),i)}
 if(q=e.match(/Loop exceeded maximum iterations \(\w*?(\d+)\)/))return R('Безкраен или прекалено дълъг цикъл.',nth(src,/^[ \t]*(?:\w+\s*:?=\s*)?(?:for|while)\b/gm,+q[1])||nth(src,/\b(?:for|while)\b/g,0));
 if(near_){let t=e.replace(/^Failed to transpile Pine Script version \d+: /,'').replace(/ at \d+:\d+/,'').replace(/ ?\(\d+:\d+\)/,'');
  if(/is not a multiple of four/.test(t))return R('Грешен отстъп: редовете вътре в if, for или функция започват с 4 интервала (или Tab) на всяко ниво.',near_);
  if(q=t.match(/^Unexpected token (\w+) '([^']*)'/)){if(q[1]==='EOF'){const m=mask(src);let d=[];for(let i=0;i<m.length;i++){if(/[(\[]/.test(m[i]))d.push(i);else if(/[)\]]/.test(m[i]))d.pop()}return R('Кодът свършва по средата: някъде има отворена скоба, която не е затворена.',d.length?at(src,d[0]):near_)}
   const m=mask(src).split('\n');let k=near_[0]-1;if(k>0&&/^\s*$/.test((m[k]||'').slice(0,near_[1]-1))){let j=k-1;while(j>0&&!m[j].trim())j--;let d=0;for(const c of m.slice(0,j+1).join('\n'))d+=/[(\[]/.test(c)?1:/[)\]]/.test(c)?-1:0;if(d>0)return R('Липсва затваряща скоба ) преди „'+q[2]+'“.',[j+1,m[j].trimEnd().length||1])}
   return R(q[2]?'Тук не се очаква „'+q[2]+'“.'+(q[2]===')'||q[2]===']'?' Има една скоба повече.':q[2]==='else'?' Преди else трябва да има if със същия отстъп.':''):'Редът не е завършен.',near_)}
  if(/^Unterminated string/.test(t))return R('Текстът няма затваряща кавичка.',near_);if(q=t.match(/^Unexpected character '(.*?)'/s))return R('Непознат знак „'+q[1]+'“.',near_);
  if(/^Unexpected token$/.test(t))return R('Редът не е верен.',near_);return R(t,near_)}
 p=fromStack(src,o.gen,o.stack);if(p)p=[p[0],p[1]];
 if(q=e.match(/Index (-?\d+) is out of bounds, array size is (\d+)/))return R('Няма елемент с номер '+q[1]+': в масива има '+q[2]+(+q[2]===1?' елемент':' елемента')+' (броят се от 0).',p);
 if(q=e.match(/Cannot call `([\w.]+)\(\)` if array is empty/))return R(q[1]+'() върху празен масив.',p);
 if(/runtime\.error\(/.test(src)&&p&&/runtime\.error/.test(src.split('\n')[p[0]-1]||''))return R('Кодът спря сам: '+e,p);
 if(q=e.match(/(?:reading|of undefined|of null).*'([^']+)'/)||e.match(/Cannot (?:read|set) propert/))return R('Кодът ползва стойност, която още е празна (na)'+(q[1]?': .'+q[1]:'')+'.',p);
 return R(e,p)}

/* ---------- бърза проверка преди пускане ---------- */
function first(code){const m=mask(code);if(!m.trim())return'EMPTY';if(!/(?:^|\n)[ \t]*(?:indicator|strategy|library|study)\s*\(/.test(m))return'NODECL';return''}
/* имена, които ги няма нито в Pine, нито тук: ta.smaa, color.rred, a.foo(). K = имената от самия PineTS */
const NS=W('ta math str array matrix map request ticker input color strategy timeframe barstate session syminfo label line box linefill polyline table shape location size plot hline display extend xloc yloc text font position scale format barmerge alert log runtime order currency chart adjustment');
function scan(code,K){const m=mask(code),L=[],own=new Set,meth=new Set(['new','copy','all']);if(!K||!K.ta)return L;
 for(const q of m.matchAll(/(?:^|[\n,(\[])[ \t]*(?:export[ \t]+)?(?:(?:var|varip|const|simple|series|input)[ \t]+)*(?:[A-Za-z_][\w.]*(?:<[^>\n]*>)?(?:\[\])?[ \t]+)?([A-Za-z_]\w*)[ \t]*(?=(?:=(?!=)|:=|,|\)|\]|\n|$|=>))/g))own.add(q[1]);
 for(const q of m.matchAll(/(?:^|\n)[ \t]*(?:export[ \t]+)?(?:type|enum)[ \t]+(\w+)/g))own.add(q[1]);for(const q of m.matchAll(/(?:^|\n)[ \t]*import[^\n]*?(?:as[ \t]+(\w+)|\/(\w+)\/\d+)/g))own.add(q[1]||q[2]);
 for(const q of m.matchAll(/(?:^|\n)[ \t]*(?:export[ \t]+)?(?:method[ \t]+)?([A-Za-z_]\w*)[ \t]*\(/g))meth.add(q[1]);for(const o of['array','matrix','map','line','label','box','linefill','polyline','table','footprint','volume_row'])if(K[o])for(const x of K[o])meth.add(x);
 const lib=/(?:^|\n)[ \t]*import\b/.test(m),seen=new Set;
 for(const q of m.matchAll(/(?<![\w.)\]])([A-Za-z_]\w*)\.([A-Za-z_]\w*)(\s*(?:<[^>\n]*>)?\s*\()?/g)){const n=q[1],f=q[2],k=n+'.'+f;if(seen.has(k))continue;if(NS.includes(n)&&!own.has(n)){if(K[n]&&!K[n].has(f)){seen.add(k);const p=at(code,q.index);L.push({m:(q[3]?'Няма такава функция: '+k+'()':'Няма такава стойност: '+k)+', или тук още не се поддържа.',l:p[0],c:p[1]})}}
  else if(q[3]&&!lib&&!NS.includes(n)&&!meth.has(f)&&own.has(n)){seen.add(k);const p=at(code,q.index);L.push({m:'Няма такава функция: .'+f+'().',l:p[0],c:p[1]})}}
 return L}
return{mask,clean,ver,upgrade,explain,first,at,scan}})();
