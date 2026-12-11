#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 inputColor;
layout(location=2) in vec2 inputMaterial;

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

uniform vec2 depthClip;
out vec3 color;
out vec2 material;
out vec3 world;
void main(){
 vec3 p=toEye(position);
 gl_Position=vec4(p.xy*optics,-depthClip.x*p.z-depthClip.y,-p.z);
 color=inputColor;material=inputMaterial;world=position;
}
