/* Вход с Discord, общ за новините и за терминала. Вътре влизат само хората от сървъра на клуба:
   проверката е при всяко отваряне и после на всеки час. Паролата и съобщенията остават в Discord. */
{
const CLIENT='1586120252687646732',GUILD='1584245152824950906',API='https://discord.com/api/v10/',DAY=864e5,HOUR=36e5;
const ROOT=new URL('.',document.currentScript.src).href,BACK=ROOT+'terminal/',HERE=location.origin+location.pathname.replace(/index\.html$/,'');
const get=(k,d=null)=>{try{const v=localStorage.getItem('mbmt.'+k);return v==null?d:JSON.parse(v)}catch{return d}},set=(k,v)=>{try{localStorage.setItem('mbmt.'+k,JSON.stringify(v))}catch{}},del=k=>{try{localStorage.removeItem('mbmt.'+k)}catch{}},take=k=>{const v=get(k);del(k);return v};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),form=o=>({method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(o)});
const MSG={out:'Не си в сървъра MBM Trader CLUB. Влез първо в него в Discord и опитай пак.',old:'Входът ти изтече. Влез пак с Discord.',net:'Няма връзка с Discord, за да проверя дали си в сървъра. Опитай пак след минута.'};
const revoke=t=>fetch(API+'oauth2/token/revoke',{...form({client_id:CLIENT,token:t}),keepalive:true}).catch(()=>{});

/* in = член, out = не е в сървъра, old = входът е изтекъл, net = Discord не отговаря */
async function member(t){try{const c=new AbortController,T=setTimeout(()=>c.abort(),8000),r=await fetch(API+'users/@me/guilds/'+GUILD+'/member',{headers:{Authorization:'Bearer '+t},cache:'no-store',signal:c.signal});clearTimeout(T);
 if(r.ok){const j=await r.json();return{s:'in',name:j.nick||(j.user&&(j.user.global_name||j.user.username))||''}}return{s:r.status===404?'out':r.status===401?'old':'net'}}catch{return{s:'net'}}}
async function check(w){if(w.exp<Date.now())return'old';const m=await member(w.t),n=get('who');if(m.s==='in'&&n&&n.t===w.t){w.ok=Date.now();if(m.name)w.name=m.name;set('who',w)}return m.s}

async function login(){const v=b64(crypto.getRandomValues(new Uint8Array(48))),s=b64(crypto.getRandomValues(new Uint8Array(16))),c=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));set('pk',{v,s,at:Date.now(),home:HERE!==BACK});
 location.href='https://discord.com/oauth2/authorize?'+new URLSearchParams({response_type:'code',client_id:CLIENT,scope:'guilds.members.read',redirect_uri:BACK,state:s,code_challenge:c,code_challenge_method:'S256',...(get('seen')?{prompt:'none'}:{})})}
async function finish(q,k){if(q.get('error'))throw Error('Входът беше отказан. Натисни „Влез с Discord“ и потвърди.');if(!k||q.get('state')!==k.s||Date.now()-k.at>9e5)throw Error('Входът изтече. Опитай пак.');
 let r;try{r=await fetch(API+'oauth2/token',form({client_id:CLIENT,grant_type:'authorization_code',code:q.get('code'),redirect_uri:BACK,code_verifier:k.v}))}catch{throw Error('Няма връзка с Discord. Опитай пак.')}
 if(!r.ok)throw Error('Discord не потвърди входа. Опитай пак.');const j=await r.json(),m=await member(j.access_token);if(m.s!=='in'){del('seen');revoke(j.access_token);throw Error(m.s==='out'?MSG.out:'Discord не отговори. Опитай пак след минута.')}
 const n=Date.now(),w={name:m.name,t:j.access_token,ok:n,exp:n+Math.min(j.expires_in||604800,604800)*1e3-6e4};set('who',w);set('seen',1);return w}

