/* Street furniture has a footprint at walking speed as well as during impacts. */
let propGridSource=null,propGridSize=-1,propGrid=new Map();
function nearbyStreetProps(x,y){
 if(propGridSource!==smash||propGridSize!==smash.length){
  propGridSource=smash;propGridSize=smash.length;propGrid=new Map();
  for(const o of smash){const key=Math.floor(o.x/192)+','+Math.floor(o.y/192);if(!propGrid.has(key))propGrid.set(key,[]);propGrid.get(key).push(o);}
 }
 const found=[],gx=Math.floor(x/192),gy=Math.floor(y/192);
 for(let a=gx-1;a<=gx+1;a++)for(let b=gy-1;b<=gy+1;b++)for(const o of propGrid.get(a+','+b)||[])if(o.alive)found.push(o);
 return found;
}
function separateStreetBody(body,obstacle,radius){
 const dx=body.x-obstacle.x,dy=body.y-obstacle.y,d=Math.hypot(dx,dy),limit=radius+(obstacle.r||10);
 if(d>=limit)return false;
 const nx=d>.001?dx/d:Math.cos(body.a||0),ny=d>.001?dy/d:Math.sin(body.a||0);
 body.x=obstacle.x+nx*(limit+.1);body.y=obstacle.y+ny*(limit+.1);
 const approach=(body.vx||0)*nx+(body.vy||0)*ny;
 if(approach<0){body.vx-=approach*nx;body.vy-=approach*ny;}
 return true;
}
function resolveStreetFurniture(body,walker=false){
 if(body.inside||body.jail||body.flying||body.boat||body.airT>0||body.down>0)return;
 const stage=typeof workshopWorldStage==='function'?workshopWorldStage():null;
 if(stage&&withinWorkshopStage(stage,body.x,body.y)&&workshopLocal(stage,body.x,body.y).y>=.17)return;
 const radius=walker||body.foot?8:Math.max(12,(body.r||24)*.82),fast=!walker&&!body.foot&&Math.hypot(body.vx||0,body.vy||0)>70;
 if(typeof resolveHarbourRail==='function')resolveHarbourRail(body,radius);
 if(typeof resolveOperaWalls==='function')resolveOperaWalls(body,radius);
 // Fast vehicles still knock over destructible objects through the existing smash system.
 if(!fast)for(const o of nearbyStreetProps(body.x,body.y))separateStreetBody(body,{x:o.x,y:o.y,r:o.type==='bench'?20:o.type==='cone'?7:11},radius);
 const ci=nearLine(body.x,IX).i,ri=nearLine(body.y,IY).i;
 for(let i=Math.max(0,ci-1);i<=Math.min(RC.length-1,ci+1);i++)for(let j=Math.max(0,ri-1);j<=Math.min(RR_.length-1,ri+1);j++){
  const x=RC[i]*T,y=RR_[j]*T,S=2*T;
  if(IX[i]===CITY_WORKS.freewayX||(curMap==='big'&&!paintedRoad(x+T,y+T)))continue;
  for(const [px,py]of [[x-30,y-30],[x+S+30,y+S+30],[x+S+30,y-30],[x-30,y+S+30]])separateStreetBody(body,{x:px,y:py,r:8},radius);
 }
 for(const sh of SHOPS)if(sh.type==='fuel'&&Math.abs(body.x-sh.x)<sh.w&&Math.abs(body.y-sh.y)<sh.h+50)for(const side of [-.28,.28])separateStreetBody(body,{x:sh.x+sh.w*side,y:sh.y+sh.h*.28,r:12},radius);
 const bc=Math.floor(body.x/T),br=Math.floor(body.y/T);
 for(let r=br-1;r<=br+1;r++)for(let c=bc-1;c<=bc+1;c++){
  if(at(c,r)!==PAVE||(c*5+r*3)%4!==0)continue;
  const up=at(c,r+1)===ROAD,dn=at(c,r-1)===ROAD,lf=at(c+1,r)===ROAD,rt=at(c-1,r)===ROAD;
  if(up||dn||lf||rt)separateStreetBody(body,{x:c*T+T/2+(lf?T*.38:rt?-T*.38:0),y:r*T+T/2+(up?T*.38:dn?-T*.38:0),r:5},radius);
 }
}
const worldBeforeFurniture=collideWorld;
collideWorld=function(c){worldBeforeFurniture(c);resolveStreetFurniture(c,!!c.foot);};
const walkersBeforeFurniture=updatePeds;
updatePeds=function(dt){walkersBeforeFurniture(dt);for(const p of peds){resolveStreetFurniture(p,true);if(p.down>0)continue;for(const c of [...cars,...traffic,...cops])if(!c.foot&&!c.inside&&!c.flying&&!c.boat&&!(c.airT>0)&&Math.hypot(c.vx||0,c.vy||0)<50)separateStreetBody(p,{x:c.x,y:c.y,r:(c.r||24)*.8},8);}};
const trafficBeforeFurniture=updateTraffic;
updateTraffic=function(dt){trafficBeforeFurniture(dt);for(const c of traffic)resolveStreetFurniture(c);};

const STREET_FURNITURE_ART=new Image();STREET_FURNITURE_ART.src='assets/street-furniture-v2.png';
const propBeforeFurniture=drawStreetProp;
drawStreetProp=function(type){
 const index=type==='bin'?0:type==='hydrant'?1:-1;
 const im=index<0?null:atlasSprite(STREET_FURNITURE_ART,3,1,index);
 if(!im)return propBeforeFurniture(type);
 const w=type==='bin'?21:25,h=w*im.naturalHeight/im.naturalWidth;
 ctx.drawImage(im,-w/2,-h/2,w,h);
};
const signalBeforeFurniture=drawSignalUnit;
drawSignalUnit=function(x,y,angle,state,major,arrow){
 const im=atlasSprite(STREET_FURNITURE_ART,3,1,2);if(!im)return signalBeforeFurniture(x,y,angle,state,major,arrow);
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 const w=major?16:14,h=w*im.naturalHeight/im.naturalWidth;
 ctx.fillStyle='rgba(10,18,24,.2)';ctx.beginPath();ctx.ellipse(5,7,w*.6,h*.48,0,0,7);ctx.fill();
 ctx.drawImage(im,-w/2,-h/2,w,h);
 const k=['r','a','g'].indexOf(state),yy=-h/2+h*([.195,.45,.70][k]||.195),r=w*.27;
 if(k>=0){const glow=ctx.createRadialGradient(0,yy,0,0,yy,r*1.8);glow.addColorStop(0,LCOL[state]+'bb');glow.addColorStop(1,LCOL[state]+'00');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,yy,r*1.8,0,7);ctx.fill();ctx.fillStyle=LCOL[state];ctx.beginPath();ctx.arc(0,yy,r*.82,0,7);ctx.fill();if(arrow&&state==='g'){ctx.strokeStyle='#fff6d9';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(2,yy);ctx.lineTo(-2,yy);ctx.lineTo(0,yy-2);ctx.moveTo(-2,yy);ctx.lineTo(0,yy+2);ctx.stroke();}}
 ctx.restore();
};
