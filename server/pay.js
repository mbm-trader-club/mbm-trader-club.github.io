/* Абонаменти: плащане с карта през Stripe и бот в Discord, който сам дава и маха ролите.
   Парите отиват направо в профила на собственика в Stripe; този сървър не вижда карти и не пипа пари.
   Ключовете са само в /etc/mbm/mbm.env на сървъра (STRIPE_KEY, STRIPE_WHSEC, BOT_TOKEN), никога в GitHub.
   Ботът маха само роли, които сам е дал: роля, дадена на ръка от собственика, не се пипа.
   Без ключовете всичко тук е изключено и сайтът работи както преди (ролите ги дава собственикът). */
'use strict';
const crypto=require('node:crypto'),path=require('node:path');
const ROLE=/^\d{5,25}$/,ACTIVE=new Set(['active','trialing','past_due']),FINAL=new Set(['canceled','incomplete_expired']);
const wait=ms=>new Promise(r=>setTimeout(r,ms)),idOf=x=>typeof x==='string'?x:x&&typeof x.id==='string'?x.id:'',isId=x=>typeof x==='string'&&ROLE.test(x);
// STRIPE_PLANS=site:price_xxx:ROLE_ID,full:price_yyy:ROLE_ID (няколко роли за един план: ROLE+ROLE); редът е редът на страницата
function plansOf(s){const out=[];for(const x of String(s||'').split(',').map(v=>v.trim()).filter(Boolean)){const[id,price,r]=x.split(':'),roles=String(r||'').split('+').filter(isId);
 if(/^[a-z0-9_-]{1,20}$/.test(id||'')&&/^price_[A-Za-z0-9]{4,80}$/.test(price||'')&&roles.length&&!out.some(p=>p.id===id))out.push({id,price,roles})}return out}
// Stripe приема полетата като форма: a[b][0][c]=…
const enc=(o,p='',a=new URLSearchParams())=>{for(const[k,v]of Object.entries(o)){if(v==null)continue;const n=p?p+'['+k+']':k;if(typeof v==='object')enc(v,n,a);else a.append(n,String(v))}return a};
const SUBMIT='Абонаментът се подновява сам, докато не го спреш от „Управлявай абонамента“ на сайта. Ролята в Discord идва сама веднага след плащането.';

