#version 300 es

uniform vec3 eye;
uniform vec4 basis;
uniform vec2 optics;
uniform vec2 roll;
vec3 toEye(vec3 p) {
  p -= eye;
  vec3 q = vec3(basis.x*p.x+basis.y*p.z,p.y,-basis.y*p.x+basis.x*p.z);
  vec3 a=vec3(q.x,basis.z*q.y+basis.w*q.z,-basis.w*q.y+basis.z*q.z);
 return vec3(roll.x*a.x+roll.y*a.y,-roll.y*a.x+roll.x*a.y,a.z);
}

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
}