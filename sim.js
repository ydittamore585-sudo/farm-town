// Farm Town sim core — pure, testable. Original game, no SimCity assets/names.
// Grain marketing: original generic concepts (futures, basis, forward contracts,
// elevator storage, moisture discounts) inspired by local grain marketing practice.
export const W=32,H=24;
export const TOOLS={
 road:{cost:10,label:'Road'}, farm:{cost:20,label:'Farm zone'}, res:{cost:30,label:'Homes'},
 com:{cost:40,label:'Shops'}, ind:{cost:40,label:'Factory'}, power:{cost:500,label:'Power plant'},
 water:{cost:300,label:'Water pump'}, elevator:{cost:800,label:'Grain elevator'},
 tower:{cost:400,label:'Water tower'}, bulldoze:{cost:5,label:'Bulldoze'}};
export const SEASONS=['Spring','Summer','Fall','Winter'];
export const GRAIN={
 corn:{label:'Corn',icon:'🌽',start:4.50,basis:-0.25,yieldBu:30,moistureBase:15,discountPerPoint:0.015,storageFee:0.03},
 soy:{label:'Soybeans',icon:'🫘',start:11.00,basis:-0.40,yieldBu:12,moistureBase:13,discountPerPoint:0.01,storageFee:0.04}};
export const ELEVATOR_CAPACITY=2000; // bushels per active elevator
const WEATHER=['☀️ Dry spell','🌧️ Good rain','⛈️ Storms','🌤️ Mild','🥵 Heat wave','❄️ Cold snap'];
export function newGrain(){return{futures:{corn:GRAIN.corn.start,soy:GRAIN.soy.start},
 stored:{corn:0,soy:0},contract:null,weather:'🌤️ Mild',yieldFactor:1,lastHarvest:null,lastSale:null}}
export function newGame(){return{money:5000,month:1,year:1,tax:9,market:false,ordinance:false,
 grid:Array(W*H).fill('empty'),dev:Array(W*H).fill(0),crop:Array(W*H).fill(0),
 cropType:Array(W*H).fill(null),grain:newGrain()}}
const idx=(x,y)=>y*W+x, inb=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
const r2=n=>Math.round(n*100)/100;
export function neighbors(g,x,y){let n=[];for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(inb(x+dx,y+dy))n.push(idx(x+dx,y+dy));return n}
export function farmBlockSize(g,i){if(g.grid[i]!=='farm')return 0;let seen=new Set([i]),q=[i];
 while(q.length){let c=q.pop(),x=c%W,y=(c/W)|0;for(const n of neighbors(g,x,y))if(g.grid[n]==='farm'&&!seen.has(n)){seen.add(n);q.push(n)}}return seen.size}
export function pollution(g){
 let air=0,water=0;for(const t of g.grid){if(t==='ind')air+=3;if(t==='farm')water+=1;if(t==='power')air+=5}return{air,water}}
function nearRoad(g,i){const x=i%W,y=(i/W)|0;return neighbors(g,x,y).some(n=>g.grid[n]==='road')}
export function ensureGrain(g){ // old saves
 if(!g.grain)g.grain=newGrain();
 if(!g.cropType)g.cropType=Array(W*H).fill(null);
 for(let i=0;i<W*H;i++)if(g.grid[i]==='farm'&&!g.cropType[i])g.cropType[i]=((i%W)+((i/W)|0))%2?'soy':'corn';
 return g}
export function cashPrice(g,crop){ensureGrain(g);return r2(g.grain.futures[crop]+GRAIN[crop].basis)}
export function storageCapacity(g){return stats(g).elevators*ELEVATOR_CAPACITY}
export function storedTotal(g){ensureGrain(g);return g.grain.stored.corn+g.grain.stored.soy}
// Forward contract: lock cash price now for pct of next harvest.
export function signForward(g,pct=0.5){ensureGrain(g);
 if(g.grain.contract)return false;
 g.grain.contract={pct,cornPrice:cashPrice(g,'corn'),soyPrice:cashPrice(g,'soy'),year:g.year};
 return true}
