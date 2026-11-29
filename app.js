{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Version: stamped on deploy (GitHub run number and date). */
const VERSION='__VERSION__',BUILT='__BUILT__';
document.querySelectorAll('.ver').forEach(e=>e.textContent=VERSION.startsWith('__')?'Development version':`Version ${VERSION} · ${BUILT}`);
if('serviceWorker' in navigator&&location.protocol==='https:'){
  const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)document.querySelector('.update').hidden=false})}
const SKEY='logicpuz';
let store={};try{store=JSON.parse(localStorage.getItem(SKEY)||'{}')}catch(e){}
store.prog=store.prog||{};store.done=store.done||{};store.custom=store.custom||{};store.tab=store.tab||'n';
const persist=()=>{try{localStorage.setItem(SKEY,JSON.stringify(store))}catch(e){}};
const STARS=['','Gentle','Easy','Medium','Tricky','Fiendish'];
const starStr=n=>'★'.repeat(n)+'☆'.repeat(5-n);
const fmt=s=>s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const cellName=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
const PICS={
 heart:['Heart',10,`.##....##.|####..####|##########|##########|##########|.########.|..######..|...####...|....##....|..........`],
 boat:['Sailing boat',10,`....#.....|....##....|....###...|....####..|....#####.|....#.....|#########.|.#######..|..#####...|#.##.##.##`],
 house:['House',10,`.......##.|...##..##.|..######..|.########.|##########|.#......#.|.#.##...#.|.#.##.#.#.|.#....#.#.|##########`]
};
const runs=a=>{const r=[];let n=0;for(const v of a){if(v===1)n++;else if(n){r.push(n);n=0}}if(n)r.push(n);return r};
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
/* ---------- shared by number grids (Skyscrapers, Inequality, Cage maths) ---------- */
function latinRender(P,G,el,i,t,C,pre){pre=pre||'';const v=G[i];if(v>0){el.innerHTML=pre+`<b>${v}</b>`;return}
  const pv=t!=null&&t>0?t:0,gone=t!=null&&t<0?(-t)&~(G[i]<0?-G[i]:0):0;
  if(pv){el.innerHTML=pre+`<b class="ghost">${pv}</b>`;return}
  if(!store.cand&&!gone){el.innerHTML=pre;return}
  const N=P.n||P.w;let h=pre+`<span class="cands" style="--cc:${N<=4?2:3}">`;for(let d=1;d<=N;d++){const on=C[i]&(1<<d),x=gone&(1<<d);h+=`<i class="${x?'gone':''}">${on||x?d:''}</i>`}el.innerHTML=h+'</span>'}
const latinWrong=(P,G,i)=>!P.lock[i]&&((G[i]>0&&G[i]!==P.sol[i])||(G[i]<0&&((-G[i])&(1<<P.sol[i]))));
const latinMistake=word=>(P,G,i)=>G[i]>0?`The square at ${cellName(P.w,i)} has ${G[i]}, which isn't its ${word}`:`The square at ${cellName(P.w,i)} has its real ${word} ruled out`;
const latinSolved=(P,G)=>G.every((v,i)=>v===P.sol[i]);
function latinStep(M){return(P,G)=>{const s=M.findStep(P,G.slice());if(!s)return null;const L=s.lines||[],h=s.hl||[];
  const title=L.length===1&&!h.length?`Look at ${(L[0][0]==='r'?'row ':'column ')+(L[0][1]+1)}`:h.length===1?`Look at ${cellName(P.w,h[0])}`:h.length===2?'Look at the two marked squares':L.length?`Look at ${(L[0][0]==='r'?'row ':'column ')+(L[0][1]+1)}`:'Look at the marked squares';
  return{lv:s.lv,cells:s.cells,text:s.text,lines:L,hl:h,title}}}
