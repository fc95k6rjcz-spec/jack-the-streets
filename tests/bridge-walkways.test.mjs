import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../bridge-walkways.inc.js',import.meta.url),'utf8');
test('both harbour footpaths are dry continuously and water stays outside the deck',()=>{
 const c=vm.createContext({MARKS:[{k:'bridge',x:500,y0:100,y1:1000}],T:96,PAVE:3,surface:()=>9,drawCityExpansionGround:()=>{},Image:class {},prepareCityWorks:()=>{}});vm.runInContext(source,c);
 for(const x of [385,615])for(let y=64;y<=1036;y+=12)assert.equal(c.surface(x,y),3);
 assert.equal(c.surface(500,500),9);assert.equal(c.surface(680,500),9);
});
test('outer rails keep pedestrians on the bridge and stop outward velocity',()=>{
 const c=vm.createContext({MARKS:[{k:'bridge',x:500,y0:100,y1:1000}],T:96,PAVE:3,surface:()=>9,drawCityExpansionGround:()=>{},Image:class {},prepareCityWorks:()=>{}});vm.runInContext(source,c);
 for(const side of [-1,1]){const p={x:500+side*138,y:500,vx:side*30};c.resolveHarbourRail(p,8);assert.equal(p.x,500+side*129);assert.equal(p.vx,0);}
 const road={x:500,y:500,vx:5};c.resolveHarbourRail(road,25);assert.equal(road.x,500);assert.equal(road.vx,5);
});

test('landmark roof blocks vehicles but the outer promenade is accessible',()=>{
 const c=vm.createContext({MARKS:[{k:'opera',x:500,y:500}],T:96,PAVE:3,surface:()=>9,drawCityExpansionGround:()=>{},Image:class {},prepareCityWorks:()=>{}});vm.runInContext(source,c);
 const car={x:500,y:500,vx:5,vy:0};c.resolveOperaWalls(car,25);assert.ok(car.x!==500||car.y!==500);
 const walker={x:500,y:640};c.resolveOperaWalls(walker,8);assert.equal(walker.y,640);assert.equal(walker.x,500);
});
