/* Galaxies: divide the grid into regions, each with one dot, so that every region looks the same when turned
   half a turn around its dot (180° rotational symmetry). Dots sit at square centres, edge middles or corners.
   p.dots[k] = [X,Y] in half-square units (square (r,c) has centre X=2c+1, Y=2r+1). State: g[i] = galaxy number + 1, or 0. */
const GX=(()=>{
const RULES=[null,
 {id:'dot',name:'Dot and mirror',text:'The squares a dot touches belong to its galaxy. And whenever a square belongs to a galaxy, so does its mirror image: the square opposite it through the dot.'},
 {id:'edge',name:'Off the edge',text:'A square can only join a galaxy if its mirror image through that dot is also inside the grid. If only one dot passes that test, the square belongs to it.'},
 {id:'taken',name:'Mirror taken',text:'A square can\'t join a galaxy if its mirror image through that dot already belongs to another galaxy. If only one galaxy is left, the square belongs to it.'},
 {id:'reach',name:'Cut off',text:'Each galaxy is one joined-up piece. A square that a galaxy can\'t reach without crossing squares it can\'t have isn\'t part of it.'},
 {id:'whatif',name:'What if…',text:'Suppose a square belonged to a certain galaxy and follow the easier rules. If something breaks, it belongs elsewhere.'}
];
const plural=(k,a,b)=>k===1?a:b;
const cn=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
function mirror(p,i,k){const[X,Y]=p.dots[k],c=i%p.w,r=Math.floor(i/p.w),c2=X-c-1,r2=Y-r-1;return c2>=0&&c2<p.w&&r2>=0&&r2<p.h?r2*p.w+c2:-1}
function touching(p,k){const[X,Y]=p.dots[k],cs=X%2?[(X-1)/2]:[X/2-1,X/2],rs=Y%2?[(Y-1)/2]:[Y/2-1,Y/2],o=[];for(const r of rs)for(const c of cs)if(r>=0&&r<p.h&&c>=0&&c<p.w)o.push(r*p.w+c);return o}
function nb4(p,i){const w=p.w,h=p.h,r=Math.floor(i/w),c=i%w,o=[];if(r>0)o.push(i-w);if(r<h-1)o.push(i+w);if(c>0)o.push(i-1);if(c<w-1)o.push(i+1);return o}
let CUR=null;
// where a dot is, in words
function dname(k){const[X,Y]=CUR.dots[k];const r=Math.floor((Y-1)/2)+1,c=Math.floor((X-1)/2)+1;
 if(X%2&&Y%2)return`the dot in the square at row ${r}, column ${c}`;if(Y%2)return`the dot between columns ${X/2} and ${X/2+1} in row ${r}`;if(X%2)return`the dot between rows ${Y/2} and ${Y/2+1} in column ${c}`;return`the dot at the corner of rows ${Y/2}–${Y/2+1} and columns ${X/2}–${X/2+1}`}
// candidate galaxies for each square, at a given strength (2: in grid; 3: + mirror not taken; 4: + reachable)
function cands(p,g,lvl){const N=p.w*p.h,K=p.dots.length,C=Array.from({length:N},()=>new Set());
 for(let i=0;i<N;i++){if(g[i]){C[i].add(g[i]-1);continue}for(let k=0;k<K;k++){const m=mirror(p,i,k);if(m<0)continue;if(lvl>=3&&g[m]&&g[m]!==k+1)continue;C[i].add(k)}}
 if(lvl>=4)for(let k=0;k<K;k++){const seen=new Set(touching(p,k)),q=[...seen];while(q.length){const x=q.pop();for(const j of nb4(p,x))if(!seen.has(j)&&C[j].has(k)){const m=mirror(p,j,k);if(m>=0&&C[m].has(k)){seen.add(j);q.push(j)}}}
  for(let i=0;i<N;i++)if(C[i].has(k)&&!seen.has(i)&&!g[i])C[i].delete(k)}
 return C}
function R1(p,g){for(let k=0;k<p.dots.length;k++){const t=touching(p,k).filter(i=>!g[i]);if(t.length)return{cells:t.map(i=>[i,k+1]),dot:k,text:`${plural(t.length,'This square touches','These squares touch')} ${dname(k)}, so ${plural(t.length,'it belongs','they belong')} to that dot's galaxy.`}}
 for(let i=0;i<g.length;i++){if(!g[i])continue;const k=g[i]-1,m=mirror(p,i,k);if(m>=0&&!g[m])return{cells:[[m,k+1]],hl:[i],dot:k,text:`The square at ${cn(p.w,i)} belongs to the galaxy of ${dname(k)}, so its mirror image through that dot, at ${cn(p.w,m)}, does too.`}}
 return null}
function single(p,g,lvl){const C=cands(p,g,lvl),prev=lvl>2?cands(p,g,lvl-1):null;
 for(let i=0;i<g.length;i++){if(g[i]||C[i].size!==1)continue;if(prev&&prev[i].size===1)continue;const k=[...C[i]][0],m=mirror(p,i,k);const add=[[i,k+1]];if(m>=0&&!g[m]&&m!==i)add.push([m,k+1]);
  const why=lvl===2?'every other dot would mirror it off the edge of the grid':lvl===3?`for every other dot, its mirror image is off the grid or already belongs to another galaxy`:`no other galaxy can reach it without passing through squares it can't have`;
  return{cells:add,hl:[i],dot:k,text:`The square at ${cn(p.w,i)} can only belong to the galaxy of ${dname(k)}: ${why}. Its mirror image goes with it.`}}
 return null}
const R2=(p,g)=>single(p,g,2),R3=(p,g)=>single(p,g,3),R4=(p,g)=>single(p,g,4);
const EASY=[null,R1,R2,R3,R4];
function broken(p,g){const C=cands(p,g,4);for(let i=0;i<g.length;i++)if(!C[i].size)return`the square at ${cn(p.w,i)} couldn't belong to any galaxy`;
 for(let i=0;i<g.length;i++){if(!g[i])continue;const k=g[i]-1,m=mirror(p,i,k);if(m<0)return`the galaxy of ${dname(k)} would go off the edge`;if(g[m]&&g[m]!==g[i])return`the galaxy of ${dname(k)} would lose its symmetry`}
 return null}
function propagate(p,g){CUR=p;const steps=[];for(let guard=0;guard<500;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
 for(let lv=1;lv<=4&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
function R5(p,g){const C=cands(p,g,4);let best=null;
 for(let i=0;i<g.length;i++){if(g[i]||C[i].size<2)continue;for(const k of C[i]){const t=g.slice();t[i]=k+1;const m=mirror(p,i,k);if(m>=0)t[m]=k+1;const r=propagate(p,t);if(!r.broken)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
  best={len,elim:[i,k],hl:[i],dot:k,text:`Suppose the square at ${cn(p.w,i)} belonged to the galaxy of ${dname(k)}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}.`};if(!len)break}if(best&&!best.len)break}
 if(!best)return null;
 // turn "not k" into a placement when only one galaxy is left for the square
 const[i,k]=best.elim,left=[...C[i]].filter(x=>x!==k);if(left.length===1){const j=left[0],m=mirror(p,i,j),cells=[[i,j+1]];if(m>=0&&!g[m]&&m!==i)cells.push([m,j+1]);best.cells=cells;best.dot=j;best.text+=` So it belongs to the galaxy of ${dname(j)} instead.`;delete best.len;delete best.elim;return best}
 return null}
function findStep(p,g,maxLv=5){CUR=p;for(let lv=1;lv<=maxLv;lv++){const s=lv<5?EASY[lv](p,g):R5(p,g);if(s&&s.cells&&s.cells.length){s.lv=lv;return s}}return null}
function solve(p,maxLv=5){const g=new Array(p.w*p.h).fill(0),cnt=[0,0,0,0,0,0];let steps=0;
 for(;;){if(!g.includes(0))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt,steps,g};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 if(broken(p,g))return{solved:false,cnt,steps,g};return{solved:true,cnt,steps,g}}
function rate(p,maxLv=5){const r=solve(p,maxLv);if(!r.solved)return r;const c=r.cnt;
 const score=(c[3]*0.5+c[4]*1.2+c[5]*3)/((p.w+p.h)/2),stars=score<0.45?1:score<0.9?2:score<1.4?3:score<2.1?4:5;return{...r,stars,score,sol:r.g}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
/* a random answer: carve symmetric galaxies one at a time until the grid is full */
function randomAnswer(w,h,rnd,maxSize){const N=w*h,g=new Array(N).fill(0),dots=[],p={w,h,dots};
 for(let guard=0;guard<N*4;guard++){const free=[];for(let i=0;i<N;i++)if(!g[i])free.push(i);if(!free.length)break;const i=free[Math.floor(rnd()*free.length)],r=Math.floor(i/w),c=i%w;
  // choose a dot: square centre, or the edge/corner shared with free neighbours
  const opts=[[2*c+1,2*r+1]];if(c+1<w&&!g[i+1])opts.push([2*c+2,2*r+1]);if(r+1<h&&!g[i+w])opts.push([2*c+1,2*r+2]);if(c+1<w&&r+1<h&&!g[i+1]&&!g[i+w]&&!g[i+w+1])opts.push([2*c+2,2*r+2]);
  const d=opts[Math.floor(rnd()*opts.length)],k=dots.length;dots.push(d);const mine=touching(p,k);mine.forEach(x=>g[x]=k+1);
  const target=1+Math.floor(rnd()*maxSize);let size=mine.length;
  for(let t=0;t<60&&size<target;t++){const edge=[];for(let x=0;x<N;x++)if(g[x]===k+1)for(const j of nb4(p,x))if(!g[j])edge.push(j);if(!edge.length)break;
   const j=edge[Math.floor(rnd()*edge.length)],m=mirror(p,j,k);if(m<0||g[m]||m===j&&false)continue;g[j]=k+1;g[m]=k+1;size+=j===m?1:2}}
 if(g.includes(0))return null;p.sol=g;return p}
const B36='0123456789abcdefghijklmnopqrstuvwxyz';
function enc(p){return p.dots.map(([X,Y])=>B36[X]+B36[Y]).join('')}
function dec(w,h,s){const dots=[];for(let k=0;k+1<s.length;k+=2)dots.push([B36.indexOf(s[k]),B36.indexOf(s[k+1])]);return{w,h,dots}}
function generate(n,level,seed,tries=200){const rnd=seeded(seed||1);let best=null,bd=9;
 for(let a=0;a<tries;a++){const p=randomAnswer(n,n,rnd,Math.max(4,Math.floor(n*1.6)));if(!p)continue;const r=rate(p);if(!r.solved||r.sol.some((v,i)=>v!==p.sol[i]))continue;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,dname:(p,k)=>{CUR=p;return dname(k)},findStep,rate,solve,generate,enc,dec,seeded,randomAnswer,mirror,touching,broken};
})();
if(typeof module!=='undefined')module.exports=GX;
