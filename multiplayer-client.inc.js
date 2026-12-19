/* Invite-code city rooms. Secrets stay on the server; browser sessions are guests. */
Object.assign(OPEN_WORLD,{room:null,resume:null,retry:0,status:'solo',generation:0,heartbeat:null,retryTimer:null,claimTimer:null,city:null});
const inviteRoom=new URLSearchParams(location.search).get('room')||'';
function multiplayerState(h){return {x:h.x,y:h.y,a:h.a,car:h.def?.id||'pocket',foot:!!h.foot,colour:h.color||'#38bba5',appearance:save[h.player]?.appearance||'redline',inside:!!(h.inside||h.jail||h.cuff==='ride'),paused:!!(paused||COMIC||document.hidden)};}
function multiplayerStatus(text){OPEN_WORLD.status=text;const el=document.getElementById('multiplayerStatus');if(el)el.textContent=text;}
sendOpenWorld=function(message){const ws=OPEN_WORLD.socket;if(ws?.readyState===WebSocket.OPEN&&ws.bufferedAmount<16000)ws.send(JSON.stringify(message));};
disconnectOpenWorld=function(){
 const h=cars.find(c=>c.human);if(OPEN_WORLD.joined&&CONTRACT&&h)endContract(h,false,'Left multiplayer room');
 sendOpenWorld({type:'leave'});const ws=OPEN_WORLD.socket;++OPEN_WORLD.generation;
 clearInterval(OPEN_WORLD.heartbeat);clearTimeout(OPEN_WORLD.retryTimer);clearTimeout(OPEN_WORLD.claimTimer);
 OPEN_WORLD.socket=null;OPEN_WORLD.joined=false;OPEN_WORLD.id=null;OPEN_WORLD.room=null;OPEN_WORLD.resume=null;OPEN_WORLD.pending=null;OPEN_WORLD.peers.clear();OPEN_WORLD.claims={};OPEN_WORLD.completed=[];OPEN_WORLD.retry=0;
 ws?.close(1000,'Left room');multiplayerStatus('solo');
};
openWorldMenu=function(h){
 if(!h||!CAMP()||curMap!=='big'){toast('Enter the city first to play with friends.');return}
 return cityModal('PLAY WITH FRIENDS',({card,note,option,close})=>{
  card.classList.add('multiplayer-menu');note.id='multiplayerStatus';
  const cityName=CITY==='nb'?'Northern Beaches':CITY==='syd'?'Sydney':'Home city';
  if(OPEN_WORLD.joined){
   note.textContent=cityName+' · '+(OPEN_WORLD.peers.size+1)+' of 8 players';
   const code=document.createElement('p');code.className='multiplayer-code';code.textContent=OPEN_WORLD.room;card.append(code);
   option('COPY INVITE LINK','Send this link to a friend',async()=>{const url=new URL(location.href);url.searchParams.set('room',OPEN_WORLD.room);url.searchParams.set('city',CITY);try{await navigator.clipboard.writeText(url.href);note.textContent='Invite link copied.'}catch{note.textContent='Room code: '+OPEN_WORLD.room}});
   const list=document.createElement('p');list.textContent=[save[h.player]?.displayName||'You',...Array.from(OPEN_WORLD.peers.values(),p=>p.name)].join(' · ');card.append(list);
   option('LEAVE ROOM','Return to solo play. Your current shared job will end.',()=>{disconnectOpenWorld();close()});
  }else if(OPEN_WORLD.socket||OPEN_WORLD.retryTimer){
   note.textContent=OPEN_WORLD.status;option('CANCEL CONNECTION','Keep playing solo',()=>{disconnectOpenWorld();close()});
  }else{
   note.textContent=cityName+' · Up to 8 players. Drive and walk together, and compete for dispatch jobs. Traffic, police and story missions are local to each player.';
   option('CREATE ROOM','Get a code to share with your friends',()=>{close();connectOpenWorld(h,{action:'create'})});
   const label=document.createElement('label');label.textContent='FRIEND’S ROOM CODE';label.htmlFor='multiplayerCode';
   const input=document.createElement('input');input.id='multiplayerCode';input.placeholder='10-character room code';input.maxLength=10;input.autocomplete='off';input.spellcheck=false;input.value=inviteRoom.toUpperCase();card.append(label,input);
   const join=()=>{const room=input.value.trim().toUpperCase();if(!/^[A-F0-9]{10}$/.test(room)){note.textContent='Enter the 10-character code from your friend.';input.focus();return}close();connectOpenWorld(h,{action:'join',room})};
   input.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')join()});option('JOIN ROOM','Join your friend in the same city',join);
  }
 });
};
connectOpenWorld=function(h,options={action:'join',room:inviteRoom}){
 if(NET.playing||!h||h.inside||h.jail||h.cuff){toast('Step outside safely before joining a room.');return}
 if(OPEN_WORLD.socket)return;
 if(CONTRACT){toast('Finish or leave your current dispatch job before joining multiplayer.');return}
 OPEN_WORLD.city=CITY;OPEN_WORLD.retry=0;OPEN_WORLD.room=options.room||null;const generation=++OPEN_WORLD.generation;
 function connect(){
  if(generation!==OPEN_WORLD.generation)return;
  OPEN_WORLD.retryTimer=null;
  const endpoint=window.JACK_ONLINE_URL||(location.protocol==='file:'?'wss://pile-up-gp.vercel.app/api/multiplayer':(location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/api/multiplayer');
  let ws;try{ws=new WebSocket(endpoint)}catch{multiplayerStatus('Could not connect.');toast('Multiplayer is unavailable.');return}
  OPEN_WORLD.socket=ws;multiplayerStatus(OPEN_WORLD.retry?'Reconnecting…':'Connecting…');
  let welcomed=false,rejected=false,lastError='';const timeout=setTimeout(()=>{if(!welcomed)ws.close()},12000);
  ws.onopen=()=>sendOpenWorld({type:'join',action:OPEN_WORLD.room?'join':options.action,room:OPEN_WORLD.room,city:OPEN_WORLD.city,name:save[h.player]?.displayName||'Driver',state:multiplayerState(h),resume:OPEN_WORLD.resume});
  ws.onmessage=e=>{
   if(generation!==OPEN_WORLD.generation||OPEN_WORLD.socket!==ws)return;
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.type==='welcome'){
    clearTimeout(timeout);welcomed=true;OPEN_WORLD.joined=true;OPEN_WORLD.id=m.id;OPEN_WORLD.room=m.room;OPEN_WORLD.resume=m.resume;OPEN_WORLD.retry=0;
    multiplayerStatus('Connected · '+m.room);toast('ROOM '+m.room+' · CONNECTED');
    clearInterval(OPEN_WORLD.heartbeat);OPEN_WORLD.heartbeat=setInterval(()=>{
     if(CITY!==OPEN_WORLD.city||curMap!=='big'||!cars.includes(h)||!CAMP()){disconnectOpenWorld();toast('Left room because you changed maps.');return}
     sendOpenWorld({type:'position',...multiplayerState(h)});
    },100);
   }
   if((m.type==='snapshot'||m.type==='welcome')&&Array.isArray(m.players)){
    OPEN_WORLD.claims=m.claims||{};OPEN_WORLD.completed=Array.isArray(m.completed)?m.completed:[];const present=new Set();
    for(const p of m.players){if(p.id===OPEN_WORLD.id||![p.x,p.y,p.a].every(Number.isFinite))continue;present.add(p.id);const old=OPEN_WORLD.peers.get(p.id),snap=!old||Math.hypot(p.x-old.dx,p.y-old.dy)>500;OPEN_WORLD.peers.set(p.id,{...p,dx:snap?p.x:old.dx,dy:snap?p.y:old.dy,da:snap?p.a:old.da})}
    for(const id of OPEN_WORLD.peers.keys())if(!present.has(id))OPEN_WORLD.peers.delete(id);
    if(CONTRACT&&OPEN_WORLD.claims[CONTRACT.job.id]!==OPEN_WORLD.id)endContract(h,false,'Shared job expired during reconnection');
   }
   if(m.type==='claim'){
    const pending=OPEN_WORLD.pending;if(!pending||pending.job.id!==m.job)return;
    clearTimeout(OPEN_WORLD.claimTimer);OPEN_WORLD.pending=null;if(m.ok)pending.start();else toast(m.reason||'Job unavailable.');
   }
   if(m.type==='error'){
    rejected=!['UNAVAILABLE'].includes(m.code);
    lastError=m.code==='CITY'?'Your friend is in '+(m.city==='nb'?'Northern Beaches':'Sydney')+'. Switch cities before joining.':m.message;toast(lastError);
   }
  };
  ws.onerror=()=>{};
  ws.onclose=()=>{
   clearTimeout(timeout);if(generation!==OPEN_WORLD.generation||OPEN_WORLD.socket!==ws)return;
   clearInterval(OPEN_WORLD.heartbeat);OPEN_WORLD.socket=null;OPEN_WORLD.peers.clear();
   if(rejected||++OPEN_WORLD.retry>6){disconnectOpenWorld();toast(lastError||'Connection ended. You can continue solo or join again.');return}
   multiplayerStatus('Reconnecting…');OPEN_WORLD.retryTimer=setTimeout(connect,Math.min(1000*2**(OPEN_WORLD.retry-1),8000));
  };
 }
 connect();
};
const claimBeforeRooms=acceptContract;
acceptContract=function(h,job){
 if(OPEN_WORLD.joined&&OPEN_WORLD.socket?.readyState!==WebSocket.OPEN){toast('Wait for the room to reconnect.');return false}
 const result=claimBeforeRooms(h,job);
 if(OPEN_WORLD.pending){clearTimeout(OPEN_WORLD.claimTimer);OPEN_WORLD.claimTimer=setTimeout(()=>{if(OPEN_WORLD.pending?.job.id===job.id){OPEN_WORLD.pending=null;sendOpenWorld({type:'release',job:job.id});toast('Job claim timed out. Please try again.')}},7000)}
 return result;
};
tickOpenWorld=function(dt){if(!OPEN_WORLD.joined)return;const k=1-Math.exp(-dt*12);for(const p of OPEN_WORLD.peers.values()){p.dx+=(p.x-p.dx)*k;p.dy+=(p.y-p.dy)*k;p.da+=wrapA(p.a-p.da)*k;}};
drawOpenWorldPeers=function(time){
 if(!OPEN_WORLD.joined)return;const h=cars.find(c=>c.human);if(!h||h.inside)return;
 for(const p of OPEN_WORLD.peers.values()){
  if(p.inside)continue;
  if(p.foot){ctx.save();ctx.translate(p.dx,p.dy);ctx.scale(.65,.65);drawPed({x:0,y:0,a:p.da,isJack:true,appearance:p.appearance,moving:Math.hypot(p.x-p.dx,p.y-p.dy)>1,walkFrame:1+Math.floor(time/130)%3,skin:SKIN[0],hair:HAIR[0],shirt:'#38cdb1',ph:time*.006,down:0},time);ctx.restore()}
  else{const def=CAT[p.car]||CAT.pocket,im=carSprite(def,'#fff',{}, {paint:p.colour,wheel:'std'});ctx.save();ctx.translate(p.dx,p.dy);ctx.rotate(p.da);ctx.drawImage(im,-im.bw/2,-im.bh/2,im.bw,im.bh);ctx.restore()}
  ctx.save();const z=h.cam?.z||1;ctx.translate(p.dx,p.dy-38);ctx.scale(1/z,1/z);ctx.font='700 12px sans-serif';ctx.textAlign='center';ctx.fillStyle='#d4ffed';ctx.strokeStyle='#152e39';ctx.lineWidth=4;const label=p.name+(p.paused?' · PAUSED':'');ctx.strokeText(label,0,0);ctx.fillText(label,0,0);ctx.restore();
 }
};
const expansionBeforeRooms=syncExpansionUI;
syncExpansionUI=function(){
 expansionBeforeRooms();const h=cars.find(c=>c.human),button=document.getElementById('cityOnline');if(!button)return;
 button.hidden=!(h&&CAMP()&&curMap==='big'&&state==='race'&&!paused&&!COMIC&&!rotationRequired()&&!h.inside&&!h.jail&&!h.cuff);
 button.textContent=OPEN_WORLD.joined?(OPEN_WORLD.socket?.readyState===WebSocket.OPEN?'FRIENDS · '+(OPEN_WORLD.peers.size+1)+'/8':'RECONNECTING…'):'PLAY WITH FRIENDS';button.onclick=()=>openWorldMenu(h);
};
const multiplayerCSS=document.createElement('style');multiplayerCSS.textContent=`
.multiplayer-menu{width:min(520px,94vw)}.multiplayer-menu input{box-sizing:border-box;width:100%;min-height:48px;padding:12px;font:800 18px monospace;letter-spacing:.12em;text-transform:uppercase;border:3px solid #182e35;background:#fffaf0;color:#182e35}.multiplayer-menu label{display:block;font-weight:800;margin:18px 0 6px}.multiplayer-code{font:900 clamp(20px,5vw,32px) monospace;letter-spacing:.14em;text-align:center;background:#f6d552;color:#182e35;padding:14px;border:3px solid #182e35}
@media(max-height:500px){#cityOnline{top:118px;right:8px;min-height:38px;padding:6px 9px;font-size:10px}.multiplayer-menu{max-height:92dvh}}
`;document.head.append(multiplayerCSS);
