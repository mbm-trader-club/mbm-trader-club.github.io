/* Вход с Discord, общ за новините и за терминала. Вътре влизат само хората от сървъра на клуба:
   проверката е при всяко отваряне и после на всеки час. Паролата и съобщенията остават в Discord.
   На нашия сървър (не на github.io) сървърът на клуба казва и ролите: роля за сайта и роля за индикатора на клуба,
   и дава бисквитка, без която сървърът не пуска нито една страница (входът е на /login/).
   Страницата „Абонамент“ е отворена: там влиза и член без роля (MBM.join), за да си плати; ролята после я дава ботът.
   Приложението на iPhone, iPad и Mac (сайтът, сложен от Safari) има отделна памет от Safari. Ако Discord върне човека в Safari,
   там се показва код (hand), а приложението го приема (paste). Кодът е от Discord, важи веднъж и само за приложението, което е започнало
   входа: тайната към него (PKCE) е само там. Проверката дали човекът е в сървъра е същата. */
{
const CLIENT='1586120252687646732',GUILD='1584245152824950906',API='https://discord.com/api/v10/',DAY=864e5,HOUR=36e5;
const OWN=!(/\.github\.io$/.test(location.hostname)||location.protocol==='file:'),ROOT=new URL('.',document.currentScript.src).href,BACK=ROOT+(OWN?'login/':'terminal/'),HERE=location.origin+location.pathname.replace(/index\.html$/,''),DOOR=OWN&&HERE===BACK;
const get=(k,d=null)=>{try{const v=localStorage.getItem('mbmt.'+k);return v==null?d:JSON.parse(v)}catch{return d}},set=(k,v)=>{try{localStorage.setItem('mbmt.'+k,JSON.stringify(v))}catch{}},del=k=>{try{localStorage.removeItem('mbmt.'+k)}catch{}},take=k=>{const v=get(k);del(k);return v};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),form=o=>({method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(o)});
const MSG={out:'Не си в сървъра MBM Trader CLUB. Влез първо в него в Discord и опитай пак.',old:'Входът ти изтече. Влез пак с Discord.',net:'Няма връзка с Discord, за да проверя дали си в сървъра. Опитай пак след минута.',nosite:'В сървъра MBM Trader CLUB нямаш роля за сайта. Вземи абонамент или помоли собственика в Discord. Щом получиш ролята, влез пак.',srv:'Сървърът на сайта не отговаря. Опитай пак след минута.',cookie:'Браузърът не пази бисквитката за входа. Разреши бисквитките за този сайт и опитай пак.'};
// сървърът на клуба: на нашия адрес е на същото място (/api/); на github.io още няма (за проба: адрес в mbmt.api)
const SRV=(a=>typeof a==='string'&&/^(https:\/\/[^\s"<>]+|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?)\/api\/$/.test(a)?a:OWN?location.origin+'/api/':'')(get('api'));
// индикаторът на клуба (💎 CFX VIP): където сайтът има сървър, е той; на github.io е сървърът на клуба в Cloudflare.
// Там се пита само индикаторът: сайтът остава отворен за всеки член на сървъра. (за проба: адрес в mbmt.ind)
const IND=(a=>typeof a==='string'&&/^(https:\/\/[^\s"<>]+|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?)\/api\/$/.test(a)?a:SRV||'https://mbm-trader-club.bogdan-borov1.workers.dev/api/')(get('ind'));
// приложението от Safari; в Chrome и Edge паметта е обща с браузъра и код не трябва
const UA=navigator.userAgent,APP=/AppleWebKit/.test(UA)&&!/Chrome|Chromium|Edg|Android/.test(UA)&&(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches);
const waits=()=>{const k=get('pk');return APP&&k&&/^app\./.test(k.s)&&Date.now()-k.at<9e5?k:null};
const drop=()=>{if(OWN&&SRV)fetch(SRV+'session',{method:'DELETE',keepalive:true}).catch(()=>{})};let sOk=false;
const revoke=t=>fetch(API+'oauth2/token/revoke',{...form({client_id:CLIENT,token:t}),keepalive:true}).catch(()=>{});

/* in = член, out = не е в сървъра, old = входът е изтекъл, net = Discord не отговаря */
async function member(t){try{const c=new AbortController,T=setTimeout(()=>c.abort(),8000),r=await fetch(API+'users/@me/guilds/'+GUILD+'/member',{headers:{Authorization:'Bearer '+t},cache:'no-store',signal:c.signal});clearTimeout(T);
 if(r.ok){const j=await r.json();return{s:'in',name:j.nick||(j.user&&(j.user.global_name||j.user.username))||''}}return{s:r.status===404?'out':r.status===401?'old':'net'}}catch{return{s:'net'}}}
/* роля за сайта и за индикатора на клуба; същата заявка подновява бисквитката на сайта. Ако сървърът не отговаря, отворената страница остава (новите не се зареждат без бисквитка) */
async function rights(t){if(!SRV)return null;try{const c=new AbortController,T=setTimeout(()=>c.abort(),8000),r=await fetch(SRV+'session',{method:'POST',headers:{Authorization:'Bearer '+t},cache:'no-store',signal:c.signal});clearTimeout(T);
 if(r.ok){const j=await r.json();sOk=!!j.site;return{site:!!j.site,sub:!!j.sub,owner:!!j.owner,ind:j.ind||null,link:j.link||''}}if(r.status===403){const j=await r.json().catch(()=>({}));if(j.err==='NOSITE')return{site:false}}return null}catch{return null}}
/* на github.io: ролята за индикатора на клуба и токен за смятането (6 часа; подновява се при всяко отваряне и на всеки час). Не спира сайта */
async function club(t){if(SRV||!IND)return null;try{const c=new AbortController,T=setTimeout(()=>c.abort(),8000),r=await fetch(IND+'session',{method:'POST',headers:{Authorization:'Bearer '+t},cache:'no-store',signal:c.signal});clearTimeout(T);
 if(r.ok){const j=await r.json();return{sub:!!j.sub,owner:!!j.owner,ind:j.ind||null,link:j.link||'',ss:typeof j.sess==='string'?j.sess:'',se:+j.sessExp||0}}if(r.status===403||r.status===401)return{sub:false,owner:false,ss:'',se:0};return null}catch{return null}}
async function check(w){if(w.exp<Date.now())return'old';const m=await member(w.t);if(m.s!=='in')return m.s;const r=await rights(w.t),k=r?null:await club(w.t),n=get('who');if(r&&!r.site)return'nosite';
 if(n&&n.t===w.t){w.ok=Date.now();if(m.name)w.name=m.name;if(r)Object.assign(w,{sub:r.sub,owner:r.owner,ind:r.ind,link:r.link});if(k)Object.assign(w,k);set('who',w)}return'in'}

async function login(o={}){const v=b64(crypto.getRandomValues(new Uint8Array(48))),s=(APP?'app.':'')+b64(crypto.getRandomValues(new Uint8Array(16))),c=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));
 set('pk',{v,s,at:Date.now(),home:HERE!==BACK,...(o.need==='member'?{need:'member'}:{}),...(o.next&&ok(o.next)?{next:o.next}:{})});
 location.href='https://discord.com/oauth2/authorize?'+new URLSearchParams({response_type:'code',client_id:CLIENT,scope:'guilds.members.read',redirect_uri:BACK,state:s,code_challenge:c,code_challenge_method:'S256',...(get('seen')?{prompt:'none'}:{})})}
async function finish(q,k){if(q.get('error'))throw Error('Входът беше отказан. Натисни „Влез с Discord“ и потвърди.');if(!k||q.get('state')!==k.s||Date.now()-k.at>9e5)throw Error('Входът изтече. Опитай пак.');
 let r;try{r=await fetch(API+'oauth2/token',form({client_id:CLIENT,grant_type:'authorization_code',code:q.get('code'),redirect_uri:BACK,code_verifier:k.v}))}catch{throw Error('Няма връзка с Discord. Опитай пак.')}
 if(!r.ok)throw Error('Discord не потвърди входа. Опитай пак.');const j=await r.json(),m=await member(j.access_token);if(m.s!=='in'){del('seen');revoke(j.access_token);throw Error(m.s==='out'?MSG.out:'Discord не отговори. Опитай пак след минута.')}
 // без роля за сайта: входът става само за страницата „Абонамент“ (за да си плати), иначе спира тук
 const R=await rights(j.access_token);if(R&&!R.site&&k.need!=='member'){revoke(j.access_token);throw Error(MSG.nosite)}
 const K=R?null:await club(j.access_token),n=Date.now(),w={name:m.name,t:j.access_token,ok:n,exp:n+Math.min(j.expires_in||604800,604800)*1e3-6e4,...(R?{sub:R.sub,owner:R.owner,ind:R.ind,link:R.link}:{}),...(K||{})};set('who',w);set('seen',1);return w}

/* екранът за вход */
const CSS=`#gate{position:fixed;inset:0;z-index:99;overflow:auto;background:#000;color:#fff;display:grid;place-items:center;padding:24px max(20px,4vw);font:17px/1.5 "Sofia Sans",system-ui,sans-serif}
#gate[hidden]{display:none}#gate>div{display:grid;gap:20px;justify-items:center;width:100%;max-width:440px}#gate img{display:block;width:min(100%,38vh,340px);height:auto;aspect-ratio:1}
#gate section{width:100%;display:grid;gap:16px}#gate h1{margin:0;font:900 clamp(44px,5.4vw,78px)/.9 "Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif;text-wrap:balance}#gate p{margin:0;color:#b9bfcc;max-width:42ch}#gate .err{color:#fff;background:#8c1029;padding:12px 14px;border-radius:4px;max-width:none}#gate .sm{font-size:15px}#gate a{color:#fff;font-weight:600;text-underline-offset:3px}#gate a:focus-visible{outline:3px solid #8fb0ff;outline-offset:3px}
#login{font:700 18px/1 "Sofia Sans",system-ui,sans-serif;color:#000;background:#fff;border:0;border-radius:4px;min-height:54px;padding:0 28px;cursor:pointer;justify-self:stretch}#login:hover{background:#d5ddf2}#login:disabled{background:#30343f;color:#c9cedb;cursor:default}#login:focus-visible{outline:3px solid #8fb0ff;outline-offset:3px}
#gapp{display:grid;gap:10px;border-top:1px solid #30343f;padding-top:16px}#gapp[hidden]{display:none}#gate input{font:16px/1.2 ui-monospace,Menlo,Consolas,monospace;color:#fff;background:#15171d;border:1px solid #30343f;border-radius:4px;min-height:50px;padding:0 14px;width:100%}#gapp button{font:700 17px/1 "Sofia Sans",system-ui,sans-serif;color:#fff;background:none;border:2px solid #fff;border-radius:4px;min-height:50px;cursor:pointer}#gate ol{margin:0;padding-left:24px;display:grid;gap:6px}
@media(min-width:860px){#gate>div{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:center;gap:clamp(32px,5vw,84px);max-width:1080px}#gate img{width:min(100%,78vh);justify-self:end}#login{justify-self:start;min-width:280px}}`;
let box;const css=()=>document.head.append(el('style',{textContent:CSS})),pic=()=>el('img',{src:ROOT+'logo.webp',alt:'',width:512,height:512});const el=(t,p,...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
function gate(on,note,busy){if(!box){if(!on)return;css();
  box=el('main',{id:'gate'},el('div',{},pic(),el('section',{},el('h1',{textContent:'MBM Trader CLUB'}),el('p',{textContent:'Пазарни новини, графики на живо и терминал за чертане. Само за хората от нашия Discord сървър.'}),el('p',{className:'err',id:'gerr',role:'alert'}),el('button',{id:'login',type:'button',onclick:()=>{login().catch(()=>gate(true,'Браузърът не пусна входа. Опитай пак.'));if(APP)setTimeout(late,4000)}}),APP?el('form',{id:'gapp',hidden:true,onsubmit:e=>{e.preventDefault();paste()}},el('p',{textContent:'Discord те върна в Safari, а не тук? Копирай кода, който се показа там, и го постави.'}),el('input',{id:'gin',type:'text',autocomplete:'off',autocapitalize:'off',spellcheck:false,placeholder:'Код от Safari',ariaLabel:'Код от Safari'}),el('button',{type:'submit',textContent:'Влез с кода'})):'',el('p',{className:'sm',textContent:'Виждаме само името ти и дали си в сървъра. Паролата си остава в Discord.'}),OWN?el('p',{className:'sm'},el('a',{href:ROOT+'abonament/'},'Абонаменти и цени')):'')));document.body.append(box);
  // входът е станал в друг прозорец (браузърът и приложението на Windows и Android са с обща памет): влиза и този
  addEventListener('storage',e=>{if(e.key==='mbmt.who'&&e.newValue&&!box.hidden)location.reload()});
  if(APP){addEventListener('pageshow',late);addEventListener('focus',late);document.addEventListener('visibilitychange',late)}}
 late();box.hidden=!on;const e=document.getElementById('gerr'),b=document.getElementById('login');e.textContent=note||'';e.hidden=!note;b.disabled=!!busy;b.textContent=busy?'Проверявам дали си в сървъра…':'Влез с Discord'}

/* приложението от Safari: полето за код стои само докато се чака вход */
function late(){const f=document.getElementById('gapp');if(f)f.hidden=!waits()}
async function paste(){const i=document.getElementById('gin'),k=waits();let c=i.value.trim();if(!c)try{c=(await navigator.clipboard.readText()).trim();i.value=c}catch{}
 if(!k)return gate(true,'Входът изтече. Натисни „Влез с Discord“ още веднъж.');if(!/^[\w.-]{10,200}$/.test(c))return gate(true,'Това не е кодът от Safari. Копирай го пак и го постави в полето.');
 gate(true,'',true);try{await finish(new URLSearchParams({code:c,state:k.s}),k)}catch(e){i.value='';return gate(true,e.message)}
 del('pk');location.replace(k.next&&ok(k.next)?k.next:k.home?ROOT:HERE)}
/* Safari, когато входът е започнат в приложението: показва кода за него */
function hand(code){css();const f=el('input',{readOnly:true,value:code,ariaLabel:'Код за приложението'}),b=el('button',{id:'login',type:'button',textContent:'Копирай кода'});
 b.onclick=async()=>{let y=false;try{await navigator.clipboard.writeText(code);y=true}catch{f.focus();f.setSelectionRange(0,code.length);try{y=document.execCommand('copy')}catch{}}b.textContent=y?'Копирано. Върни се в приложението':'Задръж върху кода и го копирай'};
 document.body.append(el('main',{id:'gate'},el('div',{},pic(),el('section',{},el('h1',{textContent:'Остава една стъпка'}),el('p',{textContent:'Discord потвърди входа, но отвори браузъра вместо приложението.'}),el('ol',{},el('li',{textContent:'Натисни „Копирай кода“.'}),el('li',{textContent:'Отвори приложението MBM Trader.'}),el('li',{textContent:'Постави кода и натисни „Влез с кода“.'})),b,f,el('p',{className:'sm',textContent:'Кодът важи веднъж и само за твоето приложение. Не го пращай на никого.'})))))}

const ok=x=>/^\/(?![\/\\]|api\/|login\/)[^\s]{0,500}$/.test(x);
let tried=0;async function again(){const w=get('who'),n=Date.now();if(!w)return location.reload();if(n-w.ok<HOUR||n-tried<6e5)return;tried=n;const s=await check(w);if(s==='out'||s==='old'||s==='nosite'){del('who');drop();set('note',MSG[s]);location.reload()}else if(s==='net'&&Date.now()-w.ok>DAY)location.reload()}
function pass(w,fn){gate(false);setInterval(again,6e4);document.addEventListener('visibilitychange',()=>document.hidden||again());addEventListener('storage',e=>{if(e.key==='mbmt.who'&&!e.newValue)location.reload()});fn(w)}

window.MBM={
 api:SRV,ind:IND,token:()=>(get('who')||{}).t||'',who:()=>get('who')||{},
 // токенът за индикатора на клуба на github.io (на нашия адрес е бисквитката)
 sess:()=>{const w=get('who')||{};return w.ss&&w.se>Date.now()+6e4?w.ss:''},
 async enter(fn){const q=new URLSearchParams(location.search),back=HERE===BACK&&(q.has('code')||q.has('error')),nx=q.get('next');if(DOOR&&nx&&ok(nx))set('next',nx);
  const fa=back&&q.has('code')&&/^app\./.test(q.get('state')||'')&&(get('pk')||{}).s!==q.get('state');if(back||(DOOR&&nx))history.replaceState(null,'',HERE);if(fa)return hand(q.get('code'));let w=get('who'),note=take('note');
  if(w&&!w.t){del('who');w=null;note='Вече проверяваме при всяко отваряне дали си в сървъра. Влез с Discord още веднъж.'}
  const home=k=>k&&k.home&&HERE===BACK;
  if(w){if(back){const k=take('pk');if(k&&k.next&&ok(k.next))return location.replace(k.next);if(home(k))return location.replace(ROOT)}if(Date.now()-w.ok<6e4&&!DOOR)return pass(w,fn);const t=setTimeout(()=>gate(true,'',true),500),s=await check(w);clearTimeout(t);if(s==='in'||(s==='net'&&Date.now()-w.ok<DAY))return pass(w,fn);if(s!=='net'){del('who');drop()}if(s==='out')del('seen');note=MSG[s]}
  else if(back){gate(true,'',true);const k=take('pk');try{w=await finish(q,k)}catch(e){note=e.message}
   if(k&&k.next&&ok(k.next)){if(!w)set('note',note);return location.replace(k.next)}
   if(home(k)){if(!w)set('note',note);return location.replace(ROOT)}if(w)return pass(w,fn)}
  gate(true,note)},
 // страницата за вход на нашия сървър: щом бисквитката е дадена, връща човека там, откъдето е дошъл
 async home(){const w=get('who');if(SRV&&!sOk&&w)await rights(w.t);if(SRV&&!sOk)return gate(true,MSG.srv);
  let a=[];try{a=JSON.parse(sessionStorage.getItem('mbm.loop')||'[]')}catch{}const n=Date.now();a=a.filter(x=>n-x<3e4);
  if(a.length>=3){try{sessionStorage.removeItem('mbm.loop')}catch{}return gate(true,MSG.cookie)}try{sessionStorage.setItem('mbm.loop',JSON.stringify([...a,n]))}catch{}
  const x=take('next');location.replace(x&&ok(x)?x:ROOT)},
 // страницата „Абонамент“: член на сървъра, и без роля за сайта (w=null: не е влязъл)
 async member(fn){const note=take('note');let w=get('who');if(w&&(!w.t||w.exp<Date.now())){del('who');w=null}
  if(w){const m=await member(w.t);if(m.s==='in'){if(m.name&&m.name!==w.name){w.name=m.name;set('who',w)}}else if(m.s!=='net'){del('who');if(m.s==='out')del('seen');w=null}}
  fn(w,note||'')},
 join(next){return login({need:'member',next:next||location.pathname})},
 // след плащане: пита сървъра наново (роля, бисквитка); 'in' = вече има роля за сайта
 async renew(){const w=get('who');return w?check(w):'old'},
 async leave(){const w=get('who');del('who');if(OWN&&SRV)await fetch(SRV+'session',{method:'DELETE'}).catch(()=>{});if(w&&w.t)await Promise.race([revoke(w.t),new Promise(r=>setTimeout(r,1500))]);location.reload()}};
}
