// A gnome between you and the camera turns see-through, so you never lose sight of yourself (v85).
// Run: node tests/seethru.mjs [another index.html] [folder for pictures]   (about 50 seconds). ONLY='cover|walk|near|carry|empty|games' runs one part
//
// How much of you shows is measured on the real picture: draw it with you and without you, and see how much of the difference is left once a gnome stands in the way.
// 1 = all of you shows, 0 = nothing does. Time stands still meanwhile, so nothing else moves
import{open,ok,done}from'./bench.mjs';
const index=process.argv[2]&&process.argv[2].endsWith('.html')?process.argv[2]:undefined,pics=process.argv[index?3:2],on=n=>!process.env.ONLY||process.env.ONLY.split(',').includes(n);
const STILL=`window.TT={};const REAL=renderer.render.bind(renderer);let real=false;renderer.render=(a,b)=>{if(real)REAL(a,b)};window.C9=npcs.find(c=>c.state==='up'&&!c.away&&!c.hide)||npcs[0];const C=C9;performance.now=()=>1e6;for(const o of npcs)if(o!==C){o.away=true;o.x=o.z=300;setPose(o,1)}
  Object.assign(player,{state:'up',inv:0,vx:0,vy:0,vz:0});setPose(player,1);update=()=>{};AQ.t=-1e9;flakes.visible=sparkles.visible=glitter.visible=false;balls=[];
  // s: how far behind you (toward the camera), side: how far to your right
  TT.put=(s,side=0,up=0)=>{const q=cam.position,p=player.pts[2],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);Object.assign(C,{x:p.x+dx/l*s+dz/l*side,z:p.z+dz/l*s-dx/l*side,y:player.y+up,vx:0,vy:0,vz:0,state:'up',inv:0,away:false,hide:false,leaving:false,a:camYaw,walkAmt:0,crouch:0});setPose(C,1);for(let i=0;i<11;i++)C.prev[i].copy(C.pts[i])};
  TT.gone=()=>{C.away=true;C.x=C.z=300;setPose(C,1)};TT.draw=n=>{for(let i=0;i<n;i++)frame(last+17)};
  const G=renderer.getContext(),W=G.drawingBufferWidth,H=G.drawingBufferHeight;TT.snap=()=>{const a=new Uint8Array(W*H*4);real=true;render();G.readPixels(0,0,W,H,G.RGBA,G.UNSIGNED_BYTE,a);real=false;return a};TT.real=v=>{real=v};
  const diff=(a,b)=>{let s=0;for(let i=0;i<a.length;i+=4)for(let j=0;j<3;j++)s+=Math.abs(a[i+j]-b[i+j]);return s};
  TT.you=()=>{player.inv=.15;const a=TT.snap();player.inv=.25;const b=TT.snap();player.inv=0;return diff(a,b)}; // with and without you: the blink after a hit hides you
  TT.gone();TT.draw(240);TT.all=TT.you();TT.shows=()=>+(TT.you()/TT.all).toFixed(2);`;
const still=p=>p.E(STILL+'return TT.all');

if(on('cover'))await Promise.all([['phone',390,844],['phone on its side',844,390],['iPad',1024,768]].map(async([n,w,h])=>{const p=await open({w,h,index,draw:true});await p.go('fight');await p.steps(30);await still(p);
  const r=await p.E(`const o={};for(const s of[1.2,2,3.2]){TT.put(s);TT.draw(30);o[s]=TT.shows()}return o`);
  ok(n+': you show through a gnome right behind you',Object.values(r).every(v=>v>.6),r);
  if(pics){await p.E('TT.put(1.8,.25);TT.draw(30);TT.real(true);return 0');await p.shot(`${pics}/cover-${w}.jpg`);await p.E('TT.real(false);return 0')}
  const q=await p.E(`TT.put(2);TT.draw(30);const a=TT.snap();TT.gone();TT.draw(30);const b=TT.snap();let k=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)k++;return k/a.length*400`);
  ok(n+': the gnome can still be seen, it does not vanish',q>.25,q);
  const s=await p.E(`const o={};for(const[k,a]of Object.entries({beside:[0,1.6],front:[-2,0],'behind, off to the side':[3,2.2]})){TT.put(...a);TT.draw(30);o[k]=KB.coat.M.count}return o`);
  ok(n+': a gnome beside you or in front of you stays solid',Object.values(s).every(v=>v===2),s);await p.close2()}));
