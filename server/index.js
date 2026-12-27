/* Сървър на клуба: платеният индикатор и проверката на достъпа.
   Кодът на индикатора (наш JavaScript) стои само тук, в DATA_DIR извън хранилището, никога в GitHub.
   Терминалът получава само готовия резултат: линии, зони, надписи и таблица.
   Две роли в сървъра в Discord, и двете ги дава и маха собственикът на ръка:
   - роля за сайта (SITE_ROLES): терминал, новини и „Моят код“; празно = всеки член на сървъра;
   - роля за индикатора (PAID_ROLES): платеният индикатор, заедно с ролята за сайта.
   Собственикът (OWNER_IDS) вижда всичко. Без външни пакети: Node 20 или по-нов. Настройки: deploy/README.md.
   Абонаментите (pay.js): плащане през Stripe и бот, който сам дава и маха ролите; без ключовете е изключено.
   Ключалка на целия сайт: след вход сървърът дава бисквитка (mbm_s, подписана), а Caddy пуска всяка страница и файл само с нея (/api/gate). */
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib'),os=require('node:os'),{Worker}=require('node:worker_threads');

const E=process.env,PORT=+E.PORT||8787,HOST=E.HOST||'127.0.0.1',DATA=E.DATA_DIR||path.join(os.homedir(),'.mbm-api'),GUILD=E.GUILD||'1584245152824950906',
 list=s=>String(s||'').split(',').map(x=>x.trim()).filter(Boolean),
 OWNERS=new Set(list(E.OWNER_IDS)),ORIGINS=new Set(list(E.ORIGINS||'https://mbm-trader-club.github.io')),
 DAPI=E.DISCORD_API||'https://discord.com/api/v10/',FAPI=E.BINANCE_API||'https://fapi.binance.com/fapi/v1/',TEST=E.TEST_TOKENS&&E.MOCK_KLINES?JSON.parse(E.TEST_TOKENS):null,
 WORKERS=Math.max(1,Math.min(+E.WORKERS||os.cpus().length,8)),BARS=Math.max(200,Math.min(+E.BARS||1000,3000)),FRESH=+E.FRESH_MS||20000,PER_MIN=+E.PER_MIN||30,
 QMAX=+E.QUEUE_MAX||WORKERS*6,WHO_MS=+E.WHO_MS||5*6e4,MOCK=E.MOCK_KLINES||'';
fs.mkdirSync(DATA,{recursive:true,mode:0o700});
const SYM=/^[A-Z0-9]{2,24}$/;
// таймфреймове като в терминала: минути, които делят деня (1..1440), и дни, седмици, месеци
const okTF=t=>{t=String(t||'');let m=/^(\d{1,4})$/.exec(t);if(m)return+m[1]>=1&&1440%+m[1]===0;m=/^(\d{0,3})([DWM])$/.exec(t);if(!m)return false;const n=+(m[1]||1);return n>=1&&n<=({D:365,W:52,M:12})[m[2]]};
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),log=(...a)=>console.log(new Date().toISOString(),...a);

/* ---------- настройки и код (само файлове на сървъра) ---------- */
const FILE={conf:path.join(DATA,'config.json'),code:path.join(DATA,'code.json'),prev:path.join(DATA,'code.prev.json')};
const readJ=(f,d)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch{return d}},writeJ=(f,o)=>{const t=f+'.tmp';fs.writeFileSync(t,JSON.stringify(o),{mode:0o600});fs.renameSync(t,f)};
let conf={roles:list(E.PAID_ROLES),siteRoles:list(E.SITE_ROLES),link:E.JOIN_LINK||'',name:E.IND_NAME||'',...readJ(FILE.conf,{})},code=readJ(FILE.code,null);
if(!Array.isArray(conf.siteRoles))conf.siteRoles=[];
const codeKey=()=>code?sha(code.code).slice(0,16):'';
const ROLE=/^\d{5,25}$/,roles=a=>Array.isArray(a)?[...new Set(a.map(String).filter(x=>ROLE.test(x)))].slice(0,20):null;

