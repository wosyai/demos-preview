#version 300 es
precision highp float;
in vec3 color;
in vec2 material;
in vec3 world;
uniform vec3 eye;
uniform vec2 targetReceipt;
uniform vec3 targetLow;
uniform vec3 targetHigh;
uniform vec3 targetTags;
uniform int cargoControl;
uniform int equipmentMask;
uniform sampler2D pressureMap,fasciaMap,thermalMap;
out vec4 pixel;
uniform sampler2D stationShadow;
uniform int stationShadowLive;

const vec3 sunDir=vec3(0.4817131,0.3512492,0.8028552);
vec3 lightClip(vec3 p){
 vec3 q=p-vec3(0.0000000,0.3000000,-5.0000000);
 return vec3(dot(q,vec3(0.8574929,0.0000000,-0.5144958))/6.4000000,
             dot(q,vec3(-0.1807162,0.9362820,-0.3011937))/6.4000000,
            -dot(q,sunDir)/14.0000000);
}


float sunlightAt(vec3 pos){
 if(stationShadowLive==0)return 1.;
 vec3 p=lightClip(pos)*.5+.5;
 if(any(lessThan(p,vec3(.001)))||any(greaterThan(p,vec3(.999))))return 1.;
 vec2 texel=1./vec2(textureSize(stationShadow,0));
 float sum=0.;
 for(int y=-1;y<=1;++y){
  for(int x=-1;x<=1;++x){
   vec4 sampleDepth=texture(stationShadow,p.xy+vec2(x,y)*texel);
   float depth=stationShadowLive==2?dot(sampleDepth.rg,vec2(256.,1.))/257.:sampleDepth.r;
   sum+=step(p.z-.0015,depth);
  }
 }
 return sum/9.;
}


float grain(vec2 key){
 vec3 p=fract(vec3(key.xyx)*vec3(.1031,.1099,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float microfinish(vec2 p,vec2 footprint){
 vec2 grid=p*vec2(22.,71.);
 vec2 cell=floor(grid), local=fract(grid);
 float metal=.78+.4*grain(cell);
 float filament=1.-smoothstep(.12,.48,abs(local.y-.5));
 float detail=1.-smoothstep(.27,.85,max(footprint.x*22.,footprint.y*71.));
 return mix(1.,metal*(.91+.17*filament),detail);
}
vec3 originalFinish(vec2 p){
 float key=material.y;
 if(abs(key-.752)<.0002)return mix(vec3(1.),texture(pressureMap,p*1.75).rgb*1.37,.68);
 if(abs(key-.75625)<.0002)return mix(vec3(1.),texture(fasciaMap,p*2.2).rgb*1.53,.70);
 if(abs(key-.18375)<.0002||abs(key-.18525)<.0002)return mix(vec3(1.),texture(thermalMap,p*1.1).rgb*1.47,.63);
 return vec3(1.);
}
float insetGrid(vec2 p,vec2 repeat,vec2 footprint,float width){
 vec2 cell=abs(fract(p*repeat)-.5);
 vec2 aa=clamp(footprint*repeat,vec2(.01),vec2(.45));
 vec2 spacing=1.-smoothstep(vec2(.5-width)-aa,vec2(.5-width)+aa,cell);
 return spacing.x*spacing.y;
}
vec3 satelliteFinish(vec2 p,vec2 footprint){
 float tag=material.y;
 if(tag<1.3098||tag>1.3902)return vec3(1.);
 if(abs(tag-1.38)<.0002){
  float panes=insetGrid(p,vec2(2.1,4.0),footprint,.031);
  float traces=insetGrid(p,vec2(2.1,28.),footprint,.04);
  float paneVariation=grain(floor(p*vec2(2.1,4.0)));
  return mix(vec3(.44,.62,.70),mix(vec3(.72,.91,1.12),vec3(1.12,1.30,1.39),paneVariation)*(.81+.19*traces),panes);
 }
 if(abs(tag-1.33)<.0002||abs(tag-1.39)<.0002){
  vec2 channels=abs(dFdx(p))+abs(dFdy(p));
  float ribs=insetGrid(p,vec2(1.4,abs(tag-1.33)<.0002?21.:10.),channels,.17);
  float frames=insetGrid(p,vec2(1.4,2.3),channels,.065);
  return vec3((.57+.47*ribs)*(.83+.17*frames));
 }
 if(abs(tag-1.37)<.0002){
  float mesh=insetGrid(p,vec2(18.,18.),footprint,.18);
  float banks=insetGrid(p,vec2(1.2,1.2),footprint,.048);
  return vec3((.68+.32*mesh)*(.88+.12*banks));
 }
 vec2 scales=abs(tag-1.31)<.0002?vec2(2.4,1.8):vec2(5.2,2.0);
 float panel=insetGrid(p,scales,footprint,.048);
 float batch=grain(floor(p*scales));
 return mix(vec3(.68,.71,.74),vec3(.90+.16*batch),panel);
}
int cargoSurface(){
 float tag=material.y;
 if(abs(tag-1.23)<.0001)return 4202;
 if(any(lessThan(abs(vec3(tag)-vec3(1.20,1.21,1.22)),vec3(.0001))))return 4201;
 return 0;
}
float stockWear(){
 if(abs(material.y-1.20)<.0001)return .34;
 if(abs(material.y-1.21)<.0001)return .71;
 if(abs(material.y-1.22)<.0001)return .62;
 if(abs(material.y-1.23)<.0001)return .64;
 if(material.y>=1.3098&&material.y<=1.3902)return .20;
 return clamp(material.y,0.,1.);
}
bool targetSurface(){
 return targetReceipt.x>0. && all(greaterThanEqual(world,targetLow)) &&
  all(lessThanEqual(world,targetHigh)) &&
  any(lessThan(abs(vec3(material.y)-targetTags),vec3(targetReceipt.y)));
}
void main(){
 if(equipmentMask!=0){pixel=vec4(targetSurface()?1.:0.,0.,0.,1.);return;}
 vec3 dx=dFdx(world),dy=dFdy(world);
 vec3 n=normalize(cross(dx,dy));
 vec3 v=normalize(eye-world);
 if(dot(n,v)<0.)n=-n;
 vec3 axis=abs(n);
 vec2 p=axis.x>max(axis.y,axis.z)?world.zy:axis.y>axis.z?world.xz:world.xy;
 vec2 footprint=abs(dFdx(p))+abs(dFdy(p));
 vec3 sun=sunDir;
 float shade=sunlightAt(world);
 float sunlit=max(dot(n,sun),0.)*shade;
 float rim=pow(1.-abs(dot(n,v)),3.);
 float glint=pow(max(dot(n,normalize(sun+v)),0.),26.);
 float substrate=clamp(material.x,0.,1.);
 float wear=stockWear();
 vec3 albedo=color*microfinish(p,footprint)*originalFinish(p)*satelliteFinish(p,footprint);
 vec3 lit=albedo*(.36+.60*sunlit+.12*rim)*(.72+.28*substrate)+vec3(.72,.83,1.)*glint*shade*.13;
 lit+=albedo*.11*wear;
 if(targetSurface()||(cargoControl!=0&&cargoControl==cargoSurface()))lit=mix(lit,vec3(.29,.82,1.),.68+.20*rim);
 pixel=vec4(clamp(lit,0.,1.),1.);
}
