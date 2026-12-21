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
