import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../arrest-scene.inc.js',import.meta.url),'utf8');
function fixture(){
 const service={hidden:false};
 const c={cars:[],cops:[],ARREST:null,document:{getElementById:()=>service},
  officerStep(o,g){Object.assign(o,g)},resolveStreetFurniture(o){o.furnitureChecked=true},updateFootOfficers(){},syncCityUI(){service.hidden=false}};
 vm.createContext(c);vm.runInContext(source,c);return {c,service};
}
test('officers stop within arrest range without standing on the player',()=>{
 const {c}=fixture(),h={human:true,foot:true,x:100,y:100},o={x:0,y:100};c.cars.push(h);
 c.officerStep(o,h,.1);assert.equal(Math.hypot(o.x-h.x,o.y-h.y),26);assert(o.furnitureChecked);
});
test('overlapping officers separate from the player and street furniture is checked',()=>{
 const {c}=fixture(),h={human:true,foot:true,x:100,y:100};c.cars.push(h);
 const a={x:100,y:100,a:0},b={x:100,y:100,a:Math.PI/2};c.cops.push({offs:[a,b]});c.updateFootOfficers(.1);
 for(const o of [a,b]){assert(Math.hypot(o.x-h.x,o.y-h.y)>=24);assert(o.furnitureChecked)}
 assert(Math.hypot(a.x-b.x,a.y-b.y)>=22);
});
test('custody suppresses stale entry prompts and service buttons',()=>{
 for(const state of ['cuff','jail','surrender']){const {c,service}=fixture();const h={human:true,[state]:true,entryPrompt:{}};c.cars.push(h);c.syncCityUI();assert.equal(h.entryPrompt,null);assert(service.hidden)}
});
test('normal service buttons remain available outside custody',()=>{const {c,service}=fixture();c.cars.push({human:true});c.syncCityUI();assert.equal(service.hidden,false)});
