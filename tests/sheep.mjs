// The sheep in the first yard of Cocoa Run: it dozes, looks up, and can be petted from every side, in every mode that plays on that layout.
// Run: node tests/sheep.mjs
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname,page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','window.E=x=>eval(x);window.requestAnimationFrame=()=>0;renderer.render=()=>{};');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const T0=`const run=n=>{for(let i=0;i<n;i++){for(const c of npcs)if(c.team)rnHide(c);update();render()}},by=(a,d=2.2)=>{rnPlace(player,SHEEP.x+Math.sin(a)*d,SHEEP.z+Math.cos(a)*d);run(20)};`;
for(const[name,width,height]of[['iPad',1180,820],['iPhone',844,390],['iPhone tall',390,844]]){
  const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await c.newPage(),is=(n,v,x)=>ok(name+': '+n,v,x);p.setDefaultTimeout(9000);p.on('pageerror',e=>is('no page error',false,e.message));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});
  const E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),T0+x);await p.tap('#play');await p.tap('#pickGo');
  let r=await E(`rnPlace(player,24,-95);run(200);const S=GM.sheep;return{hid:$('pet').hidden,shut:S.shut.visible&&!S.open.visible}`);is('it dozes, and there is no Pet button from far away',r.hid&&r.shut,r);
  r=await E(`by(.5);run(60);GM.sheep.t=1;run(1);const q=$('pet').getBoundingClientRect(),hit=[...document.querySelectorAll('#hud .btn,#stick,#pause,#vw,#emo,#score')].filter(e=>{const o=e.getBoundingClientRect();return o.width&&q.left<o.right&&q.right>o.left&&q.top<o.bottom&&q.bottom>o.top}).map(e=>e.id);return{hid:$('pet').hidden,awake:GM.sheep.open.visible,in:q.left>=0&&q.right<=innerWidth&&q.top>=0&&q.bottom<=innerHeight,tall:q.height,hit}`);
  is('close by it wakes up, and Pet shows clear of the other buttons',!r.hid&&r.awake&&r.in&&r.tall>=44&&!r.hit.length,r);
  await p.tap('#pet');r=await E(`const on=player.petT>0;run(60);return{on,hid:$('pet').hidden,d:shDist(),face:Math.abs(angD(player.a,Math.atan2(SHEEP.x-player.x,SHEEP.z-player.z))),hearts:GM.sheep.hearts.filter(h=>h.visible).length}`);
  is('a tap pets it: you step up, face it, and hearts float up',r.on&&r.hid&&r.d<1.35&&r.face<.2&&r.hearts>1,r);
  r=await E(`run(90);return{t:player.petT,hid:$('pet').hidden}`);is('then you can pet it again',!(r.t>0)&&!r.hid,r);
  if(name!=='iPad'){await c.close();continue}
  r=await E(`const o=[];for(let k=0;k<12;k++)for(const y of[0,1.6,3.1,-1.6]){by(k*.5236);camYaw=y;if(!shCan()){o.push([k,'shut']);continue}shPet();let n=0;while(player.petT>0&&n++<300)update();if(n<115||n>125||shDist()>1.35)o.push([k,y,n,shDist()])}rnPlace(player,16.6,-95.9);run(5);if(shDist()<4&&shCan()&&player.x>14.9)o.push('over the fence');return o`);is('from every side, whichever way you look',!r.length,r);
  r=await E(`by(1);shPet();run(30);joy.dx=1;run(3);joy.dx=0;const push=player.petT;by(1);shPet();run(20);throwDown();run(2);throwUp();run(2);return{push,thr:player.petT}`);is('a push on the stick or a throw ends it',!(r.push>0)&&!(r.thr>0),r);
  r=await E(`const go=pet=>{player.petT=0;by(1);if(pet)shPet();run(40);player.inv=0;const f=npcs.find(c=>c.team),q=player.pts[1];balls.length=0;throwBall(f,new V(0,0,0));balls[0].p.copy(q);const hp=GM.hp;updBalls();return hp-GM.hp};return[go(true),go(false)]`);is('nobody can hit you while you pet it',r[0]===0&&r[1]===1,r);
  r=await E(`by(1);run(60);let min=9;for(let k=0;k<8;k++){rnPlace(player,SHEEP.x+Math.sin(k*.785)*2.4,SHEEP.z+Math.cos(k*.785)*2.4);for(let i=0;i<40;i++){camYaw=Math.atan2(SHEEP.x-player.x,SHEEP.z-player.z);joy.dy=-1;update();min=Math.min(min,shDist())}}joy.dy=0;return min`);is('nobody walks through it',r>.8,r);
  for(const id of['ezBtn','dadBtn','sisBtn','broBtn']){r=await E(`$('menu').hidden=false;if(!$('${id}'))return null;$('${id}').click();by(1);const can=shCan();$('pet').click();const on=player.petT>0;run(150);return{can,on,mode}`);is(id+' has the sheep too',r&&r.can&&r.on,r)}
  r=await E(`by(1);shPet();run(10);ezOff();dadOff();kinOff();mode='fight';setMap('yard');start();for(let i=0;i<30;i++){update();render()}shPet();return{hid:$('pet').hidden,pet:player.petT>0}`);is('no button left over in other games',r.hid&&!r.pet,r);
  await c.close()}
await b.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