/* ---------- кой е човекът: Discord казва ролите му в сървъра ---------- */
const who=new Map();
async function member(t){
 if(TEST){const m=TEST[t];return m?{s:'in',...m}:{s:'out'}}
 const c=new AbortController,T=setTimeout(()=>c.abort(),8000);
 try{const r=await fetch(DAPI+'users/@me/guilds/'+GUILD+'/member',{headers:{Authorization:'Bearer '+t},signal:c.signal});
  if(r.ok){const j=await r.json(),u=j.user||{};return{s:'in',id:u.id,name:j.nick||u.global_name||u.username||'',roles:j.roles||[]}}
  return{s:r.status===401?'old':r.status===404?'out':'net'}}catch{return{s:'net'}}finally{clearTimeout(T)}}
async function auth(req){
 const h=req.headers.authorization||'',t=h.startsWith('Bearer ')?h.slice(7).trim():'';if(!t||t.length>300)return{s:'none'};
 const k=sha(t),w=who.get(k);if(w&&Date.now()-w.at<WHO_MS)return w;
 const m=await member(t);if(m.s==='net'){if(w)return w;return{s:'net'}}
 const v={s:m.s,at:Date.now(),id:m.id||'',name:m.name||'',roles:m.roles||[]};who.set(k,v);if(who.size>5000)who.delete(who.keys().next().value);return v}
// правата се смятат при всяка заявка, за да важи смяната на ролите в настройките веднага
function rights(v){const inn=v.s==='in',owner=inn&&OWNERS.has(v.id),has=a=>v.roles.some(r=>a.includes(r));
 const site=owner||(inn&&(!conf.siteRoles.length||has(conf.siteRoles)));return{owner,site,sub:owner||(site&&has(conf.roles))}}

/* ---------- ключалка на сайта: подписана бисквитка за SESSION_H часа, подновява се при всяка проверка от страницата ---------- */
const KEYF=path.join(DATA,'session.key'),SESS_H=Math.max(1,Math.min(+E.SESSION_H||6,72));
let KEY;try{KEY=fs.readFileSync(KEYF);if(KEY.length<32)throw 0}catch{KEY=crypto.randomBytes(32);fs.writeFileSync(KEYF,KEY,{mode:0o600})}
const mac=s=>crypto.createHmac('sha256',KEY).update(s).digest('base64url'),gone=new Map();
function readSess(req){const m=/(?:^|;\s*)mbm_s=([A-Za-z0-9_-]{8,300})\.([A-Za-z0-9_-]{43})(?=;|$)/.exec(req.headers.cookie||'');if(!m)return null;
 const a=Buffer.from(mac(m[1])),b=Buffer.from(m[2]);if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return null;
 try{const o=JSON.parse(Buffer.from(m[1],'base64url').toString('utf8'));return o&&typeof o.e==='number'&&o.e>Date.now()&&!(gone.get(o.u)>=o.i)?o:null}catch{return null}}
const secure=req=>req.headers['x-forwarded-proto']==='https'||!!req.socket.encrypted;
function setSess(req,res,id){const n=Date.now(),p=Buffer.from(JSON.stringify({u:id,i:n,e:n+SESS_H*36e5})).toString('base64url');
 res.setHeader('Set-Cookie','mbm_s='+p+'.'+mac(p)+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+SESS_H*3600+(secure(req)?'; Secure':''))}
