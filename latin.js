/* Shared pieces for number grids where every row and column holds 1..n once (Inequality, Cage maths).
   Cell codes: 1..n = number placed; 0 = empty; negative = empty with some numbers ruled out (-(bitmask), bit d = 1<<d). */
const LT=(()=>{
const cn=(n,i)=>`row ${Math.floor(i/n)+1}, column ${i%n+1}`;
const plural=(k,a,b)=>k===1?a:b;
const bits=m=>{const o=[];for(let d=1;d<16;d++)if(m&(1<<d))o.push(d);return o};
const orList=a=>a.length===1?''+a[0]:a.slice(0,-1).join(', ')+' or '+a[a.length-1];
function lines(n){if(lines[n])return lines[n];const L=[];
 for(let r=0;r<n;r++){const c=[];for(let j=0;j<n;j++)c.push(r*n+j);L.push({kind:'r',k:r,cells:c,name:'row '+(r+1),pos:'column'})}
 for(let j=0;j<n;j++){const c=[];for(let r=0;r<n;r++)c.push(r*n+j);L.push({kind:'c',k:j,cells:c,name:'column '+(j+1),pos:'row'})}
 return lines[n]=L}
function cands(p,g){const n=p.w,full=((1<<(n+1))-1)&~1,c=new Array(n*n);
 for(let i=0;i<n*n;i++)c[i]=g[i]>0?(1<<g[i]):full&~(g[i]<0?-g[i]:0);
 for(let i=0;i<n*n;i++){if(g[i]<=0)continue;const r=Math.floor(i/n),k=i%n;for(let j=0;j<n;j++){if(r*n+j!==i&&g[r*n+j]<=0)c[r*n+j]&=~(1<<g[i]);if(j*n+k!==i&&g[j*n+k]<=0)c[j*n+k]&=~(1<<g[i])}}
 return c}
const ruleOut=(g,i,mask)=>-(((g[i]<0?-g[i]:0))|mask);
const cap=s=>s[0].toUpperCase()+s.slice(1);
function singles(p,g){const n=p.w,C=cands(p,g);
 for(let i=0;i<n*n;i++){if(g[i]>0)continue;const b=bits(C[i]);if(b.length===1)return{cells:[[i,b[0]]],hl:[i],text:`The square at ${cn(n,i)} can only be ${b[0]}: every other number is already in its row or column, or has been ruled out.`}}
 for(const L of lines(n))for(let d=1;d<=n;d++){if(L.cells.some(i=>g[i]===d))continue;const where=L.cells.filter(i=>g[i]<=0&&(C[i]&(1<<d)));
  if(where.length===1)return{cells:[[where[0],d]],lines:[[L.kind,L.k]],text:`${cap(L.name)} still needs a ${d}, and the only square that can take it is ${L.pos} ${(L.kind==='r'?where[0]%n:Math.floor(where[0]/n))+1}. So it goes there.`}}
 return null}
function pairs(p,g){const n=p.w,C=cands(p,g);
 for(const L of lines(n)){const open=L.cells.filter(i=>g[i]<=0);
  for(let a=0;a<open.length;a++)for(let b=a+1;b<open.length;b++){const m=C[open[a]];if(m!==C[open[b]]||bits(m).length!==2)continue;
   const ch=[];for(const i of open){if(i===open[a]||i===open[b])continue;if(C[i]&m)ch.push([i,ruleOut(g,i,C[i]&m)])}if(!ch.length)continue;const hs=bits(m);
   return{cells:ch,hl:[open[a],open[b]],lines:[[L.kind,L.k]],text:`In ${L.name}, the squares at ${cn(n,open[a])} and ${cn(n,open[b])} can only be ${hs[0]} or ${hs[1]}. Between them they must use both, so no other square in ${L.name} can be ${hs[0]} or ${hs[1]}.`}}}
 return null}
function latinBroken(p,g){const n=p.w,C=cands(p,g);
 for(let i=0;i<n*n;i++)if(!C[i])return`the square at ${cn(n,i)} would have no number left`;
 for(const L of lines(n)){const vals=L.cells.filter(i=>g[i]>0).map(i=>g[i]);if(new Set(vals).size!==vals.length)return`${L.name} would have the same number twice`;
  for(let d=1;d<=n;d++)if(!L.cells.some(i=>C[i]&(1<<d)))return`${L.name} would have nowhere for a ${d}`}
 return null}
/* the generic step finder: EASY[1..k] rules, then What if… built on them, with a puzzle-specific broken() check */
function makeSolver(RULES,EASY,broken,score){const last=EASY.length;
 function propagate(p,g){const steps=[];for(let guard=0;guard<400;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
  for(let lv=1;lv<last&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
 function whatif(p,g){const n=p.w,C=cands(p,g);let best=null;
  for(let i=0;i<n*n;i++){if(g[i]>0)continue;for(const d of bits(C[i])){const t=g.slice();t[i]=d;const r=propagate(p,t);if(!r.broken)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
   best={len,cells:[[i,ruleOut(g,i,1<<d)]],hl:[i],text:`Suppose the square at ${cn(n,i)} were ${d}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So it can't be ${d}.`};if(!len)break}if(best&&!best.len)break}
  if(best)delete best.len;return best}
 function findStep(p,g,maxLv=last){for(let lv=1;lv<=maxLv;lv++){const s=lv<last?EASY[lv](p,g):whatif(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
 function rate(p,maxLv=last){const g=p.init.slice(),cnt=new Array(last+1).fill(0);let steps=0;
  for(;;){if(g.every(v=>v>0))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt,steps,g};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
  if(p.sol&&g.some((v,i)=>v!==p.sol[i]))return{solved:false,cnt,steps,g};const sc=score(p,cnt);return{solved:true,cnt,steps,...sc}}
 return{findStep,rate,propagate}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
const shuffle=(a,rnd)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function latin(n,rnd){const g=new Array(n*n).fill(0);
 (function go(i){if(i===n*n)return true;const r=Math.floor(i/n),c=i%n;for(const h of shuffle([...Array(n)].map((_,k)=>k+1),rnd)){let ok=true;for(let j=0;j<c;j++)if(g[r*n+j]===h)ok=false;for(let k=0;k<r&&ok;k++)if(g[k*n+c]===h)ok=false;if(!ok)continue;g[i]=h;if(go(i+1))return true;g[i]=0}return false})(0);
 return g}
return{cn,plural,bits,orList,lines,cands,ruleOut,singles,pairs,latinBroken,makeSolver,seeded,shuffle,latin,cap};
})();
if(typeof module!=='undefined')module.exports=LT;
