#version 300 es
 uniform bool detached;
 uniform vec2 viewport;
 uniform vec4 zones[6];
 uniform vec4 texCoords[6];
 uniform float motion[6];
 out vec2 uv;
 out vec2 q;
 flat out int item;
 flat out float phase;
 void main(){
  const vec2 corners[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,0),vec2(1,1),vec2(0,1));
  int ID=gl_VertexID/36,seg=(gl_VertexID%36)/6;
  vec2 c=corners[gl_VertexID%6];
  vec2 st=vec2((float(seg)+c.x)/6.,c.y);
  vec4 r=zones[ID];vec2 px=r.xy+r.zw*st;
  vec2 p=vec2(2.*px.x/viewport.x-1.,1.-2.*px.y/viewport.y);
  float deep=1.;
  // Whole equipment cursor is unwarped; text zones are actual bowed surfaces
  // in visor space. Keep the small curvature readable on the 390px layout.
  if(ID<3&&!detached){
    // Curved virtual surface within the helmet. Perspective remains after the
    // divide, rather than canceling the same weight on x/y and w.
    vec2 local=st-.5;
    float bend=.057*local.x*local.x+.020*local.y*local.y;
    vec2 panelCenter=vec2(2.*(r.x+r.z*.5)/viewport.x-1.,1.-2.*(r.y+r.w*.5)/viewport.y);
    p+=panelCenter*bend;
    p.y+=local.x*local.x*.032*(ID==1?1.:-1.);
    deep=1.+bend;
  }
  gl_Position=vec4(p,0.,deep);
  uv=mix(texCoords[ID].xy,texCoords[ID].zw,st);
  q=st;item=ID;phase=motion[ID];
 }