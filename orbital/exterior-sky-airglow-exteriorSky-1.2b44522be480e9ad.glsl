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
vec3 starPopulation(vec2 uv,vec2 gx,vec2 gy,vec2 bins,float seed,float skyDensity,float peak){
 vec2 point=vec2(fract(uv.x),clamp(uv.y,0.,.999999))*bins;
 vec2 cell=floor(point);
 vec2 dx=gx*bins,dy=gy*bins;
 float determinant=dx.x*dy.y-dx.y*dy.x;
 vec2 width=max(vec2(.001),abs(dx)+abs(dy));
 float footprint=max(width.x,width.y);
 float fade=1.-smoothstep(.55,1.17,footprint);
 if(fade<=0.||abs(determinant)<.00000001)return vec3(0.);
 float exists=dustSeed(vec3(cell,seed));
 if(exists>skyDensity)return vec3(0.);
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
 return spectrum*fade*peak*(cover.x*cover.y*shine+.065*halo.x*halo.y*light*light);
}

vec3 orbitalStars(vec3 ray) {
 const mat3 galaxy=mat3({{sky:20:9:7}});
 vec3 q=galaxy*ray;
 vec2 uv=vec2(atan(q.x,-q.z)*.159154943+.5,acos(clamp(q.y,-1.,1.))*.318309886);
 vec2 gx=dFdx(uv),gy=dFdy(uv);
 gx.x-=round(gx.x);gy.x-=round(gy.x);
 float angularPixel=max(length(dFdx(q)),length(dFdy(q)));
 // A wavy galactic plane plus independent wisps, dark lanes and bright
 // stellar nursery clouds. Fine structure appears only when resolvable.
 float contour=dustCloud(q*3.3+vec3(7.2,2.8,4.1));
 float drift=dustCloud(q*7.3+vec3(3.4,1.2,8.1));
 float latitude=q.y+.24*q.z+.13*q.x+(contour-.5)*.42+(drift-.5)*.16;
 float broad=exp(-abs(latitude)*5.8);
 float lane=exp(-abs(latitude)*2.55);
 vec3 p=q*9.+vec3(3.4,5.7,7.2);
 float clumps=dustCloud(p);
 float folds=resolvedDust(p.yzx*2.31+vec3(2.7,9.1,4.8),angularPixel,21.);
 float wisps=resolvedDust(p.zxy*4.9+vec3(5.3,2.2,1.7),angularPixel,45.);
 float filament=resolvedDust(p*10.6+vec3(8.1,1.2,3.7),angularPixel,96.);
 float grain=resolvedDust(p.yzx*23.+vec3(7.1,4.5,2.2),angularPixel,207.);
 float grit=resolvedDust(p.zxy*47.+vec3(.9,7.7,3.0),angularPixel,423.);
 // Brightness contains dust structure down to the current pixel footprint.
 // Hue is independent of those fine octaves: nearby wisps share their
 // cloud's colour instead of alternating gold/blue at every density peak.
 vec3 v=p.zxy*84.+vec3(2.2,7.7,12.0);
 float lace=resolvedDust(v,angularPixel,756.);
 float thread=resolvedDust(v.yzx*2.05+vec3(5.8,1.2,3.7),angularPixel,1550.);
 float nebula=.20*clumps+.21*folds+.17*wisps+.14*filament+.12*grain+.08*grit+.05*lace+.03*thread;
 float cloud=smoothstep(.24,.73,nebula);
 float rupture=smoothstep(.25,.65,.59*folds+.41*wisps+latitude*1.65);
 float coarseVein=.58*filament+.42*grain;
 float smallVein=.54*grit+.31*lace+.15*thread;
 float detail=(.68+.32*smoothstep(.22,.74,coarseVein))
              *(1.+.63*(smallVein-.5));
 float plume=lane*(.14+.44*broad)*cloud;
 float spur=.14*exp(-abs(latitude-.21*contour+.24*folds)*4.6)*smoothstep(.46,.72,.65*folds+.35*wisps);
 float dust=(plume+spur)*mix(.30,1.,rupture)*detail;

 // Two extended regions in the galactic plane, with soft asymmetric
 // edges, keep the gold clustered. Violet is the zone where the cooler
 // envelope and the warm cloud overlap, not a separate coloured stripe.
 vec3 warmCenter=normalize(vec3(.89,.07,.45));
 vec3 warmCompanion=normalize(vec3(-.67,.03,-.74));
 float driftHue=(contour-.5)*.27+(dustCloud(q*1.8+vec3(2.2,7.1,4.2))-.5)*.19;
 float warmField=max(dot(q,warmCenter)+driftHue,dot(q,warmCompanion)+driftHue-.15);
 float gold=smoothstep(.77,.975,warmField);
 float outer=smoothstep(.07,.46,abs(latitude)+.14*(contour-.5));
 vec3 blue=vec3(.11,.39,.93), violet=vec3(.38,.29,.70);
 vec3 amber=vec3(1.03,.63,.42), pearl=vec3(1.15,.84,.66);
 vec3 cool=mix(violet,blue,outer);
 vec3 warm=mix(amber,pearl,smoothstep(.20,.43,dust));
 vec3 light=mix(cool,warm,gold*(1.-.59*outer));
 vec3 haze=1.88*dust*light+lane*vec3(.012,.021,.039)+vec3(.009,.016,.031);
 float starDensity=clamp(.40*lane+.90*dust,0.,1.);
 vec3 stars=starPopulation(uv,gx,gy,vec2(512.,256.),13.8,mix(.064,.24,starDensity),1.45)
           +starPopulation(uv,gx,gy,vec2(1024.,512.),43.3,mix(.052,.31,starDensity),.89)
           +starPopulation(uv,gx,gy,vec2(2048.,1024.),71.3,mix(.039,.40,starDensity),.53)
           +starPopulation(uv,gx,gy,vec2(4096.,2048.),91.6,mix(.039,.43,starDensity),.29);
 return haze+1.16*stars;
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
