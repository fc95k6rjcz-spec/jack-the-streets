/* Full-size retail rooms and shared, cached street materials. */
const RETAIL_HD_PATHS=Object.fromEntries(['food','tech','grocery','fashion','sport','books','home'].map(k=>[k,'assets/interior-'+k+'-v2.webp']));
const RETAIL_HD_IMAGES=new Map();
function retailHDImage(store){
 if(store.id==='pizza')return PIZZA_INTERIOR_ART;
 const path=RETAIL_HD_PATHS[store.theme];if(!path)return null;
 if(!RETAIL_HD_IMAGES.has(store.theme)){const image=new Image();image.decoding='async';image.src=path;RETAIL_HD_IMAGES.set(store.theme,image);}
 return RETAIL_HD_IMAGES.get(store.theme);
}
const retailBeforeFullSize=paintRetailRoom;
paintRetailRoom=function(g,x,w,h,store,time,alarm){
 const image=retailHDImage(store);
 if(!image?.complete||!image.naturalWidth)return retailBeforeFullSize(g,x,w,h,store,time,alarm);
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(image,x,0,w,h);
 if(alarm){g.fillStyle='rgba(179,42,31,.05)';g.fillRect(x,0,w,h);}g.restore();
};
const enterBeforeFullSize=enterShop;
enterShop=function(h,sh){if(RETAIL_STOCK[sh.type])retailHDImage(retailDefinition(sh.type));return enterBeforeFullSize(h,sh);};

const RETAIL_HD_LAYOUTS={
 food:[.11,.35,.28,.17,.60,.19],tech:[.11,.34,.28,.17,.60,.19],
 grocery:[.11,.34,.28,.18,.60,.21],fashion:[.11,.33,.28,.18,.61,.19],
 sport:[.11,.34,.28,.18,.60,.21],books:[.11,.34,.28,.18,.60,.21],home:[.11,.34,.28,.18,.60,.21]
};
const fixturesBeforeFullSize=retailRoomFixtures;
retailRoomFixtures=function(store){
 if(store.id==='pizza'||!RETAIL_HD_LAYOUTS[store.theme])return fixturesBeforeFullSize(store);
 const [x,y,w,h,y2,h2]=RETAIL_HD_LAYOUTS[store.theme];
 return [{x,y,w,h},{x:1-x-w,y,w,h},{x,y:y2,w,h:h2},{x:1-x-w,y:y2,w,h:h2},{x:.31,y:.19,w:.40,h:.13}];
};

// Each road class has its own finish, anchored to world coordinates without tile-by-tile tint seams.
const FINISH_ROADS=new Map();
const roadBeforeFinish=roadMaterial;
roadMaterial=function(kind,seed=0){
 if(TH.snow)return roadBeforeFinish(kind,seed);
 const profile=['arterial','collector','residential','coastal'].includes(kind)?kind:'residential';
 const key=profile+':'+!!TH.night+':'+!!GROUNDIMG.naturalWidth;if(FINISH_ROADS.has(key))return FINISH_ROADS.get(key);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=384;const g=canvas.getContext('2d');
 g.fillStyle={arterial:'#373d40',collector:'#44494a',residential:'#51524e',coastal:'#58554e'}[profile];g.fillRect(0,0,384,384);
 if(GROUNDIMG.naturalWidth){g.globalAlpha=profile==='arterial'?.28:.40;const sw=GROUNDIMG.naturalWidth/2,sh=GROUNDIMG.naturalHeight/2;g.drawImage(GROUNDIMG,TH.night?sw:0,0,sw,sh,0,0,384,384);g.globalAlpha=1;}
 for(let i=0;i<3600;i++){const x=hashN(i*17+21)*384,y=hashN(i*29+37)*384;g.fillStyle=i%2?'rgba(225,225,214,.07)':'rgba(17,22,23,.09)';g.fillRect(x,y,.7,.7);}
 if(TH.night){g.fillStyle='rgba(15,29,39,.12)';g.fillRect(0,0,384,384);}
 const pattern=ctx.createPattern(canvas,'repeat');FINISH_ROADS.set(key,pattern);return pattern;
};

