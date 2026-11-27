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
store.prog=store.prog||{};store.done=store.done||{};store.custom=store.custom||{};
const persist=()=>{try{localStorage.setItem(SKEY,JSON.stringify(store))}catch(e){}};
const STARS=['','Gentle','Easy','Medium','Tricky','Fiendish'];
const starStr=n=>'★'.repeat(n)+'☆'.repeat(5-n);
const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const PICS={
 heart:['Heart',10,`.##....##.|####..####|##########|##########|##########|.########.|..######..|...####...|....##....|..........`],
 boat:['Sailing boat',10,`....#.....|....##....|....###...|....####..|....#####.|....#.....|#########.|.#######..|..#####...|#.##.##.##`],
 house:['House',10,`.......##.|...##..##.|..######..|.########.|##########|.#......#.|.#.##...#.|.#.##.#.#.|.#....#.#.|##########`]
};
/* ---------- puzzles ---------- */
const PACK={};
const loadPack=l=>PACK[l]||(PACK[l]=fetch(`pack/nonogram-${l}.json`).then(r=>r.json()).catch(()=>[]));
function build(id,name,w,h,s,stars,cnt){const sol=s.split('').map(Number),{rows,cols}=NG.cluesOf(sol,w,h);
  if(!cnt){const r=NG.rate(w,h,rows,cols);cnt=r.cnt;stars=stars||r.stars}
  return{id,name,w,h,sol,rows,cols,stars,cnt}}
