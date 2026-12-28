// Cozy Controls check: opens the settings panel in the real game, plays every demo, and makes sure a paused match comes back untouched.
// Run: node tests/settings.mjs [folder for screenshots]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
// the page's own loop is off: run(n) steps the game and draws without the slow software renderer
const HOOK=`const draw=renderer.render.bind(renderer);renderer.render=()=>{};window.G={
 go(m,n,k){mode=m;setMap(k);start();pracOpen=storyOpen=false;$('pready').hidden=$('story').hidden=true;for(let i=0;i<n;i++){update();render()}$('pause').click();for(let i=0;i<60;i++)update()},
 run(s){let hits=0,yaw=0,y0=camYaw,top=0,low=1,far=0,was=player;const n=Math.round(s/STEP);for(let i=0;i<n;i++){const d=chars.filter(c=>c.state==='down').length;update();if(chars.filter(c=>c.state==='down').length>d)hits++;render();
   yaw=Math.max(yaw,Math.abs(angD(y0,camYaw)));top=Math.max(top,player.y);low=Math.min(low,1-player.crouch);for(const b of balls)far=Math.max(far,Math.hypot(b.p.x-player.x,b.p.z-player.z))}return{hits,yaw,top,low,far}},
 draw(){camDt=1/60;for(let i=0;i<120;i++)render();draw(scene,cam)},set(k,v){OPT[k]=v;optUI();demoPlay(k)},reset(){OPT=Object.assign({},OPT0);optUI()},
 get s(){return JSON.stringify({state,mode,curMap,matchT,teamScore,myPts,score,camYaw,aimDist,playTime,balls:balls.length,plows:plows.length,words:fts.length,walls:walls.length,lights:['pond','market'].map(k=>{const W=WORLDS[k];return W&&[W.mark.visible,W.mark.material.color.getHex(),W.star&&W.star.material.color.getHex()]}),ammo:$('ammo').querySelectorAll('.full').length,shown:[0,1,2,3].map(i=>$('s'+i).textContent),
  props:scene.children.map(o=>o.visible?1:0).join(''),kb:Object.values(KB).map(K=>[K.n,K.on]),stk:Object.keys(STKS),chars:chars.map(c=>[c.x,c.y,c.z,c.a,c.state,c.ammo,c.team])})},
 get plain(){return!cam.view||!cam.view.enabled},get auto(){return stage&&stage.auto},get on(){return!!stage},get x(){return player.x}};window.requestAnimationFrame=()=>0;`;
