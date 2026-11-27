/* Tents: place a tent next to each tree (left, right, above or below), one tent per tree.
   Tents never touch each other, not even diagonally. The numbers say how many tents are in each row and column.
   Cells: 0 unknown, 1 tent, 2 grass, 3 tree. */
const TN=(()=>{
const RULES=[null,
 {id:'near',name:'No tree nearby',text:'Every tent sits right next to its tree (left, right, above or below). A square that touches no tree, or a line whose number is 0, is grass.'},
 {id:'around',name:'Around a tent',text:'Tents never touch, not even corner to corner. All eight squares around a tent are grass.'},
 {id:'count',name:'Counting',text:'When a line already has all its tents, the rest is grass. When its free squares are exactly as many as the tents it still needs, they are all tents.'},
 {id:'pair',name:'Pairing',text:'Each tree has its own tent. A tree with only one free square beside it gets its tent there. A square whose trees all have their own tents already is grass.'},
 {id:'fit',name:'Fit the count',text:'Tents in a line can\'t sit side by side, so a stretch of free squares holds at most half of them, rounded up. When a line needs exactly that many, every stretch is packed full.'},
 {id:'whatif',name:'What if…',text:'Suppose a square were a tent (or grass) and follow the easier rules. If something breaks, it must be the other way.'}
];
const cellName=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
function nb4(w,h,i){const r=Math.floor(i/w),c=i%w,o=[];if(r>0)o.push(i-w);if(r<h-1)o.push(i+w);if(c>0)o.push(i-1);if(c<w-1)o.push(i+1);return o}
function nb8(w,h,i){const r=Math.floor(i/w),c=i%w,o=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const y=r+a,x=c+b;if(y>=0&&y<h&&x>=0&&x<w)o.push(y*w+x)}return o}
function lineCells(p,kind,k){const o=[];if(kind==='r')for(let c=0;c<p.w;c++)o.push(k*p.w+c);else for(let r=0;r<p.h;r++)o.push(r*p.w+k);return o}
const lname=(kind,k)=>(kind==='r'?'Row ':'Column ')+(k+1);
function allLines(p){const L=[];for(let r=0;r<p.h;r++)L.push(['r',r,p.rows[r]]);for(let c=0;c<p.w;c++)L.push(['c',c,p.cols[c]]);return L}
function runsIn(g,cells){const runs=[];let cur=[];for(const i of cells){if(g[i]===0)cur.push(i);else if(cur.length){runs.push(cur);cur=[]}}if(cur.length)runs.push(cur);return runs}
const plural=(n,a,b)=>n===1?a:b;
/* ---- rules: each returns {cells:[[i,v]],text,hl:[cells to tint],lines:[[kind,k]]} or null ---- */
function R1(p,g){const{w,h}=p,ch=[];const near=[];
 for(let i=0;i<w*h;i++){if(g[i])continue;if(!nb4(w,h,i).some(j=>g[j]===3)){ch.push([i,2]);near.push(i)}}
 if(ch.length)return{cells:ch,text:`Every tent sits right next to its own tree. ${plural(ch.length,'This square touches','These '+ch.length+' squares touch')} no tree at all, so ${plural(ch.length,'it is','they are')} grass.`,hl:near};
 for(const[kind,k,n]of allLines(p)){if(n)continue;const cs=lineCells(p,kind,k).filter(i=>!g[i]);if(cs.length)return{cells:cs.map(i=>[i,2]),text:`${lname(kind,k)}'s number is 0, so it has no tents: every free square in it is grass.`,lines:[[kind,k]],hl:cs}}
 return null}
function R2(p,g){const{w,h}=p;let best=null;
 for(let i=0;i<w*h;i++){if(g[i]!==1)continue;const cs=nb8(w,h,i).filter(j=>!g[j]);if(cs.length&&(!best||cs.length>best.cells.length))best={cells:cs.map(j=>[j,2]),hl:[i],text:`Tents never touch, not even corner to corner. So the ${plural(cs.length,'free square','free squares')} around the tent at ${cellName(w,i)} ${plural(cs.length,'is','are')} grass.`}}
 return best}
function R3(p,g){let best=null;
 for(const[kind,k,n]of allLines(p)){const cs=lineCells(p,kind,k),t=cs.filter(i=>g[i]===1).length,u=cs.filter(i=>!g[i]);if(!u.length)continue;let r=null;
  if(t===n)r={cells:u.map(i=>[i,2]),text:`${lname(kind,k)} needs ${n} ${plural(n,'tent','tents')} and already has ${t}, so the rest of it is grass.`};
  else if(t+u.length===n)r={cells:u.map(i=>[i,1]),text:`${lname(kind,k)} needs ${n} ${plural(n,'tent','tents')}. It has ${t} and only ${u.length} free ${plural(u.length,'square','squares')} left, so ${plural(u.length,'it is a tent','they are all tents')}.`};
  if(r&&(!best||r.cells.length>best.cells.length)){r.lines=[[kind,k]];best=r}}
 return best}
function takenTrees(p,g){const{w,h}=p,owner=new Map();for(let i=0;i<w*h;i++){if(g[i]!==1)continue;const t=nb4(w,h,i).filter(j=>g[j]===3);if(t.length===1)owner.set(t[0],i)}return owner}
function R4(p,g){const{w,h}=p,own=takenTrees(p,g);
 // a free tree with no tent beside it and only one free square: its tent goes there
 for(let i=0;i<w*h;i++){if(g[i]!==3||own.has(i))continue;const n=nb4(w,h,i);if(n.some(j=>g[j]===1))continue;const f=n.filter(j=>!g[j]);
  if(f.length===1)return{cells:[[f[0],1]],hl:[i],text:`The tree at ${cellName(w,i)} still needs its own tent, and only one square beside it is free (${cellName(w,f[0])}). So its tent goes there.`}}
 // a free square whose trees all have their own tents already
 for(let i=0;i<w*h;i++){if(g[i])continue;const t=nb4(w,h,i).filter(j=>g[j]===3);if(!t.length||!t.every(j=>own.has(j)))continue;
  const why=t.map(j=>`the tree at ${cellName(w,j)} already has the tent at ${cellName(w,own.get(j))}, which touches no other tree`).join(', and ');
  return{cells:[[i,2]],hl:t,text:`The square at ${cellName(w,i)} only touches ${plural(t.length,'one tree','trees')} that ${plural(t.length,'is','are')} already paired: ${why}. A tent here would have no tree of its own, so it's grass.`}}
 return null}
function R5(p,g){const{w,h}=p;let best=null;
 for(const[kind,k,n]of allLines(p)){const cs=lineCells(p,kind,k),t=cs.filter(i=>g[i]===1).length,need=n-t;if(need<=0)continue;
  const runs=runsIn(g,cs),cap=runs.reduce((a,r)=>a+Math.ceil(r.length/2),0);if(cap!==need)continue;
  const ch=new Map();const parts=[];
  for(const r of runs){if(r.length%2){r.forEach((i,j)=>ch.set(i,j%2?2:1));if(r.length>1)parts.push(`the ${r.length}-square stretch takes tents at both ends and every other square`)}
   else if(r.length===2){const across=new Set();for(const i of r)for(const j of nb8(w,h,i))if(!r.includes(j)&&!g[j]&&nb8(w,h,j).includes(r[0])&&nb8(w,h,j).includes(r[1])&&!cs.includes(j))across.add(j);
    across.forEach(j=>ch.set(j,2));if(across.size)parts.push(`the 2-square stretch has its tent in one of the two, and either way it touches the squares ${kind==='r'?'above and below':'either side of'} both of them, so those are grass`)}}
  const cells=[...ch].filter(([i])=>!g[i]);if(!cells.length)continue;
  const one=runs.length===1,sz=r=>r.length+(r.length>1?' squares':' square');
  const txt=`${lname(kind,k)} still needs ${need} ${plural(need,'tent','tents')}. Tents can't sit side by side, so ${one?`its only free stretch (${sz(runs[0])}) holds at most ${cap}`:`its free stretches (${runs.map(sz).join(', ')}) hold at most ${runs.map(r=>Math.ceil(r.length/2)).join(' + ')} = ${cap}`}. That's exactly enough, so ${one?'it is':'every stretch is'} packed full${parts.length?': '+parts.join('; '):''}.`;
  const r={cells,text:txt,lines:[[kind,k]]};if(!best||cells.length>best.cells.length)best=r}
 return best}
const EASY=[null,R1,R2,R3,R4,R5];
/* ---- contradiction checks (for What if… and to verify) ---- */
// Maximum matching; if someone on the left can't be matched, return the group that's short (Hall's condition).
function shortGroup(left,adj){const m=new Map(),mine=new Map();
 function aug(u,seen){for(const v of adj(u)){if(seen.has(v))continue;seen.add(v);if(!m.has(v)||aug(m.get(v),seen)){m.set(v,u);mine.set(u,v);return true}}return false}
 for(const u of left)if(!aug(u,new Set())){const S=new Set([u]),T=new Set(),q=[u];
  while(q.length){const x=q.shift();for(const v of adj(x)){if(T.has(v))continue;T.add(v);const y=m.get(v);if(y!=null&&!S.has(y)){S.add(y);q.push(y)}}}
  return{S:[...S],T:[...T]}}
 return null}
const listCells=(w,a)=>a.length===1?cellName(w,a[0]):a.slice(0,-1).map(i=>cellName(w,i)).join('; ')+' and '+cellName(w,a[a.length-1]);
function broken(p,g){const{w,h}=p,N=w*h;
 for(let i=0;i<N;i++){if(g[i]!==1)continue;const t=nb8(w,h,i).find(j=>g[j]===1);if(t!=null)return`two tents would touch (at ${cellName(w,i)} and ${cellName(w,t)})`;
  if(!nb4(w,h,i).some(j=>g[j]===3))return`the tent at ${cellName(w,i)} would touch no tree`}
 for(const[kind,k,n]of allLines(p)){const cs=lineCells(p,kind,k),t=cs.filter(i=>g[i]===1).length;if(t>n)return`${lname(kind,k).toLowerCase()} would have ${t} tents but needs only ${n}`;
  const cap=runsIn(g,cs).reduce((a,r)=>a+Math.ceil(r.length/2),0);if(t+cap<n)return`${lname(kind,k).toLowerCase()} would have room for only ${t+cap} ${plural(t+cap,'tent','tents')} but needs ${n}`}
 const trees=[],tents=[];for(let i=0;i<N;i++){if(g[i]===3)trees.push(i);else if(g[i]===1)tents.push(i)}
 for(const t of trees)if(!nb4(w,h,t).some(j=>g[j]===0||g[j]===1))return`the tree at ${cellName(w,t)} would have nowhere left for its tent`;
 let sg=shortGroup(trees,t=>nb4(w,h,t).filter(j=>g[j]===0||g[j]===1));
 if(sg)return sg.S.length===1?`the tree at ${cellName(w,sg.S[0])} would have no tent of its own`:`the ${sg.S.length} trees at ${listCells(w,sg.S)} would share only ${sg.T.length} possible ${plural(sg.T.length,'spot','spots')} for their tents (${listCells(w,sg.T)})`;
 sg=shortGroup(tents,t=>nb4(w,h,t).filter(j=>g[j]===3));
 if(sg)return sg.S.length===1?`the tent at ${cellName(w,sg.S[0])} would have no tree of its own`:`the ${sg.S.length} tents at ${listCells(w,sg.S)} would share only ${sg.T.length} ${plural(sg.T.length,'tree','trees')} (${listCells(w,sg.T)})`;
 return null}
function propagate(p,g,maxLv=5){const steps=[];for(let guard=0;guard<500;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
  for(let lv=1;lv<=maxLv&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
function R6(p,g){const{w,h}=p;let best=null;
 for(let i=0;i<w*h;i++){if(g[i])continue;
  for(const v of[1,2]){const t=g.slice();t[i]=v;const r=propagate(p,t);if(!r.broken)continue;
   const len=r.steps.length;if(best&&len>=best.len)continue;
   best={len,cells:[[i,v===1?2:1]],hl:[i],text:`Suppose the square at ${cellName(w,i)} were ${v===1?'a tent':'grass'}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So it must be ${v===1?'grass':'a tent'}.`};
   if(!len)break}}
 if(best)delete best.len;return best}
function findStep(p,g){for(let lv=1;lv<=6;lv++){const s=lv<6?EASY[lv](p,g):R6(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
/* ---- rating and generating ---- */
function blank(p){return p.tree.map(t=>t?3:0)}
function rate(p){const g=blank(p),cnt=[0,0,0,0,0,0,0];let steps=0;
 for(;;){if(!g.includes(0))break;const s=findStep(p,g);if(!s)return{solved:false,cnt,steps};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 const sol=g.map(v=>v===1?1:0);
 const score=(cnt[4]*0.5+cnt[5]*1.5+cnt[6]*4)/((p.w+p.h)/2),stars=score<0.15?1:score<0.45?2:score<0.9?3:score<1.6?4:5;
 return{solved:true,cnt,steps,stars,score,sol}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
function cluesOf(w,h,sol){const rows=[],cols=[];for(let r=0;r<h;r++){let n=0;for(let c=0;c<w;c++)n+=sol[r*w+c];rows.push(n)}for(let c=0;c<w;c++){let n=0;for(let r=0;r<h;r++)n+=sol[r*w+c];cols.push(n)}return{rows,cols}}
function randomLayout(w,h,rnd){const N=w*h,sol=new Array(N).fill(0),tree=new Array(N).fill(0),target=Math.round(N*(0.14+rnd()*0.06));
 const order=[...Array(N).keys()].sort(()=>rnd()-.5);let placed=0;
 for(const i of order){if(placed>=target)break;if(sol[i]||tree[i])continue;if(nb8(w,h,i).some(j=>sol[j]))continue;
  const spots=nb4(w,h,i).filter(j=>!sol[j]&&!tree[j]);if(!spots.length)continue;sol[i]=1;tree[spots[Math.floor(rnd()*spots.length)]]=1;placed++}
 return{w,h,tree,sol}}
function make(w,h,sol,tree){const{rows,cols}=cluesOf(w,h,sol);return{w,h,tree,rows,cols,sol}}
function generate(n,level,seed,tries=300){const rnd=seeded(seed||1);let best=null,bd=9;
 for(let a=0;a<tries;a++){const L=randomLayout(n,n,rnd),p=make(n,n,L.sol,L.tree),r=rate(p);if(!r.solved)continue;
  if(r.sol.some((v,i)=>v!==L.sol[i]))continue;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
/* one character per square: . nothing, t tree, a tent (the answer) */
function enc(p){return p.sol.map((v,i)=>p.tree[i]?'t':v?'a':'.').join('')}
function dec(w,h,s){const tree=[],sol=[];for(const ch of s){tree.push(ch==='t'?1:0);sol.push(ch==='a'?1:0)}return make(w,h,sol,tree)}
return{RULES,findStep,rate,generate,enc,dec,blank,broken,seeded,randomLayout,make};
})();
if(typeof module!=='undefined')module.exports=TN;
