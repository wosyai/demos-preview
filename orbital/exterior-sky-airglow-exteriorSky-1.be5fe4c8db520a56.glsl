uniform float earthAngle;
uniform sampler2D moonMap;
uniform int moonReady;
uniform highp sampler2DArray earthFine;
uniform int earthPages[9];
uniform float earthTexelAngle;
// Continuous noise on the celestial sphere. No photograph or star catalogue.
float dustSeed(vec3 p){
 p=fract(p*vec3(.1031,.11369,.13787));
 p+=dot(p,p.yzx+19.19);
 return fract((p.x+p.y)*p.z);
}
float dustCloud(vec3 p){
 vec3 i=floor(p), f=fract(p), u=f*f*(3.-2.*f);
 vec2 e=vec2(0.,1.);
 return mix(
   mix(mix(dustSeed(i),dustSeed(i+e.yxx),u.x),
       mix(dustSeed(i+e.xyx),dustSeed(i+e.yyx),u.x),u.y),
   mix(mix(dustSeed(i+e.xxy),dustSeed(i+e.yxy),u.x),
       mix(dustSeed(i+e.xyy),dustSeed(i+e.yyy),u.x),u.y),u.z);
}
float resolvedDust(vec3 p,float angularPixel,float frequency){
 float weight=1.-smoothstep(.28,.75,angularPixel*frequency);
 return weight>0.?mix(.5,dustCloud(p),weight):.5;
}
vec2 integratedTent(vec2 x){
 vec2 t=clamp(x,-1.,1.);
 return .5+t*(1.-.5*abs(t));
}
vec3 starPopulation(vec2 uv,vec2 gx,vec2 gy,vec2 bins,float seed,float skyDensity,float peak,vec3 unresolvedTint){
 vec2 point=vec2(fract(uv.x),clamp(uv.y,0.,.999999))*bins;
 vec2 cell=floor(point);
 vec2 dx=gx*bins,dy=gy*bins;
 float determinant=dx.x*dy.y-dx.y*dy.x;
 vec2 width=max(vec2(.001),abs(dx)+abs(dy));
 float footprint=max(width.x,width.y);
 float fade=1.-smoothstep(.55,1.17,footprint);
 // Angular populations trade individual points for their expected light
 // when they outnumber pixels. Both contributions use the same density.
 vec3 unresolved=unresolvedTint*(1.-fade)*skyDensity*peak;
 if(fade<=0.||abs(determinant)<.00000001)return unresolved;
 float exists=dustSeed(vec3(cell,seed));
 if(exists>skyDensity)return unresolved;
 vec2 center=.5+(vec2(dustSeed(vec3(cell,seed+19.3)),dustSeed(vec3(cell,seed+57.1)))-.5)*.30;
 vec2 delta=fract(point)-center;
 // Project the fixed angular center into framebuffer pixels. Each star
 // stays a point at high zoom instead of stretching a texel or a sprite.
 vec2 offset=vec2(dy.y*delta.x-dy.x*delta.y,dx.x*delta.y-dx.y*delta.x)/determinant;
 float light=dustSeed(vec3(cell,seed+31.2));
 float radius=.95+.75*light;
 vec2 cover=(integratedTent((offset+.5)/radius)-integratedTent((offset-.5)/radius))*radius;
 float temperature=dustSeed(vec3(cell,seed+61.9));
 vec3 spectrum=mix(vec3(1.,.88,.73),vec3(.77,.88,1.),temperature);
  // The very brightest stars keep a restrained subpixel halo. Most remain
 // white, with a slight warm/cool tint rather than the colour of the dust.
 vec2 halo=(integratedTent((offset+.5)/(radius*1.8))-integratedTent((offset-.5)/(radius*1.8)))*(radius*1.8);
 float shine=.29+.71*light*light;
 return unresolved+spectrum*fade*peak*(cover.x*cover.y*shine+.065*halo.x*halo.y*light*light);
}