async function getPuzzle(id){
  let m=id.match(/^n([1-5])-(\d+)$/);
  if(m){const p=(await loadPack(+m[1]))[+m[2]-1];if(!p)return null;return build(id,`${STARS[m[1]]} ${m[2]}`,p.w,p.h,p.s,+m[1],p.cnt)}
  if(id.startsWith('pic-')){const P=PICS[id.slice(4)];if(!P)return null;const r=P[2].split('|');return build(id,P[0],P[1],r.length,r.join('').replace(/#/g,'1').replace(/\./g,'0'))}
  const c=store.custom[id];if(c)return build(id,c.name,c.w,c.h,c.s,c.stars,c.cnt);
  return null}
async function nextId(id){const m=id.match(/^n([1-5])-(\d+)$/);if(!m)return null;let l=+m[1],i=+m[2];const pk=await loadPack(l);
  if(i<pk.length)return`n${l}-${i+1}`;return l<5?`n${l+1}-1`:null}
/* ---------- library ---------- */
async function renderHome(){
  const packs=await Promise.all([1,2,3,4,5].map(loadPack));
  const tile=(id,big,small)=>{const st=store.done[id]?'done':store.prog[id]?'started':'';return`<button type="button" class="tile ${st}" data-id="${esc(id)}"><b>${big}</b><small>${small}</small></button>`};
  let h=`<div class="lvl"><h2>Pictures</h2><span class="cnt">a good place to start</span></div><div class="tiles">${Object.entries(PICS).map(([k,P])=>tile('pic-'+k,'',esc(P[0]))).join('').replace(/<b><\/b>/g,'')}</div>`;
  const mine=Object.entries(store.custom).sort((a,b)=>b[1].made-a[1].made);
  if(mine.length)h+=`<div class="lvl"><h2>Made or shared with you</h2><span class="cnt">${mine.length}</span></div><div class="tiles">${mine.map(([id,c])=>tile(id,'★'+c.stars,c.w+'×'+c.h)).join('')}</div>`;
  packs.forEach((pk,i)=>{const l=i+1,done=pk.filter((_,j)=>store.done[`n${l}-${j+1}`]).length;
    h+=`<div class="lvl"><h2>${STARS[l]}</h2><span class="stars" aria-label="${l} of 5 stars">${starStr(l)}</span><span class="cnt">${done} of ${pk.length} solved</span></div><div class="tiles">${pk.map((p,j)=>tile(`n${l}-${j+1}`,j+1,p.w+'×'+p.h)).join('')}</div>`});
  $('levels').innerHTML=h;
  const last=store.last&&store.prog[store.last]?store.last:null;
  if(last){const p=await getPuzzle(last);if(p){$('cont').hidden=false;$('cont').innerHTML=`<div><b>Carry on</b><br><span class="note">${esc(p.name)} · ${p.w}×${p.h}</span></div><a class="btn pri" href="#p/${esc(last)}">Continue</a>`}}
  else $('cont').hidden=true;
}
$('levels').onclick=e=>{const t=e.target.closest('.tile');if(t)location.hash='p/'+t.dataset.id};
/* make a puzzle on the phone, in the background */
let worker=null;
$('mkGo').onclick=()=>{const n=+$('mkSize').value,l=+$('mkLevel').value;
  if(n===5&&l>3){$('mkStatus').textContent='5 × 5 puzzles are too small to be harder than Medium. Try 10 × 10 or 15 × 15.';return}
  if(n===10&&l===5){$('mkStatus').textContent='Fiendish puzzles are rare at 10 × 10, so this may take a while or come out Tricky.'}
  else $('mkStatus').textContent='Making a puzzle…';
  $('mkGo').disabled=true;
  try{worker=worker||new Worker('worker.js')}catch(e){worker=null}
  const done=r=>{$('mkGo').disabled=false;if(!r){$('mkStatus').textContent='No puzzle found that time. Try again.';return}
    const id='c'+Date.now().toString(36),k=Object.keys(store.custom).length+1;
    store.custom[id]={name:`My puzzle ${k}`,w:r.w,h:r.h,s:r.s,stars:r.stars,cnt:r.cnt,made:Date.now()};persist();
    $('mkStatus').textContent=r.stars===l?'':`Closest found: ${STARS[r.stars]}.`;location.hash='p/'+id};
  if(worker){worker.onmessage=e=>done(e.data.result);worker.postMessage({n,level:l,seed:Date.now()%2147483000+1})}
  else setTimeout(()=>done(NG.generate(n,l,Date.now()%2147483000+1)),20)};
/* install */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;$('install').hidden=false;$('installHint').hidden=true});
$('install').onclick=async()=>{if(!installEvt)return;installEvt.prompt();await installEvt.userChoice.catch(()=>{});installEvt=null;$('install').hidden=true};
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('getapp').hidden=true;
/* ---------- play ---------- */
let P=null,G=[],hist=[],mode=1,hint=null,hintStage=0,hintsUsed=0,base=0,t0=0,solved=false,bad=new Set(),auto=null;
let cellEls=[],rcEls=[],ccEls=[];
const ix=(r,c)=>r*P.w+c;
const secs=()=>solved?base:base+Math.floor((Date.now()-t0)/1000);
async function openPuzzle(id){
  const p=await getPuzzle(id);if(!p){location.hash='';return}
  P=p;const pr=store.prog[id];G=pr&&pr.g&&pr.g.length===p.w*p.h?pr.g.slice():new Array(p.w*p.h).fill(0);
  hist=[];hint=null;hintStage=0;hintsUsed=pr?pr.h||0:0;base=pr?pr.t||0:0;t0=Date.now();solved=false;bad.clear();stopAuto();
  if(store.done[id]&&!pr){G=P.sol.map(v=>v?1:2);solved=true;base=store.done[id].t;hintsUsed=store.done[id].h}
  store.last=id;persist();
  $('pName').textContent=p.name;draw();coach();rules();
}
function saveProg(){if(!P||solved)return;store.prog[P.id]={g:G,t:secs(),h:hintsUsed};store.last=P.id;persist()}
document.addEventListener('visibilitychange',()=>{if(!P||solved)return;if(document.visibilityState==='hidden'){base=secs();saveProg()}else t0=Date.now()});
function draw(){
  const b=$('board'),W=$('wrapb').clientWidth||360,maxC=Math.max(1,...P.cols.map(c=>c.length));
  const rwOf=f=>Math.ceil(Math.max(...P.rows.map(r=>(r.length?r:[0]).reduce((a,x)=>a+String(x).length*.62*f+.42*f,0)))+10);
  let c=36,f=14;for(let k=0;k<3;k++){f=Math.max(12,Math.min(16,c*.5));c=Math.floor((Math.min(W,720)-rwOf(f))/P.w);c=Math.max(16,Math.min(46,c))}
  const rw=rwOf(f),chh=Math.ceil(maxC*f*1.2+8);
  b.style.gridTemplateColumns=`${rw}px repeat(${P.w},${c}px)`;b.style.gridTemplateRows=`${chh}px repeat(${P.h},${c}px)`;b.style.fontSize=f+'px';
  const parts=['<div></div>'];
  P.cols.forEach((cl,j)=>parts.push(`<div class="cc" id="cc${j}">${(cl.length?cl:[0]).map(x=>`<span>${x}</span>`).join('')}</div>`));
  for(let r=0;r<P.h;r++){parts.push(`<div class="rc" id="rc${r}">${(P.rows[r].length?P.rows[r]:[0]).map(x=>`<span>${x}</span>`).join('')}</div>`);
    for(let j=0;j<P.w;j++){const k=[(j+1)%5===0||j===P.w-1?'r5':'',(r+1)%5===0||r===P.h-1?'b5':'',j===0?'l0':'',r===0?'t0':''].join(' ');
      parts.push(`<div class="cell ${k}" data-i="${ix(r,j)}"></div>`)}}
  b.innerHTML=parts.join('');cellEls=[...b.querySelectorAll('.cell')];rcEls=P.rows.map((_,r)=>$('rc'+r));ccEls=P.cols.map((_,j)=>$('cc'+j));paint();
}
const runs=a=>{const r=[];let n=0;for(const v of a){if(v===1)n++;else if(n){r.push(n);n=0}}if(n)r.push(n);return r};
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
function paint(){
  let hr=-1,hc=-1;const tf=new Map();
  if(hint&&hint.cells&&!hint.mistake){if(hint.kind==='r')hr=hint.i;else hc=hint.i}
  if(hint&&hint.cells&&hintStage>=2)for(const[i,v]of hint.cells)tf.set(i,hint.mistake?-1:v);
  cellEls.forEach((el,i)=>{const r=Math.floor(i/P.w),c=i%P.w,v=G[i],t=tf.get(i);
    el.classList.toggle('f',v===1);el.classList.toggle('x',v===2);el.classList.toggle('hl',r===hr||c===hc);
    el.classList.toggle('tf',t===1&&!v);el.classList.toggle('tx',t===2&&!v);el.classList.toggle('bad',bad.has(i)||t===-1)});
  rcEls.forEach((el,r)=>{el.classList.toggle('done',same(runs(G.slice(r*P.w,r*P.w+P.w)),P.rows[r]));el.classList.toggle('hl',r===hr)});
  ccEls.forEach((el,j)=>{const col=[];for(let r=0;r<P.h;r++)col.push(G[ix(r,j)]);el.classList.toggle('done',same(runs(col),P.cols[j]));el.classList.toggle('hl',j===hc)});
  $('board').classList.toggle('solved',solved);$('undo').disabled=!hist.length||solved;$('check').disabled=solved;info();
}
function info(){if(P)$('pInfo').innerHTML=`<span class="stars">${starStr(P.stars)}</span> ${STARS[P.stars]} · ${P.w}×${P.h} · ${fmt(secs())}`}
setInterval(()=>{if(P&&!solved&&!$('play').hidden)info()},1000);
function apply(changes,record=true){if(!changes.length)return;if(record)hist.push(changes.map(([i])=>[i,G[i]]));for(const[i,v]of changes)G[i]=v;
  bad.clear();if(!auto){hint=null;hintStage=0}const was=solved;checkSolved();paint();if(!auto||solved!==was){coach();rules()}saveProg()}
function checkSolved(){if(solved)return;if(P.sol.every((s,i)=>s?G[i]===1:G[i]!==1)){solved=true;base=secs();stopAuto();
  store.done[P.id]={t:base,h:hintsUsed,d:Date.now()};delete store.prog[P.id];persist();G=G.map(v=>v===1?1:2)}}
/* input: tap or drag to fill; right-click, long-press or Cross mode to cross */
let drag=null,pressT=null;const b=$('board');
b.addEventListener('contextmenu',e=>e.preventDefault());
b.addEventListener('pointerdown',e=>{const el=e.target.closest('.cell');if(!el||solved)return;e.preventDefault();stopAuto(true);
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
function touch(i){if(drag.set.has(i))return;if(drag.set.size&&G[i]!==0&&G[i]!==drag.val&&drag.val!==0)return;if(drag.set.size&&drag.val===0&&G[i]!==drag.tgt)return;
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
$('check').onclick=()=>{bad.clear();P.sol.forEach((s,i)=>{if((G[i]===1&&!s)||(G[i]===2&&s))bad.add(i)});hint=null;hintStage=0;paint();
  const n=bad.size,left=G.filter(v=>!v).length;
  $('coach').innerHTML=(n?`<h2>${n} mistake${n>1?'s':''}</h2><p>The squares outlined in red are wrong. Undo back past them, or fix them by hand.</p>`:`<h2>All correct so far</h2><p>Nothing marked is wrong. ${left} square${left===1?'':'s'} still to decide.</p>`)+
  `<div class="acts"><button class="btn pri" type="button" data-a="hint">Hint</button></div>`;pulse()};
/* hints */
function pulse(){const c=$('coach');c.classList.remove('pulse');void c.offsetWidth;c.classList.add('pulse')}
function computeHint(){const w=[];P.sol.forEach((s,i)=>{if((G[i]===1&&!s)||(G[i]===2&&s))w.push(i)});
  if(w.length){const i=w[0],r=Math.floor(i/P.w)+1,c=i%P.w+1;return{mistake:true,cells:[[i,0]],text:`Row ${r}, column ${c} is marked ${G[i]===1?'filled':'empty'}, but it shouldn't be. Clear it before going on${w.length>1?` (there ${w.length===2?'is one more':'are '+(w.length-1)+' more'} after this)`:''}.`}}
  return NG.findStep({w:P.w,h:P.h,rows:P.rows,cols:P.cols,g:G.slice()})||{stuck:true}}
function nextHint(){if(solved)return;
  if(!hint){hint=computeHint();hintsUsed++;hintStage=hint.mistake?2:1}
  else if(hintStage===1)hintStage=2;
  else{const h=hint;hint=null;hintStage=0;apply(h.cells);return}
  paint();coach();rules();saveProg()}
function coach(){const c=$('coach');
  if(solved){c.innerHTML=`<h2>Solved</h2><p>${esc(P.name)} in ${fmt(base)}${hintsUsed?` with ${hintsUsed} hint${hintsUsed>1?'s':''}`:', no hints'}.</p><div class="acts"><button class="btn pri" type="button" data-a="next">Next puzzle</button><a class="btn" href="#">All puzzles</a><button class="btn" type="button" data-a="again">Play again</button></div>`;pulse();return}
  if(!hint){c.innerHTML=`<h2>Stuck?</h2><p class="long">The first tap shows where to look and which rule to use. The second explains the reasoning and marks the squares. The third fills them in, or do it yourself.</p><div class="acts"><button class="btn pri" type="button" data-a="hint">Hint</button><button class="btn" type="button" data-a="auto">Watch it solve</button></div>`;return}
  if(hint.stuck){c.innerHTML=`<h2>Line logic is stuck</h2><p>None of the five rules can place another square from here.</p>`;return}
  if(hint.mistake){c.innerHTML=`<span class="rulebadge">Mistake</span><h2>Fix this first</h2><p>${esc(hint.text)}</p><div class="acts"><button class="btn pri" type="button" data-a="hint">Clear it</button><button class="btn" type="button" data-a="dismiss">I'll fix it</button></div>`;pulse();return}
  const R=NG.RULES[hint.lv];
  c.innerHTML=`<span class="rulebadge">${hint.lv}. ${R.name}</span><h2>Look at ${hint.name.toLowerCase()}</h2>`+
    (hintStage===1?`<p>The <b>${R.name}</b> rule finds something here. ${esc(R.text)}</p>`:`<p>${esc(hint.text)}</p>`)+
    (auto?`<div class="acts"><button class="btn" type="button" data-a="stop">Stop</button></div>`:
    `<div class="acts"><button class="btn pri" type="button" data-a="hint">${hintStage===1?'Explain':'Fill it in'}</button><button class="btn" type="button" data-a="dismiss">${hintStage===1?'Got it':"I'll do it"}</button></div>`);
  pulse()}
$('coach').onclick=async e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
  if(a==='hint')nextHint();else if(a==='dismiss'){hint=null;hintStage=0;paint();coach();rules()}
  else if(a==='auto')startAuto();else if(a==='stop')stopAuto(true);
  else if(a==='again')$('rsYes').click();
  else if(a==='next'){const n=await nextId(P.id);location.hash=n?'p/'+n:''}};
function startAuto(){hint=null;hintStage=0;auto=setInterval(autoStep,2600);autoStep()}
function stopAuto(re){if(!auto)return;clearInterval(auto);auto=null;if(re){hint=null;hintStage=0;if(P){paint();coach();rules()}}}
function autoStep(){if(solved){stopAuto();return}
  if(hint&&hintStage===2&&!hint.mistake&&hint.cells){apply(hint.cells);if(solved)return}
  hint=computeHint();if(hint.mistake||hint.stuck){const h=hint;stopAuto();hint=h;hintStage=2;paint();coach();return}
  hintStage=2;paint();coach();rules()}
function ruleItems(cnt,on){return NG.RULES.slice(1).map((R,k)=>`<li class="${on===k+1?'on':''}"><span class="n">${k+1}</span><b>${R.name}</b><span class="u">${cnt?(cnt[k+1]?cnt[k+1]+' step'+(cnt[k+1]>1?'s':''):'not needed'):''}</span><span class="t">${R.text}</span></li>`).join('')}
function rules(){$('rules').innerHTML=ruleItems(P.cnt,hint&&!hint.mistake&&hint.lv)}
$('rulesAll').innerHTML=ruleItems(null,0);
/* ---------- sharing: a QR code and link for the app, or for one puzzle ---------- */
const BASE=location.origin+location.pathname;
function shareUrl(p){if(!p)return BASE;if(!p.id.startsWith('c'))return BASE+'#p/'+p.id;
  const bits=p.sol.join('');let hex='';for(let i=0;i<bits.length;i+=4)hex+=parseInt(bits.slice(i,i+4).padEnd(4,'0'),2).toString(16);
  return BASE+`#c/${p.w}x${p.h}.${p.stars}.${hex}`}
function qrSVG(url){try{const q=qrcode(0,'M');q.addData(url);q.make();return q.createSvgTag({cellSize:1,margin:2,scalable:true})}catch(e){return''}}
function openShare(kind){const p=kind==='puzzle'?P:null,url=shareUrl(p);
  $('shTitle').textContent=p?'Share this puzzle':'Share Logic Puzzles';
  $('shText').textContent=p?`Scan to open ${p.name} (${p.w}×${p.h}, ${STARS[p.stars]}). Their progress is their own.`:'Scan with a phone camera to open the app. It can then be added to the home screen.';
  $('shQr').innerHTML=qrSVG(url);$('shLink').textContent=url;
  $('shNative').hidden=!navigator.share;$('shApp').hidden=!p;$('shCopy').textContent='Copy link';
  $('shareBox').dataset.url=url;$('shareBox').dataset.name=p?p.name:'';$('shade').hidden=$('shareBox').hidden=false;$('shClose').focus()}
const closeShare=()=>{$('shade').hidden=$('shareBox').hidden=true};
document.addEventListener('click',e=>{const s=e.target.closest('[data-share]');if(s)openShare(s.dataset.share)});
$('shClose').onclick=closeShare;$('shade').onclick=closeShare;$('shApp').onclick=()=>openShare('app');
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('shareBox').hidden)closeShare()});
$('shCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('shareBox').dataset.url);$('shCopy').textContent='Copied'}catch(e){$('shCopy').textContent='Copy failed: press and hold the link'}};
$('shNative').onclick=async()=>{const n=$('shareBox').dataset.name;try{await navigator.share({title:'Logic Puzzles',text:n?`Try this nonogram: ${n}`:'Nonograms with hints that explain the reasoning',url:$('shareBox').dataset.url})}catch(e){}};
/* a shared puzzle made on someone else's phone arrives as #c/<w>x<h>.<stars>.<hex>: keep a copy here */
function importShared(code){const m=code.match(/^(\d+)x(\d+)\.([1-5])\.([0-9a-f]+)$/);if(!m)return null;const w=+m[1],h=+m[2];if(w<2||h<2||w>30||h>30)return null;
  const s=m[4].split('').map(c=>parseInt(c,16).toString(2).padStart(4,'0')).join('').slice(0,w*h);if(s.length!==w*h)return null;
  const have=Object.entries(store.custom).find(([,c])=>c.s===s&&c.w===w);if(have)return have[0];
  const id='c'+Date.now().toString(36),k=Object.values(store.custom).filter(c=>c.shared).length+1;
  store.custom[id]={name:`Shared puzzle ${k}`,w,h,s,stars:+m[3],made:Date.now(),shared:true};persist();return id}
/* ---------- routing ---------- */
let rz;new ResizeObserver(()=>{clearTimeout(rz);rz=setTimeout(()=>{if(P&&!$('play').hidden)draw()},80)}).observe($('wrapb'));
function route(){let h=location.hash.slice(1);if(h.startsWith('c/')){const id=importShared(h.slice(2));history.replaceState(null,'',id?'#p/'+id:'#');h=id?'p/'+id:''}closeShare();stopAuto();if(P&&!solved){base=secs();saveProg()}
  $('restartAsk').hidden=true;
  const m=h.match(/^p\/(.+)$/);
  $('home').hidden=!!m||h==='rules';$('play').hidden=!m;$('rulesView').hidden=h!=='rules';
  if(m)openPuzzle(m[1]);else{P=null;renderHome()}
  scrollTo(0,0)}
addEventListener('hashchange',route);route();
}
