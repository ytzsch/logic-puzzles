/* Loop: draw one closed loop along the grid lines, never crossing or touching itself. A number in a square says
   how many of that square's four sides the loop uses. Edge state: 0 unknown, 1 line, 2 no line (×).
   Edges: horizontal ones first, H(r,c) = r*w+c for r=0..h; then vertical, V(r,c) = (h+1)*w + r*(w+1)+c for r<h, c=0..w. */
const LP=(()=>{
const RULES=[null,
 {id:'num',name:'Numbers',text:'A 0 has no loop around it. When a number already has that many sides drawn, its other sides are empty; when it has only just enough sides left, they are all drawn.'},
 {id:'dot',name:'Dots',text:'The loop passes through a dot either not at all or exactly once, using two of its lines. A dot with two lines takes no more; a dot with one line must carry on along its only free line; a dot with one free line and nothing else can\'t be used.'},
 {id:'opts',name:'Number options',text:'Think through every way to draw a number\'s sides that fits the dots at its corners. A side that is drawn in all of them is drawn; one used in none is empty.'},
 {id:'small',name:'No small loops',text:'There must be one single loop. A line that would close off a small loop while other lines or numbers are still unfinished can\'t be drawn.'},
 {id:'whatif',name:'What if…',text:'Suppose a line were drawn (or not) and follow the easier rules. If something breaks, it must be the other way.'}
];
const plural=(k,a,b)=>k===1?a:b;
function geo(w,h){const key=w+'x'+h;if(geo[key])return geo[key];const H=(h+1)*w,E=H+h*(w+1);
 const hE=(r,c)=>r*w+c,vE=(r,c)=>H+r*(w+1)+c;
 const cellE=[];for(let r=0;r<h;r++)for(let c=0;c<w;c++)cellE.push([hE(r,c),hE(r+1,c),vE(r,c),vE(r,c+1)]);
 const vertE=[];for(let r=0;r<=h;r++)for(let c=0;c<=w;c++){const e=[];if(c>0)e.push(hE(r,c-1));if(c<w)e.push(hE(r,c));if(r>0)e.push(vE(r-1,c));if(r<h)e.push(vE(r,c));vertE.push(e)}
 const ends=[];for(let r=0;r<=h;r++)for(let c=0;c<w;c++)ends[hE(r,c)]=[r*(w+1)+c,r*(w+1)+c+1];for(let r=0;r<h;r++)for(let c=0;c<=w;c++)ends[vE(r,c)]=[r*(w+1)+c,(r+1)*(w+1)+c];
 const cellsOf=Array.from({length:E},()=>[]);cellE.forEach((es,i)=>es.forEach(e=>cellsOf[e].push(i)));
 return geo[key]={w,h,H,E,hE,vE,cellE,vertE,ends,cellsOf}}
const cn=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
function vname(G,v){const r=Math.floor(v/(G.w+1)),c=v%(G.w+1);if(r<G.h&&c<G.w)return`the dot at the top left of the square at ${cn(G.w,r*G.w+c)}`;if(r<G.h)return`the dot at the top right of the square at ${cn(G.w,r*G.w+c-1)}`;if(c<G.w)return`the dot at the bottom left of the square at ${cn(G.w,(r-1)*G.w+c)}`;return`the dot at the bottom right of the square at ${cn(G.w,(r-1)*G.w+c-1)}`}
function ename(G,e){if(e<G.H){const r=Math.floor(e/G.w),c=e%G.w;return r<G.h?`the top of the square at ${cn(G.w,r*G.w+c)}`:`the bottom of the square at ${cn(G.w,(r-1)*G.w+c)}`}
 const k=e-G.H,r=Math.floor(k/(G.w+1)),c=k%(G.w+1);return c<G.w?`the left side of the square at ${cn(G.w,r*G.w+c)}`:`the right side of the square at ${cn(G.w,r*G.w+c-1)}`}
const cnt=(g,es,v)=>es.filter(e=>g[e]===v).length;
function R1(p,g){const G=p.G;let best=null;
 for(let i=0;i<p.num.length;i++){const n=p.num[i];if(n<0)continue;const es=G.cellE[i],l=cnt(g,es,1),u=es.filter(e=>!g[e]);if(!u.length)continue;let r=null;
  if(l===n)r={cells:u.map(e=>[e,2]),text:n===0?`The 0 at ${cn(G.w,i)} means the loop uses none of its sides, so they are all empty.`:`The ${n} at ${cn(G.w,i)} already has ${n} ${plural(n,'side','sides')} drawn, so its other ${plural(u.length,'side is','sides are')} empty.`};
  else if(l+u.length===n)r={cells:u.map(e=>[e,1]),text:`The ${n} at ${cn(G.w,i)} needs ${n} sides drawn and has only ${u.length+l} that aren't ruled out, so ${plural(u.length,'the last one is','they are all')} drawn.`};
  if(r&&(!best||r.cells.length>best.cells.length)){r.hl=[i];best=r}}
 return best}
function R2(p,g){const G=p.G;
 for(let v=0;v<G.vertE.length;v++){const es=G.vertE[v],l=cnt(g,es,1),u=es.filter(e=>!g[e]);if(!u.length)continue;
  if(l===2)return{cells:u.map(e=>[e,2]),hv:[v],text:`The loop already passes through ${vname(G,v)} (two lines meet there), so no other line can touch it.`};
  if(l===1&&u.length===1)return{cells:[[u[0],1]],hv:[v],text:`A line ends at ${vname(G,v)}, and the loop can't stop there. Its only free way on is ${ename(G,u[0])}, so that is drawn.`};
  if(l===0&&u.length===1)return{cells:[[u[0],2]],hv:[v],text:`Only one line could reach ${vname(G,v)}, so the loop could go in but never out again. That line is empty.`}}
 return null}
// can the dot v still end with 0 or 2 lines if the cell's edges at v are set as in opt?
function dotOk(G,g,v,set){const es=G.vertE[v];let l=0,u=0;for(const e of es){const s=set.has(e)?set.get(e):g[e];if(s===1)l++;else if(s===0)u++}return l<=2&&(l===0||l===2||u>0)&&!(l===1&&u===0)}
function R3(p,g){const G=p.G;let best=null;
 for(let i=0;i<p.num.length;i++){const n=p.num[i];if(n<0)continue;const es=G.cellE[i],u=es.filter(e=>!g[e]);if(!u.length)continue;const l=cnt(g,es,1),need=n-l;if(need<0||need>u.length)continue;
  const r0=Math.floor(i/G.w),c0=i%G.w,vs=[r0*(G.w+1)+c0,r0*(G.w+1)+c0+1,(r0+1)*(G.w+1)+c0,(r0+1)*(G.w+1)+c0+1];
  const opts=[];for(let m=0;m<1<<u.length;m++){let k=0;for(let j=0;j<u.length;j++)if(m>>j&1)k++;if(k!==need)continue;const set=new Map(u.map((e,j)=>[e,m>>j&1?1:2]));if(vs.every(v=>dotOk(G,g,v,set)))opts.push(set)}
  if(!opts.length)continue;const ch=[];for(const e of u){if(opts.every(o=>o.get(e)===1))ch.push([e,1]);else if(opts.every(o=>o.get(e)===2))ch.push([e,2])}
  if(!ch.length)continue;
  const r={cells:ch,hl:[i],text:`The ${n} at ${cn(G.w,i)} still needs ${need} of its ${u.length} undecided ${plural(u.length,'side','sides')}. Checking the dots at its corners (each must end up with no lines or exactly two), only ${opts.length===1?'one way works':opts.length+' ways work'}. ${ch.filter(x=>x[1]===1).length?`${plural(ch.filter(x=>x[1]===1).length,'One side is','Some sides are')} drawn in every one`:''}${ch.filter(x=>x[1]===1).length&&ch.filter(x=>x[1]===2).length?', and ':''}${ch.filter(x=>x[1]===2).length?`${plural(ch.filter(x=>x[1]===2).length,'one side is','some sides are')} never drawn`:''}.`};
  r.text=r.text.replace('. one','. One');if(!best||r.cells.length>best.cells.length)best=r}
 return best}
// path components of drawn lines
function comps(G,g){const par=[...Array(G.vertE.length).keys()],f=x=>par[x]===x?x:(par[x]=f(par[x]));for(let e=0;e<G.E;e++)if(g[e]===1){const[a,b]=G.ends[e];par[f(a)]=f(b)}return f}
function allNumbersMet(p,g,extra){const G=p.G;for(let i=0;i<p.num.length;i++){const n=p.num[i];if(n<0)continue;let l=0;for(const e of G.cellE[i])l+=(g[e]===1||e===extra)?1:0;if(l!==n)return false}return true}
function R4(p,g){const G=p.G,f=comps(G,g);let lines=0;for(let e=0;e<G.E;e++)if(g[e]===1)lines++;
 for(let e=0;e<G.E;e++){if(g[e])continue;const[a,b]=G.ends[e];if(f(a)!==f(b))continue;
  // closing here makes a loop of this component; fine only if it would be the whole answer
  const root=f(a);let inComp=0;for(let x=0;x<G.E;x++)if(g[x]===1&&f(G.ends[x][0])===root)inComp++;
  if(inComp===lines&&allNumbersMet(p,g,e))continue;
  return{cells:[[e,2]],he:[e],text:`Drawing ${ename(G,e)} would join the two ends of the same line into a closed loop, ${inComp<lines?'leaving the other lines out of it':'while some numbers still need more sides'}. There can only be one loop, so it stays empty.`}}
 return null}
const EASY=[null,R1,R2,R3,R4];
function broken(p,g){const G=p.G;
 for(let v=0;v<G.vertE.length;v++){const es=G.vertE[v],l=cnt(g,es,1),u=cnt(g,es,0);if(l>2)return`three lines would meet at ${vname(G,v)}`;if(l===1&&u===0)return`a line would dead-end at ${vname(G,v)}`}
 for(let i=0;i<p.num.length;i++){const n=p.num[i];if(n<0)continue;const es=G.cellE[i],l=cnt(g,es,1),u=cnt(g,es,0);if(l>n)return`the ${n} at ${cn(G.w,i)} would have too many sides`;if(l+u<n)return`the ${n} at ${cn(G.w,i)} couldn't get ${n} sides`}
 // a closed loop must be the only one and satisfy everything
 const f=comps(G,g),deg=new Map();for(let e=0;e<G.E;e++)if(g[e]===1){for(const v of G.ends[e])deg.set(v,(deg.get(v)||0)+1)}
 const roots=new Map();deg.forEach((d,v)=>{const r=f(v);if(!roots.has(r))roots.set(r,true);if(d!==2)roots.set(r,false)});
 const closed=[...roots].filter(([,c])=>c).length;if(closed&&(roots.size>1||!allNumbersMet(p,g)))return'a small loop would close off on its own';
 return null}
function propagate(p,g){const steps=[];for(let guard=0;guard<500;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
 for(let lv=1;lv<=4&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
function R5(p,g){const G=p.G;let best=null;
 for(let e=0;e<G.E;e++){if(g[e])continue;for(const v of[1,2]){const t=g.slice();t[e]=v;const r=propagate(p,t);if(!r.broken)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
  best={len,cells:[[e,v===1?2:1]],he:[e],text:`Suppose ${ename(G,e)} were ${v===1?'drawn':'left empty'}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So it must be ${v===1?'empty':'drawn'}.`};if(!len)break}if(best&&!best.len)break}
 if(best)delete best.len;return best}
function done(p,g){const G=p.G;let lines=0;for(let e=0;e<G.E;e++)if(g[e]===1)lines++;if(!lines)return false;
 const f=comps(G,g),deg=new Map();for(let e=0;e<G.E;e++)if(g[e]===1)for(const v of G.ends[e])deg.set(v,(deg.get(v)||0)+1);
 if([...deg.values()].some(d=>d!==2))return false;const r=new Set([...deg.keys()].map(f));return r.size===1&&allNumbersMet(p,g)}
function findStep(p,g,maxLv=5){for(let lv=1;lv<=maxLv;lv++){const s=lv<5?EASY[lv](p,g):R5(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
function solve(p,maxLv=5){const g=new Array(p.G.E).fill(0),cnt5=[0,0,0,0,0,0];let steps=0;
 for(;;){if(done(p,g))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt:cnt5,steps,g};cnt5[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 return{solved:true,cnt:cnt5,steps,g:g.map(v=>v===1?1:0)}}
function rate(p,maxLv=5){const r=solve(p,maxLv);if(!r.solved)return r;if(p.sol&&r.g.some((v,e)=>v!==p.sol[e]))return{...r,solved:false};const c=r.cnt;
 const score=(c[3]*0.4+c[4]*0.8+c[5]*2.5)/((p.w+p.h)/2),stars=score<0.25?1:score<0.6?2:score<1.1?3:score<2?4:5;return{...r,stars,score}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
function make(w,h,num,sol){return{w,h,num,sol,G:geo(w,h)}}
/* a random answer: grow a region of squares with no holes; its outline is the loop */
function randomAnswer(w,h,rnd){const N=w*h,inR=new Array(N).fill(0);const G=geo(w,h);
 const outline=()=>{const g=new Array(G.E).fill(0);for(let i=0;i<N;i++)G.cellE[i].forEach(e=>{g[e]^=inR[i]})
  ;return g};
 const ok=()=>{const g=outline();for(const es of G.vertE){const l=cnt(g,es,1);if(l!==0&&l!==2)return false}
  // the outside must be all one piece (no holes): flood the squares not in the region, from the border
  const seen=new Array(N).fill(0),q=[];for(let i=0;i<N;i++){const r=Math.floor(i/w),c=i%w;if(!inR[i]&&(r===0||c===0||r===h-1||c===w-1)){seen[i]=1;q.push(i)}}
  while(q.length){const x=q.pop(),r=Math.floor(x/w),c=x%w;for(const[y,z]of[[r-1,c],[r+1,c],[r,c-1],[r,c+1]]){if(y<0||y>=h||z<0||z>=w)continue;const j=y*w+z;if(!inR[j]&&!seen[j]){seen[j]=1;q.push(j)}}}
  for(let i=0;i<N;i++)if(!inR[i]&&!seen[i])return false;return true};
 inR[Math.floor(rnd()*N)]=1;const target=Math.floor(N*(0.35+rnd()*0.25));let size=1;
 for(let t=0;t<N*30&&size<target;t++){const i=Math.floor(rnd()*N);if(inR[i])continue;const r=Math.floor(i/w),c=i%w;if(![[r-1,c],[r+1,c],[r,c-1],[r,c+1]].some(([y,z])=>y>=0&&y<h&&z>=0&&z<w&&inR[y*w+z]))continue;
  inR[i]=1;if(ok())size++;else inR[i]=0}
 const sol=outline();const num=G.cellE.map(es=>cnt(sol,es,1));return make(w,h,num,sol)}
function carve(p,rnd,maxLv){for(const i of [...p.num.keys()].sort(()=>rnd()-.5)){const k=p.num[i];p.num[i]=-1;if(!rate(p,maxLv).solved)p.num[i]=k}return p}
function enc(p){let bits='';p.sol.forEach(v=>bits+=v);let hex='';for(let i=0;i<bits.length;i+=4)hex+=parseInt(bits.slice(i,i+4).padEnd(4,'0'),2).toString(16);
 return p.num.map(n=>n<0?'.':String(n)).join('')+'_'+hex}
function dec(w,h,s){const[a,b]=s.split('_'),G=geo(w,h);const num=a.split('').map(ch=>ch==='.'?-1:+ch);let bits=b.split('').map(c=>parseInt(c,16).toString(2).padStart(4,'0')).join('');
 return make(w,h,num,bits.slice(0,G.E).split('').map(Number))}
function generate(n,level,seed,tries=30){const rnd=seeded(seed||1),cap=level<=1?2:level===2?3:level===3?4:5;let best=null,bd=9;
 for(let a=0;a<tries;a++){const p=randomAnswer(n,n,rnd);carve(p,rnd,level===4?4:cap);if(level===4)for(const i of [...p.num.keys()].sort(()=>rnd()-.5)){if(p.num[i]<0)continue;const k=p.num[i];p.num[i]=-1;const q=rate(p,5);if(!q.solved){p.num[i]=k;continue}if(q.stars>=4)break}const r=rate(p);if(!r.solved)continue;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,findStep,rate,solve,generate,enc,dec,make,geo,seeded,randomAnswer,carve,broken,vname,ename};
})();
if(typeof module!=='undefined')module.exports=LP;
