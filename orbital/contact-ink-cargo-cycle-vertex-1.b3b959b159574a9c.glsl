#version 300 es
 layout(location=0) in vec4 xyuv;
 uniform vec2 surface;
 out vec2 st;
 void main(){
  gl_Position=vec4(2.*xyuv.x/surface.x-1.,1.-2.*xyuv.y/surface.y,0.,1.);
  st=xyuv.zw;
 }