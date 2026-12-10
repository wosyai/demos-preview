#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 inputColor;
layout(location=2) in vec2 inputMaterial;
uniform vec3 eye;
uniform vec2 viewAngles;
uniform vec2 rasterSize;
uniform float viewField;
uniform vec2 depthClip;
out vec3 color;
out vec2 material;
out vec3 world;
void main(){
 vec3 p=position-eye;
 float s=sin(viewAngles.x), c=cos(viewAngles.x), v=sin(viewAngles.y), w=cos(viewAngles.y);
 vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
 vec3 a=vec3(q.x,w*q.y+v*q.z,-v*q.y+w*q.z);
 vec2 optics=vec2(1.0/viewField, rasterSize.x/rasterSize.y/viewField);
 gl_Position=vec4(a.xy*optics,-depthClip.x*a.z-depthClip.y,-a.z);
 color=inputColor;material=inputMaterial;world=position;
}
