#version 300 es
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;
 uniform vec3 center,halfExtent;uniform vec2 depthClip;
 out vec3 n,q,local;
 {{orbital:0}}
 void main(){n=normal;local=pos;q=center+pos*halfExtent;vec3 a=toEye(q);
 gl_Position=vec4(a.x*optics.x,a.y*optics.y,-depthClip.x*a.z-depthClip.y,-a.z);}