export function sellStored(g,crop){ensureGrain(g);
 const bu=g.grain.stored[crop];if(!bu)return 0;
 const amt=Math.round(bu*cashPrice(g,crop));
 g.grain.stored[crop]=0;g.money+=amt;
 g.grain.lastSale=`Sold ${bu} bu ${GRAIN[crop].label} @ $${cashPrice(g,crop).toFixed(2)} = $${amt}`;
 return amt}
function moveFutures(g,rng){
 for(const c of['corn','soy']){const cfg=GRAIN[c],cur=g.grain.futures[c];
  const shock=(rng()*2-1)*(c==='corn'?0.06:0.05); // ±6% corn, ±5% soy monthly
  const revert=(cfg.start-cur)/cfg.start*0.08;    // mean reversion
  g.grain.futures[c]=r2(Math.max(cfg.start*0.55,Math.min(cfg.start*1.8,cur*(1+shock+revert))))}
 // weather: affects this year's yield + nudges prices
 const w=WEATHER[Math.floor(rng()*WEATHER.length)];g.grain.weather=w;
 g.grain.yieldFactor=w.includes('Good rain')?1.15:w.includes('Dry')||w.includes('Heat')?0.85:w.includes('Storms')?0.92:1;
}
export function stats(g){ensureGrain(g);
 let pop=0,jobs=0,farms=0,food=0,powerCap=0,powerUse=0,waterCap=0,waterUse=0,elevators=0,towers=0;
 for(let i=0;i<g.grid.length;i++){const t=g.grid[i],d=g.dev[i];
  if(t==='res'){pop+=d*20;powerUse+=d;waterUse+=d}
  if(t==='com'){jobs+=d*12;powerUse+=d;waterUse+=d}
  if(t==='ind'){jobs+=d*18;powerUse+=d*2;waterUse+=d}
  if(t==='farm'&&d>0){farms++;jobs+=4;food+=d*10;waterUse+=1}
  if(t==='power')powerCap+=200; if(t==='water')waterCap+=200;
  if(t==='tower'){towers++;waterCap+=300}
  if(t==='elevator')powerUse+=5;}
 const powered=powerCap>=powerUse;
 for(let i=0;i<g.grid.length;i++)if(g.grid[i]==='elevator'&&powered&&nearRoad(g,i)){elevators++;jobs+=15}
 const p=pollution(g);
 return{pop,jobs,farms,food,powerCap,powerUse,waterCap,waterUse,elevators,towers,air:p.air,waterPol:p.water,
  storageCap:elevators*ELEVATOR_CAPACITY,stored:storedTotal(g),
  unemployment:pop?Math.max(0,Math.round((1-jobs/(pop*0.5))*100)):0}}
