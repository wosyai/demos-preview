// Match device density when practical. Bound full-viewport cached texture to
// 4M texels, while flight controls use a tighter budget than the static menu.
export function controlInkDensity(w,h,density,paused){
 return Math.min(Math.max(1,density),Math.sqrt((paused?4_000_000:3_100_000)/(w*h)),4096/Math.max(w,h));
}
const aqua="#82e7de", pale="#d8fffa", dim="#b1dedf", warm="#ffca9b";
const font=(n,weight=600,mono=false)=>weight+" "+n+"px "+(mono?"ui-monospace, Consolas, monospace":"system-ui, sans-serif");
function path(ctx,coords,tone,width=1){
 ctx.beginPath();coords.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 ctx.strokeStyle=tone;ctx.lineWidth=width;ctx.stroke();
}
function text(ctx,value,x,y,size,{tone=pale,max=800,weight=600,mono=false,align="left"}={}){
 ctx.font=font(size,weight,mono);ctx.textAlign=align;
 ctx.fillStyle=tone;
 ctx.fillText(value,x,y,max);
}
function truss(ctx,x,y,w,h,tone){
 const e=Math.min(14,h*.31),v=Math.min(72,w*.28);
 path(ctx,[[x,y+e],[x+e,y],[x+v,y]],tone);
 path(ctx,[[x+w-v,y+h],[x+w-e,y+h],[x+w,y+h-e]],tone);
}
function chamfer(ctx,x,y,w,h,c){
 ctx.beginPath();ctx.moveTo(x+c,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h-c);
 ctx.lineTo(x+w-c,y+h);ctx.lineTo(x,y+h);ctx.lineTo(x,y+c);ctx.closePath();
}
function strokes(ctx,x,y,key,xw){
 ctx.save();ctx.translate(x,y);ctx.lineCap="round";
 const list={
  menu:[[[0,4],[xw,4]],[[0,0],[xw,0]],[[0,-4],[xw,-4]]],
  camera:[[[0,-5],[xw,-5],[xw,5],[0,5],[0,-5]],[[xw*.35,0],[xw*.65,0]]],
  reset:[[[xw,0],[xw*.8,-4],[xw*.3,-5],[0,-2],[0,3],[xw*.4,5],[xw*.83,3]],[[xw,-5],[xw,0],[xw*.55,0]]],
 };
 for(const line of list[key]||[])path(ctx,line,aqua,1.3);
 ctx.restore();
}
function drawControl(ctx,item){
 const [x,y,w,h]=item.rect;
 const tint=item.focus||item.hover?pale:"#bafff6", hi=item.focus||item.hover;
 if(item.kind==="menu"){
  chamfer(ctx,x,y,w,h,8);ctx.fillStyle=hi?"rgba(12,63,68,.67)":"rgba(3,29,39,.48)";ctx.fill();
  truss(ctx,x+.5,y+.5,w-1,h-1,tint);
  strokes(ctx,x+12,y+h*.5,"menu",11);text(ctx,item.label,x+33,y+h*.5+4,12,{tone:tint,mono:true,max:w-34});
  return;
 }
 if(item.kind==="stick"){
  const cx=x+w*.5,cy=y+h*.5,r=Math.min(w,h)*.43;
  ctx.fillStyle="rgba(4,33,39,.30)";ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
  ctx.lineWidth=1;ctx.strokeStyle="rgba(130,231,222,.40)";
  for(let a=0;a<4;a++){const s=Math.PI*.5*a+.10;ctx.beginPath();ctx.arc(cx,cy,r,s,s+1.35);ctx.stroke();}
  for(let i=0;i<4;i++){const a=Math.PI*i/2,dx=Math.cos(a),dy=Math.sin(a);path(ctx,[[cx+dx*(r-6),cy+dy*(r-6)],[cx+dx*(r+1),cy+dy*(r+1)]],"rgba(139,245,224,.58)");}
  const labels=item.label.split(" / ");
  const baseline=y>=39?y-9:y+h+14;
  const textWidth=Math.max(90,w+26),boxX=cx-textWidth*.5;
  if(baseline>0&&item.caption!==false){
   chamfer(ctx,boxX,baseline-14,textWidth,19,4);ctx.fillStyle="rgba(3,18,26,.86)";ctx.fill();
   text(ctx,labels.join(" / "),cx,baseline,11,{align:"center",tone:pale,max:textWidth-8,weight:680});
  }
  return;
 }
 if(item.kind==="flight"){
  const g=ctx.createLinearGradient(x,y,x+w,y);g.addColorStop(0,"rgba(8,48,56,.80)");g.addColorStop(1,"rgba(4,24,34,.94)");
  chamfer(ctx,x,y,w,h,9);ctx.fillStyle=g;ctx.fill();truss(ctx,x+.5,y+.5,w-1,h-1,tint);
  text(ctx,item.label,x+w*.5,y+h*.5+4.5,13,{align:"center",tone:tint,max:w-15});
  return;
 }
 if(item.kind==="message"){text(ctx,item.label,x+w*.5,y+h*.5+4,12,{align:"center",tone:warm,mono:true,max:w});return;}
 ctx.fillStyle=hi?"rgba(108,236,213,.15)":"rgba(16,69,75,.27)";
 chamfer(ctx,x,y,w,h,7);ctx.fill();
 path(ctx,[[x+1,y+11],[x+1,y+h-10]],item.danger?"rgba(255,191,153,.8)":"rgba(111,235,213,.72)",hi?2:1);
 if(hi)truss(ctx,x+.5,y+.5,w-1,h-1,aqua);
 text(ctx,item.label,x+13,y+h*.5+5,15,{tone:item.danger?warm:tint,max:w-(item.value?140:27),weight:660});
 if(item.value)text(ctx,item.value,x+w-14,y+h*.5+4,12,{tone:aqua,max:119,mono:true,align:"right"});
 else if(item.mark)text(ctx,item.mark,x+w-13,y+h*.5+4,12,{tone:dim,max:35,mono:true,align:"right"});
}
export function createHologramControls(gl,program,{canvasFactory=()=>document.createElement("canvas")}={}){
 const sheet=canvasFactory(),ctx=sheet.getContext("2d");
 if(!ctx)throw Error("Hologram controls could not create an ink surface");
 const p=program(`#version 300 es
 out vec2 uv;
 void main(){
   vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=vec2(q.x,1.-q.y);
   gl_Position=vec4(q*2.-1.,0.,1.);
 }`,`#version 300 es
 precision highp float;
 in vec2 uv;
 uniform sampler2D ink;
 uniform float dusk;
 uniform vec2 layoutSize;
 uniform vec3 knobs[2];
 out vec4 color;
 void main(){
   vec4 t=texture(ink,uv);
   // Compose straight-alpha glyphs once; don't multiply their coverage again.
   float alpha=dusk+t.a*(1.-dusk);
   vec3 pigment=(t.rgb*t.a+vec3(.008,.023,.031)*dusk*(1.-t.a))/max(alpha,.0001);
   for(int i=0;i<2;i++){
    if(knobs[i].z<=0.)continue;
    float d=length(uv*layoutSize-knobs[i].xy)-knobs[i].z;
    float ink=(1.-smoothstep(.0,1.25,abs(d)))*.78;
    float fill=(1.-smoothstep(-1.,0.,d))*.18;
    pigment=mix(pigment,vec3(.52,.95,.87),ink+fill);
    alpha=max(alpha,ink+fill);
   }
   color=vec4(pigment,alpha);
 }`);
 const vao=gl.createVertexArray(),texture=gl.createTexture();
 const sampler=gl.getUniformLocation(p.p,"ink"),dusk=gl.getUniformLocation(p.p,"dusk"),layoutSize=gl.getUniformLocation(p.p,"layoutSize"),stickData=gl.getUniformLocation(p.p,"knobs[0]");
 gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 let previous="",enabled=false,fade=0,cssWidth=0,cssHeight=0;
 const thumbs=new Float32Array(6);
 return {
  prepare({width,height,visible,panel,items,density=1}){
   if(!visible||width<1||height<1){const changed=enabled;enabled=false;previous="";return changed;}
   cssWidth=width;cssHeight=height;
   const nextThumbs=new Float32Array(6);
   let thumb=0;
   const staticItems=items.map(item=>{
    if(item.kind!=="stick"||thumb>=2)return item;
    const {motion:[dx,dy],...rest}=item;
    const [x,y,w,h]=rest.rect;
    nextThumbs.set([x+w*.5+dx,y+h*.5+dy,Math.min(w,h)*.43*.34],thumb++*3);
    return rest;
   });
   const moved=nextThumbs.some((n,i)=>n!==thumbs[i]);thumbs.set(nextThumbs);
   const key=JSON.stringify([width,height,density,panel,staticItems]);
   if(enabled&&key===previous)return moved;
   enabled=true;previous=key;fade=panel ? .42 : 0;
   const scale=controlInkDensity(width,height,density,panel!==null);
   const w=Math.ceil(width*scale),h=Math.ceil(height*scale);
   if(sheet.width!==w)sheet.width=w;if(sheet.height!==h)sheet.height=h;
   ctx.setTransform(w/width,0,0,h/height,0,0);ctx.clearRect(0,0,width,height);
   if(panel){
    const [x,y,w,h]=panel.rect;
    chamfer(ctx,x,y,w,h,18);
    const g=ctx.createLinearGradient(x,y,x+w,y+h);
    // The chamfered inner face is an optical mask; only its chrome and the
    // outside visor veil may transmit the world plaque behind the menu.
    g.addColorStop(0,"#06212b");g.addColorStop(.62,"#05202a");g.addColorStop(1,"#041923");ctx.fillStyle=g;ctx.fill();
    truss(ctx,x+.5,y+.5,w-1,h-1,aqua);
    path(ctx,[[x+15,y+88],[x+w-14,y+88]],"rgba(140,231,221,.33)");
    const body=Math.max(13,Math.min(w*.058,25));
    text(ctx,panel.tag,x+17,y+27,12,{tone:aqua,mono:true,max:w-36});
    text(ctx,panel.title,x+17,y+59,body,{weight:760,max:w-35});
    text(ctx,panel.status,x+17,y+80,12,{tone:dim,mono:true,max:w-35});
   }
   for(const item of staticItems)drawControl(ctx,item);
   gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
   return true;
  },
  render(){
   if(!enabled)return;
   const hadDepth=gl.isEnabled(gl.DEPTH_TEST),hadCull=gl.isEnabled(gl.CULL_FACE),hadBlend=gl.isEnabled(gl.BLEND),depthMask=gl.getParameter(gl.DEPTH_WRITEMASK);
   const old=[gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(k=>gl.getParameter(k));
   gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.useProgram(p.p);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.uniform1i(sampler,8);gl.uniform1f(dusk,fade);gl.uniform2f(layoutSize,cssWidth,cssHeight);gl.uniform3fv(stickData,thumbs);
   gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);
   gl.blendFuncSeparate(...old);gl.depthMask(depthMask);
   if(!hadBlend)gl.disable(gl.BLEND);if(hadDepth)gl.enable(gl.DEPTH_TEST);if(hadCull)gl.enable(gl.CULL_FACE);
  }
 };
}
