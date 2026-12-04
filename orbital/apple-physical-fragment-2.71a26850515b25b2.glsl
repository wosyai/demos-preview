#version 300 es
 precision highp float;
 in vec3 normal;
 in vec3 surfacePoint;
 uniform vec3 eye;
 uniform bool reachable;
 in vec2 st;
 uniform vec3 sun;
 uniform vec4 shade;
 uniform sampler2D map;
 uniform bool painted;
 out vec4 color;
 void main(){
   vec3 albedo=shade.rgb*(painted?texture(map,st).rgb:vec3(1.));
   vec3 n=normalize(normal), lit=albedo*(.55+.45*max(0.,dot(n,sun)));
   float glass=pow(1.-abs(dot(n,normalize(eye-surfacePoint))),3.);
   vec3 blue=mix(lit,vec3(.05,.49,.82),.62)+vec3(.11,.48,.58)*(.25+.72*glass);
   color=vec4(reachable?blue:lit,1.);
 }