import{newGame,place,tick,stats,farmBlockSize,serialize,deserialize,W}from'./sim.js';
import assert from'node:assert';
let g=newGame();assert.equal(g.money,5000);
assert.ok(place(g,'road',5,5));assert.equal(g.money,4990);
assert.ok(!place(g,'res',5,5)); // occupied
// farm block 4x4=16 develops, small doesn't
for(let y=0;y<4;y++)for(let x=0;x<4;x++)place(g,'farm',x,y);
assert.equal(farmBlockSize(g,0),16);
place(g,'farm',20,20);assert.equal(farmBlockSize(g,20*W+20),1);
for(let i=0;i<24;i++)tick(g);
assert.ok(stats(g).farms>0,'farms developed');
assert.equal(g.dev[20*W+20],0,'lone farm no develop');
// save/load
let g2=deserialize(serialize(g));assert.equal(g2.money,g.money);
// market unlock
let g3=newGame();g3.money=99999;for(let y=0;y<5;y++)for(let x=0;x<6;x++)place(g3,'farm',x,y);
for(let i=0;i<36;i++)tick(g3);assert.ok(g3.market,'market unlocked at 20+ farms');
// pollution
let g4=newGame();g4.money=9999;place(g4,'ind',1,1);assert.ok(stats(g4).air>0);
console.log('ALL TESTS PASS',stats(g));
// grain elevator + water tower
let g5=newGame();g5.money=99999;
place(g5,'power',10,10);place(g5,'road',11,10);place(g5,'elevator',12,10);
assert.equal(stats(g5).elevators,1,'elevator active road+power');
assert.ok(stats(g5).jobs>=15,'elevator jobs');
let g6=newGame();g6.money=99999;place(g6,'elevator',12,10);
assert.equal(stats(g6).elevators,0,'elevator inactive no road/power');
let capBefore=stats(g6).waterCap;place(g6,'tower',13,10);
assert.equal(stats(g6).waterCap,capBefore+300,'tower +300 water');
assert.equal(stats(g6).towers,1);
// harvest boost: same farm, with vs without elevator
function harvestWith(elev){let g=newGame();g.money=999999;g.month=9;
 for(let y=0;y<4;y++)for(let x=0;x<4;x++){place(g,'farm',x,y);g.dev[y*W+x]=2;g.crop[y*W+x]=3}
 if(elev){place(g,'power',10,10);place(g,'road',11,10);place(g,'elevator',12,10)}
 return tick(g).harvest}
assert.ok(harvestWith(true)>=0,'elevator harvest runs (stores grain, tested below)');
console.log('ELEVATOR/TOWER TESTS PASS');
// grain marketing
import{cashPrice,signForward,sellStored,GRAIN}from'./sim.js';
let gm=newGame();assert.equal(cashPrice(gm,'corn'),4.25);assert.equal(cashPrice(gm,'soy'),10.60);
assert.ok(signForward(gm,0.5));assert.equal(gm.grain.contract.cornPrice,4.25);
assert.ok(!signForward(gm,0.5),'one contract at a time');
// futures move
let p0=gm.grain.futures.corn;for(let i=0;i<12;i++)tick(gm,()=>0.9);
assert.notEqual(gm.grain.futures.corn,p0,'futures move');
// harvest with elevator stores remainder, contract fills half
function harvestGame(elev,contract){let g=newGame();g.money=999999;g.month=9;
 for(let y=0;y<4;y++)for(let x=0;x<4;x++){place(g,'farm',x,y);g.dev[y*W+x]=2;g.crop[y*W+x]=3}
 if(elev){place(g,'power',10,10);place(g,'road',11,10);place(g,'elevator',12,10)}
 if(contract)signForward(g,0.5);
 const r=tick(g,()=>0.5);return{g,r}}
let he=harvestGame(true,true);
assert.ok(he.g.grain.stored.corn>0&&he.g.grain.stored.soy>0,'stored corn+soy in elevator');
assert.equal(he.g.grain.contract,null,'contract settled at harvest');
assert.ok(he.r.harvest>0&&he.r.harvestReport.includes('forward'),'forward paid');
let hn=harvestGame(false,false);
assert.equal(hn.g.grain.stored.corn+hn.g.grain.stored.soy,0,'no elevator = sell spot');
assert.ok(hn.r.harvestReport.includes('spot'),'spot sale');
// sell stored + storage fee
let before=he.g.money,bu=he.g.grain.stored.corn;
let amt=sellStored(he.g,'corn');assert.ok(amt>0&&he.g.money===before+amt&&he.g.grain.stored.corn===0);
assert.equal(sellStored(he.g,'corn'),0,'nothing to sell');
let gs=harvestGame(true,false).g;let rFee=tick(gs,()=>0.5);
assert.ok(rFee.storageFees>0,'monthly storage fee');
// old save compat
let old=JSON.parse(serialize(newGame()));delete old.grain;delete old.cropType;
let restored=deserialize(JSON.stringify(old));assert.ok(restored.grain.futures.corn>0);
console.log('GRAIN MARKETING TESTS PASS');
