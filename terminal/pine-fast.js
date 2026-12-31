// Подготвя превода на PineTS за по-бързо пускане. Резултатът е същият, само излишната работа отпада:
// 1) начална стойност на var се смята веднъж, а не на всяка свещ;
// 2) изразът в request.security не се смята на свещите на графиката, когато таймфреймът е друг;
// 3) за другия таймфрейм се пуска само тази част от кода, от която изразът зависи.
self.PineFast=(()=>{
const SCAL=/^(?:(?:const|input|simple|series) )?(?:int|float|bool|string|color)$/,TOK=/\$\.(?:let|var|const)\.[\w$]+|[A-Za-z_$][\w$]*/g;
const strip=s=>s.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g,"''");
// разделя тялото на команди от най-горно ниво (преводът винаги е с отстъп от 2 интервала)
function split(src){const a=src.indexOf('{'),b=src.lastIndexOf('}');if(a<0||b<a||src.includes('`'))return null;const out=[];for(const l of src.slice(a+1,b).split('\n')){if(!l.trim())continue;if(/^ {2}[^\s})\]]/.test(l))out.push(l);else if(out.length)out[out.length-1]+='\n'+l;else return null}return{head:src.slice(0,a+1),st:out}}
const once=s=>s.replace(/^(\s*)(\$\$?\.var\.[\w$]+) = \$\.initVar\(\2, /gm,'$1if (!$2) $2 = $.initVar($2, ');
const lazy=s=>s.replace(/^(\s*const )(p\d+)( = request\.param\()(.*)(, undefined, (?:\$\$\.id \+ )?'\2'\);)$/gm,(m,a,p,b,e,z,at)=>{const t=s.slice(at+m.length,at+m.length+4000).match(new RegExp('await request\\.security\\(p\\d+, (p\\d+), '+p+'[,)]'));return t&&/\(/.test(e)?a+p+b+'$.__here('+t[1]+') ? '+e+' : NaN'+z:m});
const make=(src,from)=>{const f=new Function('','var _r = '+src+'\n; return _r;')();f._pineVersion=from._pineVersion;return f};
function trim(src,name,types){const q=split(src);if(!q||/\bstrategy\./.test(src))return null;const{head,st}=q,n=st.length,plain=st.map(strip),toks=plain.map(s=>new Set(s.match(TOK)||[])),decl=new Map(),fn=new Map(),keep=new Uint8Array(n);
 plain.forEach((s,i)=>{let m=s.match(/^ {2}(?:async )?function ([\w$]+)/);if(m){fn.set(m[1],i);decl.set(m[1],i);return}m=s.match(/^ {2}(?:const|let|var) (\{[^}]*\}|\[[^\]]*\]|[\w$]+)/);if(m){if(/^[{\[]/.test(m[1]))keep[i]=1;else decl.set(m[1],i)}});
 // какво пипа една команда, заедно с функциите, които вика
 const all=new Array(n),deep=(i,seen)=>{if(all[i])return all[i];if(seen.has(i))return toks[i];seen.add(i);const r=new Set(toks[i]);for(const t of toks[i])if(fn.has(t)&&fn.get(t)!==i)for(const x of deep(fn.get(t),seen))r.add(x);seen.delete(i);if(!seen.size)all[i]=r;return r};for(let i=0;i<n;i++)deep(i,new Set());
 const defs=new Map(),uses=new Map(),add=(m,k,i)=>{let a=m.get(k);if(!a)m.set(k,a=[]);a.push(i)};
 plain.forEach((s,i)=>{const d=new Set;for(const m of s.matchAll(/(\$\.(?:let|var|const)\.[\w$]+) = |\$\.set\((\$\.(?:let|var|const)\.[\w$]+),/g))d.add(m[1]||m[2]);const h=s.match(/^ {2}([\w$]+)\.__pine/);if(h)d.add(h[1]);for(const t of d)add(defs,t,i);for(const t of all[i])if(t.startsWith('$.'))add(uses,t,i)});
 const scalar=t=>t.startsWith('$.const.')||SCAL.test(types.get(t)||''),need=new Set(),stack=[],take=i=>{if(keep[i]===2)return;keep[i]=2;for(const t of toks[i])if(!need.has(t)){need.add(t);stack.push(t)}};
 const re=new RegExp("'"+name+"'"),root=st.map((s,i)=>re.test(s)?i:-1).filter(i=>i>=0);if(!root.length)return null;
 for(const i of root){take(i);const f=[...fn].find(([,j])=>j===i);if(f)plain.forEach((s,j)=>{if(all[j].has(f[0]))take(j)})}
 plain.forEach((s,i)=>{if(keep[i]===1||/^ {2}(indicator|strategy|library)\(/.test(s))take(i)});
 while(stack.length){const t=stack.pop();if(decl.has(t))take(decl.get(t));for(const i of defs.get(t)||[])take(i);if(t.startsWith('$.')&&!scalar(t))for(const i of uses.get(t)||[])take(i)}
 return head+'\n'+st.filter((s,i)=>keep[i]).join('\n')+'\n}'}
/* request.security вътре в if или else: на другия таймфрейм условието често е обратното и изразът никога не се смята.
   Затова там изразът се изнася преди условието (ако ползва само неща от най-горно ниво). */
function hoist(src,name){const q=split(src);if(!q)return src;const{head,st}=q,re=new RegExp("^( {4,})const "+name+" = (request\\.param\\(.*, undefined, '"+name+"'\\));$",'m');let done=false;
 const out=st.map(s=>{const m=done?null:s.match(re);if(!m||!/^ {2}(if|\{|switch|for|while)\b|^ {2}\{/.test(s)||/\$\.(let|var|const)\.(?!glb1_)/.test(strip(m[2]))||/\bp\d+\b/.test(strip(m[2])))return s;done=true;return'  const '+name+'_h = '+m[2]+';\n'+s.replace(re,'$1const '+name+' = '+name+'_h;')});
 return done?head+'\n'+out.join('\n')+'\n}':src}
function prepare(ind){const p=ind.prepare({});if(p.fast)return p;p.fast=true;const src=p.fn.toString(),types=new Map();for(const m of src.matchAll(/^ {2}"__pineTypedVar:([\w$]+)=([^"]*)";$/gm))for(const c of['let','var'])types.set('$.'+c+'.glb1_'+m[1],m[2]);
 const info=p.info={slices:{}};if(p.ltfSlices)for(const k in p.ltfSlices){const f=p.ltfSlices[k];let s=f.toString(),r=null;try{s=hoist(s,k)}catch(e){info.err=String(e)}try{r=trim(s,k,types)}catch(e){info.err=String(e)}try{p.ltfSlices[k]=make(once(r||s),f);info.slices[k]=[s.length,(r||s).length]}catch(e){info.err=String(e)}}
 try{const f=make(lazy(once(src)),p.fn);if(p.fn._ltfSlices)f._ltfSlices=p.ltfSlices;p.fn=f}catch(e){info.err=String(e)}return p}
// рисунките се записват накрая, а не след всяка свещ
function patch(P){const I=P.PineTS.prototype,o=I._initializeContext;if(!o||I.__fast)return;I.__fast=true;I._initializeContext=function(...a){const c=o.apply(this,a);
 c.__here=t=>{if(c.isSecondaryContext)return true;if(Array.isArray(t)&&t.length===2&&typeof t[1]==='string')t=t[0];if(t&&typeof t==='object'&&typeof t.get==='function')t=t.get(0);t=String(t??'');const f=x=>{x=String(x).toUpperCase();return/^[DWM]$/.test(x)?'1'+x:x};return t===''||f(t)===f(c.timeframe)};
 for(const h of c._drawingHelpers||[]){const s=h.syncToPlot;if(typeof s==='function')h.syncToPlot=function(){if(c.isSecondaryContext)return;if(c.idx>=c.length-1||c.idx%100===99)return s.call(h)}}return c}}
return{prepare,patch,split,trim,hoist}})();
