// Makes new puzzles in the background so the page stays responsive.
importScripts('engine.js','tents.js','stars.js','binary.js','lightup.js','sky.js','islands.js');
const GEN={n:NG,t:TN,s:SB,b:BN,l:LU,k:SK,i:IS};
onmessage=e=>{const d=e.data;postMessage({result:(GEN[d.type]||NG).generate(d.n,d.level,d.seed)})};
