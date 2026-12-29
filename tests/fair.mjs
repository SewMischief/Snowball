// Play together, friends on other teams: every team with a person on it is as big and as good as the host's, at every level.
// Run: node tests/fair.mjs [another index.html]   (about 20 seconds). The radio is a stand-in: what the host sends goes straight to a second page, the friend's device.
import{open,ok,done}from'./bench.mjs';
const index=process.argv[2],h=await open({index}),f=await open({index});
const crew=n=>`window.SENT=[];NET.role=1;NET.on=false;NET.sides=0;NET.npc=true;NET.room={j:(m,id)=>SENT.push([JSON.stringify(m),id]),s:(d,id)=>{window.SNAP=[...d]},i(){},leave(){},why:()=>''};NET.peers.clear();for(let i=0;i<${n};i++)NET.peers.set('p'+i,{ok:true,pic:WHO[i+1],name:'',look:null});`;
const go=(m,L,x='')=>`LEV=${L};mode='${m}';selMap='yard';selHill='park';setMap(modeMap());${x}start();`;
const sizes=`[0,1,2,3].map(T=>chars.filter(c=>c.team===T&&!c.leaving&&!c.gone).length)`;
// what a friend's device makes of the host's messages
const hear=async(id='p0')=>{const m=await h.E(`const L=SENT.filter(q=>q[1]==='${id}').map(q=>q[0]);let a=-1;L.forEach((q,i)=>{if(JSON.parse(q).k==='start')a=i});for(let i=0;i<4;i++)netSnapSend();return[L.slice(a),SNAP]`);
  return f.E(`NET.role=2;NET.host='h';NET.room={j(){},s(){},i(){},leave(){},why:()=>''};for(const m of ${JSON.stringify(m[0])})netGot(JSON.parse(m),'h');netSnap(new Int16Array(${JSON.stringify(m[1])}).buffer);for(let i=0;i<4;i++)update();return[chars.map(c=>c.id+':'+c.team).sort().join(),player.team,${sizes}]`)};
for(const[m,n,L,want]of[['fight',1,10,'4,4,8,8'],['fight',1,2,'4,4,4,4'],['fight',2,10,'4,4,4,8'],['fight',3,10,'4,4,4,4'],['ctf',1,8,'4,4,7,6'],['koth',1,10,'4,4,8,8'],['street',1,10,'6,6,0,0'],['street',3,7,'6,6,0,0']]){
  const r=await h.E(`${crew(n)}${go(m,L)}const D=T=>npcs.filter(c=>c.team===T).map(c=>{const D=aiD(c);return[D.err,D.cd,D.many,D.speed].map(v=>v.toFixed(3)).join()}).sort()[0];return[${sizes}.join(),D(0)===D(1),chars.map(c=>c.id+':'+c.team).sort().join()]`),g=await hear();
  ok(`${m}, level ${L}, ${n+1} people: teams with a person are the same size`,r[0]===want,r[0]);ok(`${m}, level ${L}, ${n+1} people: and their gnomes are just as good`,r[1]);ok(`${m}, level ${L}, ${n+1} people: the friend sees the same gnomes on the same teams`,r[2]===g[0]&&g[1]===1,[r[2],g])}
{const r=await h.E(`${crew(1)}NET.sides=1;${go('fight',10)}return ${sizes}.join()`);ok('all on one team: the other teams still grow',r==='4,8,8,8',r)}
{const r=await h.E(`${crew(1)}${go('koth',2)}return[0,1].map(T=>npcs.filter(c=>c.team===T&&c.job==='hill').length).join()`);ok('King of the Hill: as many helpers climb up for the friend',r==='3,3',r)}
// a friend who knocks in the middle of a match
for(const[m,want]of[['fight','4,4,8,8'],['street','6,6,0,0']]){const r=await h.E(`${crew(0)}${go(m,10)}for(let i=0;i<120;i++)update();const was=${sizes}.join();if(mode==='street')stShare(43);NET.peers.set('p0',{ok:false,pic:'🐧',name:'',look:null});netAdmit('p0');for(let i=0;i<9;i++)update();return[was,${sizes}.join(),popFoes().reduce((s,c)=>s+c.lives,0),chars.map(c=>c.id+':'+c.team).sort().join(),chars.filter(c=>c.peer).length]`),g=await hear();
  ok(m+': a team of bad guys shrinks when a friend joins it in the middle',r[0]===(m==='street'?'6,12,0,0':'4,8,8,8')&&r[1]===want&&r[4]===1,r);ok(m+': and the friend sees exactly those',g[0]===r[3],[r[3],g[0]]);if(m==='street')ok('street: their lives stay with the team',r[2]>=38&&r[2]<=43,r[2])}
// level 1: nobody's own flag costs a point
{const r=await h.E(`${crew(1)}${go('ctf',1)}teamScore=[3,3,3,3];flagScored(npcs.find(c=>c.team===2),flags[1]);const a=teamScore.join();teamScore=[3,3,3,3];flagScored(npcs.find(c=>c.team===2),flags[3]);return[a,teamScore.join()]`);ok('level 1: a stolen flag costs the friend no point, same as the host',r[0]==='3,3,4,3'&&r[1]==='3,3,4,2',r)}
// everybody left: alone again, a new level brings the bad guys back
{const r=await h.E(`${crew(1)}${go('fight',10)}netLeave();LEV=2;state='paused';lvFit();const a=${sizes}.join();LEV=10;lvFit();return[a,${sizes}.join()]`);ok('friends gone: changing the level fits the teams again',r[0]==='4,4,4,4'&&r[1]==='4,8,8,8',r)}
ok('no broken gnomes',!(await h.sane()).length&&!(await f.sane()).length&&!h.errs.length&&!f.errs.length,[h.errs,f.errs]);
await done();
