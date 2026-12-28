// An update clears Snowball's own old offline copies, and leaves the other games on the same site alone.
// Also: Wi-Fi that is connected but never answers opens the saved game after 4 seconds.
// Run: node tests/offline.mjs
import fs from'node:fs';import vm from'node:vm';
const src=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8'),now=/C='([^']+)'/.exec(src)[1],names=new Set(['snowball-v1','snowball-v28',now,'dodgy-v3','field-day-v2']),on={};
const self={addEventListener:(n,f)=>on[n]=f,skipWaiting(){},clients:{claim(){}}},caches={keys:async()=>[...names],delete:async k=>names.delete(k)};
vm.runInNewContext(src,{self,caches});let work;on.activate({waitUntil:p=>work=p});await work;
const got=[...names].join(),want=[now,'dodgy-v3','field-day-v2'].join(),good=got===want;
console.log(good?'ok   only its own old copies are cleared':'FAIL kept '+got+', wanted '+want);
// a page load on Wi-Fi that never answers
const on2={},saved={ok:true,saved:true};let ans;vm.runInNewContext(src,{self:{addEventListener:(n,f)=>on2[n]=f,skipWaiting(){},clients:{claim(){}},location:{origin:'https://x.test'}},location:{origin:'https://x.test'},URL,setTimeout,Promise,fetch:()=>new Promise(()=>{}),caches:{match:async()=>saved,open:async()=>({put(){}}),keys:async()=>[]}});
on2.fetch({request:{method:'GET',mode:'navigate',url:'https://x.test/snowball/'},respondWith:p=>ans=p});
const r=await Promise.race([ans,new Promise(f=>setTimeout(f,7000,null))]),opens=r===saved;console.log(opens?'ok   dead Wi-Fi opens the saved game':'FAIL dead Wi-Fi never opens the game');
process.exit(good&&opens?0:1);
