export async function bindVisorText(bytes){
 let policy,ctx,encoded,lines;
 const encoder=new TextEncoder(),decoder=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
 const bytesAt=(address,length)=>new Uint8Array(policy.memory.buffer,address,length);
 const {instance}=await WebAssembly.instantiate(bytes,{visor_text_canvas:{
  fill_source(address,length){bytesAt(address,length).set(encoded);},
  width(address,length){return ctx.measureText(decoder.decode(bytesAt(address,length))).width;},
  line(address,length){lines.push(decoder.decode(bytesAt(address,length)));},
 },wasi_snapshot_preview1:{proc_exit(code){throw Error("Visor text presentation exited: "+code);}}});
 policy=instance.exports;policy._start();
 return (context,value,maxWidth,role=0,height=0,start=0,prompt=false)=>{
  ctx=context;encoded=encoder.encode(String(value??''));lines=[];
  policy.visor_text(encoded.length,maxWidth,role,height,start,prompt);
  return lines;
 };
}
function stroke(ctx,pts,color){
 ctx.beginPath();pts.forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));
 ctx.strokeStyle=color;ctx.stroke();
}
function ink(ctx,fitText,string,x,y,size,weight,color,maxWidth,mono=false){
 ctx.save();
 ctx.font=weight+' '+size+'px '+(mono?'ui-monospace, Consolas, monospace':'system-ui, sans-serif');
 ctx.fillStyle=color;
 const [fitted]=fitText(ctx,string,maxWidth);
 if(fitted)ctx.fillText(fitted,x,y);
 ctx.restore();
}
function hairline(ctx,pts,tone,weight=.78){
 ctx.save();ctx.lineWidth=weight;ctx.shadowColor=tone;ctx.shadowBlur=2.6;
 stroke(ctx,pts,tone);
 ctx.restore();
}
function dotAt(ctx,x,y,r,tone){
 ctx.save();ctx.fillStyle=tone;ctx.shadowColor=tone;ctx.shadowBlur=4;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();
}
function segmented(ctx,art,x,y,width,ratio,tone){
 ctx.save();ctx.shadowColor=tone;
 art.segments(x,y,width,ratio,(pos,top,cell,height,active)=>{
  ctx.fillStyle=art.color(10,0);ctx.fillRect(pos,top,cell,height);
  if(active>0){ctx.shadowBlur=3;ctx.fillStyle=tone;ctx.fillRect(pos,top,active,height);ctx.shadowBlur=0;}
 });
 ctx.restore();
}
function scrim(ctx,art,w,h,opacity=.86){
 ctx.fillStyle='rgba(3,18,27,'+opacity+')';
 ctx.beginPath();art.path(0,w,h).forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));ctx.closePath();ctx.fill();
}
function contents(ctx,fitText,layout,report,only,atlas,art){
 const [routeTex,statusTex,alertTex]=atlas;
 const [,,w,H]=layout.route,[,,sW,sH]=layout.status;
 const contact=art.choice(5,['','held','recoil'].indexOf(report.contact));
 const {section,alert}=report,t=report.telemetry??{},ratio=t.fuelRatio;
 const pfill=art.color(0,0),minor=art.color(1,0),ember=art.color(2,0);
 const tone=art.color(3,contact),blocks=art.blocks(!!section,!!t.other,!!alert,2,ratio!==null);
 function tile(rect,width,height,fn){
  if(rect!==only)return;
  const [,,tw,th]=rect;
  ctx.clearRect(0,0,tw,th);
  ctx.save();ctx.scale(tw/width,th/height);fn();ctx.restore();
 }
 tile(routeTex,w,H,()=>{
  scrim(ctx,art,w,H);
  const [x,header,sectionSize,sectionWeight]=art.inkMetrics(0);
  stroke(ctx,art.path(1,sW,sH),art.color(7,0));
  hairline(ctx,art.path(2,sW,sH),art.color(8,0));
  dotAt(ctx,7,header-2,1.2,art.color(4,contact));
  if(blocks&1)ink(ctx,fitText,section,x,header,sectionSize,sectionWeight,minor,art.textWidth(0,w),true);
  const [,,headline,,headlineWeight]=art.type(0,w,0,0,layout.low);
  ctx.font=headlineWeight+' '+headline+'px system-ui, sans-serif';
  const titles=fitText(ctx,report.objective,art.textWidth(1,w),1,H);
  titles.forEach((value,i)=>{const [x,y,size,range,weight]=art.type(0,w,0,i,layout.low);ink(ctx,fitText,value,x,y,size,weight,tone,range);});
  const lead=art.choice(2,contact,layout.portrait,Boolean(report.compact),Boolean(report.help));
  const line1=lead===1?art.label(0):lead===2?art.label(1):lead===3?report.help:report.compact;
  const [,,body,bodyWeight]=art.inkMetrics(9);
  ctx.font=bodyWeight+' '+body+'px system-ui, sans-serif';
  const start=art.type(1,w,titles.length,0,layout.low)[1];
  const help=art.text(line1),prompt=art.text(report.prompt);
  const showPrompt=art.choice(3,contact,Boolean(prompt),!art.same(help,prompt),0);
  const lines=fitText(ctx,help,art.textWidth(1,w),2,H,start,Boolean(showPrompt));
  lines.forEach((value,i)=>{const [x,y,size,range,weight]=art.type(1,w,titles.length,i,layout.low);ink(ctx,fitText,value,x,y,size,weight,minor,range);});
  const promptY=art.type(1,w,titles.length,lines.length,layout.low)[1];
  if(art.promptFits(showPrompt,promptY,H))ink(ctx,fitText,prompt,x,promptY,12,710,pfill,art.textWidth(1,w));
 });
 tile(statusTex,sW,sH,()=>{
  scrim(ctx,art,sW,sH);
  const {state,speed,altitude,fuel,capacity,oxygen,other}=t;
  const [hx,y,statusSize,statusWeight]=art.inkMetrics(4),[x,,fuelSize,fuelWeight]=art.inkMetrics(2);
  const [,,headSize,headWeight]=art.inkMetrics(1),[ox,,oxygenSize,oxygenWeight]=art.inkMetrics(3);
  const propulsion=art.choice(6,report.burn);
  const edge=art.color(5,propulsion);
  hairline(ctx,art.path(3,sW,sH),edge);
  const status=[state,report.zoom,art.label(2)][art.choice(4,!!report.zoom,report.burn)];
  dotAt(ctx,x+2,y-3,1.6,art.color(6,propulsion));
  const rows=art.telemetryRows(fuel!==null,capacity!==null,speed!==null,oxygen!==null);
  if(rows&1){
   const unit=art.label(11)+art.label(5);
   const header=rows&2?status+art.label(9)+speed+unit:status;
   ink(ctx,fitText,header,hx,art.layoutRule(0,layout.low),headSize,headWeight,minor,art.textWidth(2,sW),true);
   ink(ctx,fitText,art.label(3)+fuel+art.label(10)+capacity+unit,x,art.layoutRule(1,layout.low),fuelSize,fuelWeight,pfill,art.textWidth(3,sW));
   if(rows&4)ink(ctx,fitText,art.label(4)+oxygen,ox,art.layoutRule(2,layout.low),oxygenSize,oxygenWeight,pfill,art.textWidth(4,sW));
   if(blocks&8){const [x,y,w]=art.type(3,sW,0,0,layout.low);segmented(ctx,art,x,y,w,ratio,edge);}
   return;
  }
  ink(ctx,fitText,status,hx,y,statusSize,statusWeight,minor,art.textWidth(2,sW),true);
  const [cols,...metricIds]=art.metricOrder([speed!==null,fuel!==null,oxygen!==null,altitude!==null]);
  const values=[null,speed,fuel,oxygen,altitude];
  const [,, ,metricWeight]=art.inkMetrics(6),[,captionY,captionSize,captionWeight]=art.inkMetrics(5);
  let index=0;
  for(const id of metricIds){
   if(!id)continue;
   const [xx,metricY,metricSize,indexWidth,barY]=art.type(2,sW,cols,index,layout.low);
   ink(ctx,fitText,art.label(id+4),xx,captionY,captionSize,captionWeight,minor,indexWidth,true);
   ink(ctx,fitText,values[id],xx,metricY,metricSize,metricWeight,pfill,indexWidth,true);
   if(art.blocks(0,0,0,id,ratio!==null)&8)segmented(ctx,art,xx,barY,art.layoutRule(5,0,indexWidth),ratio,edge);
   index++;
  }
  const [otherX,otherY,otherSize,otherWeight]=art.inkMetrics(7);
  if(blocks&2)ink(ctx,fitText,other,otherX,otherY,otherSize,otherWeight,pfill,art.textWidth(5,sW));
 });
 if(blocks&4)tile(alertTex,layout.alertW,layout.alertH,()=>{
  const width=layout.alertW,[x,alertY]=art.inkMetrics(8);
  scrim(ctx,art,width,layout.alertH,.94);
  hairline(ctx,art.path(4,sW,sH),art.color(9,0));
  ink(ctx,fitText,alert,x,alertY,art.layoutRule(3,contact),art.layoutRule(4,contact),ember,art.textWidth(6,width));
 });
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
 const hardware=gl.getParameter(gl.MAX_TEXTURE_SIZE)||2048;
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
  const dirty=layers.map((l,i)=>{
   const key=JSON.stringify(keys[i]),different=l.key!==key;
   if(different)l.key=key;
   return different;
  });
  const changed=art.dirtyLayers(...dirty,0);
  const plan=art.cache(0,1,density,hardware,changed,pos!==positionMemo,!!r.alert),raster=plan>>>8;
  for(const [i,l] of layers.entries()){
   if(plan&16){
    l.sheet.width=l.rect[2]*raster;l.sheet.height=l.rect[3]*raster;
    l.ctx.setTransform(raster,0,0,raster,0,0);
   }
   if(plan&(1<<i))contents(l.ctx,fitText,layout,r,l.rect,atlasZones,art);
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
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,atlas);
  if(plan&16){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,atlasW*raster,atlasH*raster,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   art.cache(2,0,0,0,16);
  }
  for(const [i,l] of layers.entries()){
   if(!(plan&(1<<i)))continue;
   gl.texSubImage2D(gl.TEXTURE_2D,0,l.rect[0]*raster,l.rect[1]*raster,gl.RGBA,gl.UNSIGNED_BYTE,l.sheet);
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
