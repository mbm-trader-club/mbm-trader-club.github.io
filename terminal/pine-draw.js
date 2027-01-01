// Рисува резултата от кода на Pine върху графиката.
const PineDraw=(()=>{
const SZ={tiny:9,small:11,normal:14,auto:14,large:20,huge:34},fs=z=>typeof z==='number'?Math.max(8,Math.min(40,z)):SZ[z]||13,ok=c=>c&&c!=='na';
// къде в свещите на графиката започва резултатът; отрицателно, ако най-старите му свещи вече ги няма
const base=(R,dl)=>{const n=dl.length,i=dl.findIndex(d=>d.timestamp===R.t0);if(i>=0||!n||R.t0>dl[0].timestamp)return Math.max(0,i);return-Math.round((dl[0].timestamp-R.t0)/(n>1?dl[n-1].timestamp-dl[n-2].timestamp:6e4))};
// място на свещ по време; преди първата и след последната се продължава със същата стъпка
const at=(dl,t)=>{const n=dl.length,s=n>1?dl[n-1].timestamp-dl[n-2].timestamp:6e4;if(t<dl[0].timestamp)return(t-dl[0].timestamp)/s;if(t>dl[n-1].timestamp)return n-1+(t-dl[n-1].timestamp)/s;let a=0,b=n-1;while(a<b){const m=(a+b)>>1;dl[m].timestamp<t?a=m+1:b=m}return a};
// колко пиксела трябват вдясно от последната свещ за надписите там
let mg;const right=(R,chart)=>{const dl=chart.getDataList();if(!R||!dl.length||!R.dr.labels)return 0;mg=mg||document.createElement('canvas').getContext('2d');const n=dl.length-1,o=base(R,dl),bs=chart.getBarSpace().bar;let m=0;for(const l of R.dr.labels){const i=l.xloc==='bt'?at(dl,l.x):l.x+o;if(i<=n+.5||i>n+200)continue;const z=fs(l.size);mg.font=font(z);const w=Math.max(...String(l.text||'').split('\n').map(t=>mg.measureText(t).width))+16,s=l.style||'';m=Math.max(m,(i-n)*bs+(/left/.test(s)?w:/right/.test(s)?0:w/2)+10)}return Math.ceil(m)};
const dash=(g,s,w=1)=>g.setLineDash(/dash/.test(s||'')?[5*w,4*w]:/dot/.test(s||'')?[w,3*w]:[]);
const font=(z,b)=>(b?'700 ':'400 ')+z+'px "Sofia Sans",sans-serif';
const hline=o=>o.style==='hline',isShape=o=>/^(shape|char)$/.test(o.style);
function shape(g,s,x,y,r,c,up){g.fillStyle=g.strokeStyle=c;g.lineWidth=2;g.setLineDash([]);g.beginPath();
 if(/triangle_up/.test(s)){g.moveTo(x,y-r);g.lineTo(x+r,y+r*.8);g.lineTo(x-r,y+r*.8);g.fill()}
 else if(/triangle_down/.test(s)){g.moveTo(x,y+r);g.lineTo(x+r,y-r*.8);g.lineTo(x-r,y-r*.8);g.fill()}
 else if(/arrow_up/.test(s)){g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x+r*.35,y);g.lineTo(x+r*.35,y+r);g.lineTo(x-r*.35,y+r);g.lineTo(x-r*.35,y);g.lineTo(x-r,y);g.fill()}
 else if(/arrow_down/.test(s)){g.moveTo(x,y+r);g.lineTo(x+r,y);g.lineTo(x+r*.35,y);g.lineTo(x+r*.35,y-r);g.lineTo(x-r*.35,y-r);g.lineTo(x-r*.35,y);g.lineTo(x-r,y);g.fill()}
 else if(/diamond/.test(s)){g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.fill()}
 else if(/square|label|flag/.test(s))g.fillRect(x-r,y-r,2*r,2*r);
 else if(/shape_cross/.test(s)){g.moveTo(x-r,y);g.lineTo(x+r,y);g.moveTo(x,y-r);g.lineTo(x,y+r);g.stroke()}
 else if(/xcross/.test(s)){g.moveTo(x-r,y-r);g.lineTo(x+r,y+r);g.moveTo(x-r,y+r);g.lineTo(x+r,y-r);g.stroke()}
 else{g.arc(x,y,r,0,7);g.fill()}}
function bubble(g,x,y,txt,z,bg,fg,dir,al){g.font=font(z);const L=String(txt||'').split('\n'),w=Math.max(...L.map(t=>g.measureText(t).width))+10,h=L.length*z*1.25+6,p=5;let l=x-w/2,t=y-h/2;if(dir==='down')t=y-h-p;if(dir==='up')t=y+p;if(dir==='left')l=x+p;if(dir==='right')l=x-w-p;
 if(ok(bg)&&dir!=='none'){g.fillStyle=bg;g.beginPath();g.roundRect(l,t,w,h,3);g.fill();g.beginPath();if(dir==='down'){g.moveTo(x-p,t+h);g.lineTo(x,y);g.lineTo(x+p,t+h)}if(dir==='up'){g.moveTo(x-p,t);g.lineTo(x,y);g.lineTo(x+p,t)}if(dir==='left'){g.moveTo(l,y-p);g.lineTo(x,y);g.lineTo(l,y+p)}if(dir==='right'){g.moveTo(l+w,y-p);g.lineTo(x,y);g.lineTo(l+w,y+p)}g.fill()}
 g.fillStyle=ok(fg)?fg:'#fff';al=/^(left|right)$/.test(al)?al:'center';g.textAlign=al;g.textBaseline='middle';L.forEach((s,i)=>g.fillText(s,al==='left'?l+5:al==='right'?l+w-5:l+w/2,t+3+z*1.25*(i+.5)));return[l,t,w,h]}
function draw(inst,{ctx:g,chart,bounding:B,xAxis,yAxis}){
 const R=inst.R;if(!R)return true;const dl=chart.getDataList();if(!dl.length)return true;
 if(inst._k!==dl[0].timestamp+':'+R.t0){inst._k=dl[0].timestamp+':'+R.t0;inst.off=base(R,dl)}const hits=inst.hits=[],lb=inst.lb=[],tb=inst.tb=[];
 const off=inst.off,vr=chart.getVisibleRange(),a=Math.max(0,vr.from-off-2),b=Math.min(R.n-1,vr.to-off+2),X=i=>xAxis.convertToPixel(i+off),Y=v=>yAxis.convertToPixel(v),bs=chart.getBarSpace(),W=B.width,H=B.height;
 const by=Object.fromEntries(R.plots.map(p=>[p.k,p])),tx=t=>at(dl,t)-off,ix=(v,l)=>l==='bt'?tx(v):v;
 g.save();g.beginPath();g.rect(0,0,W,H);g.clip();
 for(const p of R.plots)if(p.o.style==='background')for(let i=a;i<=b;i++)if(p.v[i]!=null&&ok(p.c[i])){g.fillStyle=p.c[i];g.fillRect(X(i)-bs.bar/2,0,bs.bar+.5,H)}
 for(const p of R.plots)if(p.o.style==='fill'){const u=by[p.o.plot1],d=by[p.o.plot2];if(!u||!d)continue;const o1=u.o.offset|0,o2=d.o.offset|0;
  if(hline(u.o)&&hline(d.o)){g.fillStyle=p.o.color;const y1=Y(u.v[0]),y2=Y(d.v[0]);if(ok(p.o.color))g.fillRect(0,Math.min(y1,y2),W,Math.abs(y1-y2));continue}
  for(let i=Math.max(1,a-Math.max(o1,o2));i<=b;i++){const c=p.c[i]??p.o.color;if(!ok(c)||[u.v[i],u.v[i-1],d.v[i],d.v[i-1]].some(v=>v==null))continue;g.fillStyle=c;g.beginPath();g.moveTo(X(i-1+o1),Y(u.v[i-1]));g.lineTo(X(i+o1)+.6,Y(u.v[i]));g.lineTo(X(i+o2)+.6,Y(d.v[i]));g.lineTo(X(i-1+o2),Y(d.v[i-1]));g.fill()}}
 const D=R.dr,seg=(l)=>{let x1=X(ix(l.x1,l.xloc)),y1=Y(l.y1),x2=X(ix(l.x2,l.xloc)),y2=Y(l.y2);const m=(y2-y1)/((x2-x1)||1e-6);if(/^[rb]/.test(l.extend||'')){const e=x2>=x1?W:0;y2+=m*(e-x2);x2=e}if(/^[lb]/.test(l.extend||'')){const e=x2>=x1?0:W;y1+=m*(e-x1);x1=e}return[x1,y1,x2,y2]};
 for(const f of D.linefills||[]){if(!f.line1||!f.line2||!ok(f.color))continue;const p=seg(f.line1),q=seg(f.line2);g.fillStyle=f.color;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.lineTo(q[2],q[3]);g.lineTo(q[0],q[1]);g.fill()}
 for(const q of D.boxes||[]){let x1=X(ix(q.left,q.xloc)),x2=X(ix(q.right,q.xloc)),y1=Y(q.top),y2=Y(q.bottom);if(/^[rb]/.test(q.extend||''))x2=W;if(/^[lb]/.test(q.extend||''))x1=0;if(x2<0||x1>W)continue;if(ok(q.bgcolor)){g.fillStyle=q.bgcolor;g.fillRect(x1,y1,x2-x1,y2-y1)}if(ok(q.border_color)&&q.border_width){g.strokeStyle=q.border_color;g.lineWidth=q.border_width;dash(g,q.border_style,q.border_width);g.strokeRect(x1,y1,x2-x1,y2-y1)}
  if(q.text){const z=fs(q.text_size);g.font=font(z);g.fillStyle=ok(q.text_color)?q.text_color:'#fff';const h=q.text_halign,v=q.text_valign;g.textAlign=h;g.textBaseline=v==='center'?'middle':v;const L=q.text.split('\n'),x=h==='left'?x1+4:h==='right'?x2-4:(x1+x2)/2,y=v==='top'?y1+4:v==='bottom'?y2-4-(L.length-1)*z*1.2:(y1+y2)/2-(L.length-1)*z*.6;L.forEach((t,i)=>g.fillText(t,x,y+i*z*1.2))}}
 for(const p of R.plots){const o=p.o,st=o.style||'line',w=o.linewidth||1,of=o.offset|0;if(o.display==='none'||/^(fill|background|barcolor)$/.test(st)||isShape(o))continue;
  if(hline(o)){const v=p.v.find(x=>x!=null);if(v==null)continue;g.strokeStyle=ok(o.color)?o.color:'#787B86';g.lineWidth=w;dash(g,o.linestyle||'dashed',w);g.beginPath();g.moveTo(0,Y(v));g.lineTo(W,Y(v));g.stroke();continue}
  const A=Math.max(0,a-of),Z=Math.min(p.v.length-1,b-of);
  if(st==='candle'||st==='bar'){for(let i=A;i<=Z;i++){const v=p.v[i],c=p.c[i]??o.color;if(!v||v[0]==null||!ok(c))continue;const x=X(i+of);g.strokeStyle=g.fillStyle=c;g.lineWidth=1;g.setLineDash([]);g.beginPath();g.moveTo(x,Y(v[1]));g.lineTo(x,Y(v[2]));g.stroke();const y1=Y(v[0]),y2=Y(v[3]);g.fillRect(x-bs.gapBar/2,Math.min(y1,y2),bs.gapBar,Math.max(1,Math.abs(y1-y2)))}continue}
  if(/columns|histogram/.test(st)){const z=Y(o.histbase||0),bw=/columns/.test(st)?Math.max(1,bs.gapBar):Math.max(1,w);for(let i=A;i<=Z;i++){const v=p.v[i],c=p.c[i]??o.color;if(v==null||!ok(c))continue;g.fillStyle=c;const y=Y(v);g.fillRect(X(i+of)-bw/2,Math.min(y,z),bw,Math.max(1,Math.abs(y-z)))}continue}
  if(/circles|cross/.test(st)){for(let i=A;i<=Z;i++){const c=p.c[i]??o.color;if(p.v[i]!=null&&ok(c))shape(g,/cross/.test(st)?'shape_cross':'c',X(i+of),Y(p.v[i]),Math.max(1.5,w),c)}continue}
  if(/area/.test(st)){const z=Math.min(H,Math.max(0,Y(o.histbase||0)));for(let i=Math.max(1,A);i<=Z;i++){const c=p.c[i]??o.color;if(p.v[i]==null||p.v[i-1]==null||!ok(c))continue;g.globalAlpha=.35;g.fillStyle=c;g.beginPath();g.moveTo(X(i-1+of),z);g.lineTo(X(i-1+of),Y(p.v[i-1]));g.lineTo(X(i+of)+.5,Y(p.v[i]));g.lineTo(X(i+of)+.5,z);g.fill();g.globalAlpha=1}}
  g.lineWidth=w;dash(g,o.linestyle,w);g.lineJoin='round';const step=/step/.test(st),br=/br$|br_/.test(st);let last=-1,cur=null,open=false;
  let s=A;if(!br)while(s>0&&p.v[s]==null)s--;
  for(let i=s;i<=Z;i++){const v=p.v[i],c=p.c[i]??o.color;if(v==null){if(br)last=-1;continue}if(last<0||!ok(c)){last=i;cur=null;continue}
   if(c!==cur||!open){if(open)g.stroke();g.strokeStyle=c;cur=c;g.beginPath();g.moveTo(X(last+of),Y(p.v[last]));open=true}
   if(step)g.lineTo(X(i+of),Y(p.v[last]));g.lineTo(X(i+of),Y(v));last=i}
  if(open)g.stroke()}
 const px=[...(D.polylines||[])];for(const q of px){if(!q.points||!q.points.length)continue;g.beginPath();q.points.forEach((t,i)=>{const x=X(q.xloc==='bt'&&t.time!=null?tx(t.time):t.index),y=Y(t.price);i?g.lineTo(x,y):g.moveTo(x,y)});if(q.closed)g.closePath();if(ok(q.fill_color)){g.fillStyle=q.fill_color;g.fill()}if(ok(q.line_color)){g.strokeStyle=q.line_color;g.lineWidth=q.line_width||1;dash(g,q.line_style,q.line_width);g.stroke()}}
 for(const l of D.lines||[]){if(l.color==='')l.color='#2962ff';if(!ok(l.color)||l.y1==null||l.y2==null)continue;const[x1,y1,x2,y2]=seg(l);if(Math.max(x1,x2)<0||Math.min(x1,x2)>W)continue;g.strokeStyle=l.color;g.lineWidth=l.width||1;dash(g,l.style,l.width);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();if(/arrow/.test(l.style||'')){const an=Math.atan2(y2-y1,x2-x1),hd=(x,y,q)=>{g.beginPath();g.moveTo(x,y);g.lineTo(x-9*Math.cos(q-.4),y-9*Math.sin(q-.4));g.lineTo(x-9*Math.cos(q+.4),y-9*Math.sin(q+.4));g.fillStyle=l.color;g.fill()};if(/right|both/.test(l.style))hd(x2,y2,an);if(/left|both/.test(l.style))hd(x1,y1,an+Math.PI)}}
 for(const p of R.plots){if(!isShape(p.o)||p.o.display==='none')continue;const of=p.o.offset|0;for(let i=Math.max(0,a-of);i<=Math.min(p.v.length-1,b-of);i++){const v=p.v[i];if(v===null||v===false||v===0)continue;const e=p.e&&p.e[i]||{},c=p.c[i]??p.o.color??'#2962FF';if(!ok(c)&&!(e.t||p.o.text))continue;const K=dl[i+of+off];if(!K)continue;const L=e.l||p.o.location||'AboveBar',r=Math.max(4,fs(e.z||p.o.size||'auto')*.42),x=X(i+of);let y=L==='AboveBar'?Y(K.high)-r-5:L==='BelowBar'?Y(K.low)+r+5:L==='Top'?r+4:L==='Bottom'?H-r-4:typeof v==='number'?Y(v):Y(K.close);const s=e.s||p.o.shape||'',t=e.t||p.o.text,up=/Below|Bottom/.test(L);
   if(p.o.style==='char'){g.font=font(r*3);g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(e.ch||p.o.char||'★',x,y)}
   else if(/label_/.test(s)){bubble(g,x,up?y-r:y+r,t||' ',fs(e.z||'small'),c,e.tc||p.o.textcolor,/label_up/.test(s)?'up':'down');continue}else if(ok(c))shape(g,s,x,y,r,c);
   if(t){g.font=font(12);g.fillStyle=e.tc||p.o.textcolor||c;g.textAlign='center';g.textBaseline=up?'top':'bottom';String(t).split('\n').forEach((q,j)=>g.fillText(q,x,up?y+r+3+j*14:y-r-3-j*14))}}}
 for(const l of D.labels||[]){const i=ix(l.x,l.xloc),x=X(i);if(x<-200||x>W+200)continue;const K=dl[Math.round(i)+off],y=l.yloc==='ab'&&K?Y(K.high)-4:l.yloc==='bl'&&K?Y(K.low)+4:Y(l.y),s=(l.style||'').replace('style_',''),z=fs(l.size);
  const bg=l.color===''?'#2962ff':l.color,fg=l.textcolor===''?'#fff':ok(l.textcolor)?l.textcolor:'transparent';let q=null;if(/^label_(down|up|left|right|center|lower|upper)/.test(s)||s==='label_down')q=bubble(g,x,y,l.text,z,bg,fg,/lower|down/.test(s)?'down':/up/.test(s)?'up':/left/.test(s)?'left':/right/.test(s)?'right':'center',l.textalign);
  else if(/none|text/.test(s))q=bubble(g,x,y,l.text,z,null,fg,'none',l.textalign);else{shape(g,'shape_'+s.replace('triangleup','triangle_up').replace('triangledown','triangle_down').replace('arrowup','arrow_up').replace('arrowdown','arrow_down'),x,y,z*.5,bg);q=[x-z,y-z,2*z,2*z];if(l.text)bubble(g,x,y-z,l.text,z,null,fg,'none',l.textalign)}
  if(q){lb.push(q);if(l.tooltip)hits.push([...q,l.tooltip])}}
 if(R.st)for(const t of R.st.trades){const f=(i,buy,p)=>{if(i==null||i<a||i>b)return;const K=dl[i+off];if(!K)return;const y=buy?Y(K.low)+12:Y(K.high)-12;shape(g,buy?'shape_arrow_up':'shape_arrow_down',X(i),y,6,buy?'#4d7bff':'#f0405c')};f(t.a,t.s>0);f(t.b,!(t.s>0))}
 for(const t of D.tables||[]){let F=W<600?9:16;const cs=t.cells||[],z=c=>Math.min(F,fs(c&&c.text_size||'normal')),nr=cs.length,nc=Math.max(0,...cs.map(r=>r?r.length:0)),span=new Map(),hid=new Set();if(!cs.some(r=>r&&r.some(c=>c&&!c._merged)))continue;
  for(const m of t.merges||[]){span.set(m.startRow+':'+m.startCol,m);for(let i=m.startRow;i<=m.endRow;i++)for(let j=m.startCol;j<=m.endCol;j++)if(i!==m.startRow||j!==m.startCol)hid.add(i+':'+j)}
  const cw=Array(nc).fill(0),rh=Array(nr).fill(0),lines=c=>String(c.text??'').split('\n'),size=c=>{g.font=font(z(c));const L=lines(c);return[Math.max(...L.map(s=>g.measureText(s).width))+12,c.text===''&&!c.height?6:L.length*z(c)*1.25+6]},each=f=>{for(let i=0;i<nr;i++)for(let j=0;j<nc;j++){const c=cs[i]&&cs[i][j];if(c&&!hid.has(i+':'+j))f(c,i,j,span.get(i+':'+j))}},sum=(a,i,j)=>a.slice(i,j).reduce((s,x)=>s+x,0);
  // при нисък екран шрифтът се смалява, за да се вижда целият панел
  const fit=()=>{cw.fill(0);rh.fill(0);each((c,i,j,m)=>{const[w,h]=size(c);if(!m||m.startCol===m.endCol)cw[j]=Math.max(cw[j],w,(c.width||0)*W/100);if(!m||m.startRow===m.endRow)rh[i]=Math.max(rh[i],h,(c.height||0)*H/100)});
  each((c,i,j,m)=>{if(!m)return;const[w,h]=size(c),a=w-sum(cw,m.startCol,m.endCol+1),b=h-sum(rh,m.startRow,m.endRow+1);if(a>0)cw[m.endCol]+=a;if(b>0)rh[m.endRow]+=b});return sum(rh,0,nr)},P=t.position||'top_right',most=H-(/left/.test(P)?62:16);let h=fit();if(h>most){F=Math.min(F,Math.max(...cs.flat().filter(Boolean).map(z)));while(h>most&&F>7.5){F-=.5;h=fit()}}
  const w=sum(cw,0,nc),x0=/left/.test(P)?8:/center$/.test(P)?(W-w)/2:W-w-8,y0=/^top/.test(P)?8:/^middle/.test(P)?(H-h)/2:H-h-8;tb.push([x0,y0,w,h]);
  if(ok(t.bgcolor)){g.fillStyle=t.bgcolor;g.fillRect(x0,y0,w,h)}g.setLineDash([]);each((c,i,j,m)=>{const x=x0+sum(cw,0,j),y=y0+sum(rh,0,i),q=m?sum(cw,m.startCol,m.endCol+1):cw[j],k=m?sum(rh,m.startRow,m.endRow+1):rh[i];if(ok(c.bgcolor)){g.fillStyle=c.bgcolor;g.fillRect(x,y,q+.5,k+.5)}if(t.border_width&&ok(t.border_color)){g.strokeStyle=t.border_color;g.lineWidth=t.border_width;g.strokeRect(x,y,q,k)}
   g.font=font(z(c));g.fillStyle=ok(c.text_color)?c.text_color:'#fff';g.textBaseline='middle';const al=c.text_halign||'center',v=c.text_valign,L=lines(c),l=z(c)*1.25,T=v==='top'?y+3+l/2:v==='bottom'?y+k-3-l*(L.length-.5):y+k/2-l*(L.length-1)/2;g.textAlign=al;L.forEach((s,n)=>g.fillText(s,al==='left'?x+6:al==='right'?x+q-6:x+q/2,T+n*l));if(c.tooltip)hits.push([x,y,q,k,c.tooltip])});
  if(t.frame_width&&ok(t.frame_color)){g.strokeStyle=t.frame_color;g.lineWidth=t.frame_width;g.strokeRect(x0,y0,w,h)}}
 g.restore();return true}
return{draw,base,right}})();
