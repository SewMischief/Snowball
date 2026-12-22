// Plays every layout with computer dwarves and checks that nobody gets stuck or lost, and that every hill scores.
// Run: node tests/layouts.mjs   (needs Playwright with Chromium; set NODE_PATH or install it globally)
import{createRequire}from'module';import{execSync}from'child_process';import http from'http';import fs from'fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname;
const page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','window.__E=x=>eval(x);requestAnimationFrame=()=>0;').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/,'three.min.js').replace(/'https:\/\/cdn\.jsdelivr\.net\/npm\/camera-controls[^']*',/,'');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let failed=0;
const games=[...['yard','forest','pond','market','castle','train'].flatMap(m=>[[m,'fight'],[m,'ctf']]),['park','koth'],['pond','koth'],['market','koth']];
await Promise.all([0,1,2].map(async k=>{const p=await b.newPage();p.on('pageerror',e=>{failed++;console.log('FAIL page error',e.message)});
  await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});
  // every page plays with a different gnome, drawn on every layout
  await p.evaluate(k=>window.__E(`for(const n in MINE)ME[n]=1+${k}`),k);
  for(const[m,g]of games.filter((_,i)=>i%3===k)){
    const r=await p.evaluate(([m,g])=>window.__E(`(()=>{setMap('${m}');mode='${g}';start();let n=0,stuck=0,lost=0;for(let i=0;i<3500;i++){update();if(i%6)continue;for(const c of npcs){if(c.state!=='up')continue;n++;if(Math.hypot(c.mx,c.mz)>.5&&c.mv<1)stuck++;const e=EDGE[curMap];if(!isFinite(c.x+c.y+c.z)||(e&&(Math.abs(c.x)>e[0]+1.1||Math.abs(c.z)>e[1]+1.1)))lost++}}render();if(!player.mine||player.look.coat!==myLook().coat)lost++;return{stuck:100*stuck/n,lost,score:teamScore.reduce((a,b)=>a+b,0)}})()`),[m,g]);
    const ok=r.stuck<9&&!r.lost&&(g==='ctf'||r.score>0);if(!ok)failed++;console.log(ok?'ok  ':'FAIL',m,g,`stuck ${r.stuck.toFixed(1)}%, lost ${r.lost}, score ${r.score}`)}}));
await b.close();srv.close();process.exit(failed?1:0);
