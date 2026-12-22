// Tilt aim check: plays the real game in a phone- or iPad-sized browser with made-up motion sensor readings.
// Run: node tests/tilt.mjs [folder for screenshots]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const HOOK=`window.G={get s(){return{yaw:camYaw,dist:aimDist,reach:aimReach(),max:maxReach(1),charge,opt:{...OPT}}},set(o){Object.assign(OPT,o);optUI()},
 go(){mode='practice';setMap('field');start();pracOpen=storyOpen=false;$('pready').hidden=true;chars=[player];npcs=[];matchT=9999;aimDist=20},
 walk(face,t){this.set({aimTilt:t,face,aim:0});this.go();this.hold(false);const a=this.s,x=player.x,z=player.z;let far=0,off=0;for(let i=0;i<240;i++){joy.id=1;joy.dx=Math.cos(i/25);joy.dy=Math.sin(i/25);window.S.rest(1);far=Math.max(far,Math.hypot(player.x-x,player.z-z));off=Math.max(off,Math.abs(camYaw-a.yaw),Math.abs(aimDist-a.dist))}joy.id=null;joy.dx=joy.dy=0;this.set({face:0,aim:1});return{far,off}},
 run(n){for(let i=0;i<n;i++)update()},hold(v){holding=v;holdT=0;charge=0},render};window.requestAnimationFrame=()=>0;`;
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
  // kind: 'turn' = left about the room's up, 'tip' = top edge toward you, 'swivel' = left about the screen's own upright
  move(kind,deg,n=20){for(let i=0;i<n;i++){const d=deg/n,ax=kind==='turn'?mul(tr(R),[0,0,1]):kind==='tip'?S.right:S.upv;R=M(R,about(ax,d));const rate=d/.016;send(ax.map(v=>v*rate));G.run(1)}},rest(n){for(let i=0;i<n;i++){send([0,0,0]);G.run(1)}}}})()`;
async function open(name,vp,ls){const c=await br.newContext({viewport:vp,hasTouch:true,deviceScaleFactor:1}),p=await c.newPage();p.on('pageerror',e=>ok(name+' no page error',false,e.message));
  await p.route(/jsdelivr/,r=>r.abort());if(ls)await p.addInitScript(l=>localStorage.setItem('sbOpts',l),JSON.stringify(ls));
  // stand-in for the iOS question: only a finished tap may ask
  await p.addInitScript(()=>{window.asked=[];for(const E of[DeviceMotionEvent,DeviceOrientationEvent])E.requestPermission=()=>{const t=window.event&&event.type;asked.push(t);return t==='click'?Promise.resolve('granted'):Promise.reject(new Error('NotAllowedError'))}});
  await p.goto(url);await p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:120000});await p.evaluate(SENSOR);return p}