const types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':x)};
await Promise.all([['iPad',{width:1180,height:820}],['iPhone',{width:844,height:390}]].map(async([name,vp])=>{
  const c=await br.newContext({viewport:vp,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>ok(name+' no page error',false,e.message));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:120000,polling:100});
  const run=s=>p.evaluate(s=>G.run(s),s),snap=async n=>{if(shots){await p.evaluate(()=>G.draw());await p.waitForTimeout(350);await p.screenshot({path:`${shots}/${name}-${n}.png`})}};
  const tab=t=>p.click(`#tabs [data-t=${t}]`),row=k=>p.click(`.set[data-k=${k}] .sh`);
  // opened from the front page (once before, so everything that loads on first use is there)
  await p.click('#optBtn');await tab('aim');await run(3);await p.click('#odone');const front=await p.evaluate(()=>G.s);await p.click('#optBtn');await tab('view');ok(name+' front page: practice patch shows',await p.evaluate(()=>G.on));await run(1);await snap('front-view');
  // every group fits, and nothing you can press hides under the panel
  for(const t of['view','aim','buttons','game']){await tab(t);await run(.5);
    const r=await p.evaluate(()=>{const c=document.querySelector('#opts .card'),b=c.getBoundingClientRect();return{fit:c.scrollHeight-c.clientHeight,left:b.left,under:['bThrow','bScoop','bJump','stick'].filter(i=>document.getElementById(i).getBoundingClientRect().right>b.left+1),wide:[...c.querySelectorAll('button')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)}});
    ok(`${name} ${t}: fits without scrolling`,r.fit<=1,r.fit);ok(`${name} ${t}: controls stay clear of the panel`,!r.under.length,r.under);ok(`${name} ${t}: words fit`,!r.wide.length,r.wide)}
  // each demo shows the real difference
  const demo=async(t,k,v,s)=>{await tab(t);if(!await p.locator(`.set.open[data-k=${k}]`).count())await row(k);await p.click(`[data-o=${k}] button:nth-child(${v+1})`);return run(s)};
  const aim=[];for(const v of[0,1,2])aim.push((await demo('aim','aim',v,7)).hits);ok(name+' aiming help: 0, 1, and 2 hits',aim.join()==='0,1,2',aim);
  await p.click('[data-o=aim] button:nth-child(2)');await run(1.4);await snap('aim');
  const hold=await demo('aim','power',0,5.4),strong=await demo('aim','power',1,5.4);ok(name+' throw power: throws go far',hold.far>15&&strong.far>10,[hold.far,strong.far]);
  const cam=await demo('aim','face',0,3.4),me=await demo('aim','face',1,3.4);ok(name+' aim follows: view turns only with you',cam.yaw<.01&&me.yaw>.5,[cam.yaw,me.yaw]);
  const slow=await demo('aim','look',0,1.2),fast=await demo('aim','look',2,1.2);ok(name+' turn speed: fast turns more',fast.yaw>slow.yaw*2,[slow.yaw,fast.yaw]);
  // tilt aim: pretend tilts of 12 degrees, once before Throw is held and once while it is
  await tab('aim');await row('aimTilt');ok(name+' tilt strength hides while tilt is off',await p.locator('#tiltRow').isHidden());
  const t0=await demo('aim','aimTilt',0,4.4);const w=[];for(const v of[1,2]){await demo('aim','aimTilt',v,0);w.push((await run(1.5)).yaw);if(v===1){w.push((await run(1.1)).yaw);await run(.5);await snap('tilt')}}
  ok(name+' tilt off: view stays still',t0.yaw<.01,t0.yaw);ok(name+' tilt while throwing: only moves with Throw held, always: moves before',w[0]<.01&&w[1]>.6&&w[2]>.15,w);
  ok(name+' aim follows hides while tilt is on',await p.locator('#faceRow').isHidden()&&await p.locator('#tiltRow').isVisible());
  const k=[];for(const v of[0,1,2])k.push((await demo('aim','aimTiltK',v,1.5)).yaw);ok(name+' tilt strength: half, same, and double',Math.abs(k[1]/k[0]-2)<.1&&Math.abs(k[2]/k[1]-2)<.1,k);await snap('tilt-strength');
  const fits=await p.evaluate(()=>{const c=document.querySelector('#opts .card');return{fit:c.scrollHeight-c.clientHeight,wide:[...c.querySelectorAll('button')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)}});ok(name+' tilt rows fit',fits.fit<=1&&!fits.wide.length,fits);
  await demo('aim','aimTilt',0,.1);
  const f0=await demo('buttons','flick',0,3),f1=await demo('buttons','flick',1,3);ok(name+' flick: Button hops from the button and never ducks, Flick does both',f0.top>.5&&f1.top>.5&&f0.low>.9&&f1.low<.5,[f0,f1]);
  for(const[k,v,s]of[['stick',0,.6],['layout',1,1],['hand',1,.6],['size',2,1.6]]){await demo('buttons',k,v,s);await snap(k)}
  const under=await p.evaluate(()=>{const l=document.querySelector('#opts .card').getBoundingClientRect().left;return['bThrow','bScoop','bJump','stick'].filter(i=>{const b=document.getElementById(i).getBoundingClientRect();return b.right>l+1||b.left<0})});ok(name+' biggest buttons, other thumb: still clear',!under.length,under);
  await tab('game');await run(1);await snap('game');
  // take over, then hand back
  await p.mouse.move(vp.width*.3,vp.height*.5);await p.mouse.down();ok(name+' touch takes over',await p.evaluate(()=>G.auto===false));await p.mouse.up();await run(4.5);ok(name+' demo carries on after a rest',await p.evaluate(()=>G.auto));
  await p.click('#oreset');await p.click('#odone');const back=await p.evaluate(()=>G.s);ok(name+' front page comes back the same',back===front,[front,back]);
  // paused matches come back untouched, down to the picture
  for(const[m,k]of[['fight','yard'],['war','trench'],['practice','field'],['koth','park'],['koth','pond'],['koth','market'],['fight','pond'],['ctf','market'],['ctf','castle'],['fight','train']]){const at=m+' on '+k;await p.evaluate(([m,k])=>G.go(m,k==='train'?1100:500,k),[m,k]);
    const pic=()=>p.evaluate(()=>{G.draw();const c=document.getElementById('c'),k=document.createElement('canvas');k.width=236;k.height=164;const x=k.getContext('2d');x.drawImage(c,0,0,236,164);return[...x.getImageData(0,0,236,164).data]});
    const pa=await pic(),a=await p.evaluate(()=>G.s);
    await p.click('#optBtn');await tab('view');ok(`${name} ${at}: View shows your own match`,!await p.evaluate(()=>G.on));if(at==='fight on yard'){await p.evaluate(()=>{document.getElementById('zoom').value=55;document.getElementById('zoom').dispatchEvent(new Event('input'))});await snap('paused-zoom');await p.evaluate(()=>G.reset())}
    await tab('aim');await run(6);await tab('view');ok(`${name} ${at}: back to the match for View`,!await p.evaluate(()=>G.on));await tab('buttons');await run(3);await p.click('#odone');
    const pb=await pic(),b=await p.evaluate(()=>G.s);ok(`${name} ${at}: match is the same after settings`,a===b,'\n'+a.slice(0,900)+'\n'+b.slice(0,900));
    const off=pa.filter((v,i)=>Math.abs(v-pb[i])>40).length/pa.length;ok(`${name} ${at}: picture is the same after settings`,off<.03,off);await p.evaluate(()=>{document.getElementById('play').click()});await run(1)}
  // move my buttons returns to the panel
  await p.evaluate(()=>document.getElementById('pause').click());await p.click('#optBtn');await tab('buttons');await p.click('#adjBtn');ok(name+' move my buttons hides the panel',await p.locator('#opts').isHidden());await p.click('#adjDone');ok(name+' then brings it back',await p.locator('#opts').isVisible());
  await c.close()}));
