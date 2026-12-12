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
 uniform vec3 eye;uniform vec2 viewAngles,optics;
vec3 toEye(vec3 world){
 vec3 p=world-eye;
 float s=sin(viewAngles.x),c=cos(viewAngles.x),v=sin(viewAngles.y),w=cos(viewAngles.y);
 vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
 return vec3(q.x,w*q.y+v*q.z,-v*q.y+w*q.z);
}

 void main(){
  point=center+bodyAxes*pos*radius;vec3 q=toEye(point);
  gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);
  rest=pos;n=bodyAxes*normal;albedo=color;
 }