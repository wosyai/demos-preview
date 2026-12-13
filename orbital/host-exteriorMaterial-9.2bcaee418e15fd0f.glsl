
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
{{include:sun}}
{{include:sunCompare}}
{{include:earthLighting}}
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
  vec3 r=p-vec3({{material:5:3:8}});
  if(abs(r.x)>{{material:10:1:8}}||abs(r.y)>{{material:11:1:8}}||r.z<{{material:12:1:8}}||r.z>{{material:13:1:8}})return vec2(0.);
  vec3 xAxis=vec3({{material:8:1:8}},0.,-{{material:9:1:8}}),zAxis=vec3({{material:9:1:8}},0.,{{material:8:1:8}});
  vec3 P=vec3(dot(r,xAxis),r.y,dot(r,zAxis));
  float radius2=dot(P.xy,P.xy);
  if(P.z<{{material:14:1:8}}||P.z>{{material:15:1:8}}||radius2>{{material:16:1:8}})return vec2(0.);
  inPort=true;
  float mask=(1.-smoothstep({{material:17:1:8}},{{material:18:1:8}},radius2))*smoothstep({{material:19:1:8}},{{material:20:1:8}},P.z)*(1.-smoothstep({{material:21:1:8}},{{material:15:1:8}},P.z));
  if(mask<=0.)return vec2(0.);
  vec3 N=vec3(dot(n,xAxis),n.y,dot(n,zAxis));
  vec3 V=normalize(vec3(dot(viewDir,xAxis),viewDir.y,dot(viewDir,zAxis)));
  vec2 C=practicalSource(P,N,V,vec3({{material:22:3:8}}),vec3({{material:25:3:8}}),{{material:28:1:8}},roughness);
  C+=practicalSource(P,N,V,vec3({{material:29:3:8}}),vec3({{material:32:3:8}}),{{material:35:1:8}},roughness);
  C+=practicalSource(P,N,V,vec3({{material:36:3:8}}),vec3({{material:39:3:8}}),{{material:42:1:8}},roughness);
  C+=practicalSource(P,N,V,vec3({{material:43:3:8}}),vec3({{material:46:3:8}}),{{material:49:1:8}},roughness);
  return min(vec2(.89,.48),C*mask);
}

