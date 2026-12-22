// Tilt controls check: plays the real game in a phone- or iPad-sized browser with made-up motion sensor readings.
// Run: node tests/tilt.mjs [folder for screenshots]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const HOOK=`window.G={get s(){return{yaw:camYaw,dist:aimDist,reach:aimReach(),max:maxReach(1),charge,state,x:player.x,z:player.z,mx:player.mx,mz:player.mz,jx:TILT.jx,jy:TILT.jy,zero:TILT.zero,opt:{...OPT}}},set(o){Object.assign(OPT,o);optUI()},
 // the wait is how the game tells a fresh start from play that never stopped
 go(){mode='practice';setMap('field');start();pracOpen=false;storyOpen=false;$('pready').hidden=true;npcs.forEach(c=>{c.x=40;c.z=40});matchT=9999;aimDist=13;return new Promise(r=>setTimeout(r,650))},
 run(n){for(let i=0;i<n;i++)update()},lone(){chars=[player];npcs=[]},hold(v){holding=v;holdT=0}};window.requestAnimationFrame=()=>0;`;
const types={'.html':'text/html','.js':'text/javascript','.png':'image/png'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,x)};
// A held device: attitude matrix (device to world), turned a little at a time; sends both sensor events like a real one
const SENSOR=`(()=>{const M=(a,b)=>a.map(r=>b[0].map((_,j)=>r[0]*b[0][j]+r[1]*b[1][j]+r[2]*b[2][j]));let R,t=1000;const D=Math.PI/180;
 const about=(v,d)=>{const[x,y,z]=v,c=Math.cos(d*D),s=Math.sin(d*D),k=1-c;return[[c+x*x*k,x*y*k-z*s,x*z*k+y*s],[y*x*k+z*s,c+y*y*k,y*z*k-x*s],[z*x*k-y*s,z*y*k+x*s,c+z*z*k]]};
 const tr=m=>m[0].map((_,j)=>m.map(r=>r[j]));const mul=(m,v)=>m.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]);
 function send(w){const beta=Math.asin(Math.max(-1,Math.min(1,R[2][1]))),cb=Math.cos(beta);let b=beta,g=Math.atan2(-R[2][0],R[2][2]);if(Math.abs(g)>Math.PI/2){b=Math.PI-b;if(b>Math.PI)b-=2*Math.PI;g=Math.atan2(R[2][0],-R[2][2])}
  dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta:b/D,gamma:g/D}));const e=new DeviceMotionEvent('devicemotion',{rotationRate:{alpha:w[0],beta:w[1],gamma:w[2]},interval:16});t+=16;Object.defineProperty(e,'timeStamp',{value:t});dispatchEvent(e)}
 window.S={hold(ang,lean){window.orientation=ang;Object.defineProperty(window,'orientation',{value:ang,configurable:true,writable:true});const a=ang*D;S.right=[Math.cos(a),-Math.sin(a),0];S.upv=[Math.sin(a),Math.cos(a),0];
   R=M(about([1,0,0],lean),about([0,0,1],ang));send([0,0,0])},
  // kind: 'turn' = left about the room's up, 'tip' = top edge toward you, 'lean' = right side down
  move(kind,deg,n=20){for(let i=0;i<n;i++){const d=deg/n,ax=kind==='turn'?mul(tr(R),[0,0,1]):kind==='tip'?S.right:[0,0,-1];R=M(R,about(ax,d));const rate=d/.016;send(ax.map(v=>v*rate));G.run(1)}},rest(n){for(let i=0;i<n;i++){send([0,0,0]);G.run(1)}}}})()`;
async function open(name,vp,ls){const c=await br.newContext({viewport:vp,hasTouch:true,deviceScaleFactor:1}),p=await c.newPage();p.on('pageerror',e=>ok(name+' no page error',false,e.message));
  await p.route(/jsdelivr/,r=>r.abort());if(ls)await p.addInitScript(l=>localStorage.setItem('sbOpts',l),JSON.stringify(ls));
  // stand-in for the iOS question: only a finished tap may ask
  await p.addInitScript(()=>{window.asked=[];for(const E of[DeviceMotionEvent,DeviceOrientationEvent])E.requestPermission=()=>{const t=window.event&&event.type;asked.push(t);return t==='click'?Promise.resolve('granted'):Promise.reject(new Error('NotAllowedError'))}});
  await p.goto(url);await p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:120000});await p.evaluate(SENSOR);return p}
const S=p=>p.evaluate(()=>G.s),near=(a,b,e)=>Math.abs(a-b)<e,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
await Promise.all([['iPad',{width:1180,height:820}],['iPhone',{width:844,height:390}]].map(async([name,vp])=>{
  const p=await open(name,vp);let a=await S(p);ok(name+' starts off',a.opt.tilt===0&&!('gyro'in a.opt));
  await p.evaluate(()=>{document.getElementById('opts').hidden=false});ok(name+' strength row tucked away while off',await p.locator('#tiltRow').isHidden());
  await p.locator('[data-o=tilt] button').nth(1).click();ok(name+' asks for motion on the tap',(await p.evaluate(()=>asked.length))>=2);ok(name+' strength row shows',await p.locator('#tiltRow').isVisible());
  if(shots){await p.locator('#tiltRow').scrollIntoViewIfNeeded();await p.screenshot({path:`${shots}/options-${name}.png`})}
  await p.evaluate(()=>{document.getElementById('opts').hidden=true});
  for(const ang of[90,-90,0])for(const lean of[25,50,85]){const at=`${name} ${ang}° held at ${lean}°`;
    const r=await p.evaluate(async([ang,lean])=>{const o={};G.set({tilt:1,tiltK:1});S.hold(ang,lean);await G.go();G.lone();S.rest(30);o.a=G.s;S.rest(60);o.still=G.s;S.move('turn',20);o.turn=G.s;S.move('tip',8);o.tip=G.s;
      G.set({tilt:2});S.hold(ang,lean);await G.go();G.lone();S.rest(30);S.move('lean',22);S.rest(25);o.lean=G.s;S.move('lean',-22);S.move('tip',-22);S.rest(25);o.fwd=G.s;G.set({tilt:3});S.hold(ang,lean);await G.go();G.lone();S.rest(30);const y=G.s.yaw;S.move('turn',20);S.move('tip',-20);S.rest(20);o.both=G.s;o.by=y;
      G.set({tilt:0});S.rest(2);o.off0=G.s;S.move('turn',30);S.move('tip',10);o.off=G.s;return o},[ang,lean]);
    ok(at+' still = no drift',near(wrap(r.still.yaw-r.a.yaw),0,.001)&&r.still.dist===r.a.dist);
    ok(at+' turning left looks left',near(wrap(r.turn.yaw-r.a.yaw),20*1.8*Math.PI/180,.03)&&near(r.turn.dist,r.a.dist,1),wrap(r.turn.yaw-r.a.yaw).toFixed(3));
    ok(at+' tipping up aims farther',near(r.tip.dist-r.turn.dist,8*1.2,1)&&near(wrap(r.tip.yaw-r.turn.yaw),0,.05),(r.tip.dist-r.turn.dist).toFixed(1));
    ok(at+' leaning right runs right',r.lean.jx>.3&&Math.abs(r.lean.jy)<.25,[r.lean.jx.toFixed(2),r.lean.jy.toFixed(2)]);
    ok(at+' leaning forward runs forward',r.fwd.jy<-.9&&Math.abs(r.fwd.jx)<.1&&Math.hypot(r.fwd.mx,r.fwd.mz)>.9,r.fwd.jy.toFixed(2));
    ok(at+' both: turn aims while tip runs',near(wrap(r.both.yaw-r.by),.628,.06)&&r.both.jy<-.8);
    ok(at+' off = nothing moves',r.off.yaw===r.off0.yaw&&r.off.dist===r.off0.dist&&r.off.jx===0&&r.off.jy===0)}
  // the longer, charged throws: tipping moves the landing spot at the same pace, all the way out, at any zoom
  for(const zoom of[0,100]){const c=await p.evaluate(async zoom=>{const o={};G.set({tilt:1,tiltK:1,zoom,aim:0});S.hold(90,50);await G.go();G.lone();S.rest(30);G.hold(true);S.rest(80);o.a=G.s;S.rest(40);o.still=G.s;S.move('tip',-5);o.near=G.s;S.move('tip',5);S.move('tip',30);o.far=G.s;G.hold(false);G.set({zoom:0,aim:1});return o},zoom),at=`${name} full power, zoom ${zoom}`;
    ok(at+' holds still',c.a.charge===1&&c.still.reach===c.a.reach);ok(at+' tipping 5° nearer moves it 6 m',near(c.a.reach-c.near.reach,6,.6),(c.a.reach-c.near.reach).toFixed(1));ok(at+' reaches the farthest throw',c.far.reach===c.far.max,c.far.reach)}
  if(shots){await p.evaluate(()=>{G.set({tilt:3});render()});await p.screenshot({path:`${shots}/play-${name}.png`})}
  await p.context().close()}));
{const p=await open('old setting',{width:1180,height:820},{gyro:2,look:2});const o=(await S(p)).opt;ok('old Strong gyro aim carries over',o.tilt===1&&o.tiltK===2&&o.look===2&&!('gyro'in o));
  await p.mouse.move(590,5);await p.mouse.down();ok('no motion question before the tap finishes',(await p.evaluate(()=>asked.length))===0);await p.mouse.up();ok('asks again on the first finished tap',(await p.evaluate(()=>asked.join()))==='click,click')}
await br.close();srv.close();console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0);
