#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec4 color;
layout(location=2) in vec2 mat;
layout(location=4) in vec3 openNormal;
layout(location=5) in vec3 closedNormal;
layout(location=6) in vec2 armUVLow;
out vec3 surface;
out vec3 world;
out vec2 material;
flat out int metalFinish;
flat out int cargoControlSurface;
out vec3 fittedNormal;
out vec2 armUV;

uniform vec3 eye;
uniform vec4 basis;
uniform vec2 optics;
uniform vec2 roll;
vec3 toEye(vec3 p) {
  p -= eye;
  vec3 q = vec3(basis.x*p.x+basis.y*p.z,p.y,-basis.y*p.x+basis.x*p.z);
  vec3 a=vec3(q.x,basis.z*q.y+basis.w*q.z,-basis.w*q.y+basis.z*q.z);
 return vec3(roll.x*a.x+roll.y*a.y,-roll.y*a.x+roll.x*a.y,a.z);
}


layout(location=3) in vec3 posClosed;
uniform vec4 armPose;
vec3 assetPoint(vec3 p){return armPose.w<0.?p:mix(p,posClosed,armPose.w)*.0001+armPose.xyz;}

vec3 loadNormal(float code){
 uint enc=uint(-code)-1u;
 vec2 v=vec2(float(enc/255u),float(enc%255u))/127.-1.;
 vec3 n=vec3(v,1.-abs(v.x)-abs(v.y));
 if(n.z<0.)n.xy=(1.-abs(v.yx))*sign(v.xy+1e-6);
 return normalize(n);
}
uniform vec2 depthClip;
void main(){
 vec3 actual=assetPoint(pos);
 vec3 p=toEye(actual);
 gl_Position=vec4(p.x*optics.x,p.y*optics.y,-depthClip.x*p.z-depthClip.y,-p.z);
 surface=color.rgb;world=actual;material=armPose.w<0.?mat:vec2(.92,.181);
 metalFinish=0;
 // WOSY geometry tags carry the control identity, plus its idle material.
 cargoControlSurface=0;
 if(abs(material.y-1.20)<.0001){material.y=.34;cargoControlSurface=4201;}
 else if(abs(material.y-1.21)<.0001){material.y=.71;cargoControlSurface=4201;}
 else if(abs(material.y-1.22)<.0001){material.y=.62;cargoControlSurface=4201;}
 else if(abs(material.y-1.23)<.0001){material.y=.64;cargoControlSurface=4202;}
 if(abs(material.y-0.11225000)<.00010){material.y=.11;metalFinish=1;}
 else if(abs(material.y-0.62225000)<.00010){material.y=.62;metalFinish=2;}
 else if(abs(material.y-0.63325000)<.00010){material.y=.632;metalFinish=3;}
 else if(abs(material.y-0.63425000)<.00010){material.y=.631;metalFinish=3;}
 else if(abs(material.y-0.71225000)<.00010){material.y=.719;metalFinish=4;}
 else if(abs(material.y-0.63275000)<.00010){material.y=.630;metalFinish=5;}
 else if(abs(material.y-0.62325000)<.00010){material.y=.62;metalFinish=5;}

 fittedNormal=armPose.w<0.?(mat.x<0.?loadNormal(mat.x):vec3(0.)):mix(openNormal,closedNormal,armPose.w);
 uint uvHigh=uint(round(color.a*255.));
 armUV=armPose.w<0.?vec2(0.):(vec2(uvHigh%16u,uvHigh/16u)*256.+armUVLow)/4095.;
}