const dropSess=(req,res)=>res.setHeader('Set-Cookie','mbm_s=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'+(secure(req)?'; Secure':''));
// човек без роля за сайта: старите му бисквитки спират веднага (ако някоя страница го провери)
const cut=id=>{if(!id)return;gone.set(id,Date.now());if(gone.size>5000)gone.delete(gone.keys().next().value)};
function gate(req,res){if(readSess(req)){res.writeHead(204,{'Cache-Control':'no-store'});return res.end()}
 const uri=String(req.headers['x-forwarded-uri']||'/'),html=/text\/html/.test(req.headers.accept||'')&&(req.headers['x-forwarded-method']||'GET')==='GET';
 if(html){res.writeHead(302,{Location:'/login/?next='+encodeURIComponent(uri.slice(0,500)),'Cache-Control':'no-store'});return res.end()}
 res.writeHead(401,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end('Влез с Discord: /login/')}

/* ---------- смятане: няколко нишки с нашия двигател (engine.js) ---------- */
const pool=[];let seq=0;
const WD={fapi:FAPI,...(MOCK?{mockKlines:MOCK}:{}),...(E.MOCK_NOW?{mockNow:+E.MOCK_NOW}:{})};
function spawn(i){const w=new Worker(path.join(__dirname,'engine.js'),{workerData:WD,resourceLimits:{maxOldGenerationSizeMb:+E.WORKER_MB||512}});
 const p={w,busy:null,q:[]};w.on('message',r=>{const b=p.busy;if(!b||r.seq!==b.seq)return;clearTimeout(b.t);p.busy=null;b.ok(r);go(p)});
 w.on('error',e=>{log('worker',i,'error',e&&e.message);fail(p,'WORKER')});w.on('exit',()=>{if(pool[i]===p){fail(p,'WORKER');const n=pool[i]=spawn(i);n.q.push(...p.q);p.q=[];go(n)}});return p}
function fail(p,err){const b=p.busy;p.busy=null;if(b){clearTimeout(b.t);b.ok({ok:false,err})}}
function go(p){if(p.busy||!p.q.length)return;const j=p.q.shift();p.busy={...j,t:setTimeout(()=>{log('timeout',j.m.sym,j.m.tf);const b=p.busy;p.busy=null;p.w.terminate();if(b)b.ok({ok:false,err:'TIMEOUT'})},90000)};p.w.postMessage(j.m)}
function run(m){return new Promise(ok=>{const p=pool.reduce((a,b)=>(a.q.length+!!a.busy)<=(b.q.length+!!b.busy)?a:b);m.seq=++seq;p.q.push({m,seq:m.seq,ok});go(p)})}
const load=()=>pool.reduce((s,p)=>s+p.q.length+!!p.busy,0);
for(let i=0;i<WORKERS;i++)pool.push(spawn(i));

/* сведения за пазара: стъпка на цената от Binance (веднъж на час) */
let exI={at:0,m:new Map()};
const dec=v=>{const[m,e]=String(v).split('e');return Math.max(0,(m.split('.')[1]||'').length-(+e||0))};
async function info(sym){if(Date.now()-exI.at>36e5&&!MOCK){try{const r=await fetch(FAPI+'exchangeInfo');if(r.ok){const j=await r.json(),m=new Map();for(const s of j.symbols||[]){const f=(s.filters||[]).find(f=>f.filterType==='PRICE_FILTER');m.set(s.symbol,{tick:f?+f.tickSize:10**-(s.pricePrecision||2),base:s.baseAsset})}exI={at:Date.now(),m}}}catch{}}
 const x=exI.m.get(sym)||{tick:sym.startsWith('BTC')?.1:.01,base:sym.replace(/USD[TC]$/,'')},d=dec(x.tick),t=sym+'.P';
 return{ticker:t,tickerid:'BINANCE:'+t,main_tickerid:'BINANCE:'+t,root:sym,prefix:'BINANCE',description:sym,type:'swap',session:'24x7',timezone:'Etc/UTC',currency:'USDT',basecurrency:x.base,mintick:x.tick,pricescale:10**d,minmove:1,pointvalue:1,volumetype:'base',mincontract:1e-6}}

/* общ кеш: един резултат за всички, които гледат същия пазар, таймфрейм, настройки и видима част */
const cache=new Map(),pend=new Map();
const ckey=(sym,tf,inputs,view)=>[sym,tf,codeKey(),sha(JSON.stringify(inputs)),view?view.join('-'):''].join('|');
async function calc(sym,tf,inputs,view){
 const key=ckey(sym,tf,inputs,view),c=cache.get(key);if(c&&Date.now()-c.at<FRESH)return c.r;
 if(pend.has(key))return pend.get(key);
 const p=(async()=>{const r=await run({id:key,code:code.code,inputs,sym,tf,info:await info(sym),view,n:BARS});r.at=Date.now();
  if(r.ok){cache.set(key,{at:Date.now(),r});if(cache.size>600)cache.delete(cache.keys().next().value)}return r})().finally(()=>pend.delete(key));
 pend.set(key,p);return p}

/* ограничение: до PER_MIN нови смятания на минута за човек (готовите от кеша не се броят) */
const used=new Map();const spend=id=>{const n=Date.now(),a=(used.get(id)||[]).filter(t=>n-t<6e4);if(a.length>=PER_MIN)return false;a.push(n);used.set(id,a);if(used.size>5000)used.delete(used.keys().next().value);return true};

/* ---------- HTTP ---------- */
function send(req,res,st,o){const b=Buffer.from(JSON.stringify(o)),gz=b.length>1024&&/\bgzip\b/.test(req.headers['accept-encoding']||'');
 res.writeHead(st,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(gz?{'Content-Encoding':'gzip'}:{})});res.end(gz?zlib.gzipSync(b):b)}
