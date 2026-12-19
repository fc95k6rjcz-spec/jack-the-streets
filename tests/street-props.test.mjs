import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../street-props.inc.js',import.meta.url),'utf8');
function world(){const c=vm.createContext({smash:[],IX:[],RC:[],RR_:[],IY:[],T:96,CITY_WORKS:{},curMap:'big',SHOPS:[],nearLine:()=>({i:0}),at:()=>0,PAVE:1,ROAD:2});vm.runInContext(source.slice(0,source.indexOf('const worldBeforeFurniture')),c);return c;}
test('slow cars and walkers are blocked; fast vehicles keep destructible-prop impacts',()=>{
 const c=world();c.smash=[{x:0,y:0,type:'bin',alive:true}];
 const walker={x:2,y:0,vx:-5,vy:0};c.resolveStreetFurniture(walker,true);assert.ok(walker.x>=19);assert.equal(walker.vx,0);
 const car={x:2,y:0,vx:-30,vy:0,r:30};c.resolveStreetFurniture(car);assert.ok(car.x>=35);assert.equal(car.vx,0);
 const fast={x:2,y:0,vx:-150,vy:0,r:30};c.resolveStreetFurniture(fast);assert.equal(fast.x,2);
 c.smash[0].alive=false;const after={x:2,y:0};c.resolveStreetFurniture(after,true);assert.equal(after.x,2);
});
test('a new map rebuilds prop lookup and indoor actors are unaffected',()=>{
 const c=world();c.smash=[{x:0,y:0,alive:true}];c.nearbyStreetProps(0,0);c.smash=[{x:900,y:900,alive:true}];assert.equal(c.nearbyStreetProps(0,0).length,0);
 const actor={x:900,y:900,inside:{}};c.resolveStreetFurniture(actor,true);assert.equal(actor.x,900);
});
test('pump islands block vehicles without blocking the central access lane',()=>{
 const c=world();c.SHOPS=[{type:'fuel',x:1000,y:1000,w:288,h:96}];
 const lane={x:1000,y:1000,r:25};c.resolveStreetFurniture(lane);assert.equal(lane.x,1000);
 const pump={x:1000+288*.28,y:1000+96*.28,r:25};c.resolveStreetFurniture(pump);assert.ok(pump.x>1000+288*.28+30);
});

test('hidden city props do not block the rendered workshop floor',()=>{const c=world();Object.assign(c,{workshopWorldStage:()=>({}),withinWorkshopStage:()=>true,workshopLocal:()=>({x:.5,y:.6})});c.smash=[{x:0,y:0,type:'bin',alive:true}];const p={x:2,y:0};c.resolveStreetFurniture(p,true);assert.equal(p.x,2);});
