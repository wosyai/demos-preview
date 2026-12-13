#version 300 es
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;
 uniform vec3 center,halfExtent;uniform vec2 depthClip;
 out vec3 n,q,local;
 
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

 void main(){n=normal;local=pos;q=center+pos*halfExtent;vec3 a=toEye(q);
 gl_Position=vec4(a.x*optics.x,a.y*optics.y,-depthClip.x*a.z-depthClip.y,-a.z);}