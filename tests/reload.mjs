// The Jump button is hidden until you ask for it (flick the stick up instead), and reloading ducks you out of the way of snowballs.
// Run: node tests/reload.mjs [folder for screenshots]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const HOOK=`const draw=renderer.render.bind(renderer);renderer.render=()=>{};window.E=x=>eval(x);window.D=()=>draw(scene,cam);window.requestAnimationFrame=()=>0;`;
const types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
// every game with running and throwing, and how to start it
const GO={fight:`mode='fight'`,ctf:`mode='ctf'`,koth:`mode='koth'`,street:`mode='street'`,practice:`mode='practice'`,war:`mode='war'`,siege:`mode='siege'`,run:`mode='run'`,zom:`mode='zom'`,yeti:`mode='yeti'`,globe:`mode='globe'`,table:`mode='table'`,moon:`mode='moon'`},FAM={mom:'ezBtn',dad:'dadBtn',sister:'sisBtn',brother:'broBtn'};
const SOLO=`for(const c of npcs){c.brain.cd=99;c.wind=0;c.x=c.x>0?c.x+300:c.x-300}aiThink=()=>{};`;
// throw snowballs at the player from close by on four sides, at a height, and see if one knocks them over
const PELT=`window.pelt=(h,own=npcs.find(c=>c.team!==player.team)||PLOW_OWNER)=>{for(let k=0;k<4;k++){const p=player,d=new V(Math.sin(p.a+k*1.57),0,Math.cos(p.a+k*1.57));balls.length=0;p.inv=0;
  const b={p:new V(p.x+d.x*1.2,p.y+h,p.z+d.z*1.2),v:d.clone().multiplyScalar(-14),t:0,m:ballObj(1),owner:own};balls.push(b);for(let i=0;i<14&&!b.dead;i++){b.v.y=BG*STEP;updBalls();if(p.state!=='up')break}balls.length=0;const hit=p.state!=='up';if(hit){standUp(p);return true}}return false}`;

