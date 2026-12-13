#version 300 es
 layout(location=0)in vec3 pos;
 layout(location=1)in vec3 normal;
 layout(location=2)in vec3 color;
 uniform vec3 center;
 uniform mat3 bodyAxes;
 uniform float radius;
 uniform vec2 depthClip;
 out vec3 n;
 out vec3 albedo;
 out vec3 point;
 {{orbital:0}}
 void main(){
  point=center+bodyAxes*pos*radius;vec3 q=toEye(point);
  gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);
  n=bodyAxes*normal;albedo=color;
 }