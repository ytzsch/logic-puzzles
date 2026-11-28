/* Islands: shade the sea so that each number sits in an island of exactly that many squares (one number per island),
   islands don't touch except at corners, all the sea is joined up, and there is no 2x2 block of sea.
   Cells: 0 unknown, 1 sea, 2 island; number squares are island and fixed. p.num[i] = number or 0. */
const IS=(()=>{
const RULES=[null,
 {id:'gaps',name:'Ones and gaps',text:'A 1 is a whole island, so the squares beside it are sea. A square touching two different numbered islands is sea too, or they would join.'},
 {id:'done',name:'Finished island',text:'When an island has as many squares as its number, it is finished: every square around it is sea.'},
 {id:'pool',name:'No 2×2 sea',text:'The sea can never fill a 2×2 block. When three squares of a block are sea, the fourth is island.'},
 {id:'reach',name:'Out of reach',text:'Every island square belongs to a numbered island. A square that no unfinished island can reach (it is too far for the squares it has left) is sea.'},
 {id:'way',name:'Only way out',text:'All the sea must join up, and every island must grow to its number. A patch of sea, or an unfinished island, with only one free square to grow into must use it.'},
 {id:'whatif',name:'What if…',text:'Suppose a square were sea (or island) and follow the easier rules. If something breaks, it must be the other way.'}
];
const cn=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
const plural=(n,a,b)=>n===1?a:b;
const list=(w,a)=>a.length>3?`the ${a.length} marked squares`:(a.length===1?'the square at ':'the squares at ')+a.map(i=>cn(w,i)).join('; ').replace(/; ([^;]*)$/,' and $1');
const cap=s=>s[0].toUpperCase()+s.slice(1);
function nb4(p,i){const w=p.w,h=p.h,r=Math.floor(i/w),c=i%w,o=[];if(r>0)o.push(i-w);if(r<h-1)o.push(i+w);if(c>0)o.push(i-1);if(c<w-1)o.push(i+1);return o}
// connected groups of cells with value v
function groups(p,g,v){const seen=new Int32Array(g.length).fill(-1),out=[];
 for(let i=0;i<g.length;i++){if(g[i]!==v||seen[i]>=0)continue;const id=out.length,cells=[i];seen[i]=id;for(let k=0;k<cells.length;k++)for(const j of nb4(p,cells[k]))if(g[j]===v&&seen[j]<0){seen[j]=id;cells.push(j)}out.push(cells)}
 return{out,of:seen}}
function islands(p,g){const{out,of}=groups(p,g,2);return{list:out.map(cells=>{const nums=cells.filter(i=>p.num[i]);return{cells,nums,n:nums.length===1?p.num[nums[0]]:0}}),of}}
function R1(p,g){
 for(let i=0;i<g.length;i++){if(p.num[i]!==1)continue;const u=nb4(p,i).filter(j=>!g[j]);if(u.length)return{cells:u.map(j=>[j,1]),hl:[i],text:`The 1 at ${cn(p.w,i)} is an island on its own, so ${list(p.w,u)} beside it ${plural(u.length,'is','are')} sea.`}}
 const{list:I,of}=islands(p,g);
 for(let i=0;i<g.length;i++){if(g[i])continue;const ids=new Set(nb4(p,i).filter(j=>g[j]===2).map(j=>of[j]).filter(k=>I[k].nums.length));
  if(ids.size>=2){const ns=[...ids].map(k=>I[k].n||p.num[I[k].nums[0]]);return{cells:[[i,1]],hl:[i],text:`The square at ${cn(p.w,i)} touches two different numbered islands (the ${ns[0]} and the ${ns[1]}). If it were island, they would join into one, so it is sea.`}}}
 return null}
function R2(p,g){const{list:I}=islands(p,g);let best=null;
 for(const isl of I){if(isl.nums.length!==1||isl.cells.length!==isl.n)continue;const around=new Set();for(const c of isl.cells)for(const j of nb4(p,c))if(!g[j])around.add(j);if(!around.size)continue;
  const r={cells:[...around].map(j=>[j,1]),hl:isl.cells,text:`The ${isl.n} at ${cn(p.w,isl.nums[0])} already has all ${isl.n} of its squares, so the island is finished and ${list(p.w,[...around])} around it ${plural(around.size,'is','are')} sea.`};
  if(!best||r.cells.length>best.cells.length)best=r}
 return best}
function R3(p,g){const w=p.w;for(let r=0;r+1<p.h;r++)for(let c=0;c+1<w;c++){const b=[r*w+c,r*w+c+1,(r+1)*w+c,(r+1)*w+c+1],sea=b.filter(i=>g[i]===1),u=b.filter(i=>!g[i]);
  if(sea.length===3&&u.length===1)return{cells:[[u[0],2]],hl:b,text:`Three squares of the 2×2 block at rows ${r+1}–${r+2}, columns ${c+1}–${c+2} are sea. The sea can never fill a whole 2×2 block, so the fourth square, at ${cn(w,u[0])}, is island.`}}
 return null}
// squares each unfinished numbered island could still reach
function reach(p,g){const{list:I,of}=islands(p,g),can=new Set();
 for(const isl of I){if(isl.nums.length!==1)continue;const left=isl.n-isl.cells.length;if(left<=0)continue;const mine=new Set(isl.cells);
  const dist=new Map();let q=[...isl.cells];isl.cells.forEach(c=>dist.set(c,0));
  while(q.length){const nq=[];for(const x of q){const d=dist.get(x);if(d>=left)continue;for(const j of nb4(p,x)){if(dist.has(j)||g[j]===1)continue;
    if(g[j]===2&&!mine.has(j)&&I[of[j]].nums.length)continue;
    if(nb4(p,j).some(k=>g[k]===2&&!mine.has(k)&&I[of[k]].nums.length))continue;
    dist.set(j,d+1);can.add(j);nq.push(j)}}q=nq}}
 return can}
function R4(p,g){const can=reach(p,g),out=[];for(let i=0;i<g.length;i++)if(!g[i]&&!can.has(i))out.push(i);
 if(!out.length)return null;
 return{cells:out.map(i=>[i,1]),text:`No unfinished island can reach ${list(p.w,out)}: the numbers nearby are too far away for the squares they have left, or are already finished. Every island square belongs to a numbered island, so ${plural(out.length,'it is','these are')} sea.`}}
function R5(p,g){const S=groups(p,g,1).out,totalSea=S.reduce((a,c)=>a+c.length,0),anyUnknown=g.includes(0);
 if(S.length>1)for(const comp of S){const ex=new Set();for(const c of comp)for(const j of nb4(p,c))if(!g[j])ex.add(j);
  if(ex.size===1){const j=[...ex][0];return{cells:[[j,1]],hl:comp,text:`This patch of sea (${comp.length} ${plural(comp.length,'square','squares')}) has to join up with the rest of the sea, and its only free neighbour is the square at ${cn(p.w,j)}. So that is sea.`}}}
 const{list:I}=islands(p,g);
 for(const isl of I){const need=isl.nums.length===1?isl.n-isl.cells.length:isl.nums.length===0?1:0;if(need<=0)continue;const ex=new Set();for(const c of isl.cells)for(const j of nb4(p,c))if(!g[j])ex.add(j);
  if(ex.size===1){const j=[...ex][0];return{cells:[[j,2]],hl:isl.cells,text:isl.nums.length?`The ${isl.n} at ${cn(p.w,isl.nums[0])} still needs ${need} more ${plural(need,'square','squares')}, and the only free square it can grow into is at ${cn(p.w,j)}. So that is island.`:`The island square${isl.cells.length>1?'s':''} here ${isl.cells.length>1?'have':'has'} no number yet and must join a numbered island. The only way out is the square at ${cn(p.w,j)}, so that is island.`}}}
 return null}
const EASY=[null,R1,R2,R3,R4,R5];
function broken(p,g){const w=p.w,{list:I}=islands(p,g);
 for(const isl of I){if(isl.nums.length>1)return`two numbers (${isl.nums.map(i=>p.num[i]).join(' and ')}) would be in the same island`;
  if(isl.nums.length===1&&isl.cells.length>isl.n)return`the ${isl.n} at ${cn(w,isl.nums[0])} would have more than ${isl.n} squares`}
 for(let r=0;r+1<p.h;r++)for(let c=0;c+1<w;c++){const b=[r*w+c,r*w+c+1,(r+1)*w+c,(r+1)*w+c+1];if(b.every(i=>g[i]===1))return`the sea would fill the 2×2 block at rows ${r+1}–${r+2}, columns ${c+1}–${c+2}`}
 // every unfinished island must be able to grow to its number
 for(const isl of I){if(isl.nums.length!==1||isl.cells.length>=isl.n)continue;const mine=new Set(isl.cells),seen=new Set(isl.cells),q=[...isl.cells];
  while(q.length&&seen.size<isl.n){const x=q.shift();for(const j of nb4(p,x)){if(seen.has(j)||g[j]===1)continue;if(g[j]===2&&!mine.has(j))continue;if(nb4(p,j).some(k=>g[k]===2&&!mine.has(k)&&I.find(z=>z.cells.includes(k)).nums.length))continue;seen.add(j);q.push(j)}}
  if(seen.size<isl.n)return`the ${isl.n} at ${cn(w,isl.nums[0])} would have no room to grow to ${isl.n} squares`}
 // island squares without a number must be reachable by some number
 const can=reach(p,g);for(const isl of I)if(!isl.nums.length&&!isl.cells.some(c=>can.has(c))&&!isl.cells.some(c=>nb4(p,c).some(j=>can.has(j))))return`the island square at ${cn(w,isl.cells[0])} could never join a numbered island`;
 // all the sea must be able to join up through free squares
 const S=groups(p,g,1).out;if(S.length>1){const start=S[0][0],seen=new Set([start]),q=[start];while(q.length){const x=q.pop();for(const j of nb4(p,x))if(!seen.has(j)&&g[j]!==2){seen.add(j);q.push(j)}}
  if(S.some(comp=>!seen.has(comp[0])))return'the sea would be cut into separate pieces'}
 return null}
function propagate(p,g){const steps=[];for(let guard=0;guard<400;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
 for(let lv=1;lv<=5&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
function R6(p,g){let best=null;
 for(let i=0;i<g.length;i++){if(g[i])continue;for(const v of[1,2]){const t=g.slice();t[i]=v;const r=propagate(p,t);if(!r.broken)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
  best={len,cells:[[i,v===1?2:1]],hl:[i],text:`Suppose the square at ${cn(p.w,i)} were ${v===1?'sea':'island'}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So it must be ${v===1?'island':'sea'}.`};if(!len)break}if(best&&!best.len)break}
 if(best)delete best.len;return best}
function findStep(p,g,maxLv=6){for(let lv=1;lv<=maxLv;lv++){const s=lv<6?EASY[lv](p,g):R6(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
function rate(p,maxLv=6){const g=p.init.slice(),cnt=[0,0,0,0,0,0,0];let steps=0;
 for(;;){if(!g.includes(0))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt,steps};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 if(broken(p,g)||(p.sol&&g.some((v,i)=>(v===1)!==(p.sol[i]===1))))return{solved:false,cnt,steps};
 const score=(cnt[4]*0.3+cnt[5]*0.8+cnt[6]*2.5)/p.w,stars=score<0.15?1:score<0.4?2:score<0.8?3:score<1.4?4:5;
 return{solved:true,cnt,steps,stars,score}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
function make(w,h,num,sol){return{w,h,num,sol,init:num.map(n=>n?2:0)}}
/* a random answer: start with all sea and turn squares into island while the sea stays joined, until no 2x2 sea is left */
function randomAnswer(n,rnd,maxSize){const N=n*n,isl=new Array(N).fill(0),owner=new Array(N).fill(-1),sizes=[];const p={w:n,h:n};
 const seaJoined=()=>{let start=-1,count=0;for(let i=0;i<N;i++)if(!isl[i]){count++;if(start<0)start=i}if(start<0)return false;const seen=new Set([start]),q=[start];while(q.length){const x=q.pop();for(const j of nb4(p,x))if(!isl[j]&&!seen.has(j)){seen.add(j);q.push(j)}}return seen.size===count};
 const pools=()=>{const o=[];for(let r=0;r+1<n;r++)for(let c=0;c+1<n;c++){const b=[r*n+c,r*n+c+1,(r+1)*n+c,(r+1)*n+c+1];if(b.every(i=>!isl[i]))o.push(b)}return o};
 for(let guard=0;guard<N*20;guard++){const P=pools();if(!P.length)break;const b=P[Math.floor(rnd()*P.length)],order=b.slice().sort(()=>rnd()-.5);let done=false;
  for(const i of order){const nbIs=[...new Set(nb4(p,i).filter(j=>isl[j]).map(j=>owner[j]))];
   if(nbIs.length>1)continue;let id;if(nbIs.length===1){id=nbIs[0];if(sizes[id]>=maxSize)continue}else id=-1;
   isl[i]=1;if(!seaJoined()){isl[i]=0;continue}if(id<0){id=sizes.length;sizes.push(0)}owner[i]=id;sizes[id]++;done=true;break}
  if(!done)return null}
 if(pools().length)return null;
 const num=new Array(N).fill(0);for(let id=0;id<sizes.length;id++){const cells=[];for(let i=0;i<N;i++)if(owner[i]===id)cells.push(i);num[cells[Math.floor(rnd()*cells.length)]]=sizes[id]}
 return make(n,n,num,isl.map(x=>x?0:1))}
function enc(p){return p.num.map((v,i)=>v?String(v):p.sol[i]?'x':'.').join('')}
function dec(n,s){const num=[],sol=[];for(const ch of s){num.push(/[1-9]/.test(ch)?+ch:0);sol.push(ch==='x'?1:0)}return make(n,n,num,sol)}
function generate(n,level,seed,tries=200){const rnd=seeded(seed||1);let best=null,bd=9;
 for(let a=0;a<tries;a++){const p=randomAnswer(n,rnd,Math.min(9,2+Math.floor(n*0.8)));if(!p)continue;const r=rate(p);if(!r.solved)continue;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,findStep,rate,generate,enc,dec,seeded,randomAnswer,make,broken,islands,nb4};
})();
if(typeof module!=='undefined')module.exports=IS;
