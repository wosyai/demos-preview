#version 300 es
layout(location=0) in vec3 pos;

const vec3 sunDir=vec3(0.4817131,0.3512492,0.8028552);
vec3 lightClip(vec3 p){
 vec3 q=p-vec3(0.0000000,0.3000000,-5.0000000);
 return vec3(dot(q,vec3(0.8574929,0.0000000,-0.5144958))/6.4000000,
             dot(q,vec3(-0.1807162,0.9362820,-0.3011937))/6.4000000,
            -dot(q,sunDir)/14.0000000);
}



void main(){gl_Position=vec4(lightClip(pos),1.);}
