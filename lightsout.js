/* Lights out: pressing a square switches it and the squares beside it (left, right, above, below) on or off.
   Switch every light off. p.on[i] = 1 if light i starts on. State: g[i] = 1 if square i has been pressed (an odd number of times). */
const LO=(()=>{
const RULES=[null,
 {id:'chase',name:'Chase the lights down',text:'Work from the top. For a light that is on, press the square right below it: that switches it off and touches nothing in the rows above. Row by row, every light ends up in the bottom row.'},
 {id:'top',name:'Fix the top row',text:'When only the bottom row is lit, chasing can\'t help by itself. Each bottom-row pattern has its own set of top-row squares to press; press those, then chase the lights down again, and the grid ends up dark.'}
];
const plural=(k,a,b)=>k===1?a:b;
const cn=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
const andList=a=>a.length===1?''+a[0]:a.slice(0,-1).join(', ')+' and '+a[a.length-1];
function press(n,L,i){const r=Math.floor(i/n),c=i%n;L[i]^=1;if(r>0)L[i-n]^=1;if(r<n-1)L[i+n]^=1;if(c>0)L[i-1]^=1;if(c<n-1)L[i+1]^=1}
function lights(p,g){const n=p.w,L=p.on.slice();for(let i=0;i<n*n;i++)if(g[i])press(n,L,i);return L}
// chase a pattern down; returns the bottom row left over
function chase(n,L){L=L.slice();for(let r=0;r<n-1;r++)for(let c=0;c<n;c++)if(L[r*n+c])press(n,L,(r+1)*n+c);return L.slice((n-1)*n)}
// which top-row presses clear a given bottom row (after chasing): smallest set
const TOP={};
function topFor(n,bottom){if(!TOP[n]){const cols=[];for(let j=0;j<n;j++){const L=new Array(n*n).fill(0);press(n,L,j);cols.push(chase(n,L))}TOP[n]=cols}
 const cols=TOP[n];let best=null;const lim=1<<n;
 for(let m=0;m<lim;m++){const b=new Array(n).fill(0);let k=0;for(let j=0;j<n;j++)if(m&1<<j){k++;for(let x=0;x<n;x++)b[x]^=cols[j][x]}
  if(b.every((v,x)=>v===bottom[x])&&(!best||k<best.k))best={k,m}}
 if(!best)return null;const o=[];for(let j=0;j<n;j++)if(best.m&1<<j)o.push(j);return o}
function findStep(p,g){const n=p.w,L=lights(p,g);if(!L.includes(1))return null;
 for(let r=0;r<n-1;r++){const lit=[];for(let c=0;c<n;c++)if(L[r*n+c])lit.push(c);if(!lit.length)continue;
  const cells=lit.map(c=>{const j=(r+1)*n+c;return[j,g[j]?0:1]});
  return{lv:1,cells,hl:lit.map(c=>r*n+c),lines:[['r',r]],text:`Row ${r+1} has ${plural(lit.length,'a light','lights')} on in column${lit.length>1?'s':''} ${andList(lit.map(c=>c+1))}. Press the ${plural(lit.length,'square','squares')} right below, in row ${r+2}: that switches ${plural(lit.length,'it','them')} off, and nothing above row ${r+1} changes.`}}
 const bottom=L.slice((n-1)*n),T=topFor(n,bottom);if(!T)return null;
 const lit=[];bottom.forEach((v,c)=>{if(v)lit.push(c+1)});
 return{lv:2,cells:T.map(c=>[c,g[c]?0:1]),hl:T,lines:[['r',n-1]],text:`Only the bottom row is lit (column${lit.length>1?'s':''} ${andList(lit)}). On a ${n} × ${n} grid, that pattern is cleared by pressing ${plural(T.length,'the top-row square','these top-row squares')} in column${T.length>1?'s':''} ${andList(T.map(c=>c+1))} and then chasing the lights down again. Each top-row press, chased down, flips its own set of bottom-row lights, and ${plural(T.length,'this one flips','together these flip')} exactly the ones that are on.`}}
function solveMin(p){const n=p.w,N=n*n;// Gaussian elimination over GF(2): A x = on
 const rows=[];for(let i=0;i<N;i++){const r=new Array(N+1).fill(0);const L=new Array(N).fill(0);press(n,L,i);/* column i of A is L */rows.push(null)}
 const A=[];for(let i=0;i<N;i++){A.push(new Array(N+1).fill(0))}for(let j=0;j<N;j++){const L=new Array(N).fill(0);press(n,L,j);for(let i=0;i<N;i++)A[i][j]=L[i]}for(let i=0;i<N;i++)A[i][N]=p.on[i];
 const piv=[];let row=0;for(let col=0;col<N&&row<N;col++){let k=row;while(k<N&&!A[k][col])k++;if(k===N)continue;[A[row],A[k]]=[A[k],A[row]];for(let i=0;i<N;i++)if(i!==row&&A[i][col])for(let j=col;j<=N;j++)A[i][j]^=A[row][j];piv.push(col);row++}
 for(let i=row;i<N;i++)if(A[i][N])return null;const free=[];for(let c=0;c<N;c++)if(!piv.includes(c))free.push(c);let best=null;
 for(let m=0;m<1<<free.length;m++){const x=new Array(N).fill(0);free.forEach((c,k)=>{x[c]=m>>k&1});piv.forEach((c,r)=>{let v=A[r][N];for(const f of free)if(A[r][f]&&x[f])v^=1;x[c]=v});const w=x.reduce((a,b)=>a+b,0);if(!best||w<best.w)best={w,x}}
 return best}
function solve(p){const g=new Array(p.w*p.w).fill(0),cnt=[0,0,0];let steps=0;
 for(let guard=0;guard<200;guard++){const s=findStep(p,g);if(!s)break;cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 return{solved:!lights(p,g).includes(1),cnt,steps,g}}
function rate(p){const r=solve(p),m=solveMin(p);if(!r.solved||!m)return{solved:false};const n=p.w;
 const stars=n<=4?1:n===5?(m.w<=6?1:2):n===6?3:n===7?4:5;return{...r,stars,presses:m.w,sol:m.x}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
function randomPuzzle(n,rnd,dens){const N=n*n;for(let t=0;t<50;t++){const L=new Array(N).fill(0);for(let i=0;i<N;i++)if(rnd()<dens)press(n,L,i);const p={w:n,h:n,on:L},m=solveMin(p);if(m&&m.w>=Math.max(3,Math.round(N*dens*.6)))return p}return null}
function enc(p){let b=p.on.join(''),hex='';for(let i=0;i<b.length;i+=4)hex+=parseInt(b.slice(i,i+4).padEnd(4,'0'),2).toString(16);return hex}
function dec(w,h,s){const on=s.split('').map(c=>parseInt(c,16).toString(2).padStart(4,'0')).join('').slice(0,w*w).split('').map(Number);return{w,h:w,on}}
function generate(n,level,seed){const rnd=seeded(seed||1),dens=n<=5?.3+level*.04:.35,p=randomPuzzle(n,rnd,dens);if(!p)return null;const r=rate(p);if(!r.solved)return null;return{w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt}}
return{RULES,findStep,rate,solve,solveMin,lights,generate,enc,dec,seeded,press};
})();
if(typeof module!=='undefined')module.exports=LO;
