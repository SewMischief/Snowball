// Bugs that were fixed once and must stay fixed: the party games, pausing, and the Pick a game card.
// Run: node tests/bugs.mjs
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname;
const page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','window.E=x=>eval(x);window.requestAnimationFrame=()=>0;renderer.render=()=>{};').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/,'three.min.js').replace(/'https:\/\/cdn\.jsdelivr\.net\/npm\/camera-controls[^']*',/,'');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async(width=844,height=390)=>{const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));
  await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:30000});p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x);p.go=(g,n=20)=>p.E(`cardsAway();for(const o of['menu','pick','over'])$(o).hidden=true;mode='${g}';setMap(modeMap());start();for(let i=0;i<${n};i++){update();render()}`);return p};

async function tiles(p){
  const games=await p.E(`return[...$('modes').children].map(b=>b.dataset.g)`);ok('Pick a game: the ten games, and the Test levels',games.join()==='run,fight,ctf,koth,street,bowl,zom,build,practice,war,lab',games);games.pop(); // the test levels are in tests/lab.mjs
  for(const g of games){await p.E(`$('modes').querySelector('[data-g=${g}]').click()`);await p.go(g,120);const r=await p.E(`return[state,curMap===modeMap(),$('modeTip').textContent.length>9,npcs.length>0]`);ok('Pick a game: '+g+' starts',r.join()==='play,true,true,true',r)}
  // Boing Boing is still a sticker, so there must still be something to bounce on
  await p.go('fight');ok('the yard keeps its trampolines',await p.E(`const q=tramps[0];Object.assign(player,{x:q.x,z:q.z,y:q.h+1,vx:0,vz:0,vy:-3,gr:false});let top=0;for(let i=0;i<90;i++){update();top=Math.max(top,player.y)}return top>q.h+2`))}
async function upright(){for(const[w,h]of[[390,844],[375,667],[360,640]]){const p=await open(w,h);await p.go('fight');
  const r=await p.E(`const o=[],R=i=>$(i).getBoundingClientRect();for(const layout of[0,1])for(const size of[0,1,2])for(const hand of[0,1]){Object.assign(OPT,{layout,size,hand});optUI();const s=R('stick');for(const i of['bScoop','bThrow','bJump','ammo']){const k=R(i);if(k.left<s.right&&k.right>s.left&&k.top<s.bottom&&k.bottom>s.top)o.push([i,layout,size,hand].join())}}return o`);
  ok('held upright, no button covers the stick, '+w+' wide',!r.length,r);await p.context().close()}}
async function rest(p){
  await p.go('zom');let r=await p.E(`GM.phase='wave';GM.queue=[[0,0]];GM.cd=99;const at=[];for(const c of[player,npcs[0]]){c.x=0;c.z=-8;c.y=0;c.inv=0;setPose(c,1);c.prev.forEach((q,i)=>q.copy(c.pts[i]));const f=zomAdd(0,0);f.x=.5;f.z=-8;zomHug(f,c);GM.foes=[];GM.g.remove(f.m);let n=0;while(c.state!=='up'&&n++<300)update();at.push([c.x,c.z,c.state,c.inv>0])}return{at,say:[...document.querySelectorAll('.ft')].map(d=>d.textContent)}`);
  ok('zombies: a hug only knocks you over',r.at.every(([x,z,s,i])=>s==='up'&&i&&Math.hypot(x,z+8)<4)&&!r.say.some(s=>s.includes('fort')),r);
  for(const m of['bowl','build']){await p.go(m);ok(m+': no throwing target',!await p.E('return arc.visible||ring.visible||pip.visible'))}
  await p.go('build');ok('snowman: no throwing target while Mom looks',!await p.E(`GM.sizes=[1.3,.9,.6];buildDress();buildJudge();update();render();return arc.visible||ring.visible`));
  await p.go('fight');ok('the target is there in a snowball fight',await p.E('return ring.visible'));
  await p.go('bowl');r=await p.E(`for(let i=0;i<30;i++)update();throwDown();for(let i=0;i<30;i++)update();$('pause').click();throwUp();const a=[GM.phase,charge,holding];$('play').click();for(let i=0;i<30;i++)update();a.push(GM.phase);throwDown();for(let i=0;i<30;i++)update();throwUp();a.push(GM.phase);return a`);
  ok('bowling: letting go while paused does not push',r.join()==='aim,0,false,aim,roll',r);
  r=await p.E(`start();GM.bumps=[];GM.pins=GM.pins.slice(0,1);GM.pins[0].x=8;for(let i=0;i<30;i++)update();throwDown();for(let i=0;i<70;i++)update();throwUp();let z=0,n=0;const M=new T.Matrix4();while(GM.phase==='roll'&&n++<3000){update();z=GM.z}GM.track.getMatrixAt(GM.track.count-1,M);return{ball:z,trail:M.elements[14]}`);
  ok('bowling: the trail follows the ball to the end',r.ball>20&&r.ball-r.trail<1,r);
  await p.go('street');r=await p.E(`respawn(player);return fts.map(f=>f.d.textContent)`);ok('no fort, no "Back at your fort!"',r.length&&!r.some(s=>s.includes('fort')),r)}
async function pick(p){
  await p.go('zom',120);const at=()=>p.E(`return[mode,curMap,GM&&GM.cook,LEV,CH,playTime,state,player.x].join()`);await p.E(`player.x=3;GM.cook=7;for(let i=0;i<3;i++)update()`);const was=(await at()).replace(',play,',',paused,');
  await p.E("$('pause').click()");await p.tap('#pickBtn');for(const g of['fight','koth','war','bowl'])await p.tap(`#modes [data-g=${g}]`);await p.tap('#modes [data-g=war]');await p.tap('#chapters button:nth-child(3)');await p.E(`$('lvl').value=8;$('lvl').dispatchEvent(new Event('input'))`);await p.tap('#modes [data-g=koth]');await p.tap('#maps [data-m=pond]');await p.E('for(let i=0;i<5;i++){update();render()}');
  ok('looking at other games leaves yours alone',await at()===was,[await at(),was]);await p.tap('#pickBack');await p.tap('#play');let r=await p.E(`const n=playTime;for(let i=0;i<5;i++)update();return state==='play'&&mode==='zom'&&GM.cook===7&&playTime>n`);ok('Back, then Back to the snow, goes on with your game',r);
  await p.E("$('pause').click()");await p.tap('#pickBtn');r=await p.E(`return[$('modes').querySelector('.on').dataset.g,+$('lvl').value,2,$('maps').hidden]`);ok('the card shows your own game again',r[0]==='zom'&&r[1]===r[2]&&r[3],r);
  await p.tap('#modes [data-g=koth]');await p.tap('#maps [data-m=pond]');await p.E(`$('lvl').value=8;$('lvl').dispatchEvent(new Event('input'))`);await p.tap('#pickGo');r=await p.E(`return[state,mode,curMap,selHill,LEV,!!GM].join()`);ok('Let it snow starts what you picked',r==='play,koth,pond,pond,8,false',r)}
await Promise.all([upright(),open().then(tiles),open().then(rest),open(1180,820).then(pick)]);
await b.close();srv.close();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
