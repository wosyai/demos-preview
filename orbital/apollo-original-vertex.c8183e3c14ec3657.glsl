#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 jointsWire;
layout(location=4) in vec4 weights;
layout(location=5) in vec4 bakedColor;
uniform bool baked;
uniform vec2 activeGrip;
uniform highp uvec3 leftPressureGlove;
uniform highp uvec3 rightPressureGlove;
out float gripBacking;
float glove(uvec3 mask,uint joint){
 return float((mask[joint >> 5u] >> (joint & 31u)) & 1u);
}
float engaged(uint joint){
 return activeGrip.x*glove(leftPressureGlove,joint)+activeGrip.y*glove(rightPressureGlove,joint);
}
uniform vec4 baseColor;
flat out vec4 surfaceColor;
layout(std140) uniform ApolloJoints { mat4 bones[89]; };
uniform vec3 eye;
uniform vec4 basis;
uniform vec2 optics;
uniform vec2 roll;
uniform vec2 depthClip;
out vec2 tex;
out vec3 n;
out vec3 world;
out vec3 surfacePoint;
out vec3 textileNormal;
void main(){
 uvec4 joints=uvec4(jointsWire);
 mat4 skin=baked?bones[joints.x]:(weights.x*bones[joints.x]+weights.y*bones[joints.y]+weights.z*bones[joints.z]+weights.w*bones[joints.w]);
 gripBacking=0.;
 if(!baked && (activeGrip.x+activeGrip.y)>0.)
   gripBacking=weights.x*engaged(joints.x)+weights.y*engaged(joints.y)+weights.z*engaged(joints.z)+weights.w*engaged(joints.w);
 world=(skin*vec4(pos,1.)).xyz;
 vec3 p=world-eye;
 vec3 q=vec3(basis.x*p.x+basis.y*p.z,p.y,-basis.y*p.x+basis.x*p.z);
 vec3 a=vec3(q.x,basis.z*q.y+basis.w*q.z,-basis.w*q.y+basis.z*q.z);
 gl_Position=vec4((roll.x*a.x+roll.y*a.y)*optics.x,(-roll.y*a.x+roll.x*a.y)*optics.y,-depthClip.x*a.z-depthClip.y,-a.z);
 tex=uv;n=mat3(skin)*normal;surfacePoint=pos;textileNormal=normal;surfaceColor=baked?bakedColor:baseColor;
}