async function device(name,width,height,desk){
  const c=await br.newContext({viewport:{width,height},hasTouch:!desk,isMobile:!desk,deviceScaleFactor:shots?2:1}),p=await c.newPage(),is=(n,v,x)=>ok(name+': '+n,v,x),E=x=>p.evaluate(x=>window.E(x),x);
  p.on('pageerror',e=>is('no page error',false,e.message));await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.E&&!document.getElementById('load'),null,{timeout:120000,polling:100});
  const see=i=>p.evaluate(i=>document.getElementById(i).checkVisibility(),i),go=n=>E(FAM[n]?`$('menu').hidden=false;$('${FAM[n]}').click();0`:`$('toMenu').click();${GO[n]};diff='easy';setMap(modeMap());start();if(!$('pready').hidden)$('prGo').click();$('story').hidden=true;storyOpen=false;if(mode==='siege')sgOpen();0`),run=n=>E(`for(let i=0;i<${n};i++)update();render();0`);
  const shot=async n=>{if(!shots)return;await E('for(let i=0;i<120;i++)render();D();D();0');await p.waitForTimeout(400);await p.screenshot({path:`${shots}/${name.replaceAll(' ','-')}-${n}.png`})};
  if(desk){await E('desk(true);0');await go('fight');is('a computer has no stick to flick, so the button stays',await see('bJump'));await c.close();return}
  const s=await c.newCDPSession(p),touch=(type,...pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id}))}),at=[width*.2,height*.66];

  // 1. no Jump button, and a real flick up jumps, in every game
  for(const n of[...Object.keys(GO),...Object.keys(FAM)]){await go(n);await run(20);const a=await see('bJump');is(n+(n==='zom'?': the Stack button stays':': no Jump button'),a===(n==='zom'),a);
    is(n+(n==='sister'?': Throw is there, and no Scoop: every landing gives you a snowball':': Throw and Scoop are there'),await see('bThrow')&&await see('bScoop')===(n!=='sister'));
    let hop=0;for(let k=0;k<5&&hop<.3;k++){await E(`npcs.forEach(c=>{c.brain.cd=99});if(player.state!=='up')standUp(player);player.inv=9;player.scoopT=0;joy.lastSwipe=0;0`);await Promise.all([touch('touchStart',[...at,1]),touch('touchMove',[at[0],at[1]-30,1]),touch('touchMove',[at[0],at[1]-60,1])]);hop=await E(`(()=>{let h=0;for(let i=0;i<25;i++){update();h=Math.max(h,player.y-player.gh)}return h})()`);await touch('touchEnd');await run(40)}is(n+': a flick up jumps',hop>.3,hop)}
  await E(`$('swap').hidden=true;0`);await go('fight');await run(5);await shot('nojump');

  // 2. the setting
  await E(`$('pause').click();$('optBtn').click();showSet('buttons','flick');0`);is('the setting says Flick',await p.evaluate(()=>document.querySelector('#opts [data-k=flick] em').textContent)==='Flick');await shot('setting');
  await p.evaluate(()=>document.querySelector('#opts [data-o=flick]').children[2].click());is('Both puts the button back',await see('bJump')&&await E(`loadLS('sbOpts',{}).flick===2`));
  await E(`$('odone').click();0`);for(const n of['fight','mom','sister']){await go(n);is('Both: the button is there in '+n,await see('bJump'))}
  await E('OPT.flick=0;optUI();0');await go('fight');is('with flicks off, the button is there, or nobody could jump',await see('bJump'));await E('OPT.flick=1;optUI();0');is('and gone again with flicks on',!await see('bJump'));

  // 3. reloading ducks you
  for(const n of[...Object.keys(GO),...Object.keys(FAM)]){await go(n);const r=await E(`(()=>{${PELT};for(let i=0;i<20;i++){player.inv=9;update()}${SOLO}if(player.state!=='up')standUp(player);player.duckT=player.scoopT=0;player.gr=true;player.vy=0;if(player.gh>.3)player.y=player.gh;
      for(let i=0;i<20;i++){player.inv=9;update()}const o={};o.stand=pelt(.8);player.ammo=0;player.gr=true;doScoop();o.on=player.scoopT>0;update();o.high=pelt(.8);o.low=pelt(.3);o.lower=Math.min(player.pts[0].y-player.y,9);return o})()`);
    is(n+': a snowball hits you standing',r.stand,r);is(n+': none hits you while you reload',r.on&&!r.high&&!r.low,r)}
  let r=await E(`(()=>{mode='fight';setMap(modeMap());start();${PELT};${SOLO}for(let i=0;i<30;i++)update();const top=()=>player.pts[0].y-player.y,o={up:top()};player.ammo=0;updAmmo();scoopHeld=true;let n=0,safe=0,last=0,full=0;for(;n<600;n++){update();if(n===8)o.down=top();if(player.ammo>=5&&!full)full=n;if(!pelt(.8)){safe++;last=n}}scoopHeld=false;o.safe=safe;o.last=last;o.full=full;
    for(let i=0;i<30;i++)update();player.ammo=2;doScoop();update();o.tap=!pelt(.8);throwBall(player,new V(0,4,8),false,0);o.thrown=pelt(.8);return o})()`);
  is('you go down as low as a duck',r.down<r.up*.72,r);is('holding Scoop keeps you safe until your hands are full',r.full>0&&r.safe>=r.full-1,r);is('and no longer: nobody can hide forever',r.last<=r.full+8,r);is('one tap ducks, and a throw stands you up',r.tap&&r.thrown,r);
  await go('practice');r=await E(`(()=>{${SOLO}for(let i=0;i<30;i++)update();const dist=h=>{player.ammo=0;joy.dy=-1;for(let i=0;i<30;i++)update();const x=player.x,z=player.z;if(h)doScoop();for(let i=0;i<20;i++)update();joy.dy=0;return Math.hypot(player.x-x,player.z-z)};return[dist(0),dist(1)]})()`);is('you are back up to speed as fast as before',r[1]>r[0]*.35,r);
  r=await E(`(()=>{start();${PELT};${SOLO}for(let i=0;i<30;i++)update();const e=npcs.find(c=>c.team!==player.team);Object.assign(e,{x:player.x+4,z:player.z,y:0,ammo:0,scoopT:.3,state:'up',inv:0});update();setPose(e,1);const b={p:new V(e.x,e.y+.8,e.z+1.2),v:new V(0,0,-14),t:0,m:ballObj(1),owner:player};balls.length=0;balls.push(b);for(let i=0;i<14&&!b.dead;i++){b.v.y=BG*STEP;updBalls()}return e.state})()`);is('the other gnomes can still be hit while they reload',r!=='up',r);
  // a linked friend's reload counts on the device that runs the match
  r=await E(`(()=>{start();const c=npcs[0],q={ok:true,c};c.ai=false;c.peer=q;c.ammo=1;c.state='up';c.scoopT=0;c.hideT=0;NET.role=1;NET.on=true;NET.peers.set('x',q);netGot({k:'scoop'},'x');const a=c.hideT;c.hideT=c.scoopT=0;c.ammo=5;netGot({k:'scoop'},'x');const b=c.hideT;NET.peers.clear();NET.on=false;NET.role=0;c.peer=null;c.ai=true;return[a,b]})()`);is('Play together: a friend is safe while filling up, not when full',r[0]>.2&&!(r[1]>0),r);
  if(shots){await go('run');await E(`$('swap').hidden=true;${SOLO}for(let i=0;i<30;i++)update();player.ammo=0;updAmmo();doScoop();for(let i=0;i<9;i++)update();0`);await shot('reload')}
  await c.close()}

await Promise.all([device('iPad',1180,820),device('iPhone',844,390),device('iPhone tall',390,844),device('computer',1280,800,true)]);
await br.close();srv.close();console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
