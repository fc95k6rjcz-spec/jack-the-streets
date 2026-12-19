/* Harbour bridge: continuous pedestrian decks, with steelwork outside the roadway. */
function harbourWalkwayAt(x,y){
 return MARKS.find(m=>m.k==='bridge'&&y>=m.y0-36&&y<=m.y1+36&&Math.abs(x-m.x)>=T+3&&Math.abs(x-m.x)<=T+43);
}
const surfaceBeforeBridgeWalkways=surface;
surface=function(x,y){return harbourWalkwayAt(x,y)?PAVE:surfaceBeforeBridgeWalkways(x,y);};
function drawHarbourBridge(m,v){
 if(m.x<v.x0-400||m.x>v.x0+v.w+400||m.y1<v.y0||m.y0>v.y0+v.h)return;
 ctx.save();
 for(const side of [-1,1]){
  const inner=m.x+side*(T+3),outer=m.x+side*(T+43),left=Math.min(inner,outer),y0=m.y0-36,y1=m.y1+36;
  ctx.fillStyle='rgba(12,23,27,.28)';ctx.fillRect(left+7,y0+7,43,y1-y0);
  const concrete=ctx.createLinearGradient(left,0,left+40,0);concrete.addColorStop(0,'#a9aaa0');concrete.addColorStop(.5,'#c3c1b4');concrete.addColorStop(1,'#aaa99e');ctx.fillStyle=concrete;ctx.fillRect(left,y0,40,y1-y0);
  ctx.strokeStyle='rgba(83,86,82,.45)';ctx.lineWidth=.65;
  for(let y=Math.ceil(y0/24)*24;y<y1;y+=24){ctx.beginPath();ctx.moveTo(left+2,y);ctx.lineTo(left+38,y);ctx.stroke();}
  // Raised kerb separates pavement and asphalt without giant cross-braces overhead.
  ctx.fillStyle='#777e7a';ctx.fillRect(inner-2,y0,4,y1-y0);ctx.fillStyle='#e1dfd0';ctx.fillRect(inner-side,y0,1.5,y1-y0);
  ctx.strokeStyle='#35444a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(outer,m.y0);ctx.lineTo(outer,m.y1);ctx.stroke();
  ctx.strokeStyle='#a7b7b7';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(outer-1,m.y0);ctx.lineTo(outer-1,m.y1);ctx.stroke();
  for(let y=m.y0;y<m.y1;y+=28){ctx.fillStyle='#32434a';ctx.fillRect(outer-3,y-2,6,4);ctx.fillStyle='#b0b8b2';ctx.fillRect(outer-2,y-2,2,2);}
  for(const y of [m.y0,m.y1]){
   const x=outer+side*17;ctx.fillStyle='rgba(15,23,26,.3)';ctx.fillRect(x-10+4,y-20+6,20,40);
   const stone=ctx.createLinearGradient(x-10,0,x+10,0);stone.addColorStop(0,'#c3b698');stone.addColorStop(1,'#8d826d');ctx.fillStyle=stone;ctx.fillRect(x-10,y-20,20,40);
   ctx.strokeStyle='#726d60';ctx.lineWidth=.7;ctx.strokeRect(x-10,y-20,20,40);for(let yy=y-12;yy<y+20;yy+=8){ctx.beginPath();ctx.moveTo(x-10,yy);ctx.lineTo(x+10,yy);ctx.stroke();}
  }
 }
 ctx.restore();
}
function resolveHarbourRail(body,radius){
 for(const m of MARKS){if(m.k!=='bridge'||body.y<m.y0||body.y>m.y1)continue;
  const offset=body.x-m.x,rail=T+43;
  if(Math.abs(Math.abs(offset)-rail)<radius+2){const side=offset<0?-1:1;body.x=m.x+side*(rail-radius-2);if((body.vx||0)*side>0)body.vx=0;}
 }
}
// Water and district ground layers render after the legacy landmark pass.
const groundBeforeBridgeWalkways=drawCityExpansionGround;
drawCityExpansionGround=function(v,time){groundBeforeBridgeWalkways(v,time);for(const m of MARKS){if(m.k==='bridge')drawHarbourBridge(m,v);else if(m.k==='opera')drawOperaLandmark(m,v);}};

const OPERA_LANDMARK_ART=new Image();OPERA_LANDMARK_ART.src='assets/opera-house-v2.png';
const worksBeforeLandmarkClearance=prepareCityWorks;
let landmarkWorksTile=null;
prepareCityWorks=function(){
 worksBeforeLandmarkClearance();if(landmarkWorksTile===tile)return;landmarkWorksTile=tile;
 const clear=p=>!MARKS.some(m=>m.k==='opera'&&Math.abs(p.x-m.x)<280+(p.w||120)/2+20&&Math.abs(p.y-m.y)<165+(p.h||120)/2+20);
 CITY_WORKS.parks=CITY_WORKS.parks.filter(clear);CITY_WORKS.pads=CITY_WORKS.pads.filter(clear);
};
function drawOperaLandmark(m,v){
 if(m.x<v.x0-400||m.x>v.x0+v.w+400||m.y<v.y0-240||m.y>v.y0+v.h+240)return;
 const im=OPERA_LANDMARK_ART;if(!im.complete||!im.naturalWidth)return;
 const w=560,h=w*im.naturalHeight/im.naturalWidth;
 ctx.drawImage(im,m.x-w/2,m.y-h/2,w,h);
}
function separateLandmarkRect(body,radius,x0,y0,x1,y1){
 let x=Math.max(x0,Math.min(x1,body.x)),y=Math.max(y0,Math.min(y1,body.y)),dx=body.x-x,dy=body.y-y,d=Math.hypot(dx,dy);
 if(d>=radius)return;
 if(d<.001){const q=[{d:body.x-x0,x:x0-radius,y:body.y,nx:-1,ny:0},{d:x1-body.x,x:x1+radius,y:body.y,nx:1,ny:0},{d:body.y-y0,x:body.x,y:y0-radius,nx:0,ny:-1},{d:y1-body.y,x:body.x,y:y1+radius,nx:0,ny:1}].sort((a,b)=>a.d-b.d)[0];body.x=q.x;body.y=q.y;dx=q.nx;dy=q.ny;}
 else{dx/=d;dy/=d;body.x+=dx*(radius-d);body.y+=dy*(radius-d);}
 const into=(body.vx||0)*dx+(body.vy||0)*dy;if(into<0){body.vx-=into*dx;body.vy-=into*dy;}
}
function resolveOperaWalls(body,radius){
 for(const m of MARKS){if(m.k!=='opera'||Math.abs(body.x-m.x)>310||Math.abs(body.y-m.y)>190)continue;
  for(const [x0,y0,x1,y1]of [[-225,-25,-115,80],[-110,-115,55,95],[55,-65,220,100]])separateLandmarkRect(body,radius,m.x+x0,m.y+y0,m.x+x1,m.y+y1);
 }
}