// held upright the panel goes across the top: every control stays on the screen, below the panel, and clear of the others
await Promise.all([['iPhone upright',402,812],['small iPhone upright',375,667],['iPad mini upright',744,1133],['iPad upright',820,1180]].map(async([name,width,height])=>{
  const c=await br.newContext({viewport:{width,height},hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>ok(name+' no page error',false,e.message));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:120000,polling:100});
  const look=()=>p.evaluate(()=>{G.run(1);const B=e=>e.getBoundingClientRect(),c=document.querySelector('#opts .card'),b=B(c),ids=['stick','bThrow','bScoop','bJump'],R=ids.map(i=>B(document.getElementById(i))),t=B(document.getElementById('tryMe')),bad=[];
    if(b.left<0||b.right>innerWidth)bad.push('panel off the screen');if(c.scrollHeight>c.clientHeight+1)bad.push('panel scrolls');
    ids.forEach((n,i)=>{const r=R[i];if(r.left<0||r.right>innerWidth||r.bottom>innerHeight)bad.push(n+' off the screen');if(r.top<b.bottom)bad.push(n+' under the panel');
      for(let j=i+1;j<4;j++){const q=R[j],d=Math.hypot((r.left+r.right-q.left-q.right)/2,(r.top+r.bottom-q.top-q.bottom)/2);if(d<(r.width+q.width)/2-2)bad.push(n+' on '+ids[j])}});
    if(t.width&&(t.left<0||t.right>innerWidth||t.top<b.bottom))bad.push('message cut off');
    for(const e of c.querySelectorAll('button'))if(e.offsetWidth&&e.scrollWidth>e.clientWidth+1)bad.push('words too wide: '+e.textContent);
    const m=B(document.getElementById('me'));if(m.width&&(m.left<0||m.right>innerWidth||m.top<b.bottom))bad.push('your gnome is out of view');return bad});
  for(const[btn,tabs]of[['#optBtn',['view','aim','buttons','game']],['#howBtn',['moves','games','solo','extras']]]){await p.click(btn);
    for(const t of tabs){await p.click(`.tabs [data-t=${t}]`);const r=await look();if(shots){await p.evaluate(()=>G.draw());await p.screenshot({path:`${shots}/${name}-${t}.png`})}ok(`${name} ${t}: all in view`,!r.length,r)}
    await p.click('#odone')}
  await p.evaluate(()=>G.set('hand',1));await p.click('#optBtn');await p.click('.tabs [data-t=buttons]');let r=await look();ok(name+' other thumb: all in view',!r.length,r);
  // turning the device while the panel is open, and closing it, both put the picture back
  await p.setViewportSize({width:height,height:width});await p.evaluate(()=>G.run(1));ok(name+' turned sideways: panel is at the side',await p.evaluate(()=>{const b=document.querySelector('#opts .card').getBoundingClientRect();return b.left>innerWidth/2}));
  await p.setViewportSize({width,height});await p.evaluate(()=>G.run(1));await p.click('#odone');ok(name+' closed: picture is back in place',await p.evaluate(()=>{G.run(2);return G.plain}));await c.close()}));
await br.close();srv.close();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
