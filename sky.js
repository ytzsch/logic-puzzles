/* Skyscrapers: fill an n x n grid with building heights 1..n, each height once in every row and column.
   A clue at the edge says how many buildings you can see from there (taller ones hide shorter ones behind them).
   Cell codes: 1..n = height placed; 0 = empty; negative = empty with some heights ruled out (-(bitmask), bit h = 1<<h). */
const SK=(()=>{
const RULES=[null,
 {id:'edge',name:'Clue limits',text:'A clue of 1 means the tallest building stands right next to it. A clue of n means the heights rise 1, 2, 3… from it. Any other clue c limits how tall the nearest buildings can be: the first at most n − c + 1, the next one more, and so on.'},
 {id:'single',name:'Singles',text:'A square with only one possible height left gets it. A height that fits in only one square of a row or column goes there.'},
 {id:'pair',name:'Pairs',text:'Two squares in a line that can only be the same two heights must use them between them, so no other square in that line can.'},
 {id:'line',name:'Line arrangements',text:'Think through every way to fill a clued row or column that fits its possible heights and its clues. A height that never appears in a square can be ruled out there.'},
 {id:'whatif',name:'What if…',text:'Suppose a square had a certain height and follow the easier rules. If something breaks, rule that height out.'}
];
const cn=(n,i)=>`row ${Math.floor(i/n)+1}, column ${i%n+1}`;
const plural=(k,a,b)=>k===1?a:b;
const bits=m=>{const o=[];for(let h=1;h<16;h++)if(m&(1<<h))o.push(h);return o};
const hl=a=>a.length===1?''+a[0]:a.slice(0,-1).join(', ')+' or '+a[a.length-1];
function lines(n){if(lines[n])return lines[n];const L=[];
 for(let r=0;r<n;r++){const c=[];for(let j=0;j<n;j++)c.push(r*n+j);L.push({kind:'r',k:r,cells:c,name:'row '+(r+1),pos:'column',ends:['left','right']})}
 for(let j=0;j<n;j++){const c=[];for(let r=0;r<n;r++)c.push(r*n+j);L.push({kind:'c',k:j,cells:c,name:'column '+(j+1),pos:'row',ends:['top','bottom']})}
 return lines[n]=L}
function clueOf(p,L){return L.kind==='r'?[p.left[L.k],p.right[L.k]]:[p.top[L.k],p.bottom[L.k]]}
function cands(p,g){const n=p.w,full=((1<<(n+1))-1)&~1,c=new Array(n*n);
 for(let i=0;i<n*n;i++)c[i]=g[i]>0?(1<<g[i]):full&~(g[i]<0?-g[i]:0);
 for(let i=0;i<n*n;i++){if(g[i]<=0)continue;const r=Math.floor(i/n),k=i%n;for(let j=0;j<n;j++){if(r*n+j!==i&&g[r*n+j]<=0)c[r*n+j]&=~(1<<g[i]);if(j*n+k!==i&&g[j*n+k]<=0)c[j*n+k]&=~(1<<g[i])}}
 return c}
// turn "rule out heights hs at cell i" into a new cell code
const ruleOut=(g,i,mask)=>-(((g[i]<0?-g[i]:0))|mask);
function visible(a){let m=0,v=0;for(const h of a)if(h>m){m=h;v++}return v}
/* R1: what each clue allows near it */
function R1(p,g){const n=p.w,C=cands(p,g);let best=null;
 for(const L of lines(n)){const cl=clueOf(p,L);
  for(const e of[0,1]){const c=cl[e];if(!c)continue;const order=e?L.cells.slice().reverse():L.cells,side=L.ends[e];const ch=[];let text;
   if(c===1){if(g[order[0]]<=0&&(C[order[0]]&(1<<n)))ch.push([order[0],n]);text=`The 1 at the ${side} of ${L.name} means only one building can be seen, so the tallest (${n}) must stand right next to it.`}
   else if(c===n){order.forEach((i,d)=>{if(g[i]<=0)ch.push([i,d+1])});text=`The ${n} at the ${side} of ${L.name} means every building can be seen, so they rise 1, 2, 3… up to ${n} from that side.`}
   else{const m=new Map();order.forEach((i,d)=>{const max=n-c+1+d;if(max>=n||g[i]>0)return;let mask=0;for(let h=max+1;h<=n;h++)if(C[i]&(1<<h))mask|=1<<h;if(mask)m.set(i,mask)});
    m.forEach((mask,i)=>ch.push([i,ruleOut(g,i,mask)]));
    text=`The ${c} at the ${side} of ${L.name} means ${c} buildings can be seen. Each one seen must be taller than the last, so the nearest building can be at most ${n-c+1}${c>2?`, the next at most ${n-c+2}`:''}${c>3?', and so on':''}. Taller heights are ruled out there.`}
   if(ch.length&&(!best||ch.length>best.cells.length))best={cells:ch,text,lines:[[L.kind,L.k]],clue:[L.kind,L.k,e]}}}
 return best}
/* R2: naked and hidden singles */
function R2(p,g){const n=p.w,C=cands(p,g);
 for(let i=0;i<n*n;i++){if(g[i]>0)continue;const b=bits(C[i]);if(b.length===1)return{cells:[[i,b[0]]],hl:[i],text:`The square at ${cn(n,i)} can only be ${b[0]}: every other height is already in its row or column, or has been ruled out.`}}
 for(const L of lines(n))for(let h=1;h<=n;h++){if(L.cells.some(i=>g[i]===h))continue;const where=L.cells.filter(i=>g[i]<=0&&(C[i]&(1<<h)));
  if(where.length===1)return{cells:[[where[0],h]],lines:[[L.kind,L.k]],text:`${L.name[0].toUpperCase()+L.name.slice(1)} still needs a ${h}, and the only square that can take it is ${L.pos} ${(L.kind==='r'?where[0]%n:Math.floor(where[0]/n))+1}. So it goes there.`}}
 return null}
/* R3: naked pairs */
function R3(p,g){const n=p.w,C=cands(p,g);
 for(const L of lines(n)){const open=L.cells.filter(i=>g[i]<=0);
  for(let a=0;a<open.length;a++)for(let b=a+1;b<open.length;b++){const m=C[open[a]];if(m!==C[open[b]]||bits(m).length!==2)continue;
   const ch=[];for(const i of open){if(i===open[a]||i===open[b])continue;if(C[i]&m)ch.push([i,ruleOut(g,i,C[i]&m)])}if(!ch.length)continue;const hs=bits(m);
   return{cells:ch,hl:[open[a],open[b]],lines:[[L.kind,L.k]],text:`In ${L.name}, the squares at ${cn(n,open[a])} and ${cn(n,open[b])} can only be ${hs[0]} or ${hs[1]}. Between them they must use both, so no other square in ${L.name} can be ${hs[0]} or ${hs[1]}.`}}}
 return null}
/* every way to fill a line that fits the candidates and its clues */
function arrangements(n,cs,cl,cap=20000){const out=[],cur=[],used=new Set();
 (function go(d){if(out.length>=cap)return;if(d===n){if(cl[0]&&visible(cur)!==cl[0])return;if(cl[1]&&visible(cur.slice().reverse())!==cl[1])return;out.push(cur.slice());return}
  for(const h of bits(cs[d])){if(used.has(h))continue;cur.push(h);used.add(h);
   // prune: seen so far from the left can't already exceed the clue
   if(!cl[0]||visible(cur)<=cl[0])go(d+1);cur.pop();used.delete(h)}})(0);
 return out}
function R4(p,g){const n=p.w,C=cands(p,g);let best=null;
 for(const L of lines(n)){const cl=clueOf(p,L);if(!cl[0]&&!cl[1])continue;if(L.cells.every(i=>g[i]>0))continue;
  const A=arrangements(n,L.cells.map(i=>C[i]),cl);if(!A.length)continue;const ch=[],gone=[];
  L.cells.forEach((i,d)=>{if(g[i]>0)return;let seen=0;A.forEach(a=>seen|=1<<a[d]);const mask=C[i]&~seen;if(mask){ch.push([i,ruleOut(g,i,mask)]);gone.push([i,bits(mask)])}});
  if(!ch.length)continue;
  const cw=[cl[0]?`${cl[0]} from the ${L.ends[0]}`:'',cl[1]?`${cl[1]} from the ${L.ends[1]}`:''].filter(Boolean).join(' and ');
  const det=gone.slice(0,3).map(([i,hs])=>`${hl(hs)} at ${L.pos} ${(L.kind==='r'?i%n:Math.floor(i/n))+1}`).join('; ');
  const text=`${L.name[0].toUpperCase()+L.name.slice(1)} must show ${cw}. Of the ways to fill it with the heights still possible, ${A.length===1?'only one works':A.length+' work'}, and none of them ${A.length===1?'has':'have'} ${det}${gone.length>3?' (and more, marked)':''}. So ${plural(gone.length,'that is','those are')} ruled out.`;
  const r={cells:ch,text,lines:[[L.kind,L.k]]};if(!best||ch.length>best.cells.length)best=r}
 return best}
const EASY=[null,R1,R2,R3,R4];
function broken(p,g){const n=p.w,C=cands(p,g);
 for(let i=0;i<n*n;i++)if(!C[i])return`the square at ${cn(n,i)} would have no height left`;
 for(const L of lines(n)){const vals=L.cells.filter(i=>g[i]>0).map(i=>g[i]);if(new Set(vals).size!==vals.length)return`${L.name} would have the same height twice`;
  for(let h=1;h<=n;h++)if(!L.cells.some(i=>C[i]&(1<<h)))return`${L.name} would have nowhere for a ${h}`;
  const cl=clueOf(p,L);if((cl[0]||cl[1])&&!arrangements(n,L.cells.map(i=>C[i]),cl,1).length)return`${L.name} couldn't match its ${cl[0]&&cl[1]?'clues':'clue'}`}
 return null}
function propagate(p,g){const steps=[];for(let guard=0;guard<300;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
 for(let lv=1;lv<=4&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
function R5(p,g){const n=p.w,C=cands(p,g);let best=null;
 for(let i=0;i<n*n;i++){if(g[i]>0)continue;for(const h of bits(C[i])){const t=g.slice();t[i]=h;const r=propagate(p,t);if(!r.broken)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
  best={len,cells:[[i,ruleOut(g,i,1<<h)]],hl:[i],text:`Suppose the square at ${cn(n,i)} were ${h}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So it can't be ${h}.`};if(!len)break}if(best&&!best.len)break}
 if(best)delete best.len;return best}
function findStep(p,g,maxLv=5){for(let lv=1;lv<=maxLv;lv++){const s=lv<5?EASY[lv](p,g):R5(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
function rate(p,maxLv=5){const g=p.init.slice(),cnt=[0,0,0,0,0,0];let steps=0;
 for(;;){if(g.every(v=>v>0))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt,steps,g};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 if(p.sol&&g.some((v,i)=>v!==p.sol[i]))return{solved:false,cnt,steps};
 const score=(cnt[3]*0.6+cnt[4]*0.8+cnt[5]*2.5)/p.w,stars=score<0.5?1:score<1.2?2:score<2?3:score<3.2?4:5;
 return{solved:true,cnt,steps,stars,score}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
const shuffle=(a,rnd)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// random Latin square by backtracking, so all squares are possible
function latin(n,rnd){const g=new Array(n*n).fill(0);
 (function go(i){if(i===n*n)return true;const r=Math.floor(i/n),c=i%n;for(const h of shuffle([...Array(n)].map((_,k)=>k+1),rnd)){let ok=true;for(let j=0;j<c;j++)if(g[r*n+j]===h)ok=false;for(let k=0;k<r&&ok;k++)if(g[k*n+c]===h)ok=false;if(!ok)continue;g[i]=h;if(go(i+1))return true;g[i]=0}return false})(0);
 return g}
function cluesFor(n,sol){const top=[],bottom=[],left=[],right=[];for(let k=0;k<n;k++){const row=sol.slice(k*n,k*n+n),col=[];for(let r=0;r<n;r++)col.push(sol[r*n+k]);
 left.push(visible(row));right.push(visible(row.slice().reverse()));top.push(visible(col));bottom.push(visible(col.slice().reverse()))}return{top,bottom,left,right}}
function make(n,sol,cl,init){return{w:n,h:n,sol,top:cl.top,bottom:cl.bottom,left:cl.left,right:cl.right,init:init||new Array(n*n).fill(0)}}
// where the rules get stuck, give a starting building from the answer (in a square still undecided there)
function settle(p,rnd,maxLv){for(let k=0;k<p.w*p.w;k++){const r=rate(p,maxLv);if(r.solved)return true;const open=[];r.g.forEach((v,i)=>{if(v<=0&&!p.init[i])open.push(i)});if(!open.length)return false;const i=open[Math.floor(rnd()*open.length)];p.init[i]=p.sol[i]}return false}
function carve(p,rnd,maxLv){const keys=[];for(const s of['top','bottom','left','right'])for(let k=0;k<p.w;k++)keys.push([s,k]);
 for(const[s,k]of shuffle(keys,rnd)){const v=p[s][k];p[s][k]=0;if(!rate(p,maxLv).solved)p[s][k]=v}
 for(const i of shuffle([...p.init.keys()].filter(i=>p.init[i]),rnd)){const v=p.init[i];p.init[i]=0;if(!rate(p,maxLv).solved)p.init[i]=v}
 return p}
// answer digits, then a dot, then the clues (top, bottom, left, right; 0 = none), then a dot and the starting buildings as 0/1 flags
function enc(p){return p.sol.join('')+'.'+p.top.join('')+p.bottom.join('')+p.left.join('')+p.right.join('')+'.'+p.init.map(v=>v?1:0).join('')}
function dec(n,s){const[a,b,f]=s.split('.');const sol=a.split('').map(Number),c=b.split('').map(Number),init=sol.map((v,i)=>f&&f[i]==='1'?v:0);
 return make(n,sol,{top:c.slice(0,n),bottom:c.slice(n,2*n),left:c.slice(2*n,3*n),right:c.slice(3*n,4*n)},init)}
function generate(n,level,seed,tries=30){const rnd=seeded(seed||1),cap=level<=1?2:level<=3?4:5;let best=null,bd=9;
 for(let a=0;a<tries;a++){const sol=latin(n,rnd),p=make(n,sol,cluesFor(n,sol));if(!settle(p,rnd,cap))continue;carve(p,rnd,cap);const r=rate(p);if(!r.solved)continue;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,findStep,rate,generate,enc,dec,seeded,latin,cluesFor,make,carve,settle,cands,bits,visible,lines,clueOf,broken};
})();
if(typeof module!=='undefined')module.exports=SK;
