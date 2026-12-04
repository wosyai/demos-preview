// WebAssembly receives the exact frame lanes and publishes typed draw uniforms.
export async function bindDriftPolicy(engine,bytes,draw){
 let currentBind,currentClip,rasterScale;
 const {instance}=await WebAssembly.instantiate(bytes,{drift_scene:engine,drift_view:{
  draw(x,y,z,vx,vy,vz,horizon,count,contact,r,g,b,vertexCount){
   draw(currentBind,currentClip,rasterScale,x,y,z,vx,vy,vz,horizon,count,contact,r,g,b,vertexCount);
  }
 }});
 const policy=instance.exports;policy._start();
 return {
  clear:policy.drift_clear,
  step(bind,clip,raster,active,playing,station,hidden,mode,tracked,now,frame){
   currentBind=bind;currentClip=clip;rasterScale=raster;
   policy.drift_packet(active,playing,station,hidden,mode,tracked,now,frame[0],frame[1],frame[2],frame[5],frame[6],frame[7]);
  }
 };
}

export function createDriftProjection(gl,program,view){
 const {p}=program(`#version 300 es
${view}
uniform vec3 origin;
uniform vec3 drift;
uniform vec2 depthClip;
uniform float horizon;
uniform float dotCount;
uniform float raster;
uniform vec3 tint;
uniform bool contact;
out mediump float ink;
out mediump vec3 hue;
flat out mediump int impact;
void main(){
 hue=tint;
 float id=float(gl_VertexID);
 impact=contact && id>=dotCount ? 1 : 0;
 float t=impact==1?horizon:(id+1.)*.25;
 vec3 q=toEye(origin+drift*t);
 if(q.z>-.26){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;ink=0.;return;}
 gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);
 gl_PointSize=impact==1?max(6.,15.*raster):max(4.,8.0*raster);
 ink=mix(1.,.53,id/max(1.,dotCount-1.));
}`,`#version 300 es
precision mediump float;
in mediump float ink;
in mediump vec3 hue;
flat in mediump int impact;
out vec4 pixel;
void main(){
 float r=length(gl_PointCoord-vec2(.5))*2.;
 if(impact==1){
  float ring=smoothstep(.38,.54,r)*(1.-smoothstep(.64,.92,r));
  float center=(1.-smoothstep(.11,.29,r))*.65;
  pixel=vec4(hue,(ring+center)*.93);
 }else{
  float core=1.-smoothstep(.30,.56,r);
  float edge=1.-smoothstep(.54,.84,r);
  vec3 color=mix(vec3(.016,.033,.045),mix(hue,vec3(1.),.42*core),core);
  pixel=vec4(color,max(core*.98,edge*.78)*ink);
 }
}`);
 const o={p};
 for(const k of ["eye","basis","optics","roll","origin","drift","depthClip","horizon","dotCount","raster","contact","tint"])
  o[k]=gl.getUniformLocation(p,k);
 const vao=gl.createVertexArray();
 if(!vao)throw Error("Drift projection VAO unavailable");
 return function draw(bind,clip,rasterScale,x,y,z,vx,vy,vz,horizon,count,contact,r,g,b,vertexCount){
  bind(o);
  gl.uniform2fv(o.depthClip,clip);gl.uniform3f(o.origin,x,y,z);
  gl.uniform3f(o.drift,vx,vy,vz);
  gl.uniform1f(o.horizon,horizon);gl.uniform1f(o.dotCount,count);gl.uniform1f(o.raster,rasterScale);
  gl.uniform1i(o.contact,contact);
  gl.uniform3f(o.tint,r,g,b);
  gl.bindVertexArray(vao);gl.depthMask(false);gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.POINTS,0,vertexCount);
  gl.disable(gl.BLEND);gl.depthMask(true);gl.bindVertexArray(null);
 };
}
