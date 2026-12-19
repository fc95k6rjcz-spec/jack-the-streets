/* Shared material and lighting direction for the rendered city and its shops. */
const COASTAL_RETAIL_ART=new Image();COASTAL_RETAIL_ART.src='assets/coastal-retail-interiors-v1.webp';
const PIZZA_INTERIOR_ART=new Image();PIZZA_INTERIOR_ART.src='assets/pizza-interior-v2.png';
const COASTAL_RETAIL_FRAMES={food:0,tech:1,grocery:2,fashion:3,sport:4,books:5,home:6};
const roomBeforeCoastal=paintRetailRoom;
paintRetailRoom=function(g,x,w,h,shop,time,alarm){
 if(shop.id==='pizza'&&PIZZA_INTERIOR_ART.complete&&PIZZA_INTERIOR_ART.naturalWidth){
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(PIZZA_INTERIOR_ART,x,0,w,h);
  if(alarm){g.fillStyle='rgba(179,42,31,.05)';g.fillRect(x,0,w,h);}g.restore();return;
 }
 const index=COASTAL_RETAIL_FRAMES[shop.theme],im=COASTAL_RETAIL_ART;
 if(index==null||!im.complete||!im.naturalWidth)return roomBeforeCoastal(g,x,w,h,shop,time,alarm);
 const sw=im.naturalWidth/4,sh=im.naturalHeight/2;
 g.drawImage(im,index%4*sw,Math.floor(index/4)*sh,sw,sh,x,0,w,h);
 if(alarm){g.fillStyle='rgba(179,42,31,.05)';g.fillRect(x,0,w,h);}
};
const roadBeforeCoastal=roadMaterial;
roadMaterial=function(kind,seed=0){
 if(TH.snow||!GROUNDIMG.complete||!GROUNDIMG.naturalWidth)return roadBeforeCoastal(kind,seed);
 const key='rendered-asphalt-'+(TH.night?'wet':'day');if(ROAD_VARIANTS[key])return ROAD_VARIANTS[key];
 const c=document.createElement('canvas');c.width=c.height=384;const g=c.getContext('2d'),sw=GROUNDIMG.naturalWidth/2,sh=GROUNDIMG.naturalHeight/2;
 g.drawImage(GROUNDIMG,TH.night?sw:0,0,sw,sh,0,0,384,384);
 return ROAD_VARIANTS[key]=ctx.createPattern(c,'repeat');
};
const grassBeforeCoastal=suburbanGrass;
suburbanGrass=function(seed){
 if(!GROUNDIMG.complete||!GROUNDIMG.naturalWidth)return grassBeforeCoastal(seed);
 const key='rendered-grass-'+seed%5;if(SUBURB_GRASS.has(key))return SUBURB_GRASS.get(key);
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),sw=GROUNDIMG.naturalWidth/2,sh=GROUNDIMG.naturalHeight/2;
 g.drawImage(GROUNDIMG,sw,sh,sw,sh,0,0,256,256);g.fillStyle=['#846d2920','#254c3020','#7f8a3020','#345a4420','#8d7e3220'][Math.abs(seed)%5];g.fillRect(0,0,256,256);
 const p=ctx.createPattern(c,'repeat');SUBURB_GRASS.set(key,p);return p;
};
// Replace the remaining circle-only street trees with the existing rendered canopy art.
function drawCoastalStreetTree(x,y,r,seed){const t={x:seed,y:seed*7,r};return drawComicTree(t,x,y);}

// Detailed pump islands occupy the back of the drivable refuelling forecourt.
function drawPetrolForecourt(sh){
 const x=sh.x-sh.w/2,y=sh.y-sh.h/2,w=sh.w,h=sh.h,im=WORLD_ART.shops;
 ctx.save();ctx.fillStyle=PAT.pave||'#9b978c';ctx.fillRect(x,y,w,h);
 ctx.fillStyle='rgba(44,44,37,.15)';ctx.fillRect(x,y,w,h);
 ctx.strokeStyle='rgba(68,66,58,.25)';ctx.lineWidth=.6;
 for(let i=1;i<8;i++){ctx.beginPath();ctx.moveTo(x+w*i/8,y);ctx.lineTo(x+w*i/8,y+h);ctx.stroke();}
 for(const offset of [-.28,.28]){
   const px=sh.x+w*offset,py=y+h*.78;
   ctx.strokeStyle='#e6d8a5';ctx.lineWidth=1.5;ctx.strokeRect(px-w*.14,y+7,w*.28,h*.48);
   ctx.fillStyle='rgba(28,26,22,.18)';ctx.beginPath();ctx.ellipse(px+4,py+5,21,8,0,0,7);ctx.fill();
   if(im.complete&&im.naturalWidth){const cw=im.naturalWidth/3,ch=im.naturalHeight/3;ctx.drawImage(im,cw*.248,ch*.665,cw*.169,ch*.175,px-18,py-17,36,36);}
   else{ctx.fillStyle='#d5cbb4';ctx.fillRect(px-19,py-8,38,18);ctx.fillStyle='#af4032';ctx.fillRect(px-8,py-15,16,24);ctx.fillStyle='#253e40';ctx.fillRect(px-5,py-12,10,7);}
 }
 ctx.fillStyle='#f0e5c8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 8px sans-serif';ctx.fillText('DRIVE IN',sh.x,y+h*.34);
 ctx.strokeStyle='#e7ddbd';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(sh.x,y+9);ctx.lineTo(sh.x,y+18);ctx.moveTo(sh.x-3,y+15);ctx.lineTo(sh.x,y+18);ctx.lineTo(sh.x+3,y+15);ctx.stroke();
 ctx.restore();
}

function drawPetrolCanopy(sh){
 const im=WORLD_ART.shops;if(!im.complete||!im.naturalWidth)return;
 const x=sh.x-sh.w*.42,y=sh.y+sh.h*.02,w=sh.w*.84,h=sh.h*.32;
 ctx.save();
 if(cars.some(c=>c.human&&!c.inside&&Math.abs(c.x-sh.x)<w*.5+30&&Math.abs(c.y-(y+h/2))<h/2+40))ctx.globalAlpha=.35;
 ctx.drawImage(im,im.naturalWidth/3*.09,im.naturalHeight/3*.425,im.naturalWidth/3*.78,im.naturalHeight/3*.20,x,y,w,h);
 ctx.restore();
}
