import {requireCleanGpu} from "./scene-render-policy.efbbd417b59ad9f0.mjs";
export async function bindContactLayout(engine,bytes,sink){
 let rows,policy;
 const decode=new TextDecoder();
 const {instance}=await WebAssembly.instantiate(bytes,{contact_engine:engine,contact_ink:sink.ink,contact_scene:{
  field(i,lane){return Number(rows[i][lane]);},
  contact_sqrt:Math.sqrt,
 },wasi_snapshot_preview1:{proc_exit(code){throw Error("Contact presentation exited: "+code);}},contact_view:{
  vertices(effect,pointer,length,count,w,h){
   sink.vertices({effect,span:new Float32Array(policy.memory.buffer,pointer,length),count,w,h});
  },
  copy(i,lane,pointer,length){
   sink.text(i,lane,decode.decode(new Uint8Array(policy.memory.buffer,pointer,length)));
  },
  number(i,value){sink.text(i,1,String(value));},
  theme(i,key,p,n){sink.theme?.(i,key,decode.decode(new Uint8Array(policy.memory.buffer,p,n)));},
 }});
 policy=instance.exports;policy._start();policy.contact_theme();
 const packet=(source,w,h,scan,cargoScan)=>{
  rows=source;
  return policy.contact_layout(rows.length,scan,cargoScan,w,h);
 };
 packet.paint=policy.contact_ink;packet.atlas=policy.contact_atlas;return packet;
}

export async function createContactInk(gl,program,engine,bytes,{canvasFactory=()=>document.createElement("canvas")}={}){
 const sheet=canvasFactory(),ctx=sheet.getContext("2d");
 if(!ctx)throw Error("Contact text surface unavailable");

 const p=program(`#version 300 es
 layout(location=0) in vec4 xyuv;
 uniform vec2 surface;
 out vec2 st;
 void main(){
  gl_Position=vec4(2.*xyuv.x/surface.x-1.,1.-2.*xyuv.y/surface.y,0.,1.);
  st=xyuv.zw;
 }`,`#version 300 es
 precision mediump float;
 uniform sampler2D sheet;
 in vec2 st;
 out vec4 color;
 void main(){color=texture(sheet,st);}
 `);
 const vao=gl.createVertexArray(),vbo=gl.createBuffer(),tex=gl.createTexture();
 const uSurface=gl.getUniformLocation(p.p,"surface"),uSheet=gl.getUniformLocation(p.p,"sheet");
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
 gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(0);gl.bindVertexArray(null);
 gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const name of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,name,gl.LINEAR);
 for(const name of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,name,gl.CLAMP_TO_EDGE);
 let pending,draw;

 const path=["beginPath","closePath","stroke","fill",null,"save","restore"];
 const point=["moveTo","lineTo","translate"];
 const styles=[],fonts=[],properties=["shadowColor","strokeStyle","fillStyle"];
 const ink={path(code){ctx[path[code]]();},point(code,x,y){ctx[point[code]](x,y);},
  rect(x,y,w,h){ctx.fillRect(x,y,w,h);},style(i){const [key,value]=styles[i];ctx[properties[key]]=value;},
  width(w){ctx.lineWidth=w;},blur(b){ctx.shadowBlur=b;},
  text(slot,lane,x,y,max){ctx.font=fonts[lane];ctx.fillText(text[lane][slot],x,y,max);}
 };
 function upload(){
  ctx.clearRect(0,0,width,height);contactPacket.paint();
  for(const lane of text)lane.fill("");
  gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
 }
 const contactPacket=await bindContactLayout(engine,bytes,{ink,
  theme(i,key,value){if(key<0)fonts[i]=value;else styles[i]=[key,value];},
  vertices(receipt){pending=receipt;},
  text(i,lane,value){text[lane][i]+=value;},
 });
 const [width,height,maxSlots,vertexBytes]=[0,1,2,4].map(contactPacket.atlas);
 const text=[new Array(maxSlots).fill(""),new Array(maxSlots).fill("")];
 sheet.width=width;sheet.height=height;
 gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,vertexBytes,gl.DYNAMIC_DRAW);
 return {
  prepare(rows,w,h,scan,cargoScan){
   pending=undefined;
   const dirty=contactPacket(rows,w,h,scan,cargoScan);
   if(!dirty)return false;
   requireCleanGpu(gl);
   if(dirty&2)upload();
   if(pending?.effect===1){
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,pending.span);
   }
   requireCleanGpu(gl);
   if(pending)draw=pending.effect===1?{count:pending.count,w:pending.w,h:pending.h}:undefined;
   return true;
  },
  render(){
   if(!draw)return;
   const depth=gl.isEnabled(gl.DEPTH_TEST),cull=gl.isEnabled(gl.CULL_FACE),blend=gl.isEnabled(gl.BLEND),mask=gl.getParameter(gl.DEPTH_WRITEMASK);
   const old=[gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(k=>gl.getParameter(k));
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.useProgram(p.p);gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.uniform1i(uSheet,10);gl.uniform2f(uSurface,draw.w,draw.h);gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,draw.count);gl.bindVertexArray(null);
   gl.blendFuncSeparate(...old);gl.depthMask(mask);
   if(depth)gl.enable(gl.DEPTH_TEST);if(cull)gl.enable(gl.CULL_FACE);if(!blend)gl.disable(gl.BLEND);
  }
 };
}
