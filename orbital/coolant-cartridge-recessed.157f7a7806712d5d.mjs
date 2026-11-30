import {interactionMix} from './cargo-interaction-mix.d4b7dc37674dc5b1.mjs';
// Mesh only: actual dimensions, possession, placement and hit tests are Wosy.
export function initCartridgeArt(gl,program,view,mesh){
 const verts=mesh.cartridge,vao=gl.createVertexArray(),vbo=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
 for(let n=0;n<3;n++){gl.vertexAttribPointer(n,3,gl.FLOAT,false,40,12*n);gl.enableVertexAttribArray(n);}
 gl.vertexAttribPointer(3,1,gl.FLOAT,false,40,36);gl.enableVertexAttribArray(3);
 gl.bindVertexArray(null);
 const p=program(`#version 300 es
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;layout(location=2)in vec3 metalColor;layout(location=3)in float glass;
 uniform vec3 center;uniform vec3 dimensions;uniform vec2 turn;uniform vec2 depthClip;
 out vec3 norm;out vec3 albedo;out vec3 point;out vec2 windowLocal;flat out float windowFace;
 ${view}
 vec3 yaw(vec3 q){return vec3(turn.x*q.x+turn.y*q.z,q.y,-turn.y*q.x+turn.x*q.z);}
 void main(){point=center+yaw(pos*dimensions);norm=normalize(yaw(normal/dimensions));albedo=metalColor;windowLocal=pos.xy;windowFace=glass;
 vec3 q=toEye(point);gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);}
 `,`#version 300 es
 precision highp float;
 in vec3 norm;in vec3 albedo;in vec3 point;uniform vec3 eye;uniform vec3 sun;uniform float reachable,fillLevel;
 in vec2 windowLocal;flat in float windowFace;
 out vec4 color;
 vec3 interactionLight(vec3 lit,vec3 n,vec3 v){
  float rim=1.-abs(dot(n,v));
  return ${interactionMix};
 }
 void main(){
 vec3 n=normalize(norm),v=normalize(eye-point),l=normalize(sun),h=normalize(l+v);
 if(windowFace>.5){
   // Light enters the sealed local reservoir; level and meniscus move in
   // cartridge coordinates behind its physical bezel at every pose.
   float ly=windowLocal.y;
   float line=mix(-.552,.552,clamp(fillLevel,0.,1.));
   float ea=max(fwidth(ly),.006), wet=(1.-smoothstep(line-ea,line+ea,ly))*step(.001,fillLevel);
   float meniscus=(1.-smoothstep(.006,.014+ea,abs(ly-line)))*step(.001,fillLevel);
   float bevel=smoothstep(.44,.552,length(windowLocal));
   vec3 fluid=mix(vec3(.058,.108,.123),vec3(.12,.73,.46),wet);
   fluid+=vec3(.68,.99,.59)*meniscus*.62;
   fluid*=1.-bevel*.30;
   float sheen=pow(1.-abs(dot(v,n)),3.)*.2+pow(max(0.,dot(n,h)),42.)*.26;
   vec3 lit=fluid+vec3(.46,.72,.77)*sheen;
   color=vec4(reachable>.5?interactionLight(lit,n,v):lit,1.);return;
 }
 float diffuse=max(0.,dot(n,l)),specular=pow(max(0.,dot(n,h)),28.),fresnel=pow(1.-max(0.,dot(n,v)),3.);
 vec3 alloy=albedo*(.29+.57*diffuse)+vec3(.67,.79,.86)*(.56*specular+.13*fresnel);
 // The physical metal shares the ordinary reachable interaction material.
 color=vec4(reachable>.5?interactionLight(alloy,n,v):alloy,1.);
 }`);
 const u=name=>gl.getUniformLocation(p.p,name);
 const center=u("center"),size=u("dimensions"),yaw=u("turn"),sun=u("sun"),useLight=u("reachable"),fill=u("fillLevel");
 return (bind,clip,light,position,half,heading,reachable,level)=>{
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(center,position);gl.uniform3fv(size,half);
  gl.uniform2fv(yaw,mesh.rotation(heading));gl.uniform3fv(sun,light);gl.uniform1f(useLight,reachable?1:0);gl.uniform1f(fill,level);
  gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,verts.length/10);
 };
}
