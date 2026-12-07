
uniform int starReady;
uniform sampler2D starMap;
uniform float earthAngle;
uniform sampler2D moonMap;
uniform int moonReady;
uniform highp sampler2DArray earthFine;
uniform int earthPages[9];
uniform float earthTexelAngle;
uniform highp usampler2D anchorMap;

vec2 cdf(vec2 x){vec2 t=clamp(x,-1.,1.);return .5+t*(1.-.5*abs(t));}
float pixelTent(vec2 delta,vec2 width,float radius){
 vec2 cover=(cdf((delta+.5*width)/radius)-cdf((delta-.5*width)/radius))*radius/width;
 return cover.x*cover.y;
}
vec3 restoredCore(vec2 uv,vec2 gx,vec2 gy,out vec3 opticalDelta){
 opticalDelta=vec3(0.);
 vec2 p=vec2(fract(uv.x),clamp(uv.y,0.,.99999994))*(2.*vec2({{sky:43:2:1}}));
 ivec2 bin=ivec2(p*.5);
 highp uvec4 code=texelFetch(anchorMap,bin,0);
 highp uint w=code.x|(code.y<<8u)|(code.z<<16u)|(code.w<<24u);
 if(w==0u)return vec3(0.);
 vec2 delta=p-(vec2(bin)*2.+1.+vec2(w&63u,(w>>6u)&63u)*{{sky:45:1:3}}-{{sky:46:1:1}});
 vec3 color=vec3((w>>12u)&31u,(w>>17u)&15u,(w>>21u)&15u)/vec3(31.,15.,15.);
 color=color*color*{{sky:47:1:9}};
 vec2 width=max(vec2(.001),(abs(gx)+abs(gy))*(2.*vec2({{sky:43:2:1}})));
 float r={{sky:48:1:2}}+float((w>>25u)&7u)*{{sky:49:1:2}};
 const float wide={{sky:50:1:1}};
 float sharp=float(w>>28u)/15.;
 // Concentrate the fitted lobe only where its angular width is resolved.
 // Each lobe has the same integrated energy; the catalog halo is unchanged.
 const float scale={{sky:51:1:3}};
 const float amount={{sky:52:1:3}};
 const vec2 resolution=vec2({{sky:53:2:3}});
 const vec2 extent=2.*vec2({{sky:43:2:1}});
 vec2 du=gx*extent,dv=gy*extent;
 float determinant=du.x*dv.y-du.y*dv.x;
 float area=abs(determinant);
 float sampling=max(width.x,width.y)/r;
 float core=pixelTent(delta,width,r);
 float haloWeight=1.;
 if(area>.000001&&sampling<resolution.y){
  float alignment=area/max(dot(abs(du),abs(dv).yx),.000001);
  float quality=smoothstep(0.,resolution.x,alignment);
  // Invert the local sky projection so wide-angle perspective does not
  // stretch the sharp lobe. Integrate it over the real framebuffer pixel.
  vec2 offset=vec2(dv.y*delta.x-dv.x*delta.y,du.x*delta.y-du.y*delta.x)/determinant;
  float projected=r/sqrt(area);
  float zoom=smoothstep(1.55,4.0,projected);
  haloWeight=1.-.93*zoom;
  float radius=mix(max(scale,projected*scale),.90,zoom);
  // Under optical magnification a point source stays a point, not a blown-up
  // atlas texel. Bound its peak, then integrate the same PSF over each pixel.
  float gain=min(3.0,(r*r)/(area*radius*radius));
  float intensity=sharp*max(color.r,max(color.g,color.b))*sqrt(gain);
  float transfer=mix(amount,1.,zoom)*quality*(1.-smoothstep(resolution.x,resolution.y,sampling));
  float brightness=min(1.,.90/max(.90,intensity));
  vec3 white=mix(color,vec3(dot(color,vec3(.2126,.7152,.0722))),.56);
  opticalDelta=sharp*transfer*(white*pixelTent(offset,vec2(1.),radius)*gain*brightness
                               -mix(color,vec3(dot(color,vec3(.2126,.7152,.0722))),.45)*core);
 }
 float halo=pixelTent(delta,width,wide)*(r/wide)*(r/wide);
 return color*(sharp*core+(1.-sharp)*halo*haloWeight);
}

// Continuous noise on the unit sphere: no UV seam or parallel phase bands.
float dustSeed(vec3 p){
 p=fract(p*vec3(.1031,.11369,.13787));
 p+=dot(p,p.yzx+19.19);
 return fract((p.x+p.y)*p.z);
}
float dustCloud(vec3 p){
 vec3 i=floor(p), f=fract(p);
 vec3 u=f*f*(3.-2.*f);
 vec2 e=vec2(0.,1.);
 return mix(
   mix(mix(dustSeed(i),dustSeed(i+e.yxx),u.x),
       mix(dustSeed(i+e.xyx),dustSeed(i+e.yyx),u.x),u.y),
   mix(mix(dustSeed(i+e.xxy),dustSeed(i+e.yxy),u.x),
       mix(dustSeed(i+e.xyy),dustSeed(i+e.yyy),u.x),u.y),u.z);
}

