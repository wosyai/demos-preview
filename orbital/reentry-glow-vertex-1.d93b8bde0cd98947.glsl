#version 300 es
layout(location=0) in vec4 ring;
uniform vec3 origin, axis, crossX, crossY;
uniform vec4 basis;
uniform vec2 optics,roll;
out vec3 flowUV;
void main(){
 float angle=ring.y*6.2831853;
 vec3 p=origin+axis*ring.x+ring.z*(crossX*cos(angle)+crossY*sin(angle));
 vec3 q=vec3(basis.x*p.x+basis.y*p.z,p.y,-basis.y*p.x+basis.x*p.z);
 vec3 a=vec3(q.x,basis.z*q.y+basis.w*q.z,-basis.w*q.y+basis.z*q.z);
 gl_Position=vec4((roll.x*a.x+roll.y*a.y)*optics.x,(-roll.y*a.x+roll.x*a.y)*optics.y,-1.002*a.z-.1,-a.z);
 flowUV=vec3(ring.x,ring.y,ring.w);
}