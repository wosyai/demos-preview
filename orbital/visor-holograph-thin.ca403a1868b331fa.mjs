import {requireCleanGpu} from "./scene-render-policy.f5a7b23651bbc4c8.mjs";
export async function bindVisorText(bytes){
 let policy,ctx,encoded,lines,state;
 const encoder=new TextEncoder(),decoder=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
 const bytesAt=(address,length)=>new Uint8Array(policy.memory.buffer,address,length);
 function fieldBytes(id,unicodeLower){
  const cache=state.encoded[unicodeLower];
  if(cache.has(id))return cache.get(id);
  const raw=id>=20?state.art.label(id-20):state.words[id];
  const value=raw==null?null:encoder.encode(unicodeLower===1?String(raw).toLowerCase():String(raw));
  cache.set(id,value);
  return value;
 }
 const {instance}=await WebAssembly.instantiate(bytes,{visor_text_canvas:{
  fill_source(address,length){bytesAt(address,length).set(encoded);},
  width(address,length){return ctx.measureText(decoder.decode(bytesAt(address,length))).width;},
  line(address,length){
   const text=decoder.decode(bytesAt(address,length));
   if(state)ctx.fillText(text,state.x,state.y);else lines.push(text);
  },
 },visor_panel_canvas:{
  size(id,unicodeLower){return BigInt(fieldBytes(id,unicodeLower)?.byteLength??-1);},
  field(id,unicodeLower,address,length){bytesAt(address,length).set(fieldBytes(id,unicodeLower));},
  art(method,slot,a,b,c,d){
   const art=state.art;
   if(method===0)return art.inkMetrics(slot)[a];
   if(method===1)return art.textWidth(slot,a);
   if(method===2)return art.layoutRule(slot,a,b);
   return art.type(slot,a,b,c,d)[method-3];
  },
  font(x,y,size,weight,tone,accent,address,length){
   state.x=x;state.y=y;
   ctx.font=weight+' '+size+'px '+decoder.decode(bytesAt(address,length));
   ctx.fillStyle=state.art.color(tone,accent);
  },
  style(lineWidth,lineBlur,dotBlur,segmentBlur,circle){state.style={lineWidth,lineBlur,dotBlur,segmentBlur,circle};},
  scrim(address,length,w,h){scrim(ctx,state.art,w,h,decoder.decode(bytesAt(address,length)));},
  shape(kind,tone,a,b,c,d){
   const art=state.art;
   switch(kind){
    case 1:stroke(ctx,art.path(tone,a,b),art.color(c,d));break;
    case 2:hairline(ctx,art.path(tone,a,b),art.color(c,d),state.style);break;
    case 4:dotAt(ctx,a,b,c,art.color(tone,d),state.style);break;
    case 5:segmented(ctx,art,a,b,c,d,art.color(5,tone),state.style);break;
   }
  },
 },wasi_snapshot_preview1:{proc_exit(code){throw Error("Visor text presentation exited: "+code);}}});
 policy=instance.exports;policy._start();
 const fit=(context,value,maxWidth,role=0,height=0,start=0,prompt=false)=>{
  ctx=context;encoded=encoder.encode(String(value??''));lines=[];
  policy.visor_text(encoded.length,maxWidth,role,height,start,prompt);
  return lines;
 };
 fit.panel=(context,art,tile,layout,report,width,height)=>{
  ctx=context;
  const t=report.telemetry??{};
  const words=[report.section,report.objective,report.help,report.compact,report.prompt,report.contact,report.alert,report.zoom,
   t.state,t.speed,t.fuel,t.oxygen,t.altitude,t.capacity,t.other];
  state={art,words,encoded:[new Map(),new Map()]};
  ctx.save();
  try{policy.visor_panel(tile,width,height,layout.status[2],layout.status[3],layout.low,layout.portrait,report.burn,t.fuelRatio??-1);}
  finally{ctx.restore();state=null;}
 };
 return fit;
}
function stroke(ctx,pts,color){
 ctx.beginPath();pts.forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));
 ctx.strokeStyle=color;ctx.stroke();
}
function hairline(ctx,pts,tone,{lineWidth,lineBlur}){
 ctx.save();ctx.lineWidth=lineWidth;ctx.shadowColor=tone;ctx.shadowBlur=lineBlur;
 stroke(ctx,pts,tone);
 ctx.restore();
}
function dotAt(ctx,x,y,r,tone,{dotBlur,circle}){
 ctx.save();ctx.fillStyle=tone;ctx.shadowColor=tone;ctx.shadowBlur=dotBlur;ctx.beginPath();ctx.arc(x,y,r,0,circle);ctx.fill();ctx.restore();
}
function segmented(ctx,art,x,y,width,ratio,tone,{segmentBlur}){
 ctx.save();ctx.shadowColor=tone;
 art.segments(x,y,width,ratio,(pos,top,cell,height,active)=>{
  ctx.fillStyle=art.color(10,0);ctx.fillRect(pos,top,cell,height);
  if(active>0){ctx.shadowBlur=segmentBlur;ctx.fillStyle=tone;ctx.fillRect(pos,top,active,height);ctx.shadowBlur=0;}
 });
 ctx.restore();
}
function scrim(ctx,art,w,h,color){
 ctx.fillStyle=color;
 ctx.beginPath();art.path(0,w,h).forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));ctx.closePath();ctx.fill();
}
function contents(ctx,paint,layout,report,tile,rect,art){
 const [,,tw,th]=rect;
 const [width,height]=[layout.route.slice(2),layout.status.slice(2),[layout.alertW,layout.alertH]][tile];
 ctx.clearRect(0,0,tw,th);
 ctx.save();ctx.scale(tw/width,th/height);
 try{paint.panel(ctx,art,tile,layout,report,width,height);}finally{ctx.restore();}
}

