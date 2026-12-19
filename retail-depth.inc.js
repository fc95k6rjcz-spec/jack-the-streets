/* A consistent cutaway projection: upright actors with feet on the floor. */
function retailRoomFixtures(store){
 if(store.id!=='pizza')return retailFixtures(store.theme);
 return [{x:.11,y:.35,w:.265,h:.235},{x:.63,y:.35,w:.265,h:.235},{x:.11,y:.61,w:.265,h:.25},{x:.63,y:.61,w:.265,h:.25},{x:.30,y:.20,w:.425,h:.16}];
}
function moveRetailActor(I,dx,dy){
 const store=retailDefinition(I.sh.type),fixtures=retailRoomFixtures(store);
 const blocked=(x,y)=>fixtures.some(f=>x>f.x-.018&&x<f.x+f.w+.018&&y>f.y-.018&&y<f.y+f.h+.018);
 const nx=clamp((I.px??.5)+dx,.07,.93),ny=clamp((I.py??.78)+dy,.23,.99);
 if(!blocked(nx,I.py))I.px=nx;if(!blocked(I.px,ny))I.py=ny;
}
function drawRetailPerson(g,x,y,h,actor,time){
 const look=CHARACTER_LOOKS.find(l=>l.id===actor.look)||CHARACTER_LOOKS[0];
 const size=h*(.145+.035*actor.py),step=actor.moving?Math.floor(time/145)%4:0;
 g.save();g.translate(x,y);
 const shadow=g.createRadialGradient(0,0,0,0,0,size*.29);shadow.addColorStop(0,'rgba(12,16,18,.6)');shadow.addColorStop(1,'rgba(12,16,18,0)');
 g.save();g.scale(1,.36);g.fillStyle=shadow;g.beginPath();g.arc(0,0,size*.29,0,Math.PI*2);g.fill();g.restore();
 if(CHARACTER_SPRITES.complete&&CHARACTER_SPRITES.naturalWidth){const cw=CHARACTER_SPRITES.naturalWidth/4,ch=CHARACTER_SPRITES.naturalHeight/6;g.save();if(Math.cos(actor.facing??Math.PI/2)<-.2)g.scale(-1,1);g.drawImage(CHARACTER_SPRITES,step*cw,look.row*ch,cw,ch,-size*.5,-size*.97,size,size);g.restore();}
 else{g.scale(size/48,size/48);drawPlayerLook({x:0,y:-22,a:-Math.PI/2,appearance:actor.look},time);}
 if(actor.officer){g.fillStyle='#74b7f2';g.font='bold '+Math.max(8,size*.075)+'px sans-serif';g.textAlign='center';g.fillText('POLICE',0,-size*.52);}
 g.restore();
}
function retailOcclude(g,x,w,h,store,time,alarm,actor){
 if(!COASTAL_RETAIL_ART.complete||!COASTAL_RETAIL_ART.naturalWidth)return;
 const fixtures=retailRoomFixtures(store).concat((store.id==='pizza'||typeof RETAIL_HD_LAYOUTS!=='undefined'&&RETAIL_HD_LAYOUTS[store.theme])?[]:[{x:.40,y:.205,w:.30,h:.105}]);
 for(const f of fixtures){if(actor.py>f.y+f.h||actor.py<f.y-.14||actor.px<f.x-.045||actor.px>f.x+f.w+.045)continue;
  g.save();g.beginPath();g.rect(x+f.x*w,f.y*h,f.w*w,f.h*h);g.clip();paintRetailRoom(g,x,w,h,store,time,alarm);g.restore();
 }
}
const retailBeforeDepth=drawRetailInterior;
drawRetailInterior=function(vp,c,time,u){
 // Match the original illustrated room's proportions instead of stretching it.
 const roomArt=typeof retailHDImage==='function'?retailHDImage(retailDefinition(c.inside.sh.type)):c.inside?.sh.type==='pizza'?PIZZA_INTERIOR_ART:null;
 const aspect=roomArt?.naturalWidth?roomArt.naturalWidth/roomArt.naturalHeight:COASTAL_RETAIL_ART.naturalWidth?COASTAL_RETAIL_ART.naturalWidth/4/(COASTAL_RETAIL_ART.naturalHeight/2):1.5;
 const roomAspect=aspect;const height=Math.min(vp.h,vp.w/roomAspect),width=height*roomAspect,left=vp.x+(vp.w-width)/2,top=(vp.h-height)/2;
 ctx.save();ctx.fillStyle='#101b22';ctx.fillRect(vp.x,0,vp.w,vp.h);ctx.translate(0,top);
 retailBeforeDepth({ ...vp,x:left,w:width,h:height },c,time,u);
 // Recessed wall edges and a soft foreground falloff give the room volume.
 const shade=ctx.createLinearGradient(0,0,0,height);shade.addColorStop(0,'#08101830');shade.addColorStop(.3,'#08101800');shade.addColorStop(.75,'#08101800');shade.addColorStop(1,'#08101838');ctx.fillStyle=shade;ctx.fillRect(left,0,width,height);
 ctx.restore();
};

const insideBeforeRetailFacing=updateInside;
updateInside=function(h,dt){const room=h.inside,px=room?.px,py=room?.py;insideBeforeRetailFacing(h,dt);if(!room||h.inside!==room||!RETAIL_STOCK[room.sh.type])return;const dx=room.px-px,dy=room.py-py;room.retailMoving=Math.hypot(dx,dy)>.00001;if(room.retailMoving)room.retailFacing=Math.atan2(dy,dx);};
