#version 300 es
 precision highp float;
 in vec3 norm;in vec3 albedo;in vec3 point;uniform vec3 eye;uniform vec3 sun;uniform float reachable,fillLevel;
 uniform vec2 turn;
 in vec2 windowLocal;flat in float windowFace;
 out vec4 color;
 vec3 interactionLight(vec3 lit,vec3 n,vec3 v){
  float rim=1.-abs(dot(n,v));
  return mix(lit,vec3(.29,.82,1.),.68+.20*rim);
 }
 void main(){
 vec3 n=normalize(norm),v=normalize(eye-point),l=normalize(sun),h=normalize(l+v);
 if(windowFace>.5){
   // Light enters the sealed local reservoir; level and meniscus move in
   // cartridge coordinates behind its physical bezel at every pose.
   // Optical depth only inside the bezel. Yaw leaves the vertical eye component
   // in cartridge space; never alter the measured quantity or end stops.
   float face=abs(dot(n,v));
   float windowEdge=1.-smoothstep(.36,.54,length(windowLocal));
   float glassPath=.035*windowEdge*smoothstep(.2,.55,face)/max(.45,face);
   float ly=windowLocal.y-glassPath*v.y;
   float line=mix(-.552,.552,clamp(fillLevel,0.,1.));
   float ea=max(fwidth(ly),.006), wet=(1.-smoothstep(line-ea,line+ea,ly))*step(.001,fillLevel);
   float meniscus=(1.-smoothstep(.006,.014+ea,abs(ly-line)))*step(.001,fillLevel);
   float bevel=smoothstep(.44,.552,length(windowLocal));
   vec3 fluid=mix(vec3(.058,.108,.123),vec3(.12,.73,.46),wet);
   fluid+=vec3(.68,.99,.59)*meniscus*.62;
   // Narrow internal ribs move behind unmoving glass. Keep fluid quantity, level and meniscus.
   float sideView=turn.x*v.x-turn.y*v.z;
   float rearX=windowLocal.x-2.5*glassPath*sideView;
   float rib=1.-smoothstep(.010,.023,abs(abs(rearX)-.295));
   float settled=1.-smoothstep(.012,.042,fwidth(windowLocal.x));
   fluid*=1.-.24*rib*settled*windowEdge*(1.-meniscus);
   fluid*=1.-bevel*.30;
   float sheen=pow(1.-abs(dot(v,n)),3.)*.2+pow(max(0.,dot(n,h)),42.)*.26;
   vec3 lit=fluid+vec3(.46,.72,.77)*sheen;
   color=vec4(reachable>.5?interactionLight(lit,n,v):lit,1.);return;
 }
 float diffuse=max(0.,dot(n,l)),specular=pow(max(0.,dot(n,h)),28.),fresnel=pow(1.-max(0.,dot(n,v)),3.);
 vec3 alloy=albedo*(.29+.57*diffuse)+vec3(.67,.79,.86)*(.56*specular+.13*fresnel);
 // The physical metal shares the ordinary reachable interaction material.
 color=vec4(reachable>.5?interactionLight(alloy,n,v):alloy,1.);
 }