/* One atomic operation per room tick; no process-local production room state. */
export const ROOM_SCRIPT = `
local key=KEYS[1]
local op=cjson.decode(ARGV[1])
local now=tonumber(ARGV[2])
local raw=redis.call('GET',key)
local r=raw and cjson.decode(raw) or nil
if op.kind=='create' then
 if r then return cjson.encode({error='COLLISION'}) end
 r={city=op.city,players={},claims={},completed={}}
elseif not r then return cjson.encode({error='NOT_FOUND'}) end
for id,p in pairs(r.players) do
 if now-p.seen>25000 then
  r.players[id]=nil
  for job,owner in pairs(r.claims) do if owner==id then r.claims[job]=nil end end
 end
end
local error=nil
if op.kind=='join' or op.kind=='create' then
 if r.city~=op.city then return cjson.encode({error='CITY',city=r.city}) end
 local p=r.players[op.id]
 if p and p.token~=op.token then return cjson.encode({error='SESSION'}) end
 local count=0;for _ in pairs(r.players) do count=count+1 end
 if not p and count>=8 then return cjson.encode({error='FULL'}) end
 r.players[op.id]={token=op.token,connection=op.connection,name=op.name,state=op.state,seen=now}
elseif op.kind=='tick' then
 for _,u in ipairs(op.updates) do
  local p=r.players[u.id]
  if p and p.token==u.token and p.connection==u.connection then
   p.seen=now;p.state=u.state
  end
 end
else
 local p=r.players[op.id]
 if not p or p.token~=op.token or p.connection~=op.connection then return cjson.encode({error='SESSION'}) end
 p.seen=now
 if op.kind=='leave' then
  r.players[op.id]=nil
  for job,id in pairs(r.claims) do if id==op.id then r.claims[job]=nil end end
 elseif op.kind=='claim' then
  local busy=false;for _,id in pairs(r.claims) do if id==op.id then busy=true end end
  if busy or r.claims[op.job] or r.completed[op.job] then error='CLAIMED' else r.claims[op.job]=op.id end
 elseif op.kind=='finish' or op.kind=='release' then
  if r.claims[op.job]~=op.id then error='NOT_OWNER' else
   r.claims[op.job]=nil;if op.kind=='finish' then r.completed[op.job]=true end
  end
 end
end
redis.call('SET',key,cjson.encode(r),'EX',120)
local players={};for id,p in pairs(r.players) do
 table.insert(players,{id=id,name=p.name,state=p.state})
end
local completed={};for job in pairs(r.completed) do table.insert(completed,job) end
return cjson.encode({error=error,city=r.city,players=players,claims=r.claims,completed=completed})
`;

export class RedisRoomStore {
 constructor({url=process.env.KV_REST_API_URL,token=process.env.KV_REST_API_TOKEN,namespace=process.env.VERCEL_ENV==='production'?'live':'preview'}={}){
  if(!url||!token)throw Error('Multiplayer storage is not configured');
  this.url=url;this.token=token;this.namespace=namespace;
 }
 async apply(code,op,now=Date.now()){
  const response=await fetch(this.url,{method:'POST',headers:{Authorization:'Bearer '+this.token,'Content-Type':'application/json'},body:JSON.stringify(['EVAL',ROOM_SCRIPT,1,`jack:rooms:v1:${this.namespace}:${code}`,JSON.stringify(op),String(now)]),signal:AbortSignal.timeout(5000)});
  const data=await response.json();if(!response.ok||data.error)throw Error('Room storage is temporarily unavailable');
  const result=JSON.parse(data.result);
  // Redis Lua encodes an empty table as an object, not an array.
  result.players=Array.isArray(result.players)?result.players:[];
  result.completed=Array.isArray(result.completed)?result.completed:[];
  return result;
 }
}

// Local development only. Production always uses Redis across function instances.
export class MemoryRoomStore {
 constructor(){this.rooms=new Map()}
 async apply(code,op,now=Date.now()){
  let r=this.rooms.get(code);if(r&&now-r.updated>120000){this.rooms.delete(code);r=null}
  if(op.kind==='create'){if(r)return{error:'COLLISION'};r={city:op.city,players:{},claims:{},completed:{}};this.rooms.set(code,r)}
  if(!r)return{error:'NOT_FOUND'};
  for(const [id,p]of Object.entries(r.players))if(now-p.seen>25000){delete r.players[id];for(const [job,owner]of Object.entries(r.claims))if(owner===id)delete r.claims[job]}
  let error;
  if(['join','create'].includes(op.kind)){
   if(r.city!==op.city)return{error:'CITY',city:r.city};const p=r.players[op.id];
   if(p&&p.token!==op.token)return{error:'SESSION'};
   if(!p&&Object.keys(r.players).length>=8)return{error:'FULL'};
   r.players[op.id]={token:op.token,connection:op.connection,name:op.name,state:op.state,seen:now};
  }else if(op.kind==='tick'){
   for(const u of op.updates){const p=r.players[u.id];if(p&&p.token===u.token&&p.connection===u.connection){p.seen=now;p.state=u.state}}
  }else{
   const p=r.players[op.id];if(!p||p.token!==op.token||p.connection!==op.connection)return{error:'SESSION'};p.seen=now;
   if(op.kind==='leave'){delete r.players[op.id];for(const [job,id]of Object.entries(r.claims))if(id===op.id)delete r.claims[job]}
   else if(op.kind==='claim'){if(Object.values(r.claims).includes(op.id)||r.claims[op.job]||r.completed[op.job])error='CLAIMED';else r.claims[op.job]=op.id}
   else if(['finish','release'].includes(op.kind)){if(r.claims[op.job]!==op.id)error='NOT_OWNER';else{delete r.claims[op.job];if(op.kind==='finish')r.completed[op.job]=true}}
  }
  r.updated=now;
  return structuredClone({error,city:r.city,players:Object.entries(r.players).map(([id,p])=>({id,name:p.name,state:p.state})),claims:r.claims,completed:Object.keys(r.completed)});
 }
}
