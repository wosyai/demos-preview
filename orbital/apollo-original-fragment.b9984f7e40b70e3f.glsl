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
uniform bool stationSun;
uniform highp sampler2D sunMap;
uniform int detailedShadow;

const vec3 sunDir=vec3(0.4817131,0.3512492,0.8028552);
vec3 lightClip(vec3 p){
 vec3 q=p-vec3(0.0000000,0.3000000,-5.0000000);
 return vec3(dot(q,vec3(0.8574929,0.0000000,-0.5144958))/6.4000000,
             dot(q,vec3(-0.1807162,0.9362820,-0.3011937))/6.4000000,
            -dot(q,sunDir)/14.0000000);
}

uniform int shadowStorage;
float depthRead(ivec2 texel){
 vec4 stored=texelFetch(sunMap,texel,0);
 return shadowStorage==2?dot(stored.rg,vec2(256.,1.))/257.:stored.r;
}
float depthCompare(vec3 uv){
 if(shadowStorage==0)return 1.;
 ivec2 extent=textureSize(sunMap,0);
 vec2 pos=clamp(uv.xy,vec2(0.),vec2(1.))*vec2(extent)-.5;
 ivec2 p=ivec2(floor(pos)),last=extent-1;
 vec2 ratio=fract(pos);
 float a=step(uv.z,depthRead(clamp(p,ivec2(0),last)));
 float b=step(uv.z,depthRead(clamp(p+ivec2(1,0),ivec2(0),last)));
 float c=step(uv.z,depthRead(clamp(p+ivec2(0,1),ivec2(0),last)));
 float d=step(uv.z,depthRead(clamp(p+ivec2(1,1),ivec2(0),last)));
 return mix(mix(a,b,ratio.x),mix(c,d,ratio.x),ratio.y);
}

float shadowAt(vec3 p,vec3 n,float direct){
 if(detailedShadow==0){
   vec3 u=lightClip(p+n*.012)*.5+.5;
   if(any(greaterThan(u,vec3(1.)))||any(lessThan(u,vec3(0.))))return 1.;
   float shade=depthCompare(vec3(u.xy,u.z-.00112));
   if(shade>.002&&shade<.998){
     // The sun-map footprint stays fixed as adaptive render quality changes.
     // Refine only the hardware-filtered edge in shadow-map texel units.
     vec2 off=vec2(.71,.61)/vec2(textureSize(sunMap,0));
     shade=.40*shade+.30*depthCompare(vec3(u.xy+off,u.z-.00112))
                     +.30*depthCompare(vec3(u.xy-off,u.z-.00112));
   }
   return shade;
 }
 float incline=1.-direct;
 vec3 u=lightClip(p+n*(.004+.005*incline))*.5+.5;
 if(any(greaterThan(u,vec3(1.)))||any(lessThan(u,vec3(0.))))return 1.;
 float depth=u.z-(.00021+.00030*incline);
 return depthCompare(vec3(u.xy,depth));
}

uniform vec4 earthLighting;
float earthPhase(vec3 planet){
 // Hemisphere contribution follows illuminated fraction. Bound the
 // stylized Earth-shine floor to retain existing night navigation.
 return mix(0.20000000,1.,smoothstep(-1.,0.90000000,-dot(planet,sunDir)));
}
vec3 earthFill(vec3 n){
 vec3 planet=normalize(earthLighting.xyz);
 float r=earthLighting.w;
 float mu=dot(n,planet);
 float horizon=(1.-abs(mu));
 float spread=0.19000000*r*horizon*horizon;
 float lighting=(max(0.,mu)+spread)*smoothstep(-r,r*.42,mu);
 return vec3(0.09200000,0.16200000,0.25400000)*earthPhase(planet)*lighting;
}
vec3 earthMetal(vec3 n,vec3 v,float metal){
 vec3 planet=normalize(earthLighting.xyz);
 float angular=dot(planet,reflect(-normalize(v),n));
 float outer=sqrt(max(0.,1.-earthLighting.w*earthLighting.w));
 float gain=smoothstep(outer-0.42000000,min(1.,outer+0.42000000),angular);
 return vec3(0.09000000,0.15100000,0.21400000)*gain*earthPhase(planet)*metal;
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
   if(stationSun&&sun>0.)sun*=shadowAt(world,linerNormal,incidence);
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
   if(stationSun&&earthLighting.w>0.){
     float aperture=smoothstep(-earthLighting.w,.60,dot(helmetForward,normalize(earthLighting.xyz)));
     indirect+=earthFill(linerNormal)*aperture*.48;
   }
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
   // Compressed edge threads catch phase-dependent highlights. Surface
   // coordinates come from the rest pose, while the lobe uses the live pose.
   float stitch=dot(quiltVisibility*quilt*(1.-quilt),w);
   float sheen=pow(1.-clamp(abs(dot(normalize(eye-world),N)),0.,1.),3.);
   color*=1.+.34*stitch*sheen;
 }
 float direct=max(dot(N,sunDirection),0.);
 float sunVisibility=stationSun&&direct>0.?shadowAt(world,N,direct):1.;
 vec3 diffuseFill=vec3(.035,.079,.118)*max(0.,dot(N,vec3(.46,-.80,-.35)));
 if(stationSun&&earthLighting.w>0.)diffuseFill=earthFill(N);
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
   if(stationSun&&earthLighting.w>0.)lit+=earthMetal(N,V,metal*.30);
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