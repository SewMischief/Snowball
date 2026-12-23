// The party games: a computer plays each one from start to finish, on every difficulty.
// Run: node tests/party.mjs [bowl]
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname,only=process.argv[2];
const page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','window.E=x=>eval(x);window.requestAnimationFrame=()=>0;renderer.render=()=>{};').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/,'three.min.js').replace(/'https:\/\/cdn\.jsdelivr\.net\/npm\/camera-controls[^']*',/,'');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async g=>{const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>ok(g+' no page error',false,e.message));
  await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x);
  await p.tap('#play');await p.tap(`#modes [data-g=${g}]`);await p.tap('#pickGo');ok(g+' starts from the menu',await p.E(`return state==='play'&&mode==='${g}'&&!!GM`));return p};
const leave=async(p,g)=>{ok(g+' end card',await p.locator('#over').isVisible());await p.tap('#toMenu');await p.E(`mode='fight';setMap('yard');start();for(let i=0;i<60;i++){update();render()}`);
  ok(g+' leaves nothing behind',await p.E(`return !GM&&!document.body.classList.contains('party')&&bT.textContent.includes('Throw')&&player.gr&&npcs.length===NPCS`))};
const TESTS={
  async bowl(){const p=await open('bowl');
    const play=(d,steer)=>p.E(`diff='${d}';start();let n=0,odd=0,big=0;while(state==='play'&&n++<20000){if(GM.phase==='aim'&&GM.t>.2){throwDown();for(let i=0;i<65;i++)update();throwUp()}joy.dx=${steer}?bowlAim():0;update();if(n%6===0)render();if(GM){big=Math.max(big,GM.r);if(!isFinite(GM.x+GM.z+GM.r)||Math.abs(GM.x)>BHILL.hw||GM.pins.some(q=>Math.abs(q.x)>BHILL.hw||q.z>BHILL.back))odd++}}joy.dx=0;return{over:state==='over',pts:myPts,s:n/60,odd,big,rounds:GM.done.length}`);
    for(const d of['easy','normal','hard']){const r=await play(d,true);ok('bowl '+d+' steering',r.over&&!r.odd&&r.rounds===5&&r.pts>25&&r.big>1.8&&r.s<150,r)}
    const r=await play('easy',false);ok('bowl without steering still scores',r.over&&!r.odd&&r.pts>12,r);await leave(p,'bowl')}};
await Promise.all(Object.keys(TESTS).filter(k=>!only||k===only).map(k=>TESTS[k]()));
await b.close();srv.close();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
