
'use strict';
const screenEl=document.querySelector('canvas'),W=512,H=288,ink='#281933',white='#fffbe7',gold='#ffca29';
let g=screenEl.getContext('2d');g.imageSmoothingEnabled=false;
const round=Math.round,abs=Math.abs,sin=Math.sin,cos=Math.cos, min=Math.min,max=Math.max,clamp=(x,a,b)=>min(b,max(a,x));
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function bevel(x,y,w,h,c,r=2){box(x+r,y,w-2*r,h,c);box(x,y+r,w,h-2*r,c);if(r>1)box(x+1,y+1,w-2,h-2,c)}
function oval(x,y,a,b,c){
 for(let i=-b;i<=b;i++){let dx=round(a*Math.sqrt(1-i*i/((b+.3)**2)));box(x-dx,y+i,2*dx+1,1,c)}
}
function seed(s){return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
function layer(w,h,fn){const el=document.createElement('canvas');el.width=w;el.height=h;let old=g;g=el.getContext('2d');g.imageSmoothingEnabled=false;fn();g=old;return el}
function blit(el,x,y){g.drawImage(el,round(x),round(y))}
const specs={
'А':'0e11111f111111','Б':'1f10101e11111e','В':'1e11111e11111e','Г':'1f101010101010','Д':'0f090909091f11','Е':'1f10101e10101f','Ё':'0a001f101e101f','Ж':'1515150e151515','З':'1e01010e01011e','И':'11111315191111','Й':'0a041113151911','К':'11121418141211','Л':'0f090909090919','М':'111b1515111111','Н':'1111111f111111','О':'0e11111111110e','П':'1f111111111111','Р':'1e11111e101010','С':'0f10101010100f','Т':'1f040404040404','У':'1111110f01010e','Ф':'040e1515150e04','Х':'11110a040a1111','Ц':'12121212121f01','Ч':'1111110f010101','Ш':'1515151515151f','Щ':'15151515151f01','Ъ':'1810101e11111e','Ы':'1111111d15151d','Ь':'1010101e11111e','Э':'1e01010f01011e','Ю':'1215151d151512','Я':'0f11110f050911',
'0':'0e11131519110e','1':'040c040404040e','2':'0e11010204081f','3':'1e01010e01011e','4':'02060a121f0202','5':'1f10101e01011e','6':'0e10101e11110e','7':'1f010204040404','8':'0e11110e11110e','9':'0e11110f01010e',
'!':'04040404040004','?':'0e110102040004','-':'0000000e000000','+':'0004041f040400','/':'01010204081010',':':'00040000000400','.':'00000000000004','×':'000a040a000000','E':'1f10101e10101f','S':'0f10100e01011e','C':'0f10101010100f','N':'11191915131311','M':'111b1515111111','R':'1e11111e141211','←':'0004081f080400','↓':'04040404150e04','→':'0004021f020400','▶':'10181c1e1c1810','•':'0000040e040000',' ':'00000000000000'
};
function glyph(s,x,y,z,c){for(let k=0;k<s.length;k++){const f=specs[s[k]]||specs['?'];for(let j=0;j<7;j++){let v=parseInt(f.slice(j*2,j*2+2),16);for(let i=0;i<5;i++)if(v&(16>>i))box(x+(k*6+i)*z,y+j*z,z,z,c)}}}
function label(s,x,y,z=1,c=white,align='center',edge=true){const w=(s.length*6-1)*z;x=round(x-(align==='center'?w/2:align==='right'?w:0));if(edge){for(let i=-1;i<=1;i++)for(let j=-1;j<=2;j++)glyph(s,x+i,y+j,z,ink)}glyph(s,x,y,z,c)}
const pal={k:ink,r:'#f33935',d:'#ad2342',o:'#ff763b',w:'#fff8dd',h:'#ffffff',p:'#ffc690',b:'#e78962',a:'#11c6bc',t:'#00748e',s:'#ff8173',n:'#76364a',y:'#ffc42e',l:'#ffec72',u:'#6553aa',v:'#392e6a',m:'#ab8bff',i:'#e6d6ff',e:'#fe8c26'};
const cap=[
'        kkkkkkkk        ',
'      kkroooooorkk      ',
'    kkorwwwoorrwwwkk    ',
'   koohhwwrrrrrwwwwrk   ',
'  koohhwwprrrrrrppprrk  ',
'  krrrrrrrrrwwrrrrrrdk  ',
' krwwwrrrrrwhhwrrrrrdkk ',
' kwwwwrrrrrwwwwrrwwwrdk ',
'krwwwprrrrrrpprrrwwwrdkk',
'krrrrrrrddddddddrrrrrddk',
'kdrdddkkkppppppkkkkddrdk',
' kddkkpwwwwwwwwwwwpkddk ',
'  kkkpwwwwkwwwwkwwwpkk  ',
'    kpwwwwkwwwwkwwwpk   ',
'    kpwsswwwwwwwwsspk   ',
'     kppwwwkwwkwwwpk    ',
'      kbpppwwwpppbk     ',
'       kkaaaaaaakk      ',
'      kwktteaaatkwk     ',
'      kpkwpppppwkpk     ',
'       kkbbbbbbbkk      '];
// Each character is one 64×64 cell from the supplied PNG, without transparent margins.
const marioColors={'#':'#000000',A:'#a10000',B:'#c44757',C:'#faf449',D:'#c40034',E:'#aba11c',F:'#faefaa',G:'#f7a080',H:'#f7f7f7',I:'#f0f0f0',J:'#f7d5be',K:'#825200',L:'#0043a8',M:'#0087e0',N:'#91e2ff',O:'#854700'};
const marioPixels=[
 '.......AAAAA...',
 '.....AABBCBBA..',
 '....ABBDECFDA..',
 '...ABDD#######.',
 '..ABD##########',
 '.ADD###########',
 '.ADD##GHIGIH##.',
 '.GJ##GGH#J#H...',
 'GKJ##GJH#J#HJK.',
 'GKG###JJGGJJJK.',
 '.GGG#JJ#KGGGGK.',
 '.##GGG#########',
 '..##GGJJ######.',
 '...#KGGGGGGGK..',
 '....ADDAAKKK...',
 '...ABBADKIIIK..',
 '..ADBBBKIIIIIK.',
 '..ADDBBKIIIIIK.',
 '..LADDBDKIIIK..',
 '..LLADDAAKKK...',
 '..LMLAAANNNML..',
 '..LMMMNNNNNML..',
 '...LMMMNNLML...',
 '...LMMMMMLML...',
 '....LLLLLLL....',
 '....OOOO#O#....',
 '....#OOOC#C#...',
 '....########...'
];
const marioStride=[
 '..LMMMMMLMML...',
 '.LMMMLLLLMMML..',
 '.LLLL#..#LLLL..',
 '.#OOO#..#OOOC#.',
 '..#OOC#.######.',
 '...####........'
];
const marioStep=[
 '...LMMMNNLML...',
 '...LMMMMLLML...',
 '..#LLLLLLL#....',
 '.#OOC#.#OOO#...',
 '..###..#OOOC#..',
 '.......######..'
];
function marioFrame(rows){
 return layer(15,28,()=>{
  rows.forEach((row,j)=>{for(let i=0;i<row.length;i++){
   const c=marioColors[row[i]];if(c)box(i,j,1,1,c)
  }})
 })
}
const marioIdle=marioFrame(marioPixels);
const marioWalk=[marioIdle,marioFrame([...marioPixels.slice(0,22),...marioStep]),marioFrame([...marioPixels.slice(0,22),...marioStride]),marioFrame([...marioPixels.slice(0,22),...marioStep])];
const marioHeight=28;
function sprite(rows,x,y,z,flip=false){for(let j=0;j<rows.length;j++){let line=rows[j];for(let i=0;i<line.length;i++){let c=pal[line[i]];if(c)box(x+(flip?23-i:i)*z,y+j*z,z,z,c)}}}
function shoes(x,y,z,phase,col){
 for(let i of [-1,1]){let dx=x+i*(4+abs(phase)*2)*z-3*z,dy=y-4*z-(phase*i>0?2:0)*z;bevel(dx,dy,7*z,4*z,ink,z);box(dx+z,dy+z,5*z,2*z,col);box(dx+2*z,dy+z,2*z,z,pal.p)}
}
function hero(x,y,z=1,facing=1,run=0,air=false,t=clock){
 let bob=air?0:(run?round(sin(t*20)):round(sin(t*4)*.6)),by=y-23*z+bob*z;
 shoes(x,y,z,air?1:run?Math.sign(sin(t*20)):0,pal.n);
 let dx=x-(facing>0?13:-3)*z,dy=by+(16+round(sin(t*8)))*z;
 bevel(dx,dy,10*z,4*z,ink,z);box(dx+z,dy+z,8*z,2*z,pal.a);
 sprite(cap,x-12*z,by,z,facing<0);
 if(t%4>3.85)for(let i of [10,15])box(x+((facing<0?23-i:i)-12)*z,by+12*z,z,z,pal.w)
}
function rival(x,y,z=1,facing=-1,t=clock){
 const frame=mode==='title'?marioIdle:marioWalk[Math.floor(t*11)%4];
 g.save();g.translate(x,y);g.scale(facing*z,z);
 blit(frame,-7,-marioHeight);
 g.restore()
}
function sparkle(x,y,z=1,c=white){box(x-z+1,y-3*z,z*2-1,6*z+1,c);box(x-3*z,y-z+1,6*z+1,2*z-1,c);box(x-z,y-z,2*z+1,2*z+1,c)}
function coin(x,y,t,z=1){
 const w=t===null?5:[5,5,5,4,2,1,2,4][Math.floor(t*9)%8];
 g.save();g.translate(round(x),round(y));g.scale(z,z);
 bevel(-w-1,-8,w*2+3,17,'#713036',3);bevel(-w,-7,w*2+1,15,'#ff8e13',2);bevel(-w,-7,w*2,13,'#ffe43a',2);
 if(w>2){bevel(-w+2,-5,w*2-3,10,'#ea790d',1);box(-w+3,-4,w*2-5,8,'#ffbf11');box(0,-3,1,6,'#fff081');box(-w+1,-5,2,3,white);box(-w+2,-6,3,1,white)}
 g.restore()
}
const heart=[' kk  kk ','krrkkrrk','kwrrrrrk','krrrrrdk',' krrrdk ','  krdk  ','   kk   '];
function hp(x,y,lit){sprite(lit?heart:heart.map(s=>s.replace(/[rdw]/g,'v')),x,y,2)}
const themes=[
 ['#3284f7','#66d7ff','#fffdc3','#fffef2','#c2eaff','#94cdf9','#78c9e9','#4eaddd','#b7f1ee','#52c3a1','#259ca1','#a1eb62','#5ace58','#208556','#b8f846','#70d635','#39ae40'],
 ['#9551c3','#ff9472','#ffe997','#fff4c3','#ffc898','#ec8c8d','#ce81aa','#ae659c','#ffbc9b','#c05488','#903278','#ffb543','#df6c47','#aa3743','#fff365','#ffc337','#ee792b'],
 ['#231953','#5049ad','#f490bc','#ae9fe4','#867aca','#6964b7','#5653a8','#40398b','#9583ce','#34539a','#2d3169','#6ed598','#3ba1a1','#315675','#8bfaca','#3ddacc','#2288a0']
];
let stage=0,colors=themes[0],clock=0,sky,far,near,soil;
function cloud(x,y,k){
 g.save();g.translate(x,y);g.scale(k,k);
 for(let [d,c] of [[3,colors[5]],[1,colors[4]],[0,colors[3]]]){
  for(let [a,b,r] of [[-31,-5,9],[-20,-11,12],[-5,-18,18],[12,-12,12],[25,-8,10],[36,-4,6]])oval(a,b+d,r,r,c);
  bevel(-39,-7+d,80,11,c,4)
 }
 for(let [a,b,r] of [[-24,-2,7],[-13,-6,8],[0,-4,6],[10,-2,5],[24,-3,7]])oval(a,b,r,r,colors[4]);
 box(-30,0,63,4,colors[4]);bevel(22,10,19,3,colors[3],1);bevel(-49,1,9,3,colors[3],1);
 g.restore()
}
function hill(x,base,w,h,c,shadow,light){
 for(let i=-w;i<=w;i++){
 let u=i/w,dh=round(h*Math.pow(1-abs(u)**2.55,1.8));
 if(!dh)continue;
 box(x+i,base-dh,1,dh,c);
 if(u>.25)box(x+i,base-dh+2,1,dh-2,shadow);
 if(u>-.72&&u<-.07&&dh>6)box(x+i,base-dh+2,1,min(dh-2,round(h*.1)),light)
 }
}
function bush(x,y,z,c=colors[12],l=colors[11],d=colors[13]){
 g.save();g.translate(round(x),y);g.scale(z,z);
 for(let [a,b,r] of [[-12,-6,8],[0,-11,12],[11,-7,8],[18,-4,5]]){
 oval(a,b,r,r,d);oval(a,b-2,r-1,r-1,l);oval(a+1,b,r-2,r-2,c);
 box(a-4,b-r+2,3,2,l);box(a,b-r+3,2,2,l)
 }g.restore()
}
function scenery(){
 colors=themes[stage];const c=colors,rng=seed(987+stage);
 sky=layer(W,H,()=>{
 let grad=g.createLinearGradient(0,0,0,221);
 grad.addColorStop(0,c[0]);grad.addColorStop(.53,c[1]);grad.addColorStop(1,c[2]);g.fillStyle=grad;g.fillRect(0,0,W,H);
 if(stage===2){
 for(let i=0;i<130;i++){let x=rng()*W,y=rng()*155;i%9?box(x,y,1,1,white):sparkle(x,y)}
 blit(layer(54,54,()=>{oval(27,27,26,26,'#fff8c9');g.globalCompositeOperation='destination-out';oval(20,20,23,23,ink)}),381,41)
 }
 if(stage===1){oval(381,118,38,38,'#fff280');for(let i=0;i<4;i++)box(340,127+i*7,82,1+i,'#ffbf7b')}
 for(let x=-10;x<560;x+=19)oval(x,170+rng()*8,26,round(11+rng()*24),c[3]);
 });
 far=layer(W,H,()=>{
 for(let [x,y,w,h] of [[52,215,58,99],[114,215,49,77],[244,215,56,66],[340,215,50,83],[457,215,70,119],[515,215,49,70]]){
 hill(x,y,w,h,c[6],c[7],c[8]);
 for(let i=0;i<9;i++){let dx=round(rng()*w*.67-w*.37);bevel(x+dx,y-h*.71+rng()*h*.4,2+round(rng()*2),5+round(rng()*9),dx<0?c[8]:c[7],1)}
 }
 for(let [x,y,w,h] of [[0,230,78,87],[134,230,97,59],[220,230,90,45],[317,230,69,72],[459,230,95,65],[512,230,78,87]])hill(x,y,w,h,c[9],c[10],c[6]);
 box(0,200,W,88,c[10]);
 for(let x=0;x<530;x+=6)oval(x,198+sin(x/24)*5,7,round(rng()*8+8),c[10]);
 });
 near=layer(W,H,()=>{
 for(let x=-88;x<670;x+=128){
 hill(x,250,110,round(50+12*sin(x)),c[12],c[13],c[11]);
 }
 for(let x=-5;x<550;x+=26)bush(x,232+round(sin(x*.063)*8),1+Math.floor(rng()*2));
 box(0,238,W,50,c[13])
 });
 soil=layer(128,100,()=>{
 const dark=stage===2?'#392552':'#74304a',brown=stage===2?'#593873':'#b65233',light=stage===2?'#78518e':'#df7940';
 box(0,0,128,100,brown);
 for(let j=0;j<9;j++)for(let i=-1;i<9;i++){
 let x=i*16+(j%2)*8,y=j*13;
 bevel(x,y,15,12,i%3?light:brown,3);
 bevel(x+2,y+2,13,10,i%3?brown:dark,2);
 box(x+4,y+2,3,2,light);box(x+11,y+7,3,3,dark);box(x+9,y+9,2,1,dark)
 }
 for(let x=0;x<128;x+=16){
 for(let [y,col] of [[5,ink],[3,dark],[1,'#1b6047'],[-1,c[16]],[-4,c[15]]]){
 box(x,y+2,16,10,col);box(x+2,y+11,11,3,col);box(x+4,y+13,6,3,col)
 }
 box(x,1,16,4,c[14]);box(x+1,4,4,2,c[14]);box(x+8,6,3,3,c[14]);box(x+12,7,2,2,c[16]);box(x+3,1,6,2,'#f1ff8a')
 }box(0,0,128,1,ink)
 })
}
function tile(el,dx){let x=-(round(dx)%W);blit(el,x,0);blit(el,x+W,0)}
function background(cam){
 blit(sky,0,0);
 for(let [x,y,z] of [[32,88,1],[151,129,.6],[467,86,1],[310,122,.5],[385,47,.5],[83,41,.5],[544,146,.65]])cloud(round((x+7000-(cam*.12+clock*2)%700+80)%700-80),y,z);
 tile(far,cam*.23);if(stage)skyline();if(!stage)tile(near,cam*.5);
}
function flower(x,y,h,tint){
 let u=round(x+sin(clock*3+x)*1.4);
 box(x-1,y-h,3,h,'#185042');box(x,y-h,1,h,colors[14]);bevel(x-5,y-6,5,3,'#209948',1);box(x+1,y-8,4,3,colors[15]);
 for(let i=0;i<4;i++)bevel(u+cos(i*1.57)*3-2,y-h+sin(i*1.57)*3-2,5,5,tint,1);
 bevel(u-2,y-h-2,5,5,'#e76c21',1);box(u-1,y-h-2,3,3,'#ffea39')
}
function ground(x,y,w){
 g.save();g.beginPath();g.rect(round(x),y,w,100);g.clip();
 for(let i=0;i*128<w;i++)blit(soil,x+i*128,y);
 box(x,y+2,2,99,ink);box(x+w-2,y+2,2,99,ink);g.restore();
 for(let i=12;i<w-5;i+=17){let u=x+i;
 let h=round(2+sin(i*33)*2);box(u-2,y-h,2,h,colors[15]);box(u+1,y-h-2,2,h+2,colors[14]);box(u-4,y-h-2,2,2,colors[15])}
}
function block(x,y,type){
 if(type===2){
  bevel(x,y,24,24,ink);bevel(x+2,y+2,20,20,'#70424b');
  box(x+2,y+2,20,17,'#a46b58');box(x+3,y+2,18,2,'#d99d6d');
  for(let i of [5,17])for(let j of [5,16])box(x+i,y+j,2,2,ink);
  return
 }
 bevel(x,y,24,24,ink,2);
 if(type){
 bevel(x+2,y+2,20,20,'#b44b24',1);box(x+2,y+2,20,17,gold);box(x+3,y+2,18,2,'#fff89a');box(x+3,y+4,1,13,'#fff186');
 for(let i of [5,18])for(let j of [5,17])box(x+i,y+j,2,2,'#9d4923');
 sparkle(x+12,y+12,2,'#da6521');sparkle(x+11,y+11,2,white)
 }else{
 box(x+1,y+1,22,22,'#6f3040');
 for(let [a,b,w] of [[1,1,22],[1,9,10],[13,9,10],[1,17,22]]){
 box(x+a,y+b,w,6,'#c6502b');box(x+a,y+b,w-2,5,'#f37b3c');box(x+a,y+b,w-2,1,'#ffca66');box(x+a,y+b,1,4,'#ffa555')
 }}
}
function sign(x,y,dir=1){
 box(x-4,y-26,8,26,ink);box(x-2,y-26,4,26,'#bb6038');
 bevel(x-17,y-35,34,21,ink);bevel(x-15,y-33,30,17,'#a64526');box(x-14,y-33,28,14,'#ec9044');box(x-14,y-33,28,2,'#ffdc77');
 for(let i=0;i<6;i++)box(x+dir*i-1,y-32+i,4,12-2*i,white);box(x-(dir===1?10:0),y-28,11,4,white)
}
const letters=[
 ['1111111','1111111','1100000','1100000','1100000','1100000','1100000','1100000','1100000'],
 ['1111110','1111111','1100011','1100011','1111111','1111110','1100000','1100000','1100000'],
 ['1100011','1100011','1100111','1101111','1111111','1111011','1110011','1100011','1100011'],
 ['1111111','1111111','1100000','1111110','1111111','1100011','1100011','1111111','1111110'],
 ['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
 ['1111111','1111111','0011100','0011100','0011100','0011100','0011100','0011100','0011100'],
 ['1111111','1111111','1100011','1100011','1100011','1100011','1100011','1100011','1100011'],
 ['0111110','1111111','1100011','1100011','1111111','1111111','1100011','1100011','1100011'],
 ['1100011','1100011','1100110','1101100','1111000','1101100','1100110','1100011','1100011']
];
const logo=layer(438,82,()=>{
 let pts=[],x=9;for(let i of [5,2,6,7,0,1,2,3,4,8]){
 if(i===0)x+=14;
 let y=round(7+8*((x-201)/200)**2);
 letters[i].forEach((row,j)=>[...row].forEach((v,k)=>{if(+v)pts.push([x+k*5,y+j*5,j,letters[i][j-1]?.[k]!=='1'])}));x+=letters[i][0].length*5+6
 }
 for(let [r,dy,c] of [[5,7,ink],[5,0,ink],[3,6,'#903045'],[3,3,'#ce4630'],[2,0,ink]])for(let [a,b] of pts)bevel(a-r,b-r+dy,5+2*r,5+2*r,c,2);
 for(let [a,b,j,top] of pts){box(a,b,5,5,['#fff9b4','#ffef75','#ffe147','#ffd626','#ffca1b','#ffbb17','#ffa017','#ff8b1a','#ff7527'][j]);if(top)box(a,b,5,2,white)}
});
let mode='title',muted=false,best=0,score=0,coins=0,lives=3,combo=0,hover='',audioCtx;
try{best=Number(localStorage.getItem('boom.best'))||0;muted=localStorage.getItem('boom.mute')==='true'}catch{}
function save(){best=max(score,best);try{localStorage.setItem('boom.best',best);localStorage.setItem('boom.mute',muted)}catch{}}
let musicOff=false,musicNode,musicGain,activeTheme=-1,startedAt=0;
const musicData=GAME_MUSIC,musicBuffers=[],musicOffsets=[0,0,0,0];
let musicLoading=false;
try{musicOff=localStorage.getItem('boom.musicOff')==='true'}catch{}
function loadTracks(){
 if(musicLoading)return;
 musicLoading=true;
 musicData.forEach((data,i)=>{
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  audioCtx.decodeAudioData(bytes.buffer).then(buf=>{
   // Some WebKit decoders include MP3 priming and final frame padding.
   const frames=(i===0?48:32)*buf.sampleRate;
   if(buf.length>frames){
    const skip=min(buf.length-frames,round(1105*buf.sampleRate/48000));
    const loop=audioCtx.createBuffer(buf.numberOfChannels,frames,buf.sampleRate);
    for(let c=0;c<buf.numberOfChannels;c++)loop.copyToChannel(buf.getChannelData(c).subarray(skip,skip+frames),c);
    buf=loop
   }
   musicBuffers[i]=buf;syncTrack()
  }).catch(e=>console.error('Music',i,e))
 })
}
function syncTrack(){
 if(!audioCtx)return;
 const enabled=mode==='play'&&!muted&&!musicOff;
 const theme=enabled?(stage===2&&p.x>1900&&bugs.some(b=>b.z===2&&b.hp>0)?3:stage):-1;
 if(activeTheme===theme)return;
 if(enabled&&!musicBuffers[theme]){loadTracks();return}
 const t=audioCtx.currentTime,fade=enabled ? .32 : .055;
 if(musicNode){
  musicOffsets[activeTheme]=(musicOffsets[activeTheme]+t-startedAt)%musicNode.buffer.duration;
  const volume=musicGain.gain.value;
  musicGain.gain.cancelScheduledValues(t);musicGain.gain.setValueAtTime(volume,t);
  musicGain.gain.linearRampToValueAtTime(0,t+fade);musicNode.stop(t+fade+.01);musicNode=null
 }
 activeTheme=theme;
 if(!enabled)return;
 musicNode=audioCtx.createBufferSource();musicNode.buffer=musicBuffers[theme];musicNode.loop=true;
 musicGain=audioCtx.createGain();musicGain.gain.setValueAtTime(0,t);
 musicGain.gain.linearRampToValueAtTime(.57,t+.2);
 musicNode.connect(musicGain);musicGain.connect(audioCtx.destination);startedAt=t;
 musicNode.start(t,musicOffsets[theme])
}
function toggleTrack(){
 musicOff=!musicOff;
 try{localStorage.setItem('boom.musicOff',musicOff)}catch{}
 syncTrack()
}
function audioOn(){if(muted)return;try{audioCtx??=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume()}catch{}}
function fx(name){
 if(muted||!audioCtx)return;
 const spec={dive:[530,115,.105,'triangle'],jump:[180,610,.17,'square'],hit:[140,46,.17,'sawtooth'],coin:[950,1560,.1,'square'],bounce:[240,840,.14,'triangle'],hurt:[340,63,.35,'sawtooth'],clear:[410,1290,.5,'triangle'],click:[610,800,.08,'square'],fail:[330,44,.7,'triangle']}[name];
 let a=audioCtx,o=a.createOscillator(),gain=a.createGain(),t=a.currentTime;
 o.type=spec[3];o.frequency.setValueAtTime(spec[0],t);o.frequency.exponentialRampToValueAtTime(spec[1],t+spec[2]);gain.gain.setValueAtTime(.042,t);gain.gain.exponentialRampToValueAtTime(.001,t+spec[2]);o.connect(gain);gain.connect(a.destination);o.start();o.stop(t+spec[2])
}
function button(x,y,w,s,id='go'){
 y-=hover===id?2:0;
 bevel(x-w/2-2,y-2,w+4,37,ink,5);bevel(x-w/2,y,w,33,'#881f3d',4);bevel(x-w/2,y,w,29,'#f94a28',4);box(x-w/2+4,y,w-8,3,'#ffba52');box(x-w/2+3,y+3,w-6,3,'#ff7b37');
 box(x-w/2+4,y+25,w-8,3,'#de3027');box(x-w/2+4,y+3,6,2,white);
 label(s,x,y+7,2)
}
function icon(x,y,what){
 bevel(x,y,23,22,ink,4);bevel(x+1,y+1,21,18,hover===what?'#725798':'#383058',3);
 if(what==='music'){
  const c=musicOff||muted?'#918499':gold;
  box(x+8,y+6,2,8,c);box(x+8,y+5,9,3,c);box(x+15,y+6,2,7,c);
  oval(x+7,y+14,2,2,c);oval(x+14,y+13,2,2,c);
  if(musicOff||muted)for(let i=0;i<14;i++)box(x+4+i,y+16-i,2,2,pal.s)
 }else if(what==='pause'){box(x+7,y+5,3,11,white);box(x+13,y+5,3,11,white)}
 else {box(x+4,y+9,4,5,white);for(let i=0;i<5;i++)box(x+7+i,y+9-i,1,5+i*2,white);
 if(muted){for(let i=0;i<5;i++){box(x+14+i,y+9+i,1,2,pal.s);box(x+18-i,y+9+i,1,2,pal.s)}}
 else {box(x+14,y+9,1,5,white);box(x+17,y+8,1,7,white);box(x+16,y+6,1,2,white);box(x+16,y+15,1,2,white)}
 }}
function keycap(x,y,s){let w=s.length*6+9;bevel(x,y,w,16,ink);bevel(x+1,y,w-2,15,'#c69895');bevel(x+1,y,w-2,12,white);label(s,x+w/2,y+3,1,ink,'center',false)}
function controls(y){
 bevel(55,y-5,402,26,ink,5);
 keycap(64,y,'↓');label('ПАДЕНИЕ',84,y+4,1,white,'left',false);
 g.save();g.translate(38,0);
 keycap(106,y,'←');keycap(123,y,'→');label('БЕГ',144,y+4,1,white,'left',false);
 keycap(180,y,'ПРОБЕЛ');label('ПРЫЖОК',232,y+4,1,white,'left',false);
 keycap(287,y,'ESC');label('ПАУЗА',320,y+4,1,white,'left',false);
 keycap(365,y,'M');label('ЗВУК',386,y+4,1,white,'left',false);g.restore();
}
function title(){
 background(0);
 for(let i of [0,1,2,3])block(i*24-11,149,i===2);
 for(let i of [0,1,2,3])block(429+i*24,149,i===1);
 for(let i of [0,1,2])for(let x of [1,-1])coin(x>0?13+24*i:499-24*i,129+sin(clock*4+i)*2,clock+i*.12);
 ground(-3,232,518);
 for(let [x,h] of [[8,17],[26,11],[87,12],[173,17],[188,10],[324,14],[339,9],[472,16],[489,10],[502,20]])flower(x,232,h,x%2?white:'#ff7694');
 sign(438,232);
 oval(126,232,23,3,'#217b43');oval(386,232,22,3,'#217b43');
 hero(126,232,2,1);rival(386,232,2);
 arrow(126,171+round(sin(clock*5)*2));
 let bob=round(sin(clock*2)*2);blit(logo,37,35+bob);
 for(let [x,y] of [[28,78],[111,111],[358,36],[482,56],[396,113],[157,39]])sparkle(x,y+bob,1+Number(sin(clock*4+x)>.15));
 button(256,137,134,'▶ ИГРАТЬ');controls(257);
 if(best){coin(21,21,null);label('РЕКОРД '+best,34,17,1,white,'left')}
 icon(446,10,'music');icon(477,10,'sound')
}
function arrow(x,y){for(let i=0;i<8;i++)box(x-8+i,y+i,17-i*2,2,ink);for(let i=0;i<5;i++)box(x-5+i,y+1+i,11-i*2,1,gold)}
const maps=[
 {name:'ПРУЖИННЫЙ ЛУГ',land:[[0,550,233],[602,998,233],[1055,1540,233],[1710,2190,233]],
 ledges:[[368,165,4],[695,161,3],[876,113,3],[1130,166,4],[1785,164,3]],
 bugs:[[216,327,233,32],[775,945,233,45],[1245,1410,233,48],[1910,2080,233,57]],
 arcs:[[112,233,5,18],[366,165,4,16],[516,233,6,50],[687,161,4,18],[868,113,4,12],[971,233,6,48],[1130,166,4,17],[1515,198,9,78],[1790,164,3,12],[2028,232,5,28]],
 pads:[[647,233],[1514,233],[1760,233]],floats:[[797,112,76,0],[1625,206,72,0]],
 jewels:[[737,88],[1180,122],[1625,81]]},
 {name:'ВОЗДУШНЫЙ КАНЬОН',land:[[0,392,234],[650,949,212],[1026,1349,233],[1620,1873,208],[1943,2243,233]],
 ledges:[[76,166,3],[694,142,4],[1089,162,3],[1248,114,3],[1623,140,2],[1965,164,3]],
 bugs:[[216,344,234,47],[801,905,212,56],[1175,1289,233,52],[1715,1824,208,60],[2051,2158,233,62]],
 arcs:[[66,166,4,13],[388,225,5,37],[552,210,5,33],[706,142,4,15],[919,220,7,52],[1078,162,4,17],[1241,114,4,15],[1320,230,6,42],[1515,200,5,38],[1622,140,3,12],[1845,218,6,46],[1963,164,3,16]],
 pads:[],floats:[[520,198,100,36],[1040,101,68,15],[1444,210,108,11],[1562,177,80,9]],
 jewels:[[520,129],[1040,77],[1540,108]]},
 {name:'ЛУННАЯ КРЕПОСТЬ',land:[[0,390,232],[642,889,232],[970,1232,202],[1496,1816,232],[1896,2411,232]],
 ledges:[[73,162,3],[667,149,3],[1012,132,3],[1501,164,3],[1661,110,3],[1931,160,3],[2251,160,3]],
 bugs:[[200,329,232,52],[753,851,232,58],[1095,1185,202,63],[1593,1653,232,46],[1692,1782,232,48],[2035,2225,232,65,3]],
 arcs:[[71,162,3,12],[395,220,10,14],[667,149,3,16],[852,204,7,44],[1012,132,3,13],[1225,207,11,22],[1499,164,3,14],[1660,110,4,12],[1781,232,7,50],[1932,160,3,17],[2247,160,3,14]],
 pads:[],floats:[[425,232,56,0,1],[485,232,56,0,1],[545,232,56,0,1],[605,232,56,0,1],[1267,202,54,0,1],[1330,181,54,0,1],[1395,181,54,0,1],[1459,207,54,0,1]],
 jewels:[[515,141],[1362,113],[1698,72]]}
];
let pads,rafts,jewels,found,shockwaves;
function setObstacles(){
 pads=map.pads.map(([x,y])=>({x,y,t:0}));
 rafts=map.floats.map(([x,y,w,amp,fragile])=>({x,y,w,home:x,amp,fragile,t:0}));
 jewels=map.jewels.map(([x,y])=>({x,y}));found=0;shockwaves=[];
 p.ride=null;
}
function moveRafts(dt){
 for(const r of rafts){
  const old=r.x;
  r.x=r.home+r.amp*sin(time*1.55+r.home);
  if(p.ride===r)p.x+=r.x-old;
  if(r.t>0){r.t+=dt;if(r.t>2.35)r.t=0}
 }
 for(const s of pads)s.t=max(0,s.t-dt)
}
function obstacles(prevY){
 p.ride=null;
 for(const r of rafts)if(r.t<.64&&abs(p.x-r.x)<r.w/2+6&&prevY<=r.y&&p.y>=r.y&&p.vy>=0){
  p.on=true;p.y=r.y;p.vy=0;p.auto=false;p.ride=r;combo=0;
  if(r.fragile&&!r.t){r.t=.001;fx('hit');burst(p.x,r.y+5,pal.b,5)}
 }
 for(const s of pads)if(abs(p.x-s.x)<18&&p.vy>=0&&p.y>=s.y-12&&prevY<=s.y&&s.t<=0){
  p.y=s.y-12;p.vy=-522;p.on=false;p.auto=true;p.coyote=0;buffer=0;s.t=.35;
  burst(s.x,s.y-10,gold);fx('bounce')
 }
 for(const j of jewels)if(!j.got&&abs(p.x-j.x)<17&&abs(p.y-11-j.y)<20){
  j.got=true;found++;score+=500;fx('clear');burst(j.x,j.y,'#41ffff',17);
  if(found===3){p.shield++;pop(j.x,max(60,j.y-10),'ЩИТ +1',gold)}
  else pop(j.x,max(60,j.y-10),'+500','#83ffff')
 }
}
function bossAttack(dt){
 const b=bugs[bugs.length-1];
 if(!b||b.z!==2)return;
 if(!b.hp){shockwaves=[];return}
 if(p.x>1900){
  b.charge=(b.charge||0)+dt;
  if(b.charge>=3.6){
   b.charge=0;fx('hit');burst(b.x,b.y-6,pal.o,10);
   for(let d of [-1,1])shockwaves.push({x:b.x,y:b.y-7,v:145*d})
  }
 }else b.charge=0;
 for(const s of shockwaves){
  s.x+=s.v*dt;
  if(!p.inv&&abs(p.x-s.x)<13&&p.y>s.y-6&&p.y-20<s.y+6){
   p.face=-Math.sign(s.v);lose(false);s.dead=true
  }
 }
 shockwaves=shockwaves.filter(s=>!s.dead&&s.x>1896&&s.x<world)
}
function gem(x,y){
 const tint=['#162347','#d9ffff','#26ebff','#078be8','#2754a5'];
 const shape=['   00000   ','  0111220  ',' 012222230 ','01112222230','02212333340',' 022233340 ','  0223340  ','   02340   ','    030    ','     0     '];
 shape.forEach((s,j)=>{for(let i=0;i<s.length;i++)if(s[i]!==' ')box(x-10+i*2,y-10+2*j,2,2,tint[s[i]])})
}
function river(){
 if(stage===1)return;
 const y=stage?263:254;
 box(0,y,W,40,stage?'#ec4162':'#1292d5');
 for(let i=0;i<W+8;i+=6){
  let dy=round(2*sin(i*.08+time*4));
  box(i,y+dy-4,6,10,stage?'#ff8131':'#24dbe6');box(i,y+dy-5,6,3,stage?'#fff376':'#cefaff');
  if(i%24===0)box(i+4*sin(time*3),y+10+7*sin(i+time),12,2,stage?'#ffb02e':'#6fffff')
 }
}
function skyline(){
 if(stage===1){
  for(let i=0;i<4;i++){
   let x=(i*166+9000-round(cam*.45))%664-65,y=132+(i%3)*18;
   box(x-16,y,32,160,'#ad5276');box(x-10,y,8,160,'#de7a75');
   for(let j=-1;j<=1;j++)box(x+13*j-4,y-8,8,14,'#ad5276');
   for(let j=0;j<4;j++){
    let a=j*1.571+time*.7;
    for(let k=0;k<43;k++)box(x+k*cos(a)-1,y+k*sin(a)-1,3,3,'#973a66');
    for(let k=13;k<41;k++)box(x+k*cos(a)-3,y+k*sin(a)-3,7,7,'#ffcd85')
   }
   oval(x,y,6,6,'#84335b');oval(x,y,3,3,'#ffd780')
  }
 }else if(stage===2){
  for(let i=0;i<7;i++){
   let x=(i*94+9212-round(cam*.43))%658-72,y=92+round(38*(1+sin(i*21)));
   let c=i%2?'#35235c':'#29204c';
   box(x,y,48,220,c);box(x+3,y,7,220,'#483774');
   box(x-3,y,54,8,'#211943');
   for(let j=0;j<5;j++)box(x-3+j*11,y-9,10,11,c);
   for(let j=0;j<4;j++)for(let k=0;k<2;k++)bevel(x+12+k*19,y+16+j*30,6,13,(i+j+k)%3?'#191934':'#ffaf42',2)
  }
 }
}
function drawCourse(){
 for(let s of pads){
  let x=s.x,y=s.y-12+round(5*s.t/.35);
  bevel(x-8,y,16,13,ink);box(x-5,y,10,11,'#ffdfac');
  bevel(x-19,y-2,38,11,ink,4);bevel(x-17,y,34,7,'#cd2160',3);box(x-13,y,26,4,'#ff6481');
  for(let i of [-12,0,12])box(x+i-2,y+1,5,3,white);
  for(let j=0;j<2;j++)for(let i=0;i<5;i++)box(x-i,y-19-j*6+i+round(2*sin(time*4)),2*i+2,1,ink);
  sparkle(x,y-15+round(2*sin(time*4)),1,gold)
 }
 for(const r of rafts){
  const x=round(r.x),w=r.w,y=r.y,l=x-w/2;
  if(l>cam+W+15||l+w<cam-15)continue;
  if(r.fragile){
   if(r.t>=.64){
    if(r.t<1.15)for(let j=0;j<4;j++)bevel(l+13*j,y+round((r.t-.64)**2*530)+j*2,11,9,'#af667d');
    else for(let j=0;j<w;j+=7)box(l+j,y,4,1,'#eeb4fc');
    continue
   }
   let dy=r.t?round(sin(r.t*67)*2):0;
   bevel(l,y+dy,w,14,ink);for(let i=0;i<3;i++){
    const a=l+2+round((w-3)*i/3);
    bevel(a,y+dy+1,16,11,r.t?'#f35153':'#8055a7');box(a+1,y+dy+1,14,3,r.t?'#ffd962':'#e9b8ff');
    for(let k=0;k<4;k++)box(a+6+(k%2)*2,y+dy+2+2*k,2,3,ink)
   }
  }else if(stage===1){
   for(let d of [-1,1]){
    let a=x+d*(w/2-6);
    box(a-1,y-27,2,30,'#87375a');
    oval(a,y-35,13,17,ink);oval(a,y-36,11,15,'#cf3152');oval(a-4,y-39,6,11,'#ff6655');oval(a-5,y-42,3,5,white);
    box(a-10,y-32,21,3,'#ffcc37');box(a-3,y-21,7,5,ink)
   }
   bevel(l,y,w,14,ink);box(l+2,y+2,w-4,9,'#bc5331');box(l+2,y+1,w-4,3,'#ffdc75');
   for(let j=6;j<w-4;j+=12)box(l+j,y+5,4,4,'#fc9a42');
   label('←  →',x,y+4,1,white)
  }else{
   bevel(l,y,w,12,ink,4);bevel(l+2,y+2,w-4,8,'#30975e',3);box(l+5,y+1,w-10,4,'#c5f859');
   for(let i=10;i<w-8;i+=14)box(l+i,y+5,7,2,'#7bd534')
  }
 }
 for(const j of jewels)if(!j.got){
  let y=j.y+round(2*sin(time*4+j.x));gem(j.x,y);
  if(sin(time*5+j.x)>0)sparkle(j.x+10,y-8,1)
 }
 for(let s of shockwaves){
  for(let i=3;i>=0;i--)oval(s.x-i*Math.sign(s.v)*4,s.y,7-i,7-i,i?'#ff6328':ink);
  oval(s.x,s.y,6,6,'#ff4f18');oval(s.x,s.y-1,4,4,gold);box(s.x-1,s.y-3,3,4,white)
 }
}
let prizes,p,map,cam,world,bugs,tokens,ledges,particles,pops,buffer,checkpoint,enterScore,enterCoins,time,shake,freeze;
const keys=new Set();
function resetKeys(){keys.clear();buffer=0}
function menu(){mode='title';stage=0;scenery();resetKeys()}
function loadLevel(i,again=false){
 if(!again){enterScore=score;enterCoins=coins}
 score=enterScore;coins=enterCoins;combo=0;lives=3;stage=i;map=maps[i];scenery();cam=time=shake=freeze=0;
 world=map.land[map.land.length-1][1];p={x:57,y:map.land[0][2],vx:0,vy:0,face:1,on:true,coyote:.1,inv:0,stun:0,auto:false,shield:0,wings:0,diving:false};
 checkpoint=[p.x,p.y];resetKeys();setObstacles();
 bugs=map.bugs.map(([a,b,y,s,hp=1])=>({x:(a+b)/2,a,b,y,s,v:-s,hp,z:hp>1?2:1,hit:0}));
 prizes=[];
 ledges=map.ledges.map(([x,y,n],i)=>Object.assign([x,x+n*24,y],{used:false,kind:i%2?'wings':'shield',bump:0}));
 tokens=[];for(let [x,y,n,h] of map.arcs)for(let i=0;i<n;i++)tokens.push({x:x+i*24,y:y-23-round(sin(Math.PI*i/(n-1))*h)});
 particles=[];pops=[];mode='play'
}
function start(){score=coins=0;loadLevel(0);fx('click')}
function burst(x,y,c,n=10){
 for(let i=0;i<n;i++){let a=Math.random()*6.28,v=30+Math.random()*99;particles.push({x,y,vx:cos(a)*v,vy:sin(a)*v-55,t:.24+Math.random()*.24,c:i%3?c:white})}
}
function pop(x,y,s,c=white){pops.push({x,y,s,c,t:.85})}
function strike(row,x){
 const [a,b,y]=row;
 const index=clamp(Math.floor((x-a)/24),0,(b-a)/24-1);
 row.hit=index;row.bump=.16;
 if(index!==1||row.used){fx('hit');return}
 row.used=true;fx('bounce');
 prizes.push({x:a+36,y:y+12,base:y,age:0,kind:row.kind});
 burst(a+36,y,gold,8)
}
function bonusIcon(x,y,kind){
 const rows=kind==='shield'?
 ['     kk     ','   kkwwkk   ',' kkwwhhwwkk ',' kwhaaaahwk ',' kwahaaatwk ',' kwaaaattwk ',' kwaaatttwk ','  kwatttwk  ','  kwwttwwk  ','   kwwwwk   ','    kwwk    ','     kk     ']:
 ['        kk  ','     kkkwk  ','   kkwllwk  ',' kkwwlllwk  ',' kwllllwkk  ',' kwwwwwwk   ','  kwllwk    ',' kkwwwkk    ',' kyyekk     ','kyyekk      ','keekk       ',' kk         '];
 sprite(rows,round(x)-6,round(y)-6,1)
}
function rewards(dt){
 for(let row of ledges)row.bump=max(0,row.bump-dt);
 p.wings=max(0,p.wings-dt);
 for(let prize of prizes){
  prize.age+=dt;
  if(prize.age<.52)prize.y=prize.base+12-35*sin(min(1,prize.age/.42)*Math.PI/2);
  else {
   const dx=p.x-prize.x,dy=p.y-11-prize.y,d=Math.hypot(dx,dy);
   if(d<13){
    prize.got=true;fx('coin');burst(p.x,p.y-14,prize.kind==='shield'?pal.a:gold,14);
    if(prize.kind==='shield'){p.shield++;pop(p.x,p.y-36,'ЩИТ +1','#98ffff')}
    else {p.wings=15;pop(p.x,p.y-36,'СУПЕРПРЫЖОК',gold)}
   }else{const v=min(1,440*dt/d);prize.x+=dx*v;prize.y+=dy*v}
  }
 }
 prizes=prizes.filter(r=>!r.got)
}
function movePlayer(dt){
 const prevY=p.y,prevX=p.x,hw=9,h=23;
 p.x=clamp(p.x+p.vx*dt,10,world-12);
 for(const [a,b,y] of ledges){
  if(prevY<=y||prevY-h>=y+24)continue;
  if(prevX+hw<=a&&p.x+hw>a){p.x=a-hw;p.vx=0}
  if(prevX-hw>=b&&p.x-hw<b){p.x=b+hw;p.vx=0}
 }
 p.vy=p.diving?min(760,p.vy+2900*dt):min(540,p.vy+950*dt);p.y+=p.vy*dt;p.on=false;
 for(const row of ledges){
  const [a,b,y]=row;
  if(p.x+hw<=a||p.x-hw>=b)continue;
  if(p.vy<0&&prevY-h>=y+24&&p.y-h<=y+24){
   p.y=y+24+h;p.vy=0;p.auto=false;strike(row,p.x)
  }else if(p.vy>=0&&prevY<=y&&p.y>=y){
   p.y=y;p.vy=0;p.on=true;p.auto=false;combo=0
  }
 }
 for(const [a,b,y] of map.land){
  if(p.x>=a-6&&p.x<=b+6&&prevY<=y&&p.y>=y&&p.vy>=0){
   p.y=y;p.vy=0;p.on=true;p.auto=false;combo=0;
   if(p.x>=a+10&&p.x<b-10)checkpoint=[a+min(40,(b-a)/3),y]
  }
 }
}
function lose(fell){
 p.diving=false;
 if(p.inv>0&&!fell)return;
 shake=.2;combo=0;burst(p.x,min(240,p.y)-12,pal.r);
 if(!fell&&p.shield){p.shield--;p.inv=1.4;pop(p.x,p.y-35,'ЩИТ','#9bffff');fx('hit');return}
 if(--lives===0){mode='lost';fx('fail');save();resetKeys();return}
 fx('hurt');p.inv=1.7;p.auto=false;
 if(fell){p.ride=null;[p.x,p.y]=checkpoint;p.vx=p.vy=0;p.on=true;p.stun=0;cam=clamp(p.x-155,0,world-W)}
 else{p.stun=.2;p.vx=-p.face*125;p.vy=-218;p.on=false;p.coyote=0}
}
function advance(){
 if(mode==='title'||mode==='win')start();
 else if(mode==='lost')loadLevel(stage,true);
 else if(mode==='clear')loadLevel(stage+1);
 else if(mode==='pause'){mode='play';resetKeys();fx('click')}
}
function pause(){if(mode==='play'){mode='pause';resetKeys();syncTrack()}else if(mode==='pause')advance()}
function sound(){muted=!muted;save();audioOn();fx('click')}
const jumpKeys=['Space','ArrowUp','KeyW'];
function down(k,repeat=false){
 if(repeat||keys.has(k))return;
 if(k==='KeyN'){toggleTrack();return}
 if(k==='KeyM'){sound();return}
 if(k==='Escape'||k==='KeyP'){pause();return}
 if(mode!=='play'){
 if(k==='Space'||k==='Enter')advance();
 else if(k==='KeyR'&&mode==='pause')loadLevel(stage,true);
 else if(k==='KeyQ'&&mode==='pause'){save();menu()}return
 }
 keys.add(k);if(jumpKeys.includes(k))buffer=.13;
 if((k==='ArrowDown'||k==='KeyS')&&!p.on&&!p.stun&&!p.diving){
  p.diving=true;p.coyote=buffer=0;p.vy=max(p.vy,315);fx('dive')
 }
}
function update(dt){
 if(mode!=='play')return;
 if(freeze>0){freeze-=dt;return}
 time+=dt;moveRafts(dt);rewards(dt);shake=max(0,shake-dt);
 p.inv=max(0,p.inv-dt);p.stun=max(0,p.stun-dt);
 const move=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
 if(!p.stun){
 let acc=(move?1300:1650)*dt;p.vx+=clamp(move*201-p.vx,-acc,acc);
 if(move)p.face=move
 }
 if(p.on)p.coyote=.1;else p.coyote-=dt;
 if(buffer>0&&p.coyote>0&&!p.stun){
 p.vy=p.wings?-498:-414;p.on=false;p.coyote=buffer=0;p.auto=false;fx('jump');burst(p.x,p.y,white,4)
 }
 buffer-=dt;
 if(p.vy< -311&&!p.auto&&!jumpKeys.some(k=>keys.has(k)))p.vy=-311;
 const prevY=p.y;
 movePlayer(dt);obstacles(prevY);
 if(p.diving&&(p.on||p.vy<0)){
  p.diving=false;if(p.on)burst(p.x,p.y,white,6)
 }
 bossAttack(dt);if(mode!=='play')return;
 if(p.y>H+30){lose(true);return}
 for(let b of bugs){
 if(!b.hp)continue;
 b.hit=max(0,b.hit-dt);if(b.hit>.24)continue;
 b.x+=b.v*dt;if(b.x<=b.a||b.x>=b.b){b.x=clamp(b.x,b.a,b.b);b.v*=-1}
 let top=b.y-marioHeight*b.z;
 if(abs(p.x-b.x)>8+7*b.z||p.y<top||p.y-19>=b.y)continue;
 if(p.vy>=0&&prevY<=top+9&&!b.hit){
 b.hp--;b.hit=.4;combo++;score+=b.hp?100:200*min(combo,5);p.y=top;p.diving=false;p.vy=-365;p.on=false;p.coyote=0;p.auto=true;
 burst(b.x,top,gold,18);shake=.12;freeze=.052;fx('bounce');
 pop(b.x,top-15,b.hp?'+100':combo>1?'×'+min(combo,5)+'  +'+200*min(combo,5):'+200',gold);
 if(b.hp){b.v=(b.x<p.x?-1:1)*(b.s+(3-b.hp)*22)}
 } else if(!p.inv&&!b.hit){p.face=p.x<b.x?1:-1;lose(false);if(mode!=='play')return}
 }
 for(let c of tokens){
 if(!c.got&&abs(p.x-c.x)<14&&abs(p.y-11-c.y)<18){
 c.got=true;coins++;score+=50;fx('coin');burst(c.x,c.y,gold,6);
 if(coins%10===0){if(lives<3){lives++;pop(p.x,p.y-32,'+1',pal.s)}else{score+=150;pop(p.x,p.y-32,'+150',gold)}}
 }}
 for(let a of particles){a.t-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=410*dt}
 for(let a of pops){a.t-=dt;a.y-=32*dt}
 particles=particles.filter(a=>a.t>0);pops=pops.filter(a=>a.t>0);
 cam=clamp(cam+(p.x-183-cam)*min(1,dt*7),0,world-W);
 if(p.x>=world-62&&p.on&&!bugs.some(b=>b.hp)){
 score+=lives*250;save();resetKeys();fx('clear');mode=stage===2?'win':'clear'
 }
}
function gate(x,y,open){
 const c=open?gold:'#978ba6';
 bevel(x-23,y-63,46,63,ink,6);bevel(x-21,y-61,42,61,c,5);bevel(x-17,y-57,34,57,ink,4);bevel(x-15,y-55,30,55,open?'#45efe2':'#614666',4);
 for(let i=-1;i<=1;i++)box(x+i*9-2,y-51,4,51,open?'#99fff0':'#392b4c');
 if(open){
 for(let i=0;i<6;i++)sparkle(x+sin(clock*3+7*i)*12,y-((clock*32+23*i)%48)-4,1)
 }else{
 bevel(x-6,y-39,12,12,ink);bevel(x-4,y-37,8,9,c);box(x-2,y-35,4,7,ink);bevel(x-9,y-32,18,13,ink);bevel(x-7,y-30,14,9,gold);box(x-1,y-28,3,6,ink)
 }
 bevel(x-11,y-73,22,22,ink,5);bevel(x-9,y-71,18,18,c,4);sparkle(x,y-62,2,white)
}
function hud(left){
 bevel(11,10,119,23,ink,4);
 for(let i=0;i<3;i++)hp(16+i*19,14,i<lives);
 coin(84,21,null);label(String(coins).padStart(2,'0'),94,14,2,white,'left',false);
 if(p.shield){bonusIcon(142,21,'shield');label(String(p.shield),153,18)}
 if(p.wings){bonusIcon(169,21,'wings');label(String(Math.ceil(p.wings)),185,18)}
 bevel(202,10,108,23,ink,4);
 label('МИР '+(stage+1),211,18,1,white,'left',false);
 g.drawImage(marioIdle,0,0,15,14,255,14,15,14);label((bugs.length-left)+'/'+bugs.length,290,18,1,gold,'center',false);
 gem(326,21);label(found+'/3',349,18,1,white);
 label(String(score).padStart(6,'0'),435,14,2,white,'right');
 icon(446,10,'sound');icon(477,10,'pause');
}
function banner(s,y,col=white){let w=s.length*6+17;bevel(256-w/2,y,w,21,ink,4);label(s,256,y+7,1,col,'center',false)}
function scene(){
 let left=bugs.filter(b=>b.hp),closed=left.length>0;
 background(cam);river();
 g.save();g.translate(-round(cam)+(shake?round(sin(time*70)*2):0),shake?round(sin(time*104)*2):0);
 for(let [a,b,y] of map.land){
 ground(a,y,b-a);
 for(let x=a+21;x<b-12;x+=83){if(x<cam-10||x>cam+522)continue;flower(x,y,12+round(5*sin(x)),x%3?white:'#ff8092');if(x%2)flower(x+12,y,9,'#ff8092')}
 }
 drawCourse();sign(102,map.land[0][2]);gate(world-47,map.land[map.land.length-1][2],!closed);
 for(const row of ledges){
  const [a,b,y]=row;
  for(let x=a,i=0;x<b;x+=24,i++){
   const dy=i===row.hit?round(5*sin(Math.PI*row.bump/.16)):0;
   block(x,y-dy,i===1?(row.used?2:1):0)
  }
 }
 for(let r of prizes){sparkle(r.x+8,r.y-6,1);bonusIcon(r.x,r.y,r.kind)}
 for(let c of tokens)if(!c.got&&abs(c.x-cam-256)<268)coin(c.x,c.y+2*sin(clock*4+c.x*.05),clock+c.x*.009);
 for(let b of left){
 if(abs(b.x-cam-256)>293)continue;
 oval(b.x,b.y,9*b.z,2,'#27703f');
 if(b.z===2){if(b.charge>2.8)label("!",b.x,b.y-99,2,gold);for(let i=0;i<3;i++)hp(round(b.x)+i*18-26,b.y-76,i<b.hp)}
 if(!b.hit||round(b.hit*24)%2)rival(round(b.x),b.y,b.z,Math.sign(b.v),clock);
 }
 if(p.diving){
  for(let i=-1;i<=1;i++){
   const len=6+round(4*sin(time*50+i*4));
   box(p.x+i*8-1,p.y-27-len,2,len,white);
   box(p.x+i*8-1,p.y-28-len,2,2,gold)
  }
 }
 if(p.on)oval(p.x,p.y,11,2,'#27703f');
 if(p.shield){
  g.save();g.globalAlpha=.3;oval(p.x,p.y-12,16,16,'#7effff');g.restore();
  for(let i=0;i<32;i++)box(p.x+16*cos(i*.196+clock)-1,p.y-12+16*sin(i*.196+clock),2,1,i%4?pal.a:white)
 }
 if(p.wings){for(let i of [-1,1])sparkle(p.x+i*13,p.y-4+2*sin(clock*8),1,gold)}
 if(!p.inv||round(p.inv*15)%3)hero(round(p.x),round(p.y),1,p.face,abs(p.vx)>10,!p.on);
 if(time<3&&p.x<105)arrow(p.x,p.y-41+2*sin(clock*5));
 for(let a of particles)box(a.x,a.y,3,3,a.c);
 for(let a of pops)label(a.s,a.x,a.y,1,a.c);
 g.restore();hud(left.length);
 if(closed&&p.x>world-245&&left.every(b=>b.x<p.x-55))banner('← ОСТАЛОСЬ СОПЕРНИКОВ: '+left.length,49,gold);
 else if(!closed)banner('ВОРОТА ОТКРЫТЫ!  →',49,gold);
 else if(stage===0&&p.x>303&&p.x<478&&!ledges[0].used)banner('УДАРЬ ЗОЛОТОЙ БЛОК СНИЗУ!',49,gold);
 else if(time<6&&p.x<322)banner(stage===0?'ПРЫГАЙ НА КЕПКУ МАРИО!':map.name,49);
 else if(stage===0&&p.x>550&&p.x<830)banner('ТРИ КРИСТАЛЛА ДАЮТ ЩИТ',45);
 else if(stage===0&&p.x>1380&&p.x<1540)banner('БЕГИ ПО ГРИБУ  →',45);
 else if(stage===1&&p.x>315&&p.x<620)banner('ПРЫГАЙ НА ПЛАТФОРМУ!',45);
 else if(stage===2&&p.x>315&&p.x<615)banner('МОСТ РУШИТСЯ! БЕГИ!',45);
 else if(stage===2&&p.x>1190&&p.x<1300)banner('ПРЫЖОК НА СТУПЕНЬ!',45);
 else if(stage===2&&p.x>1896&&bugs[5].charge>2.8&&bugs[5].hp)banner('ПЕРЕПРЫГНИ ОГОНЬ!',45,gold);
 else if(stage===2&&p.x>1896&&bugs[5].hp)banner(['','ЕЩЁ ОДИН ПРЫЖОК!','ЕЩЁ ДВА ПРЫЖКА!','ТРИ ПРЫЖКА НА МАРИО!'][bugs[5].hp],49);
 if(stage===0&&time<10&&p.x<360)controls(257);
 if(mode!=='play')overlay()
}
const prompts={pause:['ПАУЗА','ПРОДОЛЖИТЬ'],lost:['УПС!','ЕЩЁ РАЗ'],clear:['МИР ПРОЙДЕН','ДАЛЬШЕ'],win:['ПОБЕДА!','СНАЧАЛА']};
function overlay(){
 box(0,0,W,H,'rgba(22,13,53,.48)');
 bevel(110,53,292,186,ink,8);bevel(113,56,286,177,'#f59a4c',7);bevel(115,58,282,172,'#fff1a7',6);bevel(118,61,276,166,'#392751',5);
 const [heading,action]=prompts[mode];
 label(heading,256,80,3,gold);
 label(mode==='pause'?map.name:'СЧЁТ '+score,256,117,2,white);
 button(256,151,174,'▶ '+action);
 if(mode==='pause'){icon(446,10,'music');icon(477,10,'sound');label('N  МУЗЫКА '+(musicOff?'ВЫКЛ':'ВКЛ'),256,140,1,hover==='music'?gold:white);label('R  ЗАНОВО',199,202,1,hover==='restart'?gold:white);label('В МЕНЮ',324,202,1,hover==='menu'?gold:white)}
 else label('РЕКОРД '+best,256,203,1,gold)
}
function draw(){syncTrack();mode==='title'?title():scene()}
function actionAt(e){
 const r=screenEl.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
 if(mode==='title'){if(x>=442&&x<472&&y<38)return 'music';if(x>472&&y<38)return 'sound';if(x>=186&&x<=326&&y>=132&&y<=174)return 'go'}
 else if(mode==='play'){if(x>=472&&y<39)return 'pause';if(x>=442&&y<39)return 'sound'}
 else{
 if(mode==='pause'&&y<38&&x>=442)return x<472?'music':'sound';
 if(mode==='pause'&&y>=135&&y<150&&x>=205&&x<=307)return 'music';
 if(x>=166&&x<=346&&y>=146&&y<=189)return 'go';
 if(mode==='pause'&&y>=194&&y<=220&&x>135&&x<377)return x<256?'restart':'menu'
 }return ''
}
screenEl.onpointermove=e=>{hover=actionAt(e);screenEl.style.cursor=hover?'pointer':'default'};
screenEl.onpointerleave=()=>{hover=''};
screenEl.onpointerdown=e=>{
 audioOn();let a=actionAt(e);
 if(a==='music')toggleTrack();if(a==='go')advance();if(a==='pause')pause();if(a==='sound')sound();
 if(a==='restart')loadLevel(stage,true);if(a==='menu'){save();menu()}
 if(!a&&mode==='play')down('Space');hover=''
};
window.onpointerup=()=>keys.delete('Space');
window.onkeydown=e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();audioOn();down(e.code,e.repeat)};
window.onkeyup=e=>keys.delete(e.code);
window.onblur=()=>{resetKeys();if(mode==='play')pause();syncTrack()};
document.onvisibilitychange=()=>{if(document.hidden)window.onblur()};
let last=0,acc=0;
function loop(stamp){
 const elapsed=min(.08,(stamp-last)/1000);last=stamp;
 if(mode==='title'||mode==='play')clock+=elapsed;
 acc+=elapsed;while(acc>=1/120){update(1/120);acc-=1/120}
 draw();requestAnimationFrame(loop)
}
menu();draw();requestAnimationFrame(loop);