const page=async(m,o={},f)=>{const p=await open({w:390,h:844,index,...o});await p.go(...m.split(':'));await p.steps(30);await p.E(STILL.replace('TT.all=TT.you()',o.draw?'$&':'0')+'return 0');await f(p);await p.close2()};
await Promise.all([async()=>{if(on('walk'))await page('fight',{},async p=>{
  const w=await p.E(`const o=[];for(let i=0;i<=80;i++){TT.put(2,-4+i*.1);TT.draw(1);o.push(C9.kid.op??1)}let most=0,turns=0,way=0;for(let i=1;i<o.length;i++){const d=o[i]-o[i-1];most=Math.max(most,Math.abs(d));if(d&&Math.sign(d)!==way){way=Math.sign(d);turns++}}return{low:Math.min(...o),end:o[80],most:+most.toFixed(2),turns}`);
  ok('a gnome who walks past behind you fades out and in again softly, once',w.low<.5&&w.end===1&&w.most<.25&&w.turns===2,w);
  const e=await p.E(`TT.gone();TT.draw(60);let n=0,was=false;for(let x=1.6;x>0;x-=.02){for(const s of[x,x+.12,x-.12,x]){TT.put(2,s);TT.draw(3);const v=(C9.kid.op??1)<1;if(v!==was)n++;was=v}}return n`);ok('it never flickers at the edge',e===1,e);
  const r=await p.E(`TT.gone();TT.draw(60);const o=[];for(const s of[-2,-1,0,1,2]){TT.put(2,s);TT.draw(1);o.push(C9.kid.op)}for(let i=0;i<10;i++){TT.put(2,3);TT.draw(1);o.push(C9.kid.op)}return o`);ok('one who only dashes across stays solid',r.every(v=>v===1),r);
  const y=await p.E(`TT.put(-2);TT.draw(30);return[player.kid.op,C9.kid.op]`);ok('you never turn see-through yourself, also not in front of somebody',y[0]===1&&y[1]===1,y);
  const m=await p.E(`TT.put(2);state='menu';TT.draw(30);const o=C9.kid.op;state='play';return o`);ok('on the menu everybody is solid',m===1,m)})},
async()=>{if(on('near'))await page('moon',{},async p=>{const r=await p.E(`const L=cam.position.distanceTo(player.pts[2]),up=cam.position.y-player.pts[2].y,at=(d,n)=>{const s=(L-d)*Math.cos(Math.asin(up/L));TT.put(s,0,(L-d)*up/L);TT.draw(n);return[C9.kid.near,C9.kid.culled,+(C9.kid.op??1).toFixed(2),KB.coat.M.count,(KB.coat.G||0).count]};
    return{hidden:at(1.2,20),back:at(4.2,1),stays:at(4.2,30),aside:(TT.put(-3,0),TT.draw(40),[C9.kid.op,KB.coat.M.count,(KB.coat.G||0).count])}`);
  ok('right at the camera a gnome is hidden, and comes back see-through, not solid',r.hidden[0]&&r.hidden[4]===0&&!r.back[0]&&r.back[2]<.5&&r.back[4]===1&&r.stays[4]===1,r);ok('out of the way it is solid again',r.aside[0]===1&&r.aside[1]===2&&!r.aside[2],r)})},
async()=>{if(on('carry'))await page('ctf',{},async p=>{const r=await p.E(`const f=flags.find(f=>f.team!==C9.team);f.state='carried';f.carrier=C9;C9.flag=f;f.g.visible=true;const look=()=>[f.m.visible,+f.m.material.opacity.toFixed(2),f.m.material.transparent];TT.put(2);snowOn(C9,{v:new V(0,0,9)},1);const dab=()=>dabs.filter(d=>d.t>0&&d.m.visible).length;
    TT.put(-3);TT.draw(40);const a=[look(),dab()];TT.put(2);TT.draw(40);const b=[look(),dab()];TT.put(-3);TT.draw(40);return{a,b,c:[look(),dab()]}`);
  ok('the flag it carries turns see-through with it',r.a[0][1]===1&&!r.a[0][2]&&r.b[0][0]&&r.b[0][1]<.5&&r.b[0][2]&&r.c[0][1]===1&&!r.c[0][2],r);ok('no snow hangs in the air where its hat was',r.a[1]>1&&r.b[1]===0&&r.c[1]===r.a[1],r)})},
async()=>{if(on('empty'))await page('siege',{draw:true},async p=>{const r=await p.E(`const n=()=>{TT.snap();return renderer.info.render.calls};TT.gone();TT.draw(40);const a=n();TT.put(2);TT.draw(40);const b=n(),s=KB.coat.Z&&KB.coat.Z.castShadow&&KB.coat.Z.count;TT.gone();TT.draw(40);return{a,b,c:n(),s}`);
  ok('with nobody in the way, nothing more is drawn',r.a===r.c&&r.b>r.a&&r.b<r.a+30,r);ok('a see-through gnome keeps its shadow',r.s===1,r)})}].map(f=>f()));
// every game: the ones that follow you, and the two you see from the side, where friends wait in front of you
if(on('games')){const L=['run','run:ez','run:dad','run:sis','run:bro','street','war','siege','koth','zom','moon','globe','table','yeti','hop','roll'];let k=0;await Promise.all([0,1,2].map(async()=>{while(k<L.length){const m=L[k++];await page(m,{draw:true},async p=>{
    const r=await p.E(`const o=s=>{TT.put(s);TT.draw(40);return[TT.shows(),C9.kid.op]},a=o(2);return a[1]<1?a:o(1.1)`); // closer where the camera looks down from higher up, and 2 m behind you only covers your boots
    ok(m+': you show through a gnome in the way',(isNaN(r[0])||r[0]>.6)&&r[1]<.5,r)})}})); // not a number: you never blink on the trampolines, so there is nothing to compare
  for(const m of['sling','build'])await page(m,{},async p=>{const r=await p.E(`TT.put(1);TT.draw(40);return C9.kid.op`);ok(m+': seen from the side, everybody stays solid',r===1,r)})}
await done();
