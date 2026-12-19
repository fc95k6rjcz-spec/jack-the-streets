import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../retail-depth.inc.js',import.meta.url),'utf8');
function room(){const context=vm.createContext({clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),retailDefinition:id=>({id,theme:'food'}),retailFixtures:()=>[]});vm.runInContext(source.slice(0,source.indexOf('function drawRetailPerson')),context);return context;}
test('pizza centre aisle reaches counter without entering it and allows return to exit',()=>{
 const c=room(),i={sh:{type:'pizza'},px:.5,py:.78};for(let n=0;n<150;n++)c.moveRetailActor(i,0,-.005);
 assert.ok(i.py>=.378&&i.py<.39);for(let n=0;n<150;n++)c.moveRetailActor(i,0,.005);assert.ok(i.py>.94);
});
test('pizza booth blocks sideways movement while allowing movement along the aisle',()=>{
 const c=room(),i={sh:{type:'pizza'},px:.398,py:.72};c.moveRetailActor(i,-.01,-.01);
 assert.equal(i.px,.398);assert.equal(i.py,.71);
});