function body(req,max){return new Promise((ok,no)=>{let n=0;const a=[];req.on('data',d=>{n+=d.length;if(n>max){no(Object.assign(Error('BIG'),{st:413}));req.destroy()}else a.push(d)});req.on('end',()=>{try{ok(a.length?JSON.parse(Buffer.concat(a).toString('utf8')):{})}catch{no(Object.assign(Error('JSON'),{st:400}))}});req.on('error',no)})}
// за абонатите: без логове и без подробности за грешките в кода
const clean=(r,owner)=>{if(owner)return r;if(!r.ok)return{ok:false,err:r.err==='TIMEOUT'||r.err==='WORKER'?'TIMEOUT':r.err&&/^(NODATA|NOTF|NET)/.test(r.err)?r.err.split(' ')[0]:'ERROR'};const{logs,warn,...x}=r;return{...x,logs:[],warn:[]}};
const okView=v=>Array.isArray(v)&&v.length===2&&v.every(x=>Number.isSafeInteger(x)&&x>=15e11&&x<=Date.now()+4e11)&&v[0]<=v[1]?v:null;

const routes={
 'GET /api/state':async(req,w,R)=>state(w,R),
 // страниците питат тук при всяко отваряне: дава правата и подновява бисквитката (или я маха)
 'POST /api/session':async(req,w,R,b,res)=>{if(R.site)setSess(req,res,w.id);else{dropSess(req,res);cut(w.id);return[403,{ok:false,err:'NOSITE'}]}return state(w,R)},
 'POST /api/sessions/reset':async(req,w,R,b,res)=>{if(!R.owner)return[403,{ok:false,err:'OWNER'}];KEY=crypto.randomBytes(32);fs.writeFileSync(KEYF,KEY,{mode:0o600});gone.clear();setSess(req,res,w.id);log('sessions reset');return{ok:true}},
};
const state=(w,R)=>({ok:true,site:R.site,sub:R.sub,owner:R.owner,name:w.name||'',ready:!!code,ind:code?{name:conf.name||code.name||'',key:codeKey(),title:code.title||''}:null,link:conf.link||'',
  ...(R.owner?{roles:conf.roles,siteRoles:conf.siteRoles,myRoles:w.roles,code:code?{at:code.at,size:code.code.length,title:code.title||'',name:code.name||''}:null,workers:WORKERS,queue:load(),pay:pay.info()}:{})});
