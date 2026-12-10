#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 atlasUv;
layout(location=3) in vec4 joints;
layout(location=4) in vec4 weights;
layout(location=5) in vec4 tint;
layout(location=6) in float helmet;
layout(std140) uniform ApolloJoints { mat4 skin[89]; };
uniform vec3 eye;
uniform vec3 cameraRight;
uniform vec3 cameraUp;
uniform vec3 cameraForward;
uniform vec2 optics;
uniform vec2 depthClip;
out vec3 shadeNormal;
out vec2 uv;
out vec4 surfaceTint;
flat out float helmetShell;
void main(){
 ivec4 j=ivec4(joints);
 mat4 pose=skin[j.x]*weights.x+skin[j.y]*weights.y+skin[j.z]*weights.z+skin[j.w]*weights.w;
 vec3 point=(pose*vec4(position,1.0)).xyz-eye;
 float z=dot(point,cameraForward);
 gl_Position=vec4(dot(point,cameraRight)*optics.x,dot(point,cameraUp)*optics.y,z*depthClip.x-depthClip.y,z);
 shadeNormal=normalize(mat3(pose)*normal);
 uv=atlasUv;
 surfaceTint=tint;
 helmetShell=helmet;
}
