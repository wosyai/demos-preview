#version 300 es
precision highp float;
in vec3 surface;
in vec3 world;
in vec2 material;
flat in int metalFinish;
flat in int cargoControlSurface;
in vec3 fittedNormal;
in vec2 armUV;
out vec4 pix;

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


uniform int eva;
uniform highp sampler2DShadow sunMap;
uniform int detailedShadow;
uniform int lightingUpgrade;
uniform bool practicalLighting;

uniform vec4 gripContact;
uniform int rackLightMask;
uniform float gripRadius;
uniform highp sampler2DArray surfaceTile;
uniform bool armSurfaceReady;
uniform bool panelStampReady;
uniform bool pressureStampReady;
uniform bool fasciaStampReady;
uniform bool hullCoatReady;
uniform int stationFinish;
uniform int routeLens;
uniform int cargoReady;
uniform bool routeReach;

const vec3 sunDir=vec3(0.4817131,0.3512492,0.8028552);
vec3 lightClip(vec3 p){
 vec3 q=p-vec3(0.0000000,0.3000000,-5.0000000);
 return vec3(dot(q,vec3(0.8574929,0.0000000,-0.5144958))/6.4000000,
             dot(q,vec3(-0.1807162,0.9362820,-0.3011937))/6.4000000,
            -dot(q,sunDir)/14.0000000);
}


