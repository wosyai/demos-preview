#version 300 es
precision highp float;
in vec2 screen;
out vec4 pix;
uniform int eva;
uniform int photo;
uniform sampler2D earthMap;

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


const vec3 sunDir=vec3(0.4817131,0.3512492,0.8028552);
vec3 lightClip(vec3 p){
 vec3 q=p-vec3(0.0000000,0.3000000,-5.0000000);
 return vec3(dot(q,vec3(0.8574929,0.0000000,-0.5144958))/6.4000000,
             dot(q,vec3(-0.1807162,0.9362820,-0.3011937))/6.4000000,
            -dot(q,sunDir)/14.0000000);
}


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
vec3 starPopulation(vec2 uv,vec2 gx,vec2 gy,vec2 bins,float seed,float skyDensity,float peak,vec3 unresolvedTint,bool nearby){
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
 float radius=nearby?.59+1.21*light*light:.95+.75*light;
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
 const mat3 galaxy=mat3(0.8124226,-0.5092981,0.2838750,0.5136543,0.8555399,0.0648896,-0.2759145,0.0930958,0.9566631);
 vec3 q=galaxy*ray;
 vec2 uv=vec2(atan(q.x,-q.z)*.159154943+.5,acos(clamp(q.y,-1.,1.))*.318309886);
 vec2 gx=dFdx(uv),gy=dFdy(uv);
 gx.x-=round(gx.x);gy.x-=round(gy.x);
 float angularPixel=max(length(dFdx(q)),length(dFdy(q)));
 // Define the silhouette with angular geometry first. Small-scale noise
 // never moves the galactic spine, the edge of the fan, or a light peak.
 vec3 axis=normalize(vec3(.03,.87,.49));
 vec3 coreDir=normalize(vec3(.98,.02,-.18));
 float longitude=dot(q,coreDir);
 vec3 tangent=normalize(cross(axis,coreDir));
 float t=atan(dot(q,tangent),longitude);
 float latitude=dot(q,axis);
 float fanOpen=smoothstep(.04,.88,-t)*(1.-smoothstep(.97,1.65,-t));
 float taper=exp(-skySquared((t-.16)*1.68));
 float center=.031+.052*sin(2.25*t+.4)+.024*sin(5.6*t+1.2);
 // Periodic stellar plane: all domain noise is evaluated in world-space
 // direction, not raw longitude. The same gas structures cross the rear seam.
 vec3 p0=q*7.8;
 float roll=resolvedDust(p0+vec3(9.2,1.4,2.7),angularPixel,7.8)-.5;
 float billows=resolvedDust(q*24.4+vec3(1.8,8.1,14.4),angularPixel,24.4)-.5;
 float ripple=resolvedDust(q*57.0+vec3(6.2,12.3,9.7),angularPixel,57.)-.5;
 float ringCenter=.022+.052*sin(2.*t+.4)+.024*sin(6.*t+1.2);
 float facing=smoothstep(-.34,.76,longitude);
 float foldedCenter=mix(ringCenter,center,facing)+.107*roll+.035*billows+.012*ripple;
 float warp=latitude-foldedCenter;
 float radiusLeft=.052+.119*fanOpen+.024*taper;
 float bay=smoothstep(-.24,.12,t)*(1.-smoothstep(.25,.64,t));
 float radiusRight=.066+.289*fanOpen+.127*taper-.040*bay;
 float fringe=resolvedDust(q*18.1+vec3(1.6,28.2,3.7),angularPixel,18.1);
 // Broad off-axis cloud trunks are anchored in world direction rather
 // than the ribbon coordinate. Their outer contour splits into fingers
 // as the sightline moves across the plane, without circular cutouts.
 vec3 gasDomain=q+axis*(.074*roll+.030*billows)+tangent*(.050*fringe-.025);
 float trunk=resolvedDust(gasDomain*11.4+vec3(11.8,3.7,6.2),angularPixel,11.4);
 float tumbling=resolvedDust(gasDomain.zxy*22.+vec3(4.1,16.0,7.8),angularPixel,22.);
 float cloudShoulder=smoothstep(.28,.72,.69*trunk+.31*tumbling);
 float widthWarp=mix(.75,1.46,smoothstep(.19,.77,fringe+.27*billows));
 widthWarp*=mix(.88,1.17,cloudShoulder);
 float signedProfile=warp/(widthWarp*mix(radiusLeft,radiusRight,smoothstep(-.024,.024,warp)));
 float band=exp(-1.38*signedProfile*signedProfile);
 float veil=exp(-1.07*abs(signedProfile));
 float fan=fanOpen*exp(-skySquared((warp-.094-.038*sin(4.2*t))/(.105+.125*fanOpen)));
 float visibleSide=smoothstep(-.13,.80,longitude);
 float farSide=1.-visibleSide;
 // An asymmetric continuous ring, not a copy of the near view behind us.
 // Rear clumps are narrower and sparser but join the near wings at both
 // shoulders. The brightness envelope and actual gas ridges are separate.
 float secondary=resolvedDust(q*13.+vec3(14.,19.,5.),angularPixel,13.);
 float rearWidth=.070+.063*secondary+.043*roll;
 float rearSpine=exp(-1.4*skySquared(warp/rearWidth));
 float offshootBend=.088*(trunk-.48)+.073*billows+.031*ripple;
 float offshoot=exp(-skySquared((warp-.085+offshootBend)/(.063+.072*cloudShoulder)));
 float rail=.26+.55*smoothstep(.27,.71,secondary);
 float offshootGather=smoothstep(.29,.76,.53*trunk+.29*tumbling+.18*secondary);
 float ringGas=farSide*(rearSpine*(.41+.72*rail)+(.07+.39*offshootGather)*offshoot);
 // A separate rear layer follows the same plane through the longitude
 // seam; its outer bank is a broken cloud, not a second parallel stripe.
 float rearBend=.13*(trunk-.46)+.085*billows+.04*ripple+.07*sin(3.*t+.51);
 float faintBank=exp(-1.1*skySquared((warp+.123+rearBend)/(.097+.106*secondary)));
 float rearGather=smoothstep(.28,.76,.47*secondary+.31*trunk+.22*tumbling);
 float rearCloud=farSide*faintBank*(.08+.55*rearGather)*(.48+.52*cloudShoulder);
 // Give the far bank distinct rising clouds rather than two rails
 // following the same centerline. Keep all shaping periodic in t.
 float branchAngle=sin(2.*t+.22)+.31*sin(5.*t-1.15);
 float rearReach=.109+.094*trunk+.051*branchAngle;
 float lifted=warp-rearReach+.093*roll+.034*ripple;
 float crestGather=smoothstep(.41,.76,.49*trunk+.34*secondary+.17*tumbling);
 float rearCrest=farSide*crestGather*exp(-skySquared(lifted/(.041+.063*secondary)));
 float liftedTip=warp-rearReach-.084+.073*branchAngle+.10*billows;
 float crestTip=rearCrest*exp(-skySquared(liftedTip/(.051+.077*cloudShoulder)));
 float rearShoulder=rearCrest*(.27+.47*cloudShoulder)+crestTip*.62;

 // Overlapping, elongated lobes connect at a positive luminous floor.
 // This makes knots peaks along the existing silhouette, not closed blobs.
 float heartLine=.035-.052*sin(2.7*t+.67);
 float knots=resolvedDust(q*36.+vec3(18.7,0.2,14.4),angularPixel,36.);
 // Cloud masses lean toward each other around the core. The narrower
 // and wider gathers use related but not identical offsets and widths.
 float spineSupport=smoothstep(.48,.86,longitude);
 float spineCrossing=spineSupport*(.035*sin(7.1*t+.36)+.098*(trunk-.5)+.049*(tumbling-.5)+.025*billows);
 float spineFlare=spineSupport*(.030*(cloudShoulder-.43)+.015*sin(9.1*t-.43));
 float crest=warp-heartLine+.065*billows-.028*(knots-.5)+spineCrossing;
 float coreProfile=.60*exp(-skySquared(crest/(.049+.089*fanOpen+spineFlare)))
                   +.40*exp(-skySquared((warp-heartLine-.064*(fringe-.40)+.54*spineCrossing)/(.092+.102*fanOpen+.62*spineFlare)));
 float longGlow=(.43+.20*taper+.28*fanOpen)*coreProfile;
 float upperKnot=exp(-skySquared((t-.17)*6.1))*coreProfile;
 float lowerKnot=exp(-skySquared((t+.64)*4.65))
                 *exp(-skySquared((warp-.015)/(.084+.102*fanOpen)));
 float lobe=exp(-skySquared((t+.27)*4.25))
           *exp(-skySquared((warp-.087-.033*sin(3.1*t))/.114));
 float centerLift=exp(-skySquared((t+.075)*8.1))
                  *exp(-skySquared((warp-.079)/.088));
 // A tapered spine links distinct complexes. Keep a dim base between
 // them; the wider warm end is a collection of overlapping gas banks.
 float widen=1.-smoothstep(-.59,.16,t+.12*(trunk-.5));
 float spineGroup=.54+.46*smoothstep(.25,.69,.56*trunk+.27*cloudShoulder+.17*tumbling);
 float hotShape=mix(.39,.63,widen)*spineGroup*longGlow
               +.25*upperKnot+.72*lowerKnot+.24*lobe+.63*centerLift;
 float hueSide=smoothstep(-.056,.193,warp);
 vec3 diffusePigment=mix(vec3(.52,.32,.48),vec3(.12,.34,.85),hueSide);
 vec3 baseLight=visibleSide*(
   diffusePigment*(.104*veil+.26*band+.257*fan)
   +vec3(.93,.64,.53)*hotShape*.76
   +vec3(.08,.24,.64)*.16*taper*exp(-skySquared((warp-.203)/.103)));

 // Texture follows the flow. It can brighten the shape but does not cut
 // black gaps into it. The same populations account for stars and glow.
 vec3 p=vec3(sin(t)*13.,warp*25.,cos(t)*13.)+vec3(3.4,5.7,7.2);
 float folds=resolvedDust(p*2.2+vec3(2.7,9.1,4.8),angularPixel,48.);
 float flecks=resolvedDust(p.zxy*6.7+vec3(5.3,2.2,1.7),angularPixel,150.);
 float grain=resolvedDust(p.yzx*16.+vec3(7.1,4.5,2.2),angularPixel,336.);
 float lace=resolvedDust(p*35.+vec3(2.2,7.7,12.0),angularPixel,670.);
 float microCluster=smoothstep(.23,.78,.28*folds+.33*flecks+.26*grain+.13*lace);
 float population=clamp(visibleSide*(.68*band+.43*fan+.29*hotShape)+.43*ringGas,0.,1.);
 float details=.72*microCluster+.28*grain;
  // Narrow streaks brighten portions of the continuous body, with
 // distinct orientation from the extinction veins.
 float flowCoord=warp+.045*sin(8.*t)+.022*sin(21.*t+.5)+.031*billows;
 float crossFlow=warp-.051*sin(11.*t-.65)+.018*sin(28.*t)+.026*ripple;
 float curls=resolvedDust(vec3(sin(t)*27.,crossFlow*71.,cos(t)*27.)+vec3(8.3,1.9,11.2),angularPixel,84.);
 float stringer=resolvedDust(vec3(sin(t)*18.,flowCoord*126.,cos(t)*18.)+vec3(2.6,6.8,1.7),angularPixel,151.);
 float resolvedStructure=.42*stringer+.28*curls+.19*folds+.11*grain;
 float highlight=smoothstep(.31,.82,resolvedStructure);
 float turbulence=smoothstep(.23,.76,.42*folds+.25*flecks+.17*grain+.16*knots);
 float bodyFlow=smoothstep(.19,.84,.29*folds+.23*curls+.17*flecks+.11*knots+.20*cloudShoulder);
 // These lobes attach to the fan and lean across, rather than repeating
 // its central curve. Their internal edge gains detail toward zoom.
 float gasFace=warp-.105-.089*(trunk-.5)+.037*(tumbling-.5);
 float plume=smoothstep(.33,.71,.62*tumbling+.38*flecks)*
             exp(-skySquared(gasFace/(.071+.087*fanOpen)))*
             (.27+.73*cloudShoulder)*( .32+.68*fanOpen);
 // Broad gas fronts peel from the busy hemisphere and feather into the
 // diffuse shoulders. Each is a different oblique family; the same
 // mottled ramp that textures its light also groups the distant stars.
 float foreReach=exp(-skySquared((t+.38)*2.45));
 float oblique=warp-.163-.133*sin(2.8*t+.6)-.103*(trunk-.5)
                         -.049*(tumbling-.5)-.026*(flecks-.5);
 float lee=warp+.119+.087*sin(3.9*t-1.)+.105*(secondary-.5)
                     -.038*(folds-.5)+.016*(grain-.5);
 float fingerPatches=smoothstep(.26,.79,.39*cloudShoulder+.33*folds+.18*curls+.10*grain);
 float wakePatches=smoothstep(.30,.75,.37*trunk+.26*knots+.22*flecks+.15*lace);
 float frontSpurs=foreReach*visibleSide*(
   .61*exp(-1.28*skySquared(oblique/(.063+.073*cloudShoulder)))*fingerPatches
   +.39*exp(-1.52*skySquared(lee/(.048+.084*fringe)))*wakePatches);
 float canopy=exp(-skySquared((latitude-.154-.29*(trunk-.5))/.37));
 float satGas=canopy*frontSpurs;
 float glowBridge=visibleSide*exp(-skySquared((latitude-center-.035)/(.10+.10*fanOpen)))*
                  (.78+.22*smoothstep(.18,.71,fringe));
 // Separate cloud complexes have their own headings, edges and scales;
 // a thin galactic bridge connects them, but they do not just tint the
 // same central contour. The domains are direction-space, continuous at
 // the turn seam and resolvable at different angular magnifications.
 float shoulderX=t+.58+.17*warp;
 // Distort each mass along its own tangent. This gives the shoulder
 // scalloped protrusions instead of another uniformly parallel band.
 float surge=resolvedDust(q.yzx*39.+vec3(12.5,4.7,27.6),angularPixel,39.)-.5;
 float sweep=resolvedDust(q.zxy*71.+vec3(7.3,22.1,5.9),angularPixel,71.)-.5;
 float shoulderY=warp-.180+.38*shoulderX+.113*(trunk-.5)+.061*surge+.026*sweep;
 float shoulderMass=exp(-1.11*(skySquared(shoulderX/.26)+skySquared(shoulderY/(.110+.058*cloudShoulder))));
 float flareX=t+.17-.57*warp;
 float flareY=warp+.041-.52*flareX+.093*(tumbling-.5)-.047*surge+.022*sweep;
 float flareMass=exp(-1.19*(skySquared(flareX/.29)+skySquared(flareY/.088)));
 float emberX=t-.19-.25*warp;
 float emberY=warp-.040+.92*emberX+.065*(ripple-.5)-.020*sweep;
 float emberMass=exp(-1.10*(skySquared(emberX/.15)+skySquared(emberY/.13)));
 float gasShape=clamp(.61*shoulderMass+.80*flareMass+.71*emberMass,0.,1.);
 float billowEdges=smoothstep(.21,.77,.33*curls+.26*folds+.19*flecks+.22*(surge+.5));
 float filamentEdges=smoothstep(.29,.76,.47*stringer+.36*flecks+.17*grain);
 vec3 gasComplex=visibleSide*(
   vec3(.42,.28,.60)*shoulderMass*(.24+.76*billowEdges)
   +vec3(.65,.37,.34)*flareMass*(.45+.55*filamentEdges)
   +vec3(.70,.44,.37)*emberMass*(.35+.65*billowEdges));
 // Finer gas cells warp independently in direction-space. Their peaks
 // gather on the existing lobes rather than making continuous ridges
 // from one edge of the front to the other.
 float gastips=0.;
 if(visibleSide*gasShape>.0012){
  vec3 shellDomain=q+axis*(.032*surge+.016*sweep)+tangent*(.044*billows+.017*ripple);
  float gasCells=resolvedDust(shellDomain*90.+vec3(14.4,11.5,2.5),angularPixel,90.);
  float gasLace=resolvedDust(shellDomain.yzx*198.+vec3(7.2,2.6,23.4),angularPixel,198.);
  gastips=smoothstep(.43,.80,.66*gasCells+.34*gasLace);
 }
 // Wind around the cloud fronts lifts nested knots outside the densest
 // ridges. The three scale bands share a curved domain, so a close view
 // reveals correlated tendrils instead of disconnected noise or holes.
 float knotCloud=0.;
 float knotLight=0.;
 if(visibleSide*gasShape>.004){
  vec3 gust=normalize(q+axis*(.095*surge+.051*billows)+tangent*(.087*trunk-.037));
  float strata=resolvedDust(gust*25.+vec3(13.7,4.9,23.1),angularPixel,25.);
  vec3 wick=gust+axis*(.023*(strata-.5)+.022*sweep)
                 +tangent*(.026*surge-.031*(tumbling-.5));
  float veins=resolvedDust(wick.yzx*64.+vec3(17.5,2.8,9.1),angularPixel,64.);
  float sparks=resolvedDust(wick.zxy*147.+vec3(11.3,6.2,14.7),angularPixel,147.);
  float diffuseShoulder=smoothstep(.10,.31,gasShape)*(1.-smoothstep(.32,.67,gasShape))*(1.-smoothstep(.26,.62,band));
  knotCloud=diffuseShoulder*smoothstep(.39,.72,.74*strata+.26*veins);
  knotLight=knotCloud*smoothstep(.39,.755,.64*veins+.36*sparks);
 }
 float pinkLobes=visibleSide*(.90*flareMass+.66*emberMass);
 float purpleLobes=visibleSide*.72*shoulderMass;
 float taperBridge=.65+.27*gasShape+.13*billowEdges;

 // Emissive billows carry the same flow from large coherent structures to
 // narrow corrugations. Leave a floor so gas never becomes a cutout.
 vec3 backLight=mix(vec3(.28,.17,.34),vec3(.10,.26,.52),smoothstep(-.025,.115,warp+.05*roll));
 // One flowing 3-D domain carries the nebular fronts from broad billows
 // down to fine curved filaments. Fine cells ride the flow instead of
 // adding independent coloured speckle to the image.
 vec3 stream=q+axis*(.086*surge+.048*sweep+.048*roll)
              +tangent*(.098*(trunk-.5)+.056*(tumbling-.5));
 float crestField=resolvedDust(stream*31.+vec3(9.7,7.3,28.1),angularPixel,31.);
 vec3 curlPoint=stream+axis*(.046*(crestField-.5))+.024*q.zxy;
 float whorl=resolvedDust(curlPoint*82.+vec3(18.1,4.0,3.7),angularPixel,82.);
 float threadField=resolvedDust((curlPoint+tangent*(.023*(whorl-.5)))*179.
                                +vec3(11.4,16.2,4.9),angularPixel,179.);
 float contour=crestField+.32*(whorl-.5)+.14*(threadField-.5);
 float foldsLit=(1.-smoothstep(.022,.115,abs(contour-.57)))
                 *smoothstep(.31,.65,.76*whorl+.24*threadField);
 float breathingSpace=smoothstep(.12,.40,gasShape)*(1.-smoothstep(.50,.86,gasShape));
 float gasTendrils=visibleSide*breathingSpace*foldsLit;
 // The front fan has another family of plumes across the large
 // curvature. Their broad anchors and short ridges bend together with
 // zoom; they contribute light instead of punching holes into the gas.
 float fieldGate=visibleSide*foreReach*smoothstep(.16,.48,gasShape)
                 *(1.-smoothstep(.61,.88,gasShape));
 float crossFilaments=0.;
 if(fieldGate>.002){
  vec3 wind=q+axis*(.072*roll+.052*surge)+tangent*(.063*(trunk-.5)+.044*sweep);
  float anchors=resolvedDust(wind*17.+vec3(9.1,16.4,8.6),angularPixel,17.);
  vec3 riser=wind+axis*(.061*(anchors-.5))+.019*q.yzx;
  float whips=resolvedDust(riser*52.+vec3(17.1,.8,14.2),angularPixel,52.);
  float downs=resolvedDust((riser+tangent*(.035*(whips-.5)))*129.+vec3(2.9,11.8,17.7),angularPixel,129.);
  float shoulders=.67*anchors+.33*whips;
  float ridge=1.-smoothstep(.037,.12,abs(.79*whips+.21*downs-.62));
  crossFilaments=fieldGate*smoothstep(.39,.70,shoulders)*ridge;
 }

 // A broader foreground-facing cloud skirt lifts the warm edge at two
 // different angles rather than following the narrow central dust lane.
 // The light remains additive and fades before the rear hemisphere.
 float skirtU=t+.21-.48*warp;
 float skirtV=warp+.133+.53*skirtU+.053*(trunk-.5)-.039*(folds-.5);
 float foregroundSkirt=exp(-1.05*(skySquared(skirtU/.285)+skySquared(skirtV/.148)));
 float coveU=t-.18-.39*warp;
 float coveV=warp+.086-.84*coveU-.072*(tumbling-.5)+.024*surge;
 float cove=exp(-1.22*(skySquared(coveU/.189)+skySquared(coveV/.109)));
 float skirtWeight=visibleSide*foregroundSkirt;
 float coveWeight=visibleSide*cove;
 vec3 cloudSkirt=vec3(0.);
 if(max(skirtWeight,coveWeight)>.002){
  vec3 bend=q+axis*(.082*(trunk-.5)+.055*roll)+tangent*(.057*(tumbling-.5)-.037*surge);
  float curled=resolvedDust(bend*26.+vec3(7.3,24.9,6.9),angularPixel,26.);
  float frayed=resolvedDust((bend+tangent*(.025*(curled-.5)))*68.+vec3(17.5,8.1,28.6),angularPixel,68.);
  float braided=resolvedDust((bend+axis*(.022*(frayed-.5)))*143.+vec3(12.9,18.9,5.8),angularPixel,143.);
  float shell=smoothstep(.33,.78,.53*curled+.29*frayed+.18*braided);
  float tendril=smoothstep(.40,.80,frayed*.56+braided*.44);
  cloudSkirt=skirtWeight*vec3(.42,.259,.275)*(.13+.51*shell+.20*tendril)
             +coveWeight*vec3(.43,.254,.350)*(.10+.34*shell+.29*tendril);
 }
 // Three displaced cloud heads have independent folds and build up
 // into a continuous front. Far layers show through instead of being
 // removed by the contour of an individual cloud.
 float facingDust=visibleSide*foreReach;
 vec3 tieredEmission=vec3(0.);
 float brokenRidge=0.;
 if(facingDust>.006){
  vec3 flow=q+axis*(.096*roll+.074*surge)+tangent*(.069*(trunk-.5)+.045*sweep);
  float swell=resolvedDust(flow*19.+vec3(3.,17.,22.),angularPixel,19.)-.5;
  float riffle=resolvedDust((flow+axis*swell*.048)*54.+vec3(7.,4.,35.),angularPixel,54.)-.5;
  float tuft=resolvedDust((flow+tangent*riffle*.027)*132.+vec3(5.,11.,8.),angularPixel,132.)-.5;
  float x=t+.43+.21*warp;
  float y=warp+.135+.36*x+.095*swell+.074*riffle+.037*tuft;
  // Curl one broad lobe into a wider head with a tapered tail. This
  // changes its contour, not the dust floor or the star density.
  float curl=.040*sin(9.5*x+.38)+.027*(swell-riffle);
  float neck=mix(.145,.228,smoothstep(-.12,.11,x+.057*tuft));
  float depth=mix(.197,.125,smoothstep(-.07,.14,x+.081*swell));
  float lower=exp(-1.05*(skySquared(x/neck)+skySquared((y+curl)/depth)));
  float u=t-.016-.64*warp;
  float v=warp+.117-.52*u+.105*swell-.055*riffle+.033*tuft;
  float middle=exp(-1.18*(skySquared(u/.161)+skySquared(v/.097)));
  float k=t-.29+.40*warp;
  float j=warp-.081+.73*k-.070*swell+.050*riffle-.031*tuft;
  float cap=exp(-1.23*(skySquared(k/.155)+skySquared(j/.082)));
  float sunlit=smoothstep(-.26,.30,.59*swell+.28*riffle+.13*tuft);
  float scallops=smoothstep(-.12,.35,.39*riffle+.28*tuft+.33*swell);
  // The broad warm end curls outward along the fan, rather than
  // spreading a uniform cloud across the adjoining blue field.
  float shelfT=t+.36-.53*warp+.064*riffle;
  float shelfCross=warp-.147-.78*shelfT+.14*swell+.070*riffle-.041*tuft;
  float shelfNeck=mix(.08,.144,1.-smoothstep(-.10,.16,shelfT+.061*tuft));
  float shelf=smoothstep(.23,.33,-t)*exp(-1.17*(skySquared(shelfT/.204)+skySquared(shelfCross/shelfNeck)));
  float shelfCells=smoothstep(-.26,.31,.34*swell+.38*riffle+.28*tuft);
  // Neighboring clouds overlap in depth but do not share a central ridge.
  vec3 foldsDomain=flow+axis*(.037*riffle-.026*sweep)+tangent*(.053*swell+.017*roll);
  float eddy=resolvedDust(foldsDomain*24.+vec3(15.2,6.1,27.9),angularPixel,24.)-.5;
  float curlLace=resolvedDust((foldsDomain+axis*.054*eddy)*78.+vec3(11.9,31.2,5.4),angularPixel,78.)-.5;
  float pocket=warp+.12+.25*x+.17*eddy+.065*curlLace;
  float frontIslands=exp(-1.16*(skySquared((x+.027*eddy)/.234)+skySquared(pocket/.104)));
  float gathered=smoothstep(-.10,.32,.71*eddy+.29*curlLace);
  float necks=smoothstep(-.09,.22,eddy+.29*riffle);
  brokenRidge=facingDust*frontIslands*(.46+.54*gathered);
  vec3 detached=frontIslands*vec3(.45,.25,.21)*(.11+.63*gathered+.29*necks);
  float gatherU=t+.12+.34*warp+.028*riffle;
  float branchBend=.12*tanh(4.6*gatherU)+.044*eddy+.027*curlLace;
  float gatheredSpan=warp-.043+branchBend+.054*swell;
  float branch=exp(-1.05*(skySquared(gatherU/.234)+skySquared(gatheredSpan/mix(.068,.133,sunlit))));
  float filament=resolvedDust((flow+axis*.045*eddy+tangent*.02*curlLace)*119.+vec3(32.7,11.5,5.8),angularPixel,119.)-.5;
  float layered=smoothstep(-.24,.32,.46*eddy+.31*curlLace+.23*filament);
  vec3 depthCloud=branch*mix(vec3(.12,.16,.36),vec3(.42,.24,.26),sunlit)*(.13+.65*layered);
  tieredEmission=facingDust*(detached+depthCloud+
    lower*vec3(.42,.226,.182)*(.22+.64*sunlit+.19*scallops)
   +middle*vec3(.44,.295,.283)*(.30+.55*scallops+.12*sunlit)
   +cap*vec3(.22,.22,.48)*(.22+.67*sunlit+.13*scallops)
   +shelf*vec3(.30,.19,.229)*(.14+.66*shelfCells+.12*scallops));
 }
 // An off-axis plume grows out of the broader end. Its outline is
 // displaced on three scales; at zoom the finer folds follow the same
 // flow instead of turning the outline into separate round holes.
 float plumeAlong=t+.45-.22*warp;
 float plumeSplit=.104+.159*smoothstep(-.19,.15,plumeAlong);
 float plumeAcross=warp+plumeSplit+.113*(trunk-.5)+.051*(whorl-.5)+.022*(threadField-.5);
 float plumeWidth=mix(.065,.137,smoothstep(.22,.74,cloudShoulder));
 float plumeBody=exp(-1.24*(skySquared(plumeAlong/.254)+skySquared(plumeAcross/plumeWidth)));
 float plumeEdges=smoothstep(.22,.80,.42*crestField+.35*whorl+.23*threadField);
 vec3 plumeLight=visibleSide*vec3(.44,.286,.243)*plumeBody*(.14+.66*plumeEdges+.26*foldsLit);
 vec3 emission=plumeLight+(.842-.166*visibleSide*foreReach-.68*brokenRidge)*baseLight*taperBridge*(.77+.49*details+.37*highlight*band+.36*bodyFlow+.33*turbulence)
              +vec3(.72,.47,.38)*.086*glowBridge
              +.30*gasComplex
              +.49*knotLight*gasComplex
              +tieredEmission
              +cloudSkirt*.82
              +crossFilaments*(gasComplex*.70+diffusePigment*.21)
              +gasTendrils*(gasComplex*.32+diffusePigment*.07)
              +visibleSide*vec3(.71,.40,.46)*(.31*plume)
              +gastips*(pinkLobes*vec3(.195,.121,.074)+purpleLobes*vec3(.080,.071,.176))
              +satGas*mix(vec3(.58,.30,.45),vec3(.16,.31,.67),hueSide)*.145
              +visibleSide*foreReach*band*(1.-microCluster)*vec3(.58,.36,.47)*.114
              +backLight*ringGas*(.38+.50*bodyFlow+.30*highlight)
              +backLight*rearCloud*(.24+.66*bodyFlow+.30*highlight)
              +backLight*rearShoulder*(.42+.66*bodyFlow+.30*details);

 // Staggered dust streams are continuous curves with variable widths.
 // The outer branch exits the bright fan instead of looping around a knot.
 float mainLine=.006+.043*sin(4.2*t+.92)+.018*sin(9.7*t-.5);
 float outerLine=mainLine-.041+.14*(1.-smoothstep(-.92,-.28,t));
 float feather=(flecks-.5)*.011+(grain-.5)*.006+(lace-.5)*.002;
 float mainSupport=smoothstep(-1.13,-.76,t)*(1.-smoothstep(.28,.78,t));
 float outerSupport=smoothstep(-1.06,-.84,t)*(1.-smoothstep(-.06,.28,t));
 float mainWidth=.006+.009*exp(-skySquared((t+.37)*3.8))+.004*folds+.003*sin(15.2*t);
 float outerWidth=.006+.008*fanOpen+.005*flecks;
 // Only the forward extinction streams need these independently folded strands.
 float foldBreak=.5, fracture=.5, segmentShear=0.;
 if(visibleSide>0.&&mainSupport+outerSupport>0.){
  vec3 foldedDust=q+.12*axis*(flecks-.5)+tangent*(.07*roll);
  float foldAnchor=resolvedDust(foldedDust*24.+vec3(7.1,13.6,21.3),angularPixel,24.);
  foldBreak=resolvedDust((foldedDust+.041*axis*(foldAnchor-.5))*79.+vec3(23.2,4.1,9.4),angularPixel,79.);
  fracture=smoothstep(.30,.73,.60*foldAnchor+.40*foldBreak);
  segmentShear=.027*(foldAnchor-.5)+.011*(foldBreak-.5);
 }
 float extinctionShape=warp-mainLine+feather-.022*(fringe-.5)+.019*roll+segmentShear;
 float mainDepth=mainSupport*(.46+.54*fracture)*exp(-pow(abs(extinctionShape)/mainWidth,1.43))
                 *(.22+.46*folds+.23*flecks)*(.31+.69*smoothstep(.26,.73,knots+.3*fringe));
 float forkDepth=outerSupport*(.38+.62*smoothstep(.14,.63,foldBreak))*exp(-pow(abs(warp-outerLine-.74*feather+.61*segmentShear)/outerWidth,1.52))
                 *(.41+.19*grain+.13*folds);
 float rearVein=ringGas*exp(-pow(abs(warp-.018-.077*billows+.021*ripple)/(.012+.012*secondary),1.42));
 float transmission=exp(-1.21*visibleSide*(mainDepth+.79*forkDepth)-.51*rearVein);
 vec3 dusk=vec3(.009,.020,.046);
 // Dense local knots are resolved into individual distant sources as
 // they grow, rather than becoming smooth light painted on top of the sky.
 float starlightClusters=visibleSide*gasShape*
   smoothstep(.29,.73,.46*cloudShoulder+.26*curls+.18*flecks+.10*grain);
 // Star nurseries occupy off-axis gathers in the existing cloud
 // complexes. The visible concentrations run across their contours
 // and contain crisper nested mist at camera zoom.
 float nurseryU=t+.26-.67*warp;
 float nurseryV=warp-.055-.48*nurseryU-.067*(trunk-.5)-.053*roll;
 float nursery=visibleSide*exp(-1.17*(skySquared(nurseryU/.239)+skySquared(nurseryV/.104)));
 float nurseryClumps=nursery*smoothstep(.21,.82,.45*trunk+.25*knots+.19*flecks+.11*grain);
 float galacticDensity=clamp(population*(.48+.45*microCluster)+.085*visibleSide*plume+.25*satGas+
   (.11+.23*knotCloud)*visibleSide*gasShape+.38*starlightClusters+.12*nurseryClumps,0.,1.);
 vec3 integratedTint=mix(vec3(.24,.29,.47),vec3(.48,.37,.30),clamp(.92*hotShape,0.,1.));
 vec3 distant=starPopulation(uv,gx,gy,vec2(1536.,768.),71.3,mix(.023,.75,galacticDensity),.50,integratedTint*.23,false)
            +starPopulation(uv,gx,gy,vec2(3072.,1536.),91.6,mix(.018,.89,galacticDensity),.33,integratedTint*.34,false)
            +starPopulation(uv,gx,gy,vec2(6144.,3072.),21.7,mix(.008,.93,galacticDensity),.25,integratedTint*.45,false);
 vec3 nebula=dusk+vec3(.006,.012,.024)*(visibleSide*veil+.22*ringGas)+emission*transmission;
 nebula=nebula/(1.+.42*nebula);
 vec3 sky=nebula+distant*(.10+.90*transmission);
 // Scattered nearby points are physically in front of the dust; they
 // remain independent of the distant galactic clusters.
 // Nearby stars are not a uniformly sprinkled sheet: a broad
 // two-scale angular density field leaves recognizable sparse patches.
 // It has no dependence on nebular emission or extinction.
 float neighborhood=.70*dustCloud(q*6.2+vec3(10.4,1.7,8.0))
                   +.30*dustCloud(q*17.0+vec3(3.1,21.8,5.2));
 float stellarZone=exp(-1.7*skySquared((latitude+.03)/.54));
 float cluster=smoothstep(.30,.72,neighborhood);
 float clusterFields=.64*cluster+.36*cluster*cluster;
 float smallDensity=mix(.061,.245,.20*stellarZone+.80*clusterFields);
 vec3 foreground=starPopulation(uv,gx,gy,vec2(512.,256.),13.8,mix(.023,.099,clusterFields),1.62,vec3(0.),true)
               +starPopulation(uv,gx,gy,vec2(1024.,512.),43.3,smallDensity,1.29,vec3(0.),true);
 // Foreground stars sit in front of the nebula. Blend toward their own
 // near-white light, without inheriting the tint or being veiled by dust.
 foreground=vec3(1.)-exp(-2.2*foreground);
 return sky+(1.-sky)*foreground;
}
vec3 orbitalMoon(vec3 backdrop,vec3 ray,vec3 sun) {
  // Showcase angular size, independent of the orbital dynamics.
  vec3 M=normalize(vec3(0.76,0.57,-0.31));
  vec3 d=ray-M;
  float chord2=dot(d,d);
  const float r2=0.00372906;
  float edgeAA=max(fwidth(chord2),.000001);
  if(chord2>=r2+edgeAA*.65)return backdrop;
  float cover=1.-smoothstep(r2-edgeAA*.65,r2+edgeAA*.65,chord2);
  vec3 right=normalize(cross(M,vec3(0.,1.,0.)));
  vec3 up=cross(right,M);
  vec2 disk=vec2(dot(ray,right),dot(ray,up))/0.06104854;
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
  float discRadius2=0.0009869;
  float discAA=max(fwidth(s2),.000001);
  float disc=1.-smoothstep(discRadius2-discAA*.55,discRadius2+discAA*.55,s2);
  float beyond=max(0.,s2-discRadius2);
  // Two analytic scales from one reciprocal: broad warm corona, bright inner glare.
  float glareWing=max(0.,1.-s2*.32/.049)/(1.+beyond*410.);
  float glareCut=1.-smoothstep(.016,.049,s2);
  vec3 glare=(vec3(.40,.24,.13)*glareWing+vec3(0.4600,0.3400,0.2300)*glareWing*glareWing*glareWing)*glareCut;
  float limbDark=.88+.12*sqrt(max(0.,1.-s2/discRadius2));
  // Composite the opaque photosphere over optical scatter. Adding saturated
  // inner glare to the disk would erase its limb darkening before tone clamp.
  vec3 disk=vec3(1.0000,0.9700,0.9000)*limbDark;
  vec3 result=mix(orbitalMoon(backdrop,ray,S)+glare,disk,disc);

  // Closest approach: the ground can eclipse low air while leaving
  // higher air illuminated. Keep the aerosol belt tighter than blue air.
  if(arc<=0.)return clamp(result,0.,1.);
  vec3 tangent=arc*ray-C;
  float tangentDist=max(length(tangent),.000001);
  // Measure optical column in reference Earth-radius units. Changing
  // apparent angular size changes direction, not the atmosphere's scale.
  const float atmosphereAnchor=0.796225470580;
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
      float gain=feather*(1.-smoothstep(5.,10.0,footprint));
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

uniform int upgradedSky;
uniform vec4 orbitCenter;
float hash(vec2 p){return fract(sin(dot(p,vec2(157.1,113.7)))*43758.5453);}
float noise(vec2 p){vec2 q=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(q),hash(q+vec2(1,0)),u.x),mix(hash(q+vec2(0,1)),hash(q+vec2(1,1)),u.x),u.y);}
void main(){
 vec3 p=normalize(vec3(screen/optics,-1.));
 p.xy=vec2(roll.x*p.x-roll.y*p.y,roll.y*p.x+roll.x*p.y);
 vec3 q=vec3(p.x,basis.z*p.y-basis.w*p.z,basis.w*p.y+basis.z*p.z);
 vec3 ray=vec3(basis.x*q.x-basis.y*q.z,q.y,basis.y*q.x+basis.x*q.z);
 if(eva==1&&upgradedSky==1){
   pix=vec4(orbitalExterior(ray,orbitalStars(ray),orbitCenter.xyz,orbitCenter.w),1.);return;
 }
 // Magnitudes concentrated below the helmet's daylight exposure.
 vec2 st=vec2(atan(ray.x,-ray.z),asin(ray.y))*118.;
 vec2 stCell=floor(st);
 float occupancy=hash(stCell+13.1);
 vec3 color=orbitalStars(ray);
 if(occupancy>.987){
   vec2 center=.23+.54*vec2(hash(stCell+vec2(4.2,71.8)),hash(stCell+vec2(57.1,5.4)));
   vec2 displacement=fract(st)-center;
   float magnitude=hash(stCell+97.1);
   float radius=.052+.104*magnitude*magnitude;
   float psf=exp(-dot(displacement,displacement)/(radius*radius));
   vec3 spectrum=mix(vec3(1.,.81,.64),vec3(.66,.82,1.),hash(stCell+49.7));
   color+=spectrum*psf*(.050+.62*pow(magnitude,3.));
 }
 if(eva==1){
   vec3 planet=normalize(vec3(.64,-1.11,-.48));
   float arc=dot(planet,ray);
   float edge=.605;
   float arcPixel=max(fwidth(arc),.00009);
   float surfaceVisible=smoothstep(edge-arcPixel*.65,edge+arcPixel*.65,arc);
   // Exponential slant-column falloff outside the photographic limb.
   float atmosphere=exp(-max(0.,edge-arc)*780.);
   vec3 air=vec3(.075,.33,.82);
   color=mix(color,air*.63,atmosphere*.66);
   if(arc>=edge-arcPixel){
     float dist=arc-sqrt(max(0.,arc*arc-edge*edge));
     vec3 n=normalize(dist*ray-planet);
     vec3 orb=vec3(.56*n.x-.8285*n.y,.8285*n.x+.56*n.y,n.z);
     vec2 geo=vec2(atan(orb.x,-orb.z)*.15915494+.46,acos(clamp(orb.y,-1.,1.))*.31830989);
     vec3 albedo=photo==1?texture(earthMap,geo).rgb:vec3(.055,.205,.37);
     float density=dot(albedo,vec3(.2126,.7152,.0722));
     float neutrality=1.-(max(albedo.r,max(albedo.g,albedo.b))-min(albedo.r,min(albedo.g,albedo.b)));
     float cloud=smoothstep(.30,.78,density)*smoothstep(.62,.96,neutrality);
     // The VIIRS composite already includes real clouds. Grade the water and
     // weather separately rather than superimposing uncorrelated cloud noise.
     vec3 water=albedo*vec3(.56,.85,1.13);
     vec3 weather=clamp((albedo-vec3(.035))*vec3(1.04,1.04,1.06)+.045,0.,1.);
     vec3 day=mix(water,weather,cloud);
     vec3 lightDir=normalize(vec3(.43,.61,.66));
     float solar=smoothstep(-.10,.70,dot(n,lightDir));
     float facing=max(0.,dot(n,-ray));
     float inner=exp(-facing*7.)*.60;
     float glint=pow(max(0.,dot(reflect(-lightDir,n),-ray)),38.)*(1.-cloud)*.040;
     day=day*(.64+.36*solar)+glint*vec3(.56,.72,1.);
     color=mix(color,mix(day,air,inner),surfaceVisible);
   }
   pix=vec4(color,1.);return;
 }
 vec3 up=normalize(vec3(.70,-.32,-.57));
 float arc=dot(up,ray);
 if(arc>.929){
  float radial=sqrt(max(0.,(1.-arc)/.071));
  vec2 geo=vec2(ray.x,ray.y)*25.+vec2(ray.z*12.,0.);
  float land=noise(geo*.49)*.68+noise(geo*1.56)*.23+noise(geo*3.3)*.09;
  float storm=noise(geo*vec2(1.,4.)+.66*noise(geo.yy*4.))*noise(geo*.49+8.);
  vec3 soil=mix(vec3(.20,.49,.55),vec3(.36,.57,.33),smoothstep(.51,.61,land));
  color=mix(vec3(.08,.30,.49),soil,.66);
  color=mix(color,vec3(.64,.80,.90),smoothstep(.25,.61,storm)*.85);
  float rim=smoothstep(.76,1.,radial);
  color=mix(color*.88,vec3(.40,.71,.89),rim*.68);
 }else if(arc>.916){color+=vec3(.07,.22,.37)*smoothstep(.916,.929,arc)*.61;}
 pix=vec4(color,1.);
}