// A sparse layer of faint, unresolved stars, fixed in angular space. The
// support fits within its cell, so a draw never drops half a star at an edge.
float faintStars(vec2 uv,vec2 gx,vec2 gy,float density){
 const vec2 bins=vec2(2048.,1024.);
 vec2 point=vec2(fract(uv.x),clamp(uv.y,0.,.999999))*bins;
 vec2 cell=floor(point);
 vec2 width=max(vec2(.001),(abs(gx)+abs(gy))*bins);
 float footprint=max(width.x,width.y);
 float seed=dustSeed(vec3(cell,29.4));
 float appear=1.-smoothstep(.34,.73,footprint);
 if(appear<=0.||seed>mix(.115,.42,smoothstep(.014,.17,density)))return 0.;
 vec2 offset=(vec2(dustSeed(vec3(cell,13.8)),dustSeed(vec3(cell,41.2)))-.5)*.32;
 float r=.090+seed*.18;
 float energy=dustSeed(vec3(cell,54.3));
 return (.11+.50*energy*energy)*appear*
        pixelTent(fract(point)-.5-offset,width,r);
}

vec3 orbitalStars(vec3 ray) {
  const mat3 galaxy=mat3({{sky:20:9:7}});
  const vec3 luminance=vec3(.2126,.7152,.0722);
  vec3 q=galaxy*ray;
  vec2 uv=vec2(atan(q.x,-q.z)*.159154943+.5,acos(clamp(q.y,-1.,1.))*.318309886);
  vec2 gx=dFdx(uv),gy=dFdy(uv);
  gx.x-=round(gx.x); gy.x-=round(gy.x);
  vec3 opticalDelta;
  vec3 stars=restoredCore(uv,gx,gy,opticalDelta);
  vec3 plate=textureGrad(starMap,uv,gx,gy).rgb;
  // At close zoom, the photograph supplies only the diffuse light. Filter
  // residual texel peaks before adding back the analytically drawn stars.
  vec2 extent=2.*vec2({{sky:43:2:1}});
  float footprint=max(length(gx*extent),length(gy*extent));
  float resolved=1.-smoothstep(.50,1.30,footprint);
  if(resolved>0.){
   vec3 diffuse=textureLod(starMap,uv,1.65).rgb;
   plate=mix(plate,diffuse,resolved);
  }
  float density=dot(plate,luminance);
  float dust=smoothstep(.013,.115,density);
  float exposure=mix(.70,1.38,dust)*(1.-.28*smoothstep(.32,.77,density));
  vec3 blueDust=vec3(.18,.40,.92),violetDust=vec3(.71,.36,.54);
  vec3 cell=q*5.8;
  vec3 curl=vec3(dustCloud(cell+vec3(8.2,1.3,3.1)),
                 dustCloud(cell+vec3(2.7,10.4,6.0)),
                 dustCloud(cell+vec3(5.9,2.2,12.7)))-.5;
  vec3 cloud=cell+1.85*curl;
  float broad=dustCloud(cloud+vec3(8.1,4.7,2.4));
  float folds=dustCloud(cloud.yzx*2.08+vec3(13.7,9.3,2.9));
  float wisps=dustCloud(cloud.zxy*4.31+vec3(2.6,12.0,7.1));
  float pigment=smoothstep(.27,.73,.56*broad+.29*folds+.15*wisps);
  vec3 tint=mix(blueDust,violetDust,pigment);
  // Warm dust appears where the cloudy lane thickens, not as another
  // coloured screen band. The deep background keeps just a blue trace.
  float warm=smoothstep(.060,.190,density)*(.57+.43*broad);
  tint=mix(tint,vec3(1.12,.71,.43),warm);
  tint*=.82/max(dot(tint,luminance),.000001);
  vec3 diffuse=mix(vec3(density),plate,.65)*exposure;
  float veil=density*dust*(1.-smoothstep(.21,.68,density));
  vec3 starLight=mix(stars,vec3(dot(stars,luminance)),.45);
  vec3 night=vec3(.006,.013,.024)*(1.+.40*broad);
  float faint=faintStars(uv,gx,gy,density);
  return max(vec3(0.),starLight+opticalDelta)*1.12+diffuse+(1.-plate)*veil*tint
        +night+faint*vec3(.90,.96,1.);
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
