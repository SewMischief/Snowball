// Bugs found on 12-29: a gnome right in front of the camera, the clock in Snowman on upright phones, and the level row on narrow phones.
// Run: node tests/close.mjs [another index.html]   (about 20 seconds). Each check fails on v82.
import{open,ok,done}from'./bench.mjs';
const index=process.argv[2],p=await open({w:390,h:844,index});
// a gnome who floats up to the camera, as on the moon or in the snow globe
for(const m of['moon','globe','fight']){await p.go(m);await p.steps(30);
  const r=await p.E(`const c=npcs[0],real=update;for(const o of npcs)if(o!==c){o.x=o.z=300;setPose(o,1)}
    for(let i=0;i<40;i++)frame(last+17);const q=cam.position,look=new V();cam.getWorldDirection(look);
    const drawn=c=>c.kid.parts.some(o=>{const K=KB[o.userData.kind],M=new T.Matrix4();K.m.getMatrixAt(o.userData.s,M);return Math.abs(M.elements[0])+Math.abs(M.elements[5])+Math.abs(M.elements[10])>.01}),
      at=d=>{const v=q.clone().addScaledVector(look,d);Object.assign(c,{x:v.x,z:v.z,y:v.y-1.2,vx:0,vz:0,vy:0,state:'up',inv:0,away:false,leaving:false});setPose(c,1);for(let i=0;i<11;i++)c.prev[i].copy(c.pts[i]);cam.updateMatrixWorld();FRU.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));if(typeof nearR!=='undefined')nearR=Math.min(3,q.distanceTo(player.pts[2])*.28);syncKidC(c);return drawn(c)};
    return[at(1.2),at(2),at(6),!!player.kid.parts.length&&drawn(player)]`);
  ok(m+': a gnome right at the camera does not cover the screen, one farther away still shows, and so do you',!r[0]&&!r[1]&&r[2]&&r[3],r)}
// the flag goes with the gnome who carries it
await p.go('ctf');ok('flags: the flag of a gnome right at the camera is hidden, too',...await p.E(`const c=npcs[0],f=flags.find(f=>f.team!==c.team);f.state='carried';f.carrier=c;c.flag=f;for(const o of npcs)if(o!==c){o.x=o.z=300;setPose(o,1)}
  const at=d=>{for(let i=0;i<20;i++){const look=new V();cam.getWorldDirection(look);const v=cam.position.clone().addScaledVector(look,d);Object.assign(c,{x:v.x,z:v.z,y:v.y-1.2,vx:0,vz:0,vy:0});setPose(c,1);for(let k=0;k<11;k++)c.prev[k].copy(c.pts[k]);frame(last+.01)}return f.m.visible},r=[at(1.2),at(8)];return[!r[0]&&r[1],r]`));
await p.close2();
// Snowman from level 7 on: Mom's three wishes and the clock are one line, and all of it is on the screen
const w=await open({w:390,h:844,index});for(const[W,H]of[[360,740],[375,667],[390,844],[402,874],[430,932]])for(const text of[0,1]){await w.turn(W,H);
  const r=await w.E(`LEV=9;OPT.text=${text};optUI();$('menu').hidden=$('over').hidden=true;mode='build';setMap(modeMap());start();for(let i=0;i<5;i++)update();GM.sizes=[1.5,1.1,.8];buildDress();let over=0;const L=[];
    for(const k of SNOW_KEYS)for(let i=1;i<SNOW_PARTS[k].length-1;i++)L.push([k,i]);const wide=k=>L.filter(q=>q[0]===k).map(q=>{GM.wish={[k]:q[1]};update();return[$('goal').firstElementChild.nextElementSibling.offsetWidth,k,q[1]]}).sort((a,b)=>b[0]-a[0])[0];
    GM.wish=Object.fromEntries(SNOW_KEYS.map(wide).sort((a,b)=>b[0]-a[0]).slice(0,3).map(q=>[q[1],q[2]]));update();const g=$('goal'),b=g.getBoundingClientRect(),c=g.lastElementChild.getBoundingClientRect();
    return[/⏰/.test(g.textContent),Math.round(c.right-Math.min(b.right,$('pause').getBoundingClientRect().left)),g.textContent]`);
  ok(`Snowman, ${W} wide${text?', big text':''}: the longest wishes and the clock fit`,r[0]&&r[1]<=0,r)}
// the level row keeps its height, whatever the name of the level is
for(const[W,H]of[[360,740],[375,667],[390,844],[430,932]])for(const text of[0,1]){await w.turn(W,H);
  const r=await w.E(`OPT.text=${text};optUI();$('hud').hidden=$('over').hidden=true;state='menu';mode='fight';pickShow();const o=[];for(let L=1;L<11;L++){pick({LEV:L});o.push(document.querySelector('#pick .chiprow').offsetHeight)}$('pick').hidden=true;return o`);
  ok(`Pick a game, ${W} wide${text?', big text':''}: nothing jumps when the level changes`,Math.max(...r)-Math.min(...r)<2&&r[0]>30,r)}
await done();
