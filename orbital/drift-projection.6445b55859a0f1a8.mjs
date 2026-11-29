// Presentation only: Wosy supplies velocity, first contact and visible horizon.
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
 return function draw(bind,clip,state,signedHorizon,rasterScale,tracked=false){
  if(!Number.isFinite(signedHorizon)||signedHorizon===0)return;
  const horizon=Math.abs(signedHorizon);
  const distance=Math.hypot(state[5],state[6],state[7])*horizon;
  const count=distance<.31?0:Math.min(12,Math.max(0,Math.floor((horizon-.075)/.25)));
  const contact=signedHorizon<0;
  if(!(count||contact))return;
  bind(o);
  gl.uniform2fv(o.depthClip,clip);gl.uniform3f(o.origin,state[0],state[1],state[2]);
  gl.uniform3f(o.drift,state[5],state[6],state[7]);
  gl.uniform1f(o.horizon,horizon);gl.uniform1f(o.dotCount,count);gl.uniform1f(o.raster,rasterScale);
  gl.uniform1i(o.contact,Number(contact));
  gl.uniform3f(o.tint,tracked?1.:.48,tracked?.74:.90,tracked?.38:1.);
  gl.bindVertexArray(vao);gl.depthMask(false);gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.POINTS,0,count+Number(contact));
  gl.disable(gl.BLEND);gl.depthMask(true);gl.bindVertexArray(null);
 };
}

// Inputs are the existing Wosy view packet and actual rendered object positions.
export function watchedTrajectory(camera,candidates,visible) {
 let best=null,bestScore=.13;
 for(const item of candidates) {
  if(!item||Math.hypot(...item.velocity)<.07)continue;
  const x=item.center[0]-camera.eye[0],y=item.center[1]-camera.eye[1],z=item.center[2]-camera.eye[2];
  const [a,b,c,d]=camera.basis,[r,s]=camera.roll;
  const qx=a*x+b*z,qz=-b*x+a*z;
  const ty=c*y+d*qz,tz=-d*y+c*qz;
  if(tz>=-.30||tz< -40)continue;
  const score=Math.hypot((r*qx+s*ty)*camera.optics[0]/tz,(-s*qx+r*ty)*camera.optics[1]/tz);
  if(score<bestScore&&visible(item.center)){best=item;bestScore=score;}
 }
 return best;
}
