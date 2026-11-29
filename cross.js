/* Cross sums: write 1-9 in the white squares. Each run of white squares across or down adds up to the total in the
   black square before it, with no number used twice in a run.
   p.blk[i] = 1 for a black square; p.ac[i] / p.dn[i] = across / down total shown in it (0 = none).
   Cell codes as in the other number grids: 1..9 placed, 0 empty, negative = empty with numbers ruled out (-(bitmask)). */
const XS=(()=>{
const RULES=[null,
 {id:'last',name:'Last square',text:'When every square of a run but one is filled, the last one is the total minus the numbers already there.'},
 {id:'single',name:'Singles',text:'A number can\'t be used twice in a run. A square with only one number left gets it.'},
 {id:'sums',name:'Sum options',text:'List the sets of different numbers that make a run\'s total with the right count of squares (a run of 2 making 3 can only be 1 and 2). A number in none of those sets can\'t go anywhere in that run.'},
 {id:'fit',name:'Fit the run',text:'Try every way to fill a run with the numbers its squares can still take. A number that never ends up in a square is ruled out there. This is where crossing runs help each other.'},
 {id:'whatif',name:'What if…',text:'Suppose a square had a certain number and follow the easier rules. If something breaks, rule that number out.'}
];
const plural=(k,a,b)=>k===1?a:b;
const cn=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
const bits=m=>{const o=[];for(let d=1;d<=9;d++)if(m&(1<<d))o.push(d);return o};
const orList=a=>a.length===1?''+a[0]:a.slice(0,-1).join(', ')+' or '+a[a.length-1];
const andList=a=>a.length===1?''+a[0]:a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const cap=s=>s[0].toUpperCase()+s.slice(1);
const FULL=0b1111111110;
const ruleOut=(g,i,mask)=>-(((g[i]<0?-g[i]:0))|mask);
function runs(p){if(p._runs)return p._runs;const w=p.w,h=p.h,R=[],of=Array.from({length:w*h},()=>[]);
 for(let i=0;i<w*h;i++){if(!p.blk[i])continue;const r=Math.floor(i/w),c=i%w;
  if(p.ac[i]){const cells=[];for(let k=c+1;k<w&&!p.blk[r*w+k];k++)cells.push(r*w+k);R.push({dir:'a',sum:p.ac[i],cells,clue:i,name:`the across run in row ${r+1}, columns ${c+2}–${c+1+cells.length} (total ${p.ac[i]})`})}
  if(p.dn[i]){const cells=[];for(let k=r+1;k<h&&!p.blk[k*w+c];k++)cells.push(k*w+c);R.push({dir:'d',sum:p.dn[i],cells,clue:i,name:`the down run in column ${c+1}, rows ${r+2}–${r+1+cells.length} (total ${p.dn[i]})`})}}
 R.forEach((x,k)=>x.cells.forEach(i=>of[i].push(k)));p._of=of;return p._runs=R}
function cands(p,g){const R=runs(p),C=new Array(g.length).fill(0);
 for(let i=0;i<g.length;i++){if(p.blk[i])continue;C[i]=g[i]>0?1<<g[i]:FULL&~(g[i]<0?-g[i]:0)}
 for(const r of R)for(const i of r.cells)if(g[i]>0)for(const j of r.cells)if(j!==i&&g[j]<=0)C[j]&=~(1<<g[i]);
 return C}
// all sets (as bitmasks) of k different digits 1-9 adding to s
const COMBO={};function combos(k,s){const key=k+'_'+s;if(COMBO[key])return COMBO[key];const o=[];
 (function go(d,left,sum,m){if(!left){if(sum===s)o.push(m);return}for(let x=d;x<=9;x++){if(sum+x>s)break;go(x+1,left-1,sum+x,m|1<<x)}})(1,k,0,0);return COMBO[key]=o}
// fillings of a run from its candidates: returns {count, seen[] per position} (count capped)
function fillings(r,C,cap=50000){const n=r.cells.length,cs=r.cells.map(i=>C[i]),seen=new Array(n).fill(0),cur=[];let count=0;
 (function go(d,used,sum){if(count>cap)return;if(d===n){if(sum===r.sum){count++;for(let k=0;k<n;k++)seen[k]|=1<<cur[k]}return}
  const rest=n-d-1;for(const v of bits(cs[d]&~used)){const s2=sum+v;if(s2>r.sum)break;
   // quick bound: the smallest and biggest the rest could add up to
   let lo=0,hi=0,m=0;for(let x=1,c=0;x<=9&&c<rest;x++)if(!((used|1<<v)&1<<x)){lo+=x;c++}for(let x=9,c=0;x>=1&&c<rest;x--)if(!((used|1<<v)&1<<x)){hi+=x;c++}
   if(s2+lo>r.sum||s2+hi<r.sum)continue;cur[d]=v;go(d+1,used|1<<v,s2)}})(0,0,0);
 return{count,seen}}
function last(p,g){for(const r of runs(p)){const open=r.cells.filter(i=>g[i]<=0);if(open.length!==1)continue;const placed=r.cells.filter(i=>g[i]>0).map(i=>g[i]),v=r.sum-placed.reduce((a,b)=>a+b,0);
  if(v<1||v>9||placed.includes(v))continue;return{cells:[[open[0],v]],hl:r.cells,text:`${cap(r.name)} already has ${andList(placed)}${placed.length>1?`, which add up to ${r.sum-v}`:''}. The last square needs the other ${v}.`}}return null}
function single(p,g){const C=cands(p,g);for(let i=0;i<g.length;i++){if(p.blk[i]||g[i]>0)continue;const b=bits(C[i]);if(b.length===1)return{cells:[[i,b[0]]],hl:[i],text:`The square at ${cn(p.w,i)} can only be ${b[0]}: every other number is already in one of its runs, or has been ruled out.`}}return null}
function sums(p,g){const C=cands(p,g);let best=null;
 for(const r of runs(p)){const placed=r.cells.filter(i=>g[i]>0).reduce((m,i)=>m|1<<g[i],0),sets=combos(r.cells.length,r.sum).filter(m=>(m&placed)===placed);if(!sets.length)continue;
  const any=sets.reduce((a,m)=>a|m,0),ch=[];for(const i of r.cells){if(g[i]>0)continue;const out=C[i]&~any;if(out)ch.push([i,ruleOut(g,i,out)])}if(!ch.length)continue;
  const list=sets.slice(0,4).map(m=>bits(m).join('+')).join(', '),gone=bits(FULL&~any);
  const t={cells:ch,hl:r.cells,text:`${cap(r.name)} needs ${r.cells.length} different numbers adding to ${r.sum}${placed?`, including the ${andList(bits(placed))} already there`:''}. ${sets.length===1?`The only way is ${list}`:`The ways are ${list}${sets.length>4?` and ${sets.length-4} more`:''}`}, so ${orList(gone)} can't go in this run.`};
  if(!best||ch.length>best.cells.length)best=t}
 return best}
function fit(p,g){const C=cands(p,g);let best=null;
 for(const r of runs(p)){if(r.cells.every(i=>g[i]>0))continue;const{count,seen}=fillings(r,C);if(!count||count>50000)continue;const ch=[],gone=[];
  r.cells.forEach((i,k)=>{if(g[i]>0)return;const m=C[i]&~seen[k];if(m){ch.push([i,ruleOut(g,i,m)]);gone.push([i,bits(m)])}});if(!ch.length)continue;
  const det=gone.slice(0,3).map(([i,ds])=>`${orList(ds)} at ${cn(p.w,i)}`).join('; ');
  const t={cells:ch,hl:r.cells,text:`Using the numbers each square can still take, ${r.name} can be filled in ${count===1?'only one way':count+' ways'}, and none of them ${count===1?'has':'have'} ${det}${gone.length>3?' (and more, marked)':''}. So ${plural(gone.length,'that is','those are')} ruled out.`};
  if(!best||ch.length>best.cells.length)best=t}
 return best}
function broken(p,g){const C=cands(p,g);for(let i=0;i<g.length;i++)if(!p.blk[i]&&!C[i])return`the square at ${cn(p.w,i)} would have no number left`;
 for(const r of runs(p)){const v=r.cells.filter(i=>g[i]>0).map(i=>g[i]);if(new Set(v).size!==v.length)return`${r.name} would have the same number twice`;
  if(!fillings(r,C,1).count)return`${r.name} couldn't make its total`}return null}
const EASY=[null,last,single,sums,fit];
function propagate(p,g){const steps=[];for(let guard=0;guard<500;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
 for(let lv=1;lv<=4&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
let WLIMIT=1e9;
function whatif(p,g){const C=cands(p,g);let best=null,tried=0;const order=[];for(let i=0;i<g.length;i++)if(!p.blk[i]&&g[i]<=0)order.push(i);order.sort((a,b)=>bits(C[a]).length-bits(C[b]).length);
 for(const i of order){for(const d of bits(C[i])){if(++tried>WLIMIT)break;const t=g.slice();t[i]=d;const r=propagate(p,t);if(!r.broken)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
  best={len,cells:[[i,ruleOut(g,i,1<<d)]],hl:[i],text:`Suppose the square at ${cn(p.w,i)} were ${d}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So it can't be ${d}.`};if(len<3)break}if(best&&best.len<3)break}
 if(best)delete best.len;return best}
function findStep(p,g,maxLv=5){for(let lv=1;lv<=maxLv;lv++){const s=lv<5?EASY[lv](p,g):whatif(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
function solve(p,maxLv=5){const g=p.init?p.init.slice():new Array(p.w*p.h).fill(0),cnt=[0,0,0,0,0,0];let steps=0;
 for(;;){if(g.every((v,i)=>p.blk[i]||v>0))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt,steps,g};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 if(broken(p,g))return{solved:false,cnt,steps,g};return{solved:true,cnt,steps,g}}
function rate(p,maxLv=5){const r=solve(p,maxLv);if(!r.solved)return r;const c=r.cnt,n=p.blk.filter(b=>!b).length;
 const score=(c[3]*0.3+c[4]*1+c[5]*3)/Math.sqrt(n),stars=score<0.6?1:score<1.3?2:score<2.2?3:score<3.4?4:5;return{...r,stars,score,sol:r.g}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
const shuffle=(a,rnd)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* fix a layout: no white run shorter than 2 or longer than maxRun, and only the biggest joined-up patch of white kept */
function fixRuns(n,blk,rnd,maxRun){const N=n*n;
 for(let pass=0;pass<60;pass++){let changed=false;
  for(let i=0;i<N;i++){if(blk[i])continue;const r=Math.floor(i/n),c=i%n;let a=c,b=c;while(a-1>=0&&!blk[r*n+a-1])a--;while(b+1<n&&!blk[r*n+b+1])b++;let u=r,d=r;while(u-1>=0&&!blk[(u-1)*n+c])u--;while(d+1<n&&!blk[(d+1)*n+c])d++;
   if(b-a+1<2||d-u+1<2){blk[i]=1;changed=true;continue}
   if(b-a+1>maxRun){const k=a+1+Math.floor(rnd()*(b-a-1));blk[r*n+k]=1;changed=true}else if(d-u+1>maxRun){const k=u+1+Math.floor(rnd()*(d-u-1));blk[k*n+c]=1;changed=true}}
  if(!changed)break}
 const seen=new Array(N).fill(-1);let best=-1,bs=0,id=0;
 for(let s=0;s<N;s++){if(blk[s]||seen[s]>=0)continue;let size=0;const q=[s];seen[s]=id;while(q.length){const x=q.pop();size++;const c=x%n;for(const j of[c>0?x-1:-1,c<n-1?x+1:-1,x-n,x+n])if(j>=0&&j<N&&!blk[j]&&seen[j]<0){seen[j]=id;q.push(j)}}if(size>bs){bs=size;best=id}id++}
 for(let i=0;i<N;i++)if(!blk[i]&&seen[i]!==best)blk[i]=1;return bs}
function runLen(n,blk,i,d){const r=Math.floor(i/n),c=i%n;let k=1;if(d==='a'){for(let x=c-1;x>=0&&!blk[r*n+x];x--)k++;for(let x=c+1;x<n&&!blk[r*n+x];x++)k++}else{for(let x=r-1;x>=0&&!blk[x*n+c];x--)k++;for(let x=r+1;x<n&&!blk[x*n+c];x++)k++}return k}
// can square i (and its mirror) go dark without leaving a white run of 1?
function canBlack(n,blk,i){const r=Math.floor(i/n),c=i%n,j=(n-c)*n+(n-r),t=blk.slice();t[i]=1;t[j]=1;
 for(const x of[i,j]){const xr=Math.floor(x/n),xc=x%n;for(const[y,d]of[[xc>0?x-1:-1,'a'],[xc<n-1?x+1:-1,'a'],[x-n,'d'],[x+n,'d']]){if(y<0||y>=n*n||t[y])continue;if(runLen(n,t,y,d)<2)return null}}return t}
function layout(n,rnd,dens,maxRun){const N=n*n;let blk=new Array(N).fill(0);for(let k=0;k<n;k++){blk[k]=1;blk[k*n]=1}
 const inner=[];for(let r=1;r<n;r++)for(let c=1;c<n;c++)inner.push(r*n+c);
 // random dark squares
 for(let t=0;t<inner.length*dens*1.5;t++){const i=inner[Math.floor(rnd()*inner.length)];if(blk[i])continue;const b=canBlack(n,blk,i);if(b)blk=b}
 // break runs that are too long
 for(let guard=0;guard<200;guard++){let fix=-1,d='a';for(const i of inner){if(blk[i])continue;if(runLen(n,blk,i,'a')>maxRun){fix=i;d='a';break}if(runLen(n,blk,i,'d')>maxRun){fix=i;d='d';break}}if(fix<0)break;
  const r=Math.floor(fix/n),c=fix%n,line=[];if(d==='a'){let x=c;while(x>0&&!blk[r*n+x-1])x--;while(x<n&&!blk[r*n+x]){line.push(r*n+x);x++}}else{let x=r;while(x>0&&!blk[(x-1)*n+c])x--;while(x<n&&!blk[x*n+c]){line.push(x*n+c);x++}}
  let done=false;for(const k of shuffleIdx(line.length,rnd)){const b=canBlack(n,blk,line[k]);if(b){blk=b;done=true;break}}if(!done)return null}
 // all white runs at least 2 long (the first row and column can leave single squares)
 for(let i=0;i<N;i++)if(!blk[i]&&(runLen(n,blk,i,'a')<2||runLen(n,blk,i,'d')<2))return null;
 // keep the biggest joined-up patch of white
 const comp=new Array(N).fill(-1);let best=-1,bs=0;
 for(let s0=0,id=0;s0<N;s0++){if(blk[s0]||comp[s0]>=0)continue;let size=0;const q=[s0];comp[s0]=id;while(q.length){const x=q.pop();size++;const c=x%n;for(const j of[c>0?x-1:-1,c<n-1?x+1:-1,x-n,x+n])if(j>=0&&j<N&&!blk[j]&&comp[j]<0){comp[j]=id;q.push(j)}}if(size>bs){bs=size;best=id}id++}
 for(let i=0;i<N;i++)if(!blk[i]&&comp[i]!==best)blk[i]=1;return bs>=N*0.33?blk:null}
function shuffleIdx(k,rnd){return shuffle([...Array(k).keys()],rnd)}
function fillDigits(n,blk,rnd,bias){const N=n*n,g=new Array(N).fill(0),p={w:n,h:n,blk,ac:new Array(N).fill(0),dn:new Array(N).fill(0)};
 for(let i=0;i<N;i++){if(!blk[i])continue;if(i%n<n-1&&!blk[i+1])p.ac[i]=1;if(i+n<N&&!blk[i+n])p.dn[i]=1}const R=runs(p),of=p._of,order=[];for(let i=0;i<N;i++)if(!blk[i])order.push(i);
 let nodes=0;const ok=(function go(k){if(k===order.length)return true;if(++nodes>20000)return false;const i=order[k];let used=0;for(const ri of of[i])for(const j of R[ri].cells)if(g[j])used|=1<<g[j];
  // bias toward low or high digits makes totals with fewer ways to make them
  const ds=shuffle([1,2,3,4,5,6,7,8,9].filter(d=>!(used&1<<d)),rnd);if(bias&&rnd()<bias)ds.sort((a,b)=>Math.min(a,10-a)-Math.min(b,10-b));
  for(const d of ds){g[i]=d;if(go(k+1))return true}g[i]=0;return false})(0);
 if(!ok)return null;delete p._runs;delete p._of;for(const r of R){const s=r.cells.reduce((a,i)=>a+g[i],0);if(r.dir==='a')p.ac[r.clue]=s;else p.dn[r.clue]=s}p.sol=g;return p}
const B62='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
function enc(p){let a='',b='';for(let i=0;i<p.blk.length;i++){if(p.blk[i]){a+='x';b+=B62[p.ac[i]]+B62[p.dn[i]]}else a+=p.init&&p.init[i]?p.init[i]:'.'}return a+'_'+b}
function dec(w,h,s){const[a,b]=s.split('_'),N=w*h,blk=new Array(N).fill(0),ac=new Array(N).fill(0),dn=new Array(N).fill(0);let k=0;
 const init=new Array(N).fill(0);for(let i=0;i<N;i++)if(a[i]==='x'){blk[i]=1;ac[i]=B62.indexOf(b[k++]);dn[i]=B62.indexOf(b[k++])}else if(a[i]!=='.')init[i]=+a[i];return{w,h,blk,ac,dn,init}}
const SET={1:{dens:.3,maxRun:4,bias:.7,lv:3},2:{dens:.28,maxRun:4,bias:.5,lv:3},3:{dens:.26,maxRun:5,bias:.4,lv:4},4:{dens:.24,maxRun:5,bias:.3,lv:4},5:{dens:.22,maxRun:6,bias:.3,lv:5}};
/* solve with the rules; where they get stuck, give away one square's number. Then take back every given the rules can do without. */
function settle(p,rnd,maxLv){const N=p.w*p.h,init=new Array(N).fill(0),g=init.slice();
 for(let guard=0;guard<N*3;guard++){if(g.every((v,i)=>p.blk[i]||v>0))break;const s=findStep(p,g,maxLv);if(s){for(const[i,v]of s.cells)g[i]=v;continue}
  const open=[];for(let i=0;i<N;i++)if(!p.blk[i]&&g[i]<=0)open.push(i);const i=open[Math.floor(rnd()*open.length)];init[i]=g[i]=p.sol[i]}
 const giv=[];init.forEach((v,i)=>{if(v)giv.push(i)});shuffle(giv,rnd);
 for(const i of giv){const v=init[i];init[i]=0;p.init=init;if(!solve(p,maxLv).solved)init[i]=v}p.init=init;return p}
function attempt(n,level,rnd){const S=SET[level];const blk=layout(n,rnd,S.dens,S.maxRun);if(!blk)return null;const f=fillDigits(n,blk,rnd,S.bias);if(!f)return null;
 const q=dec(n,n,enc(f));q.sol=f.sol;settle(q,rnd,S.lv);const p=dec(n,n,enc(q)),r=rate(p);if(!r.solved)return null;return{p,r}}
function generate(n,level,seed,tries=80){const rnd=seeded(seed||1);let best=null,bd=9;WLIMIT=60;
 try{for(let a=0;a<tries;a++){const x=attempt(n,level,rnd);if(!x)continue;const{p,r}=x,out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}}finally{WLIMIT=1e9}
 return best}
return{RULES,findStep,rate,solve,generate,enc,dec,seeded,cands,runs,broken,attempt,setLimit:x=>{WLIMIT=x}};
})();
if(typeof module!=='undefined')module.exports=XS;
