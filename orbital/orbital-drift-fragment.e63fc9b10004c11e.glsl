#version 300 es
precision mediump float;
in mediump float ink;
in mediump vec3 hue;
flat in mediump int impact;
out vec4 pixel;
void main(){
 float r=length(gl_PointCoord-vec2(.5))*2.;
 if(impact==1){
  float ring=smoothstep(.38,.54,r)*(1.-smoothstep(.64,.92,r));
  float center=(1.-smoothstep(.11,.29,r))*.65;
  pixel=vec4(hue,(ring+center)*.93);
 }else{
  float core=1.-smoothstep(.30,.56,r);
  float edge=1.-smoothstep(.54,.84,r);
  vec3 color=mix(vec3(.016,.033,.045),mix(hue,vec3(1.),.42*core),core);
  pixel=vec4(color,max(core*.98,edge*.78)*ink);
 }
}