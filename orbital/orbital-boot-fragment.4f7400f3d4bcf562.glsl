#version 300 es
 precision highp float;
 in vec2 q;
 in vec3 cue;
 uniform float progress;
 out vec4 color;
 void main(){
  float traveled=(progress-cue.x)/cue.y;
  if(traveled<0.||q.x>traveled+.07)discard;
  float tip=1.-smoothstep(.025,.29,abs(traveled-q.x));
  float taper=1.-smoothstep(cue.z>1.5?3.8:2.0,cue.z>1.5?4.7:3.6,traveled);
  float edge=abs(q.y);
  if(cue.z>2.5){
   float tail=exp(-8.*max(0.,traveled-q.x));
   float center=1.-smoothstep(.14,.46,edge);
   float wing=1.-smoothstep(.42,1.,edge);
   vec3 scanTint=mix(vec3(.19,.49,.98),vec3(.76,1.,.99),center);
   color=vec4(scanTint,(.62*center+.25*wing)*max(tail,tip*.46));
   return;
  }
  float light=(1.-smoothstep(.13,.62,edge))*(.51+tip*.51);
  float halo=(1.-smoothstep(.43,1.,edge))*(.18+tip*.24);
  vec3 tint=mix(vec3(.42,.94,1.),vec3(.79,1.,1.),tip);
  color=vec4(tint,(light+halo)*taper);
 }