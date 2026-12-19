/* Keep arrest actors clear of street furniture and one another. */
function arrestStandOff(actor,target,distance=26){
 const dx=actor.x-target.x,dy=actor.y-target.y,d=Math.hypot(dx,dy);
 const a=d>.001?Math.atan2(dy,dx):(actor.a||0)+Math.PI;
 return {x:target.x+Math.cos(a)*distance,y:target.y+Math.sin(a)*distance};
}
const officerStepBeforeStreetClearance=officerStep;
officerStep=function(o,goal,dt,allowedBuilding){
 const target=cars.find(h=>h.human&&h.foot&&!h.inside&&Math.hypot(goal.x-h.x,goal.y-h.y)<1);
 officerStepBeforeStreetClearance(o,target?arrestStandOff(o,target):goal,dt,allowedBuilding);
 resolveStreetFurniture(o,true);
};
const officersBeforePersonalSpace=updateFootOfficers;
updateFootOfficers=function(dt){
 officersBeforePersonalSpace(dt);
 const officers=cops.flatMap(c=>(c.offs||[]).filter(o=>o.room==null&&!(o.down>0)));
 if(ARREST&&ARREST.phase!=='ride')officers.push(ARREST.o);
 for(let pass=0;pass<2;pass++)for(let i=0;i<officers.length;i++){
  const o=officers[i];
  for(const h of cars)if(h.human&&h.foot&&!h.inside&&Math.hypot(o.x-h.x,o.y-h.y)<24)Object.assign(o,arrestStandOff(o,h,24));
  for(let j=0;j<i;j++)if(Math.hypot(o.x-officers[j].x,o.y-officers[j].y)<22)Object.assign(o,arrestStandOff(o,officers[j],22));
  resolveStreetFurniture(o,true);
 }
};
const cityUIBeforeCustody=syncCityUI;
syncCityUI=function(){
 cityUIBeforeCustody();
 const h=cars.find(c=>c.human);
 if(h&&(h.cuff||h.jail||h.surrender)){
  h.entryPrompt=null;
  const service=document.getElementById('cityService');if(service)service.hidden=true;
 }
};
