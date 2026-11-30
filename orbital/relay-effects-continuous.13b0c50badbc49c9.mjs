// Presentation packet emitted by Wosy; this adapter owns no clock or encounter rules.
const points=new Float32Array(60);
export function relaySignals(query) {
 const visible=query(11)===1;
 if(visible)for(let i=0;i<points.length;i++) points[i]=query(14+i);
 return {grab:query(0),grabSpeed:query(1),visible,gain:query(12),strength:query(13),points};
}

export function initRelaySparks(gl,program,view) {
 const p=program(`#version 300 es
 uniform vec3 knots[20];
 uniform vec2 depthClip;
 uniform vec2 rasterSize;
 uniform float strength;
 uniform float width;
 flat out int spark;
 ${view}
 vec4 project(vec3 w) {
  vec3 q=toEye(w);
  return vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);
 }
 void main(){
  int i=gl_VertexID/6,k=gl_VertexID%6;
  spark=i<12?0:1;
  int a=i<6?i:(i<12?i+1:(i<14?i+2:i+3));
  vec4 l=project(knots[a]),r=project(knots[a+1]);
  float side=(k==2||k==4||k==5)?1.:-1.;
  vec4 q=(k==1||k==3||k==4)?r:l;
  if(min(l.w,r.w)<.025){gl_Position=vec4(0.,0.,2.,1.);return;}
  vec2 delta=(r.xy/r.w-l.xy/l.w)*rasterSize;
  vec2 n=vec2(-delta.y,delta.x)/max(length(delta),.001);
  vec2 along=delta/max(length(delta),.001);
  float w=width*(spark==1?.74:1.)*(.88+.12*strength);
  bool right=k==1||k==3||k==4;
  q.xy+=(n*side+along*(right?.55:-.55))*w*q.w*2./rasterSize;
  gl_Position=q;
 }`,`#version 300 es
 precision mediump float;
 flat in int spark;
 uniform int edge;
 out vec4 color;
 void main(){
  color=edge==1?vec4(.14,.055,.016,1.):(spark==1?vec4(1.,.65,.22,1.):vec4(1.,.91,.55,1.));
 }`);
 const vao=gl.createVertexArray(),u=k=>gl.getUniformLocation(p.p,k);
 const knots=u("knots[0]"),size=u("rasterSize"),strength=u("strength"),width=u("width"),edge=u("edge");
 return (bind,clip,frame)=>{
  if(!frame?.visible)return;
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(knots,frame.points);
  gl.uniform2f(size,gl.drawingBufferWidth,gl.drawingBufferHeight);
  gl.uniform1f(strength,frame.strength);gl.bindVertexArray(vao);
  const dpr=gl.drawingBufferWidth/Math.max(1,gl.canvas.clientWidth||gl.drawingBufferWidth);
  // Keep both the dark optical boundary against Earth and a hot core against space.
  const oldDepthMask=gl.getParameter(gl.DEPTH_WRITEMASK);
  const hadCull=gl.isEnabled(gl.CULL_FACE);
  gl.depthMask(false);if(hadCull)gl.disable(gl.CULL_FACE);
  gl.uniform1i(edge,1);gl.uniform1f(width,1.55*dpr);gl.drawArrays(gl.TRIANGLES,0,96);
  gl.uniform1i(edge,0);gl.uniform1f(width,.65*dpr);gl.drawArrays(gl.TRIANGLES,0,96);
  gl.depthMask(oldDepthMask);if(hadCull)gl.enable(gl.CULL_FACE);
 };
}
