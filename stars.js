/* Star battle: every row, column and region holds k stars (1 on small grids, 2 on 10x10). Stars never touch, not even at a corner.
   Cells: 0 unknown, 1 star, 2 empty. Regions: p.reg[i] = region number. */
const SB=(()=>{
const COLOURS=['red','orange','yellow','green','teal','blue','purple','pink','brown','grey'];
const RULES=[null,
 {id:'around',name:'Around a star',text:'Stars never touch, not even at a corner. The eight squares around a star are empty.'},
 {id:'count',name:'Counting',text:'A row, column or region that already has its stars is empty everywhere else. One with only as many free squares as stars still needed has stars in all of them.'},
 {id:'squeeze',name:'Squeeze',text:'Look at every way the stars still needed could fit into a row, column or region. A square that touches a star in all of them (or is never used) is empty.'},
 {id:'confine',name:'Confined regions',text:'When some regions can only put their stars in certain rows (or columns), and those rows need exactly that many, everything else in those rows is empty. It works the other way round too.'},
 {id:'whatif',name:'What if…',text:'Suppose a square held a star (or was empty) and follow the easier rules. If something breaks, it must be the other way.'}
];
const cellName=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
const plural=(n,a,b)=>n===1?a:b;
function nb8(n,i){const r=Math.floor(i/n),c=i%n,o=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const y=r+a,x=c+b;if(y>=0&&y<n&&x>=0&&x<n)o.push(y*n+x)}return o}
const touch=(n,a,b)=>a!==b&&Math.abs(Math.floor(a/n)-Math.floor(b/n))<=1&&Math.abs(a%n-b%n)<=1;
function units(p){if(p._u)return p._u;const n=p.w,U=[];
 for(let r=0;r<n;r++){const c=[];for(let j=0;j<n;j++)c.push(r*n+j);U.push({kind:'r',k:r,cells:c,name:'row '+(r+1)})}
 for(let j=0;j<n;j++){const c=[];for(let r=0;r<n;r++)c.push(r*n+j);U.push({kind:'c',k:j,cells:c,name:'column '+(j+1)})}
 for(let g=0;g<n;g++){const c=[];for(let i=0;i<n*n;i++)if(p.reg[i]===g)c.push(i);U.push({kind:'g',k:g,cells:c,name:`the ${COLOURS[g]} region`})}
 return p._u=U}
const cap=s=>s[0].toUpperCase()+s.slice(1);
const st=(U,g)=>U.cells.filter(i=>g[i]===1).length;
const cand=(U,g)=>U.cells.filter(i=>!g[i]);
// all ways to put m non-touching stars into the list of cells (m<=2 in practice)
function placements(n,cs,m){if(m===0)return[[]];if(m===1)return cs.map(i=>[i]);const out=[];
 for(let a=0;a<cs.length;a++)for(const rest of placements(n,cs.slice(a+1),m-1))if(rest.every(b=>!touch(n,cs[a],b)))out.push([cs[a],...rest]);return out}
const hlOf=U=>U.kind==='g'?{hl:U.cells}:{lines:[[U.kind,U.k]]};
function R1(p,g){const n=p.w;let best=null;
 for(let i=0;i<n*n;i++){if(g[i]!==1)continue;const cs=nb8(n,i).filter(j=>!g[j]);if(cs.length&&(!best||cs.length>best.cells.length))best={cells:cs.map(j=>[j,2]),hl:[i],text:`Stars never touch, not even at a corner. So the ${plural(cs.length,'free square','free squares')} around the star at ${cellName(n,i)} ${plural(cs.length,'is','are')} empty.`}}
 return best}
function R2(p,g){let best=null;const k=p.k;
 for(const U of units(p)){const s=st(U,g),c=cand(U,g);if(!c.length)continue;let r=null;
  if(s===k)r={cells:c.map(i=>[i,2]),text:`${cap(U.name)} needs ${k} ${plural(k,'star','stars')} and already has ${plural(k,'it','them')}, so its other squares are empty.`};
  else if(c.length===k-s)r={cells:c.map(i=>[i,1]),text:`${cap(U.name)} still needs ${k-s} ${plural(k-s,'star','stars')} and has only ${c.length} free ${plural(c.length,'square','squares')} left, so ${plural(c.length,'it holds a star','they all hold stars')}.`};
  if(r&&(!best||r.cells.length>best.cells.length))best={...r,...hlOf(U)}}
 return best}
const sqs=(n,a)=>a.length>3?`the ${a.length} marked squares`:a.length===1?`the square at ${cellName(n,a[0])}`:'the squares at '+a.map(i=>cellName(n,i)).join('; ').replace(/; ([^;]*)$/,' and $1');
function R3(p,g){const n=p.w;let best=null;
 for(const U of units(p)){const need=p.k-st(U,g),c=cand(U,g);if(need<=0||!c.length)continue;const P=placements(n,c,need);if(!P.length||P.length>200)continue;
  if(P.length===1&&need>1&&P[0].length<c.length){const r={cells:P[0].map(i=>[i,1]),text:`${cap(U.name)} still needs ${need} stars, and there's only one way to fit them into its free squares without them touching: ${sqs(n,P[0])}. So those are stars.`,...hlOf(U)};if(!best||r.cells.length>best.cells.length)best=r;continue}
  const outside=[],inside=[];
  for(let x=0;x<n*n;x++){if(g[x])continue;const inU=c.includes(x);
   if(!inU&&P.every(pl=>pl.some(s=>touch(n,s,x))))outside.push(x);
   else if(inU&&P.every(pl=>!pl.includes(x)))inside.push(x)}
  if(!outside.length&&!inside.length)continue;
  let t=need===1?`${cap(U.name)}'s star must go in one of its ${c.length} free squares.`:`${cap(U.name)} still needs ${need} stars, and there ${P.length===1?'is only one way':'are '+P.length+' ways'} to fit them into its free squares without them touching.`;
  if(outside.length)t+=` ${need===1?'Every one of those squares touches':'Every way puts a star next to'} ${sqs(n,outside)}, so ${plural(outside.length,'it is','they are')} empty.`;
  if(inside.length)t+=` ${cap(sqs(n,inside))} ${plural(inside.length,"isn't","aren't")} part of any of them, so ${plural(inside.length,'it is','they are')} empty.`;
  const r={cells:[...outside,...inside].map(i=>[i,2]),text:t,...hlOf(U)};
  if(!best||r.cells.length>best.cells.length)best=r}
 return best}
function combos(a,m,start=0,pre=[],out=[]){if(pre.length===m){out.push(pre.slice());return out}for(let i=start;i<a.length;i++){pre.push(a[i]);combos(a,m,i+1,pre,out);pre.pop()}return out}
function R4(p,g){const n=p.w,U=units(p),rows=U.filter(u=>u.kind==='r'),cols=U.filter(u=>u.kind==='c'),regs=U.filter(u=>u.kind==='g');let best=null;
 const need=u=>p.k-st(u,g);
 const tryPair=(A,B,lineOf,labelA,labelB)=>{ // groups of A confined to members of B
  const open=A.filter(u=>need(u)>0);
  for(let m=1;m<=Math.min(3,open.length);m++)for(const S of combos(open,m)){
   const cs=S.flatMap(u=>cand(u,g));if(!cs.length)continue;const Bs=B.filter(b=>cs.some(i=>b.cells.includes(i)));
   if(Bs.length!==m)continue;const nS=S.reduce((a,u)=>a+need(u),0),nB=Bs.reduce((a,u)=>a+need(u),0);if(nS!==nB)continue;
   const inS=new Set(S.flatMap(u=>u.cells)),out=Bs.flatMap(b=>cand(b,g)).filter(i=>!inS.has(i));if(!out.length)continue;
   const sN=S.map(u=>u.name.replace(/^the /,'')),bN=Bs.map(b=>b.name);
   const list=a=>a.length===1?a[0]:a.slice(0,-1).join(', ')+' and '+a[a.length-1];
   const text=m===1?`All the free squares of ${S[0].name} are in ${bN[0]}, so its ${plural(nS,'star','stars')} must go there. ${cap(bN[0])} needs just ${nB} ${plural(nB,'star','stars')}, so everything else in ${bN[0]} is empty.`
    :`All the free squares of the ${list(sN)} ${labelA} lie in ${list(bN)}. Their ${nS} ${plural(nS,'star','stars')} must go there, and those ${m} ${labelB} need exactly ${nB} between them, so everything else in them is empty.`;
   const r={cells:out.map(i=>[i,2]),text,hl:S.flatMap(u=>u.kind==='g'?u.cells:[]),lines:[...S,...Bs].filter(u=>u.kind!=='g').map(u=>[u.kind,u.k]),hl2:Bs.filter(b=>b.kind==='g').flatMap(b=>b.cells)};
   if(r.hl2.length)r.hl=r.hl.concat(r.hl2);delete r.hl2;
   if(!best||r.cells.length>best.cells.length)best=r}};
 tryPair(regs,rows,null,'regions','rows');tryPair(regs,cols,null,'regions','columns');
 tryPair(rows,regs,null,'rows','regions');tryPair(cols,regs,null,'columns','regions');
 return best}
const EASY=[null,R1,R2,R3,R4];
function broken(p,g){const n=p.w,k=p.k;
 for(let i=0;i<n*n;i++){if(g[i]!==1)continue;const t=nb8(n,i).find(j=>g[j]===1);if(t!=null)return`two stars would touch (at ${cellName(n,i)} and ${cellName(n,t)})`}
 for(const U of units(p)){const s=st(U,g);if(s>k)return`${U.name} would have ${s} stars but needs only ${k}`;const need=k-s;if(need>0&&!placements(n,cand(U,g),need).length)return need===1||!cand(U,g).length?`${U.name} would have nowhere left for its ${plural(need,'star','stars')}`:`${U.name} would have no room for ${need} stars that don't touch`}
 return null}
function propagate(p,g){const steps=[];for(let guard=0;guard<400;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
 for(let lv=1;lv<=4&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
function R5(p,g){const n=p.w;let best=null;
 for(let i=0;i<n*n;i++){if(g[i])continue;
  for(const v of[1,2]){const t=g.slice();t[i]=v;const r=propagate(p,t);if(!r.broken)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
   best={len,cells:[[i,v===1?2:1]],hl:[i],text:`Suppose the square at ${cellName(n,i)} ${v===1?'held a star':'were empty'}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So it must be ${v===1?'empty':'a star'}.`};
   if(!len)break}}
 if(best)delete best.len;return best}
function findStep(p,g){for(let lv=1;lv<=5;lv++){const s=lv<5?EASY[lv](p,g):R5(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
/* ---- rating, generating, encoding ---- */
function rate(p){const g=new Array(p.w*p.w).fill(0),cnt=[0,0,0,0,0,0];let steps=0;
 for(;;){if(!g.includes(0))break;const s=findStep(p,g);if(!s)return{solved:false,cnt,steps};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 const sol=g.map(v=>v===1?1:0),score=(cnt[3]*0.5+cnt[4]*1.2+cnt[5]*3)/p.w,stars=score<0.1?1:score<0.4?2:score<0.8?3:score<1.6?4:5;
 return{solved:true,cnt,steps,stars,score,sol}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
const shuffle=(a,rnd)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function randomStars(n,k,rnd){const colCount=new Array(n).fill(0),rows=[];let budget=20000;
 const pairs=[];for(let a=0;a<n;a++){if(k===1)pairs.push([a]);else for(let b=a+2;b<n;b++)pairs.push([a,b])}
 function go(r){if(--budget<0)return false;if(r===n)return colCount.every(c=>c===k);
  if(colCount.some(c=>k-c>Math.ceil((n-r)/2)))return false;for(const pr of shuffle(pairs.slice(),rnd)){
  if(pr.some(c=>colCount[c]>=k))continue;if(r>0&&pr.some(c=>rows[r-1].some(d=>Math.abs(c-d)<=1)))continue;
  rows[r]=pr;pr.forEach(c=>colCount[c]++);if(go(r+1))return true;pr.forEach(c=>colCount[c]--)}return false}
 return go(0)?rows:null}
function growRegions(n,seeds,rnd){const reg=new Array(n*n).fill(-1);const front=[];seeds.forEach((s,i)=>{reg[s]=i;front.push(s)});
 let left=n*n-seeds.length;
 while(left){const i=front[Math.floor(rnd()*front.length)],r=Math.floor(i/n),c=i%n;const nb=[[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([y,x])=>y>=0&&y<n&&x>=0&&x<n&&reg[y*n+x]<0);
  if(!nb.length){front.splice(front.indexOf(i),1);continue}const[y,x]=nb[Math.floor(rnd()*nb.length)];reg[y*n+x]=reg[i];front.push(y*n+x);left--}
 return reg}
function randomPuzzle(n,k,rnd){const rows=randomStars(n,k,rnd);if(!rows)return null;const stars=[];rows.forEach((pr,r)=>pr.forEach(c=>stars.push(r*n+c)));
 let reg=growRegions(n,shuffle(stars.slice(),rnd),rnd);
 if(k===2){// pair up the 2n pieces into n regions, each joining two touching pieces
  const m=stars.length,adj=Array.from({length:m},()=>new Set());
  for(let i=0;i<n*n;i++){const r=Math.floor(i/n),c=i%n;if(c<n-1&&reg[i]!==reg[i+1]){adj[reg[i]].add(reg[i+1]);adj[reg[i+1]].add(reg[i])}if(r<n-1&&reg[i]!==reg[i+n]){adj[reg[i]].add(reg[i+n]);adj[reg[i+n]].add(reg[i])}}
  const mate=new Array(m).fill(-1);
  for(let tries=0;tries<30;tries++){mate.fill(-1);let ok=true;for(const a of shuffle([...Array(m).keys()],rnd)){if(mate[a]>=0)continue;const opts=[...adj[a]].filter(b=>mate[b]<0);if(!opts.length){ok=false;break}const b=opts[Math.floor(rnd()*opts.length)];mate[a]=b;mate[b]=a}if(ok)break;if(tries===29)return null}
  const id=new Array(m).fill(-1);let next=0;for(let a=0;a<m;a++){if(id[a]<0){id[a]=next;id[mate[a]]=next;next++}}reg=reg.map(x=>id[x])}
 // number regions in reading order so colours spread out
 const order=[],seen=new Map();reg.forEach(x=>{if(!seen.has(x)){seen.set(x,seen.size)}});reg=reg.map(x=>seen.get(x));
 const sol=new Array(n*n).fill(0);stars.forEach(i=>sol[i]=1);return{w:n,h:n,k,reg,sol}}
/* Count solutions (up to cap) by filling row by row: used to steer the generator towards exactly one answer. */
function countSolutions(n,k,reg,cap=2){const col=new Array(n).fill(0),rc=new Array(n).fill(0),regLeft=new Array(n).fill(0);
 const rowsOfReg=Array.from({length:n},()=>new Array(n+1).fill(0));// cells of region g in rows >= r
 for(let r=n-1;r>=0;r--){for(let g=0;g<n;g++)rowsOfReg[g][r]=rowsOfReg[g][r+1];for(let c=0;c<n;c++)rowsOfReg[reg[r*n+c]][r]++}
 const opts=[];for(let a=0;a<n;a++){if(k===1)opts.push([a]);else for(let b=a+2;b<n;b++)opts.push([a,b])}
 let found=0,prev=[];
 function go(r){if(found>=cap)return;if(r===n){found++;return}
  for(let g=0;g<n;g++)if(k-rc[g]>0&&rowsOfReg[g][r]===0)return;
  for(let c=0;c<n;c++)if(k-col[c]>Math.ceil((n-r)/2))return;
  for(const o of opts){let ok=true;for(const c of o){if(col[c]>=k||rc[reg[r*n+c]]>=k||prev.some(d=>Math.abs(c-d)<=1)){ok=false;break}}
   if(ok&&k===2&&reg[r*n+o[0]]===reg[r*n+o[1]]&&rc[reg[r*n+o[0]]]>=k-1)ok=false;
   if(!ok)continue;const save=prev;o.forEach(c=>{col[c]++;rc[reg[r*n+c]]++});prev=o;go(r+1);prev=save;o.forEach(c=>{col[c]--;rc[reg[r*n+c]]--});if(found>=cap)return}}
 go(0);return found}
function connectedWithout(n,reg,i){const g=reg[i],cells=[];for(let j=0;j<n*n;j++)if(reg[j]===g&&j!==i)cells.push(j);if(!cells.length)return false;
 const seen=new Set([cells[0]]),q=[cells[0]];while(q.length){const x=q.pop(),r=Math.floor(x/n),c=x%n;for(const[y,z]of[[r-1,c],[r+1,c],[r,c-1],[r,c+1]]){if(y<0||y>=n||z<0||z>=n)continue;const j=y*n+z;if(j!==i&&reg[j]===g&&!seen.has(j)){seen.add(j);q.push(j)}}}
 return seen.size===cells.length}
/* Nudge region borders (never moving a star) until the puzzle has exactly one solution. */
function improve(p,rnd,steps=600){const n=p.w;let cur=countSolutions(n,p.k,p.reg,30);
 for(let t=0;t<steps&&cur>1;t++){const i=Math.floor(rnd()*n*n);if(p.sol[i])continue;const r=Math.floor(i/n),c=i%n;
  const nbr=[[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([y,x])=>y>=0&&y<n&&x>=0&&x<n).map(([y,x])=>p.reg[y*n+x]).filter(g=>g!==p.reg[i]);if(!nbr.length)continue;
  if(!connectedWithout(n,p.reg,i))continue;const old=p.reg[i];p.reg[i]=nbr[Math.floor(rnd()*nbr.length)];
  const c2=countSolutions(n,p.k,p.reg,30);if(c2>=1&&c2<=cur)cur=c2;else p.reg[i]=old}
 return cur===1}
/* Keep nudging borders while the puzzle stays single-answer and solvable by the rules, keeping changes that make it harder. */
function harden(p,rnd,steps,goal){const n=p.w;let r=rate(p);if(!r.solved)return null;
 for(let t=0;t<steps&&r.stars<goal;t++){const i=Math.floor(rnd()*n*n);if(p.sol[i])continue;const y=Math.floor(i/n),x=i%n;
  const nbr=[[y-1,x],[y+1,x],[y,x-1],[y,x+1]].filter(([a,b])=>a>=0&&a<n&&b>=0&&b<n).map(([a,b])=>p.reg[a*n+b]).filter(g=>g!==p.reg[i]);if(!nbr.length||!connectedWithout(n,p.reg,i))continue;
  const old=p.reg[i];p.reg[i]=nbr[Math.floor(rnd()*nbr.length)];
  if(countSolutions(n,p.k,p.reg,2)!==1){p.reg[i]=old;continue}const r2=rate(p);if(r2.solved&&r2.score>=r.score)r=r2;else p.reg[i]=old}
 return r}
function enc(p){return p.reg.map((g,i)=>{const ch=String.fromCharCode(97+g);return p.sol[i]?ch.toUpperCase():ch}).join('')}
function dec(n,s){const reg=[],sol=[];for(const ch of s){const lo=ch.toLowerCase();reg.push(lo.charCodeAt(0)-97);sol.push(ch!==lo?1:0)}const k=sol.reduce((a,b)=>a+b,0)/n;return{w:n,h:n,k,reg,sol}}
const kFor=n=>n>=10?2:1;
function generate(n,level,seed,tries=60){const rnd=seeded(seed||1),k=kFor(n);let best=null,bd=9;
 for(let a=0;a<tries;a++){const p=randomPuzzle(n,k,rnd);if(!p||!improve(p,rnd))continue;const r=k===1?harden(p,rnd,level>=3?250:0,level):rate(p);if(!r||!r.solved)continue;if(r.sol.some((v,i)=>v!==p.sol[i]))continue;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,COLOURS,findStep,rate,generate,enc,dec,seeded,randomPuzzle,kFor,broken,countSolutions,improve,harden};
})();
if(typeof module!=='undefined')module.exports=SB;
