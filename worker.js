// Makes new puzzles in the background so the page stays responsive.
importScripts('engine.js','tents.js');
onmessage=e=>{const d=e.data;postMessage({result:d.type==='t'?TN.generate(d.n,d.level,d.seed):NG.generate(d.n,d.level,d.seed)})};
