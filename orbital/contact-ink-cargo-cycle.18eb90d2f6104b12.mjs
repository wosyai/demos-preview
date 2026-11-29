// The game decides presence, focus, distance and real group membership;
// this adapter only draws returned contacts into the same WebGL scene.
export const contactName=id=>({
 1:"KESTREL",2:"COOLING DATACENTER",3:"RELAY DATACENTER",4:"POWER DATACENTER",
 10:"APPLE",11:"COOLANT CARTRIDGE",12:"REPLACEMENT DISH",13:"KEYBOARD",101:"REFRIGERATOR",102:"TOASTER",103:"KEYBOARD",
 104:"DESK CHAIR",105:"SATELLITE DISH",106:"GENERATOR",107:"TEDDY BEAR"
})[id]??"DRIFTING OBJECT";
const formatDistance=m=>m>=1000?(m/1000).toFixed(m<10000?1:0)+" km":Math.round(m)+" m";
const sat=(x,a,b)=>Math.max(a,Math.min(b,x));
export function contactPlacements(rows,width,height){
 const occupied=[],out=[];
 const clash=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
 for(const row of rows.slice().sort((a,b)=>b[4]-a[4] || Math.hypot(a[1],a[2])-Math.hypot(b[1],b[2]))){
  const [id,x0,y0,d,classId,slot,peer,groupId,hideMark=false]=row;
  if(classId<1||!Number.isFinite(x0+y0+d)||d<0||Math.abs(x0)>1||Math.abs(y0)>1)continue;
  const x=width*(.5+.5*x0),y=height*(.5-.5*y0);
  const group=peer>0&&rows.some(other=>other[5]===peer&&other[4]>0);
  const w=Math.min(width-26,width<450?146:181),h=34;
  const bx=sat(x+11,9,width-w-9),by=sat(y-18,10,height-h-10);
  const rect=[bx,by,w,h],label=classId>=2&&!occupied.some(prior=>clash(prior,rect));
  if(label)occupied.push(rect);
  out.push({id,x,y,focus:classId>=2,rect,label,line:label?contactName(id):"",hideMark,detail:label?(group?([null,"KESTREL DRIFT","COOLING DRIFT","RELAY DRIFT","POWER DRIFT"][groupId]??"DRIFT GROUP")+" · ":"")+formatDistance(d):"",slot});
 }
 return out;
}
export function createContactInk(gl,program,{canvasFactory=()=>document.createElement("canvas")}={}){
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
 let memo="",position="",size=[1,1],count=0;
 function drawMarker(x,focus){
  ctx.save();ctx.translate(x,12);ctx.shadowColor="rgba(142,255,222,.72)";ctx.shadowBlur=focus?6:4;
  ctx.strokeStyle=focus?"#d8fff2":"#7acbbd";ctx.lineWidth=focus?1.4:1.1;
  ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(5,0);ctx.lineTo(0,5);ctx.lineTo(-5,0);ctx.closePath();ctx.stroke();
  if(focus){ctx.fillStyle="#a0ffe1";ctx.fillRect(-1,-1,2,2);}
  ctx.restore();
 }
 function upload(items){
  const k=JSON.stringify(items.map(({id,slot,focus,line,detail})=>[id,slot,focus,line,detail]));
  if(k===memo)return;
  memo=k;ctx.clearRect(0,0,width,height);
  drawMarker(12,false);drawMarker(37,true);
  items.forEach(({label,line,detail},i)=>{
   if(!label)return;
   const y=29+i*rowHeight;
   ctx.beginPath();ctx.moveTo(3,y+9);ctx.lineTo(13,y+1);ctx.lineTo(255,y+1);ctx.lineTo(255,y+44);ctx.lineTo(243,y+53);ctx.lineTo(3,y+53);ctx.closePath();
   ctx.fillStyle="rgba(2,32,40,.86)";ctx.fill();
   ctx.strokeStyle="rgba(133,246,220,.74)";ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(3,y+25);ctx.lineTo(3,y+9);ctx.lineTo(13,y+1);ctx.lineTo(70,y+1);ctx.stroke();
   ctx.fillStyle="#d6fff7";ctx.font="730 17px system-ui, sans-serif";ctx.fillText(line,12,y+23,230);
   ctx.fillStyle="#9de3dd";ctx.font="620 14px ui-monospace, monospace";ctx.fillText(detail,12,y+43,229);
  });
  gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
 }
 function quad(rect,rectUv){
  const [x,y,w,h]=rect,[u,v,uw,vh]=rectUv;
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   verts.set([x+w*a,y+h*b,(u+uw*a)/width,(v+vh*b)/height],count*4);count++;
  }
 }
 return {
  prepare(rows,w,h){
   const items=contactPlacements(rows,w,h).slice(0,maxSlots);
   const pos=JSON.stringify([w,h,items]);
   if(pos===position)return false;
   position=pos;count=0;
   if(!items.length)return true;
   size=[w,h];upload(items);
   items.forEach((item,i)=>{
    const n=item.focus?24:18;
    if(!item.hideMark)quad([item.x-n*.5,item.y-n*.5,n,n],[item.focus?25:0,0,24,24]);
    if(item.label)quad(item.rect,[0,29+i*rowHeight,256,54]);
   });
   gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,verts.subarray(0,count*4));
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
