import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {WebSocket} from 'ws';
import {createRoomHub,cleanState} from '../multiplayer/hub.js';
import {MemoryRoomStore} from '../multiplayer/store.js';
const state={x:1000,y:1000,a:0,car:'pocket',foot:false,colour:'#ffcc33'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<200;i++){const v=fn();if(v)return v;await sleep(10)}throw Error('Timed out')}
async function setup(store){const server=http.createServer(),hub=createRoomHub({store,tickMs:40});server.on('upgrade',hub.upgrade);await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;return{hub,url,close:async()=>{hub.close();await new Promise(r=>server.close(r))}}}
async function client(app){const ws=new WebSocket(app.url.replace('http:','ws:')+'/api/multiplayer',{origin:app.url}),messages=[];ws.on('message',d=>messages.push(JSON.parse(d)));await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j)});return{ws,messages,send:m=>ws.send(JSON.stringify(m)),take:async(type)=>until(()=>messages.find(m=>m.type===type))}}
const join=(action,room,more={})=>({type:'join',action,room,city:'nb',name:'Jack',state,...more});
test('players on separate server instances share rooms, positions and exclusive job claims',async()=>{
 const store=new MemoryRoomStore(),a=await setup(store),b=await setup(store);try{
  const one=await client(a);one.send(join('create'));const w1=await one.take('welcome');assert.match(w1.room,/^[A-F0-9]{10}$/);
  const two=await client(b);two.send(join('join',w1.room,{name:'Ray'}));const w2=await two.take('welcome');assert.notEqual(w1.id,w2.id);assert.equal(w2.players.length,2);
  one.send({type:'position',...state,x:1100,foot:true,appearance:'violet'});await until(()=>two.messages.some(m=>m.type==='snapshot'&&m.players.some(p=>p.id===w1.id&&p.x===1100&&p.foot)));
  one.send({type:'claim',job:'job-001'});two.send({type:'claim',job:'job-001'});const c1=await one.take('claim'),c2=await two.take('claim');assert.equal(Number(c1.ok)+Number(c2.ok),1);
  const winner=c1.ok?one:two,loser=c1.ok?two:one;winner.send({type:'finish',job:'job-001'});await until(()=>loser.messages.some(m=>m.completed?.includes('job-001')));
  for(const m of [...one.messages,...two.messages])if(m.players)for(const p of m.players){assert(!('token'in p));assert(!('connection'in p))}
  one.send({type:'leave'});await until(()=>two.messages.some(m=>m.type==='snapshot'&&m.players.length===1));
 }finally{await a.close();await b.close()}
});
test('a disconnected player resumes their identity and job on another instance',async()=>{
 const store=new MemoryRoomStore(),a=await setup(store),b=await setup(store);try{
  const one=await client(a);one.send(join('create'));const welcome=await one.take('welcome');one.send({type:'claim',job:'job-002'});assert((await one.take('claim')).ok);one.ws.terminate();
  const resumed=await client(b);resumed.send(join('join',welcome.room,{resume:welcome.resume}));const next=await resumed.take('welcome');assert.equal(next.id,welcome.id);assert.equal(next.claims['job-002'],welcome.id);assert.equal(next.players.length,1);
  const bad=await client(a);bad.send(join('join',welcome.room,{resume:{id:welcome.id,token:'0'.repeat(48)}}));assert.equal((await bad.take('error')).code,'SESSION');
 }finally{await a.close();await b.close()}
});
test('rooms enforce eight players, isolate codes, and reject city mismatches',async()=>{
 const app=await setup(new MemoryRoomStore());try{
  const first=await client(app);first.send(join('create'));const {room}=await first.take('welcome');
  for(let i=0;i<7;i++){const c=await client(app);c.send(join('join',room));await c.take('welcome')}
  const ninth=await client(app);ninth.send(join('join',room));assert.equal((await ninth.take('error')).code,'FULL');
  const wrong=await client(app);wrong.send(join('join',room,{city:'syd'}));assert.equal((await wrong.take('error')).code,'CITY');
  const other=await client(app);other.send(join('create'));assert.equal((await other.take('welcome')).players.length,1);
  const missing=await client(app);missing.send(join('join','0000000000'));assert.equal((await missing.take('error')).code,'NOT_FOUND');
 }finally{await app.close()}
});
test('stale players release claims and completed jobs stay completed',async()=>{
 const store=new MemoryRoomStore(),op={kind:'create',city:'nb',id:'a',token:'t',connection:'c',name:'Jack',state};await store.apply('ROOM',op,0);
 await store.apply('ROOM',{...op,kind:'claim',job:'job-001'},1);await store.apply('ROOM',{...op,kind:'finish',job:'job-001'},2);await store.apply('ROOM',{...op,kind:'claim',job:'job-002'},3);
 const r=await store.apply('ROOM',{kind:'tick',updates:[]},26000);assert.equal(r.players.length,0);assert.equal(r.claims['job-002'],undefined);assert.deepEqual(r.completed,['job-001']);
});
test('invalid positions cannot poison snapshots',()=>{assert.equal(cleanState({...state,x:Infinity}),null);assert.equal(cleanState({...state,y:-1}),null);const p=cleanState({...state,car:'<script>',colour:'red',appearance:'<x>'});assert.equal(p.car,'pocket');assert.equal(p.colour,'#38bba5');assert.equal(p.appearance,'redline')});
