/* Аларми, както в TradingView: по цена (пресича, нагоре, надолу, над, под) и от индикатора (alert и alertcondition в кода на Pine).
   Цената се гледа по сделките на Binance, а при металите по спот цената (spot.js), също като графиката.
   Кодът се смята отделно от графиката (собствен работник), затова алармите вървят и на друг пазар, и когато разделът не се вижда.
   Работят, докато терминалът е отворен в поне един раздел. Каквото е станало, докато е бил затворен, се проверява при следващото отваряне.
   mbmt.al = алармите, mbmt.als = докъде е стигнала всяка, mbmt.alh = историята. Всичко е само в браузъра на човека. */
var Alerts=(()=>{'use strict';
const KIND=[['x','Пресича'],['u','Пресича нагоре'],['d','Пресича надолу'],['g','По-висока от'],['l','По-ниска от']],KT=Object.fromEntries(KIND),MAXA=50,MAXC=8,LATE=12e4;
let A,L=[],S={},H=[],lead=false,feed=null,feedK='',unseen=0,cfg={snd:true,ntf:true};
const on=()=>L.filter(a=>a.on),st=id=>S[id]||(S[id]={});
const str=(v,n)=>String(v??'').slice(0,n);
/* пазят се само правилни записи */
const okA=a=>a&&typeof a==='object'&&typeof a.id==='string'&&typeof a.sym==='string'&&(a.k==='p'?KT[a.c]&&Number.isFinite(a.v):a.k==='c'&&typeof a.tf==='string');
const read=()=>{const l=A.LS.get('al',[]);L=Array.isArray(l)?l.filter(okA).slice(0,MAXA):[];const h=A.LS.get('alh',[]);H=Array.isArray(h)?h.slice(0,200):[];const c=A.LS.get('alc',null);if(c&&typeof c==='object')cfg={snd:c.snd!==false,ntf:c.ntf!==false}};
const keep=()=>A.LS.set('al',L);
let dirty=false;const keepS=()=>{if(!lead||!dirty)return;dirty=false;for(const id in S)if(!L.some(a=>a.id===id))delete S[id];A.LS.set('als',S)};
/* промяна в списъка: чете се наново, за да не се загуби промяна от друг раздел */
function edit(f){const l=A.LS.get('al',[]);L=Array.isArray(l)?l.filter(okA):[];f();keep();changed()}
function changed(){A.redraw();badge();if(lead)wire();if(view)view()}

/* ---------- текстове ---------- */
const fx=(s,v)=>A.group(Number(v).toFixed(A.dpOf(s)));
const market=a=>A.mi(a.sym).t,frame=a=>a.k==='c'?A.tfo(a.tf).l:'';
const cond=a=>a.k==='p'?KT[a.c]+' '+fx(a.sym,a.v):a.title+': '+(a.ev||(a.no&&a.no.length?'без '+a.no.join(', '):'всички аларми в кода'));
const FQ={once:'Само веднъж',bar:'Веднъж на свещ',close:'При затваряне на свещта',all:'Всеки път'};
/* видът на една аларма от кода по първите ѝ думи: "ВХОД НАГОРЕ BTCUSDT.P 5m ..." -> ВХОД НАГОРЕ; така може да се чакат само някои от тях */
function kindOf(m,t){const o=[],W=String(m).trim().split(/\s+/),root=t.replace(/\.P$/,'');for(const w of W){if(o.length>=3||w.includes(root))break;const x=w.replace(/\d+([-.,:]\d+)*/g,'').replace(/[^\p{L}_-]+/gu,'');if(!x||(o.length&&/\d/.test(w)&&!/\p{L}{2}/u.test(w)))break;if(o.length&&x!==x.toUpperCase()&&o[0]===o[0].toUpperCase())break;o.push(x)}return o.join(' ')||'Друго'}
function kinds(E,t){const m=new Map();for(const e of E){const k=kindOf(e.m,t);m.set(k,(m.get(k)||0)+1)}return m.size>1&&m.size<=10?[...m.entries()].sort((a,b)=>b[1]-a[1]):[]}
const bare=(k,L)=>{const f=k.split(' ')[0];return L.length>1&&L.every(x=>x[0].startsWith(f+' '))?k.slice(f.length+1):k};
const clock=t=>{const d=new Date(t),n=new Date,h=d.toLocaleTimeString('bg-BG',{hour:'2-digit',minute:'2-digit'});return d.toDateString()===n.toDateString()?h:d.toLocaleDateString('bg-BG',{day:'2-digit',month:'2-digit'})+', '+h};

/* ---------- известие: на екрана, звук, от браузъра ---------- */
let ac=null;const wake=()=>{try{ac=ac||new AudioContext;if(ac.state==='suspended')ac.resume()}catch{}};
function beep(){if(!cfg.snd)return;wake();if(!ac)return;const t=ac.currentTime+.02;[[880,0],[1174.7,.16],[880,.42],[1174.7,.58]].forEach(([f,d])=>{const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.28,t+d+.015);g.gain.exponentialRampToValueAtTime(.001,t+d+.3);o.connect(g).connect(ac.destination);o.start(t+d);o.stop(t+d+.32)})}
const perm=()=>'Notification'in window?Notification.permission:'none';
const askPerm=async()=>{if(perm()!=='default')return perm();try{return await Notification.requestPermission()}catch{return perm()}};
function push(e){if(!cfg.ntf||perm()!=='granted')return;try{const n=new Notification(e.n,{body:e.m,icon:'../icon-96.png',tag:e.id});n.onclick=()=>{window.focus();n.close();A.go(e.sym,e.tf||undefined)}}catch{/* на телефон браузърът иска друг начин; остава известието на екрана */}}
function toast(e){let b=document.getElementById('toasts');if(!b){b=A.el('div',{id:'toasts',role:'alert'});b.setAttribute('popover','manual');document.body.append(b)}
 const x=A.el('div',{className:'toast'+(e.late?' late':'')},A.el('button',{type:'button',className:'tb',title:'Отвори графиката',on:{click:()=>{shut();A.go(e.sym,e.tf||undefined)}}},A.el('b',{},e.n),A.el('span',{},e.m),A.el('small',{},clock(e.t)+(e.late?', докато терминалът беше затворен':''))),A.el('button',{type:'button',className:'tx',ariaLabel:'Затвори известието',on:{click:()=>shut()}},'✕')),
  shut=()=>{x.remove();if(!b.children.length)try{b.hidePopover()}catch{}};
 b.prepend(x);while(b.children.length>4)b.lastChild.remove();/* над отворен прозорец също се вижда */try{if(b.matches(':popover-open'))b.hidePopover();b.showPopover()}catch{}}
function fire(a,e){const ev={id:a.id+'-'+Math.round(e.t)+'-'+Math.random().toString(36).slice(2,6),sym:a.sym,tf:a.k==='c'?a.tf:'',n:market(a)+(frame(a)?', '+frame(a):''),m:str(e.m||a.msg||cond(a),600),t:e.t,late:!!e.late};
 H=A.LS.get('alh',[]);if(!Array.isArray(H))H=[];H.unshift(ev);H=H.slice(0,200);A.LS.set('alh',H);return ev}
/* няколко наведнъж (след отваряне): последните четири на екрана, един звук */
function tell(E){if(!E.length)return;unseen+=E.length;for(const e of E.slice(-4))toast(e);const l=E.at(-1);push(E.length>1&&l.late?{...l,n:'Аларми: '+E.length,m:E.slice(-3).map(e=>e.n+': '+e.m).join('\n')}:l);beep();badge();if(view)view()}
function badge(){const b=A.$('balr');if(!b)return;const i=b.querySelector('i')||b.appendChild(A.el('i',{}));i.textContent=unseen>99?'99+':unseen||'';i.hidden=!unseen}

/* ---------- аларми по цена ---------- */
/* една нова цена: true = условието е изпълнено. z.d е страната, от която е била цената (1 над, -1 под, 0 точно на нивото) */
function hit(a,z,p){const d=Math.sign(p-a.v),o=z.d;z.d=d;if(a.c==='g')return d>0;if(a.c==='l')return d<0;if(!o||d===o)return false;return a.c==='x'||(a.c==='u'?o<0:o>0)}
function price(a,p,t,late,E){const z=st(a.id);z.t=t;dirty=true;if(!hit(a,z,p)||!a.on)return;if(a.f!=='once'&&z.f&&t-z.f<6e4)return;z.f=t;if(a.f==='once'){a.on=false;a.done=t;doneQ.add(a.id)}E.push(fire(a,{t,late,m:[a.msg,cond(a)].filter(Boolean).join('\n')}))}
/* сработилите „само веднъж“ се записват в списъка (без да се губят промени от друг раздел) */
const doneQ=new Set();function flush(){if(!doneQ.size)return;const q=new Set(doneQ);doneQ.clear();const now=A.now();edit(()=>{for(const a of L)if(q.has(a.id)){a.on=false;a.done=now}})}
function onPrice(s,p,t){if(!(p>0))return;const E=[];for(const a of L)if(a.on&&a.k==='p'&&a.sym===s){const z=st(a.id);if(z.wait){z.next=[p,t];continue}price(a,p,t,false,E)}if(E.length){flush();tell(E)}}
/* цената за времето, в което терминалът не е гледал: по свещите на Binance */
async function gap(a){const z=st(a.id),from=z.t,now=A.now();if(!from||now-from<4000||z.wait||!a.on)return;z.wait=true;const E=[];
 try{const g=now-from,[iv,ms]=[['1m',6e4],['5m',3e5],['1h',36e5],['1d',864e5]].find(x=>g<=x[1]*900)||['1d',864e5],k=await A.KL(a.sym,iv,1000,'&startTime='+Math.floor(from/ms)*ms);
  for(const c of k){const o=+c[0],e=Math.min(+c[6],now),up=+c[4]>=+c[1];if(e<from)continue;const P=o<from?[+c[4]]:up?[+c[1],+c[3],+c[2],+c[4]]:[+c[1],+c[2],+c[3],+c[4]];for(const p of P)if(a.on)price(a,p,e,now-e>LATE||g>LATE,E)}}catch{z.t=from}
 finally{z.wait=false}if(z.next&&a.on){const[p,t]=z.next;price(a,p,t,false,E)}z.next=null;if(E.length){flush();tell(E)}}
const gaps=()=>{for(const a of on())if(a.k==='p')gap(a)};
/* една връзка за всички пазари с аларма; markPrice идва всяка секунда и на тих пазар, по него се вижда, че връзката е жива */
function wire(){const s=[...new Set(on().filter(a=>a.k==='p').map(a=>a.sym))].sort(),k=s.join();if(k===feedK)return;feedK=k;feed&&feed.close();feed=null;if(!k)return;
 feed=A.sock(A.WS+s.map(x=>x.toLowerCase()).map(x=>x+'@aggTrade/'+x+'@markPrice@1s').join('/'),m=>{if(m.e==='aggTrade'){if(!A.isSpot(m.s))onPrice(m.s,+m.p,m.T)}else if(m.e==='markPriceUpdate'&&A.isSpot(m.s)&&!A.shut(m.E))onPrice(m.s,A.spotP(m.s,m.i),m.E)},gaps,15000);gaps()}

/* ---------- аларми от код на Pine и от индикатора на клуба ---------- */
let wk=null,seq=0,run=null;const Q=[],B=new Map();
const code=a=>{const s=A.scripts().find(x=>x.id===a.s);return s?A.onC(s):null},inputs=a=>{const x=A.inds().find(i=>i.id===a.i);return(x?x.inp:a.inp)||{}};
/* свещите за алармата: 1000 в началото, после само новите */
async function bars(s,f){const k=s+'|'+f,T=A.tfs(s,f),now=A.now(),h=B.get(k),l=h&&h.at(-1);let b;
 if(!l||h.length>1900||now-l.timestamp>T.ms*400)b=(await A.past(s,T)).b;
 else{const base=A.tfo(f).from,n=Math.min(1500,(Math.ceil((now-l.timestamp)/T.ms)+2)*Math.max(1,T.k)+2);let z=(await A.KL(s,base,n)).map(A.kl);if(T.k>1){const c=z[0]&&z[0].timestamp!==T.at(z[0].timestamp);z=A.fold(z,T);if(c)z.shift()}if(!z.length)return h;if(z[0].timestamp>T.next(l.timestamp))b=(await A.past(s,T)).b;else b=h.filter(q=>q.timestamp<z[0].timestamp).concat(z)}
 B.set(k,b);if(B.size>24)B.delete(B.keys().next().value);return b}
const kill=()=>{if(wk)wk.terminate();wk=null};
function calc(o){return new Promise((ok,no)=>{if(!wk){wk=new Worker('pine-worker.js?10')}const q=++seq,t=setTimeout(()=>{kill();no(Error('TIMEOUT'))},60000);wk.onmessage=({data})=>{if(data.seq!==q)return;clearTimeout(t);data.ok?ok(data):no(Error(data.er?(data.er.l?'Ред '+data.er.l+': ':'')+data.er.m:data.err))};wk.onerror=()=>{clearTimeout(t);kill();no(Error('ERR'))};wk.postMessage({...o,id:'al',seq:q})})}
/* al = какво е пратил кодът: i = кое извикване, t = начало на свещта, m = текст, f = колко често, n = име (alertcondition) */
async function ask(a,since){if(a.s==='club')return A.club(a.sym,A.tfo(a.tf).pine,inputs(a));const c=code(a);if(c==null)throw Error('NOCODE');const b=await bars(a.sym,a.tf);if(!b.length)throw Error('NODATA');
 return calc({code:c,inputs:inputs(a),bars:b.map(d=>({openTime:d.timestamp,open:d.open,high:d.high,low:d.low,close:d.close,volume:d.volume||0})),sym:a.sym,tf:A.tfo(a.tf).pine,info:A.info(a.sym),view:[b[Math.max(0,b.length-150)].timestamp,b.at(-1).timestamp],al:since})}
const chain=[];let busy=false;const solo=f=>new Promise((ok,no)=>{chain.push([f,ok,no]);turn()});async function turn(){if(busy)return;const x=chain.shift();if(!x)return;busy=true;try{x[1](await x[0]())}catch(e){x[2](e)}finally{busy=false;turn()}}
async function check(a){const z=st(a.id);if(z.run)return;z.run=true;z.at=Date.now();
 try{const r=await solo(()=>ask(a,z.b||0));if(!L.includes(a)||!a.on)return;z.ms=r.ms||0;z.er='';const E=[],now=A.now(),sent=z.s||(z.s={});z.live=r.live;
  if(z.b==null)z.b=r.conf;else for(const e of r.al){if(e.t<=z.b)continue;const conf=e.t<=r.conf;if(a.ev?e.n!==a.ev:e.c)continue;if(!a.ev&&a.no&&a.no.includes(kindOf(e.m,market(a))))continue;if((a.ev?a.f==='close':e.f==='once_per_bar_close')&&!conf)continue;
    const k=e.i+'|'+e.t+(!a.ev&&e.f==='all'?'|'+e.m:'');if(sent[k])continue;sent[k]=1;const t=conf&&e.e<now-LATE?e.e:now;E.push(fire(a,{t,late:conf&&now-e.e>LATE+A.tfo(a.tf).ms*.5,m:[a.msg,e.m||(a.ev?a.title+': '+a.ev:'')].filter(Boolean).join('\n')}));if(a.f==='once'){a.on=false;doneQ.add(a.id);break}}
  if(r.conf>z.b)z.b=r.conf;for(const k in sent)if(+k.split('|')[1]<=z.b)delete sent[k];z.e=r.end;dirty=true;if(E.length){flush();tell(E)}else if(view)view()}
 catch(e){z.er=String(e&&e.message||e);z.n=(z.n||0)+1;if(view)view()}finally{z.run=false;z.at=Date.now()}}
/* свещта се смята веднага щом затвори; между свещите само ако кодът праща аларма и на отворена свещ (TP, стоп) */
function due(){const now=A.now(),load=L.filter(a=>a.on&&a.k==='c').length;for(const a of L)if(a.on&&a.k==='c'){const z=st(a.id);if(z.run)continue;const w=Date.now()-(z.at||0),shut=z.e&&now>z.e+1500;
  if(z.er){if(w>Math.min(3e5,15000*(z.n||1)))check(a);continue}z.n=0;if(z.b&&z.e&&now>z.e&&A.isSpot(a.sym)&&A.shut(now)){if(w>6e5)check(a);continue}if(!z.e||(shut&&w>Math.min(3e4,4000+(now-z.e)/20)))check(a);else if(z.live&&(!a.ev||a.f!=='close')&&w>Math.max(20000,(z.ms||0)*6*load))check(a)}}

/* ---------- прозорец „Аларми“ ---------- */
let view=null,tab='on';
const NOTE='Алармите работят, докато терминалът е отворен в браузъра, може и в друг раздел. Ако е бил затворен, при отваряне казва какво е станало междувременно.';
const err=e=>({NOCODE:'Кодът е изтрит. Алармата не може да работи.',NODATA:'Няма свещи за този пазар.',TIMEOUT:'Смятането отне повече от 60 секунди. Опитвам пак.',PCOFF:'Компютърът, който смята индикатора на клуба, е изключен. Опитвам пак.',NOAL:'Индикаторът на клуба още не праща аларми.'})[e]||'Не успях да сметна кода. Опитвам пак.';
function stat(a){const z=S[a.id]||{};if(!a.on)return a.done?['Сработи '+clock(a.done),'off']:['На пауза','off'];if(a.k==='c'&&z.er)return[err(z.er),'bad'];if(a.k==='c'&&!z.b&&lead)return['Подготвям…','on'];return['Активна','on']}
function open(t){const d=A.$('dlg');if(d.open)d.close();if(t)tab=t;unseen=0;badge();const box=A.el('div',{className:'alr'});view=()=>{if(d.open&&d.contains(box))draw()};
 const T=(k,x)=>A.el('button',{type:'button',className:tab===k?'on':'',on:{click:()=>{tab=k;draw()}}},x),ib=(t,p,f,c)=>{const b=A.el('button',{type:'button',title:t,ariaLabel:t,className:c||'',on:{click:f}},A.icon(p));return b};
 function draw(){unseen=0;badge();const y=box.querySelector('.al')?.scrollTop||0,rows=tab==='on'?L.map(a=>{const[x,c]=stat(a);return A.el('div',{className:'ar'+(a.on?'':' off')},A.badge(a.sym),A.el('button',{type:'button',className:'am',title:'Отвори графиката',on:{click:()=>{d.close();A.go(a.sym,a.k==='c'?a.tf:undefined)}}},A.el('b',{},market(a)+(frame(a)?', '+frame(a):'')),A.el('span',{},cond(a)),A.el('small',{className:c},x+(a.on?' · '+(a.k==='c'&&!a.ev?'както е в кода':FQ[a.f]):''))),
    ib(a.on?'Пауза':'Пусни пак',a.on?'M9 5v14M15 5v14':'M7 5l12 7-12 7z',()=>edit(()=>{const q=L.find(x=>x.id===a.id);if(!q)return;q.on=!q.on;delete q.done;delete S[q.id];const p=q.k==='p'&&A.last(q.sym);if(q.on&&p)Object.assign(st(q.id),{d:Math.sign(p-q.v),t:A.now()})})),
    ib('Промени','M4 20h4L19 9l-4-4L4 16zM13 7l4 4',()=>create({edit:a})),ib('Изтрий','M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',()=>edit(()=>{L=L.filter(x=>x.id!==a.id);delete S[a.id]})))})
   :H.map(e=>A.el('button',{type:'button',className:'ah',title:'Отвори графиката',on:{click:()=>{d.close();A.go(e.sym,e.tf||undefined)}}},A.badge(str(e.sym,40)),A.el('b',{},str(e.n,80)),A.el('span',{},str(e.m,600)),A.el('small',{},clock(e.t)+(e.late?', докато терминалът беше затворен':''))));
  const p=perm(),chk=(l,v,f)=>{const i=A.el('input',{type:'checkbox',checked:v,on:{change:()=>f(i.checked)}});return A.el('label',{className:'ck'},i,l)},save=()=>{A.LS.set('alc',cfg);draw()};
  box.replaceChildren(A.el('div',{className:'dh'},A.el('h2',{},'Аларми'),A.el('button',{type:'button',className:'x',ariaLabel:'Затвори',on:{click:()=>d.close()}},'✕')),A.el('div',{className:'tabs'},T('on','Аларми'+(L.length?' ('+L.length+')':'')),T('log','История'+(H.length?' ('+H.length+')':''))),
   A.el('div',{className:'al'},...(rows.length?rows:[A.el('p',{className:'hint'},tab==='on'?'Още нямаш аларми. Натисни „Нова аларма“ или десен бутон на графиката върху цената, която чакаш.':'Още нищо не е сработило.')])),
   A.el('div',{className:'as'},chk('Звук',cfg.snd,v=>{cfg.snd=v;if(v)beep();save()}),chk('Известие от браузъра',cfg.ntf&&p==='granted',async v=>{cfg.ntf=v;if(v){const r=await askPerm();if(r==='denied')A.say('Известията са спрени в браузъра. Пускат се от катинара до адреса на сайта.',8000)}save()}),A.el('button',{type:'button',className:'jp',on:{click:()=>{const e={id:'test'+Date.now(),sym:A.sym(),tf:'',n:'Проба',m:'Така изглежда и звучи една аларма.',t:A.now()};toast(e);push(e);beep()}}},'Пробвай'),tab==='log'&&H.length?A.el('button',{type:'button',className:'jp',on:{click:()=>{H=[];A.LS.set('alh',H);draw()}}},'Изчисти историята'):null),
   A.el('p',{className:'hint'},NOTE),A.el('div',{className:'act'},A.el('button',{type:'button',on:{click:()=>d.close()}},'Затвори'),A.el('button',{type:'button',className:'go',on:{click:()=>create()}},'Нова аларма')));const q=box.querySelector('.al');if(q)q.scrollTop=y}
 d.onclose=()=>{if(!d.open)view=null};d.replaceChildren(box);draw();d.showModal()}

/* ---------- прозорец „Нова аларма“ ---------- */
function create(o={}){if(!A.ready())return A.say('Изчакай графиката да се зареди и опитай пак.');const a=o.edit;if(!a){if(A.isTV(A.sym()))return A.say('За '+A.mi(A.sym()).t+' има само готовата графика на TradingView и тя не ни дава цената. Аларма за този пазар се слага вътре в TradingView.',9000);if(!A.ours())return}
 const s=a?a.sym:A.sym(),f=a&&a.k==='c'?a.tf:A.tf(),d=A.$('dlg');if(d.open)d.close();view=null;wake();
 const src=[];for(const x of A.inds()){if(x.k==='p'){const q=A.scripts().find(y=>y.id===x.s);if(q&&!src.some(y=>y.s===q.id))src.push({s:q.id,i:x.id,inp:x.inp,has:/\balert(condition)?\s*\(/.test(q.code),t:(x.R&&x.R.meta&&(x.R.meta.short||x.R.meta.title))||q.name})}else if(x.k==='s')src.push({s:'club',i:x.id,inp:x.inp,has:true,t:A.clubName()})}
 /* първо тези, които имат аларми в кода */src.sort((x,y)=>!!y.has-!!x.has);
 if(a&&a.k==='c'&&!src.some(x=>x.s===a.s))src.push({s:a.s,i:a.i,inp:a.inp,t:a.title});
 const sel=(L,v,lab)=>{const e=A.el('select',{ariaLabel:lab});for(const[k,t]of L)e.append(A.el('option',{value:k,selected:k===v},t));return e},last=A.last(s),dp=A.dpOf(s),
  on1=sel([['p','Цена'],...src.map((x,i)=>['c'+i,x.t])],a&&a.k==='c'?'c'+src.findIndex(x=>x.s===a.s):o.code&&src.length?'c0':'p','Какво следи алармата'),
  kd=sel(KIND,a&&a.k==='p'?a.c:'x','Условие'),val=A.el('input',{type:'number',step:'any',required:true,value:a&&a.k==='p'?a.v:Number(o.v??last??0).toFixed(dp),ariaLabel:'Цена'}),evs=A.el('select',{ariaLabel:'Коя аларма от кода'}),fq=A.el('select',{ariaLabel:'Колко пъти'}),msg=A.el('textarea',{rows:2,value:a?a.msg||'':'',placeholder:'По желание',ariaLabel:'Съобщение'}),info=A.el('p',{className:'hint',role:'status'}),ks=A.el('div',{className:'ks'}),
  rp=A.el('div',{className:'rw'},kd,val),re=A.el('div',{className:'rw'},evs),lf=A.el('label',{},'Колко пъти',fq),go=A.el('button',{type:'submit',className:'go'},a?'Запази':'Създай');let pr=null,n=0,no=new Set(a&&a.no||[]);
 const cur=()=>on1.value==='p'?null:src[+on1.value.slice(1)],freq=()=>{const c=cur(),v=fq.value||(a&&a.f),X=!c?[['once',FQ.once],['all','Всеки път (най-често веднъж в минута)']]:[['once',FQ.once],['bar',FQ.bar],['close',FQ.close]];lf.hidden=!!c&&!evs.value;fq.replaceChildren(...X.map(([k,t])=>A.el('option',{value:k,selected:k===(X.some(x=>x[0]===v)?v:c?'close':'once')},t)))};
 async function probe(){const c=cur(),q=++n;rp.hidden=!!c;re.hidden=!c;pr=null;ks.replaceChildren();go.disabled=!!c;freq();if(!c){info.textContent=(last?'Сега е '+fx(s,last)+'. ':'')+(A.energy(s)?'Алармата следи цената на нашата графика, а не тази от списъка вдясно.':'');return}
  evs.replaceChildren(A.el('option',{value:''},'Проверявам кода…'));info.textContent='Смятам последните свещи, за да видя какви аларми има в кода…';
  try{const r=await solo(()=>ask({s:c.s,i:c.i,inp:c.inp,sym:s,tf:f},0));if(q!==n||!d.open||!F.isConnected)return;pr=r;const any=r.al.filter(e=>!e.c),has=r.any||any.length,w=a&&a.k==='c'?a.ev||'':has?'':(r.ac[0]||'');
   evs.replaceChildren(...[has?['','Всички аларми в кода (alert)']:null,...r.ac.map(x=>[x,x])].filter(Boolean).map(([k,t])=>A.el('option',{value:k,selected:k===w},t)));go.disabled=!evs.children.length;
   if(!evs.children.length){evs.append(A.el('option',{value:''},'Няма'));info.textContent='В този код няма аларми. Добавя се ред с alert(…) или alertcondition(…).';return}show()}
  catch(e){if(q!==n||!d.open||!F.isConnected)return;evs.replaceChildren(A.el('option',{value:''},'Не стана'));info.textContent=/^[A-Z]+$/.test(e.message)?err(e.message):'Кодът не се сметна: '+e.message}}
 function show(){freq();if(!pr)return;const v=evs.value,all=pr.al.filter(e=>v?e.n===v:!e.c),K=v?[]:kinds(all,A.mi(s).t);
  ks.replaceChildren(...K.map(([k,c])=>{const i=A.el('input',{type:'checkbox',checked:!no.has(k),on:{change:()=>{i.checked?no.delete(k):no.add(k);show()}}});return A.el('label',{className:'ck'},i,bare(k,K),A.el('small',{},c))}));if(K.length)go.disabled=K.every(x=>no.has(x[0]));const E=all.filter(e=>!K.length||!no.has(kindOf(e.m,A.mi(s).t))),l=E.at(-1);info.replaceChildren(A.mi(s).t+', '+A.tfo(f).l+', с настройките от графиката. ',E.length?'За последните '+pr.n+' свещи щеше да звънне '+E.length+(E.length===1?' път':' пъти')+'. Последно '+clock(l.e<A.now()?l.e:l.t)+': „'+str(l.m||v,160)+'“':'За последните '+pr.n+' свещи не е имало нито една.')}
 on1.onchange=probe;evs.onchange=show;
 const F=A.el('form',{className:'nal',on:{submit:async e=>{e.preventDefault();const c=cur(),now=A.now(),x=a?{...a}:{id:A.uid(),at:now};for(const k of['v','c','s','i','inp','title','ev','tf','done','no'])delete x[k];Object.assign(x,{sym:s,on:true,msg:str(msg.value.trim(),300)});
   if(c){if(!pr)return;Object.assign(x,{k:'c',tf:f,s:c.s,i:c.i,inp:c.inp,title:str(c.t,60),ev:evs.value,f:evs.value?fq.value:'code',...(!evs.value&&no.size?{no:[...no]}:{})});if(!a&&L.filter(q=>q.k==='c'&&q.on).length>=MAXC)return A.say('Може до '+MAXC+' аларми от код едновременно. Спри някоя, за да не се бави компютърът.',7000)}
   else{const v=+val.value;if(!(v>0))return A.say('Напиши цена.');Object.assign(x,{k:'p',c:kd.value,v,f:fq.value});const p=A.last(s);if((x.c==='g'&&p>v)||(x.c==='l'&&p<v)){info.textContent='Цената вече е '+(x.c==='g'?'над':'под')+' '+fx(s,v)+'. Избери друго ниво или „Пресича“.';return}}
   if(!a&&L.length>=MAXA)return A.say('Може до '+MAXA+' аларми. Изтрий някоя стара.');if(cfg.ntf)askPerm();
   delete S[x.id];const z=st(x.id);if(x.k==='p'){z.d=Math.sign((A.last(s)||0)-x.v);z.t=now}else{z.b=pr.conf;z.e=pr.end;z.live=pr.live;z.ms=pr.ms;z.at=Date.now()}dirty=true;if(!lead)A.LS.set('als',{...A.LS.get('als',{}),[x.id]:z});
   edit(()=>{const i=L.findIndex(q=>q.id===x.id);i<0?L.unshift(x):L[i]=x});keepS();d.close();A.say('Алармата е готова: '+market(x)+(frame(x)?', '+frame(x):'')+', '+cond(x)+'.',5000)}}},
  A.el('h2',{},(a?'Промени алармата: ':'Нова аларма: ')+A.mi(s).t+(a&&a.k==='c'||src.length?', '+A.tfo(f).l:'')),A.el('label',{},'Условие',on1),rp,re,ks,lf,A.el('label',{},'Съобщение',msg),info,A.el('div',{className:'act'},A.el('button',{type:'button',on:{click:()=>{d.close();open('on')}}},'Всички аларми'),A.el('button',{type:'button',on:{click:()=>d.close()}},'Отказ'),go));
 /* close идва със закъснение, затова не пипа нищо на отворения след него прозорец */d.onclose=null;d.replaceChildren(F);d.showModal();probe();if(!cur())val.select()}

/* ---------- десен бутон върху графиката ---------- */
function menu(e,v){let m=A.$('cm');if(!m){m=A.el('div',{id:'cm',role:'menu'});document.body.append(m);const off=x=>{if(!m.hidden&&!(x&&m.contains(x.target)))m.hidden=true};addEventListener('pointerdown',off,true);addEventListener('blur',()=>off());addEventListener('resize',()=>off());addEventListener('keydown',x=>{if(x.key==='Escape')off()})}
 const it=(t,k,f)=>A.el('button',{type:'button',role:'menuitem',on:{click:()=>{m.hidden=true;f()}}},t,k?A.el('small',{},k):null),s=A.sym();
 m.replaceChildren(it('Аларма на '+fx(s,v),'',()=>create({v:+v.toFixed(A.dpOf(s))})),A.inds().some(x=>x.k!=='b')?it('Аларма от индикатора','',()=>create({code:true})):'',it('Всички аларми','',()=>open('on')));m.hidden=false;m.style.left=Math.min(e.clientX,innerWidth-m.offsetWidth-6)+'px';m.style.top=Math.min(e.clientY,innerHeight-m.offsetHeight-6)+'px'}

/* ---------- старт ---------- */
/* алармите ги следи само един раздел; ако се затвори, поема следващият */
function boss(){lead=true;const s=A.LS.get('als',{});S=s&&typeof s==='object'&&!Array.isArray(s)?s:{};for(const id in S){const z=S[id];if(!z||typeof z!=='object')delete S[id];else{delete z.run;delete z.wait;delete z.next;delete z.at;delete z.er;z.e=0}}
 wire();gaps();const tick=()=>{due()};/* часовникът е в работник, защото в скрит раздел браузърът забавя setInterval до веднъж в минута */
 try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000)'],{type:'text/javascript'})));w.onmessage=tick;w.onerror=()=>setInterval(tick,1000)}catch{setInterval(tick,1000)}
 setInterval(keepS,5000);addEventListener('pagehide',keepS);document.addEventListener('visibilitychange',()=>{keepS();if(!document.hidden)gaps()});tick()}
function start(api){A=api;read();badge();for(const e of['pointerdown','keydown'])addEventListener(e,wake,{once:true});
 addEventListener('storage',e=>{if(e.key==='mbmt.al'){const o=L;read();/* новите аларми от друг раздел носят и откъде тръгват */if(lead){const s=A.LS.get('als',{});for(const a of L){const b=o.find(x=>x.id===a.id);if((!b||JSON.stringify(b)!==JSON.stringify(a))&&s[a.id]&&!doneQ.has(a.id))S[a.id]={...s[a.id],e:0}}}changed()}else if(e.key==='mbmt.alh'&&!lead){const n=(H[0]||{}).id,o=H;read();const i=n?H.findIndex(x=>x.id===n):H.length,E=H.slice(0,i<0?0:i);if(E.length&&H.length>=o.length){unseen+=E.length;if(!document.hidden)for(const x of E.slice(0,4).reverse())toast(x);badge()}if(view)view()}else if(e.key==='mbmt.alc')read()});
 if(navigator.locks)navigator.locks.request('mbmt-al',()=>new Promise(()=>{boss()}));else boss()}
return{start,open,create,menu,lines:s=>L.filter(a=>a.on&&a.k==='p'&&a.sym===s),state:()=>({L,S,H,lead,cfg}),hit}})();
