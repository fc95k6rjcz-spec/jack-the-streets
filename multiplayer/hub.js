import {randomBytes,randomUUID} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
const CITIES=new Set(['nb','syd','home']);
const ERRORS={NOT_FOUND:'Room not found or expired. Ask your friend for a fresh code.',CITY:'This room is in a different city.',FULL:'This room already has eight players.',SESSION:'Your session ended. Join the room again.',CLAIMED:'That job is taken, completed, or you already have a job.',NOT_OWNER:'You do not own that job.'};
export function cleanState(s){
 if(!s||![s.x,s.y,s.a].every(Number.isFinite)||s.x<0||s.y<0||s.x>50000||s.y>50000)return null;
 return {x:s.x,y:s.y,a:s.a%(Math.PI*2),car:/^[a-z0-9_]{1,30}$/.test(s.car)?s.car:'pocket',foot:!!s.foot,colour:/^#[0-9a-f]{6}$/i.test(s.colour)?s.colour:'#38bba5',appearance:/^[a-z-]{1,24}$/.test(s.appearance)?s.appearance:'redline',inside:!!s.inside,paused:!!s.paused};
}
const roomCode=()=>randomBytes(5).toString('hex').toUpperCase();
export function createRoomHub({store,now=Date.now,tickMs=150}={}){
 const wss=new WebSocketServer({noServer:true,maxPayload:4096}),sessions=new Set();let ticking=false,timer=null;
 const send=(ws,m)=>{if(ws.readyState===WebSocket.OPEN&&ws.bufferedAmount<64000)ws.send(JSON.stringify(m))};
 const snapshot=(code,r)=>({type:'snapshot',room:code,city:r.city,players:r.players.map(p=>({id:p.id,name:p.name,...p.state})),claims:r.claims||{},completed:r.completed||[]});
 const fail=(ws,result)=>send(ws,{type:'error',code:result.error,city:result.city,message:ERRORS[result.error]||'Multiplayer is temporarily unavailable.'});
 async function tick(){
  if(ticking)return;ticking=true;
  try{
   const groups=new Map();for(const s of sessions){if(now()-s.lastHeard>20000){s.ws.close(1001,'Connection idle');continue}if(!groups.has(s.room))groups.set(s.room,[]);groups.get(s.room).push(s)}
   await Promise.all([...groups].map(async([room,list])=>{
    try{const result=await store.apply(room,{kind:'tick',updates:list.map(s=>({id:s.id,token:s.token,connection:s.connection,state:s.state}))},now());
     if(result.error){for(const s of list){fail(s.ws,result);s.ws.close(1008,'Room unavailable')}return}
     const message=snapshot(room,result);for(const s of list){send(s.ws,message);s.failures=0}
    }catch{for(const s of list)if(++s.failures>=3)s.ws.close(1012,'Storage reconnect')}
   }));
  }finally{ticking=false}
 }
 wss.on('connection',ws=>{
  let session=null,joining=false,busy=false,count=0,windowAt=now();const expiry=setTimeout(()=>{if(!session)ws.close(1008,'Join required')},10000);expiry.unref();
  ws.on('error',()=>{});
  ws.on('message',async data=>{
   if(now()-windowAt>1000){count=0;windowAt=now()}if(++count>35){ws.close(1008,'Too many messages');return}
   let m;try{m=JSON.parse(data.toString())}catch{return}if(!m||typeof m!=='object'||Array.isArray(m))return;
   try{
    if(m.type==='join'&&!session&&!joining){
     joining=true;
     if(!CITIES.has(m.city)||!cleanState(m.state)){fail(ws,{error:'INVALID'});ws.close(1008);return}
     const create=m.action==='create',room=create?roomCode():String(m.room||'').toUpperCase();
     if(!/^[A-F0-9]{10}$/.test(room)){fail(ws,{error:'NOT_FOUND'});ws.close(1008);return}
     const resume=m.resume&&/^[a-f0-9-]{36}$/.test(m.resume.id)&&/^[a-f0-9]{48}$/.test(m.resume.token)?m.resume:null;
     const candidate={ws,room,id:resume?.id||randomUUID(),token:resume?.token||randomBytes(24).toString('hex'),connection:randomUUID(),name:String(m.name||'Driver').replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,20)||'Driver',state:cleanState(m.state),lastHeard:now(),failures:0};
     const r=await store.apply(room,{kind:create?'create':'join',city:m.city,...candidate,ws:undefined},now());
     if(r.error){fail(ws,r);ws.close(1008);return}
     session=candidate;sessions.add(session);clearTimeout(expiry);
     if(ws.readyState!==WebSocket.OPEN){sessions.delete(session);await store.apply(room,{kind:'leave',id:session.id,token:session.token,connection:session.connection},now());return}
     send(ws,{...snapshot(room,r),type:'welcome',id:session.id,resume:{id:session.id,token:session.token}});
     if(!timer){timer=setInterval(tick,tickMs);timer.unref()}
     return;
    }
    if(!session)return;session.lastHeard=now();
    if(m.type==='position'){const state=cleanState(m);if(state)session.state=state;return}
    if(m.type==='ping'){send(ws,{type:'pong'});return}
    if(!['claim','finish','release','leave'].includes(m.type)||busy)return;
    if(m.type!=='leave'&&(!/^job-\d{3}$/.test(m.job)||Number(m.job.slice(4))<1||Number(m.job.slice(4))>300))return;
    busy=true;const r=await store.apply(session.room,{kind:m.type,id:session.id,token:session.token,connection:session.connection,job:m.job},now());
    if(m.type==='claim')send(ws,{type:'claim',job:m.job,ok:!r.error,reason:r.error?ERRORS[r.error]:''});
    if(m.type==='leave'){sessions.delete(session);ws.close(1000,'Left room')}
    else if(!r.error)send(ws,snapshot(session.room,r));
   }catch{send(ws,{type:'error',code:'UNAVAILABLE',message:'Multiplayer is temporarily unavailable. Please try again.'});if(!session)ws.close(1013,'Unavailable')}
   finally{busy=false;joining=false}
  });
  ws.on('close',()=>{clearTimeout(expiry);if(session)sessions.delete(session);if(!sessions.size&&timer){clearInterval(timer);timer=null}});
 });
 return {sessions,wss,tick,upgrade(req,socket,head){
  let originOK=false;try{originOK=new URL(req.headers.origin).host===req.headers.host}catch{}
  if(!originOK){socket.destroy();return}
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
 },close(){if(timer)clearInterval(timer);for(const ws of wss.clients)ws.terminate();wss.close()}};
}
