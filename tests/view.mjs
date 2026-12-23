// Zoom, FOV, and Camera angle: the closer view is the default (also for old saved settings), the FOV slider does what it says and stays put
// while you throw, and you and the aim ring stay on screen.
// Run: node tests/view.mjs
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const HOOK=`renderer.render=()=>{};window.G={
 go(m,k){mode=m;setMap(k);start();pracOpen=storyOpen=false;$('pready').hidden=$('story').hidden=true;player.inv=1e9;for(let i=0;i<120;i++){update();render()}},
 run(n,hold){const fovs=new Set(),p=()=>fovs.add(cam.fov.toFixed(1));for(let i=0;i<n;i++){holding=!!hold;update();render();p()}return[...fovs]},
 look(n=1){for(let i=0;i<n;i++)render();const at=(x,y,z)=>new V(x,y,z).project(cam),a=at(player.x,player.y,player.z),b=at(player.x,player.y+1.8,player.z);return{fov:cam.fov,tall:(b.y-a.y)/2*innerHeight,me:a.y,ring:at(aimGoal.x,player.y,aimGoal.z).y,opt:{...OPT}}},
 // stand still and hold a throw of this strength
 aim(d,c){for(let i=0;i<100;i++){holding=true;aimDist=d;charge=c;updArc();render()}const r=this.look();holding=false;charge=0;aimDist=13;for(let i=0;i<100;i++)render();return r},
 // how far away the snow at the top of the screen is
 far(){for(let i=0;i<80;i++)render();const f=new V(0,.9,.5).unproject(cam).sub(cam.position);return f.y>=-.001?999:Math.min(999,Math.hypot(f.x,f.z)*cam.position.y/-f.y)},
 // stand on the snow with a tall wall right behind you
 wall(on){const P=player,b=[Math.sin(camYaw)*-4,Math.cos(camYaw)*-4];if(on)walls.push({x:P.x+b[0],z:P.z+b[1],hx:2,hz:2,h:P.y+3.4,y0:0,stand:false});else walls.pop();for(let i=0;i<90;i++)render();return cam.position.y-P.y},
 get high(){return cam.position.y-player.y},
 get stage(){return stage&&stage.zoom}};window.requestAnimationFrame=()=>0;`;
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async(vp,saved)=>{const c=await br.newContext({viewport:vp,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));if(saved)await p.addInitScript(s=>{if(!sessionStorage.t){sessionStorage.t=1;localStorage.sbOpts=s}},JSON.stringify(saved));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());const load=async()=>{await p.goto(url);await p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:120000,polling:100})};await load();
  p.load=load;p.opt=()=>p.evaluate(()=>G.look().opt);p.set=(k,v)=>p.evaluate(([k,v])=>{const e=document.getElementById(k);e.value=v;e.dispatchEvent(new Event('input'))},[k,v]);return p};
const pad={width:1180,height:820},phone={width:844,height:390},tall={width:390,height:844};
// aim follows the camera: once for everybody, and it can be changed back
{const p=await open(pad,{v:1,zoom:70,face:1});let o=await p.opt();ok('default: aim follows the camera, and nothing else moves',o.face===0&&o.zoom===70&&o.angle===65,o);
  await p.evaluate(()=>{document.querySelectorAll('[data-o=face] button')[1].click()});await p.load();ok('default: Where I face stays once you pick it',(await p.opt()).face===1);await p.context().close()}
// who gets the closer view
for(const[n,saved,zoom,fov]of[['new player',null,85,35],['saved with the old far view',{zoom:0,fov:40,text:1},85,35],['saved with a picked zoom',{zoom:80,fov:100},80,35],['saved with FOV untouched',{v:2,zoom:50,fov:100},85,35],['saved with a picked FOV',{v:2,zoom:50,fov:20},85,20],['picked wide on purpose',{v:3,zoom:50,fov:100},50,100],['saved far view, picked on purpose',{v:1,zoom:0,fov:30},0,30]]){
  const p=await open(pad,saved),o=await p.opt();ok('default: '+n,o.zoom===zoom&&o.fov===fov&&(!saved||!saved.text||o.text===1),o);
  if(!saved){await p.set('zoom',0);await p.load();ok('default: the far view stays once you pick it',(await p.opt()).zoom===0);await p.evaluate(()=>document.getElementById('oreset').click());ok('default: Reset puts every View slider back',(o=>o.zoom===85&&o.fov===35&&o.angle===65)(await p.opt()))}await p.context().close()}
