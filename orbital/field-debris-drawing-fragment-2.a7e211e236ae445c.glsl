#version 300 es
 precision highp float;
 in vec3 n;
 in vec3 albedo;
 in vec3 point;
 uniform vec3 eye;
 uniform bool reachable;
 uniform vec3 sun;
 out vec4 color;
 void main(){vec3 u=normalize(n);vec3 lit=albedo*(.28+.57*max(0.,dot(u,sun))+.15*max(0.,-u.y));
 float rim=pow(1.-abs(dot(u,normalize(eye-point))),3.);
 vec3 blue=mix(lit,vec3(.055,.48,.81),.62)+vec3(.11,.48,.58)*(.25+.72*rim);
 color=vec4(reachable?blue:lit,1.);}