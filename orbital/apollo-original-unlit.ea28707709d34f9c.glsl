#version 300 es
precision highp float;
uniform vec3 sunDirection;
uniform vec3 eye;
uniform bool firstPerson;
uniform bool stockEyeSeat;
uniform int interiorOptic;
uniform int helmetInteriorPart;
uniform vec3 helmetForward;
uniform vec3 stockVisorCenter;
uniform float plume;
flat in vec4 surfaceColor;
uniform bool mapped;
uniform sampler2D albedo;
in vec2 tex;
in vec3 n;
in vec3 world;
in vec3 surfacePoint;
in vec3 textileNormal;
uniform bool pressureFabric;
in float gripBacking;
out vec4 pix;

// Follow the ray behind the visible surface in its own material coordinates.
// The 2x2 tangent inverse uses the actual rotated/skinned triangle, not screen UV.
// Flat or grazing samples fade before the projected area degenerates.
vec3 recess(vec3 dx,vec3 dy,vec3 rx,vec3 ry,vec3 v,float depth){
 vec3 face=cross(dx,dy);
 face*=inversesqrt(max(dot(face,face),1.e-30));
 float facing=abs(dot(v,face));
 vec3 planeRay=cross(face,v);
 vec3 tangent=rx*dot(planeRay,dy)-ry*dot(planeRay,dx);
 float weight=smoothstep(.23,.50,facing)/max(.35,facing);
 return tangent*(depth*weight/max(dot(cross(dx,dy),face),1.e-16));
}
void main(){
 if(plume>0.){
    float a=pow(max(1.-tex.x,0.),2.2)*plume;
    pix=vec4(mix(vec3(.85,.96,1.),vec3(.19,.57,.88),tex.x),a);
    return;
 }
 // All derivative lanes are evaluated before the near-eye discard or
 // fragment-dependent material tests. Rest-space metres stay on the suit
 // through skinning; no projected/world coordinates are used for patterns.
 vec3 wx=dFdx(world),wy=dFdy(world),rx=dFdx(surfacePoint),ry=dFdy(surfacePoint);
 vec3 restFootprint=fwidth(surfacePoint);
 if(firstPerson && !stockEyeSeat && distance(world,eye)<.20)discard;
 if(interiorOptic>0){
   float incidence=abs(dot(normalize(eye-world),normalize(n)));
   float alpha=.065*smoothstep(.58,.97,1.-incidence);
   pix=vec4(mix(vec3(.22,.30,.34),surfaceColor.rgb,.23),alpha);
   return;
 }
 vec3 color=surfaceColor.rgb;
 if(mapped)color*=texture(albedo,tex).rgb;
 vec3 N=normalize(n);
 if(helmetInteriorPart>0){
   // Light enters through the front aperture, not the opaque pressure shell.
   vec3 linerNormal=faceforward(N,world-eye,N);
   float entry=smoothstep(.48,.78,dot(helmetForward,sunDirection));
   float incidence=max(0.,dot(linerNormal,sunDirection));
   float sun=entry*incidence;
   
   // The recessed shell absorbs more bounce than the visor's exposed frame.
   // Orient the lobe toward the aperture, not the camera or the screen edge.
   // Diffuse bounce arrives from the finite stock aperture, not a collimated
   // ray parallel to the helmet axis. Pose both ends in the same space.
   // Only the exposed visor frame sees the finite opening. Keep the original
   // broader ambient response on the recessed pressure shell and neck ring.
   vec3 bounceDirection=helmetForward;
   if(helmetInteriorPart==3)bounceDirection=normalize(stockVisorCenter-world);
   float opening=.24+.76*max(0.,dot(linerNormal,bounceDirection));
   vec3 bounce=helmetInteriorPart==1?vec3(.025,.032,.044):
               helmetInteriorPart==2?vec3(.052,.064,.080):vec3(.082,.100,.124);
   vec3 indirect=bounce*(.61+.89*opening);
   
   vec3 liner=color*(indirect+sun*vec3(.40,.36,.30));
   pix=vec4(pow(max(liner,0.),vec3(.45455)),1.);
   return;
 }
 float clothNap=0.;
 if(pressureFabric){
   vec3 w=abs(textileNormal); w*=w; w*=w;
   w/=max(dot(w,vec3(1.)),.001);
   vec3 q=abs(fract(surfacePoint*vec3(16.,12.,16.)+.5)-.5)*2.;
   // Soft raised panels with recessed stitching at their rounded edges.
   // Project onto the three rest axes and blend by the rest normal.
   vec3 edge=max(q.yzx,q.zxy)+.22*min(q.yzx,q.zxy);
   vec3 quilt=1.-smoothstep(vec3(.68),vec3(1.08),edge);
   vec3 phase=sin(surfacePoint*vec3(132.,162.,141.));
   vec3 projected=max(restFootprint.yzx,restFootprint.zxy);
   vec3 quiltVisibility=1.-smoothstep(vec3(.014),vec3(.041),projected);
   vec3 yarnVisibility=1.-smoothstep(vec3(.006),vec3(.018),projected);
   clothNap=.16*dot((quilt-.62)*quiltVisibility,w)
           +.052*dot(phase.yzx*phase.zxy*yarnVisibility,w);
   color*=1.+clothNap;
   // Fabric ribs lie 4 mm below rounded quilt edges. The outer padding
   // occludes the inner thread, and all details fade as their spacing shrinks.
   vec3 thread=surfacePoint-recess(wx,wy,rx,ry,normalize(eye-world),.004);
   vec3 band=abs(fract(thread*vec3(80.,73.,80.))-.5);
   vec3 yarn=1.-smoothstep(vec3(.065),vec3(.19),band);
   vec3 weave=.65*yarn.zxy+.35*yarn.yzx;
   vec3 close=1.-smoothstep(vec3(.0025),vec3(.008),projected);
   color*=1.+.21*dot((weave-.24)*close*(1.-.68*quilt),w);
 }
 float direct=max(dot(N,sunDirection),0.);
 const float sunVisibility=1.;
 vec3 diffuseFill=vec3(.035,.079,.118)*max(0.,dot(N,vec3(.46,-.80,-.35)));
 
 vec3 lit=color*(vec3(.15,.18,.23)+diffuseFill+direct*sunVisibility*vec3(1.08,1.04,.94));
 if(!mapped&&surfaceColor.a<.99){
   vec3 V=normalize(eye-world);
   if(surfaceColor.a<.3){
     // Faint weave locked to the stitched piece, not to the world or screen.
     vec3 u=surfacePoint*760.;
     vec3 a=abs(N);
     float pattern=sin(u.y)*sin(mix(u.z,u.x,step(.52,a.z)));
     float coverage=1.-smoothstep(.8,3.4,length(restFootprint)*760.);
     lit*=1.+.055*pattern*coverage;
   }
   float metal=smoothstep(.50,.93,surfaceColor.a);
   
   float facing=max(dot(V,N),0.);
   float h=max(dot(N,normalize(sunDirection+V)),0.);
   float h2=h*h,h4=h2*h2,h8=h4*h4,h16=h8*h8,h32=h16*h16;
   float spec=mix(h8*h4*h,h32*h16*h4*h,metal);
   lit+=mix(vec3(.66,.74,.82),mix(vec3(.60,.71,.78),color,.46),metal)*(max(.0,1.-facing)*.035+spec*mix(.10,.48,metal)*sqrt(direct)*sunVisibility);
 }
 // Warm woven backings on the real pressure gloves distinguish fingers
 // from the cool metal they're curled around. Keep the ordinary texture
 // shading and depth; do not draw a screen-space marker or lift the rod.
 if(gripBacking>0.){
   float padding=smoothstep(.23,.81,gripBacking);
   float exposure=clamp(.28+.58*direct*sunVisibility+.18*max(dot(N,vec3(.46,-.80,-.35)),0.),0.,1.);
   float grain=dot(color,vec3(.2126,.7152,.0722));
   vec3 aramid=mix(vec3(.84,.56,.28),vec3(.95,.82,.58),smoothstep(.06,.42,grain));
   vec3 textile=aramid*exposure*(.78+.22*smoothstep(.035,.34,grain));
   lit=mix(lit,textile+lit*.24,padding*.86);
 }
 pix=vec4(pow(max(lit,0.),vec3(.45455)),1.);
}