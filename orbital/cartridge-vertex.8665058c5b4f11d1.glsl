#version 300 es
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;layout(location=2)in vec3 metalColor;layout(location=3)in float glass;
 uniform vec3 center;uniform vec3 dimensions;uniform vec2 turn;uniform vec2 depthClip;
 out vec3 norm;out vec3 albedo;out vec3 point;out vec2 windowLocal;flat out float windowFace;
 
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

 vec3 yaw(vec3 q){return vec3(turn.x*q.x+turn.y*q.z,q.y,-turn.y*q.x+turn.x*q.z);}
 void main(){point=center+yaw(pos*dimensions);norm=normalize(yaw(normal/dimensions));albedo=metalColor;windowLocal=pos.xy;windowFace=glass;
 vec3 q=toEye(point);gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);}
 