module.exports=function pay({E,DATA,GUILD,SITE,readJ,writeJ,log,forget,cut,siteOk}){
 const KEY=E.STRIPE_KEY||'',WH=E.STRIPE_WHSEC||'',BOT=E.BOT_TOKEN||'',PLANS=plansOf(E.STRIPE_PLANS),
  SAPI=E.STRIPE_API||'https://api.stripe.com/v1/',DAPI=E.DISCORD_API||'https://discord.com/api/v10/',
  on=!!(KEY&&WH&&BOT&&PLANS.length&&SITE),PROMO=E.STRIPE_PROMO==='1',TOS=E.STRIPE_TOS==='1',TICK=Math.max(6e4,+E.PAY_TICK_MS||36e5),
  SELLER={name:E.SELLER_NAME||'',id:E.SELLER_ID||'',addr:E.SELLER_ADDR||'',email:E.SELLER_EMAIL||''};
 if(!on&&(KEY||WH||BOT||E.STRIPE_PLANS))log('pay: OFF, missing',[!KEY&&'STRIPE_KEY',!WH&&'STRIPE_WHSEC',!BOT&&'BOT_TOKEN',!PLANS.length&&'STRIPE_PLANS',!SITE&&'SITE_URL'].filter(Boolean).join(' '));
 if(E.STRIPE_PLANS&&PLANS.length!==String(E.STRIPE_PLANS).split(',').filter(x=>x.trim()).length)log('pay: some STRIPE_PLANS entries are not valid (plan:price_…:ROLE_ID)');

 /* записът: абонаментите, кой клиент в Stripe е кой човек в Discord, кои роли е дал ботът, кои чакат */
 const F=path.join(DATA,'subs.json'),db={subs:{},cust:{},granted:{},pending:{},events:[],...readJ(F,{})},save=()=>writeJ(F,db);

 async function S(method,p,form,idem){const c=new AbortController,T=setTimeout(()=>c.abort(),15000);
  try{const r=await fetch(SAPI+p,{method,headers:{Authorization:'Bearer '+KEY,...(form?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...(idem?{'Idempotency-Key':idem}:{})},body:form?enc(form).toString():undefined,signal:c.signal});
   const j=await r.json().catch(()=>({}));if(!r.ok){const e=j&&j.error||{};throw Object.assign(Error('STRIPE '+r.status+' '+(e.code||e.type||'')),{st:r.status})}return j}
  finally{clearTimeout(T)}}
 const UA='DiscordBot ('+SITE+', 1)';
 async function D(method,p,why){for(let i=0;i<3;i++){const c=new AbortController,T=setTimeout(()=>c.abort(),10000);
  try{const r=await fetch(DAPI+p,{method,headers:{Authorization:'Bot '+BOT,'User-Agent':UA,...(why?{'X-Audit-Log-Reason':encodeURIComponent(why)}:{})},signal:c.signal});
   if(r.status===429){const j=await r.json().catch(()=>({}));await wait(Math.min(10,+j.retry_after||1)*1e3+100);continue}
   return{st:r.status,j:r.status===204?null:await r.json().catch(()=>null)}}
  catch{if(i===2)return{st:0,j:null};await wait(500)}finally{clearTimeout(T)}}
  return{st:429,j:null}}

 /* абонамент от Stripe -> наш запис. Планът е по цената (price), за да важи и смяната на плана в Stripe. */
 const planOf=s=>{const it=(s.items&&s.items.data)||[];if(!it.length)return PLANS.find(x=>x.id===(s.metadata&&s.metadata.plan))||null;
  for(const i of it){const p=PLANS.find(x=>x.price===(idOf(i.price)||idOf(i.plan)));if(p)return p}return null};
 const endOf=s=>+s.current_period_end||Math.max(0,...((s.items&&s.items.data)||[]).map(i=>+i.current_period_end||0));
 function put(s,d,ev){const old=db.subs[s.id]||{};if(ev&&old.ev&&ev<old.ev)return old;   // по-стара вест, вече имаме по-ново
  const c=idOf(s.customer),p=planOf(s);d=[d,old.d,s.metadata&&s.metadata.discord,db.cust[c]].find(isId)||'';
  const r=db.subs[s.id]={d,c,st:String(s.status||''),plan:p?p.id:'',end:endOf(s)||old.end||0,cancel:!!(s.cancel_at_period_end||s.cancel_at),ev:ev||old.ev||0,at:Date.now()};
  if(c&&d)db.cust[c]=d;return r}
 async function refresh(id,d){try{return put(await S('GET','subscriptions/'+encodeURIComponent(id)),d,Math.floor(Date.now()/1e3))}catch(e){log('pay refresh',id,e.message);return null}}
 const want=d=>{const w=new Set();for(const s of Object.values(db.subs))if(s.d===d&&ACTIVE.has(s.st)){const p=PLANS.find(x=>x.id===s.plan);if(p)for(const r of p.roles)w.add(r)}return w};

 /* ботът: дава липсващите роли и маха само своите, когато абонаментът спре. По един човек наведнъж. */
 const lock=new Map();
 function sync(d){if(!isId(d))return Promise.resolve(null);
  const p=(lock.get(d)||Promise.resolve()).then(()=>sync0(d)).catch(e=>{log('pay sync',d,e&&e.message);db.pending[d]=Date.now();save();return null});
  lock.set(d,p);p.then(()=>{if(lock.get(d)===p)lock.delete(d)});return p}
 async function sync0(d){const W=want(d),G=new Set(db.granted[d]||[]);
  if(!W.size&&!G.size){if(db.pending[d]){delete db.pending[d];save()}return{add:[],rem:[]}}
  const m=await D('GET',`guilds/${GUILD}/members/${d}`);
  // не е в сървъра: няма на кого да се даде; щом влезе, проверката на всеки час (или входът в сайта) я дава
  if(m.st===404){if(W.size)db.pending[d]=Date.now();else delete db.pending[d];delete db.granted[d];save();return{add:[],rem:[],out:true}}
  if(m.st!==200||!m.j)throw Error('member '+m.st);
  const has=new Set(m.j.roles||[]),add=[],rem=[];
  try{for(const r of W)if(!has.has(r)){const x=await D('PUT',`guilds/${GUILD}/members/${d}/roles/${r}`,'Абонамент през сайта');if(x.st!==204)throw Error('add role '+x.st);G.add(r);add.push(r)}
   for(const r of[...G])if(!W.has(r)){if(has.has(r)){const x=await D('DELETE',`guilds/${GUILD}/members/${d}/roles/${r}`,'Абонаментът спря');if(x.st!==204&&x.st!==404)throw Error('remove role '+x.st);rem.push(r)}G.delete(r)}
   delete db.pending[d]}
  finally{if(G.size)db.granted[d]=[...G];else delete db.granted[d];save();
   if(add.length||rem.length){forget(d);const left=[...has,...add].filter(r=>!rem.includes(r));if(rem.length&&!siteOk(d,left))cut(d);log('pay roles',d,'+'+add.length,'-'+rem.length)}}
  return{add,rem,roles:[...has,...add].filter(r=>!rem.includes(r))}}

 // при вход в сайта: ако нещо чака (бил е извън сървъра, ботът не е успял), опитай веднага
 // и ако Stripe не е отговорил при плащането (абонаментът е „incomplete“ у нас), пита го пак
 async function touch(w){if(!on||!w||!isId(w.id))return;const stale=Object.entries(db.subs).filter(([,s])=>s.d===w.id&&s.st==='incomplete'&&Date.now()-s.at<864e5);
  const go=async()=>{for(const[id]of stale)await refresh(id);const W=want(w.id),G=db.granted[w.id]||[];
   if(!db.pending[w.id]&&![...W].some(r=>!w.roles.includes(r))&&!G.some(r=>!W.has(r)&&w.roles.includes(r)))return null;return sync(w.id)};
  const r=await Promise.race([go(),wait(6000).then(()=>null)]);if(r&&r.roles)w.roles=r.roles}

 /* проверка на всеки час: Stripe казва истината за всеки жив абонамент, ботът оправя ролите (ако някоя вест се е изгубила) */
 let busy=false;
 async function tick(){if(!on||busy)return;busy=true;
  try{for(const[id,s]of Object.entries(db.subs)){if(FINAL.has(s.st)){if(Date.now()-s.at>180*864e5)delete db.subs[id];continue}await refresh(id);await wait(200)}
   const ds=new Set([...Object.values(db.subs).map(s=>s.d),...Object.keys(db.granted),...Object.keys(db.pending)].filter(isId));
   for(const d of ds){await sync(d);await wait(300)}save()}
  catch(e){log('pay tick',e&&e.message)}finally{busy=false}}

 /* вест от Stripe (webhook): проверява се подписът, после Stripe се пита направо (вестите може да идват разбъркани) */
 function verify(raw,h){const parts=String(h||'').split(','),t=(parts.find(x=>x.startsWith('t='))||'').slice(2),v=parts.filter(x=>x.startsWith('v1=')).map(x=>x.slice(3));
  if(!/^\d{9,11}$/.test(t)||!v.length||Math.abs(Date.now()/1e3-+t)>300)return null;
  const good=crypto.createHmac('sha256',WH).update(t+'.').update(raw).digest();
  if(!v.some(x=>/^[0-9a-f]{64}$/.test(x)&&crypto.timingSafeEqual(Buffer.from(x,'hex'),good)))return null;
  try{const j=JSON.parse(raw.toString('utf8'));return j&&typeof j.id==='string'&&typeof j.type==='string'?j:null}catch{return null}}
 const raw=(req,max)=>new Promise((ok,no)=>{let n=0;const a=[];req.on('data',x=>{n+=x.length;if(n>max){no(Error('BIG'));req.destroy()}else a.push(x)});req.on('end',()=>ok(Buffer.concat(a)));req.on('error',no)});
 async function handle(ev){const o=ev.data&&ev.data.object||{},t=ev.type;let d='';
  if(t==='checkout.session.completed'||t==='checkout.session.async_payment_succeeded'){
   const sid=idOf(o.subscription);if(o.mode!=='subscription'||!sid)return;
   d=[o.client_reference_id,o.metadata&&o.metadata.discord].find(isId)||'';const c=idOf(o.customer);if(c&&d)db.cust[c]=d;
   if(!db.subs[sid])db.subs[sid]={d,c,st:'incomplete',plan:'',end:0,cancel:false,ev:0,at:Date.now()};else if(d&&!db.subs[sid].d)db.subs[sid].d=d;
   if(!await refresh(sid,d)&&d)db.pending[d]=Date.now()}
  else if(/^customer\.subscription\./.test(t)){if(typeof o.id!=='string')return;d=(await refresh(o.id)||put(o,'',ev.created)).d}
  else if(/^invoice\./.test(t)){const sid=idOf(o.subscription)||idOf(o.parent&&o.parent.subscription_details&&o.parent.subscription_details.subscription);if(!sid)return;const r=await refresh(sid);if(!r)return;d=r.d}
  else return;
  save();if(d)await sync(d)}
 async function hook(req,res,send){if(!on)return send(req,res,404,{ok:false,err:'NOPE'});let b;try{b=await raw(req,1<<20)}catch{return send(req,res,413,{ok:false,err:'BIG'})}
  const ev=verify(b,req.headers['stripe-signature']);if(!ev){log('pay hook: bad signature');return send(req,res,400,{ok:false,err:'SIG'})}
  if(db.events.includes(ev.id))return send(req,res,200,{ok:true});
  try{await handle(ev);db.events.push(ev.id);if(db.events.length>2000)db.events.splice(0,db.events.length-2000);save();return send(req,res,200,{ok:true})}
  catch(e){log('pay hook',ev.type,e&&e.message);return send(req,res,500,{ok:false,err:'ERROR'})}}

 /* цените за страницата „Абонамент“: от Stripe (името и описанието на продукта), пазят се 10 минути */
 let pc={at:0,list:null},pf=null;
 const fetchPlans=async()=>{const list=[];for(const p of PLANS){const x=await S('GET','prices/'+encodeURIComponent(p.price)+'?expand%5B%5D=product'),pr=x.product&&typeof x.product==='object'?x.product:{};
   list.push({id:p.id,name:String(pr.name||p.id).slice(0,80),text:String(pr.description||'').slice(0,400),amount:x.unit_amount,cur:x.currency,every:x.recurring&&x.recurring.interval||'',n:x.recurring&&x.recurring.interval_count||1})}pc={at:Date.now(),list}};
 async function plans(req,res,send){if(!on)return send(req,res,200,{ok:true,on:false,plans:[],seller:SELLER});
  if(!pc.list||Date.now()-pc.at>6e5){try{await(pf||(pf=fetchPlans().finally(()=>{pf=null})))}catch(e){log('pay plans',e.message);if(!pc.list)return send(req,res,503,{ok:false,err:'STRIPE'})}}
  send(req,res,200,{ok:true,on:true,plans:pc.list,seller:SELLER})}

 const mine=d=>Object.values(db.subs).filter(s=>s.d===d).sort((a,b)=>b.at-a.at),custOf=d=>(mine(d).find(s=>s.c)||{}).c||Object.keys(db.cust).find(c=>db.cust[c]===d)||'';
 const tries=new Map(),slow=d=>{const n=Date.now(),a=(tries.get(d)||[]).filter(x=>n-x<6e5);if(a.length>=8)return false;a.push(n);tries.set(d,a);if(tries.size>5000)tries.delete(tries.keys().next().value);return true};
 const routes={
  // плащане: Stripe Checkout (страницата на Stripe); човекът е влязъл с Discord, затова знаем на кого да дадем ролята
  'POST /api/checkout':async(req,w,R,b)=>{if(!on)return[503,{ok:false,err:'NOPAY'}];const p=PLANS.find(x=>x.id===b.plan);if(!p)return[400,{ok:false,err:'BAD'}];
   if(mine(w.id).some(s=>ACTIVE.has(s.st)))return[409,{ok:false,err:'HAVE'}];if(!slow(w.id))return[429,{ok:false,err:'SLOW'}];
   const c=custOf(w.id),meta={discord:w.id,plan:p.id},idem='mbm-'+crypto.createHash('sha256').update([w.id,p.id,c,Math.floor(Date.now()/6e4)].join('|')).digest('hex').slice(0,40);
   try{const s=await S('POST','checkout/sessions',{mode:'subscription',line_items:[{price:p.price,quantity:1}],client_reference_id:w.id,metadata:meta,subscription_data:{metadata:meta},
     success_url:SITE+'abonament/?ok={CHECKOUT_SESSION_ID}',cancel_url:SITE+'abonament/?back=1',locale:'bg',...(c?{customer:c}:{}),...(PROMO?{allow_promotion_codes:'true'}:{}),
     ...(TOS?{consent_collection:{terms_of_service:'required'}}:{}),custom_text:{submit:{message:SUBMIT}}},idem);
    return{ok:true,url:s.url}}catch(e){log('pay checkout',w.id,e.message);return[502,{ok:false,err:'STRIPE'}]}},
  // „Управлявай абонамента“: страницата на Stripe за карта, смяна на плана, спиране и фактури
  'POST /api/portal':async(req,w)=>{if(!on)return[503,{ok:false,err:'NOPAY'}];const c=custOf(w.id);if(!c)return[404,{ok:false,err:'NONE'}];if(!slow(w.id))return[429,{ok:false,err:'SLOW'}];
   try{const s=await S('POST','billing_portal/sessions',{customer:c,return_url:SITE+'abonament/',locale:'bg'});return{ok:true,url:s.url}}catch(e){log('pay portal',w.id,e.message);return[502,{ok:false,err:'STRIPE'}]}},
  'GET /api/sub':async(req,w,R)=>({ok:true,on,site:R.site,sub:R.sub,owner:R.owner,name:w.name||'',wait:!!db.pending[w.id],
   subs:mine(w.id).filter(s=>!FINAL.has(s.st)||Date.now()-s.at<30*864e5).map(s=>({plan:s.plan,st:s.st,on:ACTIVE.has(s.st),end:s.end,cancel:s.cancel}))}),
  'GET /api/subs':async(req,w,R)=>{if(!R.owner)return[403,{ok:false,err:'OWNER'}];return{ok:true,on,pending:Object.keys(db.pending),list:Object.values(db.subs).map(s=>({d:s.d,plan:s.plan,st:s.st,end:s.end,cancel:s.cancel}))}},
 };
 const info=()=>({on,plans:PLANS.map(p=>p.id),active:Object.values(db.subs).filter(s=>ACTIVE.has(s.st)).length,pending:Object.keys(db.pending).length});
 const start=()=>{if(!on)return;setTimeout(tick,+E.PAY_FIRST_MS||3e4).unref();setInterval(tick,TICK).unref()};
 return{on,routes,hook,plans,touch,tick,info,start,sync,db}};