Object.assign(routes,{
 'POST /api/run':async(req,w,R,b)=>{if(!R.site)return[403,{ok:false,err:'NOSITE'}];if(!R.sub)return[403,{ok:false,err:'NOSUB'}];if(!code)return[404,{ok:false,err:'NOCODE'}];
  const sym=String(b.sym||'').toUpperCase(),tf=String(b.tf||'');if(!SYM.test(sym)||!okTF(tf))return[400,{ok:false,err:'BAD'}];
  const inputs=b.inputs&&typeof b.inputs==='object'&&!Array.isArray(b.inputs)?b.inputs:{};if(JSON.stringify(inputs).length>4000)return[400,{ok:false,err:'BAD'}];
  const view=b.view==null?null:okView(b.view);if(b.view!=null&&!view)return[400,{ok:false,err:'BAD'}];
  const key=ckey(sym,tf,inputs,view),c=cache.get(key);
  if(!(c&&Date.now()-c.at<FRESH)&&!pend.has(key)){if(load()>=QMAX)return[503,{ok:false,err:'BUSY'}];if(!spend(w.id))return[429,{ok:false,err:'SLOW'}]}
  const r=await calc(sym,tf,inputs,view);return clean({...r,key:codeKey()},R.owner)},
 'POST /api/code':async(req,w,R,b)=>{if(!R.owner)return[403,{ok:false,err:'OWNER'}];const c=String(b.code||'');if(c.length<20||c.length>400000)return[400,{ok:false,err:'BAD'}];
  // проба преди да го пуснем на абонатите: ако не върви, старият код остава
  const r=await run({id:'try',code:c,inputs:{},sym:'BTCUSDT',tf:'60',info:await info('BTCUSDT'),view:null,n:500});if(!r.ok)return[422,{ok:false,err:r.err,logs:r.logs}];
  if(code)writeJ(FILE.prev,code);
  code={code:c,name:String(b.name||'').slice(0,60),title:r.meta&&r.meta.title||'',at:Date.now()};writeJ(FILE.code,code);cache.clear();log('code updated',codeKey());return{ok:true,key:codeKey(),title:code.title,ms:r.ms}},
 'POST /api/config':async(req,w,R,b)=>{if(!R.owner)return[403,{ok:false,err:'OWNER'}];
  const link=typeof b.link==='string'&&(/^https:\/\/[^\s"<>]{3,300}$/.test(b.link)||b.link==='')?b.link:conf.link,name=typeof b.name==='string'?b.name.slice(0,60):conf.name;
  conf={...conf,roles:roles(b.roles)||conf.roles,siteRoles:roles(b.siteRoles)||conf.siteRoles,link,name};writeJ(FILE.conf,conf);cache.clear();
  return{ok:true,roles:conf.roles,siteRoles:conf.siteRoles,link,name}}
});

/* ---------- абонаменти: Stripe и ботът за ролите (pay.js) ---------- */
const forget=id=>{for(const[k,v]of who)if(v.id===id)who.delete(k)};   // ролите му са сменени: следващата заявка пита Discord наново
const SITE=(s=>/^https?:\/\/[^\s"<>/]+$/.test(s)?s+'/':'')(String(E.SITE_URL||[...ORIGINS][0]||'').replace(/\/+$/,''));
const pay=require('./pay.js')({E,DATA,GUILD,SITE,readJ,writeJ,log,forget,cut,siteOk:(id,r)=>rights({s:'in',id,roles:r}).site});
Object.assign(routes,pay.routes);

const srv=http.createServer(async(req,res)=>{
 const o=req.headers.origin;if(o&&ORIGINS.has(o)){res.setHeader('Access-Control-Allow-Origin',o);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');res.setHeader('Access-Control-Allow-Methods','GET, POST, DELETE, OPTIONS');res.setHeader('Access-Control-Max-Age','600')}
 if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
 const u=new URL(req.url,'http://x'),f=routes[req.method+' '+u.pathname.replace(/\/+$/,'')];
 if(u.pathname==='/api/health')return send(req,res,200,{ok:true,ready:!!code,workers:WORKERS});
 if(u.pathname==='/api/gate')return gate(req,res);
 if(req.method==='DELETE'&&u.pathname==='/api/session'){dropSess(req,res);return send(req,res,200,{ok:true})}
 // без вход: цените (страницата „Абонамент“ е отворена) и вестите от Stripe (с подпис)
 if(req.method==='GET'&&u.pathname==='/api/plans')return pay.plans(req,res,send).catch(e=>{log('plans',e&&e.message);send(req,res,500,{ok:false,err:'ERROR'})});
 if(req.method==='POST'&&u.pathname==='/api/stripe')return pay.hook(req,res,send).catch(e=>{log('stripe',e&&e.message);send(req,res,500,{ok:false,err:'ERROR'})});
 if(!f)return send(req,res,404,{ok:false,err:'NOPE'});
 try{const w=await auth(req);if(w.s==='net')return send(req,res,503,{ok:false,err:'DISCORD'});if(w.s!=='in'){if(u.pathname==='/api/session'){dropSess(req,res);if(w.s==='out')cut(w.id)}return send(req,res,401,{ok:false,err:w.s==='out'?'OUT':'LOGIN'})}
  if(u.pathname==='/api/session'||u.pathname==='/api/sub')await pay.touch(w);
  const b=req.method==='POST'?await body(req,u.pathname==='/api/code'?500000:20000):{},r=await f(req,w,rights(w),b,res);return Array.isArray(r)?send(req,res,r[0],r[1]):send(req,res,200,r)}
 catch(e){log('error',req.method,u.pathname,e&&e.message);send(req,res,e&&e.st||500,{ok:false,err:e&&e.st?e.message:'ERROR'})}});
srv.listen(PORT,HOST,()=>{log('mbm api on',HOST+':'+PORT,'workers',WORKERS,'code',code?codeKey():'none','roles',conf.roles.length,'site roles',conf.siteRoles.length,'pay',pay.on?'on':'off');pay.start()});
process.on('SIGTERM',()=>{srv.close();for(const p of pool)p.w.terminate();process.exit(0)});