/* екранът за вход */
const CSS=`#gate{position:fixed;inset:0;z-index:99;overflow:auto;background:#000;color:#fff;display:grid;place-items:center;padding:24px max(20px,4vw);font:17px/1.5 "Sofia Sans",system-ui,sans-serif}
#gate[hidden]{display:none}#gate>div{display:grid;gap:20px;justify-items:center;width:100%;max-width:440px}#gate img{display:block;width:min(100%,38vh,340px);height:auto;aspect-ratio:1}
#gate section{width:100%;display:grid;gap:16px}#gate h1{margin:0;font:900 clamp(44px,5.4vw,78px)/.9 "Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif;text-wrap:balance}#gate p{margin:0;color:#b9bfcc;max-width:42ch}#gate .err{color:#fff;background:#8c1029;padding:12px 14px;border-radius:4px;max-width:none}#gate .sm{font-size:15px}
#login{font:700 18px/1 "Sofia Sans",system-ui,sans-serif;color:#000;background:#fff;border:0;border-radius:4px;min-height:54px;padding:0 28px;cursor:pointer;justify-self:stretch}#login:hover{background:#d5ddf2}#login:disabled{background:#30343f;color:#c9cedb;cursor:default}#login:focus-visible{outline:3px solid #8fb0ff;outline-offset:3px}
@media(min-width:860px){#gate>div{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:center;gap:clamp(32px,5vw,84px);max-width:1080px}#gate img{width:min(100%,78vh);justify-self:end}#login{justify-self:start;min-width:280px}}`;
let box;const el=(t,p,...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
function gate(on,note,busy){if(!box){if(!on)return;const s=el('style',{textContent:CSS});document.head.append(s);
  box=el('main',{id:'gate'},el('div',{},el('img',{src:ROOT+'logo.webp',alt:'',width:512,height:512}),el('section',{},el('h1',{textContent:'MBM Trader CLUB'}),el('p',{textContent:'Пазарни новини, графики на живо и терминал за чертане. Само за хората от нашия Discord сървър.'}),el('p',{className:'err',id:'gerr',role:'alert'}),el('button',{id:'login',type:'button',onclick:()=>login().catch(()=>gate(true,'Браузърът не пусна входа. Опитай пак.'))}),el('p',{className:'sm',textContent:'Виждаме само името ти и дали си в сървъра. Паролата си остава в Discord.'}))));document.body.append(box)}
 box.hidden=!on;const e=document.getElementById('gerr'),b=document.getElementById('login');e.textContent=note||'';e.hidden=!note;b.disabled=!!busy;b.textContent=busy?'Проверявам дали си в сървъра…':'Влез с Discord'}

let tried=0;async function again(){const w=get('who'),n=Date.now();if(!w)return location.reload();if(n-w.ok<HOUR||n-tried<6e5)return;tried=n;const s=await check(w);if(s==='out'||s==='old'){del('who');set('note',MSG[s]);location.reload()}else if(s==='net'&&Date.now()-w.ok>DAY)location.reload()}
function pass(w,fn){gate(false);setInterval(again,6e4);document.addEventListener('visibilitychange',()=>document.hidden||again());addEventListener('storage',e=>{if(e.key==='mbmt.who'&&!e.newValue)location.reload()});fn(w)}

window.MBM={
 async enter(fn){const q=new URLSearchParams(location.search),back=HERE===BACK&&(q.has('code')||q.has('error'));if(back)history.replaceState(null,'',HERE);let w=get('who'),note=take('note');
  if(w&&!w.t){del('who');w=null;note='Вече проверяваме при всяко отваряне дали си в сървъра. Влез с Discord още веднъж.'}
  const home=k=>k&&k.home&&HERE===BACK;
  if(w){if(back&&home(take('pk')))return location.replace(ROOT);if(Date.now()-w.ok<6e4)return pass(w,fn);const t=setTimeout(()=>gate(true,'',true),500),s=await check(w);clearTimeout(t);if(s==='in'||(s==='net'&&Date.now()-w.ok<DAY))return pass(w,fn);if(s!=='net')del('who');if(s==='out')del('seen');note=MSG[s]}
  else if(back){gate(true,'',true);const k=take('pk');try{w=await finish(q,k)}catch(e){note=e.message}if(home(k)){if(!w)set('note',note);return location.replace(ROOT)}if(w)return pass(w,fn)}
  gate(true,note)},
 async leave(){const w=get('who');del('who');if(w&&w.t)await Promise.race([revoke(w.t),new Promise(r=>setTimeout(r,1500))]);location.reload()}};
}
