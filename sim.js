// Farm Town sim core — pure, testable. Original game, no SimCity assets/names.
export const W=32,H=24;
export const TOOLS={
 road:{cost:10,label:'Road'}, farm:{cost:20,label:'Farm zone'}, res:{cost:30,label:'Homes'},
 com:{cost:40,label:'Shops'}, ind:{cost:40,label:'Factory'}, power:{cost:500,label:'Power plant'},
 water:{cost:300,label:'Water pump'}, elevator:{cost:800,label:'Grain elevator'},
 tower:{cost:400,label:'Water tower'}, bulldoze:{cost:5,label:'Bulldoze'}};
export const SEASONS=['Spring','Summer','Fall','Winter'];
export function newGame(){return{money:5000,month:1,year:1,tax:9,market:false,ordinance:false,
 grid:Array(W*H).fill('empty'),dev:Array(W*H).fill(0),crop:Array(W*H).fill(0)}}
const idx=(x,y)=>y*W+x, inb=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
export function neighbors(g,x,y){let n=[];for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(inb(x+dx,y+dy))n.push(idx(x+dx,y+dy));return n}
// Largest connected farm block containing tile (for 8x8 rule use block area>=64? too strict for 32x24; use >=16 tiles = 4x4, documented)
export function farmBlockSize(g,i){if(g.grid[i]!=='farm')return 0;let seen=new Set([i]),q=[i];
 while(q.length){let c=q.pop(),x=c%W,y=(c/W)|0;for(const n of neighbors(g,x,y))if(g.grid[n]==='farm'&&!seen.has(n)){seen.add(n);q.push(n)}}return seen.size}
export function pollution(g){ // air from factories, water from farms
 let air=0,water=0;for(const t of g.grid){if(t==='ind')air+=3;if(t==='farm')water+=1;if(t==='power')air+=5}return{air,water}}
function nearRoad(g,i){const x=i%W,y=(i/W)|0;return neighbors(g,x,y).some(n=>g.grid[n]==='road')}
export function stats(g){
 let pop=0,jobs=0,farms=0,food=0,powerCap=0,powerUse=0,waterCap=0,waterUse=0,elevators=0,towers=0;
 for(let i=0;i<g.grid.length;i++){const t=g.grid[i],d=g.dev[i];
  if(t==='res'){pop+=d*20;powerUse+=d;waterUse+=d}
  if(t==='com'){jobs+=d*12;powerUse+=d;waterUse+=d}
  if(t==='ind'){jobs+=d*18;powerUse+=d*2;waterUse+=d}
  if(t==='farm'&&d>0){farms++;jobs+=4;food+=d*10;waterUse+=1}
  if(t==='power')powerCap+=200; if(t==='water')waterCap+=200;
  if(t==='tower'){towers++;waterCap+=300} // storage capacity
  if(t==='elevator')powerUse+=5;}
 // grain elevator active only with road access + enough power: +15 farm jobs each
 const powered=powerCap>=powerUse;
 for(let i=0;i<g.grid.length;i++)if(g.grid[i]==='elevator'&&powered&&nearRoad(g,i)){elevators++;jobs+=15}
 const p=pollution(g);
 return{pop,jobs,farms,food,powerCap,powerUse,waterCap,waterUse,elevators,towers,air:p.air,waterPol:p.water,
  unemployment:pop?Math.max(0,Math.round((1-jobs/(pop*0.5))*100)):0}}
export function tick(g){ // one month
 const s=stats(g),season=SEASONS[Math.floor((g.month-1)/3)%4];
 const powered=s.powerCap>=s.powerUse, watered=s.waterCap>=s.waterUse;
 for(let i=0;i<g.grid.length;i++){const t=g.grid[i];
  if(t==='farm'){ // develops only in big blocks, low air pollution; ordinance boosts
   const big=farmBlockSize(g,i)>=16;
   if(big&&s.air<60&&g.dev[i]<3&&Math.random()<(g.ordinance?0.5:0.25))g.dev[i]++;
   if(!big)g.dev[i]=0;
   if(g.dev[i]>0)g.crop[i]=season==='Winter'?0:Math.min(3,g.crop[i]+1); // grow spring-fall
  }
  if(['res','com','ind'].includes(t)&&nearRoad(g,i)&&powered&&watered&&g.dev[i]<3){
   let chance=t==='res'?(s.jobs>s.pop*0.4?0.4:0.1):0.3;
   if(t==='res'&&s.air>80)chance=0.02;
   if(Math.random()<chance)g.dev[i]++;}
 }
 // harvest in Fall
 let harvest=0; if(g.month===9){const boost=(g.market?1.5:1)*(1+0.25*s.elevators); // +25% per active elevator
  for(let i=0;i<g.grid.length;i++)if(g.grid[i]==='farm'&&g.dev[i]>0){harvest+=g.dev[i]*g.crop[i]*15*boost;g.crop[i]=0} harvest=Math.round(harvest)}
 const s2=stats(g);
 const taxes=Math.round((s2.pop*2+s2.jobs*3)*g.tax/100);
 const upkeep=Math.round(s2.farms*1+ (g.grid.filter(t=>t==='road').length)*0.2 + (g.market?20:0) + s2.elevators*10 + s2.towers*5);
 g.money+=taxes+harvest-upkeep;
 if(!g.market&&s2.farms>=20){g.market=true} // Farmer's Market reward unlock
 g.month++; if(g.month>12){g.month=1;g.year++}
 return{season,taxes,harvest,upkeep,...s2,market:g.market}}
export function place(g,tool,x,y){if(!inb(x,y))return false;const i=idx(x,y),cost=TOOLS[tool]?.cost??0;
 if(g.money<cost)return false;
 if(tool==='bulldoze'){g.grid[i]='empty';g.dev[i]=0;g.crop[i]=0}
 else{if(g.grid[i]!=='empty')return false;g.grid[i]=tool;g.dev[i]=['power','water','elevator','tower'].includes(tool)?1:0}
 g.money-=cost;return true}
export function serialize(g){return JSON.stringify(g)}
export function deserialize(s){const g=JSON.parse(s);if(!g.grid||g.grid.length!==W*H)throw new Error('bad save');return g}
