export function createVisorBoot(gl,program,art){
 const p0=program(`#version 300 es
 layout(location=0) in vec2 px;
 layout(location=1) in vec2 local;
 layout(location=2) in vec3 staging;
 uniform vec2 viewport;
 out vec2 q;
 out vec3 cue;
 void main(){
  vec2 v=vec2(2.*px.x/viewport.x-1.,1.-2.*px.y/viewport.y);
  // Curved reflective visor plane: edge rays run over a more distant part
  // of the optics. No screen-sized translucent polygon is submitted.
  float curve=.035*v.x*v.x+.012*v.y*v.y;
  vec2 bent=v+vec2(v.x*.019*v.y*v.y,v.y*.015*v.x*v.x);
  gl_Position=vec4(bent,0.,1.+curve);
  q=local;cue=staging;
 }`,`#version 300 es
 precision highp float;
 in vec2 q;
 in vec3 cue;
 uniform float progress;
 out vec4 color;
 void main(){
  float traveled=(progress-cue.x)/cue.y;
  if(traveled<0.||q.x>traveled+.07)discard;
  float tip=1.-smoothstep(.025,.29,abs(traveled-q.x));
  float taper=1.-smoothstep(cue.z>1.5?3.8:2.0,cue.z>1.5?4.7:3.6,traveled);
  float edge=abs(q.y);
  if(cue.z>2.5){
   float tail=exp(-8.*max(0.,traveled-q.x));
   float center=1.-smoothstep(.14,.46,edge);
   float wing=1.-smoothstep(.42,1.,edge);
   vec3 scanTint=mix(vec3(.19,.49,.98),vec3(.76,1.,.99),center);
   color=vec4(scanTint,(.62*center+.25*wing)*max(tail,tip*.46));
   return;
  }
  float light=(1.-smoothstep(.13,.62,edge))*(.51+tip*.51);
  float halo=(1.-smoothstep(.43,1.,edge))*(.18+tip*.24);
  vec3 tint=mix(vec3(.42,.94,1.),vec3(.79,1.,1.),tip);
  color=vec4(tint,(light+halo)*taper);
 }`);
 const p=p0.p??p0,vao=gl.createVertexArray(),buf=gl.createBuffer();
 const vp=gl.getUniformLocation(p,'viewport'),progress=gl.getUniformLocation(p,'progress');
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 for(const [i,sz,offset] of [[0,2,0],[1,2,8],[2,3,16]]){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,sz,gl.FLOAT,false,28,offset);
 }
 gl.bindVertexArray(null);
 let shape=null,count=0;
 return (phase,{width,height,safe},panels)=>{
  const key=JSON.stringify([width,height,safe,panels]);
  if(!art.bootReuse(shape===key,shape!==null)){
   const mesh=art.boot(width,height,safe,panels);
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
   count=mesh.length/7;shape=key;
  }
  if(!count)return false;
  gl.useProgram(p);gl.uniform2f(vp,width,height);gl.uniform1f(progress,art.progress(phase));
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,count);
  gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  return true;
 };
}
