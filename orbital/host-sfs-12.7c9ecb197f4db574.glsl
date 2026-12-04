#version 300 es
precision highp float;
in vec2 screen;
out vec4 pix;
uniform int eva;
uniform int photo;
uniform sampler2D earthMap;
{{orbital:0}}
{{orbital:1}}
{{orbital:2}}
uniform int upgradedSky;
uniform vec4 orbitCenter;
float hash(vec2 p){return fract(sin(dot(p,vec2(157.1,113.7)))*43758.5453);}
float noise(vec2 p){vec2 q=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(q),hash(q+vec2(1,0)),u.x),mix(hash(q+vec2(0,1)),hash(q+vec2(1,1)),u.x),u.y);}
void main(){
 vec3 p=normalize(vec3(screen/optics,-1.));
 p.xy=vec2(roll.x*p.x-roll.y*p.y,roll.y*p.x+roll.x*p.y);
 vec3 q=vec3(p.x,basis.z*p.y-basis.w*p.z,basis.w*p.y+basis.z*p.z);
 vec3 ray=vec3(basis.x*q.x-basis.y*q.z,q.y,basis.y*q.x+basis.x*q.z);
 // Magnitudes concentrated below the helmet's daylight exposure.
 vec2 st=vec2(atan(ray.x,-ray.z),asin(ray.y))*118.;
 vec2 stCell=floor(st);
 float occupancy=hash(stCell+13.1);
 vec3 color=vec3(.0018,.0025,.0040)+vec3(.0011,.0017,.0027)*max(0.,-ray.y);
 if(occupancy>.987){
   vec2 center=.23+.54*vec2(hash(stCell+vec2(4.2,71.8)),hash(stCell+vec2(57.1,5.4)));
   vec2 displacement=fract(st)-center;
   float magnitude=hash(stCell+97.1);
   float radius=.052+.104*magnitude*magnitude;
   float psf=exp(-dot(displacement,displacement)/(radius*radius));
   vec3 spectrum=mix(vec3(1.,.81,.64),vec3(.66,.82,1.),hash(stCell+49.7));
   color+=spectrum*psf*(.050+.62*pow(magnitude,3.));
 }
 if(eva==1&&upgradedSky==1){
   vec3 stars=starReady==1?color*.81+orbitalStars(ray):color;
   pix=vec4(orbitalExterior(ray,stars,orbitCenter.xyz,orbitCenter.w),1.);return;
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