/* ---------- puzzle types ---------- */
const TYPES={
 n:{name:'Nonograms',one:'nonogram',pack:'nonogram',sizes:[5,10,15],def:10,rules:NG.RULES,tools:['■ Fill','× Cross'],words:['filled','empty'],marks:'A dot marks a square to fill, × one to cross.',
  howto:'Fill squares to match the clues: each number is a block of filled squares, in order, with at least one gap between blocks.',
  note:'Tap or drag to fill. Long-press, right-click or switch to Cross to mark squares you know are empty.',
  intro:"A nonogram's clues give the lengths of the filled blocks in each row and column, in order, with at least one empty square between blocks. Every square can be worked out from the clues, one line at a time, using these five rules. Hints always use the easiest rule that finds something.",
  build(id,name,w,h,s,stars,cnt){const sol=s.split('').map(Number),{rows,cols}=NG.cluesOf(sol,w,h);
    if(!cnt){const r=NG.rate(w,h,rows,cols);cnt=r.cnt;stars=stars||r.stars}
    return{type:'n',id,name,w,h,s,sol,rows,cols,stars,cnt,fixed:null}},
  wrong:(P,G,i)=>(G[i]===1&&!P.sol[i])||(G[i]===2&&P.sol[i]),
  solved:(P,G)=>P.sol.every((s,i)=>s?G[i]===1:G[i]!==1),
  step(P,G){const s=NG.findStep({w:P.w,h:P.h,rows:P.rows,cols:P.cols,g:G.slice()});if(!s)return null;
    return{lv:s.lv,cells:s.cells,text:s.text,lines:[[s.kind,s.i]],title:`Look at ${s.name.toLowerCase()}`}},
  lineState(P,G,kind,k){const a=[];if(kind==='r')for(let c=0;c<P.w;c++)a.push(G[k*P.w+c]);else for(let r=0;r<P.h;r++)a.push(G[r*P.w+k]);
    return same(runs(a),kind==='r'?P.rows[k]:P.cols[k])?'done':''},
  clue:(P,kind,k)=>{const c=kind==='r'?P.rows[k]:P.cols[k];return(c.length?c:[0]).map(x=>`<span>${x}</span>`).join('')},
  clueCount:(P,kind)=>Math.max(1,...(kind==='r'?P.rows:P.cols).map(c=>c.length)),
  rowClueW:(P,f)=>Math.ceil(Math.max(...P.rows.map(r=>(r.length?r:[0]).reduce((a,x)=>a+String(x).length*.62*f+.42*f,0)))+10),
  code:P=>{let hex='';const b=P.sol.join('');for(let i=0;i<b.length;i+=4)hex+=parseInt(b.slice(i,i+4).padEnd(4,'0'),2).toString(16);return`c/${P.w}x${P.h}.${P.stars}.${hex}`}},
 t:{name:'Tents',one:'tents puzzle',pack:'tents',sizes:[6,8,10,12],def:8,rules:TN.RULES,tools:['▲ Tent','× Grass'],words:['as a tent','as grass'],marks:'A dot marks a tent, × marks grass.',
  howto:'Put a tent next to every tree (left, right, above or below), one tent per tree. Tents never touch, not even corner to corner. The numbers say how many tents are in each row and column.',
  note:'Tap to place a tent. Long-press, right-click or switch to Grass to mark grass; drag to mark a whole stretch.',
  intro:'Put one tent beside each tree (left, right, above or below); each tree has its own tent. Tents never touch each other, not even corner to corner. The numbers give how many tents are in each row and column. Every square can be worked out using these six rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=TN.dec(w,h,s);if(!cnt){const r=TN.rate(p);cnt=r.cnt;stars=stars||r.stars}
    return{type:'t',id,name,w,h,s,sol:p.sol,tree:p.tree,rows:p.rows,cols:p.cols,stars,cnt,fixed:p.tree,init:p.tree.map(t=>t?3:0),lock:p.tree}},
  wrong:(P,G,i)=>(G[i]===1&&!P.sol[i])||(G[i]===2&&P.sol[i]),
  solved:(P,G)=>P.sol.every((s,i)=>s?G[i]===1:G[i]!==1),
  step(P,G){const s=TN.findStep({w:P.w,h:P.h,tree:P.tree,rows:P.rows,cols:P.cols},G.slice());if(!s)return null;
    const title=s.lines?`Look at ${(s.lines[0][0]==='r'?'row ':'column ')+(s.lines[0][1]+1)}`:s.hl&&s.hl.length===1?`Look at ${cellName(P.w,s.hl[0])}`:'Look at the marked squares';
    return{lv:s.lv,cells:s.cells,text:s.text,lines:s.lines||[],hl:s.hl||[],title}},
  lineState(P,G,kind,k){let t=0;if(kind==='r'){for(let c=0;c<P.w;c++)t+=G[k*P.w+c]===1}else for(let r=0;r<P.h;r++)t+=G[r*P.w+k]===1;
    const n=kind==='r'?P.rows[k]:P.cols[k];return t>n?'over':t===n?'done':''},
  clue:(P,kind,k)=>`<span>${kind==='r'?P.rows[k]:P.cols[k]}</span>`,
  clueCount:()=>1,
  rowClueW:(P,f)=>Math.ceil(f*1.3+12),
  code:P=>`t/${P.w}x${P.h}.${P.stars}.${P.s}`},
 s:{name:'Star battle',one:'star battle',pack:'stars',sizes:[5,6,8,10],def:6,rules:SB.RULES,tools:['★ Star','× Empty'],words:['as a star','empty'],marks:'A dot marks a star, × an empty square.',
  howto:'Place stars so every row, every column and every coloured region has the same number: 1 star each on grids up to 9 × 9, 2 each on 10 × 10. Stars never touch, not even at a corner.',
  note:'Tap to place a star. Long-press, right-click or switch to Empty to mark squares with no star; drag to mark a stretch.',
  intro:'Every row, every column and every coloured region holds the same number of stars: 1 on grids up to 9 × 9, 2 on 10 × 10. Stars never touch each other, not even at a corner. Every square can be worked out using these five rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=SB.dec(w,s);const P={type:'s',id,name,w,h:w,s,sol:p.sol,reg:p.reg,k:p.k,stars,cnt,fixed:null,rows:[],cols:[]};
    if(!cnt){const r=SB.rate(P);P.cnt=r.cnt;P.stars=stars||r.stars}return P},
  wrong:(P,G,i)=>(G[i]===1&&!P.sol[i])||(G[i]===2&&P.sol[i]),
  solved:(P,G)=>P.sol.every((s,i)=>s?G[i]===1:G[i]!==1),
  step(P,G){const s=SB.findStep(P,G.slice());if(!s)return null;const hl=s.hl||[];
    const regs=new Set(hl.map(i=>P.reg[i]));
    const title=s.lines&&s.lines.length===1&&!hl.length?`Look at ${(s.lines[0][0]==='r'?'row ':'column ')+(s.lines[0][1]+1)}`:hl.length>1&&regs.size===1?`Look at the ${SB.COLOURS[[...regs][0]]} region`:hl.length===1?`Look at ${cellName(P.w,hl[0])}`:'Look at the marked squares';
    return{lv:s.lv,cells:s.cells,text:s.text,lines:s.lines||[],hl,title}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  code:P=>`s/${P.w}x${P.w}.${P.stars}.${P.s}`},
 b:{name:'Binary',one:'binary puzzle',pack:'binary',sizes:[6,8,10,12],def:8,rules:BN.RULES,tools:null,cycle:true,words:['1','0'],
  marks:'The digits to write in are shown in blue.',
  howto:'Fill every square with 0 or 1. No more than two the same next to each other in a row or column, every row and column half 0s and half 1s, and no two rows (or two columns) exactly the same.',
  note:'Tap a square to go 1, 0, blank. Right-click goes the other way. The bold digits are given.',
  intro:'Fill every square with 0 or 1. There can never be three of the same digit next to each other in a row or column. Every row and every column has as many 0s as 1s. No two rows are the same, and no two columns are the same. Every square can be worked out with these six rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=BN.dec(w,s),P={type:'b',id,name,w,h:w,s,sol:p.sol,init:p.init,lock:p.init.map(x=>x?1:0),stars,cnt,rows:[],cols:[]};
    if(!cnt){const r=BN.rate(P);P.cnt=r.cnt;P.stars=stars||r.stars}return P},
  wrong:(P,G,i)=>!P.lock[i]&&G[i]!==0&&G[i]!==P.sol[i],
  solved:(P,G)=>G.every((v,i)=>v===P.sol[i]),
  step(P,G){const s=BN.findStep(P,G.slice());if(!s)return null;const L=s.lines||[];
    const title=L.length===1?`Look at ${(L[0][0]==='r'?'row ':'column ')+(L[0][1]+1)}`:L.length?`Look at ${L.map(([k,i])=>(k==='r'?'row ':'column ')+(i+1)).join(' and ')}`:s.hl&&s.hl.length===1?`Look at ${cellName(P.w,s.hl[0])}`:'Look at the marked squares';
    return{lv:s.lv,cells:s.cells,text:s.text,lines:L,hl:s.hl||[],title}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  cellClass:(P,i)=>P.lock[i]?'given':'',
  code:P=>`b/${P.w}x${P.w}.${P.stars}.${P.s}`},
 l:{name:'Light up',one:'light up puzzle',pack:'lightup',sizes:[7,10],def:7,rules:LU.RULES,tools:['● Bulb','· No bulb'],words:['with a bulb','as having no bulb'],
  marks:'A dot marks a bulb, × a square with no bulb.',
  howto:'Put bulbs in white squares so every white square is lit. A bulb lights its whole row and column until a black square, and bulbs may not shine on each other. A number on a black square says how many bulbs touch it.',
  note:'Tap to place a bulb. Long-press, right-click or switch to No bulb to mark a square with a dot. Lit squares turn yellow.',
  intro:'Put bulbs in white squares so that every white square is lit. A bulb lights its own square and its row and column in every direction until a black square stops it. No bulb may be lit by another bulb. A number on a black square says how many bulbs are right beside it (left, right, above or below). Every square can be worked out with these five rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=LU.dec(w,s),P={type:'l',id,name,w,h:w,s,sol:p.sol,wall:p.wall,num:p.num,init:p.init,lock:p.wall,stars,cnt,rows:[],cols:[]};
    if(!cnt){const r=LU.rate(P);P.cnt=r.cnt;P.stars=stars||r.stars}return P},
  wrong:(P,G,i)=>!P.lock[i]&&((G[i]===1&&!P.sol[i])||(G[i]===2&&P.sol[i])),
  solved:(P,G)=>P.sol.every((s,i)=>P.lock[i]||(s?G[i]===1:G[i]!==1)),
  step(P,G){const s=LU.findStep(P,G.slice());if(!s)return null;const h=s.hl||[];
    const title=h.length===1?(P.wall[h[0]]?`Look at the ${P.num[h[0]]} at ${cellName(P.w,h[0])}`:`Look at ${cellName(P.w,h[0])}`):'Look at the marked squares';
    return{lv:s.lv,cells:s.cells,text:s.text,lines:[],hl:h,title}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  cellClass:(P,i)=>P.wall[i]?'wall':'',
  cellHTML:(P,i)=>P.wall[i]&&P.num[i]>=0?`<span>${P.num[i]}</span>`:'',
  decorate(P,G,els){const L=LU.litSet(P,G);els.forEach((el,i)=>{
    if(P.wall[i]){if(P.num[i]>=0){const b=LU.nb4(P,i).filter(j=>G[j]===1).length;el.classList.toggle('done',b===P.num[i]);el.classList.toggle('over',b>P.num[i])}return}
    el.classList.toggle('lit',L.has(i));el.classList.toggle('clash',G[i]===1&&LU.seen(P,i).some(j=>G[j]===1))})},
  code:P=>`l/${P.w}x${P.w}.${P.stars}.${P.s}`},
 k:{name:'Skyscrapers',one:'skyscrapers puzzle',pack:'sky',sizes:[4,5,6],def:5,rules:SK.RULES,tools:null,pad:true,four:true,keep:true,
  marks:'New heights are shown faintly; heights to rule out are struck through.',
  howto:'Each square is a building, 1 to n storeys tall. Every row and column has each height once. A clue at the edge says how many buildings you can see from there: taller buildings hide shorter ones behind them.',
  note:'Tap a square, then a height. Use Rule out to strike a height off a square. Bold heights are given.',
  intro:'Fill the grid with building heights from 1 to n so that every row and column has each height exactly once. A number outside the grid says how many buildings can be seen from that side, looking along the row or column: a building hides every shorter building behind it. Every square can be worked out with these five rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=SK.dec(w,s),P={type:'k',id,name,w,h:w,s,sol:p.sol,top:p.top,bottom:p.bottom,left:p.left,right:p.right,init:p.init,lock:p.init.map(v=>v?1:0),stars,cnt,rows:[],cols:[]};
    if(!cnt){const r=SK.rate(P);P.cnt=r.cnt;P.stars=stars||r.stars}return P},
  wrong:(P,G,i)=>!P.lock[i]&&((G[i]>0&&G[i]!==P.sol[i])||(G[i]<0&&((-G[i])&(1<<P.sol[i])))),
  mistake:(P,G,i)=>G[i]>0?`The square at ${cellName(P.w,i)} has ${G[i]}, which isn't its height`:`The square at ${cellName(P.w,i)} has its real height ruled out`,
  solved:(P,G)=>G.every((v,i)=>v===P.sol[i]),
  step(P,G){const s=SK.findStep(P,G.slice());if(!s)return null;const L=s.lines||[],h=s.hl||[];
    const title=L.length===1&&!h.length?`Look at ${(L[0][0]==='r'?'row ':'column ')+(L[0][1]+1)}`:h.length===1?`Look at ${cellName(P.w,h[0])}`:h.length===2?'Look at the two marked squares':L.length?`Look at ${(L[0][0]==='r'?'row ':'column ')+(L[0][1]+1)}`:'Look at the marked squares';
    return{lv:s.lv,cells:s.cells,text:s.text,lines:L,hl:h,title}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  render:(P,G,el,i,t,C)=>latinRender(P,G,el,i,t,C),
  decorate(P,G){const n=P.w,vis=a=>{let m=0,c=0;for(const x of a)if(x>m){m=x;c++}return c};
    for(let k=0;k<n;k++){const row=[],col=[];for(let j=0;j<n;j++){row.push(G[k*n+j]);col.push(G[j*n+k])}
     for(const[id,line,clue]of[['kl'+k,row,P.left[k]],['kr'+k,row.slice().reverse(),P.right[k]],['kt'+k,col,P.top[k]],['kb'+k,col.slice().reverse(),P.bottom[k]]]){
      const el=$(id);if(!el||!clue)continue;const full=line.every(x=>x>0);el.classList.toggle('done',full&&vis(line)===clue);el.classList.toggle('over',full&&vis(line)!==clue)}}},
  code:P=>`k/${P.w}x${P.w}.${P.stars}.${P.s}`},
 i:{name:'Islands',one:'islands puzzle',pack:'islands',sizes:[5,7,9,10],def:7,rules:IS.RULES,tools:['■ Sea','· Island'],words:['as sea','as island'],
  marks:'A dot marks a square to shade as sea, × a square that is island.',
  howto:'Shade the sea. Each number is an island of exactly that many squares, with one number in each island. Islands only touch at corners, all the sea joins up, and the sea never fills a 2 × 2 block.',
  note:'Tap or drag to shade sea. Long-press, right-click or switch to Island to put a dot on island squares.',
  intro:'Shade some squares as sea. Every number must end up in an island of exactly that many unshaded squares, and every island has exactly one number. Islands can touch each other only at corners. All the sea must be joined up into one piece, and it can never fill a 2 × 2 block. Every square can be worked out with these six rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=IS.dec(w,s),P={type:'i',id,name,w,h:w,s,sol:p.sol,num:p.num,init:p.init,lock:p.num.map(n=>n?1:0),stars,cnt,rows:[],cols:[]};
    if(!cnt){const r=IS.rate(P);P.cnt=r.cnt;P.stars=stars||r.stars}return P},
  wrong:(P,G,i)=>!P.lock[i]&&((G[i]===1&&!P.sol[i])||(G[i]===2&&P.sol[i])),
  solved:(P,G)=>P.sol.every((s,i)=>s?G[i]===1:G[i]!==1),
  step(P,G){const s=IS.findStep(P,G.slice());if(!s)return null;const h=s.hl||[];
    const title=h.length===1?(P.num[h[0]]?`Look at the ${P.num[h[0]]} at ${cellName(P.w,h[0])}`:`Look at ${cellName(P.w,h[0])}`):h.length?'Look at the marked squares':'Look at the whole grid';
    return{lv:s.lv,cells:s.cells,text:s.text,lines:[],hl:h,title}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  cellClass:(P,i)=>P.num[i]?'num':'',
  cellHTML:(P,i)=>P.num[i]?`<span>${P.num[i]}</span>`:'',
  decorate(P,G,els){const{list}=IS.islands(P,G);const st=new Map();
    for(const isl of list)for(const c of isl.nums)st.set(c,isl.nums.length>1||isl.cells.length>P.num[c]?'over':isl.cells.length===P.num[c]&&isl.cells.every(x=>IS.nb4(P,x).every(j=>G[j]!==0))?'done':'');
    const pool=new Set(),w=P.w;for(let r=0;r+1<P.h;r++)for(let c=0;c+1<w;c++){const b=[r*w+c,r*w+c+1,(r+1)*w+c,(r+1)*w+c+1];if(b.every(i=>G[i]===1))b.forEach(i=>pool.add(i))}
    els.forEach((el,i)=>{if(P.num[i]){const v=st.get(i)||'';el.classList.toggle('done',v==='done');el.classList.toggle('over',v==='over')}el.classList.toggle('pool',pool.has(i))})},
  code:P=>`i/${P.w}x${P.w}.${P.stars}.${P.s}`},
 h:{name:'Bridges',one:'bridges puzzle',pack:'bridges',sizes:[7,9,11],def:7,rules:BR.RULES,tools:null,svg:true,keep:true,
  marks:'Bridges to build are dashed in blue; × marks a place with no bridge.',
  howto:'Join the islands with bridges. Each number says how many bridges end at that island. Bridges run straight across the water, at most two between the same pair, never cross, and all the islands must join up.',
  note:'Tap the water between two islands to cycle no bridge, one bridge, two bridges. Long-press or right-click to mark a place with no bridge.',
  intro:'Join the islands with straight bridges, across or down. Each island\'s number is how many bridges end at it. Two islands can be joined by one bridge or two, but no more. Bridges can\'t cross each other or pass over an island, and in the end every island must be connected to every other. Every bridge can be worked out with these five rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=BR.dec(w,h,s);Object.assign(p,{type:'h',id,name,s,stars,cnt,init:new Array(p.br.length).fill(0),rows:[],cols:[]});
    if(!cnt){const r=BR.rate(p);p.cnt=r.cnt;p.stars=stars||r.stars}return p},
  wrong:(P,G,b)=>(G[b]===3&&P.sol[b]>0)||(G[b]>0&&G[b]<3&&G[b]>P.sol[b]),
  mistake:(P,G,b)=>{const B=P.br[b],I=P.isl[B.a],J=P.isl[B.b],nm=X=>`the ${X.n} at row ${X.r+1}, column ${X.c+1}`;return G[b]===3?`Between ${nm(I)} and ${nm(J)} is marked as having no bridge, but it needs one`:`Between ${nm(I)} and ${nm(J)} there are more bridges than there should be`},
  solved:(P,G)=>P.sol.every((v,b)=>(G[b]===3?0:G[b])===v),
  left:(P,G)=>{const n=P.isl.filter((_,k)=>BR.rem(P,G,k)>0).length;return`${n} island${n===1?' still needs':'s still need'} bridges.`},
  step(P,G){const s=BR.findStep(P,G.slice());if(!s)return null;const I=s.hlI||[],nm=X=>`the ${X.n} at row ${X.r+1}, column ${X.c+1}`;
    return{lv:s.lv,cells:s.cells,text:s.text,lines:[],hl:[],hlI:I,title:I.length===1?`Look at ${nm(P.isl[I[0]])}`:'Look at the two marked islands'}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  svgDraw(P,c){const cx=I=>I.c*c+c/2,cy=I=>I.r*c+c/2,o=c*0.11;let h=`<svg class="bsvg" viewBox="0 0 ${P.w*c} ${P.h*c}" width="${P.w*c}" height="${P.h*c}" style="font-size:${c*.42}px" role="img" aria-label="Bridges puzzle"><rect width="100%" height="100%" class="water"/>`;
    for(let r=0;r<P.h;r++)for(let k=0;k<P.w;k++)h+=`<circle cx="${k*c+c/2}" cy="${r*c+c/2}" r="1.4" class="dot"/>`;
    P.br.forEach((B,b)=>{const A=P.isl[B.a],Z=P.isl[B.b],x1=cx(A),y1=cy(A),x2=cx(Z),y2=cy(Z),dx=B.dir==='h'?0:o,dy=B.dir==='h'?o:0,mx=(x1+x2)/2,my=(y1+y2)/2;
      h+=`<g class="br" id="br${b}"><line class="one" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="two a" x1="${x1-dx}" y1="${y1-dy}" x2="${x2-dx}" y2="${y2-dy}"/><line class="two b" x1="${x1+dx}" y1="${y1+dy}" x2="${x2+dx}" y2="${y2+dy}"/><text class="no" x="${mx}" y="${my}">×</text></g>`});
    P.isl.forEach((I,k)=>{h+=`<g class="isl" id="is${k}"><circle cx="${cx(I)}" cy="${cy(I)}" r="${c*0.38}"/><text x="${cx(I)}" y="${cy(I)}">${I.n}</text></g>`});
    return h+'</svg>'},
  svgPaint(P,G,o){const pv=new Map((o.preview||[]).map(([b,v])=>[b,v]));
    P.br.forEach((B,b)=>{const el=$('br'+b);if(!el)return;let v=G[b];const t=pv.get(b);el.dataset.v=v;el.classList.toggle('pv',t!=null);if(t!=null)el.dataset.p=t;el.classList.toggle('bad',o.bad.has(b))});
    P.isl.forEach((I,k)=>{const el=$('is'+k),u=BR.rem(P,G,k);el.classList.toggle('done',u===0);el.classList.toggle('over',u<0);el.classList.toggle('hl',(o.hlI||[]).includes(k))})},
  svgTap(P,G,x,y,long){let best=-1,bd=.45;const r=.38;
    P.br.forEach((B,b)=>{const A=P.isl[B.a],Z=P.isl[B.b],ax=A.c+.5,ay=A.r+.5,zx=Z.c+.5,zy=Z.r+.5,L=Math.hypot(zx-ax,zy-ay);let t=((x-ax)*(zx-ax)+(y-ay)*(zy-ay))/(L*L);
      if(t<r/L||t>1-r/L)return;const d=Math.hypot(ax+t*(zx-ax)-x,ay+t*(zy-ay)-y);if(d<bd){bd=d;best=b}});
    if(best<0)return[];const v=G[best];return[[best,long?(v===3?0:3):(v===3?0:(v+1)%3)]]},
  code:P=>`h/${P.w}x${P.h}.${P.stars}.${P.s}`},
 y:{name:'Galaxies',one:'galaxies puzzle',pack:'galaxies',sizes:[5,7,10],def:7,rules:GX.RULES,tools:null,svg:true,keep:true,
  marks:'Squares to add are outlined in blue and tinted in the galaxy\'s colour.',
  howto:'Split the grid into galaxies, one around each dot. Every galaxy looks exactly the same when turned half a turn around its dot, and every square belongs to a galaxy.',
  note:'Tap a dot to pick its galaxy, then tap squares to add them; the mirror-image square comes too. Tap a square again, or long-press it, to take it out.',
  intro:'Divide the whole grid into galaxies, each containing exactly one dot. A galaxy must look exactly the same after half a turn around its dot, so every square in it has a mirror image on the opposite side of the dot. Dots can sit in a square, on the edge between two squares, or on a corner. Every square can be worked out with these five rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=GX.dec(w,h,s),r=GX.solve(p),P={type:'y',id,name,w,h,s,dots:p.dots,sol:r.g,stars,cnt,init:new Array(w*h).fill(0),rows:[],cols:[],sel:null};
    if(!cnt){const q=GX.rate(p);P.cnt=q.cnt;P.stars=stars||q.stars}return P},
  wrong:(P,G,i)=>G[i]>0&&G[i]!==P.sol[i],
  mistake:(P,G,i)=>`The square at ${cellName(P.w,i)} is in the wrong galaxy`,
  solved:(P,G)=>G.every((v,i)=>v===P.sol[i]),
  left:(P,G)=>{const n=G.filter(v=>!v).length;return`${n} square${n===1?'':'s'} still to place.`},
  step(P,G){const s=GX.findStep(P,G.slice());if(!s)return null;const h=s.hl||[];
    return{lv:s.lv,cells:s.cells,text:s.text,lines:[],hl:h,dot:s.dot,title:h.length===1?`Look at ${cellName(P.w,h[0])}`:'Look at the marked dot'}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  colour(k,alpha){const dark=matchMedia('(prefers-color-scheme: dark)').matches,hue=Math.round(k*137.508)%360;return dark?`hsla(${hue},45%,34%,${alpha||1})`:`hsla(${hue},75%,84%,${alpha||1})`},
  svgDraw(P,c){let h=`<svg class="gsvg" viewBox="0 0 ${P.w*c} ${P.h*c}" width="${P.w*c}" height="${P.h*c}" role="img" aria-label="Galaxies puzzle">`;
    for(let i=0;i<P.w*P.h;i++)h+=`<rect class="gc" id="gc${i}" x="${i%P.w*c}" y="${Math.floor(i/P.w)*c}" width="${c}" height="${c}"/>`;
    for(let i=0;i<P.w*P.h;i++){const x=i%P.w*c,y=Math.floor(i/P.w)*c;if(i%P.w<P.w-1)h+=`<line class="ew" id="er${i}" x1="${x+c}" y1="${y}" x2="${x+c}" y2="${y+c}"/>`;if(Math.floor(i/P.w)<P.h-1)h+=`<line class="ew" id="eb${i}" x1="${x}" y1="${y+c}" x2="${x+c}" y2="${y+c}"/>`}
    h+=`<rect class="frame" x="1" y="1" width="${P.w*c-2}" height="${P.h*c-2}"/>`;
    P.dots.forEach(([X,Y],k)=>{h+=`<circle class="gd" id="gd${k}" cx="${X*c/2}" cy="${Y*c/2}" r="${Math.max(6,c*.17)}"/>`});
    return h+'</svg>'},
  svgPaint(P,G,o){const pv=new Map((o.preview||[]).map(([i,v])=>[i,v])),hl=new Set(o.hl||[]),T=TYPES.y;
    for(let i=0;i<P.w*P.h;i++){const el=$('gc'+i);if(!el)return;const v=G[i],t=pv.get(i);
      el.style.fill=v?T.colour(v-1):t?T.colour(t-1,.45):'';el.classList.toggle('pv',t!=null);el.classList.toggle('bad',o.bad.has(i));el.classList.toggle('hl',hl.has(i));
      const R=$('er'+i),B=$('eb'+i);if(R)R.classList.toggle('wall',!!(v&&G[i+1]&&v!==G[i+1]));if(B)B.classList.toggle('wall',!!(v&&G[i+P.w]&&v!==G[i+P.w]))}
    P.dots.forEach((_,k)=>{const d=$('gd'+k);d.classList.toggle('sel',P.sel===k&&!o.solved);d.classList.toggle('hl',o.dot===k);d.style.fill=P.sel===k?T.colour(k):''})},
  svgTap(P,G,x,y,long){let near=-1,bd=.32;P.dots.forEach(([X,Y],k)=>{const d=Math.hypot(X/2-x,Y/2-y);if(d<bd){bd=d;near=k}});
    if(near>=0&&!long){P.sel=P.sel===near?null:near;paint();return[]}
    const c=Math.floor(x),r=Math.floor(y);if(c<0||c>=P.w||r<0||r>=P.h)return[];const i=r*P.w+c;
    const mir=k=>GX.mirror(P,i,k);
    if(long||(P.sel!=null&&G[i]===P.sel+1)){const k=G[i]-1;if(k<0)return[];const m=mir(k),out=[[i,0]];if(m>=0&&m!==i&&G[m]===k+1)out.push([m,0]);return out}
    if(P.sel==null){if(G[i]){P.sel=G[i]-1;paint();return[]}$('note').textContent='Tap a dot first to pick its galaxy, then tap squares to add them.';return[]}
    const k=P.sel,m=mir(k),out=[[i,k+1]];if(m>=0&&m!==i)out.push([m,k+1]);return out},
  code:P=>`y/${P.w}x${P.h}.${P.stars}.${P.s}`},
 o:{name:'Loop',one:'loop puzzle',pack:'loop',sizes:[5,7,10],def:7,rules:LP.RULES,tools:null,svg:true,keep:true,
  marks:'Lines to draw are dashed in blue; × marks a line that stays empty.',
  howto:'Draw one closed loop along the dotted lines. It never crosses or touches itself. A number says how many of its square\'s four sides the loop uses.',
  note:'Tap between two dots to draw or rub out a line. Long-press or right-click to mark a line that stays empty.',
  intro:'Join dots with lines to make a single closed loop that never branches, crosses or touches itself. A number in a square says how many of that square\'s four sides are part of the loop; squares without a number can have any number. Every line can be worked out with these five rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=LP.dec(w,h,s);Object.assign(p,{type:'o',id,name,s,stars,cnt,init:new Array(p.G.E).fill(0),rows:[],cols:[]});
    if(!cnt){const r=LP.rate(p);p.cnt=r.cnt;p.stars=stars||r.stars}return p},
  wrong:(P,G,e)=>(G[e]===1&&!P.sol[e])||(G[e]===2&&P.sol[e]),
  mistake:(P,G,e)=>`${(G[e]===1?'The line on ':'The cross on ')+LP.ename(P.G,e)} is wrong`,
  solved:(P,G)=>P.sol.every((v,e)=>(G[e]===1?1:0)===v),
  left:(P,G)=>{const n=P.num.filter((k,i)=>k>=0&&P.G.cellE[i].filter(e=>G[e]===1).length!==k).length;return n?`${n} number${n===1?' still needs':'s still need'} the right number of sides.`:'Every number has its sides; now make it one loop.'},
  step(P,G){const s=LP.findStep(P,G.slice());if(!s)return null;
    return{lv:s.lv,cells:s.cells,text:s.text,lines:[],hl:s.hl||[],hv:s.hv||[],he:s.he||[],title:s.hl&&s.hl.length?`Look at the ${P.num[s.hl[0]]} at ${cellName(P.w,s.hl[0])}`:s.hv&&s.hv.length?'Look at the marked dot':'Look at the marked line'}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  span:P=>({w:P.w+0.6,h:P.h+0.6,ox:0.3,oy:0.3}),
  svgDraw(P,c){const m=c*.3,G=P.G,X=v=>m+(v%(P.w+1))*c,Y=v=>m+Math.floor(v/(P.w+1))*c;let h=`<svg class="lsvg" viewBox="0 0 ${P.w*c+2*m} ${P.h*c+2*m}" width="${P.w*c+2*m}" height="${P.h*c+2*m}" style="font-size:${c*.5}px" role="img" aria-label="Loop puzzle"><rect width="100%" height="100%" class="bg"/>`;
    P.num.forEach((n,i)=>{const x=m+(i%P.w+.5)*c,y=m+(Math.floor(i/P.w)+.5)*c;h+=`<rect class="lc" id="lc${i}" x="${x-c/2}" y="${y-c/2}" width="${c}" height="${c}"/>`;if(n>=0)h+=`<text class="ln" id="ln${i}" x="${x}" y="${y}">${n}</text>`});
    for(let e=0;e<G.E;e++){const[a,b]=G.ends[e];h+=`<g class="le" id="le${e}"><line x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}"/><text x="${(X(a)+X(b))/2}" y="${(Y(a)+Y(b))/2}">×</text></g>`}
    for(let v=0;v<G.vertE.length;v++)h+=`<circle class="ld" id="ld${v}" cx="${X(v)}" cy="${Y(v)}" r="${Math.max(2.5,c*.07)}"/>`;
    return h+'</svg>'},
  svgPaint(P,G,o){const pv=new Map((o.preview||[]).map(([e,v])=>[e,v])),he=new Set(o.he||[]),hv=new Set(o.hv||[]),hl=new Set(o.hl||[]);
    for(let e=0;e<P.G.E;e++){const el=$('le'+e);if(!el)return;el.dataset.v=G[e];const t=pv.get(e);el.classList.toggle('pv',t!=null);if(t!=null)el.dataset.p=t;el.classList.toggle('bad',o.bad.has(e));el.classList.toggle('hl',he.has(e))}
    P.G.vertE.forEach((_,v)=>$('ld'+v)?.classList.toggle('hl',hv.has(v)));
    P.num.forEach((n,i)=>{$('lc'+i)?.classList.toggle('hl',hl.has(i));const t=$('ln'+i);if(!t)return;const l=P.G.cellE[i].filter(e=>G[e]===1).length;t.classList.toggle('done',l===n);t.classList.toggle('over',l>n)})},
  svgTap(P,G,x,y,long){let best=-1,bd=.36;const G0=P.G,vx=v=>v%(P.w+1),vy=v=>Math.floor(v/(P.w+1));
    for(let e=0;e<G0.E;e++){const[a,b]=G0.ends[e],ax=vx(a),ay=vy(a),bx=vx(b),by=vy(b),t=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2))),d=Math.hypot(ax+t*(bx-ax)-x,ay+t*(by-ay)-y);if(d<bd){bd=d;best=e}}
    if(best<0)return[];const v=G[best];return[[best,long?(v===2?0:2):(v===1?0:1)]]},
  code:P=>`o/${P.w}x${P.h}.${P.stars}.${P.s}`},
 q:{name:'Inequality',one:'inequality puzzle',pack:'ineq',sizes:[4,5,6],def:5,rules:IQ.RULES,tools:null,pad:true,ineq:true,keep:true,word:'number',
  marks:'New numbers are shown faintly; numbers to rule out are struck through.',
  howto:'Fill the grid with 1 to n so every row and column has each number once. A < or > sign between two squares points to the smaller one.',
  note:'Tap a square, then a number. Use Rule out to strike a number off a square. Bold numbers are given.',
  intro:'Fill the grid with the numbers 1 to n so that every row and every column has each number exactly once. Where there is a sign between two squares, it points to the smaller number: the narrow end of < or > (or of ∧ and ∨ between rows) is always on the smaller side. Every square can be worked out with these five rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=IQ.dec(w,s),P={type:'q',id,name,w,h:w,s,sol:p.sol,hr:p.hr,vr:p.vr,init:p.init,lock:p.init.map(v=>v?1:0),stars,cnt,rows:[],cols:[]};
    if(!cnt){const r=IQ.rate(P);P.cnt=r.cnt;P.stars=stars||r.stars}return P},
  wrong:latinWrong,mistake:latinMistake('number'),solved:latinSolved,step:latinStep(IQ),
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  render:(P,G,el,i,t,C)=>latinRender(P,G,el,i,t,C),
  code:P=>`q/${P.w}x${P.w}.${P.stars}.${P.s}`},
 m:{name:'Cage maths',one:'cage maths puzzle',pack:'cage',sizes:[4,5,6],def:5,rules:CG.RULES,tools:null,pad:true,keep:true,word:'number',
  marks:'New numbers are shown faintly; numbers to rule out are struck through.',
  howto:'Fill the grid with 1 to n so every row and column has each number once. The numbers in each outlined cage make its target with the sum shown: + add, − take away, × multiply, ÷ divide.',
  note:'Tap a square, then a number. Use Rule out to strike a number off a square.',
  intro:'Fill the grid with the numbers 1 to n so that every row and every column has each number exactly once. Each cage (outlined in bold) shows a target and an operation. Its numbers must make the target: added (+), multiplied (×), or, for two-square cages, the bigger minus the smaller (−) or the bigger divided by the smaller (÷). A cage of one square just holds its number. A number can repeat inside a cage as long as it isn\'t twice in a row or column. Every square can be worked out with these four rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=CG.dec(w,s),lab=new Array(w*w).fill('');p.cages.forEach(c=>{lab[Math.min(...c.cells)]=CG.label(c)});
    const P={type:'m',id,name,w,h:w,s,sol:p.sol,cages:p.cages,of:p.of,reg:p.of,lab,level:p.level,init:p.init,lock:p.init.map(v=>v?1:0),stars:stars||p.level,cnt,rows:[],cols:[]};
    if(!cnt){const r=CG.rate(P);P.cnt=r.cnt}return P},
  wrong:latinWrong,mistake:latinMistake('number'),solved:latinSolved,step:latinStep(CG),
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  render:(P,G,el,i,t,C)=>latinRender(P,G,el,i,t,C,P.lab[i]?`<i class="cl">${P.lab[i]}</i>`:''),
  code:P=>`m/${P.w}x${P.w}.${P.stars}.${P.s}`},
 r:{name:'Rectangles',one:'rectangles puzzle',pack:'rect',sizes:[5,7,9,12],def:7,rules:RC.RULES,tools:null,svg:true,keep:true,
  marks:'Squares to add are tinted in the rectangle\'s colour and outlined in blue.',
  howto:'Split the grid into rectangles (squares count too). Each rectangle has exactly one number in it, and that number is how many squares it covers.',
  note:'Drag from one corner to the opposite corner to draw a rectangle round a number. Tap a rectangle, or long-press it, to rub it out.',
  intro:'Divide the whole grid into rectangles; a square is a rectangle too. Every rectangle contains exactly one number, and the number says how many squares the rectangle covers. Every square can be worked out with these five rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=RC.dec(w,h,s),r=RC.solve(p),P={type:'r',id,name,w,h,s,num:p.num,nums:p.nums,sol:r.g,stars,cnt,init:new Array(w*h).fill(0),rows:[],cols:[]};
    if(!cnt){const q=RC.rate(p);P.cnt=q.cnt;P.stars=stars||q.stars}return P},
  wrong:(P,G,i)=>G[i]>0&&G[i]!==P.sol[i],
  mistake:(P,G,i)=>`The square at ${cellName(P.w,i)} is in the wrong rectangle`,
  solved:(P,G)=>G.every((v,i)=>v===P.sol[i]),
  left:(P,G)=>{const n=G.filter(v=>!v).length;return`${n} square${n===1?'':'s'} still to cover.`},
  step(P,G){const s=RC.findStep(P,G.slice());if(!s)return null;const h=s.hl||[];
    return{lv:s.lv,cells:s.cells,text:s.text,lines:[],hl:h,title:h.length===1&&P.num[h[0]]?`Look at the ${P.num[h[0]]} at ${cellName(P.w,h[0])}`:h.length===1?`Look at ${cellName(P.w,h[0])}`:'Look at the marked squares'}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  svgDraw(P,c){let h=`<svg class="gsvg rsvg" viewBox="0 0 ${P.w*c} ${P.h*c}" width="${P.w*c}" height="${P.h*c}" style="font-size:${c*.48}px" role="img" aria-label="Rectangles puzzle">`;
    for(let i=0;i<P.w*P.h;i++)h+=`<rect class="gc" id="gc${i}" x="${i%P.w*c}" y="${Math.floor(i/P.w)*c}" width="${c}" height="${c}"/>`;
    for(let i=0;i<P.w*P.h;i++){const x=i%P.w*c,y=Math.floor(i/P.w)*c;if(i%P.w<P.w-1)h+=`<line class="ew" id="er${i}" x1="${x+c}" y1="${y}" x2="${x+c}" y2="${y+c}"/>`;if(Math.floor(i/P.w)<P.h-1)h+=`<line class="ew" id="eb${i}" x1="${x}" y1="${y+c}" x2="${x+c}" y2="${y+c}"/>`}
    h+=`<rect class="frame" x="1" y="1" width="${P.w*c-2}" height="${P.h*c-2}"/>`;
    P.nums.forEach(({i,n},k)=>{h+=`<text class="rn" id="rn${k}" x="${(i%P.w+.5)*c}" y="${(Math.floor(i/P.w)+.5)*c}">${n}</text>`});
    return h+'</svg>'},
  svgPaint(P,G,o){const pv=new Map((o.preview||[]).map(([i,v])=>[i,v])),hl=new Set(o.hl||[]),Y=TYPES.y,cnt=new Map();G.forEach(v=>{if(v)cnt.set(v,(cnt.get(v)||0)+1)});
    for(let i=0;i<P.w*P.h;i++){const el=$('gc'+i);if(!el)return;const v=G[i],t=pv.get(i);
      el.style.fill=v?Y.colour(v-1):t?Y.colour(t-1,.45):'';el.classList.toggle('pv',t!=null);el.classList.toggle('bad',o.bad.has(i));el.classList.toggle('hl',hl.has(i));
      const R=$('er'+i),B=$('eb'+i);if(R)R.classList.toggle('wall',(v||G[i+1])&&v!==G[i+1]);if(B)B.classList.toggle('wall',(v||G[i+P.w])&&v!==G[i+P.w])}
    P.nums.forEach(({n},k)=>{const t=$('rn'+k);if(!t)return;const c=cnt.get(k+1)||0;t.classList.toggle('done',c===n);t.classList.toggle('over',c>n)})},
  box(P,a,b){const w=P.w,r0=Math.min(Math.floor(a/w),Math.floor(b/w)),r1=Math.max(Math.floor(a/w),Math.floor(b/w)),c0=Math.min(a%w,b%w),c1=Math.max(a%w,b%w),o=[];for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)o.push(r*w+c);return o},
  svgBox(P,G,a,b){const cells=this.box(P,a,b),ks=P.nums.map((x,k)=>k).filter(k=>cells.includes(P.nums[k].i));
    if(ks.length>1)return[];if(!ks.length)return cells.filter(i=>G[i]).map(i=>[i,0]);const k=ks[0]+1,set=new Set(cells),out=[];
    G.forEach((v,i)=>{if(v===k&&!set.has(i))out.push([i,0])});for(const i of cells)if(G[i]!==k)out.push([i,k]);return out},
  svgTap(P,G,x,y){const c=Math.floor(x),r=Math.floor(y);if(c<0||c>=P.w||r<0||r>=P.h)return[];const i=r*P.w+c;
    if(G[i]){const v=G[i];return G.map((g,j)=>g===v?[j,0]:null).filter(Boolean)}
    if(P.num[i]===1)return[[i,P.nums.findIndex(x=>x.i===i)+1]];
    $('note').textContent='Drag from one corner of a rectangle to the opposite corner to draw it.';return[]},
  code:P=>`r/${P.w}x${P.h}.${P.stars}.${P.s}`},
 x:{name:'Cross sums',one:'cross sums puzzle',pack:'cross',sizes:[6,8,10],def:8,rules:XS.RULES,tools:null,pad:true,keep:true,word:'number',
  marks:'New numbers are shown faintly; numbers to rule out are struck through.',
  howto:'Write 1 to 9 in the white squares. Each run of white squares, across or down, adds up to the total in the dark square at its start (across totals at the top right, down totals at the bottom left), and no number is used twice in a run.',
  note:'Tap a square, then a number. Use Rule out to strike a number off a square. Bold numbers are given.',
  intro:'Fill every white square with a number from 1 to 9. A run is a line of white squares across or down; the dark square at its start shows its total (the across total in the top-right corner, the down total in the bottom-left). The numbers in a run must add up to its total, and a run never uses the same number twice. A few squares may be given to start you off. Every square can be worked out with these five rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=XS.dec(w,h,s),r=XS.solve(p),P={type:'x',id,name,w,h,s,n:9,blk:p.blk,ac:p.ac,dn:p.dn,sol:r.g.map((v,i)=>p.blk[i]?0:v),init:p.init,lock:p.blk.map((b,i)=>b||p.init[i]?1:0),stars,cnt,rows:[],cols:[]};
    if(!cnt){const q=XS.rate(p);P.cnt=q.cnt;P.stars=stars||q.stars}return P},
  wrong:latinWrong,mistake:latinMistake('number'),solved:(P,G)=>G.every((v,i)=>P.blk[i]||v===P.sol[i]),
  step(P,G){const s=XS.findStep(P,G.slice());if(!s)return null;const h=s.hl||[];
    return{lv:s.lv,cells:s.cells,text:s.text,lines:[],hl:h,title:h.length===1?`Look at ${cellName(P.w,h[0])}`:'Look at the marked run'}},
  left:(P,G)=>{const n=G.filter((v,i)=>!P.blk[i]&&v<=0).length;return`${n} square${n===1?'':'s'} still to fill.`},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  cands:(P,G)=>XS.cands(P,G),
  cellClass:(P,i)=>P.blk[i]?'blk':P.init[i]?'given':'',
  render(P,G,el,i,t,C){if(!P.blk[i])return latinRender(P,G,el,i,t,C);
    const st=k=>{const r=XS.runs(P).find(x=>x.clue===i&&x.dir===k);if(!r)return'';const v=r.cells.map(j=>G[j]);if(v.some(x=>x<=0))return'';return v.reduce((a,b)=>a+b,0)===r.sum&&new Set(v).size===v.length?'done':'over'};
    el.innerHTML=(P.ac[i]?`<i class="xa ${st('a')}">${P.ac[i]}</i>`:'')+(P.dn[i]?`<i class="xd ${st('d')}">${P.dn[i]}</i>`:'')+(P.ac[i]||P.dn[i]?'<svg class="xdiag" viewBox="0 0 10 10" preserveAspectRatio="none"><line x1="0" y1="0" x2="10" y2="10"/></svg>':'')},
  code:P=>`x/${P.w}x${P.h}.${P.stars}.${P.s}`},
 u:{name:'Lights out',one:'lights out puzzle',pack:'lights',sizes:[4,5,6,7,8],def:5,rules:LO.RULES,tools:null,toggle:true,keep:true,
  marks:'The squares to press are outlined in blue.',
  howto:'Pressing a square switches it and the squares right beside it (left, right, above and below) from on to off, or off to on. Switch every light off.',
  note:'Tap a square to press it. A small dot shows squares you have pressed; pressing one again undoes it.',
  intro:'Each square is a light. Pressing a square switches it and its neighbours to the left, right, above and below: lights that were on go off, and lights that were off come on. Switch every light off. The order of presses never matters, and pressing a square twice is the same as not pressing it, so the puzzle is really about which squares to press. These two rules always get you there.',
  build(id,name,w,h,s,stars,cnt){const p=LO.dec(w,h,s),r=LO.rate(p),P={type:'u',id,name,w,h:w,s,on:p.on,sol:r.sol,init:new Array(w*w).fill(0),stars:stars||r.stars,cnt:cnt||r.cnt,presses:r.presses,rows:[],cols:[]};return P},
  wrong:()=>false,
  solved:(P,G)=>!LO.lights(P,G).includes(1),
  left:(P,G)=>{const n=LO.lights(P,G).filter(x=>x).length;return`${n} light${n===1?' is':'s are'} still on. It can be done in ${P.presses} presses.`},
  step(P,G){const s=LO.findStep(P,G.slice());if(!s)return null;return{lv:s.lv,cells:s.cells,text:s.text,lines:s.lines,hl:s.hl,title:s.lv===1?`Look at row ${s.lines[0][1]+1}`:'Look at the bottom row'}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  decorate(P,G,els){const L=LO.lights(P,G);els.forEach((el,i)=>el.classList.toggle('lit',!!L[i]))},
  code:P=>`u/${P.w}x${P.w}.${P.stars}.${P.s}`},
 v:{dims:(w,h)=>`${w} pegs, ${h} colours`,name:'Code breaker',one:'code breaker puzzle',pack:'code',sizes:[4,5],def:4,rules:CB.RULES,tools:null,svg:true,keep:true,
  marks:'Crosses to add are dashed in blue.',
  howto:'Find the secret code: a row of pegs, each a different colour. Each clue is a guess with its score: a black peg for every colour in the right place, a white peg for every colour in the code but in the wrong place. The pegs don\'t say which colours they belong to.',
  note:'Use the grid below the clues for notes: each column is a position, each row a colour. Tap a square to cross it out, tap again to mark that colour as the answer, and again to clear it.',
  intro:'The code is a row of pegs, each a different colour. Every clue is a guess and its score: one black peg for each colour that is right and in the right place, one white peg for each colour that is in the code but somewhere else. The score doesn\'t say which pegs earned it. Exactly one code fits every clue. Use the grid of positions and colours to cross out what can\'t be and mark what must be. These six rules always find it, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=CB.dec(w,h,s),r=CB.solve(p),P={type:'v',id,name,w,h,s,clues:p.clues,code:r.code,sol:r.g.map(v=>v===1?1:2),stars,cnt,init:new Array(w*h).fill(0),rows:[],cols:[]};
    if(!cnt){const q=CB.rate(p);P.cnt=q.cnt;P.stars=stars||q.stars}return P},
  wrong:(P,G,i)=>(G[i]===1&&P.sol[i]!==1)||(G[i]===2&&P.sol[i]===1),
  mistake:(P,G,i)=>{const c=Math.floor(i/P.w),k=i%P.w;return G[i]===1?`Position ${k+1} is marked ${CB.NAMES[c]}, but it isn't`:`${CB.NAMES[c][0].toUpperCase()+CB.NAMES[c].slice(1)} is crossed out for position ${k+1}, but that's where it goes`},
  solved:(P,G)=>P.code.every((c,k)=>G[c*P.w+k]===1)&&G.every((v,i)=>v!==1||P.sol[i]===1),
  left:(P,G)=>{const n=P.code.filter((c,k)=>G[c*P.w+k]!==1).length;return`${n} position${n===1?'':'s'} still to find.`},
  step(P,G){const s=CB.findStep(P,G.slice());if(!s)return null;const I=s.hlI||[];
    return{lv:s.lv,cells:s.cells,text:s.text,lines:[],hl:s.hl||[],hlI:I,title:I.length===1?`Look at clue ${I[0]+1}`:I.length===2?`Look at clues ${I[0]+1} and ${I[1]+1}`:I.length?'Look at all the clues':'Look at the notes grid'}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  hex:['#e53935','#1e63d6','#2e9e44','#f2c200','#f57c00','#8e44ad','#e75ea6','#1aa39a'],
  geo(P){const m=P.clues.length,top=m*1.05+0.25+1.1+0.35;return{L:1.1,top,W:1.1+P.w+2.1,H:top+P.h}},
  span(P){const g=this.geo(P);return{w:g.W,h:g.H,ox:g.L,oy:g.top}},
  svgDraw(P,c){const T0=TYPES.v,g=T0.geo(P),X=u=>u*c;let h=`<svg class="csvg" viewBox="0 0 ${X(g.W)} ${X(g.H)}" width="${X(g.W)}" height="${X(g.H)}" style="font-size:${c*.36}px" role="img" aria-label="Code breaker puzzle">`;
    P.clues.forEach((C,k)=>{const y=k*1.05;h+=`<g class="cg" id="cg${k}"><rect class="crow" x="${X(.1)}" y="${X(y)}" width="${X(g.W-.2)}" height="${X(.95)}" rx="${c*.2}"/><text class="cnum" x="${X(.55)}" y="${X(y+.48)}">${k+1}</text>`;
      C.g.forEach((col,j)=>{h+=`<circle cx="${X(g.L+j+.5)}" cy="${X(y+.48)}" r="${c*.32}" fill="${T0.hex[col]}" class="peg"/>`});
      const sc=[...Array(C.b).fill('b'),...Array(C.w).fill('w')],x0=g.L+P.w+.25;for(let q=0;q<P.w;q++){const cx=x0+(q%3)*.55+.27,cy=y+(q<3?.27:.7);h+=`<circle cx="${X(cx)}" cy="${X(cy)}" r="${c*.15}" class="sc ${sc[q]||'e'}"/>`}h+='</g>'});
    const ay=P.clues.length*1.05+.25;h+=`<text class="clab" x="${X(.55)}" y="${X(ay+.55)}">?</text>`;
    for(let j=0;j<P.w;j++)h+=`<circle class="ans" id="ans${j}" cx="${X(g.L+j+.5)}" cy="${X(ay+.55)}" r="${c*.36}"/><text class="pnum" x="${X(g.L+j+.5)}" y="${X(ay+.55)}" id="ant${j}">${j+1}</text>`;
    for(let r=0;r<P.h;r++){const y=g.top+r;h+=`<circle cx="${X(.55)}" cy="${X(y+.5)}" r="${c*.3}" fill="${T0.hex[r]}" class="peg"/>`;
      for(let j=0;j<P.w;j++){const i=r*P.w+j;h+=`<g class="cn" id="cn${i}"><rect x="${X(g.L+j)+1}" y="${X(y)+1}" width="${c-2}" height="${c-2}" rx="4"/><circle cx="${X(g.L+j+.5)}" cy="${X(y+.5)}" r="${c*.26}" fill="${T0.hex[r]}"/><text x="${X(g.L+j+.5)}" y="${X(y+.5)}">×</text></g>`}}
    return h+'</svg>'},
  svgPaint(P,G,o){const pv=new Map((o.preview||[]).map(([i,v])=>[i,v])),hl=new Set(o.hl||[]),hi=new Set(o.hlI||[]),T0=TYPES.v;
    for(let i=0;i<P.w*P.h;i++){const el=$('cn'+i);if(!el)return;el.dataset.v=G[i];const t=pv.get(i);el.classList.toggle('pv',t!=null);if(t!=null)el.dataset.p=t;el.classList.toggle('bad',o.bad.has(i));el.classList.toggle('hl',hl.has(i))}
    P.clues.forEach((_,k)=>$('cg'+k)?.classList.toggle('hl',hi.has(k)));
    for(let j=0;j<P.w;j++){let c=-1;for(let r=0;r<P.h;r++)if(G[r*P.w+j]===1)c=r;const a=$('ans'+j);if(a){a.style.fill=c>=0?T0.hex[c]:'';a.classList.toggle('set',c>=0)}$('ant'+j)?.classList.toggle('set',c>=0)}},
  svgTap(P,G,x,y,long){const c=Math.floor(x),r=Math.floor(y);if(c<0||c>=P.w||r<0||r>=P.h)return[];const i=r*P.w+c,v=G[i];return[[i,long?(v===1?0:1):v===0?2:v===2?1:0]]},
  code:P=>`v/${P.w}x${P.h}.${P.stars}.${P.s}`},
 w:{name:'Kriss Kross',one:'kriss kross puzzle',pack:'words',sizes:[7,9,11,13],def:9,rules:WF.RULES,tools:null,svg:true,keep:true,
  marks:'Letters to write in are shown faintly in blue.',
  howto:'Fit every word in the list into the grid, one letter in each square, reading across or down. Where words cross they share a letter. Every word is used once.',
  note:'Tap a space in the grid (tap again to switch between across and down), then tap a word in the list to write it in. Or tap the word first. Long-press a space to rub its word out.',
  intro:'Every word in the list goes into the grid exactly once, across or down, one letter to a square. Words that cross share the letter in that square. There is only one way to fit them all, and it can be worked out without guessing using these four rules. Hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=WF.dec(w,h,s);Object.assign(p,{type:'w',id,name,s,stars,cnt,code:p.sol.map(x=>x?WF.code(x):0),init:new Array(w*h).fill(0),rows:[],cols:[],selS:null,selW:null});
    if(!cnt){const q=WF.rate(p);p.cnt=q.cnt;p.stars=stars||q.stars}return p},
  doneG:P=>P.code.slice(),
  wrong:(P,G,i)=>G[i]>0&&G[i]!==P.code[i],
  mistake:(P,G,i)=>`The ${WF.letter(G[i]).toUpperCase()} at ${cellName(P.w,i)} is wrong`,
  solved:(P,G)=>P.code.every((v,i)=>!v||G[i]===v),
  left:(P,G)=>{const n=TYPES.w.used(P,G).filter(x=>!x).length;return`${n} word${n===1?'':'s'} still to place.`},
  step(P,G){const s=WF.findStep(P,G.slice());if(!s)return null;return{lv:s.lv,cells:s.cells,text:s.text,lines:[],hl:s.hl||[],title:'Look at the marked space'}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  /* which words in the list are already in the grid */
  used(P,G){const S=WF.slots(P),u=P.words.map(()=>false);for(const sl of S){const t=sl.cells.map(i=>G[i]?WF.letter(G[i]):'.').join('');if(t.includes('.'))continue;const j=P.words.findIndex((x,k)=>x===t&&!u[k]);if(j>=0)u[j]=true}return u},
  list(P){if(P._lay)return P._lay;const W=Math.max(P.w,7),items=[];let y=P.h+.5,len=0,x=0;
    P.words.forEach((wd,k)=>{if(wd.length!==len){len=wd.length;if(x>0)y+=.8;y+=.15;items.push({head:`${len} letters`,x:0,y});y+=.6;x=0}const bw=wd.length*.38+.5;if(x+bw>W){x=0;y+=.8}items.push({k,wd,x,y,bw});x+=bw+.2});
    return P._lay={W,H:y+1,items}},
  span(P){const l=this.list(P);return{w:l.W,h:l.H,ox:0,oy:0}},
  svgDraw(P,c){const l=TYPES.w.list(P),X=u=>u*c;let h=`<svg class="wsvg" viewBox="0 0 ${X(l.W)} ${X(l.H)}" width="${X(l.W)}" height="${X(l.H)}" style="font-size:${c*.5}px" role="img" aria-label="Kriss Kross puzzle">`;
    for(let i=0;i<P.w*P.h;i++)if(P.sol[i])h+=`<g class="wc" id="wc${i}"><rect x="${X(i%P.w)+1}" y="${X(Math.floor(i/P.w))+1}" width="${c-2}" height="${c-2}" rx="3"/><text x="${X(i%P.w+.5)}" y="${X(Math.floor(i/P.w)+.54)}"></text></g>`;
    for(const it of l.items){if(it.head){h+=`<text class="wh" x="0" y="${X(it.y+.3)}">${it.head}</text>`;continue}
      h+=`<g class="ww" id="ww${it.k}"><rect x="${X(it.x)}" y="${X(it.y)}" width="${X(it.bw)}" height="${X(.66)}" rx="${c*.15}"/><text x="${X(it.x+it.bw/2)}" y="${X(it.y+.35)}">${it.wd.toUpperCase()}</text></g>`}
    return h+'</svg>'},
  svgPaint(P,G,o){const pv=new Map((o.preview||[]).map(([i,v])=>[i,v])),hl=new Set(o.hl||[]),S=WF.slots(P),sel=P.selS!=null&&!o.solved?new Set(S[P.selS].cells):new Set();
    for(let i=0;i<P.w*P.h;i++){const el=$('wc'+i);if(!el)continue;const t=pv.get(i),v=G[i];el.querySelector('text').textContent=v?WF.letter(v).toUpperCase():t?WF.letter(t).toUpperCase():'';
      el.classList.toggle('pv',t!=null&&!v);el.classList.toggle('bad',o.bad.has(i));el.classList.toggle('hl',hl.has(i));el.classList.toggle('sel',sel.has(i))}
    const u=TYPES.w.used(P,G);P.words.forEach((_,k)=>{const el=$('ww'+k);if(!el)return;el.classList.toggle('used',u[k]);el.classList.toggle('sel',P.selW===k&&!o.solved)})},
  fit(P,G,sl,wd){if(wd.length!==sl.len)return`${wd.toUpperCase()} has ${wd.length} letters, but that space has ${sl.len}.`;
    for(let x=0;x<sl.len;x++){const v=G[sl.cells[x]];if(v&&WF.letter(v)!==wd[x])return`${wd.toUpperCase()} doesn't fit there: letter ${x+1} would be ${wd[x].toUpperCase()}, but the square already has ${WF.letter(v).toUpperCase()}. Long-press the crossing word to rub it out first.`}return''},
  placeIn(P,G,k,wd){const S=WF.slots(P),sl=S[k],err=this.fit(P,G,sl,wd);if(err){$('note').textContent=err;return[]}$('note').textContent=this.note;P.selW=null;
    return sl.cells.map((i,x)=>[i,WF.code(wd[x])]).filter(([i,v])=>G[i]!==v)},
  svgTap(P,G,x,y,long){const T0=TYPES.w,S=WF.slots(P);
    if(y>=P.h){const l=T0.list(P),it=l.items.find(t=>!t.head&&x>=t.x&&x<=t.x+t.bw&&y>=t.y&&y<=t.y+.66);if(!it)return[];
      if(P.selS!=null&&S[P.selS].len===it.wd.length){const ch=T0.placeIn(P,G,P.selS,it.wd);if(ch.length)P.selS=null;return ch}
      P.selW=P.selW===it.k?null:it.k;if(P.selS!=null&&P.selW!=null)P.selS=null;paint();return[]}
    const c=Math.floor(x),r=Math.floor(y);if(c<0||c>=P.w||r<0)return[];const i=r*P.w+c;if(!P.sol[i])return[];
    const mine=S.map((s,k)=>s.cells.includes(i)?k:-1).filter(k=>k>=0);if(!mine.length)return[];
    if(long){const k=mine.includes(P.selS)?P.selS:mine[0],full=new Set();S.forEach((s,j)=>{if(j!==k&&s.cells.every(q=>G[q]))s.cells.forEach(q=>full.add(q))});return S[k].cells.filter(q=>G[q]&&!full.has(q)).map(q=>[q,0])}
    if(P.selW!=null){const wd=P.words[P.selW],fits=mine.filter(k=>S[k].len===wd.length);if(fits.length){const k=fits.includes(P.selS)?P.selS:fits[0];P.selS=null;return T0.placeIn(P,G,k,wd)}
      $('note').textContent=`${wd.toUpperCase()} has ${wd.length} letters; no ${wd.length}-letter space goes through that square.`;return[]}
    P.selS=mine.length>1&&P.selS===mine[0]?mine[1]:mine.includes(P.selS)&&mine.length===1?null:mine[0];paint();return[]},
  code:P=>`w/${P.w}x${P.h}.${P.stars}.${P.s}`},
 f:{name:'Colour link',one:'colour link puzzle',pack:'flow',sizes:[5,6,7,8],def:6,rules:FL.RULES,tools:null,svg:true,keep:true,
  marks:'Links to make are dashed in blue; × marks squares that aren\'t joined.',
  howto:'Join each pair of matching coloured dots with a path. Paths go across and down through the squares, never cross or branch, and between them they fill every square.',
  note:'Drag from a dot or the end of a path to draw; drag back over it to rub out. Tap between two squares to join or unjoin them, or long-press to mark them as not joined.',
  intro:'Join every pair of matching coloured dots with a path. A path moves from square to square across or down (never diagonally), and paths can\'t cross, branch or share a square. When the puzzle is finished every square is part of a path. Every link can be worked out with these four rules, and hints always use the easiest one that finds something.',
  build(id,name,w,h,s,stars,cnt){const p=FL.dec(w,h,s);Object.assign(p,{type:'f',id,name,s,stars,cnt,init:new Array(p.G.E).fill(0),rows:[],cols:[]});
    if(!cnt){const r=FL.rate(p);p.cnt=r.cnt;p.stars=stars||r.stars}return p},
  wrong:(P,G,e)=>(G[e]===1&&!P.sol[e])||(G[e]===2&&P.sol[e]),
  mistake:(P,G,e)=>{const[a,b]=P.G.ends[e];return`The squares at ${cellName(P.w,a)} and ${cellName(P.w,b)} ${G[e]===1?"are joined but shouldn't be":"are marked as not joined, but they should be"}`},
  solved:(P,G)=>P.sol.every((v,e)=>(G[e]===1?1:0)===v),
  left:(P,G)=>{let n=0;for(let i=0;i<P.w*P.h;i++)if(P.G.cellE[i].filter(e=>G[e]===1).length!==(P.dot[i]?1:2))n++;return`${n} square${n===1?' still needs':'s still need'} a path through ${n===1?'it':'them'}.`},
  step(P,G){const s=FL.findStep(P,G.slice());if(!s)return null;const h=s.hl||[];return{lv:s.lv,cells:s.cells,text:s.text,lines:[],hl:h,title:h.length===1?`Look at ${cellName(P.w,h[0])}`:'Look at the two marked squares'}},
  lineState:()=>'',clue:()=>'',clueCount:()=>0,rowClueW:()=>0,
  hex:['#e53935','#1e63d6','#2e9e44','#f2c200','#f57c00','#8e44ad','#e75ea6','#1aa39a','#8d5a3b','#7b8794','#9ccc22','#2c3e8f','#8e1b3a','#8a8a1f'],
  colour(k){return this.hex[k]||`hsl(${Math.round(k*137.5)%360},65%,48%)`},
  svgDraw(P,c){const X=i=>(i%P.w+.5)*c,Y=i=>(Math.floor(i/P.w)+.5)*c,T0=TYPES.f;let h=`<svg class="fsvg" viewBox="0 0 ${P.w*c} ${P.h*c}" width="${P.w*c}" height="${P.h*c}" style="font-size:${c*.42}px" role="img" aria-label="Colour link puzzle"><rect width="100%" height="100%" class="bg"/>`;
    for(let i=0;i<P.w*P.h;i++)h+=`<rect class="fc" id="fc${i}" x="${i%P.w*c+1}" y="${Math.floor(i/P.w)*c+1}" width="${c-2}" height="${c-2}" rx="4"/>`;
    P.G.ends.forEach(([a,b],e)=>{h+=`<g class="fe" id="fe${e}"><line x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}" style="stroke-width:${c*.32}px"/><text x="${(X(a)+X(b))/2}" y="${(Y(a)+Y(b))/2}">×</text></g>`});
    P.dot.forEach((k,i)=>{if(k)h+=`<circle class="fd" cx="${X(i)}" cy="${Y(i)}" r="${c*.32}" fill="${T0.colour(k-1)}"/>`});
    return h+'</svg>'},
  svgPaint(P,G,o){const{f,col}=FL.pieces(P,G),pv=new Map((o.preview||[]).map(([e,v])=>[e,v])),hl=new Set(o.hl||[]),T0=TYPES.f;
    P.G.ends.forEach(([a],e)=>{const el=$('fe'+e);if(!el)return;el.dataset.v=G[e];const t=pv.get(e);el.classList.toggle('pv',t!=null);if(t!=null)el.dataset.p=t;el.classList.toggle('bad',o.bad.has(e));
      const cs=col.get(f(a));el.querySelector('line').style.stroke=G[e]===1&&!o.bad.has(e)?(cs?T0.colour([...cs][0]-1):'var(--muted)'):''});
    for(let i=0;i<P.w*P.h;i++){const r=$('fc'+i);if(!r)return;const cs=col.get(f(i));r.style.fill=cs&&(P.G.cellE[i].some(e=>G[e]===1)||P.dot[i])?T0.colour([...cs][0]-1):'';r.classList.toggle('tint',!!cs);r.classList.toggle('hl',hl.has(i))}},
  link(P,a,b){const lo=Math.min(a,b),hi=Math.max(a,b);return hi-lo===1?Math.floor(lo/P.w)*(P.w-1)+lo%P.w:P.G.A+lo},
  svgTap(P,G,x,y,long){let best=-1,bd=.38;P.G.ends.forEach(([a,b],e)=>{const ax=a%P.w+.5,ay=Math.floor(a/P.w)+.5,bx=b%P.w+.5,by=Math.floor(b/P.w)+.5,d=Math.hypot((ax+bx)/2-x,(ay+by)/2-y);if(d<bd){bd=d;best=e}});
    if(best<0)return[];const v=G[best];return[[best,long?(v===2?0:2):(v===1?0:1)]]},
  svgDrag(P,G,a,b){const e=this.link(P,a,b);return[[e,G[e]===1?0:1]]},
  code:P=>`f/${P.w}x${P.h}.${P.stars}.${P.s}`}
};
const GEN={n:NG,t:TN,s:SB,b:BN,l:LU,k:SK,i:IS,h:BR,y:GX,o:LP,q:IQ,m:CG,f:FL,r:RC,x:XS,u:LO,v:CB,w:WF};
const TYPE=k=>TYPES[k]||TYPES.n;
/* ---------- puzzles ---------- */
const PACK={};
const loadPack=(t,l)=>PACK[t+l]||(PACK[t+l]=fetch(`pack/${TYPE(t).pack}-${l}.json`).then(r=>r.json()).catch(()=>[]));
async function getPuzzle(id){
  let m=id.match(/^([ntsblkihyoqmfrxuvw])([1-5])-(\d+)$/);
  if(m){const p=(await loadPack(m[1],+m[2]))[+m[3]-1];if(!p)return null;return TYPE(m[1]).build(id,`${STARS[m[2]]} ${m[3]}`,p.w,p.h,p.s,+m[2],p.cnt)}
  if(id.startsWith('pic-')){const P=PICS[id.slice(4)];if(!P)return null;const r=P[2].split('|');return TYPES.n.build(id,P[0],P[1],r.length,r.join('').replace(/#/g,'1').replace(/\./g,'0'))}
  const c=store.custom[id];if(c)return TYPE(c.type).build(id,c.name,c.w,c.h,c.s,c.stars,c.cnt);
  return null}
async function nextId(id){const m=id.match(/^([ntsblkihyoqmfrxuvw])([1-5])-(\d+)$/);if(!m)return null;const t=m[1];let l=+m[2],i=+m[3];const pk=await loadPack(t,l);
  if(i<pk.length)return`${t}${l}-${i+1}`;return l<5?`${t}${l+1}-1`:null}
/* ---------- library ---------- */
function setTab(t){store.tab=t;persist();document.querySelectorAll('.type[data-type]').forEach(b=>{const on=b.dataset.type===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
  const T=TYPE(t);$('howto').textContent=T.howto;
  $('mkSize').innerHTML=T.sizes.map(n=>`<option value="${n}"${n===T.def?' selected':''}>${T.dims?n+' pegs':n+' × '+n}</option>`).join('');$('mkStatus').textContent='';renderHome()}
document.querySelectorAll('.type[data-type]').forEach(b=>b.onclick=()=>setTab(b.dataset.type));
async function renderHome(){
  const t=store.tab,packs=await Promise.all([1,2,3,4,5].map(l=>loadPack(t,l)));if(store.tab!==t)return;
  const tile=(id,big,small)=>{const st=store.done[id]?'done':store.prog[id]?'started':'';return`<button type="button" class="tile ${st}" data-id="${esc(id)}">${big!==''?`<b>${big}</b>`:''}<small>${small}</small></button>`};
  let h='';
  if(t==='n')h+=`<div class="lvl"><h2>Pictures</h2><span class="cnt">a good place to start</span></div><div class="tiles">${Object.entries(PICS).map(([k,P])=>tile('pic-'+k,'',esc(P[0]))).join('')}</div>`;
  const mine=Object.entries(store.custom).filter(([,c])=>(c.type||'n')===t).sort((a,b)=>b[1].made-a[1].made);
  if(mine.length)h+=`<div class="lvl"><h2>Made or shared with you</h2><span class="cnt">${mine.length}</span></div><div class="tiles">${mine.map(([id,c])=>tile(id,'★'+c.stars,TYPE(t).dims?TYPE(t).dims(c.w,c.h):c.w+'×'+c.h)).join('')}</div>`;
  packs.forEach((pk,i)=>{const l=i+1,done=pk.filter((_,j)=>store.done[`${t}${l}-${j+1}`]).length;
    h+=`<div class="lvl"><h2>${STARS[l]}</h2><span class="stars" aria-label="${l} of 5 stars">${starStr(l)}</span><span class="cnt">${done} of ${pk.length} solved</span></div><div class="tiles">${pk.map((p,j)=>tile(`${t}${l}-${j+1}`,j+1,TYPE(t).dims?TYPE(t).dims(p.w,p.h):p.w+'×'+p.h)).join('')}</div>`});
  $('levels').innerHTML=h;
  const last=store.last&&store.prog[store.last]?store.last:null;
  if(last){const p=await getPuzzle(last);if(p){$('cont').hidden=false;$('cont').innerHTML=`<div><b>Carry on</b><br><span class="note">${esc(TYPE(p.type).name)}: ${esc(p.name)} · ${p.w}×${p.h}</span></div><a class="btn pri" href="#p/${esc(last)}">Continue</a>`}}
  else $('cont').hidden=true;
}
$('levels').onclick=e=>{const t=e.target.closest('.tile');if(t)location.hash='p/'+t.dataset.id};
/* make a puzzle on the phone, in the background */
let worker=null;
$('mkGo').onclick=()=>{const t=store.tab,l=+$('mkLevel').value;let n=+$('mkSize').value;
  if(t==='k'&&n>=6&&l>=4){n=5;$('mkSize').value='5';$('mkStatus').textContent='Tricky and Fiendish skyscrapers take too long to make on a phone at 6 × 6, so this one is 5 × 5. The puzzle list has bigger ones.'}
  const maxAt={n:{5:3},t:{6:2},s:{5:2,6:2},b:{6:4},k:{4:3},i:{5:3},h:{7:3},y:{5:2},o:{},q:{4:2},m:{4:1},f:{5:2},r:{5:4},x:{6:4},u:{4:1,5:2,6:3,7:4},v:{},w:{7:4}}[t]||{},cap=maxAt[n];
  if(cap&&l>cap){$('mkStatus').textContent=`${n} × ${n} puzzles are too small to be harder than ${STARS[cap]}. Pick a bigger size.`;return}
  if(!(t==='k'&&n===5&&l>=4&&$('mkStatus').textContent.startsWith('Tricky')))$('mkStatus').textContent=t==='s'&&n===10?'10 × 10 star battles (2 stars each) take a while to make, up to a minute or so, and always come out Fiendish.':t==='s'&&n<=6&&l>=4?'Small star battles are rarely that hard, so this may come out a level or two easier.':(n<=8&&l>=4)||(n===10&&l===5)?'Hard puzzles are rare at this size, so this may take a while or come out a level easier.':'Making a puzzle…';
  $('mkGo').disabled=true;busy(true);
  try{worker=worker||new Worker('worker.js')}catch(e){worker=null}
  const done=r=>{busy(false);$('mkGo').disabled=false;if(!r){$('mkStatus').textContent='No puzzle found that time. Try again.';return}
    const id='c'+Date.now().toString(36),k=Object.values(store.custom).filter(c=>(c.type||'n')===t&&!c.shared).length+1;
    store.custom[id]={type:t,name:`My puzzle ${k}`,w:r.w,h:r.h,s:r.s,stars:r.stars,cnt:r.cnt,made:Date.now()};persist();
    $('mkStatus').textContent=r.stars===l?'':`Closest found: ${STARS[r.stars]}.`;location.hash='p/'+id};
  const seed=Date.now()%2147483000+1;
  if(worker){worker.onmessage=e=>done(e.data.result);worker.postMessage({type:t,n,level:l,seed})}
  else setTimeout(()=>done(GEN[t].generate(n,l,seed)),20)};
/* while a puzzle is being made: a moving marker, a seconds count and a Cancel button */
let busyT=null,busyFrom=0;
function busy(on){clearInterval(busyT);$('mkBusy').hidden=!on;if(!on)return;busyFrom=Date.now();$('mkStop').hidden=!worker&&typeof Worker==='undefined';
  const tick=()=>{const s=Math.round((Date.now()-busyFrom)/1000);$('mkTime').textContent=s<20?`Working… ${s}s`:`Still looking… ${s}s. Harder puzzles take longer to find.`};tick();busyT=setInterval(tick,1000)}
$('mkStop').onclick=()=>{if(worker){worker.terminate();worker=null}busy(false);$('mkGo').disabled=false;$('mkStatus').textContent='Stopped. Try a smaller size or an easier level for a quicker puzzle.'};
/* install */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;$('install').hidden=false;$('installHint').hidden=true});
$('install').onclick=async()=>{if(!installEvt)return;installEvt.prompt();await installEvt.userChoice.catch(()=>{});installEvt=null;$('install').hidden=true};
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('getapp').hidden=true;
/* ---------- play ---------- */
let P=null,T=TYPES.n,G=[],hist=[],mode=1,hint=null,hintStage=0,hintsUsed=0,solved=false,bad=new Set(),auto=null;
let cellEls=[],rcEls=[],ccEls=[];
const ix=(r,c)=>r*P.w+c;
/* Stopwatch: time already spent (ms) plus the stretch running now. It runs only while a puzzle is on screen and the app is in view. */
let spent=0,runFrom=null;
const pauseClock=()=>{if(runFrom!=null){spent+=Date.now()-runFrom;runFrom=null}};
const runClock=()=>{if(runFrom==null&&P&&!solved&&!$('play').hidden&&document.visibilityState!=='hidden')runFrom=Date.now()};
const secs=()=>Math.floor((spent+(runFrom!=null?Date.now()-runFrom:0))/1000);
const blankG=p=>p.init?p.init.slice():new Array(p.w*p.h).fill(0);
const locked=i=>!!(P&&P.lock&&P.lock[i]);
async function openPuzzle(id){
  const p=await getPuzzle(id);if(!p){location.hash='';return}
  P=p;T=TYPE(p.type);const pr=store.prog[id];G=pr&&pr.g&&pr.g.length===p.w*p.h?pr.g.slice():blankG(p);
  hist=[];hint=null;hintStage=0;hintsUsed=pr?pr.h||0:0;runFrom=null;spent=(pr?pr.t||0:0)*1000;solved=false;bad.clear();stopAuto();
  if(store.done[id]&&!pr){G=T.doneG?T.doneG(p):p.type==='b'||T.keep?p.sol.slice():blankG(p).map((f,i)=>p.lock&&p.lock[i]?f:(P.sol[i]?1:2));solved=true;spent=store.done[id].t*1000;hintsUsed=store.done[id].h}
  store.last=id;persist();
  $('pName').textContent=(p.type==='n'?'':T.name+' · ')+p.name;document.querySelector('.tools .seg').hidden=!T.tools;if(T.tools){$('mFill').textContent=T.tools[0];$('mX').textContent=T.tools[1]}$('note').textContent=T.note;
  sel=-1;showHow=false;$('board').dataset.type=p.type;padBuild();draw();coach();rules();runClock();info();
}
function saveProg(){if(!P||solved)return;store.prog[P.id]={g:G,t:secs(),h:hintsUsed};store.last=P.id;persist()}
document.addEventListener('visibilitychange',()=>{if(!P||solved)return;if(document.visibilityState==='hidden'){pauseClock();saveProg();pauseAuto()}else runClock()});
function drawIneq(){
  const b=$('board'),W=$('wrapb').clientWidth||360,n=P.w,c=Math.max(30,Math.min(60,Math.floor(Math.min(W,560)/(n+(n-1)*.45)))),g=Math.round(c*.45);
  const tr=[...Array(2*n-1)].map((_,k)=>k%2?g+'px':c+'px').join(' ');b.style.gridTemplateColumns=tr;b.style.gridTemplateRows=tr;b.style.fontSize=Math.max(14,Math.min(22,c*.42))+'px';
  const parts=[];for(let R=0;R<2*n-1;R++)for(let C=0;C<2*n-1;C++){const r=R>>1,k=C>>1;
    if(R%2===0&&C%2===0){const i=r*n+k;parts.push(`<div class="cell box ${P.lock[i]?'given':''}" data-i="${i}"></div>`)}
    else if(R%2===0){const s=P.hr[r*(n-1)+k];parts.push(`<div class="sgn">${s===1?'&lt;':s===2?'&gt;':''}</div>`)}
    else if(C%2===0){const s=P.vr[r*n+k];parts.push(`<div class="sgn">${s===1?'∧':s===2?'∨':''}</div>`)}
    else parts.push('<div></div>')}
  b.innerHTML=parts.join('');cellEls=[...b.querySelectorAll('.cell')].sort((x,y)=>x.dataset.i-y.dataset.i);rcEls=[];ccEls=[];paint()}
function drawFour(){
  const b=$('board'),W=$('wrapb').clientWidth||360,n=P.w,c=Math.max(30,Math.min(64,Math.floor(Math.min(W,600)/(n+1.3)))),e=Math.round(c*.65);
  b.style.gridTemplateColumns=`${e}px repeat(${n},${c}px) ${e}px`;b.style.gridTemplateRows=`${e}px repeat(${n},${c}px) ${e}px`;b.style.fontSize=Math.max(14,Math.min(22,c*.42))+'px';
  const clue=(id,v)=>`<div class="kc" id="${id}">${v||''}</div>`,parts=['<div></div>'];
  for(let j=0;j<n;j++)parts.push(clue('kt'+j,P.top[j]));parts.push('<div></div>');
  for(let r=0;r<n;r++){parts.push(clue('kl'+r,P.left[r]));for(let j=0;j<n;j++){const i=r*n+j;parts.push(`<div class="cell ${j===n-1?'r5':''} ${r===n-1?'b5':''} ${j===0?'l0':''} ${r===0?'t0':''} ${P.lock[i]?'given':''}" data-i="${i}"></div>`)}parts.push(clue('kr'+r,P.right[r]))}
  parts.push('<div></div>');for(let j=0;j<n;j++)parts.push(clue('kb'+j,P.bottom[j]));parts.push('<div></div>');
  b.innerHTML=parts.join('');cellEls=[...b.querySelectorAll('.cell')];rcEls=[];ccEls=[];paint()}
let cellPx=40;
function drawSvg(){const b=$('board'),W=$('wrapb').clientWidth||360,sw=T.span?T.span(P).w:P.w,c=Math.max(24,Math.min(56,Math.floor(Math.min(W,680)/sw)));cellPx=c;
  b.style.display='block';b.style.gridTemplateColumns='';b.style.gridTemplateRows='';b.innerHTML=T.svgDraw(P,c);cellEls=[];rcEls=[];ccEls=[];paint()}
/* boards where a finger only taps (no dragging) let the page scroll when swiped */
const PAN='whyoqkmxv';
function draw(){$('board').style.display='';$('board').classList.toggle('latin',!!T.pad);$('board').classList.toggle('pan',PAN.includes(P.type));if(T.svg)return drawSvg();if(T.ineq)return drawIneq();if(T.four)return drawFour();
  const b=$('board'),W=$('wrapb').clientWidth||360,maxC=T.clueCount(P,'c');
  let c=36,f=14;for(let k=0;k<3;k++){f=Math.max(12,Math.min(16,c*.5));c=Math.floor((Math.min(W,720)-T.rowClueW(P,f))/P.w);c=Math.max(16,Math.min(T.pad?64:P.type==='t'?52:46,c))}
  const rw=T.rowClueW(P,f),chh=maxC?Math.ceil(maxC*f*1.2+8):0;
  b.style.gridTemplateColumns=`${rw}px repeat(${P.w},${c}px)`;b.style.gridTemplateRows=`${chh}px repeat(${P.h},${c}px)`;b.style.fontSize=f+'px';
  const parts=['<div></div>'];
  for(let j=0;j<P.w;j++)parts.push(`<div class="cc" id="cc${j}">${T.clue(P,'c',j)}</div>`);
  for(let r=0;r<P.h;r++){parts.push(`<div class="rc" id="rc${r}">${T.clue(P,'r',r)}</div>`);
    for(let j=0;j<P.w;j++){const five=P.type==='n',i=ix(r,j),R=P.reg;
      const k=[(five&&(j+1)%5===0)||j===P.w-1||(R&&R[i]!==R[i+1])?'r5':'',(five&&(r+1)%5===0)||r===P.h-1||(R&&r<P.h-1&&R[i]!==R[i+P.w])?'b5':'',j===0?'l0':'',r===0?'t0':'',P.fixed&&P.fixed[i]?'tree':'',T.cellClass?T.cellClass(P,i):''].join(' ');
      parts.push(`<div class="cell ${k}" data-i="${i}"${R?` style="--rg:var(--rg${R[i]})"`:''}>${T.cellHTML?T.cellHTML(P,i):''}</div>`)}}
  b.innerHTML=parts.join('');cellEls=[...b.querySelectorAll('.cell')];rcEls=P.rows.map((_,r)=>$('rc'+r));ccEls=P.cols.map((_,j)=>$('cc'+j));paint();
}
function paint(){
  if(T.svg){T.svgPaint(P,G,{preview:hint&&hint.cells&&hintStage>=2&&!hint.mistake?hint.cells:null,bad:new Set([...bad,...(hint&&hint.mistake&&hintStage>=2?hint.cells.map(([i])=>i):[])]),hlI:hint&&!hint.mistake?hint.hlI:null,hl:hint&&!hint.mistake?hint.hl:null,dot:hint&&!hint.mistake?hint.dot:null,he:hint&&!hint.mistake?hint.he:null,hv:hint&&!hint.mistake?hint.hv:null,solved});
    $('board').classList.toggle('solved',solved);$('undo').disabled=!hist.length||solved;$('check').disabled=solved;info();return}
  const hr=new Set(),hc=new Set(),hl=new Set(),tf=new Map();
  if(hint&&hint.cells&&!hint.mistake){for(const[k,i]of hint.lines||[])(k==='r'?hr:hc).add(i);for(const i of hint.hl||[])hl.add(i)}
  if(hint&&hint.cells&&hintStage>=2)for(const[i,v]of hint.cells)tf.set(i,hint.mistake?-1:v);
  const C=T.render?(T.cands?T.cands(P,G):SK.cands(P,G)):null;
  cellEls.forEach((el,i)=>{const r=Math.floor(i/P.w),c=i%P.w,v=G[i],t=tf.get(i);
    if(T.render){T.render(P,G,el,i,hint&&!hint.mistake?t:undefined,C);el.classList.toggle('hl',hr.has(r)||hc.has(c)||hl.has(i));el.classList.toggle('bad',bad.has(i)||t===-1);el.classList.toggle('sel',i===sel&&!solved);return}
    el.classList.toggle('f',v===1);el.classList.toggle('x',v===2);el.classList.toggle('hl',hr.has(r)||hc.has(c)||hl.has(i));
    el.classList.toggle('tf',t===1&&!v);el.classList.toggle('tx',t===2&&!v);el.classList.toggle('tp',t!=null);el.classList.toggle('bad',bad.has(i)||t===-1)});
  rcEls.forEach((el,r)=>{const s=T.lineState(P,G,'r',r);el.classList.toggle('done',s==='done');el.classList.toggle('over',s==='over');el.classList.toggle('hl',hr.has(r))});
  ccEls.forEach((el,j)=>{const s=T.lineState(P,G,'c',j);el.classList.toggle('done',s==='done');el.classList.toggle('over',s==='over');el.classList.toggle('hl',hc.has(j))});
  if(T.decorate)T.decorate(P,G,cellEls);
  if(T.four)for(let k=0;k<P.w;k++){for(const id of['kl','kr'])$(id+k)?.classList.toggle('hl',hr.has(k));for(const id of['kt','kb'])$(id+k)?.classList.toggle('hl',hc.has(k))}
  if(T.pad)padState();
  $('board').classList.toggle('solved',solved);$('undo').disabled=!hist.length||solved;$('check').disabled=solved;info();
}
function info(){if(P)$('pInfo').innerHTML=`<span class="stars">${starStr(P.stars)}</span> ${STARS[P.stars]} · ${T.dims?T.dims(P.w,P.h):P.w+'×'+P.h}${P.k?` · ${P.k} each`:''} · <span class="clock" title="Time taken (minutes:seconds)">⏱ ${fmt(secs())}</span>`}
setInterval(()=>{if(P&&!solved&&!$('play').hidden)info()},1000);
function apply(changes,record=true){changes=changes.filter(([i])=>!locked(i));if(!changes.length)return;if(record)hist.push(changes.map(([i])=>[i,G[i]]));for(const[i,v]of changes)G[i]=v;
  bad.clear();if(!auto){hint=null;hintStage=0}const was=solved;checkSolved();paint();if(!auto||solved!==was){coach();rules()}saveProg()}
function checkSolved(){if(solved)return;if(T.solved(P,G)){pauseClock();solved=true;stopAuto();
  store.done[P.id]={t:secs(),h:hintsUsed,d:Date.now()};delete store.prog[P.id];persist();G=G.map((v,i)=>locked(i)||T.keep||P.type==='b'?v:v===1?1:2)}}
/* input: tap or drag; right-click, long-press or the second mode for the other mark */
let drag=null,pressT=null;const b=$('board');
b.addEventListener('contextmenu',e=>e.preventDefault());
let svgPress=null;
b.addEventListener('pointerdown',e=>{if(!T.svg||solved)return;const sv=b.querySelector('svg');if(!sv)return;e.preventDefault();stopAuto(true);
  const R0=sv.getBoundingClientRect(),sp=T.span?T.span(P):{w:P.w,h:P.h,ox:0,oy:0};svgPress={x:(e.clientX-R0.left)/R0.width*sp.w-sp.ox,y:(e.clientY-R0.top)/R0.height*sp.h-sp.oy,right:e.button===2,long:false};
  clearTimeout(pressT);pressT=setTimeout(()=>{if(svgPress){svgPress.long=true;navigator.vibrate?.(15);const s0=svgPress;svgPress=null;apply(T.svgTap(P,G,s0.x,s0.y,true))}},420)});
b.addEventListener('pointermove',e=>{if(!svgPress||!(T.svgDrag||T.svgBox))return;const sv=b.querySelector('svg');const R0=sv.getBoundingClientRect(),sp=T.span?T.span(P):{w:P.w,h:P.h,ox:0,oy:0};
  const x=(e.clientX-R0.left)/R0.width*sp.w-sp.ox,y=(e.clientY-R0.top)/R0.height*sp.h-sp.oy;if(x<0||y<0||x>=P.w||y>=P.h)return;const cell=Math.floor(y)*P.w+Math.floor(x);
  if(svgPress.cell==null){svgPress.cell=svgPress.start=Math.floor(svgPress.y)*P.w+Math.floor(svgPress.x);svgPress.olds=new Map()}
  if(cell===svgPress.cell)return;
  if(T.svgBox){clearTimeout(pressT);svgPress.moved=true;for(const[i,v]of svgPress.olds)G[i]=v;svgPress.olds=new Map();for(const[i,v]of T.svgBox(P,G,svgPress.start,cell)){if(!svgPress.olds.has(i))svgPress.olds.set(i,G[i]);G[i]=v}svgPress.cell=cell;paint();return}const a=svgPress.cell,adj=Math.abs(cell-a)===P.w||(Math.abs(cell-a)===1&&Math.floor(cell/P.w)===Math.floor(a/P.w));if(!adj){svgPress.cell=cell;return}
  clearTimeout(pressT);svgPress.moved=true;for(const[i,v]of T.svgDrag(P,G,a,cell)){if(!svgPress.olds.has(i))svgPress.olds.set(i,G[i]);G[i]=v}svgPress.cell=cell;paint()});
addEventListener('pointercancel',()=>{if(!svgPress)return;clearTimeout(pressT);const s0=svgPress;svgPress=null;if(s0.moved){for(const[i,old]of s0.olds)G[i]=old;paint()}});
addEventListener('pointerup',()=>{if(!svgPress)return;clearTimeout(pressT);const s0=svgPress;svgPress=null;
  if(s0.moved){const ch=[...s0.olds].filter(([i,old])=>old!==G[i]),nv=ch.map(([i])=>[i,G[i]]);ch.forEach(([i,old])=>G[i]=old);apply(nv);return}
  apply(T.svgTap(P,G,s0.x,s0.y,s0.right))});
b.addEventListener('pointerdown',e=>{if(T.svg)return;const el=e.target.closest('.cell');if(!el||solved||locked(+el.dataset.i))return;e.preventDefault();stopAuto(true);
  if(T.pad){sel=+el.dataset.i;paint();return}
  if(T.toggle){const i=+el.dataset.i;apply([[i,G[i]?0:1]]);return}
  if(T.cycle){const i=+el.dataset.i,o=e.button===2?[0,2,1]:[0,1,2];apply([[i,o[(o.indexOf(G[i])+1)%3]]]);return}
  const i=+el.dataset.i,touchy=e.pointerType!=='mouse',tgt=(e.button===2||mode===2)?2:1;
  drag={start:i,tgt,val:G[i]===tgt?0:tgt,axis:null,set:new Map(),begun:!touchy||mode===2};
  if(drag.begun)touch(i);
  else pressT=setTimeout(()=>{if(drag&&!drag.axis){drag.tgt=2;drag.val=G[i]===2?0:2;drag.begun=true;touch(i);navigator.vibrate?.(15)}},380);
  b.setPointerCapture?.(e.pointerId)});
b.addEventListener('pointermove',e=>{if(!drag)return;const el=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.cell');if(!el)return;let i=+el.dataset.i;
  if(i===drag.start&&!drag.axis)return;
  if(!drag.begun){clearTimeout(pressT);drag.begun=true;touch(drag.start)}
  const r0=Math.floor(drag.start/P.w),c0=drag.start%P.w,r=Math.floor(i/P.w),c=i%P.w;
  if(!drag.axis)drag.axis=Math.abs(c-c0)>=Math.abs(r-r0)?'r':'c';
  const a=drag.axis==='r'?[c0,c]:[r0,r],lo=Math.min(...a),hi=Math.max(...a);
  for(let k=lo;k<=hi;k++)touch(drag.axis==='r'?ix(r0,k):ix(k,c0))});
function touch(i){if(drag.set.has(i)||locked(i))return;if(drag.set.size&&G[i]!==0&&G[i]!==drag.val&&drag.val!==0)return;if(drag.set.size&&drag.val===0&&G[i]!==drag.tgt)return;
  drag.set.set(i,G[i]);G[i]=drag.val;cellEls[i].classList.toggle('f',drag.val===1);cellEls[i].classList.toggle('x',drag.val===2)}
const endDrag=()=>{if(!drag)return;clearTimeout(pressT);if(!drag.begun)touch(drag.start);
  const ch=[...drag.set].filter(([i,old])=>old!==G[i]),nv=ch.map(([i])=>[i,G[i]]);ch.forEach(([i,old])=>G[i]=old);drag=null;apply(nv)};
addEventListener('pointerup',endDrag);addEventListener('pointercancel',endDrag);
$('mFill').onclick=()=>setMode(1);$('mX').onclick=()=>setMode(2);
function setMode(m){mode=m;$('mFill').setAttribute('aria-pressed',m===1);$('mX').setAttribute('aria-pressed',m===2)}
$('undo').onclick=()=>{const h=hist.pop();if(!h)return;for(const[i,v]of h)G[i]=v;bad.clear();hint=null;hintStage=0;paint();coach();rules();saveProg()};
$('restart').onclick=()=>{$('restartAsk').hidden=false};
$('rsNo').onclick=()=>{$('restartAsk').hidden=true};
$('rsYes').onclick=()=>{$('restartAsk').hidden=true;delete store.prog[P.id];delete store.done[P.id];persist();openPuzzle(P.id)};
$('check').onclick=()=>{bad.clear();G.forEach((_,i)=>{if(T.wrong(P,G,i))bad.add(i)});hint=null;hintStage=0;paint();
  const n=bad.size,left=G.filter(v=>!v).length;
  $('coach').innerHTML=(n?`<h2>${n} mistake${n>1?'s':''}</h2><p>The ${T.svg?'places':'squares'} outlined in red are wrong. Undo back past them, or fix them by hand.</p>`:`<h2>All correct so far</h2><p>Nothing marked is wrong. ${T.left?T.left(P,G):`${left} square${left===1?'':'s'} still to decide.`}</p>`)+
  `<div class="acts"><button class="btn pri" type="button" data-a="hint">Hint</button></div>`;pulse()};
/* number pad (skyscrapers): tap a square, then a height; Rule out strikes heights off instead */
let sel=-1,ruleMode=false,showHow=false;if(store.cand==null)store.cand=true;
function padBuild(){const show=!!T.pad;$('pad').hidden=!show;if(!show)return;
  $('padNums').innerHTML=[...Array(P.n||P.w)].map((_,k)=>`<button type="button" class="btn pk" data-d="${k+1}">${k+1}</button>`).join('')+'<button type="button" class="btn pk" data-d="0" aria-label="Clear square">⌫</button>';
  $('padNums').classList.toggle('nine',(P.n||P.w)>7);$('ruleOut').setAttribute('aria-pressed',ruleMode);$('showCand').checked=!!store.cand;$('candWord').textContent=P.type==='k'?'heights':'numbers'}
function padState(){const g=sel>=0?G[sel]:0,m=g<0?-g:0;document.querySelectorAll('#padNums .pk').forEach(b=>{const d=+b.dataset.d;b.disabled=sel<0||solved||locked(sel)||(ruleMode&&(d===0||g>0));b.classList.toggle('on',!ruleMode&&d>0&&g===d);b.classList.toggle('out',ruleMode&&d>0&&!!(m&(1<<d)))})}
function padPress(d){if(sel<0||solved||locked(sel))return;stopAuto(true);const g=G[sel];
  if(ruleMode){if(!d||g>0)return;const m=(g<0?-g:0)^(1<<d);apply([[sel,m?-m:0]])}
  else apply([[sel,d===0?0:g===d?0:d]])}
$('padNums').onclick=e=>{const b=e.target.closest('[data-d]');if(b)padPress(+b.dataset.d)};
$('ruleOut').onclick=()=>{ruleMode=!ruleMode;$('ruleOut').setAttribute('aria-pressed',ruleMode);padState()};
$('showCand').onchange=e=>{store.cand=e.target.checked;persist();paint()};
addEventListener('keydown',e=>{if(!P||!T.pad||$('play').hidden||!$('shareBox').hidden)return;const n=P.w;
  if(/^[0-9]$/.test(e.key)&&+e.key<=(P.n||n)){padPress(+e.key);e.preventDefault()}else if(e.key==='Backspace'||e.key==='Delete'){padPress(0);e.preventDefault()}
  else if(e.key==='r'||e.key==='R'){$('ruleOut').click()}
  else if(e.key.startsWith('Arrow')&&sel>=0){const d={ArrowUp:-n,ArrowDown:n,ArrowLeft:-1,ArrowRight:1}[e.key],j=sel+d;if(j>=0&&j<n*n&&(Math.abs(d)===n||Math.floor(j/n)===Math.floor(sel/n))){sel=j;paint()}e.preventDefault()}});
/* hints */
function pulse(){const c=$('coach');c.classList.remove('pulse');void c.offsetWidth;c.classList.add('pulse')}
function computeHint(){const w=[];G.forEach((_,i)=>{if(T.wrong(P,G,i))w.push(i)});
  if(w.length){const i=w[0];return{mistake:true,cells:[[i,0]],text:`${T.mistake?T.mistake(P,G,i):`The square at ${cellName(P.w,i)} is marked ${G[i]===1?T.words[0]:T.words[1]}, but it shouldn't be`}. Clear it before going on${w.length>1?` (there ${w.length===2?'is one more':'are '+(w.length-1)+' more'} after this)`:''}.`}}
  return T.step(P,G)||{stuck:true}}
function nextHint(){if(solved)return;
  if(!hint){hint=computeHint();hintsUsed++;hintStage=hint.mistake?2:1}
  else if(hintStage===1)hintStage=2;
  else{const h=hint;hint=null;hintStage=0;apply(h.cells);return}
  paint();coach();rules();saveProg()}
function coach(){const c=$('coach');
  if(solved){c.innerHTML=`<h2>Solved</h2><p>${esc(P.name)} in ${fmt(secs())}${hintsUsed?` with ${hintsUsed} hint${hintsUsed>1?'s':''}`:', no hints'}.</p><div class="acts"><button class="btn pri" type="button" data-a="next">Next puzzle</button><a class="btn" href="#">All puzzles</a><button class="btn" type="button" data-a="again">Play again</button></div>`;pulse();return}
  if(!hint&&showHow){c.innerHTML=`<h2>How to play ${esc(T.name)}</h2><p>${esc(T.howto)}</p><p><b>Controls:</b> ${esc(T.note)}</p>
    <details class="howrules"><summary>The ${T.rules.length-1} rules the hints use</summary><ol class="rules">${ruleItems(T.rules,null,0)}</ol></details>
    <div class="acts"><button class="btn pri" type="button" data-a="howdone">Got it</button><button class="btn" type="button" data-a="hint">Hint</button></div>`;pulse();return}
  if(!hint){c.innerHTML=`<h2>Stuck?</h2><p class="long">The first tap shows where to look and which rule to use. The second explains the reasoning and marks the squares. The third fills them in, or do it yourself.</p><div class="acts"><button class="btn pri" type="button" data-a="hint">Hint</button><button class="btn" type="button" data-a="auto">Watch it solve</button><button class="btn" type="button" data-a="how">How to play</button></div>`;return}
  if(hint.stuck){c.innerHTML=`<h2>Stuck</h2><p>None of the rules can place another square from here.</p>`;return}
  if(hint.mistake){c.innerHTML=`<span class="rulebadge">Mistake</span><h2>Fix this first</h2><p>${esc(hint.text)}</p><div class="acts"><button class="btn pri" type="button" data-a="hint">Clear it</button><button class="btn" type="button" data-a="dismiss">I'll fix it</button></div>`;pulse();return}
  const R=T.rules[hint.lv],marks=T.marks;
  c.innerHTML=`<span class="rulebadge">${hint.lv}. ${R.name}</span><h2>${esc(hint.title)}</h2>`+
    (hintStage===1?`<p>The <b>${R.name}</b> rule finds something here. ${esc(R.text)}</p>`:`<p>${esc(hint.text)}</p><p class="note long">${marks}</p>`)+
    (auto?autoControls():
    `<div class="acts"><button class="btn pri" type="button" data-a="hint">${hintStage===1?'Explain':'Fill it in'}</button><button class="btn" type="button" data-a="dismiss">${hintStage===1?'Got it':"I'll do it"}</button></div>`);
  pulse()}
$('coach').onclick=async e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
  if(a==='how'){showHow=true;coach();return}if(a==='howdone'){showHow=false;coach();return}
  showHow=false;
  if(a==='hint')nextHint();else if(a==='dismiss'){hint=null;hintStage=0;paint();coach();rules()}
  else if(a==='auto')startAuto();else if(a==='stop')stopAuto(true);
  else if(a==='pause')pauseAuto();else if(a==='play')playAuto();else if(a==='step'){if(auto){clearTimeout(auto.timer);autoStep()}}
  else if(a==='speed'){store.speed=e.target.closest('[data-s]').dataset.s;persist();if(auto){coach();schedule()}}
  else if(a==='again')$('rsYes').click();
  else if(a==='next'){const n=await nextId(P.id);location.hash=n?'p/'+n:''}};
/* Watch it solve: one step at a time, at the chosen speed, with pause, play and next step. */
const SPEEDS={quick:['Quick',3],steady:['Steady',6],slow:['Slow',10]};if(!SPEEDS[store.speed])store.speed='steady';
function startAuto(){hint=null;hintStage=0;auto={paused:false,timer:null};autoStep()}
function schedule(){if(!auto)return;clearTimeout(auto.timer);if(!auto.paused)auto.timer=setTimeout(autoStep,SPEEDS[store.speed][1]*1000)}
function stopAuto(re){if(!auto)return;clearTimeout(auto.timer);auto=null;if(re){hint=null;hintStage=0;if(P){paint();coach();rules()}}}
function pauseAuto(){if(!auto||auto.paused)return;auto.paused=true;clearTimeout(auto.timer);coach()}
function playAuto(){if(!auto)return;auto.paused=false;coach();schedule()}
function autoStep(){if(!auto)return;if(solved){stopAuto();return}
  if(hint&&hintStage===2&&!hint.mistake&&hint.cells){apply(hint.cells);if(solved||!auto)return}
  hint=computeHint();if(hint.mistake||hint.stuck){const h=hint;stopAuto();hint=h;hintStage=2;paint();coach();return}
  hintStage=2;paint();coach();rules();schedule()}
function autoControls(){const sp=SPEEDS[store.speed];
  return`<div class="watch"><div class="tick" aria-hidden="true"><i class="${auto.paused?'paused':''}" style="animation-duration:${sp[1]}s"></i></div>
  <div class="acts">${auto.paused?'<button class="btn pri" type="button" data-a="play">▶ Play</button>':'<button class="btn pri" type="button" data-a="pause">⏸ Pause</button>'}<button class="btn" type="button" data-a="step">Next step ›</button><button class="btn" type="button" data-a="stop">Stop</button></div>
  <div class="speed" role="group" aria-label="Speed"><span>Speed</span>${Object.entries(SPEEDS).map(([k,v])=>`<button type="button" class="${k===store.speed?'on':''}" data-a="speed" data-s="${k}" aria-pressed="${k===store.speed}">${v[0]} <small>${v[1]}s</small></button>`).join('')}</div>
  <p class="note">${auto.paused?'Paused. Take your time, then press Play or Next step.':'Tap Pause to stop and look; tapping the grid stops watching.'}</p></div>`}
function ruleItems(R,cnt,on){return R.slice(1).map((r,k)=>`<li class="${on===k+1?'on':''}"><span class="n">${k+1}</span><b>${r.name}</b><span class="u">${cnt?(cnt[k+1]?cnt[k+1]+' step'+(cnt[k+1]>1?'s':''):'not needed'):''}</span><span class="t">${r.text}</span></li>`).join('')}
function rules(){$('rules').innerHTML=ruleItems(T.rules,P.cnt,hint&&!hint.mistake&&hint.lv)}
function rulesPage(){const R=TYPE(store.tab);$('rulesTitle').textContent=`${R.name}: the rules of reasoning`;$('rulesIntro').textContent=R.intro;$('rulesAll').innerHTML=ruleItems(R.rules,null,0)}
/* ---------- sharing: a QR code and link for the app, or for one puzzle ---------- */
const BASE=location.origin+location.pathname;
function shareUrl(p){if(!p)return BASE;if(!p.id.startsWith('c'))return BASE+'#p/'+p.id;return BASE+'#'+TYPE(p.type).code(p)}
function qrSVG(url){try{const q=qrcode(0,'M');q.addData(url);q.make();return q.createSvgTag({cellSize:1,margin:2,scalable:true})}catch(e){return''}}
function openShare(kind){const p=kind==='puzzle'?P:null,url=shareUrl(p);
  $('shTitle').textContent=p?'Share this puzzle':'Share Logic Puzzles';
  $('shText').textContent=p?`Scan to open this ${TYPE(p.type).one}, ${p.name} (${p.w}×${p.h}, ${STARS[p.stars]}). Their progress is their own.`:'Scan with a phone camera to open the app. It can then be added to the home screen.';
  $('shQr').innerHTML=qrSVG(url);$('shLink').textContent=url;
  $('shNative').hidden=!navigator.share;$('shApp').hidden=!p;$('shCopy').textContent='Copy link';
  const d=$('shareBox').dataset;d.url=url;d.name=p?p.name:'';d.kind=p?TYPE(p.type).one:'';$('shade').hidden=$('shareBox').hidden=false;$('shClose').focus()}
const closeShare=()=>{$('shade').hidden=$('shareBox').hidden=true};
document.addEventListener('click',e=>{const s=e.target.closest('[data-share]');if(s)openShare(s.dataset.share)});
$('shClose').onclick=closeShare;$('shade').onclick=closeShare;$('shApp').onclick=()=>openShare('app');
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('shareBox').hidden)closeShare()});
$('shCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('shareBox').dataset.url);$('shCopy').textContent='Copied'}catch(e){$('shCopy').textContent='Copy failed: press and hold the link'}};
$('shNative').onclick=async()=>{const d=$('shareBox').dataset;try{await navigator.share({title:'Logic Puzzles',text:d.name?`Try this ${d.kind}: ${d.name}`:'Logic puzzles with hints that explain the reasoning',url:d.url})}catch(e){}};
/* a shared puzzle made on someone else's phone arrives in the link (#c/… nonogram, #t/… tents): keep a copy here */
function importShared(t,code){const m=code.match(/^(\d+)x(\d+)\.([1-5])\.([0-9a-zA-Z._-]+)$/);if(!m)return null;const w=+m[1],h=+m[2];if(w<2||h<2||w>30||h>30)return null;let s=m[4];
  if(t==='n'){if(!/^[0-9a-f]+$/.test(s))return null;s=s.split('').map(c=>parseInt(c,16).toString(2).padStart(4,'0')).join('').slice(0,w*h)}
  else if(t==='t'&&!/^[.ta]+$/.test(s))return null;
  else if(t==='s'&&(w!==h||!/^[a-jA-J]+$/.test(s)))return null;
  else if(t==='b'&&(w!==h||w%2||!/^[01ab]+$/.test(s)))return null;
  else if(t==='l'&&(w!==h||!/^[x0-4B.]+$/.test(s)))return null;
  else if(t==='k'&&(w!==h||!/^[1-9]+\.[0-9]+\.[01]+$/.test(s)||s.split('.')[0].length!==w*h))return null;
  else if(t==='i'&&(w!==h||!/^[x.1-9]+$/.test(s)))return null;
  else if(t==='h'&&!/^[1-8-]+_[0-2]+$/.test(s))return null;
  else if(t==='y'&&(!/^[0-9a-z]+$/.test(s)||s.length%2))return null;
  else if(t==='o'&&(!/^[0-3.]+_[0-9a-f]+$/.test(s)||s.split('_')[0].length!==w*h))return null;
  else if(t==='q'&&(w!==h||!/^[1-9]+\.[0-2]*\.[0-2]*\.[01]+$/.test(s)||s.split('.')[0].length!==w*h))return null;
  else if(t==='m'&&(w!==h||!/^[1-9]+\.[0-9a-z]+\.[asmde]+\.[1-5]$/.test(s)||s.split('.')[0].length!==w*h))return null;
  else if(t==='f'&&(!/^[0-9a-z.]+_[0-9a-f]+$/.test(s)||s.split('_')[0].length!==w*h))return null;
  else if(t==='x'&&(!/^[.x1-9]+_[0-9a-zA-Z]*$/.test(s)||s.split('_')[0].length!==w*h))return null;
  else if(t==='u'&&(w!==h||!/^[0-9a-f]+$/.test(s)||s.length!==Math.ceil(w*w/4)))return null;
  else if(t==='v'&&(h>8||w>6||!/^[0-9.]+$/.test(s)||s.split('.').some(x=>x.length!==w+2)))return null;
  else if(t==='w'&&!/^[.a-z]+$/.test(s))return null;
  else if(t==='r'&&!/^[.0-9a-z]+$/.test(s))return null;
  else if(!TYPES[t])return null;
  if(!'khyoqmfxuv'.includes(t)&&s.length!==w*h)return null;
  if(t==='h'&&s.split('_')[0].length!==w*h)return null;
  const have=Object.entries(store.custom).find(([,c])=>c.s===s&&c.w===w&&(c.type||'n')===t);if(have)return have[0];
  const id='c'+Date.now().toString(36),k=Object.values(store.custom).filter(c=>c.shared&&(c.type||'n')===t).length+1;
  store.custom[id]={type:t,name:`Shared puzzle ${k}`,w,h,s,stars:+m[3],made:Date.now(),shared:true};persist();return id}
/* the back button in the puzzle's top bar returns to the puzzle list */
$('back').onclick=()=>{location.hash=''};
/* ---------- routing ---------- */
let rz;new ResizeObserver(()=>{clearTimeout(rz);rz=setTimeout(()=>{if(P&&!$('play').hidden)draw()},80)}).observe($('wrapb'));
function route(){let h=location.hash.slice(1);
  const sm=h.match(/^([ctsblkihyoqmfrxuvw])\/(.+)$/);if(sm){const id=importShared(sm[1]==='c'?'n':sm[1],sm[2]);history.replaceState(null,'',id?'#p/'+id:'#');h=id?'p/'+id:''}
  closeShare();stopAuto();if(P&&!solved){pauseClock();saveProg()}
  $('restartAsk').hidden=true;
  const m=h.match(/^p\/(.+)$/);
  $('home').hidden=!!m||h==='rules';$('play').hidden=!m;$('rulesView').hidden=h!=='rules';
  if(m)openPuzzle(m[1]);else{P=null;if(h==='rules')rulesPage();else setTab(store.tab)}
  scrollTo(0,0)}
addEventListener('hashchange',route);route();
}
