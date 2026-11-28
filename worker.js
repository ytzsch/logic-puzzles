// Makes new puzzles in the background so the page stays responsive.
importScripts('engine.js','tents.js','stars.js');
onmessage=e=>{const d=e.data;postMessage({result:d.type==='t'?TN.generate(d.n,d.level,d.seed):d.type==='s'?SB.generate(d.n,d.level,d.seed):NG.generate(d.n,d.level,d.seed)})};
