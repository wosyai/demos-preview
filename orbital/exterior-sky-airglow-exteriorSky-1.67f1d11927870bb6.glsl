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
 // A long, inclined galactic lane. The core is a continuous volume,
 // brightest near its centre; fine dust only modulates that volume.
 vec3 axis=normalize(vec3(.03,.87,.49));
 vec3 coreDir=normalize(vec3(.98,.02,-.18));
 float contour=dustCloud(q*3.0+vec3(7.2,2.8,4.1));
 float curl=dustCloud(q*6.6+vec3(2.3,6.2,1.8));
 float latitude=dot(q,axis)+(contour-.5)*.20+(curl-.5)*.11;
 float longitude=dot(q,coreDir);
 vec3 tangent=normalize(cross(axis,coreDir));
 float along=dot(q,tangent);
 // Broad emission, not a bright noise pattern with holes cut out of it.
 // A softer, wider skirt underlies three elongated, overlapping currents.
 float positiveEnd=smoothstep(-.66,.43,along);
 float width=mix(.093,.20,positiveEnd);
 float across=latitude/width;
 float envelope=exp(-.72*abs(across));
 float band=exp(-.98*across*across);
 float core=smoothstep(.49,.995,longitude)*band;

 // Stretch turbulence along the flow. It only adds and shapes detail
 // within the emission; it never drives an inverted extinction mask.
 vec3 p=vec3(along*5.1,latitude*17.2,longitude*7.2)+vec3(3.4,5.7,7.2);
 float clumps=dustCloud(p);
 float folds=resolvedDust(p.yzx*2.0+vec3(2.7,9.1,4.8),angularPixel,34.);
 float wisps=resolvedDust(p.zxy*3.8+vec3(5.3,2.2,1.7),angularPixel,65.);
 float filament=resolvedDust(p*6.9+vec3(8.1,1.2,3.7),angularPixel,119.);
 float grain=resolvedDust(p.yzx*14.+vec3(7.1,4.5,2.2),angularPixel,241.);
 float grit=resolvedDust(p.zxy*29.+vec3(.9,7.7,3.0),angularPixel,499.);
 float lace=resolvedDust(p*54.+vec3(2.2,7.7,12.0),angularPixel,928.);
 float fine=.39*filament+.30*grain+.20*grit+.11*lace;
 float structure=.26*clumps+.36*folds+.24*wisps+.14*fine;
 float current=across-(.29*(clumps-.5)+.17*(folds-.5));
 float spine=exp(-2.6*(current+.12)*(current+.12));
 float curlA=across-.48-.60*(contour-.5)-.16*(wisps-.5);
 float curlB=across+.57+.50*(curl-.5)+.16*(wisps-.5);
 float filamentA=exp(-4.0*curlA*curlA);
 float filamentB=exp(-3.2*curlB*curlB);
 float threads=.59*spine+.21*filamentA+.20*filamentB;
 float localCore=pow(smoothstep(.57,.995,longitude),1.7)*mix(.37,1.13,positiveEnd);
 float body=.16*envelope+.33*band+localCore*(.28*band+.88*threads);
 float ridge=.54*folds+.26*wisps+.20*fine;
 float trailA=across+.11-.87*(clumps-.5)-.42*(folds-.5)-.22*(grain-.5);
 float trailB=across-.36+.68*(contour-.5)+.31*(wisps-.5)+.16*(grit-.5);
 float wispyDust=.29*exp(-6.8*abs(trailA))+.20*exp(-7.4*abs(trailB));
 // The narrow ridges are light emitted by the cloud. They don't
 // subtract pixels, so their fine detail cannot produce a dark cutout.
 float resolvedTangle=smoothstep(.44,.81,.42*filament+.30*grain+.20*grit+.08*lace);
 float flowLight=(.18+.46*localCore)*(.50*filamentA+.50*spine)*resolvedTangle;
 float glow=(body*(.30+1.05*structure)*(1.+.68*(fine-.5))
           +(.29+.70*localCore)*threads*smoothstep(.41,.78,ridge)
           +flowLight)*(1.-wispyDust);

 // Cool diffuse light wraps the warm core. Let the strongest concentrations
 // turn pale peach while keeping the base navy and not turning it white.
 vec3 dusk=vec3(.009,.017,.041);
 vec3 blue=vec3(.11,.31,.82), violet=vec3(.41,.24,.62), rose=vec3(.63,.33,.49);
 vec3 hot=mix(vec3(1.02,.63,.56),vec3(1.09,.90,.78),smoothstep(.47,1.03,glow));
 float hueArc=smoothstep(.24,.76,.71*contour+.29*curl);
 vec3 cool=mix(blue,violet,hueArc);
 float roseVeil=smoothstep(.14,.77,band)*(.44+.23*positiveEnd);
 float warmth=smoothstep(.21,.82,localCore*(.38+.67*spine)+.11*contour);
 vec3 pigment=mix(mix(cool,rose,roseVeil),hot,warmth);
 vec3 nebula=dusk+vec3(.010,.020,.036)*envelope+pigment*(.94*glow/(1.+.80*glow));
 // Extinction applies gently to the most distant stars, not to the cloud
 // itself or the crisp, foreground star population.
 float opacity=.24*band*(.62+.38*structure);
 float concentration=clamp(.31*envelope+.69*band+.60*core,0.,1.);
 vec3 distant=starPopulation(uv,gx,gy,vec2(2048.,1024.),71.3,mix(.020,.44,concentration),.54)
            +starPopulation(uv,gx,gy,vec2(4096.,2048.),91.6,mix(.024,.51,concentration),.30);
 vec3 sky=nebula+distant*(1.-.65*opacity);
 vec3 foreground=starPopulation(uv,gx,gy,vec2(512.,256.),13.8,mix(.052,.23,concentration),1.69)
               +starPopulation(uv,gx,gy,vec2(1024.,512.),43.3,mix(.040,.31,concentration),1.18);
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