export function tick(g,rng=Math.random){ensureGrain(g);
 const s=stats(g),season=SEASONS[Math.floor((g.month-1)/3)%4];
 const powered=s.powerCap>=s.powerUse, watered=s.waterCap>=s.waterUse;
 for(let i=0;i<g.grid.length;i++){const t=g.grid[i];
  if(t==='farm'){
   const big=farmBlockSize(g,i)>=16;
   if(big&&s.air<60&&g.dev[i]<3&&rng()<(g.ordinance?0.5:0.25))g.dev[i]++;
   if(!big)g.dev[i]=0;
   if(g.dev[i]>0)g.crop[i]=season==='Winter'?0:Math.min(3,g.crop[i]+1);
  }
  if(['res','com','ind'].includes(t)&&nearRoad(g,i)&&powered&&watered&&g.dev[i]<3){
   let chance=t==='res'?(s.jobs>s.pop*0.4?0.4:0.1):0.3;
   if(t==='res'&&s.air>80)chance=0.02;
   if(rng()<chance)g.dev[i]++;}
 }
 moveFutures(g,rng);
 // September harvest -> bushels of corn/soy
 let harvest=0,harvestReport=null;
 if(g.month===9){
  const boost=(g.market?1.5:1)*g.grain.yieldFactor;
  const bu={corn:0,soy:0};
  for(let i=0;i<g.grid.length;i++)if(g.grid[i]==='farm'&&g.dev[i]>0){
   const c=g.cropType[i]||'corn';
   bu[c]+=Math.round(g.dev[i]*g.crop[i]/3*GRAIN[c].yieldBu*boost);g.crop[i]=0}
  // moisture discount (elevator drying halves it)
  const moisture={corn:r2(13+rng()*6),soy:r2(11+rng()*5)};
  const lines=[];let storedNow=0;
  for(const c of['corn','soy']){if(!bu[c])continue;const cfg=GRAIN[c];
   let disc=Math.max(0,moisture[c]-cfg.moistureBase)*cfg.discountPerPoint;
   if(s.elevators>0)disc/=2;
   const spot=r2(cashPrice(g,c)*(1-disc));
   let left=bu[c];
   if(g.grain.contract){const cbu=Math.round(bu[c]*g.grain.contract.pct);
    const price=c==='corn'?g.grain.contract.cornPrice:g.grain.contract.soyPrice;
    const amt=Math.round(cbu*price);harvest+=amt;left-=cbu;
    lines.push(`${cbu} bu ${cfg.label} forward @ $${price.toFixed(2)} = $${amt}`)}
   // store remainder if elevator room, else sell spot
   const room=Math.max(0,s.storageCap-storedTotal(g));
   const store=Math.min(left,room);
   if(store>0){g.grain.stored[c]+=store;storedNow+=store;left-=store;
    lines.push(`${store} bu ${cfg.label} stored in elevator`)}
   if(left>0){const amt=Math.round(left*spot);harvest+=amt;
    lines.push(`${left} bu ${cfg.label} spot @ $${spot.toFixed(2)}${disc?` (${moisture[c]}% moisture, -${Math.round(disc*100)}% discount)`:''} = $${amt}`)}
  }
  if(g.grain.contract)g.grain.contract=null;
  harvestReport=lines.length?`🌾 Harvest Y${g.year}: `+lines.join(' · '):null;
  g.grain.lastHarvest=harvestReport;
 }
 const s2=stats(g);
 const taxes=Math.round((s2.pop*2+s2.jobs*3)*g.tax/100);
 const storageFees=Math.round(g.grain.stored.corn*GRAIN.corn.storageFee+g.grain.stored.soy*GRAIN.soy.storageFee);
 const upkeep=Math.round(s2.farms*1+(g.grid.filter(t=>t==='road').length)*0.2+(g.market?20:0)+s2.elevators*10+s2.towers*5)+storageFees;
 g.money+=taxes+harvest-upkeep;
 if(!g.market&&s2.farms>=20)g.market=true;
 g.month++;if(g.month>12){g.month=1;g.year++}
 return{season,taxes,harvest,upkeep,storageFees,harvestReport,...s2,market:g.market}}
export function place(g,tool,x,y){ensureGrain(g);if(!inb(x,y))return false;const i=idx(x,y),cost=TOOLS[tool]?.cost??0;
 if(g.money<cost)return false;
 if(tool==='bulldoze'){g.grid[i]='empty';g.dev[i]=0;g.crop[i]=0;g.cropType[i]=null}
 else{if(g.grid[i]!=='empty')return false;g.grid[i]=tool;g.dev[i]=['power','water','elevator','tower'].includes(tool)?1:0;
  if(tool==='farm')g.cropType[i]=(x+y)%2?'soy':'corn'} // checkerboard corn/soy mix
 g.money-=cost;return true}
export function serialize(g){return JSON.stringify(g)}
export function deserialize(s){const g=JSON.parse(s);if(!g.grid||g.grid.length!==W*H)throw new Error('bad save');return ensureGrain(g)}
