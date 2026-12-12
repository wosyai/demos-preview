#version 300 es
 precision highp float;
 in vec3 n;
 in vec3 rest;
 in vec3 albedo;
 in vec3 point;
 uniform vec3 eye;
 uniform bool reachable;
 uniform vec3 sun;
 out vec4 color;
 void main(){vec3 u=normalize(n);vec3 lit=albedo*(.28+.57*max(0.,dot(u,sun))+.15*max(0.,-u.y));
 // Rolled stock and exposed fasteners rotate with the physical frame.
 vec3 c=rest*vec3(11.,15.,17.);
 float visible=1.-smoothstep(.12,.48,length(fwidth(c)));
 vec3 slots=abs(fract(c)-.5);
 float groove=smoothstep(.41,.49,min(slots.x+slots.y,min(slots.y+slots.z,slots.z+slots.x)));
 float hairline=sin(dot(c,vec3(1.,12.,.6)));
 float shine=pow(max(0.,dot(reflect(-sun,u),normalize(eye-point))),19.);
 lit*=1.+visible*(.05*hairline-.14*groove);
 lit+=vec3(.21,.20,.19)*shine;
 float rim=1.-abs(dot(u,normalize(eye-point)));
 vec3 blue=mix(lit,vec3(.29,.82,1.),.68+.20*rim);
 color=vec4(reachable?blue:lit,1.);}