// phones and iPads start closer, lower, and narrower, whichever way they are held. Computers start in the middle
const at=o=>[o.zoom,o.fov,o.angle].join();
for(const[n,vp,saved,want]of[['new phone',phone,null,'85,35,65'],['new upright phone',tall,null,'85,35,65'],['new iPad',pad,null,'85,35,65'],['new upright iPad mini',{width:744,height:1133},null,'85,35,65'],
  ['phone, untouched middle',phone,{v:3,zoom:50,fov:50,angle:50},'85,35,65'],['phone, picked sliders',phone,{v:3,zoom:35,fov:20,angle:90},'35,20,90'],['phone, one picked',phone,{v:3,zoom:50,fov:75,angle:50},'85,75,65'],['phone, old far view',phone,{zoom:0,fov:100},'85,35,65'],['phone, middle picked later',phone,{v:4,zoom:50,fov:50,angle:50},'50,50,50'],['iPad, untouched middle',pad,{v:3,zoom:50,fov:50,angle:50},'85,35,65']]){
  const p=await open(vp,saved);let o=at(await p.opt());ok('start: '+n,o===want,o);await p.setViewportSize({width:vp.height,height:vp.width});await p.load();o=at(await p.opt());ok('start: '+n+', turned',o===want,o);
  await p.evaluate(()=>document.getElementById('oreset').click());o=at(await p.opt());ok('start: '+n+', Reset',o==='85,35,65',o);await p.context().close()}
for(const saved of[null,{v:3,zoom:50,fov:50,angle:50}]){const c=await br.newContext({viewport:{width:640,height:400}}),p=await c.newPage();if(saved)await p.addInitScript(s=>{localStorage.sbOpts=s},JSON.stringify(saved));await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:120000,polling:100});const o=at(await p.evaluate(()=>G.look().opt));ok('start: computer'+(saved?' with saved settings':''),o==='50,50,50',o);await c.close()}
{const p=await open(phone);const t=await p.evaluate(()=>['zoom','fov','angle'].map(k=>document.querySelector('#opts [data-k='+k+'] em').textContent).join());ok('start: a phone shows 85%, 42°, and 65%',t==='85%,42°,65%',t);await p.context().close()}
await Promise.all([['iPad',pad],['iPhone',phone],['iPhone tall',tall]].map(async([name,vp])=>{const p=await open(vp);
  for(const[m,k]of[['fight','yard'],['war','trench']]){await p.evaluate(([m,k])=>G.go(m,k),[m,k]);
    for(const z of[0,50,100]){let last=0;const at=`${name} ${m} zoom ${z}`;await p.set('zoom',z);
      for(const f of[100,50,0]){await p.set('fov',f);
        // the size only ever moves one way while the slider settles
        const sizes=await p.evaluate(()=>{const o=[];for(let i=0;i<30;i++)o.push(G.look(4).tall);return o});const end=sizes.at(-1);
        ok(`${at} FOV ${f}: lower looks clearly closer`,end>last*1.2,[last,end]);if(last)ok(`${at} FOV ${f}: no jump while sliding`,Math.max(...sizes)<=end*1.02,sizes);last=end;
        const bad=[];for(const d of[8,13,42])for(const c of[0,.3,.6,1]){const r=await p.evaluate(([d,c])=>G.aim(d,c),[d,c]);if(r.ring>.85||r.ring<-.95||r.me<-.85||r.me>.8)bad.push([d,c,r.ring,r.me])}ok(`${at} FOV ${f}: you and the aim ring stay on screen`,!bad.length,bad)}
      // real throws, long and short
      const fovs=await p.evaluate(()=>[G.run(90,true),G.run(60),G.run(20,true),G.run(60)].flat());ok(`${at}: throwing leaves the FOV alone`,new Set(fovs).size===1,fovs)}}
  for(const z of[0,50,100]){await p.set('zoom',z);const far=[];for(const a of[0,50,100]){await p.set('angle',a);far.push(await p.evaluate(()=>G.far()));const r=await p.evaluate(()=>G.look());ok(`${name} zoom ${z} angle ${a}: you are on screen`,r.me>-.85&&r.me<.6,r)}
    ok(`${name} zoom ${z}: a lower camera sees farther`,far[1]>far[0]*1.3&&far[2]>=far[1],far)}
  await p.set('zoom',50);await p.set('angle',100);const low=await p.evaluate(()=>{G.look(90);return G.high}),up=await p.evaluate(()=>G.wall(true)),back=await p.evaluate(()=>G.wall(false));ok(name+' a wall behind you lifts the camera, then it comes back down',up>low*1.3&&back<low*1.1,[low,up,back]);
  await p.set('angle',50);await p.set('fov',100);await p.click('#pause');await p.click('#howBtn');await p.click('#howTabs [data-t=extras]');await p.click('.set[data-k=hTour] .sh');ok(name+' how-to: Layouts keeps its far view',await p.evaluate(()=>G.stage)===0);
  await p.click('#howTabs [data-t=moves]');ok(name+' how-to: moves use the closer view',await p.evaluate(()=>G.stage)===.5)}));
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
