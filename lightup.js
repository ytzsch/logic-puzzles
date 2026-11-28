/* Light up: put bulbs in white squares so every white square is lit. A bulb lights its row and column until a black square.
   Bulbs may not light each other. A number on a black square says how many bulbs touch it (left, right, above, below).
   Cells: 0 unknown, 1 bulb, 2 no bulb (dot), 3 black square. p.num[i] = number on a black square, or -1. */
const LU=(()=>{
const RULES=[null,
 {id:'num',name:'Numbers',text:'A numbered black square has exactly that many bulbs beside it. When it has them all, its other neighbours get no bulb; when it has only just enough free neighbours, they all get bulbs.'},
 {id:'one',name:'Only one way to light it',text:'A dark square must be lit by a bulb on itself or somewhere it can see. If only one square can still do that, the bulb goes there.'},
 {id:'opts',name:'Number options',text:'Think through every way to place a number\'s bulbs. A square that gets a bulb in all of them gets one; a square that is lit (or never used) in all of them gets no bulb.'},
 {id:'dark',name:'Leaves a square dark',text:'A bulb here would light up every square that could light some other square, without lighting that square itself. It would be left dark, so no bulb here.'},
 {id:'whatif',name:'What if…',text:'Suppose a square had a bulb (or not) and follow the easier rules. If something breaks, it must be the other way.'}
];
const cn=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
const plural=(n,a,b)=>n===1?a:b;
const list=(w,a)=>a.length>3?`the ${a.length} marked squares`:(a.length===1?'the square at ':'the squares at ')+a.map(i=>cn(w,i)).join('; ').replace(/; ([^;]*)$/,' and $1');
function nb4(p,i){const w=p.w,h=p.h,r=Math.floor(i/w),c=i%w,o=[];if(r>0)o.push(i-w);if(r<h-1)o.push(i+w);if(c>0)o.push(i-1);if(c<w-1)o.push(i+1);return o}
function seen(p,i){if(p._seen&&p._seen[i])return p._seen[i];p._seen=p._seen||[];const w=p.w,h=p.h,r=Math.floor(i/w),c=i%w,o=[];
 for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){let y=r+dr,x=c+dc;while(y>=0&&y<h&&x>=0&&x<w&&!p.wall[y*w+x]){o.push(y*w+x);y+=dr;x+=dc}}return p._seen[i]=o}
function litSet(p,g){const L=new Set();for(let i=0;i<g.length;i++)if(g[i]===1){L.add(i);for(const j of seen(p,i))L.add(j)}return L}
const canBulb=(g,L,i)=>g[i]===0&&!L.has(i);
function R1(p,g){const L=litSet(p,g);let best=null;
 for(let i=0;i<g.length;i++){if(p.num[i]<0)continue;const n=p.num[i],nb=nb4(p,i).filter(j=>!p.wall[j]),b=nb.filter(j=>g[j]===1).length,c=nb.filter(j=>canBulb(g,L,j)),dark=nb.filter(j=>g[j]===0&&L.has(j));
  let r=null;
  if(b===n&&(c.length))r={cells:c.map(j=>[j,2]),text:n===0?`The 0 at ${cn(p.w,i)} means no bulbs beside it, so ${list(p.w,c)} next to it ${plural(c.length,'gets','get')} no bulb.`:`The ${n} at ${cn(p.w,i)} already has ${plural(n,'its bulb','its '+n+' bulbs')}, so ${list(p.w,c)} beside it ${plural(c.length,'gets','get')} no bulb.`};
  else if(b<n&&b+c.length===n)r={cells:c.map(j=>[j,1]),text:`The ${n} at ${cn(p.w,i)} needs ${n} ${plural(n,'bulb','bulbs')} beside it${b?`, has ${b}`:''}, and only ${c.length} of its neighbours can still take one. So ${plural(c.length,'it gets a bulb','they all get bulbs')}.`};
  if(r&&(!best||r.cells.length>best.cells.length)){r.hl=[i];best=r}}
 return best}
function sources(p,g,L,i){return[i,...seen(p,i)].filter(j=>canBulb(g,L,j))}
function R2(p,g){const L=litSet(p,g);
 for(let i=0;i<g.length;i++){if(p.wall[i]||L.has(i))continue;const s=sources(p,g,L,i);if(s.length!==1)continue;const j=s[0];
  return{cells:[[j,1]],hl:[i],text:j===i?`The square at ${cn(p.w,i)} isn't lit yet, and nothing it can see could take a bulb. So the bulb must go on the square itself.`:`The square at ${cn(p.w,i)} isn't lit yet. Of all the squares that could light it (itself and those it can see along its row and column), only ${cn(p.w,j)} can still take a bulb. So the bulb goes there.`}}
 return null}
function combos(a,m,s=0,pre=[],out=[]){if(pre.length===m){out.push(pre.slice());return out}for(let i=s;i<a.length;i++){pre.push(a[i]);combos(a,m,i+1,pre,out);pre.pop()}return out}
function R3(p,g){const L=litSet(p,g);let best=null;
 for(let i=0;i<g.length;i++){if(p.num[i]<0)continue;const n=p.num[i],nb=nb4(p,i).filter(j=>!p.wall[j]),need=n-nb.filter(j=>g[j]===1).length,c=nb.filter(j=>canBulb(g,L,j));
  if(need<=0||need>=c.length)continue;const C=combos(c,need).filter(cb=>cb.every((a,x)=>cb.every((b,y)=>x>=y||!seen(p,a).includes(b))));if(!C.length)continue;
  const lits=C.map(cb=>{const s=new Set(cb);cb.forEach(b=>seen(p,b).forEach(j=>s.add(j)));return s});
  const on=c.filter(j=>C.every(cb=>cb.includes(j))),off=c.filter(j=>C.every(cb=>!cb.includes(j)));
  const shade=[];for(let j=0;j<g.length;j++){if(!canBulb(g,L,j)||c.includes(j))continue;if(lits.every((s,k)=>s.has(j)))shade.push(j)}
  if(!on.length&&!off.length&&!shade.length)continue;
  let t=`The ${n} at ${cn(p.w,i)} still needs ${need} ${plural(need,'bulb','bulbs')} among ${c.length} free neighbours, which can go ${C.length===1?'only one way':C.length+' ways'}.`;
  if(on.length)t+=` ${list(p.w,on).replace(/^t/,'T')} ${plural(on.length,'gets a bulb','get bulbs')} in ${C.length===1?'it':'all of them'}.`;
  if(off.length)t+=` ${list(p.w,off).replace(/^t/,'T')} never ${plural(off.length,'does','do')}, so no bulb there.`;
  if(shade.length)t+=` Every way lights ${list(p.w,shade)}, so ${plural(shade.length,'it','they')} can't take a bulb.`;
  const r={cells:[...on.map(j=>[j,1]),...off.map(j=>[j,2]),...shade.map(j=>[j,2])],hl:[i],text:t};if(!best||r.cells.length>best.cells.length)best=r}
 return best}
function R4(p,g){const L=litSet(p,g);
 for(let x=0;x<g.length;x++){if(!canBulb(g,L,x))continue;const xs=new Set([x,...seen(p,x)]);
  for(let y=0;y<g.length;y++){if(p.wall[y]||L.has(y)||xs.has(y))continue;const s=sources(p,g,L,y);if(s.length&&s.every(j=>xs.has(j)))
   return{cells:[[x,2]],hl:[y],text:`The square at ${cn(p.w,y)} can only be lit from ${list(p.w,s)}. A bulb at ${cn(p.w,x)} would light all of those, so none of them could take a bulb, but it wouldn't light ${cn(p.w,y)} itself. That square would stay dark, so ${cn(p.w,x)} gets no bulb.`}}}
 return null}
const EASY=[null,R1,R2,R3,R4];
function broken(p,g){const L=litSet(p,g);
 for(let i=0;i<g.length;i++){if(g[i]===1){const b=seen(p,i).find(j=>g[j]===1);if(b!=null)return`two bulbs would light each other (at ${cn(p.w,i)} and ${cn(p.w,b)})`}
  if(p.num[i]>=0){const nb=nb4(p,i).filter(j=>!p.wall[j]),b=nb.filter(j=>g[j]===1).length,c=nb.filter(j=>canBulb(g,L,j)).length;
   if(b>p.num[i])return`the ${p.num[i]} at ${cn(p.w,i)} would have ${b} bulbs beside it`;if(b+c<p.num[i])return`the ${p.num[i]} at ${cn(p.w,i)} couldn't get ${p.num[i]} bulbs beside it`}
  if(!p.wall[i]&&!L.has(i)&&!sources(p,g,L,i).length)return`the square at ${cn(p.w,i)} could never be lit`}
 return null}
function propagate(p,g){const steps=[];for(let guard=0;guard<300;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
 for(let lv=1;lv<=4&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
function R5(p,g){const L=litSet(p,g);let best=null;
 for(let i=0;i<g.length;i++){if(!canBulb(g,L,i))continue;for(const v of[1,2]){const t=g.slice();t[i]=v;const r=propagate(p,t);if(!r.broken)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
  best={len,cells:[[i,v===1?2:1]],hl:[i],text:`Suppose the square at ${cn(p.w,i)} ${v===1?'had a bulb':'had no bulb'}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So it ${v===1?'gets no bulb':'gets a bulb'}.`};if(!len)break}}
 if(best)delete best.len;return best}
function done(p,g){const L=litSet(p,g);for(let i=0;i<g.length;i++)if(canBulb(g,L,i))return false;return true}
function findStep(p,g,maxLv=5){for(let lv=1;lv<=maxLv;lv++){const s=lv<5?EASY[lv](p,g):R5(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
function rate(p,maxLv=5){const g=p.init.slice(),cnt=[0,0,0,0,0,0];let steps=0;
 for(;;){if(done(p,g))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt,steps};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 if(broken(p,g))return{solved:false,cnt,steps};const L=litSet(p,g);for(let i=0;i<g.length;i++)if(!p.wall[i]&&!L.has(i))return{solved:false,cnt,steps};
 const bulbs=g.map(v=>v===1?1:0);if(p.sol&&bulbs.some((v,i)=>v!==p.sol[i]))return{solved:false,cnt,steps};
 const score=(cnt[3]*0.5+cnt[4]*1.2+cnt[5]*3)/p.w,stars=score<0.15?1:score<0.5?2:score<1?3:score<1.8?4:5;
 return{solved:true,cnt,steps,stars,score}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
function make(w,h,wall,num,sol){return{w,h,wall,num,sol,init:wall.map(x=>x?3:0)}}
function randomLayout(n,rnd){const N=n*n,wall=new Array(N).fill(0),d=0.17+rnd()*0.08;
 for(let i=0;i<N;i++){const j=N-1-i;if(j<i)break;if(rnd()<d){wall[i]=1;wall[j]=1}}
 const p=make(n,n,wall,new Array(N).fill(-1),null);const g=p.init.slice();
 const order=[...Array(N).keys()].sort(()=>rnd()-.5);
 for(const i of order){if(wall[i])continue;const L=litSet(p,g);if(!L.has(i))g[i]=1}
 const sol=g.map(v=>v===1?1:0);p.sol=sol;
 p.num=wall.map((x,i)=>x?nb4(p,i).filter(j=>sol[j]).length:-1);return p}
// drop numbers (making plain black squares) while the rules can still solve it
function carve(p,rnd,maxLv){const order=[...p.num.keys()].filter(i=>p.num[i]>=0).sort(()=>rnd()-.5);
 for(const i of order){const k=p.num[i];p.num[i]=-1;if(!rate(p,maxLv).solved)p.num[i]=k}return p}
function enc(p){return p.wall.map((x,i)=>x?(p.num[i]>=0?String(p.num[i]):'x'):(p.sol[i]?'B':'.')).join('')}
function dec(n,s){const wall=[],num=[],sol=[];for(const ch of s){const isW=ch==='x'||/[0-4]/.test(ch);wall.push(isW?1:0);num.push(/[0-4]/.test(ch)?+ch:-1);sol.push(ch==='B'?1:0)}return make(n,n,wall,num,sol)}
function generate(n,level,seed,tries=40){const rnd=seeded(seed||1),cap=level<=2?2:level===3?3:5;let best=null,bd=9;
 for(let a=0;a<tries;a++){const p=randomLayout(n,rnd);if(!rate(p,5).solved)continue;carve(p,rnd,cap);const r=rate(p);if(!r.solved)continue;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,findStep,rate,generate,enc,dec,seeded,randomLayout,carve,litSet,seen,nb4,broken,make};
})();
if(typeof module!=='undefined')module.exports=LU;
