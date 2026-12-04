#version 300 es
 uniform vec3 knots[20];
 uniform vec2 depthClip;
 uniform vec2 rasterSize;
 uniform float strength;
 uniform float width;
 flat out int spark;
 {{orbital:0}}
 vec4 project(vec3 w) {
  vec3 q=toEye(w);
  return vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);
 }
 void main(){
  int i=gl_VertexID/6,k=gl_VertexID%6;
  spark=i<12?0:1;
  int a=i<6?i:(i<12?i+1:(i<14?i+2:i+3));
  vec4 l=project(knots[a]),r=project(knots[a+1]);
  float side=(k==2||k==4||k==5)?1.:-1.;
  vec4 q=(k==1||k==3||k==4)?r:l;
  if(min(l.w,r.w)<.025){gl_Position=vec4(0.,0.,2.,1.);return;}
  vec2 delta=(r.xy/r.w-l.xy/l.w)*rasterSize;
  vec2 n=vec2(-delta.y,delta.x)/max(length(delta),.001);
  vec2 along=delta/max(length(delta),.001);
  float w=width*(spark==1?.74:1.)*(.88+.12*strength);
  bool right=k==1||k==3||k==4;
  q.xy+=(n*side+along*(right?.55:-.55))*w*q.w*2./rasterSize;
  gl_Position=q;
 }