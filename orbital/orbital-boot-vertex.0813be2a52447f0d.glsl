#version 300 es
 layout(location=0) in vec2 px;
 layout(location=1) in vec2 local;
 layout(location=2) in vec3 staging;
 uniform vec2 viewport;
 out vec2 q;
 out vec3 cue;
 void main(){
  vec2 v=vec2(2.*px.x/viewport.x-1.,1.-2.*px.y/viewport.y);
  // Curved reflective visor plane: edge rays run over a more distant part
  // of the optics. No screen-sized translucent polygon is submitted.
  float curve=.035*v.x*v.x+.012*v.y*v.y;
  vec2 bent=v+vec2(v.x*.019*v.y*v.y,v.y*.015*v.x*v.x);
  gl_Position=vec4(bent,0.,1.+curve);
  q=local;cue=staging;
 }