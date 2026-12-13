#version 300 es
 layout(location=0)in vec3 pos;
 layout(location=1)in vec3 normal;
 layout(location=2)in vec3 color;
 uniform vec3 center;
 uniform mat3 bodyAxes;
 uniform float radius;
 uniform vec2 depthClip;
 out vec3 n;
 out vec3 rest;
 out vec3 albedo;
 out vec3 point;
 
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

 void main(){
  point=center+bodyAxes*pos*radius;vec3 q=toEye(point);
  gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);
  rest=pos;n=bodyAxes*normal;albedo=color;
 }