vec3 wingRear(float weathering,vec2 footprint){
  const vec2 extent=vec2({{material:85:1:8}},{{material:86:1:8}});
  float x0=world.x<({{material:80:1:8}}+{{material:85:1:8}}+{{material:81:1:8}})*.5?{{material:80:1:8}}:
    world.x<({{material:81:1:8}}+{{material:85:1:8}}+{{material:82:1:8}})*.5?{{material:81:1:8}}:{{material:82:1:8}};
  float z0=world.z<({{material:83:1:8}}+{{material:86:1:8}}+{{material:84:1:8}})*.5?{{material:83:1:8}}:{{material:84:1:8}};
  vec2 uv=clamp((world.xz-vec2(x0,z0))/extent,0.,1.);
  vec2 width=max(footprint/extent,vec2(.0004));
  vec2 edge=min(uv,1.-uv);
  float hoop=max(1.-smoothstep({{material:87:1:8}},{{material:87:1:8}}+width.x,edge.x),
                 1.-smoothstep({{material:87:1:8}},{{material:87:1:8}}+width.y,edge.y));
  float carrier=1.-smoothstep({{material:88:1:8}},{{material:88:1:8}}+width.x,abs(uv.x-.5));
  float cradle=1.-smoothstep({{material:91:1:8}},{{material:91:1:8}}+width.y,min(abs(uv.y-{{material:89:1:8}}),abs(uv.y-{{material:90:1:8}})));
  float lead=(1.-smoothstep({{material:93:1:8}},{{material:93:1:8}}+width.x,abs(uv.x-{{material:92:1:8}})))*
    (1.-smoothstep({{material:93:1:8}}*.5,{{material:93:1:8}}*2.,width.x));
  vec3 panel=mix(vec3({{material:94:3:8}}),vec3({{material:97:3:8}}),max(hoop,max(carrier,cradle)));
  return mix(panel,vec3({{material:100:3:8}}),lead*.73)*(.85+.26*weathering);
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
  slope/=vec2({{material:123:1:8}},{{material:122:1:8}});
  return exp(-dot(slope,slope));
}
vec3 sunColor(vec3 n,vec3 worldDx,vec3 worldDy){
 if(material.y>1.015&&material.y<1.055){
   int lane=int(floor((material.y-1.015)*100.));
   float signal=(rackLightMask&(1<<lane))!=0?.96:.16;
   return surface*signal;
 }
 bool steel=material.y>.56 && material.y<.69;
 bool rackTray=abs(material.y-{{material:120:1:8}})<{{material:121:1:8}};
 bool emitter=material.y>.8;
 bool upperBlanket=abs(material.y-{{material:2:1:8}})<.0007;
 bool maskedPanel=abs(material.y-{{material:1:1:8}})<.0007||upperBlanket;
 bool foil=maskedPanel || (material.y>.165 && material.y<.188 && surface.r>.52 && surface.b>surface.r*.78 && abs(n.x)>.86 && world.x<-1.3);
 bool suit=material.x>=0. && dot(fittedNormal,fittedNormal)>.25;
 bool armor=material.y>.705 && material.y<.735;
 bool solar=surface.b>2.*surface.r && material.y>.4 && material.y<.52;
 bool skin=suit&&armSurfaceReady;
 bool stamp=maskedPanel&&panelStampReady;
 bool pressure=pressureStampReady&&abs(material.y-{{material:3:1:8}})<.0007;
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
 bool hatchRim=abs(material.y-{{material:75:1:8}})<.00008||(atHatch&&abs(material.y-.62)<.00010);
 bool nearSkin=world.x>-1.66&&world.x<-1.44&&world.y>-1.83&&world.y<1.87&&world.z>-13.&&world.z<1.80&&abs(n.x)>.75;
 bool ledger=nearSkin&&(abs(material.y-.11)<.00010||abs(material.y-.62)<.00010);
 bool namedPanel=abs(material.y-{{material:3:1:8}})<.0007||abs(material.y-.718)<.00010;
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
   vec2 registered=vec2((world.z+{{material:62:1:8}})/{{material:63:1:8}},1.-(world.y+(upperBlanket?{{material:64:1:8}}:{{material:65:1:8}}))/{{material:66:1:8}});
   if(upperBlanket)registered.x=1.-registered.x;
   thermalUV=clamp(registered,vec2(.002),vec2(.998));
  }
 }
 vec2 grain=skin?uv:fascia?clamp(vec2(world.x-{{material:69:1:8}},1.-(world.y-{{material:70:1:8}}+clamp((material.y-{{material:4:1:8}})*{{material:71:1:8}},0.,{{material:72:1:8}}))/{{material:73:1:8}}),.003,.997):pressure?clamp(vec2((world.z+{{material:67:1:8}})/{{material:63:1:8}},1.-(world.y+{{material:65:1:8}})/{{material:68:1:8}}),.002,.998):layer==1.?vec2(world.x*.87,(world.y*.78+world.z*.43)*1.42):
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
   bool turnedRail=abs(material.y-{{material:0:1:8}})<.00013;
   bool alloy=abs(material.y-{{material:75:1:8}})<.00008;
   if(turnedRail){
     // Turned rail shells have a narrow lobe across the brushed grain.
     lobe=min(1.,lobe*inversesqrt(max(.32,1.-.87*halfway.x*halfway.x)));
     polish=134.;
     directMetal=1.08;
     metal=1.08;
   }
   if(practicalLighting&&abs(material.y-{{material:75:1:8}})<.00008){
     float bevel=1.-abs(n.x);
     polish=mix({{material:76:1:8}},{{material:77:1:8}},bevel);
     directMetal={{material:78:1:8}};
   }
   spec=pow(lobe,polish);
   if(rackTray){
     spec=rackSatin(n,halfway);
     directMetal={{material:124:1:8}};
     metal={{material:125:1:8}};
   }
   // Tagged only. Leave the direct diffuse, broad existing machined lobe and
   // distant material appearance intact; a second finish cannot darken them.
   bool panel=abs(material.y-.718)<.00010||abs(material.y-{{material:3:1:8}})<.0007;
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
    vec2 uv=tex*vec2(4.5,6.0);
    vec2 cells=abs(fract(uv)-.5)*2.;
    float width=max(fwidth(uv.x),fwidth(uv.y));
    float thin=smoothstep(.86-width,.98,max(cells.x,cells.y))*(1.-smoothstep(.18,.6,width));
    float bus=1.-smoothstep(.018,.018+max(fwidth(tex.x),.002),abs(fract(tex.x*1.50+.5)-.5));
    vec3 photovoltaic=mix(col*(.84+sheet.r*.3),vec3(.19,.32,.63),.22);
    col=mix(photovoltaic,vec3(.55,.51,.38),max(thin*.79,bus*.64));
    if(n.y<-.45)col=mix(col,vec3(.30,.28,.215)*(.76+.32*sheet.r),.85);
    if(practicalLighting&&n.y<-.45&&abs(material.y-{{material:79:1:8}})<.00008)col=wingRear(sheet.r,abs(worldDx.xz)+abs(worldDy.xz));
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
   // Stamped ventilation in the tray fascia. The backing steel between cutouts
   // stays visible at close range; at a distance the pattern converges to the
   // original material instead of flickering against the projected silhouette.
   vec2 bayUV=tex*vec2(3.7,8.);
   vec2 footprint=abs(dFdx(bayUV))+abs(dFdy(bayUV));
   vec2 local=abs(fract(bayUV)-.5);
   float grille=1.-smoothstep(.0,.085,max(local.x-.34,(local.y-.10)*1.7));
   float lip=1.-smoothstep(.015,.075,abs(local.y-.19));
   lip*=1.-smoothstep(.29,.42,local.x);
   float resolve=1.-smoothstep(.23,.77,max(footprint.x,footprint.y));
   float stampShade=.30*(.18-grille)+.065*lip;
   energy*=1.+resolve*stampShade;
 }
 if(abs(material.y-{{material:126:1:8}})<{{material:127:1:8}}){
   // Recessed horizontal louvers. Fade to the original surface at coarse footprints.
   float footprint=(abs(worldDx.y)+abs(worldDy.y))/{{material:128:1:8}};
   float fade=1.-smoothstep({{material:130:1:8}},{{material:131:1:8}},footprint);
   float slat=1.-smoothstep(.12,.42,abs(fract(world.y/{{material:128:1:8}})-.5));
   energy*=mix(1.,mix({{material:129:1:8}},1.,slat),fade);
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
