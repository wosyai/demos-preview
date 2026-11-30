export async function bindContactLayout(engine,bytes,sink){
 let rows,policy;
 const decode=new TextDecoder();
 const {instance}=await WebAssembly.instantiate(bytes,{contact_engine:engine,contact_scene:{
  field(i,lane){return Number(rows[i]?.[lane]??0);},
 },wasi_snapshot_preview1:{proc_exit(code){throw Error("Contact presentation exited: "+code);}},contact_view:{
  quad:sink.quad,
  copy(i,lane,pointer,length){
   sink.text(i,lane,decode.decode(new Uint8Array(policy.memory.buffer,pointer,length)));
  },
  number(i,value){sink.text(i,1,String(value));},
 }});
 policy=instance.exports;policy._start();
 return (source,w,h,scan,cargoScan)=>{
  rows=source;
  return policy.contact_layout(rows.length,scan,cargoScan,w,h);
 };
}

export async function createContactInk(gl,program,engine,bytes,{canvasFactory=()=>document.createElement("canvas")}={}){
 const sheet=canvasFactory(),ctx=sheet.getContext("2d");
 if(!ctx)throw Error("Contact text surface unavailable");
 const width=256,height=512,rowHeight=55,maxSlots=7;
 sheet.width=width;sheet.height=height;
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
 const vao=gl.createVertexArray(),vbo=gl.createBuffer(),tex=gl.createTexture(),verts=new Float32Array(maxSlots*2*6*4);
 const uSurface=gl.getUniformLocation(p.p,"surface"),uSheet=gl.getUniformLocation(p.p,"sheet");
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,verts.byteLength,gl.DYNAMIC_DRAW);
 gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(0);gl.bindVertexArray(null);
 gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const name of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,name,gl.LINEAR);
 for(const name of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,name,gl.CLAMP_TO_EDGE);
 let size=[1,1],count=0,cursor=0;
 const line=new Array(maxSlots).fill(""),detail=new Array(maxSlots).fill("");
 function drawMarker(x,focus){
  ctx.save();ctx.translate(x,12);ctx.shadowColor="rgba(142,255,222,.72)";ctx.shadowBlur=focus?6:4;
  ctx.strokeStyle=focus?"#d8fff2":"#7acbbd";ctx.lineWidth=focus?1.4:1.1;
  ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(5,0);ctx.lineTo(0,5);ctx.lineTo(-5,0);ctx.closePath();ctx.stroke();
  if(focus){ctx.fillStyle="#a0ffe1";ctx.fillRect(-1,-1,2,2);}
  ctx.restore();
 }
 function upload(){
  ctx.clearRect(0,0,width,height);
  drawMarker(12,false);drawMarker(37,true);
  for(let i=0;i<maxSlots;i++){
   if(!line[i])continue;
   const y=29+i*rowHeight;
   ctx.beginPath();ctx.moveTo(3,y+9);ctx.lineTo(13,y+1);ctx.lineTo(255,y+1);ctx.lineTo(255,y+44);ctx.lineTo(243,y+53);ctx.lineTo(3,y+53);ctx.closePath();
   ctx.fillStyle="rgba(2,32,40,.86)";ctx.fill();
   ctx.strokeStyle="rgba(133,246,220,.74)";ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(3,y+25);ctx.lineTo(3,y+9);ctx.lineTo(13,y+1);ctx.lineTo(70,y+1);ctx.stroke();
   ctx.fillStyle="#d6fff7";ctx.font="730 17px system-ui, sans-serif";ctx.fillText(line[i],12,y+23,230);
   ctx.fillStyle="#9de3dd";ctx.font="620 14px ui-monospace, monospace";ctx.fillText(detail[i],12,y+43,229);
  }
  line.fill("");detail.fill("");
  gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
 }
 function quad(rect,rectUv){
  const [x,y,w,h]=rect,[u,v,uw,vh]=rectUv;
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   verts.set([x+w*a,y+h*b,(u+uw*a)/width,(v+vh*b)/height],cursor*4);cursor++;
  }
 }
 const contactPacket=await bindContactLayout(engine,bytes,{
  quad(i,focus,hide,label,x,y,bx,by,bw,bh){
   const n=focus?24:18;
   if(!hide)quad([x-n*.5,y-n*.5,n,n],[focus?25:0,0,24,24]);
   if(label)quad([bx,by,bw,bh],[0,29+i*rowHeight,256,54]);
  },
  text(i,lane,value){if(lane===0)line[i]+=value;else detail[i]+=value;},
 });
 return {
  prepare(rows,w,h,scan,cargoScan){
   cursor=0;
   const dirty=contactPacket(rows,w,h,scan,cargoScan);
   if(!dirty)return false;
   if(dirty&2)upload();
   count=cursor;size[0]=w;size[1]=h;
   if(count){
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,verts.subarray(0,count*4));
   }
   return true;
  },
  render(){
   if(!count)return;
   const depth=gl.isEnabled(gl.DEPTH_TEST),cull=gl.isEnabled(gl.CULL_FACE),blend=gl.isEnabled(gl.BLEND),mask=gl.getParameter(gl.DEPTH_WRITEMASK);
   const old=[gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(k=>gl.getParameter(k));
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.useProgram(p.p);gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.uniform1i(uSheet,10);gl.uniform2f(uSurface,...size);gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,count);gl.bindVertexArray(null);
   gl.blendFuncSeparate(...old);gl.depthMask(mask);
   if(depth)gl.enable(gl.DEPTH_TEST);if(cull)gl.enable(gl.CULL_FACE);if(!blend)gl.disable(gl.BLEND);
  }
 };
}
