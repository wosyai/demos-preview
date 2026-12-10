#version 300 es
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;
 uniform vec3 center,halfExtent;uniform vec2 depthClip;
 out vec3 n,q,local;
 uniform vec3 eye;uniform vec2 viewAngles,optics;
vec3 toEye(vec3 world){
 vec3 p=world-eye;
 float s=sin(viewAngles.x),c=cos(viewAngles.x),v=sin(viewAngles.y),w=cos(viewAngles.y);
 vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
 return vec3(q.x,w*q.y+v*q.z,-v*q.y+w*q.z);
}

 void main(){n=normal;local=pos;q=center+pos*halfExtent;vec3 a=toEye(q);
 gl_Position=vec4(a.x*optics.x,a.y*optics.y,-depthClip.x*a.z-depthClip.y,-a.z);}