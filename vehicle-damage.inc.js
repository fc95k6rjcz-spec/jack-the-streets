/* Directional, persistent mechanical damage; cosmetic scrapes do not puncture tyres. */
// A puncture is collapsed rubber at the wheel arch, not a bright ring on the roof.
drawDamagedTyres=function(c,time){
 if(!c.tyres||c.foot||c.tank||c.boat)return;
 const art=topOf(c.def,c.look),length=c.def.L*K*1.12;
 const width=art?.naturalWidth?length*art.naturalHeight/art.naturalWidth:c.def.W*K;
 for(let i=0;i<4;i++)if(c.tyres&(1<<i)){
  const x=(i<2?1:-1)*length*.29,y=(i%2?-1:1)*width*.43;
  ctx.save();ctx.translate(x,y);ctx.fillStyle='#191b1b';ctx.beginPath();
  ctx.roundRect(-length*.052,-width*.026,length*.104,width*.052,1.5);ctx.fill();
  ctx.strokeStyle='#464744';ctx.lineWidth=.55;ctx.beginPath();ctx.moveTo(-length*.032,0);ctx.lineTo(length*.028,.5);ctx.stroke();ctx.restore();
 }
};
function newVehicleDamage(){return{front:0,rear:0,left:0,right:0,engine:0,alignment:0};}
function impactDamageParts(parts,amount,side='front',armour=0){const p={...newVehicleDamage(),...parts},hit=Math.max(0,Number(amount)||0)*Math.max(.4,1-armour*.2);if(!['front','rear','left','right'].includes(side))side='front';p[side]=Math.min(100,p[side]+hit*1.8);if(hit>=6&&side==='front')p.engine=Math.min(100,p.engine+(hit-4)*1.25);if(hit>=9&&(side==='left'||side==='right'))p.alignment=Math.min(100,p.alignment+(hit-6)*1.6);return p;}
function vehicleDamagePerformance(p){return{power:Math.max(.4,1-(p?.engine||0)*.0055),grip:Math.max(.55,1-(p?.alignment||0)*.004),pull:Math.max(-.25,Math.min(.25,((p?.left||0)-(p?.right||0))*.0015))};}
function saveVehicleDamage(c){if(!c.human||!save[c.player]?.owned.includes(c.def.id))return;const w=save[c.player];w.damageParts=w.damageParts||{};w.damageParts[c.def.id]={...c.damageParts};w.dmg=w.dmg||{};w.dmg[c.def.id]=c.dmg||0;persist();}
const damageBeforeParts=damage;damage=function(c,amt){const before=c.dmg||0;damageBeforeParts(c,amt);if(c.foot||c.boat||c.tank||(c.dmg||0)<=before)return;const heading=Math.atan2(c.vy||0,c.vx||0),relative=wrapA((c.impactAngle??heading)-c.a),side=Math.abs(relative)<Math.PI/4?'front':Math.abs(relative)>Math.PI*.75?'rear':relative>0?'right':'left';const oldEngine=c.damageParts?.engine||0,oldAlignment=c.damageParts?.alignment||0;c.damageParts=impactDamageParts(c.damageParts,amt,side,c.up?.arm||0);if(c.human&&oldEngine<25&&c.damageParts.engine>=25){c.msg='ENGINE DAMAGE · REDUCED POWER · VISIT A GARAGE';c.msgT=5;}else if(c.human&&oldAlignment<20&&c.damageParts.alignment>=20){c.msg='STEERING DAMAGE · WHEEL ALIGNMENT NEEDED';c.msgT=5;}if(amt>=18&&c.damageParts.alignment>35)punctureTyres(c,side==='left'?-1:1);saveVehicleDamage(c);};
const pairBeforeParts=collidePair;collidePair=function(a,b){const angle=Math.atan2(b.y-a.y,b.x-a.x);a.impactAngle=angle;b.impactAngle=angle+Math.PI;try{return pairBeforeParts(a,b);}finally{delete a.impactAngle;delete b.impactAngle;}};
const vehBeforeParts=vehOf;vehOf=function(h){return{...vehBeforeParts(h),...(h.damageBaseStats?{st:[...h.damageBaseStats]}:{}),damageParts:{...h.damageParts}};};
const applyBeforeParts=applyVeh;applyVeh=function(h,v){applyBeforeParts(h,v);h.damageParts=h.dmg>0?{...newVehicleDamage(),...(v.damageParts||save[h.player]?.damageParts?.[h.def.id])}:newVehicleDamage();};
const updateBeforeParts=updateCar;updateCar=function(c,dt){if(!c.damageParts)c.damageParts={...newVehicleDamage(),...(c.human?save[c.player]?.damageParts?.[c.def.id]:null)};if(!(c.dmg>0)){if(Object.values(c.damageParts).some(Boolean)){c.damageParts=newVehicleDamage();saveVehicleDamage(c);}}const original=c.st,originalDef=c.def,p=vehicleDamagePerformance(c.damageParts);let temporary=null;if(original&&!c.foot&&!c.inside&&!c.boat){c.damageBaseStats=original;c.st=temporary=[original[0]*p.power,original[1]*p.power,original[2]*p.grip,original[3],original[4]];if(Math.abs(c.fs||0)>50)c.a+=p.pull*dt*Math.min(1,Math.abs(c.fs)/200);}try{return updateBeforeParts(c,dt);}finally{if(temporary&&c.st===temporary&&c.def===originalDef)c.st=original;delete c.damageBaseStats;}};
// Shallow panel dents and fine paint scuffs, rather than a crack through the metal.
function drawPanelWear(length,width,amount,seed){
  const severity=Math.min(1,Math.max(0,amount)/100);
  const rx=length*(.045+severity*.025),ry=width*(.12+severity*.06);
  ctx.save();
  ctx.translate(-rx*.15,ry*.08);
  ctx.scale(rx,ry);
  const shade=ctx.createRadialGradient(-.18,-.12,.08,0,0,1);
  shade.addColorStop(0,'rgba(29,28,25,'+(.08+severity*.16)+')');
  shade.addColorStop(.55,'rgba(40,36,29,'+(.04+severity*.09)+')');
  shade.addColorStop(1,'rgba(40,36,29,0)');
  ctx.fillStyle=shade;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
  ctx.restore();
  ctx.lineCap='round';
  // Short uneven scuffs stay within the affected panel and stable between frames.
  const count=severity>.65?4:severity>.3?3:2;
  for(let i=0;i<count;i++){
    const n=Math.sin(seed*7.3+i*12.7),x=rx*(n*.65),y=ry*((i+.5)/count*1.3-.65);
    const dx=rx*(.35+(n+1)*.14),dy=ry*(.12+n*.08);
    ctx.strokeStyle='rgba(46,40,33,'+(.12+severity*.2)+')';ctx.lineWidth=.45+severity*.18;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+dx*.4,y+dy*.15,x+dx,y+dy);ctx.stroke();
    ctx.strokeStyle='rgba(214,207,182,'+(.12+severity*.16)+')';ctx.lineWidth=.3;
    ctx.beginPath();ctx.moveTo(x,y+.6);ctx.lineTo(x+dx*.75,y+dy+.6);ctx.stroke();
  }
}
const drawBeforeParts=drawCar0;drawCar0=function(c,time){
  drawBeforeParts(c,time);
  const p=c.damageParts;if(!p||c.inside||c.foot||c.boat||c.tank)return;
  const L=c.def.L*K,Wd=c.def.W*K;
  ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);
  for(const [i,side] of ['front','rear','left','right'].entries()){
    const amount=p[side]||0;if(amount<8)continue;
    const front=side==='front',rear=side==='rear';
    ctx.save();ctx.translate(front?L*.35:rear?-L*.35:0,side==='left'?-Wd*.34:side==='right'?Wd*.34:0);
    if(front||rear)drawPanelWear(L,Wd,amount,i+1);
    else{ctx.rotate(Math.PI/2);drawPanelWear(Wd,L*.5,amount,i+1);}
    ctx.restore();
  }
  ctx.restore();
};
const keepBeforeParts=keepCar;keepCar=function(h){saveVehicleDamage(h);return keepBeforeParts(h);};
