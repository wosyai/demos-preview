#version 300 es
 layout(location=0)in vec3 pos;
 layout(location=1)in vec3 n;
 layout(location=2)in vec2 uv;
 uniform vec3 center;
 uniform vec2 spin;
 uniform mat3 worldBasis;
 uniform bool rigid;
 uniform vec2 depthClip;
 out vec3 normal;
 out vec3 surfacePoint;
 out vec2 st;
 {{orbital:0}}
 vec3 turn(vec3 q){if(rigid)return worldBasis*q;vec3 axis=normalize(vec3(.46,.83,-.31));return q*spin.x+cross(axis,q)*spin.y+axis*dot(axis,q)*(1.-spin.x);}
 void main(){surfacePoint=center+turn(pos);vec3 q=toEye(surfacePoint);gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);normal=turn(n);st=uv;}