float shadowAt(vec3 p,vec3 n,float direct){
 if(detailedShadow==0){
   vec3 u=lightClip(p+n*.012)*.5+.5;
   if(any(greaterThan(u,vec3(1.)))||any(lessThan(u,vec3(0.))))return 1.;
   float shade=texture(sunMap,vec3(u.xy,u.z-.00112));
   if(shade>.002&&shade<.998){
     // The sun-map footprint stays fixed as adaptive render quality changes.
     // Refine only the hardware-filtered edge in shadow-map texel units.
     vec2 off=vec2(.71,.61)/vec2(textureSize(sunMap,0));
     shade=.40*shade+.30*texture(sunMap,vec3(u.xy+off,u.z-.00112))
                     +.30*texture(sunMap,vec3(u.xy-off,u.z-.00112));
   }
   return shade;
 }
 float incline=1.-direct;
 vec3 u=lightClip(p+n*(.004+.005*incline))*.5+.5;
 if(any(greaterThan(u,vec3(1.)))||any(lessThan(u,vec3(0.))))return 1.;
 float depth=u.z-(.00021+.00030*incline);
 return texture(sunMap,vec3(u.xy,depth));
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

// Wosy transfer_hatch lamp-centre coordinates (right, up, depth).
// Top and bottom rim fixtures face inward/down; recessed lamps throw forward
// through the cavity. The local baffle suppresses light behind the pressure skin.
vec2 practicalSource(vec3 P, vec3 N, vec3 V, vec3 source, vec3 axis, float power, float roughness) {
  vec3 d=source-P;
  float rr=dot(d,d);
  if(rr>.77)return vec2(0.);
  vec3 L=d*inversesqrt(max(rr,.0001));
  float receive=max(dot(N,L),0.);
  float cosine=dot(-L,axis);
  if(cosine<-.23)return vec2(0.);
  float beam=smoothstep(-.23,.58,cosine);
  float range=1.-smoothstep(.29,.77,rr);
  float a=power*beam*range/(rr+.026);
  float spec=0.;
  if(receive>0.){
    float h=dot(N,normalize(L+V));
    // Below this lobe bound the summed lamp error is below one code value.
    if(h>.57)spec=receive*pow(h,mix(54.,12.,roughness));
  }
  return vec2(receive+.11,spec)*a;
}
vec2 servicePractical(vec3 p,vec3 n,vec3 viewDir,float roughness,out bool inPort) {
  inPort=false;
  vec3 r=p-vec3(-1.10000000,0.20000000,-6.39000000);
  if(abs(r.x)>1.22000000||abs(r.y)>1.18000000||r.z<-0.95000000||r.z>0.79000000)return vec2(0.);
  vec3 xAxis=vec3(0.92600000,0.,-0.37800000),zAxis=vec3(0.37800000,0.,0.92600000);
  vec3 P=vec3(dot(r,xAxis),r.y,dot(r,zAxis));
  float radius2=dot(P.xy,P.xy);
  if(P.z<-0.67000000||P.z>0.32000000||radius2>1.24800000)return vec2(0.);
  inPort=true;
  float mask=(1.-smoothstep(0.80000000,1.19000000,radius2))*smoothstep(-0.67200000,-0.62900000,P.z)*(1.-smoothstep(0.17000000,0.32000000,P.z));
  if(mask<=0.)return vec2(0.);
  vec3 N=vec3(dot(n,xAxis),n.y,dot(n,zAxis));
  vec3 V=normalize(vec3(dot(viewDir,xAxis),viewDir.y,dot(viewDir,zAxis)));
  vec2 C=practicalSource(P,N,V,vec3(-0.00100000,0.64600000,0.17700000),vec3(0.00000000,-0.77000000,-0.64000000),0.10800000,roughness);
  C+=practicalSource(P,N,V,vec3(-0.00100000,-0.64300000,0.17700000),vec3(0.00000000,0.77000000,-0.64000000),0.11600000,roughness);
  C+=practicalSource(P,N,V,vec3(-0.36950000,-0.23900000,-0.47300000),vec3(0.34000000,0.29000000,0.89000000),0.08200000,roughness);
  C+=practicalSource(P,N,V,vec3(0.36550000,0.28600000,-0.47000000),vec3(-0.31000000,-0.27000000,0.91000000),0.08600000,roughness);
  return min(vec2(.89,.48),C*mask);
}

// Tangential travel of a recessed plane per metre of separation. The
// registered face is fixed, not screen space. Fade before the grazing
// singularity or a subpixel crossing. No depth, normals or shadow writes.
vec2 layerTravel(vec2 tangent,float axial,vec2 footprint,float cutoff){
 float z=abs(axial);
 float weight=smoothstep(.25,.50,z)*(1.-smoothstep(cutoff*.5,cutoff,max(footprint.x,footprint.y)));
 return tangent*(weight/max(.32,z));
}
vec3 wingRear(float weathering,vec2 footprint){
  const vec2 extent=vec2(4.95000000,5.70000000);
  float x0=world.x<(-17.05000000+4.95000000+-10.90000000)*.5?-17.05000000:
    world.x<(-10.90000000+4.95000000+0.00000000)*.5?-10.90000000:0.00000000;
  float z0=world.z<(-15.64000000+5.70000000+-9.41000000)*.5?-15.64000000:-9.41000000;
  vec2 uv=clamp((world.xz-vec2(x0,z0))/extent,0.,1.);
  vec2 width=max(footprint/extent,vec2(.0004));
  vec2 edge=min(uv,1.-uv);
  float hoop=max(1.-smoothstep(0.04100000,0.04100000+width.x,edge.x),
                 1.-smoothstep(0.04100000,0.04100000+width.y,edge.y));
  float carrier=1.-smoothstep(0.05100000,0.05100000+width.x,abs(uv.x-.5));
  float cradle=1.-smoothstep(0.02500000,0.02500000+width.y,min(abs(uv.y-0.23000000),abs(uv.y-0.77000000)));
  // The cable is fixed to the back of the cradle, 32 mm below the
  // outer braces in the 88 mm thick wing. Keep all mounts stationary.
  vec3 rearView=normalize(eye-world);
  float cableRay=layerTravel(rearView.xz,rearView.y,footprint,.048).x;
  float attachment=1.-smoothstep(.025,.06,min(abs(uv.y-0.23000000),abs(uv.y-0.77000000)));
  attachment=max(attachment,1.-smoothstep(.041,.075,edge.y));
  float leadX=uv.x-.032*cableRay*(1.-attachment)/extent.x;
  float lead=(1.-smoothstep(0.00900000,0.00900000+width.x,abs(leadX-0.61000000)))*
    (1.-smoothstep(0.00900000*.5,0.00900000*2.,width.x));
  vec3 panel=mix(vec3(0.20500000,0.22500000,0.24300000),vec3(0.37500000,0.40200000,0.41800000),max(hoop,max(carrier,cradle)));
  return mix(panel,vec3(0.44000000,0.34000000,0.24000000),lead*.73)*(.85+.26*weathering);
}
// Author-fixed material directions in metres. The axes are chosen by face,
// not by eye, and projected onto the physical panel before perturbing normals.
vec2 finishCoordinates(vec3 p, int face){
  if(face==0)return p.zy;
  if(face==1)return p.xz;
  return p.xy;
}
vec3 surfaceSlope(vec3 n,int face,vec2 slope){
  vec3 t=face==0?vec3(0.,0.,1.):vec3(1.,0.,0.);
  vec3 b=face==1?vec3(0.,0.,1.):vec3(0.,1.,0.);
  vec3 grad=t*slope.x+b*slope.y;
  return normalize(n+grad-n*dot(grad,n));
}
float finishHash(vec2 grid){
  vec3 p=fract(vec3(grid.xyx)*vec3(.1031,.1099,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
// x: incised groove, y: raised lip coverage, z: cut exposes bare alloy,
// w: signed slope of the sidewall along the scratch cross-section.
vec4 metalCuts(vec2 p,vec2 pixel){
  vec2 st=vec2(p.x*4.+p.y*.23,p.y*77.);
  vec2 fp=vec2(pixel.x*4.+pixel.y*.23,pixel.y*77.);
  if(fp.y>.62||fp.x>.55)return vec4(0.);
  float seed=finishHash(floor(st));
  vec2 q=fract(st);
  float lane=.26+.46*fract(seed*17.731);
  float side=q.y-lane-(q.x-.5)*.10*(fract(seed*6.29)-.5);
  float d=abs(side), aa=max(.018,.52*fp.y);
  float enabled=smoothstep(.42,.65,seed);
  float within=(1.-smoothstep(.21,.42,abs(q.x-.5+.12*(seed-.5))))*enabled;
  float visible=within*(1.-smoothstep(.19,.62,fp.y))*(1.-smoothstep(.16,.55,fp.x));
  float groove=1.-smoothstep(.045,.093+aa,d);
  float lip=(1.-smoothstep(.035,.073+aa,abs(d-.132)))*(1.-groove);
  float exposed=(1.-smoothstep(.026,.070+aa,d))*smoothstep(.63,.84,seed);
  float sidewall=sign(side)*(.13*groove+.095*lip);
  return vec4(groove,lip,exposed,sidewall)*visible;
}
// x/y are world-metre normal derivatives; z is padded seam coverage; w is
// the signed double-yarn relief. The quilt and weave have distinct cutoffs.
vec4 clothFinish(vec2 p,vec2 pixel){
  vec2 q=fract(p*vec2(2.35,2.75))-.5;
  vec2 qpix=pixel*vec2(2.35,2.75);
  float quiltFade=1.-smoothstep(.15,.55,max(qpix.x,qpix.y));
  vec2 edge=abs(q);
  vec2 s=smoothstep(vec2(.388),vec2(.484)+min(qpix*.42,vec2(.10)),edge);
  float seam=max(s.x,s.y)*quiltFade;
  vec2 bend=-sign(q)*smoothstep(vec2(.30),vec2(.455),edge)*
      (1.-smoothstep(vec2(.455),vec2(.499),edge))*.098*quiltFade;
  vec2 yarn=p*vec2(137.,173.);
  float yarnPixel=max(pixel.x*137.,pixel.y*173.);
  if(yarnPixel>=.42)return vec4(bend,seam,0.);
  float fade=1.-smoothstep(.12,.42,yarnPixel);
  vec2 angles=6.28318530718*yarn;
  vec2 odd=fract(floor(yarn)*.5)*2.-1.;
  vec2 thread=cos(angles);
  vec2 strand=sin(angles)*vec2(.019,.012)*odd.yx*fade;
  return vec4(bend+strand,seam,fade*(thread.x*(.63+.37*odd.y)+thread.y*(.63+.37*odd.x))*.5);
}
// A broad satin lobe following the machined horizontal tray face.
float rackSatin(vec3 normal,vec3 halfway){
  vec3 crossGrain=vec3(0.,1.,0.)-normal*normal.y;
  crossGrain*=inversesqrt(max(dot(crossGrain,crossGrain),1.e-5));
  vec3 alongGrain=cross(crossGrain,normal);
  vec2 slope=vec2(dot(halfway,alongGrain),dot(halfway,crossGrain))/max(.15,dot(normal,halfway));
  slope/=vec2(0.38000000,0.24000000);
  return exp(-dot(slope,slope));
}
// Front registration follows the model's fixed mounting surfaces, not camera
// coordinates. The nine movable contact targets have distinct material IDs.
vec3 serviceMount(float tag){
 if(abs(tag-1.37)<.0002&&abs(world.z+39.97)<.002)return vec3(-36.,-20.55,.256);
 if(abs(tag-1.32)<.0002){
  if(abs(world.z+33.44)<.002)
   return vec3(44.+clamp(round((world.x-44.)*.5),-1.,1.)*2.,18.,1.88);
  if(abs(world.z-32.05)<.002)return vec3(-10.,39.,1.46);
  if(abs(world.z-32.28)<.002)return vec3(-8.3,39.25,.26);
 }
 if(abs(tag-1.31)<.0002&&abs(world.z+43.09)<.002)
  return vec3(-35.27,-20.41,1.42);
 return vec3(0.);
}
// Fade details below screen resolution. Ray offset is in projected UV, never
// applied to the mesh, contact point, object ID or shadow silhouette.
// Albedo and relief share one atlas. Sample an interior rectangle at every
// mip to keep neighboring instruments out of the trilinear footprint.
vec3 serviceRelief(inout vec3 normal,vec3 dx,vec3 dy,vec3 mount){
 vec2 scale=vec2(1.,-1.)/mount.z;
 vec2 uv=(world.xy-mount.xy)*scale+.5;
 vec2 du=dx.xy*scale,dv=dy.xy*scale;
 float footprint=max(length(du),length(dv));
 float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
 float coverage=smoothstep(.0,.012,edge)*(1.-smoothstep(.022,.055,footprint));
 if(coverage<=0.)return vec3(1.);
 // Relay socket, power bus, coolant exchanger and auxiliary equipment bay.
 vec2 tile=mount.y<0.&&mount.z<.3?vec2(0.):mount.y>30.&&mount.z>1.?vec2(1.,0.):
           mount.y==18.?vec2(0.,1.):vec2(1.);
 float border=max(.008,footprint*1.5);
 float span=.5-border;
 vec2 p=.5*(tile+border)+span*uv;
 float lod=max(log2(max(footprint*256.,1.)),0.);
 vec3 paint=textureLod(surfaceTile,vec3(p,12.),lod).rgb;
 vec3 view=normalize(eye-world);
 float slope=abs(view.z);
 float relief=smoothstep(.16,.44,slope)*(1.-smoothstep(.006,.016,footprint));
 if(relief>0.){
  // Two depth estimates: metal sits flush while dark cavities recede.
  vec2 ray=-vec2(view.x,-view.y)*(.017*span*relief/max(.32,slope));
  float h=1.-smoothstep(.10,.83,max(paint.r,paint.g));
  vec2 limit=vec2(edge*span);
  vec2 mid=p+clamp(ray*(.3*h),-limit,limit);
  vec3 inner=textureLod(surfaceTile,vec3(mid,12.),lod).rgb;
  h=.3*h+.7*(1.-smoothstep(.10,.83,max(inner.r,inner.g)));
  p+=clamp(ray*h,-limit,limit);
  paint=textureLod(surfaceTile,vec3(p,12.),lod).rgb;
  vec2 e=vec2(max(.002,.5*footprint),0.);
  vec2 grad=vec2(textureLod(surfaceTile,vec3(p+e,12.),lod).g,
                 textureLod(surfaceTile,vec3(p+e.yx,12.),lod).g)-paint.g;
  normal=normalize(normal+vec3(clamp(grad*vec2(-1.,1.)*.006/e.x,-.55,.55)*coverage*relief,0.));
 }
 return mix(vec3(1.),paint*1.18,coverage);
}
// Mesh and cooling fins are optically shallow. Keep their framing at geometric
// depth and shift only the recessed backing so occlusion follows the eye.
vec3 engineeringFinish(inout vec3 normal,vec3 dx,vec3 dy){
 int face=abs(normal.x)>.7?0:abs(normal.y)>.7?1:2;
 vec2 p=finishCoordinates(world,face);
 vec2 fp=abs(finishCoordinates(dx,face))+abs(finishCoordinates(dy,face));
 float tag=material.y;
 vec3 m=serviceMount(tag);
 if(hullCoatReady&&face==2&&m.z>0.)return serviceRelief(normal,dx,dy,m);
 bool dish=abs(tag-1.37)<.0002;
 bool fins=abs(tag-1.33)<.0002||abs(tag-1.39)<.0002;
 bool cells=abs(tag-1.38)<.0002;
 vec2 freq=dish?vec2(18.):fins?vec2(1.4,tag<1.36?21.:10.):cells?vec2(2.1,4.):vec2(2.4,1.8);
 vec2 pixel=fp*freq;
 float vis=1.-smoothstep(.22,.58,max(pixel.x,pixel.y));
 if(vis<=0.)return vec3(1.);
 vec2 grid=p*freq;
 vec2 q=fract(grid)-.5;
 vec2 rib=smoothstep(vec2(.40)-pixel*.5,vec2(.48)+pixel*.5,abs(q));
 float frame=max(rib.x,rib.y);
 vec3 view=normalize(eye-world);
 float cosine=abs(dot(view,normal));
 vec2 ray=finishCoordinates(view,face)/max(cosine,.35)*smoothstep(.18,.5,cosine);
 float recess=fins?.009:dish?.006:cells?.001:.004;
 vec2 lower=fract(grid-ray*freq*recess)-.5;
 float depth=max(abs(lower.x),abs(lower.y));
 float inside=smoothstep(.29,.47,depth);
 vec2 bevel=sign(q)*rib*(1.-rib);
 normal=surfaceSlope(normal,face,bevel*vis*(cells?.22:.86));
 vec3 back=cells?vec3(.88,1.,1.16):vec3(1.);
 back*=1.-inside*(fins?.44:dish?.37:.18);
 return mix(vec3(1.),mix(back,cells?vec3(1.75,1.45,1.06):vec3(.74),frame),vis);
}

vec3 sunColor(vec3 n,vec3 worldDx,vec3 worldDy){
 if(material.y>1.015&&material.y<1.055){
   int lane=int(floor((material.y-1.015)*100.));
   float signal=(rackLightMask&(1<<lane))!=0?.96:.16;
   return surface*signal;
 }
 bool steel=material.y>.56 && material.y<.69;
 bool rackTray=abs(material.y-0.64625000)<0.00006000;
 bool satellite=material.y>=1.3098&&material.y<=1.3902;
 // Satellite geometry cannot overlap the station-specific ports, wear or
 // animated suit. Retain scene lighting without all of their material reads.
 if(satellite){
  vec3 col=surface*engineeringFinish(n,worldDx,worldDy);
  float direct=max(dot(n,sunDir),0.);
  vec3 ambient=lightingUpgrade==1?vec3(.055,.075,.115)+earthFill(n):
     mix(vec3(.09,.12,.18),vec3(.23,.39,.51),max(0.,-n.y)*.75+max(0.,n.x)*.19);
  vec3 energy=col*ambient;
  if(direct>0.){
   float shadow=shadowAt(world,n,direct);
   vec3 halfVector=normalize(sunDir+normalize(eye-world));
   float polish=abs(material.y-1.38)<.0002?85.:33.;
   float sheen=.09*pow(max(dot(n,halfVector),0.),polish);
   energy+=vec3(1.,.91,.78)*shadow*(col*direct*1.44+sheen);
  }
  return pow(max(vec3(0.),energy/(energy*.48+vec3(.85))),vec3(.79));
 }
 bool emitter=material.y>.8;
 bool upperBlanket=abs(material.y-0.18525000)<.0007;
 bool maskedPanel=abs(material.y-0.18375000)<.0007||upperBlanket;
 bool foil=maskedPanel || (material.y>.165 && material.y<.188 && surface.r>.52 && surface.b>surface.r*.78 && abs(n.x)>.86 && world.x<-1.3);
 bool suit=material.x>=0. && dot(fittedNormal,fittedNormal)>.25;
 bool armor=material.y>.705 && material.y<.735;
 bool solar=surface.b>2.*surface.r && material.y>.4 && material.y<.52;
 bool skin=suit&&armSurfaceReady;
 bool stamp=maskedPanel&&panelStampReady;
 bool pressure=pressureStampReady&&abs(material.y-0.75200000)<.0007;
 bool fascia=fasciaStampReady && material.y>.7558 && material.y<.7592;
 vec3 lamp=vec3(1.00,.91,.78);
 bool warm=surface.r>surface.b*1.53 && surface.g<surface.r*.86 && !emitter;
 bool blue=surface.b>surface.r*1.20 && surface.g>surface.r*1.08 && !solar;
 bool dark=max(surface.r,max(surface.g,surface.b))<.34;
 bool coatedHull=hullCoatReady&&!suit&&!foil&&!solar&&abs(material.y-.718)<.00010;
 // Actual Wosy shell/ledger, pressure bays and hatch's metal face/rings.
 // A narrow world-space constraint disambiguates shared .11/.62 geometry tags
 // instead of assigning all gray pixels (including rubber and blankets) metal.
 bool atHatch=world.x>-1.46&&world.x<-1.22&&abs(world.y-.27)<.90&&abs(world.z+2.60)<.90;
 bool hatchPlate=abs(material.y-.754)<.00010;
 bool hatchRim=abs(material.y-0.71925000)<.00008||(atHatch&&abs(material.y-.62)<.00010);
 bool nearSkin=world.x>-1.66&&world.x<-1.44&&world.y>-1.83&&world.y<1.87&&world.z>-13.&&world.z<1.80&&abs(n.x)>.75;
 bool ledger=nearSkin&&(abs(material.y-.11)<.00010||abs(material.y-.62)<.00010);
 bool namedPanel=abs(material.y-0.75200000)<.0007||abs(material.y-.718)<.00010;
 bool finishPanel=stationFinish>0&&eva==1&&!suit&&!solar&&!foil&&!emitter&&(hatchPlate||hatchRim||ledger||namedPanel);
 
 float layer=coatedHull?11.:skin?(armUV.x<.5?6.:7.) :fascia?10.:pressure?9.:stamp?8.:suit||foil?2.:warm?3.:dark?4.:blue?5.:steel?1.:0.;
 vec3 wall=abs(n);
 vec2 tex=wall.x>max(wall.y,wall.z)?world.zy:wall.y>wall.z?world.xz:world.xy;
 vec2 uv=vec2(armUV.x*2.-(layer==7.?1.:0.),armUV.y);
 vec2 panelUV=vec2(0.),thermalUV=vec2(0.);
 if(foil){
  panelUV=vec2((world.z+11.6)/2.48,(world.y+1.62)/.86);
  bool alternate=mod(floor(panelUV.x)+floor(panelUV.y),2.)>.5;
  thermalUV=alternate?vec2(1.-panelUV.x,panelUV.y):panelUV;
  if(stamp){
   vec2 registered=vec2((world.z+6.64000000)/2.42000000,1.-(world.y+(upperBlanket?-0.10000000:0.76000000))/0.81000000);
   if(upperBlanket)registered.x=1.-registered.x;
   thermalUV=clamp(registered,vec2(.002),vec2(.998));
  }
 }
 vec2 grain=skin?uv:fascia?clamp(vec2(world.x-0.72000000,1.-(world.y-0.20500000+clamp((material.y-0.75625000)*160.00000000,0.,0.40000000))/0.64000000),.003,.997):pressure?clamp(vec2((world.z+4.16000000)/2.42000000,1.-(world.y+0.76000000)/1.72000000),.002,.998):layer==1.?vec2(world.x*.87,(world.y*.78+world.z*.43)*1.42):
   suit?tex*vec2(13.5,16.):foil?thermalUV:
   layer==4.?tex*1.8:tex*vec2(.91,1.14);
 if(coatedHull)grain=tex*.46;
 vec4 texel=texture(surfaceTile,vec3(grain,layer));
 vec3 sheet=texel.rgb;
 float polish=pressure?47.:layer==1.?70.:layer==3.?36.:layer==5.?40.:29.;
 float metal=pressure?.17:layer==1.?.49:layer==3.?.21:solar?.18:.075;
 float roughness=.60;
 if(practicalLighting&&steel&&layer==1.&&!foil&&!suit){
   // Oxide patches vary the highlight on the same sampled weathering map,
   // not by placing a color filter over the material or the sunlight.
   float burnish=smoothstep(.29,.73,texel.r);
   roughness=mix(.74,.28,burnish);
   polish=mix(25.,81.,burnish);
   metal*=mix(.82,1.18,burnish);
 }
 if(practicalLighting&&foil){roughness=.73;polish=19.;metal*=.72;}
 if(skin){
   vec3 q=cross(dFdy(world),n),p=cross(n,dFdx(world));
   vec2 a=dFdx(uv),b=dFdy(uv);
   vec3 t=q*a.x+p*b.x, k=q*a.y+p*b.y;
   float gain=inversesqrt(max(1.e-8,max(dot(t,t),dot(k,k))));
   vec2 detail=(sheet.gb*2.-1.);
   n=normalize(n+(t*detail.x+k*detail.y)*gain*.80);
   float skinRough=min(1.,texel.a/.85);
   polish=mix(82.,19.,skinRough);metal=mix(.125,.052,skinRough);
 }
 // Only tagged steel/alloy gets the finish; paints, glass, suit and
 // photovoltaic panels never pick up scratch roughness or extra light.
 // A stamped panel's coating stays in its original UVs. The same sample
 // supplies the slope; no additional texture fetch or duplicate depth asset.
 float grainY=dot(sheet,vec3(.2126,.7152,.0722));
 vec2 contrast=vec2(dFdx(grainY),dFdy(grainY));
 if(!suit&&(pressure||fascia||stamp||coatedHull||rackTray||hatchPlate)){
   float visible=1.-smoothstep(.004,.026,max(length(worldDx),length(worldDy)));
   vec3 u=cross(worldDy,n),v=cross(n,worldDx);
   float det=dot(worldDx,u);
   float relief=coatedHull?.0022:stamp?.0006:.0011;
   vec3 g=(u*contrast.x+v*contrast.y)*sign(det)*relief/max(abs(det),1.e-10);
   n=normalize(n-visible*g*inversesqrt(1.+dot(g,g)*16.));
 }
 bool woven=eva==1&&!suit&&(foil||abs(material.y-.695)<.0005);
 bool scratchable=stationFinish>0&&eva==1&&!suit&&!solar&&!foil&&!woven&&!emitter
   &&(metalFinish==1||metalFinish==2||metalFinish==3||hatchRim);
 vec4 cuts=vec4(0.),cloth=vec4(0.);
 vec3 optical=n;
 if(woven||scratchable){
   int face=wall.x>max(wall.y,wall.z)?0:wall.y>wall.z?1:2;
   vec2 physicalUV=finishCoordinates(world,face);
   vec2 footprint=abs(finishCoordinates(worldDx,face))+abs(finishCoordinates(worldDy,face));
   if(woven){
     cloth=clothFinish(physicalUV,footprint);
     optical=surfaceSlope(n,face,cloth.xy);
     polish=mix(polish,14.,cloth.z*.63);
   }else{
     cuts=metalCuts(physicalUV,footprint);
     optical=surfaceSlope(n,face,vec2(.035*cuts.w,cuts.w));
     polish=mix(polish,96.,cuts.z*.68);
   }
 }
 float direct=max(dot(n,sunDir),0.);
 bool doorPlate=abs(material.y-.754)<.0007;
 float shadow=direct>0. ? shadowAt(world+(doorPlate?n*.018:vec3(0.)),n,direct):0.;
 float spec=0.;
 float directMetal=metal;
 float sunFinish=0.;
 if(shadow>0.){
   vec3 halfway=normalize(sunDir+normalize(eye-world));
   float lobe=max(dot(optical,halfway),0.);
   bool turnedRail=abs(material.y-0.62050000)<.00013;
   bool alloy=abs(material.y-0.71925000)<.00008;
   if(turnedRail){
     // Turned rail shells have a narrow lobe across the brushed grain.
     lobe=min(1.,lobe*inversesqrt(max(.32,1.-.87*halfway.x*halfway.x)));
     polish=134.;
     directMetal=1.08;
     metal=1.08;
   }
   if(practicalLighting&&abs(material.y-0.71925000)<.00008){
     float bevel=1.-abs(n.x);
     polish=mix(57.00000000,33.00000000,bevel);
     directMetal=0.61000000;
   }
   spec=pow(lobe,polish);
   if(rackTray){
     spec=rackSatin(n,halfway);
     directMetal=0.17000000;
     metal=0.08000000;
   }
   // Tagged only. Leave the direct diffuse, broad existing machined lobe and
   // distant material appearance intact; a second finish cannot darken them.
   bool panel=abs(material.y-.718)<.00010||abs(material.y-0.75200000)<.0007;
   float nh=dot(n,halfway);
   if(stationFinish>0&&eva==1&&!suit&&!foil&&!solar&&(turnedRail||alloy||panel)&&nh>.56){
     float burnish=smoothstep(.24,.83,sheet.r);
     float gloss=turnedRail?mix(16.,48.,burnish):alloy?mix(21.,53.,burnish):mix(7.5,19.,burnish);
     // Approximate normalized half-vector distribution, scaled for the finite
     // Sun footprint. Only the existing lit/shadowed contribution is touched.
     float lobeGain=(gloss+2.)*.011;
     float weight=turnedRail?.71:alloy?.48:.58;
     float roughSpot=pow(clamp(nh,0.,1.),gloss);
     sunFinish=direct*weight*min(.52,lobeGain*roughSpot);
   }
 }
 vec3 tint=layer==0.||stamp||pressure||fascia?vec3(1.21,1.23,1.25):layer==1.?vec3(1.78,1.80,1.84):
    layer==2.?vec3(1.18,1.23,1.30):layer==3.?vec3(1.22,1.56,2.40):
    layer==4.?vec3(2.70,2.70,2.70):vec3(2.05,1.72,1.59);
 if(stamp&&!suit){
    // The registered blanket already has a large geometric ridge.
    // Only lift the two fabric folds inside the stitched frame. Keep
    // the geometry-derived slope, stitching, hem and sun data intact.
    vec2 edge=min(thermalUV,1.-thermalUV);
    vec2 fp=abs(worldDx.zy)+abs(worldDy.zy);
    vec3 V=normalize(eye-world);
    vec2 T=layerTravel(V.zy,V.x,fp,.018);
    float rim=smoothstep(.045,.12,edge.x)*smoothstep(.11,.20,edge.y);
    float folds=1.-smoothstep(.055,.155,min(abs(thermalUV.y-.26),abs(thermalUV.y-.72)));
    float lift=.009*rim*folds;
    if(lift>0.&&dot(T,T)>.000001){
      vec2 scale=vec2(upperBlanket?-1.:1.,-1.)/vec2(2.42000000,0.81000000);
      vec3 raised=textureGrad(surfaceTile,vec3(thermalUV+T*lift*scale,8.),worldDx.zy*scale,worldDy.zy*scale).rgb;
      sheet=mix(sheet,raised,smoothstep(0.,.0004,dot(T,T)));
    }
 }
 vec3 col=surface*mix(vec3(.87),sheet*tint,suit?.36:foil?.93:.82);

 if(coatedHull){
   // Map the generated tile around the baseline panel mean without relighting it.
   float variation=clamp((dot(sheet,vec3(.2126,.7152,.0722))-.738)*8.,-.15,.15);
   col=surface*(1.02+variation);

 }
 if(skin){
   float vertexLuma=dot(surface,vec3(.2126,.7152,.0722));
   col=surface*clamp(sheet.r/max(.018,vertexLuma),.25,2.5);
   float trimWeight=smoothstep(.875,.96,texel.a);
   col=mix(col,sheet.r*vec3(1.26,.53,.15),trimWeight);
 }
 if(woven)col*=1.-.12*cloth.z+.078*cloth.w;
 if(scratchable)col*=1.-.145*cuts.x+.071*cuts.y+.089*cuts.z;
 if(layer==1.)spec*=.78+.43*sheet.r;
 if(armor){col*=1.045;spec+=.07*direct*sheet.r;}
 if(foil){
    vec2 edgeDelta=abs(fract(panelUV)-.5);
    float binding=smoothstep(.445,.499,max(edgeDelta.x,edgeDelta.y));
    col*=1.-binding*.11;
    spec+=.058*direct*(1.-binding*.74);
 }
 if(solar){
    // Only the sunward face of the six Kestrel wings. Collectors
    // and sidewalls stay registered; the cells sit behind the cover.
    vec2 panel=tex;
    if(abs(material.y-.477)<.00008&&n.y>.99){
      vec3 V=normalize(eye-world);
      float fixedBus=1.-smoothstep(.048,.18,abs(fract(tex.x*1.50+.5)-.5));
      vec2 drift=.008*layerTravel(V.xz,V.y,abs(worldDx.xz)+abs(worldDy.xz),.018);
      panel-=vec2(drift.x*(1.-fixedBus),drift.y);
    }
    vec2 uv=panel*vec2(4.5,6.0);
    vec2 cells=abs(fract(uv)-.5)*2.;
    float width=max(fwidth(uv.x),fwidth(uv.y));
    float thin=smoothstep(.86-width,.98,max(cells.x,cells.y))*(1.-smoothstep(.18,.6,width));
    float bus=1.-smoothstep(.018,.018+max(fwidth(tex.x),.002),abs(fract(tex.x*1.50+.5)-.5));
    vec3 photovoltaic=mix(col*(.84+sheet.r*.3),vec3(.19,.32,.63),.22);
    col=mix(photovoltaic,vec3(.55,.51,.38),max(thin*.79,bus*.64));
    if(n.y<-.45)col=mix(col,vec3(.30,.28,.215)*(.76+.32*sheet.r),.85);
    if(practicalLighting&&n.y<-.45&&abs(material.y-0.47825000)<.00008)col=wingRear(sheet.r,abs(worldDx.xz)+abs(worldDy.xz));
 }
 if(abs(material.y-.697)<.0005){
    float fresnel=pow(1.-abs(dot(n,normalize(eye-world))),3.);
    col=mix(vec3(.016,.054,.080),vec3(.20,.36,.47),.16+.72*fresnel);
    spec+=pow(max(0.,dot(reflect(-sunDir,n),normalize(eye-world))),120.)*.8;
 }
 if(abs(material.y-.695)<.0005){
    float stitch=cloth.z;
    float crease=texture(surfaceTile,vec3(tex*1.65,2.)).r;
    col*=.70+.38*crease-.20*stitch;spec+=.12*crease*direct;
 }
 if(abs(material.y-.692)<.0005){
    float groove=abs(fract(tex.x*4.)-.5);
    float ink=1.-smoothstep(.04,.04+max(fwidth(tex.x*4.),.02),groove);
    col*=1.-.34*ink;
 }
 vec3 ambient=mix(vec3(.09,.12,.18),vec3(.23,.39,.51),max(0.,-n.y)*.75+max(0.,n.x)*.19);
 if(lightingUpgrade==1){
   ambient=vec3(.055,.075,.115)+earthFill(n);
 }
 if(layer==1.&&lightingUpgrade!=1){
   float skyReflect=smoothstep(-.5,.6,n.y);
   ambient+=mix(vec3(.06,.125,.20),vec3(.026,.028,.022),skyReflect)*(.40+.60*sheet.b);
 }
 // max, not an additive face sheen: retain the strongest original rail
 // reflection pixel for pixel, permit a new hotspot where a finish catches it.
 if(finishPanel){
   // Registration follows the face rather than the screen. Reuse the existing
   // atlas wear and antialias drawn mill marks at distance. Darkening is
   // localized to the pressed joint, never a screen-wide exposure shift.
   vec2 panelUV=world.zy;
   float millCoord=12.*panelUV.y+.6*sheet.g;
   float millCut=1.-smoothstep(.18,.63,fwidth(millCoord));
   float mill=sin(millCoord*6.2831853)*millCut;
   float wear=smoothstep(.26,.82,sheet.r);
   float edge=0.;
   if(ledger){
     // Wosy main_service_ledger uses the bounded service spans below.
     float seam=min(min(abs(world.z+8.68),abs(world.z+6.85)),min(abs(world.z+4.96),abs(world.z+2.24)));
     edge=1.-smoothstep(.008,.026+fwidth(world.z),seam);
   }
   col*=1.+.22*(wear-.49)+.036*mill-.22*edge;
   if(hatchPlate)col*=mix(vec3(.96,.99,1.01),vec3(1.10,1.025,.92),wear*.67);
 }
 vec3 energy=col*(ambient+lamp*direct*shadow*1.44)+max(directMetal*spec,sunFinish)*shadow*lamp;
 if(rackTray){
   // The large recesses are mesh geometry. Only the stamped fan guards,
   // screw heads and fine backing ribs are shaded in the plane of a tray.
   bool cool=world.x>0.;
   bool power=world.y>30.;
   bool slim=!power&&!cool&&world.z<-43.;
   vec2 center=cool?vec2(44.+2.*round((world.x-44.)*.5),18.):
     power?vec2(-10.,39.):slim?vec2(-35.27,-20.41):vec2(-36.,-20.55);
   vec2 halfSize=cool?vec2(.95,1.):power?vec2(.75,.97):
     slim?vec2(.94,.735):vec2(.9,.4);
   vec2 pitch=vec2(1.12/(cool||power?4.:5.),1.8/(cool||power?5.:4.));
   vec2 uv=(world.xy-center)/halfSize;
   vec2 cell=(uv+vec2(.60,.90))/pitch;
   vec2 fp=(abs(worldDx.xy)+abs(worldDy.xy))/(pitch*halfSize);
   float aa=min(.24,max(fp.x,fp.y));
   float show=1.-smoothstep(.12,.46,max(fp.x,fp.y));
   vec2 q=fract(cell)-vec2(.5,.395);
   float plate=1.-smoothstep(.31,.385,abs(q.y));
   vec2 aspect=pitch*halfSize;
   vec2 unit=aspect/min(aspect.x,aspect.y);
   vec2 hole=q*unit;
   float r=length(hole);
   float fan=1.-smoothstep(.355-aa*.5,.39+aa*.5,r);
   float collar=1.-smoothstep(.013,.036+aa*.5,abs(r-.342));
   vec3 ray=normalize(eye-world);
   vec2 inner=hole-ray.xy*.032/(max(.34,abs(ray.z))*min(aspect.x,aspect.y));
   float louvers=.5+.5*cos(65.*inner.y);
   float grille=.5+.5*cos(57.*hole.x);
   float hub=1.-smoothstep(.06,.095+aa,length(inner));
   float detail=(1.-smoothstep(.027,.13,aa))*(.17*louvers+.28*grille+.35*hub);
   float vent=mix(1.,.18+detail,fan)+.6*collar;
   float field=smoothstep(-.60,-.57,uv.x)*(1.-smoothstep(.49,.52,uv.x));
   vec2 rivet=abs(q)-vec2(.412,.28);
   float screw=1.-smoothstep(.02,.05+aa*.25,length(rivet));
   vec3 steel=energy+.035*surface;
   vec3 face=steel*mix(.55,vent+show*.55*screw,field);
   if(hullCoatReady && show>0. && fan>0.){
     // Registered service artwork, kept inside its atlas quadrant.
     vec2 tile=cool?vec2(0.,1.):power?vec2(1.,0.):vec2(1.);
     vec2 st=tile*.5+.25+clamp(inner,vec2(-.42),vec2(.42))*.42;
     vec3 core=textureLod(surfaceTile,vec3(st,12.),max(0.,log2(max(aa*256.,1.)))).rgb;
     face+=steel*(.44*field*fan*show)*core;
   }
   energy=mix(steel*.71,face*mix(.42,1.,plate),show);
 }
 if(abs(material.y-0.65200000)<0.00006000){
   // Recessed horizontal louvers. Fade to the original surface at coarse footprints.
   float footprint=(abs(worldDx.y)+abs(worldDy.y))/0.04200000;
   float fade=1.-smoothstep(0.22000000,0.48000000,footprint);
   float slat=1.-smoothstep(.12,.42,abs(fract(world.y/0.04200000)-.5));
   energy*=mix(1.,mix(0.56000000,1.,slat),fade);
 }
 if(scratchable&&cuts.z>.0&&shadow>.04&&direct>.08){
   vec3 H=normalize(sunDir+normalize(eye-world));
   float streak=pow(max(dot(optical,H),0.),37.);
   energy+=lamp*shadow*direct*streak*cuts.z*.19;
 }

 bool servicePlate=metalFinish==1;
 bool sheetSeam=metalFinish==2;
 bool networkAlloy=metalFinish==3;
 // Bare metals only: existing discrete Wosy alloy recipes and plain exposed
 // rails. Blankets, solar glass, suit and painted panels use the original path.
 bool bareRail=abs(material.y-.6205)<.00012;
 bool transferAlloy=abs(material.y-.71925)<.00008;
 if (shadow>.04&&direct>.12&&eva==1&&!suit&&!solar&&!foil
     &&(bareRail||transferAlloy||networkAlloy||servicePlate||sheetSeam)){
   vec3 viewToEye=normalize(eye-world);
   vec3 halfVector=normalize(viewToEye+sunDir);
   float nv=max(0.,dot(n,viewToEye));
   float sheetGrain=smoothstep(.19,.81,sheet.r);
   vec3 reflectionNormal=servicePlate?normalize(n+vec3(0.,.021*(sheetGrain-.5),.052*(sheet.r-.5))):n;
   float nh=dot(reflectionNormal,halfVector);
   // Reuse the atlas grain. The finite highlight has a narrow peak and a
   // softer sun shoulder, both attached to the reflecting face, not the screen.
   if (nh>.67&&nv>.04) {
     float grind=smoothstep(.24,.84,sheet.r);
     vec3 axis=bareRail?vec3(1.,0.,0.):vec3(0.,1.,0.);
     vec3 tangent=axis-n*dot(n,axis);
     tangent=normalize(tangent+cross(n,axis)*.02+vec3(.0001));
     float across=dot(halfVector,tangent),along=dot(halfVector,cross(n,tangent));
     float tangentLobe=across*across*mix(25.,55.,grind)+along*along*mix(16.,31.,grind);
     float shoulder=1./(1.+tangentLobe);
     float core=shoulder*shoulder*shoulder;
     float fade=smoothstep(.74,.86,nh)*smoothstep(.04,.23,nv);
     float fresnel=1.+(1.-nv)*(1.-nv)*.26;
     float tint=transferAlloy?.95:bareRail?1.21:.89;
     if(servicePlate||sheetSeam){
       // Existing grain only: steel atlas is already resident on the plate.
       // Broad satin reflection has a higher floor near the finite sun lobe,
       // unlike painted armor. Keep its highlight below clip even head-on.
       float delta=max(0.,1.-nh);
       float broad=1./(1.+delta*31.);
       float shiftedGrain=.72+.28*grind;
       float reflection=servicePlate?.89*pow(broad,1.32)+.33*pow(shoulder,2.) :
          .50*broad*broad+.44*core;
       vec3 addLight=vec3(.98,.94,.87)*shadow*sqrt(direct)*reflection*shiftedGrain*
         smoothstep(.78,.95,nh)*smoothstep(.13,.52,nv);
       // Use an HDR headroom knee, not a clip or a white fill.
       energy+=addLight*max(vec3(.15),vec3(1.)-energy)*1.32;
       if(servicePlate) {
         // The rolled service band is spaced on the Wosy ledgers rather than
         // tiled across every blanket. Wear bakes into color only at sunlight.
         float formed=min(min(abs(world.z+8.68),abs(world.z+6.85)),
                          min(abs(world.z+4.96),abs(world.z+2.24)));
         float closure=1.-smoothstep(.006,.021+fwidth(world.z),formed);
         energy*=1.-.14*closure*shadow;
       }
       tint=0.;
     }
     energy+=vec3(1.,.94,.86)*shadow*sqrt(direct)*fresnel*tint*fade
       *(.53*core+.145*shoulder*shoulder)*mix(.79,1.08,grind);
   }
 }

 if(finishPanel&&lightingUpgrade==1){
   vec3 V=normalize(eye-world),reflected=reflect(-V,n),planet=normalize(earthLighting.xyz);
   float distributed=smoothstep(-.42,.65,dot(planet,reflected))*earthPhase(planet);
   float finishMask=smoothstep(.26,.80,sheet.r);
   float edge=1.-max(dot(n,V),0.); edge*=edge;
   float roughTangent=smoothstep(.19,.84,dot(reflected,sunDir));
   float chroma=hatchRim?.15:ledger?.089:.112;
   // Very broad rough reflected Earth and finite-lobe Sun contrast, on top of
   // the original calibrated diffuse coat. No sharp mirror or white wash.
   energy+=vec3(.043,.094,.16)*(chroma*8.0)*distributed*(.59+.41*finishMask)*(.80+.20*edge);
   energy+=lamp*shadow*direct*roughTangent*(hatchRim?.101:.075)*(.62+.38*finishMask);
 }
 if(lightingUpgrade==1&&layer==1.)energy+=earthMetal(n,eye-world,min(metal,1.));
 if(gripContact.w>0.){
   // Profile-local contact occlusion on the bar. Existing station shadows
   // remain authoritative for projected structures; no new render pass.
   vec3 d=world-gripContact.xyz;
   if(abs(d.x-.023)<.068&&abs(d.z)<.088&&d.y>-.025&&d.y<.115){
     float across=1.-smoothstep(.035,.068,abs(d.x-.023));
     float surface=1.-smoothstep(.0007,.0045,abs(dot(d.yz,d.yz)-gripRadius*gripRadius));
     float cover=smoothstep(-.025,.045,d.y)*(1.-smoothstep(.037,.088,abs(d.z)));
     energy*=1.-.46*gripContact.w*surface*across*cover;
   }
 }
 bool inPort=false;
 if(practicalLighting){
   vec2 warm=servicePractical(world,n,eye-world,roughness,inPort);
   energy+=col*vec3(1.34,.55,.22)*warm.x+vec3(.90,.41,.14)*metal*warm.y;
 }
 if(material.x>1.)energy+=(material.x-1.)*col*vec3(1.24,.66,.28)*(inPort?.18:1.);
 // Bright radiator faces / protected aperture backs re-radiate the
 // current Earth hemisphere. Neither night nor the zenith gets a rim light.
 if(metalFinish==4&&lightingUpgrade==1){
   vec3 earthDirection=normalize(earthLighting.xyz);
   float horizon=dot(n,earthDirection);
   float radius=clamp(earthLighting.w,0.,1.);
   // A finite planetary disk still illuminates some of a near-limb face
   // whose normal misses its centre. No illumination beyond its limb.
   float litDisk=smoothstep(-radius,.54,horizon);
   float normalFlux=max(0.,horizon+.88*radius)/max(1.,1.+.4*radius);
   float bounce=min(.26,litDisk*.57+normalFlux*.68)*earthPhase(earthDirection);
   energy+=col*bounce*vec3(.90,1.02,1.20);
 }
 // Authored rolled frame and stainless shoulders. Machining grooves elongate
 // the reflection along their machining direction; no extra texture lookup.
 if((metalFinish==5||servicePlate)&&lightingUpgrade==1&&direct>.10&&shadow>.04){
   vec3 V=normalize(eye-world);
   vec3 H=normalize(V+sunDir);
   float product=dot(n,H);
   if(product>.75){
     float wear=smoothstep(.27,.82,sheet.r);
     float parallel=dot(H,vec3(0.,-n.z,n.y));
     float perp2=max(0.,1.-product*product-parallel*parallel);
     float rough=servicePlate?mix(9.,17.,wear):mix(13.,33.,wear);
     float ellipsoid=1./(1.+rough*perp2+rough*.37*parallel*parallel);
     float fresnel=.52+.42*pow(1.-max(0.,dot(n,V)),3.);
     float peak=servicePlate?1.21:2.18;
     // High-frequency tooling along a warm rolled sheet, attenuated by
     // footprint so distant station approaches do not develop moire bands.
     float brushCoord=34.*world.y+.8*sheet.r;
     float tool=cos(6.2831853*brushCoord);
     float bandStrength=1.-smoothstep(.12,.54,34.*(abs(worldDx.y)+abs(worldDy.y)));
     float brushFinish=1.+.33*tool*bandStrength*mix(.54,1.,wear);
     // Finite directly irradiated microfacet lobe only. Leave paint and
     // ambient unchanged; this shoulder is localized on the actual surface.
     vec3 reflection=vec3(1.,.93,.84)*direct*shadow*fresnel*peak*
       ellipsoid*ellipsoid*smoothstep(.75,.93,product)*brushFinish;
     energy+=max(vec3(.24),vec3(1.24)-energy)*reflection;
   }
 }
 if(emitter) energy+=col*.53;
 return pow(max(vec3(0.),energy/(energy*.48+vec3(.85))),vec3(.79));
}


uniform vec3 equipmentLow;
uniform vec3 equipmentHigh;
uniform int equipmentId;
uniform int equipmentRailCue;
uniform float equipmentSurfaceEpsilon;
uniform vec3 equipmentSurfaceTags;
bool equipmentSurface(){
 if(equipmentId==0 || any(lessThan(world,equipmentLow)) || any(greaterThan(world,equipmentHigh)))return false;
 return any(lessThan(abs(vec3(material.y)-equipmentSurfaceTags),vec3(equipmentSurfaceEpsilon)));
}
vec3 interactionLight(vec3 lit,vec3 n){
 float rim=1.-abs(dot(n,normalize(eye-world)));
 return vec3(.28,.79,1.0)*(.86+.09*rim*rim+.05*clamp(dot(lit,vec3(.2126,.7152,.0722)),0.,1.))
;
}
vec3 equipmentLight(vec3 lit,vec3 n,vec3 worldDx,vec3 worldDy){
 if(!equipmentSurface())return lit;
 vec3 highlighted=interactionLight(lit,n);
 if(equipmentRailCue==0)return highlighted;
 // Keep the cue between the glove and plaque, on the camera-facing tube's upper projection.
 float across=abs(world.x-mix(equipmentLow.x,equipmentHigh.x,.582));
 vec3 p=toEye(world);
 vec3 axis=toEye(vec3(world.x,mix(equipmentLow.yz,equipmentHigh.yz,.5)));
 if(axis.z>=-.05||p.z>=-.05)return highlighted;
 // Compare to the projected axis at the same depth, rather than painting around the cylinder by world height.
 float lift=p.y-axis.y*(p.z/axis.z);
 float radius=.5*min(equipmentHigh.y-equipmentLow.y,equipmentHigh.z-equipmentLow.z);
 float tip=.70*radius-.36*across;
 float aaX=clamp(abs(worldDx.x)+abs(worldDy.x),.002,.012);
 float aaY=clamp(length(worldDx.yz)+length(worldDy.yz)+.36*aaX,.002,.012);
 float ends=1.-smoothstep(.068,.068+aaX,across);
 float stroke=1.-smoothstep(.007,.007+aaY,abs(lift-tip));
 // Leave the keyboard strip clear; the visible metal is still selectable when the cue is cropped.
 float aboveControls=smoothstep(-.86,-.83,p.y*optics.y/-p.z);
 return mix(highlighted,interactionLight(highlighted,n),.94*ends*stroke*aboveControls);
}
void main(){
 vec3 worldDx=dFdx(world),worldDy=dFdy(world);
 vec3 normal=normalize(cross(worldDx,worldDy));
 if(eva==1){
   if(material.y>=1.098&&material.y<=1.142){
     int address=int(round((material.y-1.10)*100.))+1;
     vec3 idle=vec3(.15,.23,.24);
     vec3 litLens=address<=2?vec3(1.,.57,.14):address==5?vec3(1.0,.63,.28):address==4?vec3(.40,.81,1.):vec3(.43,.89,.90);
     if(address==4){
      pix=vec4(idle,1.);return;
     }
     // The plate is a navigation waypoint, not a competing button when its rail is selectable.
     bool railActionCue=equipmentRailCue!=0&&equipmentRailCue==address;
     pix=vec4(address==routeLens&&!railActionCue?mix(litLens,vec3(.84,1.,.90),routeReach?.48:.0):idle,1.);return;
   }
   if(dot(fittedNormal,fittedNormal)>.2)normal=normalize(fittedNormal);
   if(dot(normal,eye-world)<0.)normal=-normal;
   vec3 lit=equipmentLight(sunColor(normal,worldDx,worldDy),normal,worldDx,worldDy);
   if(cargoReady!=0&&cargoControlSurface==cargoReady)lit=interactionLight(lit,normal);
   pix=vec4(lit,1.);return;
 }
 float overhead=smoothstep(-1.2,1.52,world.y);
 float local=smoothstep(.0,1.,.65+.35*cos((world.z+9.4)*3.53));
 float amber=exp(-.76*dot(world-vec3(.85,-.23,-2.2),world-vec3(.85,-.23,-2.2)));
 float west=smoothstep(-.3,2.0,world.x);
 vec3 light=vec3(.35,.46,.51)+vec3(.28,.34,.36)*(overhead*.48+local*.42)+vec3(.34,.30,.19)*amber+vec3(.06,.19,.24)*west;
 float angle=abs(dot(normal,normalize(vec3(.34,.83,-.24))));
 float haze=smoothstep(4.,14.,distance(world,eye));
 vec3 col=surface*(light+.18*angle)*material.x+surface*material.y*.64;
 col=mix(col,vec3(.056,.115,.137),haze*.37);
 pix=vec4(equipmentLight(pow(clamp(col,0.,1.),vec3(.79)),normal,worldDx,worldDy),1.);
}