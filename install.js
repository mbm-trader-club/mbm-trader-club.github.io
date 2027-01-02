/* Бутонът „Инсталирай“ до „Абонамент“: сайтът като приложение (икона с логото, собствен прозорец).
   Chrome и Edge на Windows, Mac и Android дават истинския прозорец за инсталиране (beforeinstallprompt);
   където браузърът не го позволява (iPhone, iPad, Safari, Firefox), се показват стъпките за устройството.
   Нарочно няма service worker: нищо не се пази в кеш, затова новините и цените в приложението са същите като на сайта. */
{
const B=document.getElementById('inst'),UA=navigator.userAgent;
const inApp=()=>navigator.standalone===true||['standalone','minimal-ui','window-controls-overlay'].some(m=>matchMedia('(display-mode: '+m+')').matches);
const ME=/iPhone|iPad|iPod/.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1)?'ios':/Android/.test(UA)?'and':/Macintosh/.test(UA)?'mac':'win';
const OS={ios:'iPhone и iPad',and:'Android',win:'Windows',mac:'Mac'};
const SHARE='M8 9H6v11h12V9h-2M12 14V3M8.5 6.5 12 3l3.5 3.5';
const CR='В Chrome натисни „Инсталиране“ вдясно в адресната лента. Ако го няма там: менюто с трите точки, „Предаване, запазване и споделяне“, „Инсталиране на страницата като приложение“.';
const HOW={
 ios:['Отвори сайта в Safari. Ако си в прозорец от Discord, натисни иконата с компаса, за да се отвори в Safari.',
  ['Натисни „Сподели“ ',SHARE,' (Share), квадратчето със стрелка нагоре. Ако не го виждаш, отвори първо менюто до адреса.'],
  'Прелистай надолу и натисни „Добави към Начален екран“ (Add to Home Screen).',
  'Ако има „Отвори като уеб приложение“ (Open as Web App), остави го включено. Натисни „Добави“ (Add).',
  'Отвори MBM Trader от началния екран и влез с Discord. Входът там е отделен от този в Safari.'],
 and:['Отвори сайта в Chrome.',
  'Натисни менюто с трите точки до адреса, после „Инсталиране и създаване на пряк път“ и „Инсталиране“. В по-стар Chrome е „Добавяне към началния екран“.',
  'Потвърди. Иконата излиза на началния екран или при другите приложения.'],
 win:['Отвори сайта в Chrome или Edge. Firefox не става за това.',CR,
  'В Edge натисни иконата за инсталиране вдясно в адресната лента, или менюто с трите точки и „Приложения“ (Apps).',
  'Потвърди. Приложението се отваря в свой прозорец и остава в менюто „Старт“.'],
 mac:['Отвори сайта в Safari (трябва macOS Sonoma или по-нова).',
  'От менюто най-горе на екрана избери „Файл“ (File) и „Добавяне към Dock“ (Add to Dock).',
  'Потвърди, отвори MBM Trader от Dock и влез с Discord. Входът там е отделен от този в Safari.',
  'Ако ползваш Chrome: '+CR.replace('В Chrome н','н')]};
const el=(t,p,...k)=>{const e=Object.assign(document.createElement(t),p||{});e.append(...k.filter(x=>x!=null&&x!==''));return e};
const icon=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');p.setAttribute('d',d);s.append(p);return s};
// имената на бутоните в кавички са удебелени
const rich=t=>t.split(/(„[^“]+“)/).map(x=>x[0]==='„'?el('b',{},x):x);
const step=s=>el('li',{},...(Array.isArray(s)?s:[s]).flatMap(x=>x===SHARE?[icon(x)]:rich(x)));
const CSS=`#idlg{width:min(560px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);overflow:auto;padding:0;border:1px solid #30343f;border-radius:6px;background:#15171d;color:#fff;font:17px/1.45 "Sofia Sans",system-ui,sans-serif}#idlg::backdrop{background:rgba(0,0,0,.72)}
#idlg>div{display:grid;gap:16px;padding:20px 22px 24px}#idlg .ih{display:flex;align-items:start;gap:14px}#idlg .ih img{width:64px;height:64px;border-radius:14px;flex:none}#idlg h2{font-size:38px;line-height:.95;flex:1}#idlg p{margin:0;color:#b9bfcc}
#idlg button{font:600 16px/1 "Sofia Sans",system-ui,sans-serif;color:#fff;background:#262a34;border:0;border-radius:4px;min-height:44px;padding:0 14px;cursor:pointer}#idlg button:hover{background:#30343f}#idlg .ix{width:44px;padding:0;background:none;font-size:20px;margin:-6px -8px 0 0}#idlg .io{display:flex;flex-wrap:wrap;gap:8px}#idlg .io [aria-pressed=true],#idlg .now{background:#fff;color:#000}#idlg .now{min-height:52px;font-size:18px;font-weight:700}#idlg .now:hover{background:#d5ddf2}
#idlg ol{margin:0;padding-left:26px;display:grid;gap:12px}#idlg li::marker{font-weight:700}@media(max-width:480px){#idlg{font-size:16px}#idlg>div{gap:12px;padding:16px 16px 18px}#idlg .ih img{width:52px;height:52px}#idlg h2{font-size:32px}#idlg .io{gap:6px}#idlg .io button{padding:0 10px;font-size:15px}#idlg ol{gap:9px}}#idlg li svg{width:22px;height:22px;vertical-align:-5px;fill:none;stroke:#8fb0ff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}`;
let ask=null,D=null,os=ME;
function draw(){const f=D.firstChild,now=ask&&os===ME;
 f.replaceChildren(el('div',{className:'ih'},el('img',{src:'icon-180.png',alt:'',width:64,height:64}),el('h2',{textContent:'Инсталирай приложението'}),el('button',{type:'button',className:'ix',ariaLabel:'Затвори',textContent:'✕',onclick:()=>D.close()})),
  el('p',{textContent:'Сайтът се отваря като приложение: икона с логото и без адресната лента. Безплатно е и се обновява само.'}),
  el('div',{className:'io',role:'group',ariaLabel:'Твоето устройство'},...Object.keys(OS).map(k=>{const b=el('button',{type:'button',textContent:OS[k],onclick:()=>{os=k;draw();f.querySelector('[aria-pressed=true]').focus()}});b.setAttribute('aria-pressed',k===os);return b})),
  now?el('button',{type:'button',className:'now',textContent:'Инсталирай сега',onclick:go}):'',
  now?'':el('ol',{},...HOW[os].map(step)),
  el('p',{textContent:'Ако вече е инсталирано, отвори го от иконата му.'}))}
function open(){if(!D){document.head.append(el('style',{textContent:CSS}));D=el('dialog',{id:'idlg',ariaLabel:'Инсталирай приложението'},el('div',{}));D.addEventListener('click',e=>{if(e.target===D)D.close()});document.body.append(D)}
 os=ME;draw();if(!D.open)D.showModal()}
async function go(){const e=ask;if(!e)return open();ask=null;try{await e.prompt();await e.userChoice}catch{open()}if(D&&D.open)draw()}
if(B&&!inApp()){B.hidden=false;B.onclick=go;
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;if(D&&D.open)draw()});
 addEventListener('appinstalled',()=>{ask=null;B.hidden=true;if(D&&D.open)D.close()})}
}
