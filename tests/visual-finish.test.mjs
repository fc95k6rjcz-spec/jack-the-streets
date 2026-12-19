import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
function room(theme){
 const c=vm.createContext({clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),retailDefinition:id=>({id,theme}),retailFixtures:()=>[]});
 const base=read('retail-depth.inc.js'),finish=read('visual-finish.inc.js');
 vm.runInContext(base.slice(0,base.indexOf('function drawRetailPerson')),c);
 vm.runInContext(finish.slice(finish.indexOf('const RETAIL_HD_LAYOUTS'),finish.indexOf('// Each road class')),c);return c;
}
for(const theme of ['food','tech','grocery','fashion','sport','books','home'])test(theme+' has a clear centre aisle, solid counter and reachable exit',()=>{
 const c=room(theme),i={sh:{type:'sample'},px:.5,py:.78};
 for(let n=0;n<160;n++)c.moveRetailActor(i,0,-.005);
 assert.ok(i.py>=.338&&i.py<.35,'counter must stop the player');
 for(let n=0;n<160;n++)c.moveRetailActor(i,0,.005);
 assert.ok(i.py>.94,'entrance remains reachable');
 i.px=.5;i.py=.56;for(let n=0;n<40;n++)c.moveRetailActor(i,-.005,0);
 assert.ok(i.px<.31,'cross aisle remains open');
});
test('full-size interiors load once on demand instead of fetching every room on startup',()=>{
 let requests=0;const c=vm.createContext({Image:class{constructor(){requests++;}},PIZZA_INTERIOR_ART:{id:'pizza'}}),s=read('visual-finish.inc.js');
 vm.runInContext(s.slice(0,s.indexOf('const retailBeforeFullSize')),c);
 assert.equal(requests,0);const a=c.retailHDImage({id:'mart',theme:'tech'}),b=c.retailHDImage({id:'phones',theme:'tech'});assert.equal(a,b);assert.equal(requests,1);assert.equal(c.retailHDImage({id:'pizza',theme:'food'}).id,'pizza');assert.equal(requests,1);
});
