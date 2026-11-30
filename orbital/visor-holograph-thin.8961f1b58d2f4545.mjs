const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pfill='#d9fff7', minor='#b2f1ec', ember='#ffd0a1';
const routeTex=[0,0,512,224], statusTex=[0,224,512,124], alertTex=[0,352,512,90];
export const atlasW=512,atlasH=448;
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
function ink(ctx,fitText,string,x,y,size,weight,color,maxWidth,nt={}){
 ctx.save();
 ctx.font=weight+' '+size+'px '+(nt.mono?'ui-monospace, Consolas, monospace':'system-ui, sans-serif');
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
function segmented(ctx,x,y,width,ratio,tone){
 if(ratio===null)return;
 const n=8,gap=2,cell=(width-(n-1)*gap)/n;
 if(!(cell>0))return;
 ctx.save();ctx.shadowColor=tone;
 for(let i=0;i<n;i++){
  const pos=x+i*(cell+gap),part=clamp(ratio*n-i,0,1);
  ctx.fillStyle='rgba(121,221,229,.19)';ctx.fillRect(pos,y,cell,1.9);
  if(part>0){ctx.shadowBlur=3;ctx.fillStyle=tone;ctx.fillRect(pos,y,cell*part,1.9);ctx.shadowBlur=0;}
 }
 ctx.restore();
}
function scrim(ctx,w,h,opacity=.86){
 ctx.fillStyle='rgba(3,18,27,'+opacity+')';
 ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(w,0);ctx.lineTo(w,h-9);
 ctx.lineTo(w-9,h);ctx.lineTo(0,h);ctx.lineTo(0,10);ctx.closePath();ctx.fill();
}
function contents(ctx,fitText,layout,report,only){
 const [,,w,H]=layout.route,[,,sW,sH]=layout.status;
 const contact=report.contact==='held'||report.contact==='recoil';
 const tone=report.contact==='recoil'?ember:pfill;
 function tile(rect,width,height,fn){
  if(rect!==only)return;
  const [,,tw,th]=rect;
  ctx.clearRect(0,0,tw,th);
  ctx.save();ctx.scale(tw/width,th/height);fn();ctx.restore();
 }
 tile(routeTex,w,H,()=>{
  scrim(ctx,w,H);
  const x=14,header=16,y=39;
  stroke(ctx,[[2,27],[2,9],[8,3],[39,3]],'rgba(39,114,132,.53)');
  hairline(ctx,[[2,29],[2,9],[8,3],[51,3]],'rgba(129,242,241,.80)');
  dotAt(ctx,7,header-2,1.2,contact?tone:'#72e1df');
  if(report.section)ink(ctx,fitText,report.section,x,header,12,690,minor,w-24,{mono:true,dim:true});
  const headline=layout.low?17:19;
  ctx.font='750 '+headline+'px system-ui, sans-serif';
  const titles=fitText(ctx,report.objective,w-25,1,H);
  titles.forEach((value,i)=>ink(ctx,fitText,value,x,y+i*20,headline,750,tone,w-24));
  const line1=report.contact==='recoil'?'Match drift':report.contact==='held'?'Thrust sideways':layout.portrait&&report.compact?report.compact:report.help||report.compact;
  const body=13;
  ctx.font='630 '+body+'px system-ui, sans-serif';
  const start=y+(Math.max(1,titles.length)-1)*20+19;
  const help=String(line1??'').trim(),prompt=String(report.prompt??'').trim();
  const showPrompt=!contact&&prompt&&help.toLowerCase()!==prompt.toLowerCase();
  const lines=fitText(ctx,help,w-25,2,H,start,Boolean(showPrompt));
  lines.forEach((value,i)=>ink(ctx,fitText,value,x,start+i*15,body,630,minor,w-24));
  const promptY=start+lines.length*15;
  if(showPrompt&&promptY<=H-6)ink(ctx,fitText,prompt,x,promptY,12,710,pfill,w-25);
 });
 tile(statusTex,sW,sH,()=>{
  scrim(ctx,sW,sH);
  const {state,speed,altitude,fuel,capacity,fuelRatio,oxygen,other}=report.telemetry;
  const x=10,y=15;
  const edge=report.burn?'rgba(163,241,255,.85)':'rgba(117,228,226,.75)';
  hairline(ctx,[[sW-43,sH-2],[sW-8,sH-2],[sW-2,sH-9],[sW-2,sH-25]],edge);
  const status=report.zoom?report.zoom:report.burn?'THRUST':state;
  dotAt(ctx,x+2,y-3,1.6,report.burn?'#cbfaff':'#7ce2da');
  if(fuel!==null&&capacity!==null){
   const header=speed===null?status:status+' · '+speed+' m/s';
   ink(ctx,fitText,header,x+9,layout.low?11:15,12,690,minor,sW-20,{mono:true,dim:true});
   ink(ctx,fitText,'Propellant '+fuel+' / '+capacity+' m/s',x,layout.low?26:32,14,740,pfill,sW-15);
   if(oxygen!==null)ink(ctx,fitText,'O₂ '+oxygen,x,layout.low?40:48,13,700,pfill,sW*.54);
   segmented(ctx,Math.max(x+53,sW*.58),layout.low?37:45,sW*.32,fuelRatio,edge);
   return;
  }
  ink(ctx,fitText,status,x+9,y,12,700,minor,sW-20,{mono:true,dim:true});
  const cols=(speed!==null?1:0)+(fuel!==null?1:0)+(oxygen!==null?1:0)+(altitude!==null?1:0);
  const col=(sW-16)/Math.max(1,cols);
  let index=0;
  for(const metric of [
    speed!==null?[speed,'m/s',null]:null,
    fuel!==null?[fuel,'Δv',fuelRatio]:null,
    oxygen!==null?[oxygen,'O₂',null]:null,
    altitude!==null?[altitude,'km',null]:null,
  ]){
   if(!metric)continue;
   const xx=x+index*col,indexWidth=col-8;
   ink(ctx,fitText,metric[1],xx,y+13,12,670,minor,indexWidth,{mono:true,dim:true});
   ink(ctx,fitText,metric[0],xx,y+(layout.low?26:29),layout.low?13.4:16.8,745,pfill,indexWidth,{mono:true});
   segmented(ctx,xx,y+(layout.low?29:34),Math.min(indexWidth,58),metric[2],edge);
   index++;
  }
  if(other)ink(ctx,fitText,other,x,y+22,12,650,pfill,sW-16);
 });
 if(report.alert)tile(alertTex,layout.alertW,layout.alertH,()=>{
  const width=layout.alertW,x=10;
  scrim(ctx,width,layout.alertH,.94);
  hairline(ctx,[[2,25],[2,14],[7,8]],'rgba(255,180,106,.88)');
  ink(ctx,fitText,report.alert,x,23,contact?16.25:13.4,contact?800:710,ember,width-17);
 });
}

// One WebGL draw for translucent visor glass plus Wosy-authoritative direction
// marks. Faces curve in eye space; no DOM or independent sim is rendered over it.
export function visorInkDensity(density,maxTexture){return Math.min(Math.max(1,Math.ceil(density)),4,Math.floor(maxTexture/Math.max(atlasW,atlasH)));}
export function createVisorInstrument(gl,program,{waypointPlacement,fitText,canvasFactory=()=>document.createElement('canvas')}={}){
 const layers=[routeTex,statusTex,alertTex].map(rect=>{
  const sheet=canvasFactory(),ctx=sheet.getContext('2d');
  if(!ctx)throw Error('Visor text canvas is unavailable');
  return {rect,sheet,ctx,key:null,dirty:false};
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
 for(const [i,[x,y,w,h]] of [routeTex,statusTex,alertTex].entries()){
  // Texels uploaded from DOM Canvas use the WebGL default non-flipped orientation.
  coords.set([(x+.7)/atlasW,(y+.7)/atlasH,(x+w-.7)/atlasW,(y+h-.7)/atlasH],i*4);
 }
 let raster=0;const hardware=gl.getParameter(gl.MAX_TEXTURE_SIZE)||2048;
 let positionMemo='',message=null,drawLayout=null,active=false,textureAllocation=0;
 function prepare({layout,report,detached=false,density=1}){
  if(!layout){
   const before=active;active=false;return before;
  }
  const nextRaster=visorInkDensity(density,hardware);
  if(nextRaster!==raster){
   raster=nextRaster;
   for(const l of layers){
    l.sheet.width=l.rect[2]*raster;l.sheet.height=l.rect[3]*raster;
    l.ctx.setTransform(raster,0,0,raster,0,0);l.key=null;l.dirty=true;
   }
  }
  const r=report;
  const keys=[
   [layout.route[2],layout.route[3],layout.low,layout.portrait,r.section,r.objective,r.help,r.compact,r.prompt,r.contact],
   [layout.status[2],layout.status[3],layout.low,r.telemetry,r.zoom,r.burn],
   [layout.alertW,layout.alertH,r.alert,r.contact],
  ];
  const pos=JSON.stringify([layout,r.target,r.marker,r.warning,detached]);
  let dirty=!active||pos!==positionMemo;
  for(let i=0;i<layers.length;i++){
   const l=layers[i],key=JSON.stringify(keys[i]);
   if(key===l.key)continue;
   l.key=key;l.dirty=true;dirty=true;
   if(i!==2||r.alert)contents(l.ctx,fitText,layout,r,l.rect);
  }
  if(dirty){message=r;positionMemo=pos;drawLayout={...layout,detached};}
  active=true;return dirty;
 }
 function put(i,rect){zones.set(rect,i*4);}
 const hide=[-1024,-1024,1,1];
 function render(reveal=1){
  if(!active)return false;
  const d=drawLayout,r=message;
  put(0,d.route);put(1,d.status);put(2,hide);put(3,hide);put(4,hide);put(5,hide);
  const point=(q,size)=>[clamp(q.x,-.9,.9)*d.width*.5+d.width*.5-size*.5,
                        -clamp(q.y,-.86,.86)*d.height*.5+d.height*.5-size*.5,size,size];
  if(r.marker&&r.marker.on){put(3,point(r.marker,21));motion[3]=r.marker.aim?2:0;}
  if(r.target&&r.target.on){put(4,waypointPlacement(d,r.target));motion[4]=[8,0,Math.PI,Math.PI*.5,-Math.PI*.5][r.target.edge]??8;}
  if(r.warning){
   put(5,point(r.warning,27));motion[5]=(r.warning.angle??0)*Math.PI/180;
   const [x,y]=point(r.warning,0);
   put(2,[clamp(x-d.alertW*.5,8,d.width-d.alertW-8),clamp(y-d.alertH-19,d.route[1]+d.route[3]+4,d.height-146),d.alertW,d.alertH]);
  }
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,atlas);
  if(textureAllocation!==raster){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,atlasW*raster,atlasH*raster,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   textureAllocation=raster;
  }
  for(const [i,l] of layers.entries()){
   if(!l.dirty||i===2&&!r.alert)continue;
   gl.texSubImage2D(gl.TEXTURE_2D,0,l.rect[0]*raster,l.rect[1]*raster,gl.RGBA,gl.UNSIGNED_BYTE,l.sheet);
   l.dirty=false;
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
