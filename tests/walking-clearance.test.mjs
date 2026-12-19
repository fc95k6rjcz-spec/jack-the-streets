import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../city-expansion.inc.js',import.meta.url),'utf8');
function world(){
 const b={x0:100,y0:100,x1:300,y1:300};
 const c=vm.createContext({SHOPS:[],insideBuilding:p=>p.x>100&&p.x<300&&p.y>100&&p.y<300?b:null,buildingDoor:()=>({x:200,y:300})});
 vm.runInContext(src.slice(src.indexOf('function footTransitionAllowed'),src.indexOf('const updateFootBeforeDoors')),c);return c;
}
test('walking diagonally against a wall slides along it instead of pinning both axes',()=>{
 const c=world(),p={x:99,y:150,vx:100,vy:100};
 for(let i=0;i<15;i++){const from={x:p.x,y:p.y};p.x+=3;p.y+=3;c.slideFootAlongWalls(p,from);}
 assert.equal(p.x,99);assert.equal(p.y,195);assert.equal(p.vx,0);assert.equal(p.vy,100);
});
test('wall corners and doorways remain traversable without crossing solid walls',()=>{
 const c=world(),corner={x:103,y:103,vx:100,vy:100};c.slideFootAlongWalls(corner,{x:99,y:99});assert.equal(corner.y,99);assert.equal(corner.x,103);
 const doorway={x:200,y:299,vx:0,vy:-100};c.slideFootAlongWalls(doorway,{x:200,y:305});assert.equal(doorway.y,299);
 const away={x:96,y:150,vx:-100,vy:0};c.slideFootAlongWalls(away,{x:99,y:150});assert.equal(away.x,96);
});
test('the visible workshop floor overrides unrelated underlying city building footprints',()=>{
 const c=world();Object.assign(c,{workshopWorldStage:()=>({}),withinWorkshopStage:()=>true,workshopLocal:(s,x,y)=>({x,y}),workshopDrivingBlocked:()=>false,workshopEstate:()=>({}),save:{p1:{}}});
 const p={x:103,y:153,vx:100,vy:100,player:'p1'};c.slideFootAlongWalls(p,{x:99,y:150});assert.equal(p.x,103);assert.equal(p.y,153);
});