const FINISH_STREET_ART=new Image();FINISH_STREET_ART.src='assets/street-details-v3.webp';
const propBeforeFinish=drawStreetProp;
drawStreetProp=function(type){
 const index=type==='cone'?0:type==='bench'?3:-1,im=index<0?null:atlasSprite(FINISH_STREET_ART,2,2,index);
 if(!im)return propBeforeFinish(type);
 const w=type==='cone'?17:46,h=w*im.naturalHeight/im.naturalWidth;ctx.drawImage(im,-w/2,-h/2,w,h);
};
function drawDetailedManhole(x,y){
 const im=atlasSprite(FINISH_STREET_ART,2,2,2);ctx.save();
 if(im)ctx.drawImage(im,x-12,y-12,24,24);
 else{ctx.fillStyle='#414744';ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#797970';ctx.lineWidth=.7;ctx.stroke();}
 ctx.restore();
}
function drawDetailedStreetLamp(x,y,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ctx.fillStyle='rgba(16,23,25,.22)';ctx.beginPath();ctx.ellipse(6,6,5,3,.3,0,7);ctx.fill();
 const im=FINISH_STREET_ART;
 if(im.complete&&im.naturalWidth){const sw=im.naturalWidth/2,sh=im.naturalHeight/2;ctx.drawImage(im,sw,0,sw,sh,-48*.44,-48*.67,48,48);}
 else{ctx.strokeStyle='#697274';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-15);ctx.stroke();ctx.fillStyle='#ced1c7';ctx.beginPath();ctx.ellipse(0,-15,3,5,0,0,7);ctx.fill();}
 if(TH.night){const glow=ctx.createRadialGradient(0,-15,1,0,-15,42);glow.addColorStop(0,'rgba(255,230,171,.18)');glow.addColorStop(1,'rgba(255,230,171,0)');ctx.fillStyle=glow;ctx.fillRect(-42,-57,84,84);}
 ctx.restore();
}

// Keep the comic identity while using the same restrained paper, ink and brass palette.
const finishStyle=document.createElement('style');finishStyle.textContent=`
#cityModal{background:rgba(9,20,27,.78);backdrop-filter:blur(5px)}
#cityModal .warehouse-menu{background-color:#f4ecd9;background-image:radial-gradient(#684f2710 .6px,transparent .6px);background-size:4px 4px;border:2px solid #243b43;border-radius:8px;box-shadow:0 18px 60px #0007;padding:clamp(16px,3vw,28px);color:#24343a}
#cityModal .warehouse-menu h2{color:#203741;text-shadow:none;border-bottom:3px solid #c4a05b;padding-bottom:12px;letter-spacing:.025em}
#cityModal .warehouse-option{border:1px solid #b9ae93;border-left:4px solid #b59554;background:#fffaf0;border-radius:5px;box-shadow:0 2px 4px #34261512;min-height:52px;color:#24343a;transition:background .15s,transform .15s}
#cityModal .warehouse-option:not(:disabled):hover{background:#f4dfae;transform:translateY(-1px)}
#cityModal .warehouse-option b{font-size:16px;letter-spacing:.015em}#cityModal .warehouse-option small{color:#596365;font-size:13px;line-height:1.4}
#cityModal .warehouse-option:disabled{opacity:.55}#cityModal button:focus-visible,#showroom button:focus-visible{outline:3px solid #268d9d;outline-offset:3px}
#retailActions button,#garageActions button,#bankActions button{min-height:44px!important;border-radius:6px!important;box-shadow:0 3px 7px #0004!important}
@media(max-height:500px){#cityModal .warehouse-menu{padding:14px;max-height:86vh}#cityModal .warehouse-option{min-height:44px;padding:10px}#cityModal .warehouse-option b{font-size:14px}}
`;document.head.append(finishStyle);
