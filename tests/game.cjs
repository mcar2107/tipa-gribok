const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const ctx=new Proxy({},{get:(_,key)=>key==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}});
const canvas={getContext:()=>ctx,style:{}};
const shell={document:{querySelector:()=>canvas,createElement:()=>canvas},window:{},requestAnimationFrame(){},assert,console};
vm.runInNewContext(fs.readFileSync('dist/game.html','utf8').split('<script>')[1].split('</script>')[0]+
`
const debug=false;const tick=(n)=>{for(let j=0;j<n;j++)update(1/120)};
start();down('ArrowRight');
for(let n=0;n<122;n++){if(n===25)down('Space');tick(1)}
assert.equal(bugs[0].hp,0);assert.equal(lives,3);assert(p.vy<0);assert.equal(p.y,205);
loadLevel(2);const boss=bugs[5];p.x=boss.x;p.on=false;p.y=boss.y-57;p.vy=150;tick(1);
assert.equal(boss.hp,2);assert.equal(p.y,boss.y-56);assert(p.vy<0);
console.log('Cap collisions and bounces OK');
start();p.x=1514;tick(1);assert(p.vy< -510);assert.equal(p.auto,true);
start();for(let j of jewels){p.x=j.x;p.y=j.y+11;p.vy=0;tick(1)}assert.equal(found,3);assert.equal(p.shield,1);
loadLevel(1);let ride=rafts[0];p.x=ride.x;p.y=ride.y;tick(1);const dx=p.x-ride.x;tick(100);assert.equal(p.ride,ride);assert(abs(p.x-ride.x-dx)<.01);
loadLevel(2);const bridgeTest=rafts[0];p.x=bridgeTest.x;p.y=bridgeTest.y;tick(1);assert.equal(p.ride,bridgeTest);tick(85);assert.equal(p.ride,null);assert(p.y>bridgeTest.y);tick(220);assert.equal(bridgeTest.t,0);
loadLevel(2);p.x=1915;bugs[5].charge=3.599;tick(1);assert.equal(shockwaves.length,2);p.x=shockwaves[0].x-40;tick(26);assert.equal(lives,2);
console.log('Springs, gems, balloon travel, bridge collapse and recovery, boss attacks OK');
start();down('ArrowDown');tick(2);assert.equal(p.diving,false);assert.equal(p.y,233);
for(const n of [10,48,70]){
 start();down('Space');tick(n);assert(!p.on);const y=p.y;
 down('ArrowDown');keys.delete('ArrowDown');tick(1);assert(p.y>y&&p.diving&&p.vy>=315);
 tick(24);assert(p.on&&!p.diving&&p.y===233)
}
start();p.x=405;p.y=142;p.on=false;p.vy=180;down('ArrowDown');tick(10);assert(p.on&&!p.diving&&p.y===165);
start();p.x=bugs[0].x;p.y=158;p.on=false;down('ArrowDown');tick(13);assert(bugs[0].hp===0&&p.vy<0&&!p.diving&&lives===3);
loadLevel(2);p.x=bugs[5].x;p.y=125;p.on=false;down('ArrowDown');tick(13);assert(bugs[5].hp===2&&p.vy<0&&!p.diving&&lives===3);
loadLevel(1);p.x=rafts[0].x;p.y=130;p.on=false;down('ArrowDown');tick(20);assert(p.on&&p.ride===rafts[0]&&!p.diving);
start();p.x=1514;p.y=171;p.on=false;down('ArrowDown');tick(14);assert(p.auto&&!p.diving&&p.vy<0);
console.log('Dive, landings, rebound and both stomps passed');
let checked=0;
for(let i=0;i<3;i++)for(let j=0;j<maps[i].ledges.length;j++){
 loadLevel(i);bugs=[];tokens=[];
 let row=ledges[j],[a,b,y]=row;
 p.x=a+36;
 p.y=map.land.find(f=>f[0]<=p.x&&f[1]>=p.x)[2];
 const floor=p.y;
 down('Space');
 let highest=floor;
 for(let n=0;n<156;n++){tick(1);highest=Math.min(highest,p.y)}
 assert.equal(highest,y+47);assert.equal(p.y,floor);assert(row.used);assert.equal(prizes.length,0);
 assert.equal(p.shield,j%2?0:1);assert.equal(p.wings>0,!!(j%2));
 keys.delete('Space');down('Space');tick(120);assert.equal(p.shield,j%2?0:1);assert.equal(prizes.length,0);
 if(p.wings){assert(p.wings<14);tick(1800);assert.equal(p.wings,0)}
 if(p.shield){lose(false);assert.equal(p.shield,0);assert.equal(lives,3)}
 p.y=y-2;p.vy=100;tick(10);assert.equal(p.y,y);down('ArrowDown');tick(10);assert.equal(p.y,y);
 checked++
}
console.log('gold blocks tested:',checked);
start();bugs=[];tokens=[];p.x=350;p.y=180;p.on=false;p.vx=201;down('ArrowRight');tick(10);assert.equal(p.x,359);
start();bugs=[];tokens=[];p.x=480;p.y=171;p.on=false;p.vx=-201;down('ArrowLeft');tick(10);assert.equal(p.x,473);
start();bugs=[];tokens=[];p.x=380;down('Space');tick(15);assert.equal(ledges[0].used,false);assert.equal(prizes.length,0);assert(p.y>=212);
start();bugs=[];tokens=[];p.wings=15;down('Space');tick(62);assert(p.y<110);
start();down('ArrowRight');tick(115);assert.equal(lives,2);pause();let pos=p.x;tick(200);assert.equal(p.x,pos);pause();assert.equal(keys.size,0);
start();p.x=574;p.y=234;tick(70);assert.equal(lives,2);assert(p.x<100);
p.x=574;tick(68);p.x=574;tick(68);assert.equal(mode,'lost');advance();assert.equal(lives,3);assert.equal(mode,'play');
start();for(let i=0;i<3;i++){
 let jumps=0,frames=0,hits=0;
 while(mode==='play'&&frames++<7200){
  const b=bugs.find(b=>b.hp);
  let target=b?b.x:world-11;
  const next=map.land.find(f=>f[0]>p.x);
  const land=map.land.find(f=>p.x>=f[0]&&p.x<=f[1]);
  const gap=land&&next&&land[1]-p.x<24&&target>land[1];
  let dx=target-p.x,aim=dx-p.vx*.07;
  keys.delete('ArrowRight');keys.delete('ArrowLeft');
  const jumpFromRaft=p.ride&&!p.ride.fragile&&(i!==0||p.x>1560&&p.x<1700)&&p.x>=p.ride.x-6;
  const bridge=i===2&&land&&[390,1232].includes(land[1]);
  const onSpring=p.auto&&i===0&&p.x>=630&&p.x<1890&&p.y<216&&!combo;
  if((!p.auto||onSpring)&&abs(aim)>3)down(aim>0?'ArrowRight':'ArrowLeft');
  if(p.on&&(jumpFromRaft||gap&&!bridge||b&&abs(dx)<(b.z===2?103:81)&&land&&b.x<land[1]||p.ride?.fragile&&(p.x>547&&p.x<600||p.x>1270&&p.x<1320))){keys.delete('Space');down('Space');jumps++}
  let oldLives=lives;
  if(debug&&buffer>0&&p.on)console.log('jump',round(p.x),p.y);let before=p.x;tick(1);if(lives<oldLives){hits++;if(debug)console.log('hit',before,p.x,frames)}
 }
 console.log('stage',i+1,'mode',mode,'x',p.x,'jumps',jumps,'hits',hits,'coins',coins,'score',score,'hp',bugs.map(b=>b.hp));
 assert.equal(mode,i===2?'win':'clear');advance();
}
assert.equal(stage,0);assert.equal(score,0);assert.equal(mode,'play');
`,shell)
