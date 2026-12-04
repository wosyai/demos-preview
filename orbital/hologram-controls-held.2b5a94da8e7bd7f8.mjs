import {requireCleanGpu} from "./scene-render-policy.f5a7b23651bbc4c8.mjs";
const ALIGN=["left","center","right"];
const color=(r,g,b,a)=>"rgba("+r+","+g+","+b+","+a+")";

export function createControlInkTransport(){
 let ctx,copy,gradient,knobs,memory;
 const decoder=new TextDecoder();
 const view={
  op(code){
   if(code===0)ctx.beginPath();
   else if(code===1)ctx.closePath();
   else if(code===2)ctx.fill();
   else if(code===3){ctx.save();ctx.lineCap="round";}
   else if(code===4)ctx.restore();
   else if(code===5){ctx.fillStyle=gradient;ctx.fill();}
  },
  point(code,x,y){if(code===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);},
  arc(x,y,r,start,end){ctx.arc(x,y,r,start,end);},
  color(kind,r,g,b,a){ctx[kind===0?"fillStyle":"strokeStyle"]=color(r,g,b,a);},
  stroke(width){ctx.lineWidth=width;ctx.stroke();},
  gradient(x,y,x1,y1){gradient=ctx.createLinearGradient(x,y,x1,y1);},
  stop(frac,r,g,b,a){gradient.addColorStop(frac,color(r,g,b,a));},
  text(slot,x,y,size,max,weight,align,address,length){
   const face=decoder.decode(new Uint8Array(memory.buffer,address,length));
   ctx.font=weight+" "+size+"px "+face;ctx.textAlign=ALIGN[align];
   ctx.fillText(copy[slot],x,y,max);
  },
  thumb(index,x,y,r){knobs.set([x,y,r],index*3);},
 };
 function paint(policy,canvas,kind,rect,words,focus,hover,caption,danger,value,mark){
  ctx=canvas;copy=words;memory=policy.memory;
  try{policy.ink_item(kind,...rect,focus,hover,caption,danger,value,mark);}
  finally{ctx=null;copy=null;gradient=null;memory=null;}
 }
 return {imports:{menu_ink_view:view,menu_ink_math:{sqrt:Math.sqrt}},
 paint(policy,canvas,item){
  paint(policy,canvas,item.kind,item.rect,[item.label,item.value,item.mark],!!item.focus,!!item.hover,
   item.caption==null?-1:Number(item.caption),!!item.danger,!!item.value,!!item.mark);
 },
 paintPanel(policy,canvas,panel){
  paint(policy,canvas,0,panel.rect,[panel.tag,panel.title,panel.status],0,0,-1,0,0,0);
 },knob(policy,target,index,rect,motion){
  knobs=target;
  try{policy.ink_thumb(index,...rect,...motion);}
  finally{knobs=null;}
 }};
}

export function createHologramControls(gl,program,policy,transport,{canvasFactory=()=>document.createElement("canvas")}={}){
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
 let previous="",fade=0,cssWidth=0,cssHeight=0;
 const thumbs=new Float32Array(6),nextThumbs=new Float32Array(6);
 return {
  prepare({width,height,visible,panel,items,density}){
   const gate=policy.menu_ink_receipt(0,visible,0,width,height);
   if(gate!==2){previous="";return gate===1;}
   cssWidth=width;cssHeight=height;
   nextThumbs.fill(0);
   const staticItems=items.map(item=>{
    const slot=policy.menu_ink_receipt(1,item.kind,0,0,0);
    if(slot<0)return item;
    const {motion,...rest}=item;
    transport.knob(policy,nextThumbs,slot,rest.rect,motion);
    return rest;
   });
   const moved=nextThumbs.some((n,i)=>n!==thumbs[i]);thumbs.set(nextThumbs);
   const key=JSON.stringify([width,height,density,panel,staticItems]);
   const inkPlan=policy.menu_ink_receipt(2,key===previous,moved,0,0);
   if(inkPlan!==2)return inkPlan===1;
   const nextFade=policy.ink_veil(panel!==null);
   requireCleanGpu(gl);
   const scale=policy.ink_density(width,height,Number(density),panel!==null);
   const w=policy.menu_ink_pixels(width,scale),h=policy.menu_ink_pixels(height,scale);
   if(sheet.width!==w)sheet.width=w;if(sheet.height!==h)sheet.height=h;
   ctx.setTransform(w/width,0,0,h/height,0,0);ctx.clearRect(0,0,width,height);
   if(panel)transport.paintPanel(policy,ctx,panel);
   for(const item of staticItems)transport.paint(policy,ctx,item);
   gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
   requireCleanGpu(gl);
   policy.menu_ink_receipt(3,0,0,0,0);previous=key;fade=nextFade;
   return true;
  },
  render(){
   if(!policy.menu_ink_receipt(4,0,0,0,0))return;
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
