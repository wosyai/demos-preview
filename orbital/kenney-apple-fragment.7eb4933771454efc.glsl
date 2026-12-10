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
   float rim=1.-abs(dot(n,normalize(eye-surfacePoint)));
   vec3 blue=vec3(.28,.79,1.0)*(.86+.09*rim*rim+.05*clamp(dot(lit,vec3(.2126,.7152,.0722)),0.,1.))
;
   color=vec4(reachable?blue:lit,1.);
 }