const near=(a,b,e)=>Math.abs(a-b)<e,deg=(a,b)=>Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))*180/Math.PI;
await Promise.all([['iPad',{width:1180,height:820}],['iPhone',{width:844,height:390}]].map(async([name,vp])=>{
  const p=await open(name,vp),o=await p.evaluate(()=>G.s.opt);ok(name+' starts off',o.aimTilt===0&&!('gyro'in o));
  await p.evaluate(()=>{document.getElementById('opts').hidden=false});ok(name+' strength row tucked away while off',await p.locator('#tiltRow').isHidden());
  await p.locator('[data-o=aimTilt] button').nth(1).click();ok(name+' asks for motion on the tap',(await p.evaluate(()=>asked.length))>=2);ok(name+' strength row shows',await p.locator('#tiltRow').isVisible());
  if(shots){await p.locator('#tiltRow').scrollIntoViewIfNeeded();await p.screenshot({path:`${shots}/options-${name}.png`})}
  await p.evaluate(()=>{document.getElementById('opts').hidden=true});
  for(const ang of[90,-90,0])for(const lean of[25,50,85]){const at=`${name} ${ang}° held at ${lean}°`;
    const r=await p.evaluate(([ang,lean])=>{const o={},go=(t,h,k=1)=>{G.set({aimTilt:t,aimTiltK:k});S.hold(ang,lean);G.go();G.hold(h);S.rest(80);return G.s};
      o.i=go(1,false);S.move('turn',20);S.move('tip',10);o.idle=G.s;
      o.a=go(1,true);S.rest(60);o.still=G.s;S.move('turn',20);o.turn=G.s;S.move('swivel',-20);o.swivel=G.s;S.move('turn',0);
      o.b=go(1,true);S.move('tip',-10);o.near=G.s;S.move('tip',10);o.back=G.s;
      o.c=go(2,false);S.move('turn',20);o.always=G.s;o.d=go(2,false,0);S.move('turn',20);o.calm=G.s;
      o.e=go(1,true);for(let i=0;i<60;i++)S.move('turn',i%2?.02:-.02,1);o.shaky=G.s;
      o.f=go(0,true);S.move('turn',30);S.move('tip',10);o.off=G.s;return o},[ang,lean]);
    ok(at+' while throwing: nothing moves until you hold Throw',r.idle.yaw===r.i.yaw&&r.idle.dist===r.i.dist);
    ok(at+' held still stays still',r.still.yaw===r.a.yaw&&r.still.reach===r.a.reach);
    ok(at+' turning 20° left looks 20° left',near(deg(r.a,r.turn),20,1)&&near(r.turn.reach,r.a.reach,1.5),deg(r.a,r.turn).toFixed(1));
    ok(at+' swivelling the screen right looks right',deg(r.turn,r.swivel)<-10&&deg(r.turn,r.swivel)>-21,deg(r.turn,r.swivel).toFixed(1));
    ok(at+' tipping down 10° aims 5 m nearer, and back',near(r.b.reach-r.near.reach,5,.4)&&near(r.back.reach,r.b.reach,.2)&&near(deg(r.b,r.near),0,.5),(r.b.reach-r.near.reach).toFixed(1));
    ok(at+' always: works without Throw, calm is half',near(deg(r.c,r.always),20,1)&&near(deg(r.d,r.calm),10,1));
    ok(at+' small hand shakes barely show',Math.abs(deg(r.e,r.shaky))<.05);
    ok(at+' off: nothing moves',r.off.yaw===r.f.yaw&&r.off.dist===r.f.dist)}
  // the move stick only moves the dwarf: it never turns the view or shifts the aim while tilt aim is on
  for(const t of[1,2])for(const face of[0,1]){const w=await p.evaluate(([f,t])=>G.walk(f,t),[face,t]);ok(`${name} moving leaves the aim alone (tilt ${t}, aim follows ${face?'where I face':'camera'})`,w.far>2&&w.off===0,`moved ${w.far.toFixed(1)} m`)}
  {const w=await p.evaluate(()=>G.walk(1,0));ok(name+' with tilt off, "Where I face" still works',w.off>.1)}
  // the thumb on Throw drags the view like a shooter's fire button: it moves with the thumb and stops with it
  for(const on of[1,0]){await p.evaluate(on=>{G.set({aimTilt:on});G.go();document.getElementById('hud').hidden=false},on);const b=await p.locator('#bThrow').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
    await p.mouse.move(x,y);await p.mouse.down();const a=await p.evaluate(()=>G.s);await p.mouse.move(x-30,y,{steps:3});const m=await p.evaluate(()=>G.s),e=await p.evaluate(()=>{G.run(30);return G.s});await p.mouse.up();
    if(on)ok(name+' dragging Throw turns the view with the thumb',near(deg(a,m),8.6,.3)&&e.yaw===m.yaw,deg(a,m).toFixed(1));else ok(name+' with tilt off, Throw still steers like today',m.yaw===a.yaw&&deg(m,e)>10)}
  if(shots){await p.evaluate(()=>{G.set({aimTilt:1});G.render()});await p.screenshot({path:`${shots}/play-${name}.png`})}
  await p.context().close()}));
{const p=await open('old setting',{width:1180,height:820},{gyro:2,look:2});const o=await p.evaluate(()=>G.s.opt);ok('old gyro aim carries over',o.aimTilt===1&&o.look===2&&!('gyro'in o));
  await p.mouse.move(590,5);await p.mouse.down();ok('no motion question before the tap finishes',(await p.evaluate(()=>asked.length))===0);await p.mouse.up();ok('asks again on the first finished tap',(await p.evaluate(()=>asked.join()))==='click,click')}
await br.close();srv.close();console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0);