float skySquared(float x){return x*x;}
vec3 orbitalStars(vec3 ray) {
 const mat3 galaxy=mat3({{sky:20:9:7}});
 vec3 q=galaxy*ray;
 vec2 uv=vec2(atan(q.x,-q.z)*.159154943+.5,acos(clamp(q.y,-1.,1.))*.318309886);
 vec2 gx=dFdx(uv),gy=dFdy(uv);
 gx.x-=round(gx.x);gy.x-=round(gy.x);
 float angularPixel=max(length(dFdx(q)),length(dFdy(q)));
 // A long, inclined galactic lane. The core is a continuous volume,
 // brightest near its centre; fine dust only modulates that volume.
 vec3 axis=normalize(vec3(.03,.87,.49));
 vec3 coreDir=normalize(vec3(.98,.02,-.18));
 float contour=dustCloud(q*3.0+vec3(7.2,2.8,4.1));
 float curl=dustCloud(q*6.6+vec3(2.3,6.2,1.8));
 float latitude=dot(q,axis)+(contour-.5)*.125+(curl-.5)*.068;
 float longitude=dot(q,coreDir);
 vec3 tangent=normalize(cross(axis,coreDir));
 // Independent clouds change the profile along the Milky Way: compact
 // knots in a wide bulge, a narrower neck, and a diffuse blue shoulder.
 float t=atan(dot(q,tangent),longitude);
 float flare=exp(-skySquared((t+.17)*2.6));
 float broadEnd=exp(-skySquared((t+.64)*2.3));
 float warp=latitude+.037*sin(3.9*t+.75)+.017*sin(9.2*t);
 float width=.039+.095*flare+.125*broadEnd+.021*exp(-skySquared((t-.33)*2.8));
 // A broad, one-sided stellar fan meets a narrower curved spine.
 float fanOffset=.070+.031*sin(3.1*t+.67);
 float fan=(.49*flare+.76*broadEnd)*exp(-skySquared((warp-fanOffset)/(.078+.145*broadEnd)));
 float across=warp/width;
 float band=exp(-.95*across*across);
 float envelope=exp(-.71*abs(across));
 float nearer=smoothstep(-.20,.85,longitude);
 vec3 p=vec3(t*12.2,warp*17.,longitude*8.8)+vec3(3.4,5.7,7.2);
 float folds=resolvedDust(p*2.1+vec3(2.7,9.1,4.8),angularPixel,40.);
 float flecks=resolvedDust(p.zxy*6.7+vec3(5.3,2.2,1.7),angularPixel,130.);
 float grain=resolvedDust(p.yzx*16.+vec3(7.1,4.5,2.2),angularPixel,310.);
 float lace=resolvedDust(p*35.+vec3(2.2,7.7,12.0),angularPixel,630.);
 float detail=.57*folds+.25*flecks+.12*grain+.06*lace;
 float knotA=exp(-skySquared((t-.31)*5.3)-skySquared((warp+.033)*15.5));
 float shoulder=.073*(folds-.5)+.031*(flecks-.5);
 // The hierarchy lives in sky directions and is shared by resolved
 // stars and unresolved radiance; zoom cannot move its cluster centers.
 float tessera=resolvedDust(q*93.+vec3(14.1,2.7,18.),angularPixel,94.);
 float association=smoothstep(.23,.82,.51*folds+.27*flecks+.22*tessera);
 float microCluster=smoothstep(.23,.77,.40*flecks+.29*grain+.20*lace+.11*tessera);
 float population=nearer*clamp((.38*band+.56*fan)*(.39+1.60*association)
                               +.31*band*microCluster,0.,1.);
 float knotB=exp(-skySquared((t+.11+.56*shoulder)*10.3)
                 -skySquared((warp-.061-shoulder)*18.));
 float knotB2=exp(-skySquared((t+.016+.37*shoulder)*16.)
                  -skySquared((warp-.105-.68*shoulder)*25.));
 float knotC=exp(-skySquared((t-.94)*5.6)-skySquared((warp-.049)*18.));
 float fanRidge=.047+.12*sin(.84+3.1*t)+.030*(folds-.5);
 float knotD=exp(-skySquared((t+.57)*3.8)-skySquared((warp-fanRidge)*8.5));
 float knotE=exp(-skySquared((t+.78)*7.8)-skySquared((warp+.047+.036*(grain-.5))*8.2));
 float hotKnot=.95*knotA+1.30*knotB+.53*knotB2+.94*knotC+.86*knotD+.82*knotE;
 float roseCloud=exp(-skySquared((t-.39)*2.7)-skySquared((warp-.069)*8.5))
                +.56*exp(-skySquared((t+.51)*4.1)-skySquared((warp+.038)*12.));
 float blueCloud=exp(-skySquared((t+.41)*2.7)-skySquared((warp-.052)*7.))
                +.52*exp(-skySquared((t-.75)*3.5)-skySquared((warp+.121)*9.));
 float clumping=.48+1.26*smoothstep(.26,.76,detail);
 float grainLight=.43+.74*population+.53*microCluster+.49*tessera;
 vec3 emission=nearer*(
   vec3(.37,.25,.57)*(.101*envelope+.10*band+.12*fan)*clumping
   +vec3(.10,.35,.99)*.45*blueCloud*clumping
   +vec3(.94,.43,.57)*.45*roseCloud*clumping
   +vec3(1.12,.82,.63)*hotKnot*grainLight*.62);
 // Dust is foreground to the galactic glow, but background to nearby
 // stars. Meandering, forked ridges produce open silhouettes, unlike
 // thresholding clouds into an array of closed black spots.
 float curve=warp+.014+.019*sin(5.7*t+.6)+.010*sin(19.2*t-.5)+.023*(folds-.5);
 float grainEdge=(flecks-.5)*.015+(grain-.5)*.009+(lace-.5)*.003;
 float rift=curve+grainEdge;
 float riftWidth=.012+.011*folds+.003*sin(11.*t);
 float fork=curve-.033-.030*sin(4.3*t+.35)+.009*sin(21.7*t)-.72*grainEdge;
 float branch=smoothstep(-.81,-.44,t)*(1.-smoothstep(.39,.76,t));
 float mainDepth=exp(-pow(abs(rift)/riftWidth,1.42))
                *(.26+1.09*folds)*(.56+.34*sin(6.1*t+.26))
                *(.48+.71*smoothstep(.24,.72,flecks))*(1.-.37*broadEnd);
 float forkDepth=exp(-pow(abs(fork)/(.008+.009*flecks),1.53))
                *branch*(.30+.44*grain);
 float transmission=exp(-1.65*nearer*(mainDepth+.79*forkDepth));
 vec3 dusk=vec3(.009,.020,.046);
 float galacticDensity=clamp(population*(.49+.40*microCluster)+.26*hotKnot,0.,1.);
 vec3 integratedTint=mix(vec3(.24,.29,.47),vec3(.48,.37,.30),clamp(.57*hotKnot,0.,1.));
 vec3 distant=starPopulation(uv,gx,gy,vec2(1536.,768.),71.3,mix(.018,.64,galacticDensity),.46,integratedTint*.23)
            +starPopulation(uv,gx,gy,vec2(3072.,1536.),91.6,mix(.015,.85,galacticDensity),.31,integratedTint*.34)
            +starPopulation(uv,gx,gy,vec2(6144.,3072.),21.7,mix(.008,.93,galacticDensity),.25,integratedTint*.45);
 vec3 nebula=dusk+vec3(.006,.012,.024)*envelope+emission*transmission;
 nebula=nebula/(1.+.42*nebula);
 vec3 sky=nebula+distant*(.10+.90*transmission);
 // Scattered nearby points are physically in front of the dust; they
 // remain independent of the distant galactic clusters.
 vec3 foreground=starPopulation(uv,gx,gy,vec2(512.,256.),13.8,.053,1.33,vec3(0.))
               +starPopulation(uv,gx,gy,vec2(1024.,512.),43.3,.105,.89,vec3(0.));
 // Foreground stars sit in front of the nebula. Blend toward their own
 // near-white light, without inheriting the tint or being veiled by dust.
 foreground=vec3(1.)-exp(-2.2*foreground);
 return sky+(1.-sky)*foreground;
}
vec3 orbitalMoon(vec3 backdrop,vec3 ray,vec3 sun) {
  // Showcase angular size, independent of the orbital dynamics.
  vec3 M=normalize(vec3({{sky:14:3:2}}));
  vec3 d=ray-M;
  float chord2=dot(d,d);
  const float r2={{sky:17:1:8}};
  float edgeAA=max(fwidth(chord2),.000001);
  if(chord2>=r2+edgeAA*.65)return backdrop;
  float cover=1.-smoothstep(r2-edgeAA*.65,r2+edgeAA*.65,chord2);
  vec3 right=normalize(cross(M,vec3(0.,1.,0.)));
  vec3 up=cross(right,M);
  vec2 disk=vec2(dot(ray,right),dot(ray,up))/{{sky:18:1:8}};
  float face=sqrt(max(0.,1.-dot(disk,disk)));
  vec3 normal=normalize(right*disk.x+up*disk.y-M*face);
  vec3 rock=moonReady==1?textureLod(moonMap,vec2(.5)+vec2(disk.x,-disk.y)*.495,0.).rgb:vec3(.59,128./255.,128./255.);
  vec2 bump=(rock.gb-128./255.)*1.12;
  vec3 stoneNormal=normalize(normal+right*bump.x+up*bump.y);
  float incision=dot(stoneNormal,sun);
  float reliefLight=sqrt(max(0.,incision))*smoothstep(-.10,.04,dot(normal,sun));
  vec3 lunar=rock.r*(vec3(.100,.113,.133)*(.7+.3*face)+vec3(1.19,1.12,1.00)*reliefLight);
  return mix(backdrop,lunar,cover);
}
// A thin emitting shell, integrated along a grazing ray. q is half the
// squared tangent-radius excess; scaling by Earth radius keeps the layer
// attached to the planet as its apparent size changes. Broadening a shell
// for one pixel conserves its emissivity instead of boosting its brightness.
float shellColumn(float q,float middle,float halfWidth,float footprint){
  float w=max(halfWidth,.48*footprint);
  float outer=sqrt(max(0.,middle+w-q));
  float inner=sqrt(max(0.,middle-w-q));
  return (outer-inner)*(sqrt(.5*halfWidth)/w);
}
vec3 orbitalExterior(vec3 ray, vec3 backdrop, vec3 centerDir, float earthSinRadius) {
  vec3 S=normalize(sunDir);
  vec3 C=normalize(centerDir);
  float radius=clamp(earthSinRadius,.0001,.999999);
  float arc=dot(C,ray), edge=sqrt(max(0.,1.-radius*radius));
  float aa=max(fwidth(arc),.00006);
  float occult=smoothstep(edge-aa*.65,edge+aa*.65,arc);

  // Angle from Sun expressed as half-chord; stable at dot ≈ 1.
  vec3 toSun=ray-S;
  float s2=dot(toSun,toSun);
  float discRadius2={{sky:19:1:7}};
  float discAA=max(fwidth(s2),.000001);
  float disc=1.-smoothstep(discRadius2-discAA*.55,discRadius2+discAA*.55,s2);
  float beyond=max(0.,s2-discRadius2);
  // Two analytic scales from one reciprocal: broad warm corona, bright inner glare.
  float glareWing=max(0.,1.-s2*.32/.049)/(1.+beyond*410.);
  float glareCut=1.-smoothstep(.016,.049,s2);
  vec3 glare=(vec3(.40,.24,.13)*glareWing+vec3({{sky:33:3:4}})*glareWing*glareWing*glareWing)*glareCut;
  float limbDark=.88+.12*sqrt(max(0.,1.-s2/discRadius2));
  // Composite the opaque photosphere over optical scatter. Adding saturated
  // inner glare to the disk would erase its limb darkening before tone clamp.
  vec3 disk=vec3({{sky:30:3:4}})*limbDark;
  vec3 result=mix(orbitalMoon(backdrop,ray,S)+glare,disk,disc);

  // Closest approach: the ground can eclipse low air while leaving
  // higher air illuminated. Keep the aerosol belt tighter than blue air.
  if(arc<=0.)return clamp(result,0.,1.);
  vec3 tangent=arc*ray-C;
  float tangentDist=max(length(tangent),.000001);
  // Measure optical column in reference Earth-radius units. Changing
  // apparent angular size changes direction, not the atmosphere's scale.
  const float atmosphereAnchor={{sky:29:1:12}};
  float altitude=max(0.,tangentDist-radius)*(atmosphereAnchor/radius);
  if(arc<edge-aa&&altitude>.043)return clamp(result,0.,1.);
  float tangentSun=dot(tangent,S)/tangentDist;
  float groundHorizon=-sqrt(max(0.,1.-radius*radius/(tangentDist*tangentDist)));
  float sunClear=tangentSun-groundHorizon;
  float daylight=smoothstep(-.06,.26,sunClear);
  float twilight=(1.-smoothstep(.015,.22,abs(sunClear-.025)))*smoothstep(-.085,.012,sunClear);
  float column=exp(-altitude*305.)*smoothstep(0.,edge,arc);
  float angle=dot(ray,S);
  float scatter=.72+.28*angle*angle;
  vec3 rayleigh=mix(vec3(.007,.019,.052),vec3(.087,.330,.89),daylight);
  vec3 lowerAir=mix(vec3(.007,.021,.058),vec3(.178,.46,.96),daylight)
      +vec3(.43,.13,.022)*twilight;
  // Outside the silhouette, the denser aerosol band is paler and shallower
  // than molecular blue. Both use the same tangent altitude and ground eclipse.
  float lowerColumn=column*column*column;
  float sunForward=max(angle,0.);
  float forward2=sunForward*sunForward;
  vec3 aerosol=mix(vec3(.005,.011,.028),vec3(.77,.84,.91),daylight)
      +vec3(.49,.125,.018)*twilight;
  vec3 lowBand=aerosol*lowerColumn*(.68+.16*forward2*forward2);
  // The lower column hides some blue volume along its densest tangent.
  // Above that layer the molecular lobe is exposed, then fades into space.
  float highColumn=sqrt(column)*(1.-.78*column)*(1.-smoothstep(.018,.041,altitude));
  vec3 highBand=rayleigh*(.28*column)+vec3(.035,.20,.74)*highColumn*daylight*daylight;
  result+=(lowBand+highBand)*scatter*(1.-occult);

  if(arc>=edge-aa){
    float projected=sqrt(max(0.,arc*arc-edge*edge)),distanceToSurface=arc-projected;
    vec3 n=normalize(distanceToSurface*ray-C);
    vec3 orb=vec3(.56*n.x-.8285*n.y,.8285*n.x+.56*n.y,n.z);
    float c=cos(earthAngle),s=sin(earthAngle);
    orb.xz=vec2(c*orb.x-s*orb.z,s*orb.x+c*orb.z);
    vec2 uv=vec2(atan(orb.x,-orb.z)*.159154943+.46,acos(clamp(orb.y,-1.,1.))*.318309886);
    // Explicit LOD avoids atan seam/derivative in this nonuniform silhouette branch.
    // Compare fixed level in portrait vs native; if sharp aliasing, use analytic
    // spherical derivatives or lift continuous derivative eval out of branch.
    vec3 albedo=photo==1?textureLod(earthMap,uv,0.).rgb:vec3(.055,.205,.37);
    vec2 tile=vec2(fract(uv.x)*32.,clamp(uv.y,0.,.999999)*16.);
    ivec2 page=ivec2(tile);int layer=page.x%3+3*(page.y%3);
    if(earthPages[layer]==page.y*32+page.x){
      vec2 st=fract(tile),m=min(st,1.-st)*1024.;
      float feather=min(1.,.125*min(m.x,m.y));
      // Fade frequencies above the screen's Nyquist limit toward the limb.
      // Derivative magnitude from the ray/sphere intersection, not wrapped UV.
      // The antialiased silhouette fringe can extend beyond the sphere.
      // Keep its filtering distance bounded by the genuine nearest point.
      float footprint=earthTexelAngle*max(1.-radius,distanceToSurface)/max(.02,projected);
      float gain=feather*(1.-smoothstep(5.,{{sky:36:1:1}},footprint));
      if(gain>0.){
        float fine=(textureLod(earthFine,vec3(st,float(layer)),clamp(log2(max(1.,footprint)),0.,3.)).r-128./255.)*.5;
        albedo=clamp(albedo+gain*fine,0.,1.);
      }
    }
    float solar=dot(n,S);
    float day=smoothstep(-.065,.34,solar);
    // The existing satellite composite supplies the weather, not a fake
    // noise cloud layer. A conservative spectral test selects blue water.
    float density=dot(albedo,vec3(.2126,.7152,.0722));
    float water=smoothstep(.023,.145,albedo.b-albedo.r)*(1.-smoothstep(.37,.64,density));
    vec3 reflectance=mix(albedo,albedo*vec3(.68,.89,1.19),water);
    // Square/sqrt is the inexpensive ~2 gamma approximation: treat light
    // and optical-column transmission as energy, not display RGB.
    vec3 incidence=mix(vec3(.0035,.0065,.0178),vec3(.865,.980,1.06),day);
    vec3 surface=reflectance*reflectance*incidence;
    float horizon=projected/radius;
    if(water>.08&&solar>0.){
      float spec=max(0.,dot(reflect(-S,n),-ray));
      float s4=spec*spec;s4*=s4;
      float s16=s4*s4;s16*=s16;
      float s64=s16*s16;s64*=s64;
      surface+=vec3(.33,.41,.50)*(s64*s16)*water*day;
    }
    float forwardScatter=exp(-horizon*9.1)*.64;
    vec3 air=mix(rayleigh,lowerAir,.64)*scatter;
    result=mix(result,sqrt(max(vec3(0.),mix(surface,air*air,forwardScatter))),occult);
  }
  // Oxygen-like emission in two height bands. This is not a second ring
  // anchored to the screen. The ground hides the far half of the column;
  // sunlit sky and deep views into the globe are left untouched.
  float rel=(tangentDist-radius)/radius;
  float q=rel*(1.+.5*rel);
  float night=1.-smoothstep(-.36,.025,tangentSun);
  if(night>0. && q>-.032 && q<.047){
    float pixelColumn=aa*arc/(radius*radius);
    float nearLimb=smoothstep(-.032,-.006,q);
    float green=shellColumn(q,.01425,.0021,pixelColumn);
    float red=shellColumn(q,.0305,.0042,pixelColumn);
    result+=night*nearLimb*(1.-.5*occult)*
       (green*vec3(.048,.142,.088)+red*vec3(.060,.020,.018));
  }
  return clamp(result,0.,1.);
}