// One WebGL draw for curved visor glass and WOSY direction marks.
export function createVisorInstrument(gl,program,{fitText,art,canvasFactory=()=>document.createElement('canvas')}={}){
 const atlasZones=[0,1,2].map(art.atlas);
 const [atlasW,atlasH]=art.atlas(3);
 const layers=atlasZones.map(rect=>{
  const sheet=canvasFactory(),ctx=sheet.getContext('2d');
  if(!ctx)throw Error('Visor text canvas is unavailable');
  return {rect,sheet,ctx,key:null};
 });
 const pipeline=program(`#version 300 es
 uniform bool detached;
 uniform vec2 viewport;
 uniform vec4 zones[6];
 uniform vec4 texCoords[6];
 uniform float motion[6];
 out vec2 uv;
 out vec2 q;
 flat out int item;
 flat out float phase;
 void main(){
  const vec2 corners[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,0),vec2(1,1),vec2(0,1));
  int ID=gl_VertexID/36,seg=(gl_VertexID%36)/6;
  vec2 c=corners[gl_VertexID%6];
  vec2 st=vec2((float(seg)+c.x)/6.,c.y);
  vec4 r=zones[ID];vec2 px=r.xy+r.zw*st;
  vec2 p=vec2(2.*px.x/viewport.x-1.,1.-2.*px.y/viewport.y);
  float deep=1.;
  // Whole equipment cursor is unwarped; text zones are actual bowed surfaces
  // in visor space. Keep the small curvature readable on the 390px layout.
  if(ID<3&&!detached){
    // Curved virtual surface within the helmet. Perspective remains after the
    // divide, rather than canceling the same weight on x/y and w.
    vec2 local=st-.5;
    float bend=.057*local.x*local.x+.020*local.y*local.y;
    vec2 panelCenter=vec2(2.*(r.x+r.z*.5)/viewport.x-1.,1.-2.*(r.y+r.w*.5)/viewport.y);
    p+=panelCenter*bend;
    p.y+=local.x*local.x*.032*(ID==1?1.:-1.);
    deep=1.+bend;
  }
  gl_Position=vec4(p,0.,deep);
  uv=mix(texCoords[ID].xy,texCoords[ID].zw,st);
  q=st;item=ID;phase=motion[ID];
 }`,`#version 300 es
 precision highp float;
 uniform sampler2D visorInk;
 uniform float inkReveal;
 in vec2 uv;
 in vec2 q;
 flat in int item;
 flat in float phase;
 out vec4 color;
 void main(){
  if(item<3){
    vec4 pigment=texture(visorInk,uv);
    // Uncover the existing ink, not a second atlas or distorted text.
    if(inkReveal<1.&&item<2){
      float front=mix(-.07,1.06,inkReveal);
      pigment.a*=1.-smoothstep(front-.035,front+.035,q.x);
    }
    color=pigment;
    return;
  }
  vec2 p=q-.5;
  float a=phase;
  vec2 v=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
  float edge=1.;
  vec3 tint=vec3(.64,.93,.92);
  if(item==3){
    if(phase>1.)edge=abs((abs(p.x)+abs(p.y))*.76-.20);
    else edge=min(max(abs(p.x)-.022,abs(p.y)-.27),max(abs(p.y)-.022,abs(p.x)-.27));
  }else if(item==4){
    if(abs(phase)>7.) edge=abs(abs(p.x)+abs(p.y)-.26);
    else{
     float tip=abs(v.y)+v.x*.81-.167;
     edge=max(abs(tip),abs(v.x+.04)-.16);
     float outline=1.-smoothstep(.065,.115,edge);
     float stroke=1.-smoothstep(.026,.055,edge);
     color=vec4(mix(vec3(.013,.047,.054),vec3(.75,1.,.97),stroke),max(outline*.91,stroke));
     return;
    }
  }else{
    edge=max(abs(v.y)-.034,abs(v.x)-.28);
    edge=min(edge,max(abs(v.x-.12)-.035,abs(v.y)-.149));
    tint=vec3(1.,.73,.42);
  }
  float core=1.-smoothstep(.012,.040,edge);
  float halo=1.-smoothstep(.030,.100,edge);
  color=vec4(mix(tint,vec3(.87,1.,.99),core*.30),max(core*.94,halo*.29));
 }`);
 const prog=pipeline.p??pipeline;
 const atlas=gl.createTexture(),vao=gl.createVertexArray();
 const loc=name=>gl.getUniformLocation(prog,name);
 const v=loc('viewport'),z=loc('zones[0]'),tc=loc('texCoords[0]'),mt=loc('motion[0]'),inkLoc=loc('visorInk'),surfaceLoc=loc('detached'),revealLoc=loc('inkReveal');
 gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,atlas);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const coords=new Float32Array(24),zones=new Float32Array(24),motion=new Float32Array(6);
 for(let i=0;i<3;i++)coords.set(art.uv(i),i*4);
 const hardware=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 if(!Number.isInteger(hardware)||hardware<1)throw Error("Visor texture limit is unavailable");
 let positionMemo='',drawLayout=null;
 function prepare({layout,report,detached=false,density=1}){
  if(!layout)return Boolean(art.cache(0)&8);
  const r=report;
  const snapshot=[
   layout.route[2],layout.route[3],layout.low,layout.portrait,r.section,r.objective,r.help,r.compact,r.prompt,r.contact,
   layout.status[2],layout.status[3],r.telemetry,r.zoom,r.burn,
   layout.alertW,layout.alertH,r.alert,layout,r.target,r.marker,r.warning,detached,
  ];
  const keys=[[],[],[],[]];
  for(const [field,value] of snapshot.entries()){
   const membership=art.observerMask(field);
   for(let layer=0;layer<keys.length;layer++)if(membership&(1<<layer))keys[layer].push(value);
  }
  const pos=JSON.stringify(keys[3]);
  const observed=keys.slice(0,layers.length).map(key=>JSON.stringify(key));
  const dirty=layers.map((layer,i)=>layer.key!==observed[i]);
  // This is the native serialization mirror, not an admission or paint gate.
  layers.forEach((layer,i)=>{layer.key=observed[i];});
  const changed=art.dirtyLayers(...dirty,0);
  const plan=art.cache(0,1,density,hardware,changed,pos!==positionMemo,!!r.alert),raster=plan>>>8;
  for(const [i,l] of layers.entries()){
   if(plan&16){
    l.sheet.width=l.rect[2]*raster;l.sheet.height=l.rect[3]*raster;
    l.ctx.setTransform(raster,0,0,raster,0,0);
   }
   if(plan&(1<<i))contents(l.ctx,fitText,layout,r,i,l.rect,art);
  }
  if(plan&8){positionMemo=pos;drawLayout={...layout,detached};art.compose(drawLayout,r,putProjected);}
  return Boolean(plan&8);
 }
 function putProjected(x,y,w,h,angle,i){
  const o=i*4;zones[o]=x;zones[o+1]=y;zones[o+2]=w;zones[o+3]=h;motion[i]=angle;
 }
 function render(reveal=1){
  const plan=art.cache(1),raster=plan>>>8;
  if(!(plan&8))return false;
  const d=drawLayout;
  if(plan&23)requireCleanGpu(gl);
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,atlas);
  if(plan&16){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,atlasW*raster,atlasH*raster,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   requireCleanGpu(gl);
   art.cache(2,0,0,0,16);
  }
  for(const [i,l] of layers.entries()){
   if(!(plan&(1<<i)))continue;
   gl.texSubImage2D(gl.TEXTURE_2D,0,l.rect[0]*raster,l.rect[1]*raster,gl.RGBA,gl.UNSIGNED_BYTE,l.sheet);
   requireCleanGpu(gl);
   art.cache(2,0,0,0,1<<i);
  }
  gl.useProgram(prog);gl.uniform1i(inkLoc,6);gl.uniform1f(revealLoc,reveal);gl.uniform1i(surfaceLoc,Number(d.detached));gl.uniform2f(v,d.width,d.height);
  gl.uniform4fv(z,zones);gl.uniform4fv(tc,coords);gl.uniform1fv(mt,motion);gl.bindVertexArray(vao);
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.TRIANGLES,0,216);
  gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  return true;
 }
 return {prepare,render};
}

// Readable on demand, not a live countdown. Behind takes precedence over projection.
