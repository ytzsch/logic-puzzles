/* Rectangles: split the grid into rectangles. Each rectangle holds exactly one number, and the number is its area.
   p.num[i] = the number in square i, or 0. p.nums = [{i,n}] in reading order. State: g[i] = rectangle (number index) + 1, or 0. */
const RC=(()=>{
const RULES=[null,
 {id:'one',name:'Only one shape',text:'List every rectangle a number could make: the right area, inside the grid, with no other number in it and no square that belongs to another rectangle. If there is only one, draw it.'},
 {id:'common',name:'In every shape',text:'If a square is part of every rectangle a number could still make, it belongs to that number, even before you know the exact shape.'},
 {id:'reach',name:'Only one number reaches',text:'Every square belongs to some rectangle. If only one number has a possible rectangle that covers a square, that square is that number\'s.'},
 {id:'block',name:'Leaves no room',text:'A shape is impossible if drawing it would leave another number with no rectangle at all, or leave a square that no number could cover.'},
 {id:'whatif',name:'What if…',text:'Suppose a number had a certain shape and follow the easier rules. If something breaks, that shape is wrong.'}
];
const plural=(k,a,b)=>k===1?a:b;
const cn=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
const nn=(p,k)=>`the ${p.nums[k].n} at ${cn(p.w,p.nums[k].i)}`;
// every rectangle number k could still make: list of cell arrays
function shapes(p,g,k){const{i,n}=p.nums[k],w=p.w,h=p.h,r0=Math.floor(i/w),c0=i%w,out=[],mine=[];for(let x=0;x<g.length;x++)if(g[x]===k+1)mine.push(x);
 for(let hh=1;hh<=n;hh++){if(n%hh)continue;const ww=n/hh;if(hh>h||ww>w)continue;
  for(let top=Math.max(0,r0-hh+1);top<=Math.min(r0,h-hh);top++)for(let left=Math.max(0,c0-ww+1);left<=Math.min(c0,w-ww);left++){
   let ok=true;const cells=[];for(let r=top;r<top+hh&&ok;r++)for(let c=left;c<left+ww;c++){const x=r*w+c;if((p.num[x]&&x!==i)||(g[x]&&g[x]!==k+1)){ok=false;break}cells.push(x)}
   if(!ok)continue;if(mine.some(x=>{const r=Math.floor(x/w),c=x%w;return r<top||r>=top+hh||c<left||c>=left+ww}))continue;out.push(cells)}}
 return out}
function allShapes(p,g,keep){return p.nums.map((_,k)=>keep&&keep.has(k)?keep.get(k):shapes(p,g,k))}
function cover(p,S){const C=Array.from({length:p.w*p.h},()=>new Set());S.forEach((L,k)=>{for(const cells of L)for(const x of cells)C[x].add(k)});return C}
function R1(p,g,S){for(let k=0;k<S.length;k++){if(S[k].length!==1)continue;const add=S[k][0].filter(x=>g[x]!==k+1);if(add.length)return{k,cells:add.map(x=>[x,k+1]),hl:[p.nums[k].i],text:`${nn(p,k)[0].toUpperCase()+nn(p,k).slice(1)} can only make one rectangle here, so draw it.`}}return null}
function R2(p,g,S){for(let k=0;k<S.length;k++){if(S[k].length<2)continue;let com=new Set(S[k][0]);for(const c of S[k].slice(1)){const s=new Set(c);com=new Set([...com].filter(x=>s.has(x)))}
  const add=[...com].filter(x=>g[x]!==k+1);if(add.length)return{k,cells:add.map(x=>[x,k+1]),hl:[p.nums[k].i],text:`${nn(p,k)[0].toUpperCase()+nn(p,k).slice(1)} has ${S[k].length} possible rectangles, and ${plural(add.length,'this square is','these squares are')} in all of them, so ${plural(add.length,'it belongs','they belong')} to the ${p.nums[k].n}.`}}return null}
function R3(p,g,S){const C=cover(p,S);for(let x=0;x<g.length;x++){if(g[x]||C[x].size!==1)continue;const k=[...C[x]][0];
  return{k,cells:[[x,k+1]],hl:[x,p.nums[k].i],text:`The only number with a possible rectangle covering the square at ${cn(p.w,x)} is ${nn(p,k)}, so that square is part of its rectangle.`}}return null}
const EASY=[null,R1,R2,R3];
function brokenS(p,g,S){for(let k=0;k<S.length;k++)if(!S[k].length)return`${nn(p,k)} would have no rectangle left`;
 const C=cover(p,S);for(let x=0;x<g.length;x++)if(!g[x]&&!C[x].size)return`the square at ${cn(p.w,x)} couldn't be covered by any rectangle`;return null}
const broken=(p,g)=>brokenS(p,g,allShapes(p,g));
function fill(g,cells,k){const t=g.slice();for(const x of cells)t[x]=k+1;return t}
function propagate(p,g,max){const steps=[];for(let guard=0;guard<300;guard++){const S=allShapes(p,g),b=brokenS(p,g,S);if(b)return{broken:b,steps};let s=null;
 for(let lv=1;lv<=max&&!s;lv++){s=EASY[lv](p,g,S);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
const desc=(p,cells)=>{const w=p.w,rs=cells.map(x=>Math.floor(x/w)),cs=cells.map(x=>x%w),r0=Math.min(...rs),r1=Math.max(...rs),c0=Math.min(...cs),c1=Math.max(...cs);
 return`${r1-r0+1} tall and ${c1-c0+1} wide, from ${cn(w,r0*w+c0)} to ${cn(w,r1*w+c1)}`};
// rules 4 and 5: rule shapes out, then let rules 1-3 use what's left
function elim(p,g,deep){const S=allShapes(p,g);let best=null;
 for(let k=0;k<S.length;k++){if(S[k].length<2)continue;const bad=[],why=[];
  for(const cells of S[k]){const t=fill(g,cells,k);let b,len=0,used=[];if(!deep)b=broken(p,t);else{const r=propagate(p,t,3);b=r.broken;len=r.steps.length;used=r.steps}
   if(b&&(!deep||len>0||true)){bad.push(cells);why.push({cells,b,len,used})}}
  if(!bad.length||bad.length===S[k].length)continue;
  const keep=new Map([[k,S[k].filter(c=>!bad.includes(c))]]),S2=allShapes(p,g,keep);let s=null;for(let lv=1;lv<=3&&!s;lv++)s=EASY[lv](p,g,S2);if(!s)continue;
  const score=why.reduce((a,x)=>a+x.len,0);if(best&&score>=best.score)continue;
  const W=why.slice(0,2).map(x=>deep?`if it were ${desc(p,x.cells)}, then following on with ${[...new Set(x.used)].sort().map(l=>RULES[l].name).join(', ')||'the easier rules'}, ${x.b}`:`if it were ${desc(p,x.cells)}, ${x.b}`);
  const more=why.length>2?` (and the same goes for ${why.length-2} more)`:'';
  best={score,cells:s.cells,hl:[p.nums[k].i,...(s.hl||[])],text:`Look at the shapes ${nn(p,k)} could make. ${W.join('; ')}${more}. ${plural(why.length,'That shape is','Those shapes are')} out. ${s.text}`};if(!deep)break}
 return best}
const R4=(p,g)=>elim(p,g,false),R5=(p,g)=>elim(p,g,true);
let LIMIT=5;
function findStep(p,g,maxLv=LIMIT){const S=allShapes(p,g);for(let lv=1;lv<=maxLv;lv++){const s=lv<=3?EASY[lv](p,g,S):lv===4?R4(p,g):R5(p,g);if(s&&s.cells&&s.cells.length){s.lv=lv;return s}}return null}
function solve(p,maxLv=5){const g=new Array(p.w*p.h).fill(0),cnt=[0,0,0,0,0,0];let steps=0;
 for(;;){if(!g.includes(0))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt,steps,g};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 if(broken(p,g))return{solved:false,cnt,steps,g};return{solved:true,cnt,steps,g}}
function rate(p,maxLv=5){const r=solve(p,maxLv);if(!r.solved)return r;const c=r.cnt,n=p.nums.length;
 const score=(c[2]*0.15+c[3]*0.5+c[4]*1.6+c[5]*3.5)/Math.sqrt(n),stars=score<0.5?1:score<1.1?2:score<1.9?3:score<3?4:5;return{...r,stars,score,sol:r.g}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
/* a random answer: rectangles laid from the first empty square, then one number placed somewhere in each */
function randomAnswer(w,h,rnd,maxA){const N=w*h,g=new Array(N).fill(0),rects=[];
 for(let x=0;x<N;x++){if(g[x])continue;const r0=Math.floor(x/w),c0=x%w;let maxW=0;while(c0+maxW<w&&!g[r0*w+c0+maxW])maxW++;
  const opts=[];for(let ww=1;ww<=maxW;ww++)for(let hh=1;r0+hh<=h;hh++){const a=ww*hh;if(a>maxA)break;let ok=true;for(let c=c0;c<c0+ww;c++)if(g[(r0+hh-1)*w+c]){ok=false;break}if(!ok)break;if(a>=2||rnd()<0.08)opts.push([ww,hh])}
  if(!opts.length)opts.push([1,1]);const[ww,hh]=opts[Math.floor(rnd()*opts.length)],k=rects.length,cells=[];
  for(let r=r0;r<r0+hh;r++)for(let c=c0;c<c0+ww;c++){g[r*w+c]=k+1;cells.push(r*w+c)}rects.push(cells)}
 const num=new Array(N).fill(0);for(const cells of rects){const at=cells[Math.floor(rnd()*cells.length)];num[at]=cells.length}
 const p=mk(w,h,num);p.rects=rects;return p}
/* move numbers around inside their rectangles, keeping the puzzle solvable, while it gets harder (up to the level asked for) */
function harden(p,rnd,level,iters){let r=rate(p);if(!r.solved)return null;let cur=p;
 for(let t=0;t<iters&&r.stars<level;t++){const R=cur.rects,k=Math.floor(rnd()*R.length),cells=R[k];if(cells.length<2)continue;const num=cur.num.slice(),from=cells.find(x=>num[x]);const to=cells[Math.floor(rnd()*cells.length)];if(to===from)continue;
  num[from]=0;num[to]=cells.length;const q=mk(cur.w,cur.h,num);q.rects=R;const r2=rate(q);if(!r2.solved||r2.stars>level)continue;if(r2.score>=r.score){cur=q;r=r2}}
 return{p:cur,r}}
function mk(w,h,num){const nums=[];num.forEach((n,i)=>{if(n)nums.push({i,n})});return{w,h,num,nums}}
const B36='0123456789abcdefghijklmnopqrstuvwxyz';
function enc(p){return p.num.map(n=>n?B36[n]:'.').join('')}
function dec(w,h,s){return mk(w,h,s.split('').map(ch=>ch==='.'?0:B36.indexOf(ch)))}
function generate(n,level,seed,tries=60){const rnd=seeded(seed||1);let best=null,bd=9;const maxA=Math.max(4,Math.min(14,Math.round(n*1.1+(level-1)*1.5)));
 for(let a=0;a<tries;a++){const h=harden(randomAnswer(n,n,rnd,maxA),rnd,level,level*40);if(!h)continue;const{p,r}=h;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,findStep,rate,solve,generate,enc,dec,seeded,randomAnswer,harden,broken,shapes};
})();
if(typeof module!=='undefined')module.exports=RC;
