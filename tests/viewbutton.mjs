// The View button under Pause: opens Zoom, FOV, and Camera angle over the running game, with real touches, also with a thumb on the stick.
// Run: node tests/viewbutton.mjs
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const HOOK=`renderer.render=()=>{};window.E=x=>eval(x);window.requestAnimationFrame=()=>0;`;
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))},wait=ms=>new Promise(r=>setTimeout(r,ms));
const load=async(c)=>{const p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.E&&!document.getElementById('load'),null,{timeout:120000,polling:100});return p};

async function device(name,width,height){
  const c=await br.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await load(c),s=await c.newCDPSession(p),E=x=>p.evaluate(x=>window.E(x),x),is=(n,v,x)=>ok(name+': '+n,v,x);
  const touch=(type,...pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:pts}); // touchEnd lists the fingers to lift
  const go=(m='fight')=>E(`mode='${m}';setMap(modeMap());start();document.querySelectorAll('.ov').forEach(o=>o.hidden=true);pracOpen=storyOpen=false;player.inv=1e9;for(let i=0;i<20;i++){update();render()}0`);
  const box=q=>p.evaluate(q=>{const b=document.querySelector(q).getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height}},q),mid=async(q,id=2)=>{const b=await box(q);return{x:b.x+b.w/2,y:b.y+b.h/2,id}};
  const thumb={x:width*(width<500?.3:.15),y:height*.72,id:1},run={...thumb,y:thumb.y-26};
  const tap=async(q,held)=>{const a=await mid(q),h=held?[run]:[];await touch('touchStart',...h,a);await wait(40);await touch('touchEnd',a);await wait(260)};
  const drag=async(k,to,held)=>{const b=await box('#vpan [data-v='+k+'] input'),y=b.y+b.h/2,x=await E(`OPT.${k}`)/100*(b.w-20)+b.x+10,X=b.x+10+to/100*(b.w-20),h=held?[run]:[];
    await touch('touchStart',...h,{x,y,id:3});for(let i=1;i<=5;i++){await touch('touchMove',...h,{x:x+(X-x)*i/5,y:y+i*4,id:3});await wait(16)}const live=await E(`OPT.${k}`);await touch('touchEnd',{x:X,y:y+20,id:3});await wait(40);return live};
  const open=()=>E(`!$('vpan').hidden`),frames=n=>E(`for(let i=0;i<${n};i++){update();render()}0`);
  await go();await tap('#vw');is('one tap opens it',await open());is('and the game keeps running',await E(`(()=>{const a=playTime;update();return state==='play'&&playTime>a})()`));
  // the numbers match the settings panel, and the picture follows while the finger is still down
  const at=()=>E(`({fov:cam.fov,d:cam.position.distanceTo(player.pts[2]),low:lowGoal})`);await E(`player.x=0;player.z=0;0`);
  for(const held of[0,1]){const w=held?', thumb running':'';await E('Object.assign(OPT,OPT0);viewUI();0');await go();if(held){await touch('touchStart',thumb);await touch('touchMove',run);await wait(30);is('the thumb runs',await E('joy.dy<-.3'))}
    if(!await open())await tap('#vw',held);is('it opens'+w,await open());
    await E(`setView('zoom',80);0`);await frames(60);const a=await at();is('Zoom slides'+w,await drag('zoom',20,held)===20,await E('OPT.zoom'));await frames(90);const b=await at();is('and the view moves back'+w,b.d>a.d*1.3,[a,b]);
    is('FOV slides'+w,await drag('fov',90,held)===90,await E('OPT.fov'));await frames(90);is('and the view gets wider'+w,(await at()).fov>b.fov+3);
    is('Camera angle slides'+w,await drag('angle',10,held)===10,await E('OPT.angle'));
    is('both places show the same'+w,await p.evaluate(()=>['zoom','fov','angle'].every(k=>{const a=document.querySelector('#vpan [data-v='+k+']'),b=document.querySelector('#opts [data-k='+k+']');return a.querySelector('em').textContent===b.querySelector('em').textContent&&a.querySelector('input').value===b.querySelector('input').value})));
    is('and it is saved'+w,await p.evaluate(()=>{const o=JSON.parse(localStorage.sbOpts);return o.zoom===20&&o.fov===90&&o.angle===10}));
    if(held){is('the thumb still runs after all that',await E('joy.id!==null&&joy.dy<-.3'));is('and the view was not turned',await E('look.id===null'))}
    await tap('#vw',held);is('a second tap closes it'+w,!await open());if(held)await touch('touchEnd',run)}
  // a finger that never says it lifted
  await go();await tap('#vw');const m=await mid('#vpan [data-v=zoom] input',5);await touch('touchStart',m);await wait(30);await E(`dispatchEvent(new Event('blur'));0`);is('leaving the app lets go of a slider',await E('vDrag.size===0'));await touch('touchEnd',m);
  // Pause still wins its own spot, and closes the panel
  await tap('#pause');await E('render();0');is('Pause works and closes it',await E(`state==='paused'`)&&!await open());
  await go();await tap('#vw');await E(`tuneOn(true);render();0`);is('Settings closes it',!await open());await E('tuneOn(false);0');
  // it covers no button and no gnome
  for(const m of['fight','war','siege','practice'])for(const hand of[0,1]){await E(`Object.assign(OPT,OPT0,{hand:${hand}});optUI();0`);await go(m);await E(`viewOpen(true);render();0`);await wait(230);
    const hit=await p.evaluate(()=>{const R=i=>document.getElementById(i).getBoundingClientRect(),o=[];for(const a of['vw','vpan'])for(const i of['pause','gear','emo','bBuild','bThrow','bScoop','bJump',...a==='vw'?['score','obj','stick']:[]]){const p=R(a),q=R(i);if(p.width&&q.width&&document.getElementById(i).checkVisibility({visibilityProperty:true})&&p.left<q.right&&p.right>q.left&&p.top<q.bottom&&p.bottom>q.top)o.push(a+' on '+i)}const v=R('vpan');if(v.left<0||v.bottom>innerHeight)o.push('off screen');return o});
    is(`${m}${hand?', right thumb':''}: covers no buttons`,!hit.length,hit);
    if(m==='fight'){await E('camYaw=player.yaw||0;for(let i=0;i<90;i++)render();0');const g=await E(`(()=>{const v=player.pts[0].clone().project(cam),r=$('vpan').getBoundingClientRect(),x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight;return x>r.left&&x<r.right&&y<r.bottom&&y>r.top})()`);is('and not your own gnome'+(hand?', right thumb':''),!g)}}
  // games with a camera of their own have no View button
  for(const m of['bowl','build','amb']){await go(m);is(m+': no View button',(await box('#vw')).w===0)}
  await c.close()}

async function computer(){const c=await br.newContext({viewport:{width:1280,height:800}}),p=await load(c),E=x=>p.evaluate(x=>window.E(x),x);
  await E(`mode='fight';setMap(modeMap());start();document.querySelectorAll('.ov').forEach(o=>o.hidden=true);desk(true);player.inv=1e9;update();render();0`);await p.mouse.click(400,400);await wait(300);const was=await E('msLocked()');
  await p.keyboard.press('v');await wait(300);ok('computer: V opens it and frees the mouse, with no pause',await E(`!$('vpan').hidden&&!msLocked()&&state==='play'`),was);
  const b=await p.locator('#vpan [data-v=zoom] input').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.mouse.move(b.x+b.width-2,b.y+b.height/2);await p.mouse.up();ok('computer: the mouse slides Zoom',await E('OPT.zoom')===100,await E('OPT.zoom'));
  await p.keyboard.press('v');await wait(300);ok('computer: V closes it and the game goes on',await E(`$('vpan').hidden&&state==='play'`)&&await E('msLocked()')===was,was);
  await p.keyboard.press('v');await wait(200);await p.mouse.click(400,500);await wait(300);ok('computer: a click on the snow closes it too',await E(`$('vpan').hidden&&state==='play'`));await c.close()}

try{await Promise.all([device('iPhone',844,390),device('iPhone in Safari',750,342),device('iPhone upright',390,844),device('iPad',1180,820),device('iPad upright',820,1180),computer()])}catch(e){ok('ran to the end',false,e.stack)}
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
